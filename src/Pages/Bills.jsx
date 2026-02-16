import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { billCreateSchema } from "../validation/billSchema";
import { BillService } from "../services/api/billService";
import { TransactionService } from "../services/api/transactionService";
import { useBills } from "../hooks/useBills";
import { usePlaidBills } from "../hooks/bills/usePlaidBills";
import { useLiabilityBills } from "../hooks/bills/useLiabilityBills";
import { useBillPaymentLogic } from "../hooks/bills/useBillPaymentLogic";
import { useDashboardPlaid } from "../hooks/useDashboardPlaid";
import { useAuth } from "../services/auth/AuthContext";
import { toast } from "react-hot-toast";
import { format, isAfter, isBefore, isSameDay, endOfMonth, parseISO, startOfDay, isValid } from "date-fns";

// Components
import PageWrapper from "../components/layout/PageWrapper";
import StripeCustomerSetup from "../components/stripe/StripeCustomerSetup";
import BillsHeader from "../components/bills/BillsHeader";
import BillsMetrics from "../components/bills/BillsMetrics";
import BillsCalendar from "../components/bills/BillsCalendar";
import BillsWeeklySchedule from "../components/bills/BillsWeeklySchedule";
import BillsList from "../components/bills/BillsList";
import AddBillModal from "../components/bills/AddBillModal";
import EditBillModal from "../components/bills/EditBillModal";
import BillDetailsModal from "../components/bills/BillDetailsModal";
import AiDetectionModal from "../components/bills/AiDetectionModal";
import AutopayModal from "../components/bills/AutopayModal";
import CreditCardStatements from "../components/bills/CreditCardStatements";

// Constants
const ALLOWED_BILL_CATEGORIES = [
  'utilities', 'rent', 'housing', 'internet', 'telecom', 'insurance',
  'subscription', 'subscriptions', 'loans', 'credit', 'other'
];

