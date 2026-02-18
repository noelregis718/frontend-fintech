import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { billCreateSchema } from "../validation/billSchema";
import { BillService } from "../services/api/billService";
import { useBills } from "../hooks/useBills";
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
import DeleteConfirmationModal from "../components/bills/modals/DeleteConfirmationModal";
import CreditCardStatements from "../components/bills/CreditCardStatements";
import { usePlaidBills } from "../hooks/bills/usePlaidBills";
import { useLiabilityBills } from "../hooks/bills/useLiabilityBills";

// Constants
const ALLOWED_BILL_CATEGORIES = [
  'utilities', 'rent', 'housing', 'internet', 'telecom', 'insurance',
  'subscription', 'subscriptions', 'loans', 'credit', 'credit card', 'loan payments', 'other'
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
  const [deleteLoading, setDeleteLoading] = useState(false);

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
  const calculateSummaryFromBills = useCallback((billsList) => {
    if (!billsList || billsList.length === 0) {
      return { totalActiveBills: 0, totalMonthlyAmount: 0, upcomingBills: 0, overdueBills: 0, aiDetectedBills: 0, calendarView: 0 };
    }

    const pendingBills = billsList.filter(bill => bill.status === 'pending');
    const overdueBills = billsList.filter(bill => bill.status === 'overdue');
    const totalAmount = pendingBills.reduce((sum, bill) => sum + (parseFloat(bill.amount) || 0), 0) +
      overdueBills.reduce((sum, bill) => sum + (parseFloat(bill.amount) || 0), 0);

    const aiDetected = billsList.filter(bill => bill.aiDetected).length;

    return {
      totalActiveBills: pendingBills.length + overdueBills.length,
      totalMonthlyAmount: totalAmount,
      upcomingBills: pendingBills.length,
      overdueBills: overdueBills.length,
      aiDetectedBills: aiDetected,
      calendarView: billsList.length
    };
  }, []);

  // -------------------------------------------------------------------------
  // Data Fetching
  // -------------------------------------------------------------------------
  const processBillsData = useCallback((bills) => {
    const normalizedBackend = (bills || []).map(b => ({ ...b, isPersisted: true }));
    let allBills = [...normalizedBackend];

    if (selectedAccountId !== 'all') {
      const selectedAccount = plaidAccounts.find(acc =>
        String(acc.account_id || acc.id) === String(selectedAccountId)
      );

      allBills = allBills.filter(bill => {
        const billCategory = (bill.category || 'other').toLowerCase();

        // Strict Category Check: Is this a Credit Card Bill?
        // If so, it should map to the CREDIT CARD ACCOUNT (Liability).
        const isCreditCardBill = billCategory.includes('credit') || billCategory.includes('card');

        if (isCreditCardBill) {
          // Check IDs linking to the Credit Card Account
          const liabilityIds = [
            bill.accountId,
            bill.plaidAccountId,
            bill.plaid_account_id,
            // Fallback: Check if paymentHistory points to this account (usually source, but maybe misplaced)
            bill.paymentHistory?.accountId
          ].filter(Boolean).map(String);

          if (liabilityIds.includes(String(selectedAccountId))) {
            return true;
          }

          // Fallback: Fuzzy Name Match (Vendor vs Account Name) for Credit Cards
          if (selectedAccount) {
            const billName = (bill.name || '').toLowerCase();
            const billVendor = (bill.vendor || '').toLowerCase();
            const accountName = (selectedAccount.name || '').toLowerCase();
            const accountOfficialName = (selectedAccount.official_name || '').toLowerCase();

            if (accountName && (billName.includes(accountName) || billVendor.includes(accountName))) return true;
            if (accountOfficialName && (billName.includes(accountOfficialName) || billVendor.includes(accountOfficialName))) return true;
          }
        }
        // Logic B: Bank Accounts / Other Bills -> Map to SOURCE ACCOUNT
        else {
          // Helper to extract IDs from paymentHistory (which might be an array or object)
          let historyIds = [];
          if (Array.isArray(bill.paymentHistory)) {
            historyIds = bill.paymentHistory.map(h => h.accountId || h.account_id).filter(Boolean);
          } else if (bill.paymentHistory && typeof bill.paymentHistory === 'object') {
            historyIds = [bill.paymentHistory.accountId, bill.paymentHistory.account_id].filter(Boolean);
          }

          // Check IDs linking to the Funding Source (Bank Account)
          // Expanded to include liability/primary account IDs as well, in case the bill is directly linked
          const sourceIds = [
            bill.accountId,
            bill.plaidAccountId,
            bill.plaid_account_id,
            bill.paymentAccountId,
            bill.payment_account_id,
            bill.autopayAccount?.id,
            bill.autopayAccount?.account_id,
            (typeof bill.autopayAccount === 'string' || typeof bill.autopayAccount === 'number') ? bill.autopayAccount : null,
            ...historyIds
          ].filter(Boolean).map(String);

          if (sourceIds.includes(String(selectedAccountId))) {
            return true;
          }

          // Fallback: Fuzzy Name Match for Bank Accounts
          // (e.g. "TD Mortgage" paid by "TD Checking")
          if (selectedAccount) {
            const billName = (bill.name || '').toLowerCase();
            const billVendor = (bill.vendor || '').toLowerCase();
            const accountName = (selectedAccount.name || '').toLowerCase(); // e.g. "TD Checking"
            const accountOfficialName = (selectedAccount.official_name || '').toLowerCase(); // e.g. "TD Bank N.A."

            // Check if bill mentions the bank name?
            // "TD Mortgage" -> matches "TD Checking" via "TD"
            if (accountName && (billName.includes(accountName) || billVendor.includes(accountName))) return true;
            if (accountOfficialName && (billName.includes(accountOfficialName) || billVendor.includes(accountOfficialName))) return true;

            // Reverse check: Does Account Name contain Bill Vendor? (e.g. "Chase" in "Chase Checking")
            if (billVendor && (accountName.includes(billVendor) || accountOfficialName.includes(billVendor))) return true;
          }
        }

        return false;
      });
    }

    setUpcomingBills(allBills);

    const summary = calculateSummaryFromBills(allBills);
    setSummaryCardsData(summary);

    const calData = {};
    const scheduleData = {};

    allBills.forEach(bill => {
      // Calendar Data Mapping
      const d = new Date(bill.nextDueDate || bill.dueDate);
      const dateKey = format(d, 'yyyy-MM-dd');
      calData[dateKey] = [...(calData[dateKey] || []), bill];

      // Weekly Schedule Mapping (All bills from API)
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
  }, [calculateSummaryFromBills, selectedAccountId]);

  const fetchUpcomingBills = useCallback(async () => {
    setUpcomingLoading(true);
    if (!isAuthenticated || !backendBills) {
      setUpcomingLoading(false);
      return;
    }

    try {
      processBillsData(backendBills);
      setSummaryLoading(false);
    } catch (error) {
      console.error("Failed to process upcoming bills:", error);
    } finally {
      setUpcomingLoading(false);
      setSummaryLoading(false);
    }
  }, [isAuthenticated, backendBills, processBillsData]);

  // Handle data updates when backendBills availability changes
  useEffect(() => {
    if (isAuthenticated && backendBills !== undefined) {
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

  const handleDeleteBill = (bill) => {
    setBillToDelete(bill);
    setShowDeleteConfirm(true);
  };

  const confirmDeleteBill = async () => {
    if (!billToDelete) return;

    setDeleteLoading(true);
    try {
      await BillService.deleteBill(billToDelete.id);
      toast.success("Bill deleted successfully");
      if (selectedBill?.id === billToDelete.id) {
        setShowBillDetailsModal(false);
        setSelectedBill(null);
      }
      refreshBills();
      fetchUpcomingBills();
      setShowDeleteConfirm(false);
      setBillToDelete(null);
    } catch (error) {
      console.error("Error deleting bill:", error);
      toast.error("Failed to delete bill");
    } finally {
      setDeleteLoading(false);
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
          getEffectiveStatus={(b) => b.status}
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
              getEffectiveStatus={(b) => b.status}
            />
          </div>
          <div className="h-[600px]">
            <BillsWeeklySchedule billsByDayOfWeek={billsByDayOfWeek} />
          </div>
        </div>

        <StripeCustomerSetup />

        {(() => {
          return (
            <BillsList
              upcomingLoading={upcomingLoading}
              upcomingBills={upcomingBills}
              // upcomingDays={upcomingDays} // REMOVED
              filterStatus={filterStatus}
              searchTerm={searchTerm} // BillsList doesn't usually take searchTerm, check component
              getEffectiveStatus={(b) => b.status}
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
        getEffectiveStatus={(b) => b.status}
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

      <DeleteConfirmationModal
        isOpen={showDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false);
          setBillToDelete(null);
        }}
        onConfirm={confirmDeleteBill}
        bill={billToDelete}
        loading={deleteLoading}
      />
    </PageWrapper >
  );
}

export default Bills;
