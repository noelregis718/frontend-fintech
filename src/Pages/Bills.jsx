import React, { useState, useEffect, useCallback } from "react";
import { billCreateSchema } from "../validation/billSchema";
import { BillService } from "../services/api/billService";
import { TransactionService } from "../services/api/transactionService";
import { useBills } from "../hooks/useBills";
import { usePlaidBills } from "../hooks/bills/usePlaidBills";
import { useBillPaymentLogic } from "../hooks/bills/useBillPaymentLogic";
import { useAuth } from "../services/auth/AuthContext";
import { toast } from "react-hot-toast";
import { format } from "date-fns";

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
  const { extractPlaidBillsFromTransactions } = usePlaidBills();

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
  const [filterStatus, setFilterStatus] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [upcomingDays, setUpcomingDays] = useState(30);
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
    lookbackMonths: 3,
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
    refreshBills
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
    if (dueDate <= tomorrow) return 'due_soon';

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

  const calculateUpcomingBills = useCallback((billsList, days = upcomingDays) => {
    if (!billsList || billsList.length === 0) return [];

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const futureDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
    futureDate.setHours(23, 59, 59, 999);

    return billsList.filter(bill => {
      // Only include non-paid bills
      if (getEffectiveStatus(bill) === 'paid') return false;

      const isPersisted = bill.isPersisted;
      const billCategory = (bill.category || 'others').toLowerCase();
      const isAllowedCategory = ALLOWED_BILL_CATEGORIES.includes(billCategory);

      if (!isPersisted && !isAllowedCategory) return false;

      const rawDue = bill.nextDueDate || bill.next_due_date || bill.dueDate || bill.due_date;
      if (!rawDue) return false;

      const dueDate = new Date(rawDue);
      if (isNaN(dueDate.getTime())) return false;

      const due = new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate());
      return due >= today && due <= futureDate;
    }).sort((a, b) => {
      const dateA = new Date(a.nextDueDate || a.next_due_date || a.dueDate || a.due_date);
      const dateB = new Date(b.nextDueDate || b.next_due_date || b.dueDate || b.due_date);
      return dateA - dateB;
    });
  }, [upcomingDays, getEffectiveStatus]);

  const calculateSummaryFromBills = useCallback((billsList) => {
    if (!billsList || billsList.length === 0) {
      return { totalActiveBills: 0, totalMonthlyAmount: 0, upcomingBills: 0, overdueBills: 0, aiDetectedBills: 0, calendarView: 0 };
    }
    const activeBills = billsList.filter(bill => getEffectiveStatus(bill) !== 'paid');
    const totalAmount = activeBills.reduce((sum, bill) => sum + (parseFloat(bill.amount) || 0), 0);
    const aiDetected = billsList.filter(bill => bill.aiDetected).length;

    return {
      totalActiveBills: activeBills.length,
      totalMonthlyAmount: totalAmount,
      upcomingBills: activeBills.length,
      overdueBills: billsList.filter(b => getEffectiveStatus(b) === 'overdue').length,
      aiDetectedBills: aiDetected,
      calendarView: billsList.length  // Total count of all bills
    };
  }, [getEffectiveStatus]);

  // -------------------------------------------------------------------------
  // Data Fetching
  // -------------------------------------------------------------------------
  const processBillsData = useCallback((bills, transactions) => {
    const allPlaidBills = extractPlaidBillsFromTransactions(transactions);
    const normalizedBackend = (bills || []).map(b => ({ ...b, isPersisted: true }));
    const allBills = [...normalizedBackend, ...allPlaidBills];

    const upcomingFiltered = calculateUpcomingBills(allBills, upcomingDays);
    setUpcomingBills(upcomingFiltered);

    const summary = calculateSummaryFromBills(allBills);
    setSummaryCardsData(summary);

    const calData = {};
    const scheduleData = {};

    allBills.forEach(bill => {
      const d = new Date(bill.nextDueDate || bill.dueDate);
      const dateKey = format(d, 'yyyy-MM-dd');
      calData[dateKey] = [...(calData[dateKey] || []), bill];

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
  }, [extractPlaidBillsFromTransactions, calculateUpcomingBills, calculateSummaryFromBills, upcomingDays]);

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
      const validated = billCreateSchema.parse(formData);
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
      await BillService.markAsPaid(bill.id);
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

  const handleRunAiDetection = async () => {
    setShowAiDetectionModal(true);
  };

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  return (
    <PageWrapper wrapperClassName="bg-[#F5F5FA] px-6 pt-3 pb-4" contentClassName="space-y-4">
      <div className="space-y-4 pb-8">
        <BillsHeader
          filterStatus={filterStatus}
          setFilterStatus={setFilterStatus}
          onScanClick={() => setShowAiDetectionModal(true)}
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

        <BillsList
          upcomingLoading={upcomingLoading}
          upcomingBills={upcomingBills}
          upcomingDays={upcomingDays}
          filterStatus={filterStatus}
          searchTerm={searchTerm} // BillsList doesn't usually take searchTerm, check component
          getEffectiveStatus={getEffectiveStatus}
          onBillClick={openBillDetails}
          handleGetBillDetails={openBillDetails}
          handleDeleteBill={handleDeleteBill}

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