function Bills() {
  // -------------------------------------------------------------------------
  // State & Hooks
  // -------------------------------------------------------------------------
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { extractPlaidBillsFromTransactions } = usePlaidBills();
  const { liabilityBills, liabilityLoading, refetchLiabilityBills } = useLiabilityBills(isAuthenticated);
  const { plaidAccounts, loading: accountsLoading } = useDashboardPlaid();

  // Filter & View State
  const [filterStatus, setFilterStatus] = useState("all");
  const [selectedAccountId, setSelectedAccountId] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  // Payment Logic Hook
  const {
    savedPaymentMethods,
    processingBills,
    loadingPaymentMethods,
    savingPaymentMethods,
    loadingPaymentStatuses,
    confirmingPayments,
    creatingSubscriptions,
    paymentMethodsError,
    savePaymentMethodErrors,
    paymentStatuses,
    paymentStatusErrors,
    paymentConfirmations,
    paymentConfirmationErrors,
    subscriptionCreations,
    subscriptionCreationErrors,
    fetchSavedPaymentMethods,
    savePaymentMethodForFuture,
    handleStripePayment,
    confirmPaymentIntent,
    fetchPaymentStatus,
    createSubscriptionForBill
  } = useBillPaymentLogic(isAuthenticated);

  // Data State
  const [upcomingBills, setUpcomingBills] = useState([]);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [calendarBillsData, setCalendarBillsData] = useState([]);
  const [upcomingBillsCalendarData, setUpcomingBillsCalendarData] = useState({});
  const [billsByDayOfWeek, setBillsByDayOfWeek] = useState({});
  const [summaryCardsData, setSummaryCardsData] = useState({
    totalActiveBills: 0,
    totalMonthlyAmount: 0,
    upcomingBills: 0,
    overdueBills: 0,
    aiDetectedBills: 0,
    calendarView: 0
  });

  // UI Loading State
  const [upcomingLoading, setUpcomingLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(true);

  // Filter & View State
  // (Moved up)
  const [calendarMonth, setCalendarMonth] = useState(new Date());

  // Modal Visibility State
  const [showAddForm, setShowAddForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showBillDetailsModal, setShowBillDetailsModal] = useState(false);
  const [showAiDetectionModal, setShowAiDetectionModal] = useState(false);
  const [showAutopayModal, setShowAutopayModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false); // For local deletion confirmation if needed

  // Selected Items State
  const [selectedBill, setSelectedBill] = useState(null);
  const [billToDelete, setBillToDelete] = useState(null);

  // Processing State (for simple mark as paid outside of Stripe)
  const [processingSimplePayment, setProcessingSimplePayment] = useState(null);

  // Form/Results State
  const [formData, setFormData] = useState({
    name: "",
    vendor: "",
    amount: "",
    dueDate: "",
    category: "utilities",
    frequency: "monthly",
    isRecurring: true,
    notificationDaysBefore: 3,
    autoPayEnabled: false,
    lateFeeAmount: 0
  });
  const [editFormData, setEditFormData] = useState({});
  const [formError, setFormError] = useState(null);
  const [editFormError, setEditFormError] = useState(null);
  const [editFormLoading, setEditFormLoading] = useState(false);
  const [aiDetectionResults, setAiDetectionResults] = useState(null);
  const [aiDetectionParams, setAiDetectionParams] = useState({
    lookbackMonths: 6,
    minOccurrences: 2,
    confidenceThreshold: 70
  });
  const [autopayResults, setAutopayResults] = useState(null);

  // Payment Info State for Details Modal
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [paymentStatus, setPaymentStatus] = useState(null);
  const [paymentInfoLoading, setPaymentInfoLoading] = useState(false);

  // Fetch bills using hook
  const backendParams = React.useMemo(() => ({
    status: filterStatus !== "all" ? filterStatus : undefined,
    search: searchTerm || undefined,
    limit: 100 // Fetch more for client-side filtering
  }), [filterStatus, searchTerm]);

  const {
    bills: backendBills,
    loading: billsLoading,
    error: billsError,
    refetch: refreshBills
  } = useBills(backendParams, isAuthenticated);

  // -------------------------------------------------------------------------
  // Helper Functions
  // -------------------------------------------------------------------------
  const getEffectiveStatus = useCallback((bill) => {
    if (!bill) return 'unknown';

    // 1. Paid status (from recent transactions)
    if (checkBillPaymentStatus(bill) === 'paid') return 'paid';

    // 2. Explicit status from backend
    if (bill.status && bill.status !== 'pending') return bill.status;

    // 3. Date-based calculation
    const dueDateStr = bill.nextDueDate || bill.next_due_date || bill.dueDate || bill.due_date;
    if (!dueDateStr) return 'pending';

    const dueDate = new Date(dueDateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (dueDate < today) return 'overdue';
    if (dueDate <= tomorrow) return 'pending';

    return 'pending';
  }, [recentTransactions]); // dependency on checkBillPaymentStatus closure

  const checkBillPaymentStatus = useCallback((bill) => {
    if (!recentTransactions || recentTransactions.length === 0) return 'unknown';

    const billInternalId = bill.id;
    const billName = (bill.vendor || bill.name || '').toLowerCase();
    const billAmount = parseFloat(bill.amount);

    // Date window for matching (Current Month)
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    const matchingTx = recentTransactions.find(tx => {
      const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
      if (txDate.getMonth() !== currentMonth || txDate.getFullYear() !== currentYear) return false;

      const txAmount = Math.abs(parseFloat(tx.amount));
      const txName = (tx.merchant || tx.name || tx.description || '').toLowerCase();

      // Match by ID if available
      if (tx.billId === billInternalId) return true;

      // Match by name similarity & amount
      const nameMatch = txName.includes(billName) || billName.includes(txName);
      const amountMatch = Math.abs(txAmount - billAmount) < 1; // within $1

      return nameMatch && amountMatch;
    });

    return matchingTx ? 'paid' : 'unpaid';
  }, [recentTransactions]);

  const calculateSummaryFromBills = useCallback((billsList) => {
    if (!billsList || billsList.length === 0) {
      return { totalActiveBills: 0, totalMonthlyAmount: 0, upcomingBills: 0, overdueBills: 0, aiDetectedBills: 0, calendarView: 0 };
    }

    // Strict Current Month Filter for Summary too (Metrics should match List)
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    endOfMonth.setHours(23, 59, 59, 999);

    const activeBills = billsList.filter(bill => {
      if (getEffectiveStatus(bill) === 'paid') return false;
      const d = new Date(bill.nextDueDate || bill.dueDate);
      return d >= startOfMonth && d <= endOfMonth;
    });

    const totalAmount = activeBills.reduce((sum, bill) => sum + (parseFloat(bill.amount) || 0), 0);
    const aiDetected = billsList.filter(bill => bill.aiDetected).length;

    return {
      totalActiveBills: activeBills.length,
      totalMonthlyAmount: totalAmount,
      upcomingBills: activeBills.length,
      overdueBills: billsList.filter(b => getEffectiveStatus(b) === 'overdue' && new Date(b.nextDueDate || b.dueDate) >= startOfMonth && new Date(b.nextDueDate || b.dueDate) <= endOfMonth).length,
      aiDetectedBills: aiDetected,
      calendarView: billsList.length  // Total count of all bills remains for calendar context if needed
    };
  }, [getEffectiveStatus]);

  // -------------------------------------------------------------------------
  // Data Fetching
  // -------------------------------------------------------------------------
  const processBillsData = useCallback((bills, transactions) => {
    const allPlaidBills = extractPlaidBillsFromTransactions(transactions);
    const normalizedBackend = (bills || []).map(b => ({ ...b, isPersisted: true }));

    // Merge: backend bills + transaction-derived bills + Plaid liability bills
    // Deduplicate liability bills against backend bills (by vendor name + similar amount)
    const dedupedLiabilityBills = (liabilityBills || []).filter(lb => {
      const lbVendor = (lb.vendor || lb.name || '').toLowerCase();
      const lbAmount = parseFloat(lb.amount) || 0;
      // Check if a backend bill already covers this liability
      const alreadyTracked = normalizedBackend.some(bb => {
        const bbVendor = (bb.vendor || bb.name || '').toLowerCase();
        const bbAmount = parseFloat(bb.amount) || 0;
        return lbVendor && bbVendor && (
          bbVendor.includes(lbVendor) || lbVendor.includes(bbVendor)
        ) && Math.abs(bbAmount - lbAmount) < 5;
      });
      return !alreadyTracked;
    });

    const allBills = [...normalizedBackend, ...allPlaidBills, ...dedupedLiabilityBills];

    // Calculate "Left for the month" range - STRICT Current Month
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    endOfMonth.setHours(23, 59, 59, 999);

    // Filter for Unpaid & Current Month Only
    const billsLeftForMonth = allBills.filter(bill => {
      // Must be unpaid
      if (getEffectiveStatus(bill) === 'paid') return false;

      const d = new Date(bill.nextDueDate || bill.dueDate);

      // Strict month check: Must be in current month, start to finish
      // This includes overdue bills from earlier this month if they are unpaid
      return d >= startOfMonth && d <= endOfMonth;
    }).sort((a, b) => new Date(a.nextDueDate || a.dueDate) - new Date(b.nextDueDate || b.dueDate));

    setUpcomingBills(billsLeftForMonth);

    // Summary should reflect the filtered view? Or overall stats?
    // User wants "only current month". So summary should probably match.
    // calculateSummaryFromBills now handles this filtering internally if we pass it allBills? 
    // No, I updated calculateSummaryFromBills to filter internally.
    const summary = calculateSummaryFromBills(allBills);
    setSummaryCardsData(summary);

    const calData = {};
    const scheduleData = {};

    allBills.forEach(bill => {
      const d = new Date(bill.nextDueDate || bill.dueDate);
      const dateKey = format(d, 'yyyy-MM-dd');
      calData[dateKey] = [...(calData[dateKey] || []), bill];
    });

    // Populate Weekly Schedule ONLY with bills left for the month
    billsLeftForMonth.forEach(bill => {
      const d = new Date(bill.nextDueDate || bill.dueDate);
      const dayName = d.toLocaleDateString('en-US', { weekday: 'long' });
      if (!scheduleData[dayName]) {
        scheduleData[dayName] = { amount: 0, bills: [] };
      }
      scheduleData[dayName].bills.push(bill);
      scheduleData[dayName].amount += parseFloat(bill.amount) || 0;
    });

    setUpcomingBillsCalendarData(calData);
    setBillsByDayOfWeek(scheduleData);
    setCalendarBillsData(allBills);
  }, [extractPlaidBillsFromTransactions, calculateSummaryFromBills, getEffectiveStatus, liabilityBills]);

  const fetchUpcomingBills = useCallback(async () => {
    setUpcomingLoading(true);
    if (!isAuthenticated) {
      setUpcomingLoading(false);
      setSummaryLoading(false);
      return;
    }

    try {
      // Only fetch transactions, use backendBills from useBills hook
      const txRes = await TransactionService.getTransactions({ limit: 500 }).catch(() => null);
      const txData = txRes?.data?.data?.transactions || txRes?.data?.transactions || [];

      if (Array.isArray(txData)) {
        setRecentTransactions(txData);
        processBillsData(backendBills, txData);
      }

      setSummaryLoading(false);
    } catch (error) {
      console.error("Failed to fetch upcoming bills:", error);
      setUpcomingLoading(false);
      setSummaryLoading(false);
    } finally {
      setUpcomingLoading(false);
    }
  }, [isAuthenticated, backendBills, processBillsData]);

  // Use ref to prevent repeated transaction fetches
  const transactionsFetchedRef = React.useRef(false);

  // Fetch transactions only once when backendBills is first available
  useEffect(() => {
    if (isAuthenticated && backendBills !== undefined && !transactionsFetchedRef.current) {
      transactionsFetchedRef.current = true;
      fetchUpcomingBills();
    }
  }, [backendBills, isAuthenticated, fetchUpcomingBills]);

  // -------------------------------------------------------------------------
  // Handlers
  // -------------------------------------------------------------------------
  const handleAddBill = async (e) => {
    e.preventDefault();
    try {
      const dataToValidate = {
        ...formData,
        amount: parseFloat(formData.amount || '0'),
        notificationDaysBefore: parseInt(formData.notificationDaysBefore || 3),
        lateFeeAmount: parseFloat(formData.lateFeeAmount || 0)
      };
      const validated = billCreateSchema.parse(dataToValidate);
      await BillService.createBill(validated);
      toast.success("Bill added successfully");
      setShowAddForm(false);
      setFormData({
        name: "", vendor: "", amount: "", dueDate: "", category: "utilities",
        frequency: "monthly", isRecurring: true, notificationDaysBefore: 3,
        autoPayEnabled: false, lateFeeAmount: 0
      });
      refreshBills();
      fetchUpcomingBills();
    } catch (error) {
      if (error.errors) {
        setFormError(error.errors[0].message);
      } else {
        setFormError("Failed to create bill.");
      }
      console.error(error);
    }
  };

  const handleEditBillSubmit = async (e) => {
    e.preventDefault();
    setEditFormLoading(true);
    try {
      await BillService.updateBill(selectedBill.id, editFormData);
      toast.success("Bill updated successfully");
      setShowEditForm(false);
      refreshBills();
      fetchUpcomingBills();
    } catch (err) {
      setEditFormError("Failed to update bill.");
      console.error(err);
    } finally {
      setEditFormLoading(false);
    }
  };

  const handleDeleteBill = async (bill) => {
    if (!confirm("Are you sure you want to delete this bill?")) return;
    try {
      await BillService.deleteBill(bill.id);
      toast.success("Bill deleted");
      if (selectedBill?.id === bill.id) setShowBillDetailsModal(false);
      refreshBills();
      fetchUpcomingBills();
    } catch (error) {
      toast.error("Failed to delete bill");
    }
  };

  const handleMarkAsPaid = async (bill) => {
    // Use local simple state tracking just for this function if needed,
    // or re-use processingBills from hook if we unify them. 
    // Logic suggests 'processingBills' from hook handles Stripe payments.
    // We'll use a local state for simple mark-as-paid to avoid conflict,
    // or reuse the Set if we treat all "processing" as same.
    // Let's reuse 'processingBills' but we need a way to modify it?
    // Hook doesn't expose setProcessingBills directly, but exposes the Set.
    // We'll create a local state for this specific action to be safe.
    setProcessingSimplePayment(bill.id);
    try {
      await BillService.markBillAsPaid(bill.id);
      toast.success(`Marked ${bill.name} as paid`);
      refreshBills();
      fetchUpcomingBills();
    } catch (error) {
      toast.error("Failed to mark as paid");
    } finally {
      setProcessingSimplePayment(null);
    }
  };

  const openBillDetails = async (bill) => {
    setSelectedBill(bill);
    setShowBillDetailsModal(true);
    setPaymentInfoLoading(true);
    try {
      if (bill.isPersisted) {
        const [historyRes, methodsRes, statusRes] = await Promise.all([
          BillService.getBillPaymentHistory(bill.id).catch(() => ({ data: [] })),
          BillService.getBillPaymentMethods(bill.id).catch(() => ({ data: [] })),
          BillService.getBillPaymentStatus(bill.id).catch(() => null)
        ]);
        setPaymentHistory(historyRes.data || []);
        setPaymentMethods(methodsRes.data || []);
        setPaymentStatus(statusRes?.data || null);
      } else {
        setPaymentHistory([]);
        setPaymentMethods([]);
        setPaymentStatus(null);
      }
    } catch (error) {
      console.error("Failed to load details", error);
    } finally {
      setPaymentInfoLoading(false);
    }
  };

  const [aiScanLoading, setAiScanLoading] = useState(false);

  const handleRunAiDetection = async () => {
    setAiScanLoading(true);
    // setShowAiDetectionModal(true); // Disable modal for inline results
    try {
      const response = await BillService.detectBills(aiDetectionParams);
      if (response.data) {
        let patterns = response.data.patterns || [];

        // Filter logic:
        // Show only bills which are after today's date or today for the current month
        // 1. Get current date (start of day)
        // 2. Get end of current month
        // 3. Filter patterns where next_due_date represents a date >= today AND <= end of month

        const now = startOfDay(new Date());
        const endOfMonthDate = endOfMonth(now);


        const filteredPatterns = patterns.filter(pattern => {
          const dueDateStr = pattern.aiAnalysis?.next_due_date || pattern.next_due_date;
          if (!dueDateStr || dueDateStr === 'N/A' || dueDateStr === 'unknown') return false;

          const dueDate = parseISO(dueDateStr);
          if (!isValid(dueDate)) return false;

          // Check if due date is >= today AND <= end of month
          // Note: isAfter returns false if dates are equal, so we check >= manually or use isSameDay
          const isFutureOrToday = isAfter(dueDate, now) || isSameDay(dueDate, now);
          const isWithinCurrentMonth = isBefore(dueDate, endOfMonthDate) || isSameDay(dueDate, endOfMonthDate);

          return isFutureOrToday && isWithinCurrentMonth;
        });

        if (filteredPatterns.length > 0) {
          toast.success(`Found ${filteredPatterns.length} potential bills.`);
          setAiDetectionResults({
            ...response.data,
            patterns: filteredPatterns,
            detected: filteredPatterns.length
          });
        } else {
          toast.success("No new bills detected in the current period.");
          setAiDetectionResults(null);
        }
      }
    } catch (error) {
      console.error("AI Scan failed:", error);
      toast.error("Failed to run AI scan. Please try again.");
    } finally {
      setAiScanLoading(false);
    }
  };

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  return (
    <PageWrapper wrapperClassName="bg-[#F5F5FA] px-6 pt-3 pb-4" contentClassName="space-y-4">
      <div className="space-y-6 pb-8">
        <BillsHeader
          isScanning={aiScanLoading}
          filterStatus={filterStatus}
          setFilterStatus={setFilterStatus}
          onScanClick={handleRunAiDetection}
          onAddClick={() => setShowAddForm(true)}
          onAutopayClick={() => setShowAutopayModal(true)}
        />

        <BillsMetrics
          upcomingLoading={upcomingLoading}
          summaryLoading={summaryLoading}
          billsLoading={billsLoading}
          upcomingBills={upcomingBills}
          summaryCardsData={summaryCardsData}
          getEffectiveStatus={getEffectiveStatus}
          ALLOWED_BILL_CATEGORIES={ALLOWED_BILL_CATEGORIES}
        />

        <CreditCardStatements
          liabilityBills={liabilityBills}
          onViewTransactions={() => navigate('/transactions?accountType=credit')}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-[600px]">
            <BillsCalendar
              calendarMonth={calendarMonth}
              onMonthChange={setCalendarMonth}
              calendarBillsData={upcomingBillsCalendarData}
              checkBillPaymentStatus={checkBillPaymentStatus}
              getEffectiveStatus={getEffectiveStatus}
            />
          </div>
          <div className="h-[600px]">
            <BillsWeeklySchedule billsByDayOfWeek={billsByDayOfWeek} />
          </div>
        </div>

        <StripeCustomerSetup />

        {(() => {
          const filteredDisplayBills = upcomingBills.filter(bill => {
            // 1. Account Filter
            if (selectedAccountId !== 'all') {
              const billAccountId = bill.accountId || bill.account_id;
              if (billAccountId !== selectedAccountId) return false;
            }
            return true;
          });

          return (
            <BillsList
              upcomingLoading={upcomingLoading}
              upcomingBills={filteredDisplayBills}
              // upcomingDays={upcomingDays} // REMOVED
              filterStatus={filterStatus}
              searchTerm={searchTerm} // BillsList doesn't usually take searchTerm, check component
              getEffectiveStatus={getEffectiveStatus}
              onBillClick={openBillDetails}
              handleGetBillDetails={openBillDetails}
              handleDeleteBill={handleDeleteBill}

              // Account Props
              plaidAccounts={plaidAccounts}
              selectedAccountId={selectedAccountId}
              setSelectedAccountId={setSelectedAccountId}

              // AI Props
              aiScanLoading={aiScanLoading}
              aiDetectionResults={aiDetectionResults}
              onScanAgain={handleRunAiDetection}
              onDismissAiResults={() => setAiDetectionResults(null)}

              // Saved Payment Methods Props
              savedPaymentMethods={savedPaymentMethods}
              loadingPaymentMethods={loadingPaymentMethods}
              paymentMethodsError={paymentMethodsError}
              savingPaymentMethods={savingPaymentMethods}
              savePaymentMethodForFuture={savePaymentMethodForFuture}
              savePaymentMethodErrors={savePaymentMethodErrors}

              // Payment Props
              processingBills={processingBills}
              loadingPaymentStatuses={loadingPaymentStatuses}
              confirmingPayments={confirmingPayments}
              creatingSubscriptions={creatingSubscriptions}
              paymentConfirmations={paymentConfirmations}
              paymentConfirmationErrors={paymentConfirmationErrors}
              subscriptionCreations={subscriptionCreations}
              subscriptionCreationErrors={subscriptionCreationErrors}
              paymentStatuses={paymentStatuses}
              paymentStatusErrors={paymentStatusErrors}

              handleStripePayment={handleStripePayment}
              confirmPaymentIntent={confirmPaymentIntent}
              fetchPaymentStatus={fetchPaymentStatus}
              createSubscriptionForBill={createSubscriptionForBill}
            />
          );
        })()}
      </div>

      {/* Modals */}
      <AddBillModal
        isOpen={showAddForm}
        onClose={() => setShowAddForm(false)}
        onSubmit={handleAddBill}
        formData={formData}
        setFormData={setFormData}
        formError={formError}
      />

      <EditBillModal
        isOpen={showEditForm}
        onClose={() => setShowEditForm(false)}
        onSubmit={handleEditBillSubmit}
        formData={editFormData}
        setFormData={setEditFormData}
        loading={editFormLoading}
        error={editFormError}
      />

      <BillDetailsModal
        isOpen={showBillDetailsModal}
        onClose={() => setShowBillDetailsModal(false)}
        bill={selectedBill}
        loading={false}
        paymentHistory={paymentHistory}
        paymentMethods={paymentMethods}
        paymentStatus={paymentStatus}
        paymentInfoLoading={paymentInfoLoading}
        onEdit={(bill) => {
          setEditFormData(bill);
          setShowEditForm(true);
        }}
        onDelete={handleDeleteBill}
        onPay={handleMarkAsPaid}
        getEffectiveStatus={getEffectiveStatus}
        // combine sets if needed, or pass the one from hook if stripe
        processingBills={new Set([...processingBills, ...(processingSimplePayment ? [processingSimplePayment] : [])])}
        processingPayment={processingSimplePayment}
      />

      <AiDetectionModal
        isOpen={showAiDetectionModal}
        onClose={() => setShowAiDetectionModal(false)}
        results={aiDetectionResults}
        params={aiDetectionParams}
        onScanAgain={handleRunAiDetection}
        loading={aiScanLoading}
      />

      <AutopayModal
        isOpen={showAutopayModal}
        onClose={() => setShowAutopayModal(false)}
        results={autopayResults}
        onProcessAgain={() => { }}
      />
    </PageWrapper >
  );
}

export default Bills;
