import React, { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from 'react-dom';
import { useNavigate } from "react-router-dom";
import { BillService } from "../services/api/billService";
import { TransactionService } from "../services/api/transactionService";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Switch } from "../components/ui/switch";
import { Input } from "../components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "../components/ui/select";
import DatePicker from "../components/ui/datePicker";
import { Label } from "../components/ui/label";
import {
  Receipt,
  Zap,
  Calendar,
  DollarSign,
  CheckCircle,
  Clock,
  AlertTriangle,
  Brain,
  CreditCard,
  Plus,
  Settings,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
  X
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format, addDays } from "date-fns";
import { billCreateSchema } from "../validation/billSchema";
import FormError from "../components/common/FormError";
import Pagination from "../components/common/Pagination";
import SkeletonList from "../components/common/SkeletonList";
import PageWrapper from "../components/layout/PageWrapper";
import { useBills } from "../hooks/useBills";
import { useAuth } from "../services/auth/AuthContext";
import { useDataRefresh } from "../hooks/useDataRefresh";
import { useStripePayments } from "../hooks/useStripePayments";
import { toast } from "react-hot-toast";
import StripeCustomerSetup from "../components/stripe/StripeCustomerSetup";
import StripeInlinePayment from "../components/stripe/StripeInlinePayment";

// Error boundary component
class BillsErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Bills Error Boundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <PageWrapper contentClassName="flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6 text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Something went wrong</h2>
            <p className="text-gray-600 mb-6">Please reload the page to continue.</p>
            <Button
              onClick={() => window.location.reload()}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white"
            >
              Reload
            </Button>
          </div>
        </PageWrapper>
      );
    }

    return this.props.children;
  }
}

function Bills() {
  const navigate = useNavigate();
  const [isScanning, setIsScanning] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    vendor: "",
    amount: "",
    dueDate: "",
    category: "utilities",
    frequency: "monthly",
    isRecurring: true,
    autopayEnabled: false,
    notificationDaysBefore: 3,
    lateFeeAmount: 0
  });
  const [formError, setFormError] = useState('');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalBills, setTotalBills] = useState(0);
  const billsPerPage = 10;

  // Get authentication state
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  // Filter states
  const [filters, setFilters] = useState({
    category: '',
    status: '',
    sortBy: '',
    sortOrder: ''
  });

  // Key to force re-render of Select components when filters are cleared
  const [filterResetKey, setFilterResetKey] = useState(0);

  // Summary data state
  const [summaryData, setSummaryData] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  // Upcoming bills state
  const [upcomingBills, setUpcomingBills] = useState([]);
  const [upcomingLoading, setUpcomingLoading] = useState(false);
  const [upcomingDays, setUpcomingDays] = useState(30);
  const hasInitializedUpcomingBills = useRef(false);

  // Allowed bill categories - only utilities for upcoming bills
  const ALLOWED_BILL_CATEGORIES = ['utilities'];

  // Plaid bills state (all bills from Plaid, not just upcoming)
  const [plaidBills, setPlaidBills] = useState([]);
  const [plaidBillsLoading, setPlaidBillsLoading] = useState(false);

  // Transaction state for calendar status
  const [recentTransactions, setRecentTransactions] = useState([]);

  // AI detection state
  const [aiDetectionParams, setAiDetectionParams] = useState({
    lookbackMonths: 6,
    minOccurrences: 2,
    confidenceThreshold: 70
  });
  const [aiDetectionResults, setAiDetectionResults] = useState(null);
  const [showAiDetectionModal, setShowAiDetectionModal] = useState(false);

  // Bill details modal state
  const [selectedBill, setSelectedBill] = useState(null);
  const [showBillDetailsModal, setShowBillDetailsModal] = useState(false);
  const [billDetailsLoading, setBillDetailsLoading] = useState(false);

  // Payment information state
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [paymentStatus, setPaymentStatus] = useState(null);
  const [paymentInfoLoading, setPaymentInfoLoading] = useState(false);

  // Bill edit form state
  const [showEditForm, setShowEditForm] = useState(false);
  const [editFormData, setEditFormData] = useState({});
  const [editFormError, setEditFormError] = useState('');
  const [editFormLoading, setEditFormLoading] = useState(false);

  // Bill delete confirmation state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [billToDelete, setBillToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Bill payment form state
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [billToPay, setBillToPay] = useState(null);

  // Stripe payment state (inline)
  const [showInlinePayment, setShowInlinePayment] = useState(false);
  const [billForInlinePayment, setBillForInlinePayment] = useState(null);
  const [paymentFormData, setPaymentFormData] = useState({
    paidAmount: '',
    paidDate: ''
  });

  // Payment status state
  const [paymentStatuses, setPaymentStatuses] = useState(new Map());
  const [loadingPaymentStatuses, setLoadingPaymentStatuses] = useState(new Set());
  const [paymentStatusErrors, setPaymentStatusErrors] = useState(new Map());

  // Saved payment methods state
  const [savedPaymentMethods, setSavedPaymentMethods] = useState([]);
  const [loadingPaymentMethods, setLoadingPaymentMethods] = useState(false);
  const [paymentMethodsError, setPaymentMethodsError] = useState(null);

  // Payment confirmation state
  const [confirmingPayments, setConfirmingPayments] = useState(new Set());
  const [paymentConfirmations, setPaymentConfirmations] = useState(new Map());
  const [paymentConfirmationErrors, setPaymentConfirmationErrors] = useState(new Map());

  // Save payment method state
  const [savingPaymentMethods, setSavingPaymentMethods] = useState(new Set());
  const [savePaymentMethodErrors, setSavePaymentMethodErrors] = useState(new Map());

  // Subscription creation state
  const [creatingSubscriptions, setCreatingSubscriptions] = useState(new Set());
  const [subscriptionCreations, setSubscriptionCreations] = useState(new Map());
  const [subscriptionCreationErrors, setSubscriptionCreationErrors] = useState(new Map());

  // Stripe payments hook
  const { getPaymentStatus, getPaymentMethods, confirmPayment, savePaymentMethod, createSubscription } = useStripePayments();
  const [paymentFormLoading, setPaymentFormLoading] = useState(false);
  const [paymentFormError, setPaymentFormError] = useState('');
  const [autopayParams, setAutopayParams] = useState({
    dryRun: false,
    maxAmount: 0
  });
  const [isProcessingAutopay, setIsProcessingAutopay] = useState(false);
  const [autopayResults, setAutopayResults] = useState(null);
  const [showAutopayModal, setShowAutopayModal] = useState(false);
  const [showAutopayConfigModal, setShowAutopayConfigModal] = useState(false);
  const [autopayConfigData, setAutopayConfigData] = useState({
    dryRun: true,
    maxAmount: 100
  });

  // Track bills being processed for optimistic updates
  const [processingBills, setProcessingBills] = useState(new Set());

  // Track bills that have been marked as paid (to hide them from the list)
  const [paidBills, setPaidBills] = useState(new Set());

  // Debug processing state changes
  useEffect(() => {
    console.log('🔄 Processing bills state changed:', Array.from(processingBills));
  }, [processingBills]);


  // Debug paid bills state changes
  useEffect(() => {
    console.log('💰 Paid bills state changed:', Array.from(paidBills));
  }, [paidBills]);

  // Debug summary data changes
  useEffect(() => {
    console.log('📊 Summary data changed:', summaryData);
  }, [summaryData]);


  // Handle upcoming days change
  const handleUpcomingDaysChange = async (newDays) => {
    setUpcomingDays(newDays);
    await fetchUpcomingBills(newDays);
  };

  // Calculate upcoming bills from main bills list (fallback)
  // Normalize to day granularity to avoid timezone/time-of-day exclusions
  const startOfDay = (d) => { const nd = new Date(d); nd.setHours(0, 0, 0, 0); return nd; };
  const endOfDay = (d) => { const nd = new Date(d); nd.setHours(23, 59, 59, 999); return nd; };

  const calculateUpcomingBills = (billsList, days = upcomingDays) => {
    if (!billsList || billsList.length === 0) return [];

    const now = new Date();
    const today = startOfDay(now);
    const futureDate = endOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));

    console.log('🔍 Calculating upcoming bills:', {
      today: today.toISOString(),
      futureDate: futureDate.toISOString(),
      days,
      billsCount: billsList.length
    });

    const upcomingBills = billsList.filter(bill => {
      // Only include non-paid bills
      if (getEffectiveStatus(bill) === 'paid') {
        console.log('❌ Bill excluded (paid):', bill.name);
        return false;
      }

      // Filter by allowed categories only (utilities and other essential bills)
      const billCategory = (bill.category || 'others').toLowerCase();
      const isAllowedCategory = ALLOWED_BILL_CATEGORIES.includes(billCategory);
      if (!isAllowedCategory) {
        console.log('🚫 Bill excluded (not in allowed categories):', bill.name, 'category:', billCategory);
        return false;
      }

      // Check if bill has a due date - prioritize nextDueDate, fallback to dueDate
      const rawDue = bill.nextDueDate || bill.next_due_date || bill.dueDate || bill.due_date;
      if (!rawDue) {
        console.log('❌ Bill excluded (no due date):', bill.name);
        return false;
      }

      const dueDate = new Date(rawDue);
      if (isNaN(dueDate.getTime())) {
        console.log('❌ Bill excluded (invalid date):', bill.name);
        return false;
      }

      const due = new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate());
      const isUpcoming = due >= today && due <= futureDate;

      console.log('🔍 Bill check:', {
        name: bill.name,
        dueDate: dueDate.toISOString(),
        isUpcoming,
        status: getEffectiveStatus(bill),
        category: billCategory
      });

      return isUpcoming;
    }).sort((a, b) => {
      // Sort by due date - prioritize nextDueDate
      const dateA = new Date(a.nextDueDate || a.next_due_date || a.dueDate || a.due_date);
      const dateB = new Date(b.nextDueDate || b.next_due_date || b.dueDate || b.due_date);
      return dateA - dateB;
    });

    console.log('📋 Calculated upcoming bills:', upcomingBills);
    return upcomingBills;
  };

  // Extract Plaid-derived bills from transactions - only show unpaid bills for this month
  const extractPlaidBillsFromTransactions = (txns = []) => {
    console.log('🔍 extractPlaidBillsFromTransactions called with', txns.length, 'transactions');
    if (!txns || txns.length === 0) {
      console.log('⚠️ No transactions to extract bills from');
      return [];
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    // Group transactions by merchant/vendor to identify recurring bills
    const merchantGroups = {};
    txns.forEach(tx => {
      const merchant = (tx.merchant || tx.name || tx.description || '').trim();
      if (!merchant) return;

      const amount = Math.abs(typeof tx.amount === 'string' ? parseFloat(tx.amount) : (tx.amount ?? 0));
      if (amount === 0) return;

      const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
      if (isNaN(txDate.getTime())) return;
      txDate.setHours(0, 0, 0, 0);

      const key = merchant.toLowerCase();
      if (!merchantGroups[key]) {
        merchantGroups[key] = [];
      }
      merchantGroups[key].push({
        ...tx,
        amount,
        txDate
      });
    });

    // Identify recurring bills (merchants with multiple transactions) - only unpaid ones
    const unpaidBills = [];

    Object.entries(merchantGroups).forEach(([merchant, transactions]) => {
      if (transactions.length < 2) return; // Need at least 2 transactions to be considered recurring

      // Sort by date (newest first)
      transactions.sort((a, b) => b.txDate - a.txDate);

      // Get the most recent transaction
      const latest = transactions[0];
      const amount = latest.amount;

      // Check if this bill was already paid this month
      const paidThisMonth = transactions.some(tx => {
        const txMonth = tx.txDate.getMonth();
        const txYear = tx.txDate.getFullYear();
        // Allow small amount variance (±$0.50) to account for price changes
        const amountDiff = Math.abs(tx.amount - amount);
        return txMonth === currentMonth && txYear === currentYear && amountDiff <= 0.50;
      });

      if (paidThisMonth) {
        console.log(`✅ ${merchant} already paid this month - excluding from upcoming bills`);
        return; // Skip this bill - already paid
      }

      // Calculate average interval and day of month from previous transactions
      const intervals = [];
      const dayOfMonth = [];

      for (let i = 0; i < transactions.length - 1; i++) {
        const diff = transactions[i].txDate - transactions[i + 1].txDate;
        intervals.push(diff);
        dayOfMonth.push(transactions[i].txDate.getDate());
      }
      dayOfMonth.push(transactions[transactions.length - 1].txDate.getDate());

      const avgInterval = intervals.reduce((sum, interval) => sum + interval, 0) / intervals.length;
      const avgDayOfMonth = Math.round(dayOfMonth.reduce((sum, day) => sum + day, 0) / dayOfMonth.length);

      // Calculate expected due date based on pattern
      // Use the day of month from previous transactions, in the current or next month
      let expectedDueDate = new Date(currentYear, currentMonth, avgDayOfMonth);
      expectedDueDate.setHours(0, 0, 0, 0);

      // If the expected day has already passed this month, move to next month
      if (expectedDueDate < today) {
        expectedDueDate = new Date(currentYear, currentMonth + 1, avgDayOfMonth);
        expectedDueDate.setHours(0, 0, 0, 0);
      }

      // Also check based on average interval from last transaction
      const lastTxDate = new Date(latest.txDate);
      lastTxDate.setHours(0, 0, 0, 0);
      const daysSinceLastTx = Math.floor((today - lastTxDate) / (1000 * 60 * 60 * 24));
      const avgDaysInterval = avgInterval / (1000 * 60 * 60 * 24);

      // Only show if we're approaching or past the expected interval
      // If the last transaction was very recent (less than half the interval), don't show yet
      if (daysSinceLastTx < avgDaysInterval * 0.5) {
        console.log(`⏳ ${merchant} - too early to show (last paid ${daysSinceLastTx} days ago, interval is ${avgDaysInterval} days)`);
        return; // Too early to show this bill
      }

      // Determine category - handle both string and array formats
      const rawCat = latest.category || latest.categories || [];
      const catArray = Array.isArray(rawCat) ? rawCat : [rawCat];
      const cat = catArray.map(c => (typeof c === 'string' ? c.toLowerCase() : String(c || ''))).join(' ');
      let category = 'others';
      if (/utilities|electric|water|gas/.test(cat)) category = 'utilities';
      else if (/telecom|phone|internet|mobile/.test(cat)) category = 'telecom';
      else if (/rent|housing|mortgage/.test(cat)) category = 'housing';
      else if (/insurance/.test(cat)) category = 'insurance';
      else if (/subscription|streaming|entertainment/.test(cat)) category = 'subscriptions';
      else if (/loan|credit/.test(cat)) category = 'loans';

      // Determine frequency
      let frequency = 'monthly';
      if (avgDaysInterval <= 7) frequency = 'weekly';
      else if (avgDaysInterval <= 14) frequency = 'biweekly';
      else if (avgDaysInterval <= 35) frequency = 'monthly';
      else if (avgDaysInterval <= 90) frequency = 'quarterly';
      else frequency = 'yearly';

      unpaidBills.push({
        id: `plaid_${merchant}_${amount}`,
        name: merchant,
        vendor: merchant,
        amount,
        dueDate: expectedDueDate.toISOString(),
        nextDueDate: expectedDueDate.toISOString(),
        category,
        frequency,
        isRecurring: true,
        status: 'pending',
        aiDetected: true,
        source: 'plaid'
      });

      console.log(`📋 ${merchant} - unpaid bill added:`, {
        amount,
        expectedDueDate: expectedDueDate.toISOString().split('T')[0],
        lastPaid: latest.txDate.toISOString().split('T')[0],
        daysSinceLastTx,
        avgInterval: avgDaysInterval.toFixed(1),
        frequency
      });
    });

    // Also check explicit recurring transactions that might not be grouped
    const explicitRecurring = txns.filter(tx => {
      const rawCat = tx.category || tx.categories || [];
      const catArray = Array.isArray(rawCat) ? rawCat : [rawCat];
      const cat = catArray.map(c => (typeof c === 'string' ? c.toLowerCase() : String(c || ''))).join(' ');
      const isRecurring = !!tx.isRecurring || !!tx.recurring || (tx.recurringPattern && tx.recurringPattern !== 'none');
      const billCategory = /utilities|telecom|internet|phone|water|electric|rent|mortgage|insurance|subscription|streaming|loan|credit card|bill/.test(cat);

      if (!isRecurring && !billCategory) return false;

      const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
      if (isNaN(txDate.getTime())) return false;
      txDate.setHours(0, 0, 0, 0);

      // Check if already paid this month
      const txMonth = txDate.getMonth();
      const txYear = txDate.getFullYear();
      if (txMonth === currentMonth && txYear === currentYear) {
        return false; // Already paid this month, exclude
      }

      return true;
    });

    // Deduplicate explicit bills against recurring bills we already found
    explicitRecurring.forEach((t, i) => {
      const merchant = (t.merchant || t.name || '').trim().toLowerCase();
      const amount = Math.abs(typeof t.amount === 'string' ? parseFloat(t.amount) : (t.amount ?? 0));

      // Check if we already have this merchant in unpaidBills
      const alreadyAdded = unpaidBills.some(bill =>
        bill.vendor.toLowerCase() === merchant && Math.abs(bill.amount - amount) <= 0.50
      );

      if (alreadyAdded) return; // Skip, already added

      const txDate = new Date(t.date || t.createdAt || t.transaction_date);
      txDate.setHours(0, 0, 0, 0);

      // Calculate next due date based on transaction date
      let nextDueDate = new Date(txDate);
      nextDueDate.setMonth(nextDueDate.getMonth() + 1);
      nextDueDate.setHours(0, 0, 0, 0);

      // If that date is in the past, move to next month
      if (nextDueDate < today) {
        nextDueDate = new Date(today);
        nextDueDate.setMonth(nextDueDate.getMonth() + 1);
        nextDueDate.setDate(txDate.getDate()); // Use same day of month
        nextDueDate.setHours(0, 0, 0, 0);
      }

      const rawCat = t.category || t.categories || [];
      const catArray = Array.isArray(rawCat) ? rawCat : [rawCat];
      const cat = catArray.map(c => (typeof c === 'string' ? c.toLowerCase() : String(c || ''))).join(' ');
      let category = 'others';
      if (/utilities|electric|water|gas/.test(cat)) category = 'utilities';
      else if (/telecom|phone|internet|mobile/.test(cat)) category = 'telecom';
      else if (/rent|housing|mortgage/.test(cat)) category = 'housing';
      else if (/insurance/.test(cat)) category = 'insurance';
      else if (/subscription|streaming|entertainment/.test(cat)) category = 'subscriptions';
      else if (/loan|credit/.test(cat)) category = 'loans';

      unpaidBills.push({
        id: t.id || `plaid_explicit_${i}`,
        name: t.merchant || t.name || 'Bill',
        vendor: t.merchant || t.name || '',
        amount,
        dueDate: nextDueDate.toISOString(),
        nextDueDate: nextDueDate.toISOString(),
        category,
        frequency: t.recurringPattern || 'monthly',
        isRecurring: true,
        status: 'pending',
        aiDetected: true,
        source: 'plaid'
      });
    });

    console.log('💰 Unpaid recurring bills found:', unpaidBills.length);

    // Deduplicate final list
    const key = b => `${(b.vendor || '').toLowerCase()}_${b.amount.toFixed(2)}`;
    const seen = new Set();
    const deduped = unpaidBills.filter(b => {
      const k = key(b);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });

    console.log('✨ Final deduplicated unpaid Plaid bills:', deduped.length);
    return deduped;
  };

  // Calculate summary data from bills if API summary is not available
  const calculateSummaryFromBills = (billsList) => {
    if (!billsList || billsList.length === 0) {
      return {
        totalActiveBills: 0,
        totalMonthlyAmount: 0,
        upcomingBills: 0,
        overdueBills: 0,
        aiDetectedBills: 0
      };
    }

    const activeBills = billsList.filter(bill => getEffectiveStatus(bill) !== 'paid');
    const totalAmount = activeBills.reduce((sum, bill) => sum + (parseFloat(bill.amount) || 0), 0);
    const aiDetected = billsList.filter(bill => bill.aiDetected).length;

    return {
      totalActiveBills: activeBills.length,
      totalMonthlyAmount: totalAmount,
      upcomingBills: activeBills.length,
      overdueBills: 0, // Would need date comparison for accurate count
      aiDetectedBills: aiDetected
    };
  };

  // Calculate active bills within the selected timeframe
  const calculateActiveBillsInTimeframe = (billsList, days) => {
    if (!billsList || billsList.length === 0) return 0;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const futureDate = new Date(today);
    futureDate.setDate(futureDate.getDate() + days);

    // Define allowed bill categories - only utilities
    const allowedCategories = ['utilities'];

    return billsList.filter(bill => {
      // Only count non-paid bills
      if (getEffectiveStatus(bill) === 'paid') return false;

      // Filter by allowed categories only (utilities and other essential bills)
      const billCategory = (bill.category || 'others').toLowerCase();
      const isAllowedCategory = ALLOWED_BILL_CATEGORIES.includes(billCategory);
      if (!isAllowedCategory) return false;

      // Check if bill has a due date within the timeframe
      const rawDue = bill.nextDueDate || bill.next_due_date || bill.dueDate || bill.due_date;
      if (!rawDue) return false;

      const dueDate = new Date(rawDue);
      if (isNaN(dueDate.getTime())) return false;

      dueDate.setHours(0, 0, 0, 0);
      return dueDate >= today && dueDate <= futureDate;
    }).length;
  };

  // Calculate total amount of active bills within the selected timeframe
  const calculateActiveBillsAmountInTimeframe = (billsList, days) => {
    if (!billsList || billsList.length === 0) return 0;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const futureDate = new Date(today);
    futureDate.setDate(futureDate.getDate() + days);

    // Define allowed bill categories - only utilities
    const allowedCategories = ['utilities'];

    return billsList.filter(bill => {
      // Only count non-paid bills
      if (getEffectiveStatus(bill) === 'paid') return false;

      // Filter by allowed categories only (utilities and other essential bills)
      const billCategory = (bill.category || 'others').toLowerCase();
      const isAllowedCategory = ALLOWED_BILL_CATEGORIES.includes(billCategory);
      if (!isAllowedCategory) return false;

      // Check if bill has a due date within the timeframe
      const rawDue = bill.nextDueDate || bill.next_due_date || bill.dueDate || bill.due_date;
      if (!rawDue) return false;

      const dueDate = new Date(rawDue);
      if (isNaN(dueDate.getTime())) return false;

      dueDate.setHours(0, 0, 0, 0);
      return dueDate >= today && dueDate <= futureDate;
    }).reduce((sum, bill) => {
      const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
      return sum + amount;
    }, 0);
  };

  // Get effective status of a bill (considering optimistic updates)
  const getEffectiveStatus = (bill) => {
    const isProcessing = processingBills.has(bill.id);
    const isPaid = paidBills.has(bill.id);
    const originalStatus = bill.status || 'pending';
    const effectiveStatus = isPaid || isProcessing ? 'paid' : originalStatus;

    console.log('🔍 getEffectiveStatus for bill:', bill.id, {
      isProcessing,
      isPaid,
      originalStatus,
      effectiveStatus,
      processingBills: Array.from(processingBills),
      paidBills: Array.from(paidBills)
    });

    return effectiveStatus;
  };

  // Prepare backend params - exclude status filter and sorting (filter/sort on frontend instead)
  // Only send parameters that the backend accepts
  const backendParams = React.useMemo(() => {
    const params = {};

    // Only include backend-compatible filters with valid values
    if (filters.category && filters.category !== '') {
      params.category = filters.category;
    }

    // Do NOT include sortBy and sortOrder - backend doesn't accept them, we'll sort on frontend
    // Do NOT include status filter, limit, or offset - we'll filter/paginate on frontend
    return params;
  }, [filters.category]);

  // Use the hook with pagination parameters (without status filter)
  const {
    bills: allBills,
    pagination,
    loading: billsLoading,
    error: billsError,
    createBill,
    updateBill,
    deleteBill,
    markBillAsPaid,
    detectBills,
    getBillById,
    processAutopay,
    refetch,
    setParams
  } = useBills(backendParams, isAuthenticated);

  // Filter and sort bills on frontend (from backend response)
  const filteredBills = React.useMemo(() => {
    if (!allBills || !Array.isArray(allBills)) return [];

    let result = [...allBills];

    // Filter by status on frontend
    if (filters.status && filters.status !== '') {
      result = result.filter(bill => {
        const effectiveStatus = getEffectiveStatus(bill).toLowerCase();
        const filterStatus = filters.status.toLowerCase();

        // Handle "active" status (not paid)
        if (filterStatus === 'active') {
          return effectiveStatus !== 'paid';
        }

        // For other statuses, match exactly
        return effectiveStatus === filterStatus;
      });
    }

    // Sort on frontend (backend doesn't accept sortBy/sortOrder)
    if (filters.sortBy && filters.sortBy !== '' && filters.sortOrder && filters.sortOrder !== '') {
      result.sort((a, b) => {
        let aValue, bValue;

        switch (filters.sortBy) {
          case 'amount':
            aValue = typeof a.amount === 'number' ? a.amount : parseFloat(a.amount) || 0;
            bValue = typeof b.amount === 'number' ? b.amount : parseFloat(b.amount) || 0;
            break;
          case 'due_date':
            aValue = a.dueDate || a.due_date || a.nextDueDate || a.next_due_date || '';
            bValue = b.dueDate || b.due_date || b.nextDueDate || b.next_due_date || '';
            aValue = aValue ? new Date(aValue).getTime() : 0;
            bValue = bValue ? new Date(bValue).getTime() : 0;
            break;
          case 'name':
            aValue = (a.name || '').toLowerCase();
            bValue = (b.name || '').toLowerCase();
            break;
          case 'vendor':
            aValue = (a.vendor || a.merchant || '').toLowerCase();
            bValue = (b.vendor || b.merchant || '').toLowerCase();
            break;
          default:
            return 0;
        }

        if (aValue < bValue) return filters.sortOrder === 'asc' ? -1 : 1;
        if (aValue > bValue) return filters.sortOrder === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return result;
  }, [allBills, filters.status, filters.sortBy, filters.sortOrder]);

  // Paginate filtered bills on frontend
  const bills = React.useMemo(() => {
    const startIndex = (currentPage - 1) * billsPerPage;
    const endIndex = startIndex + billsPerPage;
    return filteredBills.slice(startIndex, endIndex);
  }, [filteredBills, currentPage, billsPerPage]);

  // Update pagination based on filtered bills
  useEffect(() => {
    const total = filteredBills.length;
    setTotalBills(total);
    setTotalPages(Math.ceil(total / billsPerPage));

    // Reset to page 1 if current page is beyond available pages
    if (currentPage > Math.ceil(total / billsPerPage) && total > 0) {
      setCurrentPage(1);
    }
  }, [filteredBills, billsPerPage, currentPage]);

  // Calculate summary data for top cards
  const summaryCardsData = React.useMemo(() => {
    if (!allBills || !Array.isArray(allBills)) {
      return {
        totalDue: 0,
        upcoming: 0,
        calendarView: 0
      };
    }

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const next30Days = new Date(today);
    next30Days.setDate(next30Days.getDate() + 30);
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const currentMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    // Total Due: Sum of all unpaid bills
    const totalDue = allBills.reduce((sum, bill) => {
      const status = getEffectiveStatus(bill);
      if (status === 'paid') return sum;
      const amount = typeof bill.amount === 'number' ? bill.amount : parseFloat(bill.amount) || 0;
      return sum + amount;
    }, 0);

    // Upcoming: Sum of bills due in next 30 days
    const upcoming = allBills.reduce((sum, bill) => {
      const status = getEffectiveStatus(bill);
      if (status === 'paid') return sum;

      const dueDateValue = bill.nextDueDate || bill.next_due_date || bill.dueDate || bill.due_date;
      if (!dueDateValue) return sum;

      const dueDate = new Date(dueDateValue);
      if (dueDate >= today && dueDate <= next30Days) {
        const amount = typeof bill.amount === 'number' ? bill.amount : parseFloat(bill.amount) || 0;
        return sum + amount;
      }
      return sum;
    }, 0);

    // Calendar View: Count of bills in current month
    const calendarView = allBills.filter(bill => {
      const dueDateValue = bill.nextDueDate || bill.next_due_date || bill.dueDate || bill.due_date;
      if (!dueDateValue) return false;

      const dueDate = new Date(dueDateValue);
      return dueDate >= currentMonthStart && dueDate <= currentMonthEnd;
    }).length;

    return {
      totalDue,
      upcoming,
      calendarView
    };
  }, [allBills]);

  // Helper: Check if a bill matches a transaction in the current month
  const checkBillPaymentStatus = useCallback((bill, billDate) => {
    if (!recentTransactions || recentTransactions.length === 0) return 'unknown';

    // Safety check for bill date
    if (!billDate) return 'unknown';

    const billMonth = billDate.getMonth();
    const billYear = billDate.getFullYear();
    const billAmount = typeof bill.amount === 'number' ? bill.amount : parseFloat(bill.amount) || 0;

    // Normalize bill name for matching
    const normalizeName = (name) => name.toLowerCase().replace(/[^a-z0-9]/g, '');
    const billName = normalizeName(bill.name || bill.merchant || bill.vendor || '');

    // Find matching transaction
    const matchingTx = recentTransactions.find(tx => {
      // 1. Date Check: Must be in same month and year
      const txDate = new Date(tx.date || tx.datetime || tx.createdAt);
      if (txDate.getMonth() !== billMonth || txDate.getFullYear() !== billYear) {
        return false;
      }

      // 2. Amount Check: Loose match (within $1)
      const txAmount = Math.abs(typeof tx.amount === 'number' ? tx.amount : parseFloat(tx.amount) || 0);
      if (Math.abs(txAmount - billAmount) > 1.0) {
        return false;
      }

      // 3. Name Check: Fuzzy match
      const txName = normalizeName(tx.name || tx.merchant_name || tx.description || '');
      return txName.includes(billName) || billName.includes(txName);
    });

    return matchingTx ? 'paid' : 'unpaid';
  }, [recentTransactions]);

  // Calculate bills by day of week with bill details
  const billsByDayOfWeek = React.useMemo(() => {
    if (!allBills || !Array.isArray(allBills)) {
      return {
        Monday: { amount: 0, bills: [] },
        Tuesday: { amount: 0, bills: [] },
        Wednesday: { amount: 0, bills: [] },
        Thursday: { amount: 0, bills: [] },
        Friday: { amount: 0, bills: [] },
        Saturday: { amount: 0, bills: [] },
        Sunday: { amount: 0, bills: [] }
      };
    }

    const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const result = {
      Monday: { amount: 0, bills: [] },
      Tuesday: { amount: 0, bills: [] },
      Wednesday: { amount: 0, bills: [] },
      Thursday: { amount: 0, bills: [] },
      Friday: { amount: 0, bills: [] },
      Saturday: { amount: 0, bills: [] },
      Sunday: { amount: 0, bills: [] }
    };

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const currentMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    allBills.forEach(bill => {
      const status = getEffectiveStatus(bill);
      if (status === 'paid') return;

      const dueDateValue = bill.nextDueDate || bill.next_due_date || bill.dueDate || bill.due_date;
      if (!dueDateValue) return;

      const dueDate = new Date(dueDateValue);
      // Reset time to compare dates only
      const compareDate = new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate());

      // Filter: Must be in current month AND upcoming (today or future)
      if (compareDate < today || compareDate < currentMonthStart || compareDate > currentMonthEnd) {
        return;
      }

      const dayName = daysOfWeek[dueDate.getDay()];
      const amount = typeof bill.amount === 'number' ? bill.amount : parseFloat(bill.amount) || 0;

      if (result.hasOwnProperty(dayName)) {
        result[dayName].amount += amount;
        result[dayName].bills.push({
          id: bill.id || bill.bill_id || bill._id,
          name: bill.name || bill.merchant || bill.vendor || bill.description || 'Bill',
          amount: amount,
          dueDate: dueDateValue,
          nextDueDate: bill.nextDueDate // Ensure nextDueDate is passed for the UI
        });
      }
    });

    return result;
  }, [allBills]);

  // Calendar state for bills calendar
  const [calendarMonth, setCalendarMonth] = React.useState(new Date());

  // Calculate bills for calendar view - using allBills (includes live Plaid and backend data)
  const calendarBillsData = React.useMemo(() => {
    if (!allBills || !Array.isArray(allBills)) {
      return new Map();
    }

    const billsMap = new Map();
    const monthStart = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
    monthStart.setHours(0, 0, 0, 0);
    const monthEnd = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0);
    monthEnd.setHours(23, 59, 59, 999);

    // Process all bills from allBills (includes live Plaid bills and backend bills)
    allBills.forEach(bill => {
      // Check multiple date fields to capture all bill dates from different sources
      const dueDateValue = bill.nextDueDate || bill.next_due_date || bill.dueDate || bill.due_date;
      if (!dueDateValue) return;

      try {
        const dueDate = new Date(dueDateValue);
        dueDate.setHours(0, 0, 0, 0);

        // Include all bills (paid and unpaid) for calendar view
        if (dueDate >= monthStart && dueDate <= monthEnd) {
          const dateKey = format(dueDate, 'yyyy-MM-dd');
          if (!billsMap.has(dateKey)) {
            billsMap.set(dateKey, []);
          }
          billsMap.get(dateKey).push(bill);
        }
      } catch (e) {
        console.warn('Invalid date for bill:', bill.id, dueDateValue);
      }
    });

    return billsMap;
  }, [allBills, calendarMonth]);

  // Calculate upcoming bills for calendar highlighting
  const upcomingBillsCalendarData = React.useMemo(() => {
    if (!upcomingBills || !Array.isArray(upcomingBills) || upcomingBills.length === 0) {
      return new Map();
    }

    const upcomingMap = new Map();
    const monthStart = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
    monthStart.setHours(0, 0, 0, 0);
    const monthEnd = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0);
    monthEnd.setHours(23, 59, 59, 999);

    // Process upcoming bills (already filtered by calculateUpcomingBills)
    upcomingBills.forEach(bill => {
      const dueDateValue = bill.nextDueDate || bill.next_due_date || bill.dueDate || bill.due_date;
      if (!dueDateValue) return;

      try {
        const dueDate = new Date(dueDateValue);
        dueDate.setHours(0, 0, 0, 0);

        // Only include bills within the current calendar month
        if (dueDate >= monthStart && dueDate <= monthEnd) {
          const dateKey = format(dueDate, 'yyyy-MM-dd');
          if (!upcomingMap.has(dateKey)) {
            upcomingMap.set(dateKey, []);
          }
          upcomingMap.get(dateKey).push(bill);
        }
      } catch (e) {
        console.warn('Invalid date for upcoming bill:', bill.id, dueDateValue);
      }
    });

    return upcomingMap;
  }, [upcomingBills, calendarMonth]);

  // Update backend params when filters change (excluding status)
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      // Only update params if we have valid parameters to send
      // Empty object is fine - backend should return all bills
      console.log('🔄 Updating backend params:', backendParams);
      setParams(backendParams);
    }
  }, [isAuthenticated, authLoading, setParams, backendParams]);

  // REMOVED: Auto-calculate logic - only use data from fetchUpcomingBills
  // This was causing intermediate/incorrect data to show before the main fetch completes

  // Fetch payment statuses when bills are loaded
  useEffect(() => {
    if (bills && bills.length > 0 && isAuthenticated) {
      console.log('🔄 Bills loaded, fetching payment statuses...');
      fetchAllPaymentStatuses();
    }
  }, [bills, isAuthenticated]);

  // Fetch saved payment methods when authenticated - only once
  const hasFetchedPaymentMethods = useRef(false);
  useEffect(() => {
    if (isAuthenticated && !authLoading && !hasFetchedPaymentMethods.current) {
      console.log('🔄 User authenticated, fetching saved payment methods...');
      hasFetchedPaymentMethods.current = true;
      fetchSavedPaymentMethods();
    }
  }, [isAuthenticated, authLoading]);

  // Trigger bills fetch when authentication becomes available
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      // Immediately fetch critical data; internal calls handle debouncing/rate limits
      refetch();
      fetchSummaryData();
    }
  }, [isAuthenticated, authLoading, refetch]);

  // Subscribe to automatic data refresh (every 15 minutes or on token refresh)
  useDataRefresh(() => {
    if (isAuthenticated && !authLoading) {
      console.log('🔄 Bills: Auto-refreshing bills data...');
      refetch();
      fetchSummaryData();
    }
  }, [isAuthenticated, authLoading, refetch]);

  // Initial fetch for upcoming bills - clear state first to avoid showing old data
  useEffect(() => {
    if (isAuthenticated && !authLoading && !hasInitializedUpcomingBills.current) {
      // Clear any existing data first to avoid showing stale data
      setUpcomingBills([]);
      fetchUpcomingBills(upcomingDays);
      hasInitializedUpcomingBills.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, authLoading]);

  // Refresh upcoming bills when period/days change (but not on initial load)
  useEffect(() => {
    if (hasInitializedUpcomingBills.current) {
      // Clear existing data before fetching new data
      setUpcomingBills([]);
      fetchUpcomingBills(upcomingDays);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [upcomingDays]);

  // Lock body scroll when Add Bill modal is open
  useEffect(() => {
    if (showAddForm) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    // Cleanup on unmount
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showAddForm]);

  // Lock body scroll when Edit Bill modal is open
  useEffect(() => {
    if (showEditForm) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    // Cleanup on unmount
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showEditForm]);

  // Lock body scroll when AI Detection modal is open
  useEffect(() => {
    if (showAiDetectionModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    // Cleanup on unmount
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showAiDetectionModal]);

  // Lock body scroll when Bill Details modal is open
  useEffect(() => {
    if (showBillDetailsModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    // Cleanup on unmount
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showBillDetailsModal]);

  // Pagination is now handled by frontend filtering (see filteredBills useEffect above)

  // Pagination handlers
  const goToPrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const goToNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const hasPrevPage = currentPage > 1;
  const hasNextPage = currentPage < totalPages;

  // Filter handlers
  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
    setCurrentPage(1); // Reset to first page when filters change
  };

  const clearFilters = () => {
    console.log('🔄 Clearing all filters...');
    setFilters({
      category: '',
      status: '',
      sortBy: '',
      sortOrder: ''
    });
    setCurrentPage(1);
    // Force re-render of Select components
    setFilterResetKey(prev => prev + 1);
    // Force refetch to get all bills without filters
    if (isAuthenticated && !authLoading) {
      console.log('🔄 Refetching bills after clearing filters...');
      refetch();
    }
    console.log('✅ Filters cleared');
  };


  // Handle AI detection parameter changes
  const handleAiParamChange = (key, value) => {
    setAiDetectionParams(prev => ({
      ...prev,
      [key]: parseInt(value) || 0
    }));
  };

  // Handle AI detection modal close
  const handleCloseAiModal = () => {
    setShowAiDetectionModal(false);
    setAiDetectionResults(null);
  };

  // Handle autopay modal close
  const handleCloseAutopayModal = () => {
    setShowAutopayModal(false);
    setAutopayResults(null);
  };

  // Handle autopay configuration
  const handleOpenAutopayConfig = () => {
    setAutopayConfigData({
      dryRun: true,
      maxAmount: 100
    });
    setShowAutopayConfigModal(true);
  };

  // Handle autopay configuration submission
  const handleAutopayConfigSubmit = async (e) => {
    e.preventDefault();
    setShowAutopayConfigModal(false);

    // Update autopay parameters with form data
    setAutopayParams({
      dryRun: autopayConfigData.dryRun,
      maxAmount: parseFloat(autopayConfigData.maxAmount) || 0
    });

    // Process autopay with new parameters
    await handleProcessAutopay();
  };

  // Handle autopay configuration close
  const handleCloseAutopayConfig = () => {
    setShowAutopayConfigModal(false);
  };

  // Function to get bill details by ID
  const handleGetBillDetails = async (billId) => {
    setBillDetailsLoading(true);
    setPaymentInfoLoading(true);
    try {
      console.log('🔄 Getting bill details for ID:', billId);
      const response = await getBillById(billId);
      console.log('✅ Bill details retrieved:', response.data);

      if (response.data && response.data.success) {
        setSelectedBill(response.data.data);
        setShowBillDetailsModal(true);

        // Fetch payment information in parallel
        await Promise.allSettled([
          fetchPaymentHistory(billId),
          fetchPaymentMethods(billId),
          fetchBillPaymentStatus(billId)
        ]);

        toast.success('Bill details loaded successfully');
      } else {
        toast.error('Failed to load bill details');
      }

      return response.data;
    } catch (error) {
      console.error('❌ Error getting bill details:', error);
      toast.error('Failed to load bill details');
      throw error;
    } finally {
      setBillDetailsLoading(false);
      setPaymentInfoLoading(false);
    }
  };

  // Fetch payment history for a bill
  const fetchPaymentHistory = async (billId) => {
    try {
      const response = await BillService.getBillPaymentHistory(billId);
      setPaymentHistory(response.data?.data || []);
    } catch (error) {
      console.error('❌ Error fetching payment history:', error);
      setPaymentHistory([]);
    }
  };

  // Fetch payment methods for a bill
  const fetchPaymentMethods = async (billId) => {
    try {
      const response = await BillService.getBillPaymentMethods(billId);
      setPaymentMethods(response.data?.data || []);
    } catch (error) {
      console.error('❌ Error fetching payment methods:', error);
      setPaymentMethods([]);
    }
  };

  // Fetch payment status for a bill
  const fetchBillPaymentStatus = async (billId) => {
    try {
      const response = await BillService.getBillPaymentStatus(billId);
      setPaymentStatus(response.data?.data || null);
    } catch (error) {
      console.error('❌ Error fetching payment status:', error);
      setPaymentStatus(null);
    }
  };

  // Handle bill details modal close
  const handleCloseBillDetailsModal = () => {
    setShowBillDetailsModal(false);
    setSelectedBill(null);
    // Clear payment information
    setPaymentHistory([]);
    setPaymentMethods([]);
    setPaymentStatus(null);
    setPaymentInfoLoading(false);
  };

  // Handle bill edit
  const handleEditBill = (bill) => {
    // Format dates properly - prioritize nextDueDate, fallback to dueDate
    const nextDueDateValue = bill.nextDueDate || bill.next_due_date || bill.dueDate || bill.due_date;

    // Convert to YYYY-MM-DD format for date input
    const formatDateForInput = (dateValue) => {
      if (!dateValue) return '';
      try {
        const date = new Date(dateValue);
        if (isNaN(date.getTime())) return '';
        return date.toISOString().split('T')[0];
      } catch (e) {
        return '';
      }
    };

    setEditFormData({
      id: bill.id || bill._id || '',
      name: bill.name || '',
      vendor: bill.vendor || bill.merchant || '',
      amount: bill.amount || '',
      nextDueDate: formatDateForInput(nextDueDateValue),
      category: bill.category || 'others',
      frequency: bill.frequency || 'monthly',
      isRecurring: bill.isRecurring !== undefined ? bill.isRecurring : true,
      autopayEnabled: bill.autopayEnabled || false,
      notificationDaysBefore: bill.notificationDaysBefore || 3,
      lateFeeAmount: bill.lateFeeAmount || 0,
      notes: bill.notes || ''
    });
    setSelectedBill(bill); // Also set selectedBill for safety
    setShowEditForm(true);
    setEditFormError('');
  };

  // Handle bill edit form submission
  const handleEditBillSubmit = async (e) => {
    e.preventDefault();
    setEditFormLoading(true);
    setEditFormError('');

    try {
      console.log('🔄 Updating bill with form data:', editFormData);

      // Prepare update data matching API spec: { name, amount, category, frequency, nextDueDate }
      const updateData = {
        name: editFormData.name?.trim() || '',
        amount: parseFloat(editFormData.amount) || 0,
        category: editFormData.category || 'others',
        frequency: editFormData.frequency || 'monthly',
        nextDueDate: editFormData.nextDueDate
          ? new Date(editFormData.nextDueDate).toISOString()
          : null
      };

      // Validate required fields
      if (!updateData.name) {
        setEditFormError('Name is required.');
        return;
      }

      if (updateData.amount <= 0) {
        setEditFormError('Amount must be greater than 0.');
        return;
      }

      if (!updateData.nextDueDate) {
        setEditFormError('Next due date is required.');
        return;
      }

      console.log('✅ Validation passed, updating bill with data:', updateData);

      // Get bill ID from editFormData or selectedBill
      const billId = editFormData.id || selectedBill?.id || selectedBill?._id;
      if (!billId) {
        setEditFormError('Bill ID is missing. Please try again.');
        return;
      }

      await updateBill(billId, updateData);

      setShowEditForm(false);
      setEditFormData({});
      setEditFormError('');
      toast.success('Bill updated successfully!');

      // Refresh data
      await refetch();
      fetchSummaryData();
      fetchUpcomingBills(upcomingDays);

    } catch (error) {
      console.error("Error updating bill:", error);
      setEditFormError('Failed to update bill. Please try again.');
      toast.error('Failed to update bill. Please try again.');
    } finally {
      setEditFormLoading(false);
    }
  };

  // Handle edit form close
  const handleCloseEditForm = () => {
    setShowEditForm(false);
    setEditFormData({});
    setEditFormError('');
  };

  // Handle bill delete
  const handleDeleteBill = (bill) => {
    setBillToDelete(bill);
    setShowDeleteConfirm(true);
  };

  // Confirm bill deletion
  const confirmDeleteBill = async () => {
    if (!billToDelete) return;

    setDeleteLoading(true);
    try {
      console.log('🔄 Deleting bill:', billToDelete.id);
      await deleteBill(billToDelete.id);

      setShowDeleteConfirm(false);
      setBillToDelete(null);
      toast.success('Bill deleted successfully!');

      // Refresh data
      await refetch();
      fetchSummaryData();
      fetchUpcomingBills(upcomingDays);

    } catch (error) {
      console.error('❌ Error deleting bill:', error);
      toast.error('Failed to delete bill. Please try again.');
    } finally {
      setDeleteLoading(false);
    }
  };

  // Handle delete confirmation close
  const handleCloseDeleteConfirm = () => {
    setShowDeleteConfirm(false);
    setBillToDelete(null);
  };

  // Function to process autopay (disabled for now)
  /*
  const handleProcessAutopay = async () => {
    try {
      setIsProcessingAutopay(true);
      const response = await processAutopay(autopayParams);
      setAutopayResults(response.data.data);
      setShowAutopayModal(true);
      toast.success('Autopay processing completed successfully');
      await refetch();
      await fetchSummaryData();
    } catch (error) {
      toast.error('Failed to process autopay');
    } finally {
      setIsProcessingAutopay(false);
    }
  };
  */

  // Fetch summary data
  const fetchSummaryData = async () => {
    if (!isAuthenticated || authLoading) return;

    setSummaryLoading(true);
    try {
      console.log('🔄 Fetching bills summary data...');
      const response = await BillService.getBillsSummary();
      console.log('✅ Bills summary response:', response.data);

      if (response.data && response.data.success) {
        console.log('📊 Setting summary data:', response.data.data);
        setSummaryData(response.data.data);
      } else {
        console.log('⚠️ Summary response not successful:', response.data);
      }
    } catch (error) {
      console.error('❌ Error fetching bills summary:', error);
    } finally {
      setSummaryLoading(false);
    }
  };

  // Fetch upcoming bills (robust extraction of backend shapes mapped from Plaid)
  const fetchUpcomingBills = useCallback(async (days = 30) => {
    if (!isAuthenticated || authLoading) {
      // Clear data if not authenticated
      setUpcomingBills([]);
      return;
    }

    // Clear existing data at the start of fetch to avoid showing stale data
    setUpcomingBills([]);

    // Normalize various backend bill shapes to a single shape the UI expects
    const normalizeBill = (raw, idx) => {
      const amount = typeof raw.amount === 'string' ? parseFloat(raw.amount) : (raw.amount ?? 0);
      const due = raw.due_date || raw.dueDate || raw.next_due_date || raw.nextDueDate || raw.next_payment_date;
      return {
        id: raw.id || raw.bill_id || raw._id || `${idx}`,
        name: raw.name || raw.merchant || raw.vendor || raw.description || 'Bill',
        vendor: raw.vendor || raw.merchant || raw.name || '',
        amount,
        dueDate: due ? new Date(due).toISOString() : null,
        nextDueDate: raw.nextDueDate || raw.next_due_date || null,
        category: raw.category || raw.type || 'others',
        frequency: raw.frequency || raw.interval || 'monthly',
        isRecurring: raw.isRecurring ?? true,
        status: raw.status || 'pending',
        aiDetected: !!raw.aiDetected
      };
    };

    setUpcomingLoading(true);
    setPlaidBillsLoading(true);
    try {
      console.log('🔄 Fetching upcoming bills for', days, 'days...');
      const [upcomingRes, txRes] = await Promise.all([
        BillService.getUpcomingBills({ days }).catch(() => null),
        // Pull recent transactions to infer Plaid bills
        TransactionService.getTransactions({ limit: 500 }).catch(() => null)
      ]);

      console.log('✅ Upcoming bills response:', upcomingRes?.data);
      console.log('✅ Transactions for Plaid-bill extraction:', txRes?.data);

      let upstream = [];
      const body = upcomingRes?.data;
      if (body) {
        if (Array.isArray(body)) upstream = body; // rare: API returns array
        else if (Array.isArray(body.data)) upstream = body.data;
        else if (Array.isArray(body.results)) upstream = body.results;
        else if (Array.isArray(body.bills)) upstream = body.bills;
        else if (Array.isArray(body?.data?.items)) upstream = body.data.items;
      }

      const normalized = (upstream || []).map(normalizeBill).filter(b => !!(b.dueDate || b.nextDueDate));
      console.log('📋 Normalized backend bills:', normalized.length);

      let allPlaidBills = [];
      const txData = txRes?.data?.data?.transactions || txRes?.data?.transactions || txRes?.data?.data || txRes?.data || [];
      console.log('📊 Transaction data type:', Array.isArray(txData) ? 'array' : typeof txData);
      console.log('📊 Transaction data length:', Array.isArray(txData) ? txData.length : 'N/A');

      if (Array.isArray(txData)) {
        // Extract ALL Plaid bills (no date filtering in extraction)
        allPlaidBills = extractPlaidBillsFromTransactions(txData);
        console.log('💳 Extracted Plaid bills:', allPlaidBills.length);
        console.log('💳 Sample Plaid bills:', allPlaidBills.slice(0, 3));
        setPlaidBills(allPlaidBills);
        setRecentTransactions(txData); // Store raw transactions for calendar status check
      } else if (Array.isArray(txData?.results)) {
        // Extract ALL Plaid bills (no date filtering in extraction)
        allPlaidBills = extractPlaidBillsFromTransactions(txData.results);
        console.log('💳 Extracted Plaid bills from results:', allPlaidBills.length);
        console.log('💳 Sample Plaid bills:', allPlaidBills.slice(0, 3));
        setPlaidBills(allPlaidBills);
        setRecentTransactions(txData.results); // Store raw transactions for calendar status check
      }

      // Merge backend bills with Plaid bills, then use calculateUpcomingBills to filter
      const allBills = [...normalized, ...allPlaidBills];
      console.log('📦 Total bills before filtering:', allBills.length);

      // Use calculateUpcomingBills to filter by timeframe and allowed categories
      // This function handles: date range, category filtering, and sorting
      const upcomingBillsFiltered = calculateUpcomingBills(allBills, days);
      console.log('✅ Bills after filtering (category + date range):', upcomingBillsFiltered.length);

      // Use only the filtered bills - no fallback
      setUpcomingBills(upcomingBillsFiltered);
    } catch (error) {
      console.error('❌ Error fetching upcoming bills:', error);
      // On error, set empty array - no fallback
      setUpcomingBills([]);
    } finally {
      setUpcomingLoading(false);
      setPlaidBillsLoading(false);
    }
  }, [isAuthenticated, authLoading, bills, calculateUpcomingBills]);

  // Debug: Log bills data
  useEffect(() => {
    console.log('🔍 Bills Page - Current state:', {
      billsCount: bills?.length || 0,
      billsLoading,
      billsError: billsError?.message,
      isAuthenticated,
      authLoading,
      currentPage,
      totalPages,
      totalBills,
      bills: bills?.slice(0, 2) // Log first 2 bills for debugging
    });
  }, [bills, billsLoading, billsError, isAuthenticated, authLoading, currentPage, totalPages, totalBills]);

  // Handle bills errors
  useEffect(() => {
    if (billsError) {
      console.error('🔍 Bills Error Details:', billsError);

      // Check for different types of errors
      if (billsError.message?.includes('Authentication failed') || billsError.message?.includes('401') || billsError?.response?.status === 401) {
        toast.error('Authentication expired. Please refresh the page or log in again.');
      } else if (billsError.message?.includes('Rate limit') || billsError?.response?.status === 429) {
        toast.error('Too many requests. Please wait a moment and try again.');
        // Auto-retry after a delay for rate limiting
        setTimeout(() => {
          refetch();
        }, 10000);
      } else if (billsError.request && !billsError.response) {
        // Network/CORS error
        toast.error('Network error. Please check your connection and try again.');
      } else {
        toast.error(`Failed to load bills: ${billsError?.response?.data?.message || billsError?.message || 'Unknown error'}`);
      }
    }
  }, [billsError, refetch]);



  const scanForBills = async () => {
    setIsScanning(true);
    try {
      console.log('🔄 Starting AI bill detection with params:', aiDetectionParams);

      // Use the detectBills function from the hook and pass the parameters
      const response = await detectBills(aiDetectionParams);
      console.log('✅ AI detection response:', response);

      // Handle the response - detectBills from useBills hook returns the response directly
      console.log('🔍 Full response structure:', JSON.stringify(response, null, 2));

      if (response && response.data) {
        // Handle different response structures
        const detectionData = response.data.data || response.data;
        console.log('📋 AI Detection data:', detectionData);
        console.log('📋 AI Detection patterns:', detectionData.patterns);
        if (detectionData.patterns && detectionData.patterns.length > 0) {
          console.log('📋 First pattern sample (full):', JSON.stringify(detectionData.patterns[0], null, 2));
          console.log('📋 First pattern keys:', Object.keys(detectionData.patterns[0]));
        }
        setAiDetectionResults(detectionData);
        setShowAiDetectionModal(true);

        // Show appropriate message based on results
        const detectedCount = detectionData.detected || detectionData.patterns?.length || 0;
        if (detectedCount > 0) {
          toast.success(`AI detected ${detectedCount} potential bills!`);
        } else {
          toast(detectionData.message || 'No bills detected. Try adjusting the parameters.', {
            icon: 'ℹ️',
            style: {
              background: '#3b82f6',
              color: '#fff',
            },
          });
        }

        // Refresh bills list if any were detected
        if (detectedCount > 0) {
          await refetch();
          fetchSummaryData();
          fetchUpcomingBills(upcomingDays);
        }
      } else {
        console.error('❌ Invalid response structure:', response);
        toast.error('AI detection failed. Please try again.');
      }
    } catch (error) {
      console.error("Error scanning for bills:", error);

      // More specific error handling
      if (error.response?.status === 401) {
        toast.error('Authentication expired. Please refresh the page.');
      } else if (error.response?.status === 403) {
        toast.error('Access denied. Please check your permissions.');
      } else if (error.response?.status >= 500) {
        toast.error('Server error. Please try again later.');
      } else if (error.code === 'NETWORK_ERROR' || !error.response) {
        toast.error('Network error. Please check your connection.');
      } else {
        toast.error('Failed to detect bills. Please try again.');
      }
    } finally {
      setIsScanning(false);
    }
  };

  const handleSettingsClick = () => {
    navigate('/user');
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 100);
  };


  // Handle mark as paid - open payment form
  const handleMarkAsPaid = (bill) => {
    setBillToPay(bill);
    setPaymentFormData({
      paidAmount: bill.amount || '',
      paidDate: new Date().toISOString().split('T')[0] // Today's date in YYYY-MM-DD format
    });
    setShowPaymentForm(true);
    setPaymentFormError('');
  };

  // Handle Stripe payment - show inline payment form
  const handleStripePayment = (bill) => {
    console.log('🔄 handleStripePayment - Opening inline Stripe payment for bill:', bill);
    setBillForInlinePayment(bill);
    setShowInlinePayment(true);
  };

  // Handle canceling inline payment
  const handleCancelInlinePayment = () => {
    console.log('🔄 handleCancelInlinePayment - Canceling inline payment');
    setShowInlinePayment(false);
    setBillForInlinePayment(null);
  };

  // Handle successful Stripe payment
  const handleStripePaymentSuccess = (paymentData) => {
    console.log('✅ handleStripePaymentSuccess - Payment successful:', paymentData);

    // Mark bill as paid optimistically
    setPaidBills(prev => {
      const newSet = new Set(prev).add(paymentData.billId);
      console.log('✅ Optimistic update: Bill marked as paid via Stripe', {
        billId: paymentData.billId,
        paidBills: Array.from(newSet)
      });
      return newSet;
    });

    // Close inline payment form
    setShowInlinePayment(false);
    setBillForInlinePayment(null);

    // Show success message
    toast.success(`Payment of $${(paymentData.amount / 100).toFixed(2)} processed successfully!`);

    // Refresh bills list
    refetch();
  };

  // Fetch payment status for a bill
  const fetchPaymentStatus = async (bill) => {
    // Only fetch if bill has a payment intent ID
    if (!bill.paymentIntentId) {
      console.log('⚠️ No payment intent ID for bill:', bill.id);
      return;
    }

    console.log('🔄 Fetching payment status for bill:', bill.id, 'paymentIntentId:', bill.paymentIntentId);

    // Mark as loading
    setLoadingPaymentStatuses(prev => new Set(prev).add(bill.id));

    try {
      const result = await getPaymentStatus(bill.paymentIntentId);

      if (result.success) {
        console.log('✅ Payment status fetched for bill:', bill.id, result.data);
        setPaymentStatuses(prev => new Map(prev).set(bill.id, result.data));
        setPaymentStatusErrors(prev => {
          const newMap = new Map(prev);
          newMap.delete(bill.id);
          return newMap;
        });
      } else {
        console.error('❌ Failed to fetch payment status for bill:', bill.id, result.error);
        setPaymentStatusErrors(prev => new Map(prev).set(bill.id, result.error));
      }
    } catch (error) {
      console.error('❌ Error fetching payment status for bill:', bill.id, error);
      setPaymentStatusErrors(prev => new Map(prev).set(bill.id, error.message));
    } finally {
      // Remove from loading
      setLoadingPaymentStatuses(prev => {
        const newSet = new Set(prev);
        newSet.delete(bill.id);
        return newSet;
      });
    }
  };

  // Fetch payment statuses for all bills with payment intent IDs
  const fetchAllPaymentStatuses = async () => {
    if (!bills || bills.length === 0) return;

    const billsWithPaymentIntents = bills.filter(bill => bill.paymentIntentId);
    console.log('🔄 Fetching payment statuses for', billsWithPaymentIntents.length, 'bills');

    // Fetch all payment statuses in parallel
    await Promise.all(billsWithPaymentIntents.map(bill => fetchPaymentStatus(bill)));
  };

  // Fetch saved payment methods
  const fetchSavedPaymentMethods = async () => {
    console.log('🔄 Fetching saved payment methods...');

    setLoadingPaymentMethods(true);
    setPaymentMethodsError(null);

    try {
      const result = await getPaymentMethods();

      if (result.success) {
        console.log('✅ Saved payment methods fetched:', result.data);
        setSavedPaymentMethods(result.data.paymentMethods || []);
      } else {
        console.error('❌ Failed to fetch saved payment methods:', result.error);
        setPaymentMethodsError(result.error);
      }
    } catch (error) {
      console.error('❌ Error fetching saved payment methods:', error);
      setPaymentMethodsError(error.message);
    } finally {
      setLoadingPaymentMethods(false);
    }
  };

  // Confirm payment intent
  const confirmPaymentIntent = async (bill, paymentMethodId) => {
    if (!bill.paymentIntentId) {
      console.error('❌ No payment intent ID for bill:', bill.id);
      toast.error('No payment intent found for this bill');
      return;
    }

    console.log('🔄 Confirming payment intent for bill:', bill.id, 'with payment method:', paymentMethodId);

    // Mark as confirming
    setConfirmingPayments(prev => new Set(prev).add(bill.id));

    try {
      const result = await confirmPayment({
        paymentIntentId: bill.paymentIntentId,
        paymentMethodId: paymentMethodId
      });

      if (result.success) {
        console.log('✅ Payment intent confirmed for bill:', bill.id, result.data);
        setPaymentConfirmations(prev => new Map(prev).set(bill.id, result.data));
        setPaymentConfirmationErrors(prev => {
          const newMap = new Map(prev);
          newMap.delete(bill.id);
          return newMap;
        });

        // Show success message
        toast.success('Payment confirmed successfully!');

        // Refresh payment status
        await fetchPaymentStatus(bill);

        // If payment succeeded, mark bill as paid
        if (result.data.status === 'succeeded') {
          setPaidBills(prev => new Set(prev).add(bill.id));
          toast.success(`Bill "${bill.name}" has been paid successfully!`);
        } else if (result.data.status === 'requires_action') {
          toast.info('Payment requires additional action. Please check your payment method.');
        }
      } else {
        console.error('❌ Failed to confirm payment intent for bill:', bill.id, result.error);
        setPaymentConfirmationErrors(prev => new Map(prev).set(bill.id, result.error));
        toast.error(result.error || 'Failed to confirm payment');
      }
    } catch (error) {
      console.error('❌ Error confirming payment intent for bill:', bill.id, error);
      setPaymentConfirmationErrors(prev => new Map(prev).set(bill.id, error.message));
      toast.error('Failed to confirm payment');
    } finally {
      // Remove from confirming
      setConfirmingPayments(prev => {
        const newSet = new Set(prev);
        newSet.delete(bill.id);
        return newSet;
      });
    }
  };

  // Save payment method for future use
  const savePaymentMethodForFuture = async (paymentMethodId, setAsDefault = false) => {
    console.log('🔄 Saving payment method:', paymentMethodId, 'setAsDefault:', setAsDefault);

    // Mark as saving
    setSavingPaymentMethods(prev => new Set(prev).add(paymentMethodId));

    try {
      const result = await savePaymentMethod({
        paymentMethodId: paymentMethodId,
        setAsDefault: setAsDefault
      });

      if (result.success) {
        console.log('✅ Payment method saved successfully:', result.data);
        setSavePaymentMethodErrors(prev => {
          const newMap = new Map(prev);
          newMap.delete(paymentMethodId);
          return newMap;
        });

        // Show success message
        toast.success('Payment method saved successfully!');

        // Refresh saved payment methods to show the new one
        await fetchSavedPaymentMethods();
      } else {
        console.error('❌ Failed to save payment method:', result.error);
        setSavePaymentMethodErrors(prev => new Map(prev).set(paymentMethodId, result.error));
        toast.error(result.error || 'Failed to save payment method');
      }
    } catch (error) {
      console.error('❌ Error saving payment method:', error);
      setSavePaymentMethodErrors(prev => new Map(prev).set(paymentMethodId, error.message));
      toast.error('Failed to save payment method');
    } finally {
      // Remove from saving
      setSavingPaymentMethods(prev => {
        const newSet = new Set(prev);
        newSet.delete(paymentMethodId);
        return newSet;
      });
    }
  };

  // Create subscription for recurring bill payments
  const createSubscriptionForBill = async (bill, paymentMethodId) => {
    console.log('🔄 Creating subscription for bill:', bill.id, 'with payment method:', paymentMethodId);

    // Mark as creating
    setCreatingSubscriptions(prev => new Set(prev).add(bill.id));

    try {
      const result = await createSubscription({
        billId: bill.id,
        paymentMethodId: paymentMethodId
      });

      if (result.success) {
        console.log('✅ Subscription created for bill:', bill.id, result.data);
        setSubscriptionCreations(prev => new Map(prev).set(bill.id, result.data));
        setSubscriptionCreationErrors(prev => {
          const newMap = new Map(prev);
          newMap.delete(bill.id);
          return newMap;
        });

        // Show success message
        toast.success('Subscription created successfully!');

        // If subscription is active, mark bill as having recurring payment
        if (result.data.status === 'active') {
          toast.success(`Bill "${bill.name}" will now be paid automatically!`);
        } else if (result.data.status === 'incomplete') {
          toast.info('Subscription created but requires additional setup. Please check your payment method.');
        }
      } else {
        console.error('❌ Failed to create subscription for bill:', bill.id, result.error);
        setSubscriptionCreationErrors(prev => new Map(prev).set(bill.id, result.error));
        toast.error(result.error || 'Failed to create subscription');
      }
    } catch (error) {
      console.error('❌ Error creating subscription for bill:', bill.id, error);
      setSubscriptionCreationErrors(prev => new Map(prev).set(bill.id, error.message));
      toast.error('Failed to create subscription');
    } finally {
      // Remove from creating
      setCreatingSubscriptions(prev => {
        const newSet = new Set(prev);
        newSet.delete(bill.id);
        return newSet;
      });
    }
  };

  // Handle payment form submission
  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    setPaymentFormLoading(true);
    setPaymentFormError('');

    try {
      console.log('🔄 Marking bill as paid with payment data:', paymentFormData);

      // Prepare payment data according to API specification
      const paymentData = {
        paidAmount: parseFloat(paymentFormData.paidAmount) || 0,
        paidDate: new Date(paymentFormData.paidDate).toISOString()
      };

      // Validate payment data
      if (paymentData.paidAmount <= 0) {
        setPaymentFormError('Paid amount must be greater than 0.');
        return;
      }

      if (!paymentFormData.paidDate) {
        setPaymentFormError('Payment date is required.');
        return;
      }

      console.log('✅ Validation passed, marking bill as paid with data:', paymentData);
      console.log('🔄 Before payment - Bill status:', billToPay.status);

      // OPTIMISTIC UPDATE: Immediately mark bill as paid and remove from list
      setPaidBills(prev => {
        const newSet = new Set(prev).add(billToPay.id);
        console.log('✅ Optimistic update: Bill marked as paid and removed from list', {
          billId: billToPay.id,
          paidBills: Array.from(newSet)
        });
        return newSet;
      });

      // Close payment form immediately for better UX
      setShowPaymentForm(false);
      setBillToPay(null);
      setPaymentFormData({ paidAmount: '', paidDate: '' });
      setPaymentFormError('');

      // Show success toast immediately
      toast.success('Bill marked as paid and removed from list!');

      // Process payment with backend
      await markBillAsPaid(billToPay.id, paymentData);
      console.log('✅ After payment - Bill should be marked as paid');

      // Add a small delay to ensure backend has processed the update
      await new Promise(resolve => setTimeout(resolve, 500));

      // Explicit refresh to ensure all data is updated
      await refetch();
      fetchSummaryData();
      fetchUpcomingBills(upcomingDays);

      // Keep bill in processing set to maintain removal from list
      // The bill will be permanently removed from the list after successful payment
      console.log('✅ Bill will remain hidden from list after successful payment');

      console.log('✅ All data refreshed after marking as paid');

    } catch (error) {
      console.error("Error marking bill as paid:", error);

      // Remove from paid bills set on error (restore bill to list)
      setPaidBills(prev => {
        const newSet = new Set(prev);
        newSet.delete(billToPay.id);
        console.log('❌ Error: Bill restored to list due to payment failure', {
          billId: billToPay.id,
          paidBills: Array.from(newSet)
        });
        return newSet;
      });

      setPaymentFormError('Failed to mark bill as paid. Please try again.');
      toast.error('Failed to mark bill as paid. Please try again.');
    } finally {
      setPaymentFormLoading(false);
    }
  };

  // Handle payment form close
  const handleClosePaymentForm = () => {
    setShowPaymentForm(false);
    setBillToPay(null);
    setPaymentFormData({ paidAmount: '', paidDate: '' });
    setPaymentFormError('');
  };

  const handleAddBill = async (e) => {
    e.preventDefault();
    try {
      console.log('🔄 Creating bill with form data:', formData);

      // Ensure dueDate is set
      if (!formData.dueDate) {
        setFormError('Please select a due date.');
        return;
      }

      // Prepare data for validation
      const billData = {
        ...formData,
        amount: parseFloat(formData.amount || '0'),
        dueDate: formData.dueDate ? new Date(formData.dueDate).toISOString() : '',
        notificationDaysBefore: parseInt(formData.notificationDaysBefore || 3),
        lateFeeAmount: parseFloat(formData.lateFeeAmount || 0)
      };

      const parsed = billCreateSchema.safeParse(billData);

      console.log('📋 Validation result:', parsed);

      if (!parsed.success) {
        const errorMessage = parsed.error?.errors?.[0]?.message || 'Invalid form data. Please check all fields.';
        console.log('❌ Validation failed:', parsed.error);
        setFormError(errorMessage);
        return;
      }

      console.log('✅ Validation passed, creating bill with data:', parsed.data);
      console.log('🔄 Sending to backend:', {
        name: parsed.data.name,
        vendor: parsed.data.vendor,
        amount: parsed.data.amount,
        dueDate: parsed.data.dueDate,
        category: parsed.data.category,
        frequency: parsed.data.frequency,
        isRecurring: parsed.data.isRecurring,
        autopayEnabled: parsed.data.autopayEnabled,
        notificationDaysBefore: parsed.data.notificationDaysBefore,
        lateFeeAmount: parsed.data.lateFeeAmount
      });
      await createBill(parsed.data, user?.id);

      setShowAddForm(false);
      setFormData({
        name: "",
        vendor: "",
        amount: "",
        dueDate: "",
        category: "utilities",
        frequency: "monthly",
        isRecurring: true,
        autopayEnabled: false,
        notificationDaysBefore: 3,
        lateFeeAmount: 0
      });
      setFormError('');
      toast.success('Bill created successfully!');
    } catch (error) {
      console.error("Error creating bill:", error);
      setFormError('Failed to create bill. Please try again.');
      toast.error('Failed to create bill. Please try again.');
    }
  };

  // Show loading state while AuthContext initializes
  if (authLoading) {
    return (
      <PageWrapper contentClassName="space-y-8 text-xs">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading...</p>
          </div>
        </div>
      </PageWrapper>
    );
  }

  // Show message if not authenticated
  if (!isAuthenticated) {
    return (
      <PageWrapper contentClassName="space-y-8 text-xs">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Receipt className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Please Sign In</h2>
            <p className="text-gray-600">You need to be signed in to view your bills.</p>
          </div>
        </div>
      </PageWrapper>
    );
  }

  // Show error state
  if (billsError) {
    return (
      <PageWrapper contentClassName="space-y-8 text-xs">
        <div className="flex flex-col items-center justify-center h-64 text-center">
          <div className="text-red-500 mb-4">
            <Receipt className="w-12 h-12" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Unable to Load Bills</h2>
          <p className="text-gray-600 mb-4">Failed to connect to the bills API.</p>
          <Button onClick={refetch} variant="outline">
            Retry Connection
          </Button>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper contentClassName="space-y-6 text-xs pb-2 md:pb-2 lg:pb-4 w-full">
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-0"
      >
        <div className="flex items-end justify-between gap-4 w-full">
          <div>
            <h1 className="text-lg font-bold text-gray-900 mb-1">
              Bills Manager
            </h1>
            <p className="text-gray-600 text-sm mb-0">
              Track your bills, manage payments, and never miss a due date.
            </p>
          </div>
          <div className="flex gap-3">
            <Button
              onClick={scanForBills}
              disabled={isScanning}
              variant="outline"
              className="bg-white text-gray-800 border-gray-300 hover:bg-gray-50"
            >
              {isScanning ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Scanning...
                </>
              ) : (
                <>
                  <Brain className="w-4 h-4 mr-2" />
                  AI Bill Scan
                </>
              )}
            </Button>
            <Button
              onClick={() => setShowAddForm(true)}
              className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Bill
            </Button>
            {/* Autopay processing action is disabled for now; preserved for future use */}
            {false && (
              <Button
                onClick={handleOpenAutopayConfig}
                disabled={isProcessingAutopay}
                className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white"
              >
                {isProcessingAutopay ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4 mr-2" />
                    Process Autopay
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </motion.div>

      {/* Bills Page Content Container */}
      <div
        className="rounded-[24px] border border-gray-200 p-6 shadow-sm"
        style={{
          backgroundColor: 'rgba(107, 114, 128, 0.05)' // Grey with 5% opacity
        }}
      >
        <div className="space-y-6">
          {/* Filters Section */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Category */}
            <div className="w-44" key={`category-wrapper-${filterResetKey}`}>
              <Select
                value={filters.category || undefined}
                onValueChange={(v) => handleFilterChange('category', v)}
              >
                <SelectTrigger className="h-10 rounded-md border-gray-300">
                  <SelectValue placeholder="Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="utilities">Utilities</SelectItem>
                  <SelectItem value="rent">Rent</SelectItem>
                  <SelectItem value="insurance">Insurance</SelectItem>
                  <SelectItem value="subscriptions">Subscriptions</SelectItem>
                  <SelectItem value="loans">Loans</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Status */}
            <div className="w-36" key={`status-wrapper-${filterResetKey}`}>
              <Select
                value={filters.status || undefined}
                onValueChange={(v) => handleFilterChange('status', v)}
              >
                <SelectTrigger className="h-10 rounded-md border-gray-300">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Sort By */}
            <div className="w-40" key={`sortBy-wrapper-${filterResetKey}`}>
              <Select
                value={filters.sortBy || undefined}
                onValueChange={(v) => handleFilterChange('sortBy', v)}
              >
                <SelectTrigger className="h-10 rounded-md border-gray-300">
                  <SelectValue placeholder="Sort By" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="amount">Amount</SelectItem>
                  <SelectItem value="due_date">Due Date</SelectItem>
                  <SelectItem value="name">Name</SelectItem>
                  <SelectItem value="vendor">Vendor</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Order */}
            <div className="w-36" key={`sortOrder-wrapper-${filterResetKey}`}>
              <Select
                value={filters.sortOrder || undefined}
                onValueChange={(v) => handleFilterChange('sortOrder', v)}
              >
                <SelectTrigger className="h-10 rounded-md border-gray-300">
                  <SelectValue placeholder="Order" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="asc">Ascending</SelectItem>
                  <SelectItem value="desc">Descending</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              onClick={clearFilters}
              variant="outline"
              size="sm"
              className="text-gray-600 border-gray-300 hover:bg-gray-50"
            >
              Clear Filters
            </Button>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Amount Due */}
            <motion.div
              whileHover={{
                scale: 1.02,
                boxShadow: "0 8px 25px rgba(0, 0, 0, 0.1)"
              }}
              transition={{
                duration: 0.2,
                ease: "easeInOut"
              }}
              className="cursor-pointer"
            >
              <div
                className="relative rounded-[24px] overflow-hidden"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.5)',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                }}
              >
                {/* Shiny effect overlay */}
                <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
                <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

                <div className="relative z-10 p-4 flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-700">Amount Due</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {upcomingLoading || summaryLoading ? (
                        <Loader2 className="w-6 h-6 animate-spin" />
                      ) : (
                        (() => {
                          const today = new Date();
                          today.setHours(0, 0, 0, 0);
                          const futureDate = new Date(today);
                          futureDate.setDate(futureDate.getDate() + upcomingDays);

                          // Define allowed bill categories (utilities and other essential bills, excluding subscriptions)
                          const allowedCategories = ['utilities', 'telecom', 'housing', 'insurance', 'loans'];

                          // Use upcomingBills which are already filtered by category (utilities only) and date
                          const total = upcomingBills
                            .filter(bill => {
                              // Only count non-paid bills
                              const status = bill.status || getEffectiveStatus(bill) || 'pending';
                              if (status === 'paid') return false;

                              // upcomingBills is already filtered to only utilities and within date range, so no need to filter again
                              return true;
                            })
                            .reduce((sum, bill) => {
                              const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
                              return sum + amount;
                            }, 0);

                          return `$${total.toFixed(2)}`;
                        })()
                      )}
                    </p>
                    <p className="text-sm text-gray-500">Next {upcomingDays} days</p>
                  </div>
                  <DollarSign className="w-6 h-6 text-gray-900" />
                </div>
              </div>
            </motion.div>

            {/* Active Bills */}
            <motion.div
              whileHover={{
                scale: 1.02,
                boxShadow: "0 8px 25px rgba(0, 0, 0, 0.1)"
              }}
              transition={{
                duration: 0.2,
                ease: "easeInOut"
              }}
              className="cursor-pointer"
            >
              <div
                className="relative rounded-[24px] overflow-hidden"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.5)',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                }}
              >
                {/* Shiny effect overlay */}
                <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
                <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

                <div className="relative z-10 p-4 flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-700">Active Bills</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {upcomingLoading || summaryLoading ? (
                        <Loader2 className="w-6 h-6 animate-spin" />
                      ) : (
                        (() => {
                          const today = new Date();
                          today.setHours(0, 0, 0, 0);
                          const futureDate = new Date(today);
                          futureDate.setDate(futureDate.getDate() + upcomingDays);

                          // Use upcomingBills which are already filtered by category (utilities only) and date
                          return upcomingBills.filter(bill => {
                            // Only count non-paid bills
                            const status = bill.status || getEffectiveStatus(bill) || 'pending';
                            if (status === 'paid') return false;

                            // upcomingBills is already filtered to only utilities, so no need to filter again
                            return true;

                            // Check if bill has a due date within the timeframe
                            const dueDate = bill.dueDate || bill.nextDueDate;
                            if (!dueDate) return false;

                            const due = new Date(dueDate);
                            if (isNaN(due.getTime())) return false;

                            due.setHours(0, 0, 0, 0);
                            return due >= today && due <= futureDate;
                          }).length;
                        })()
                      )}
                    </p>
                    <p className="text-sm text-gray-500">
                      {upcomingLoading ? 'Loading...' :
                        (() => {
                          const today = new Date();
                          today.setHours(0, 0, 0, 0);
                          const futureDate = new Date(today);
                          futureDate.setDate(futureDate.getDate() + upcomingDays);

                          // Use upcomingBills which are already filtered by category (utilities only) and date
                          const activeCount = upcomingBills.filter(bill => {
                            const status = bill.status || getEffectiveStatus(bill) || 'pending';
                            if (status === 'paid') return false;

                            // upcomingBills is already filtered to only utilities, so no need to filter again
                            return true;

                            const dueDate = bill.dueDate || bill.nextDueDate;
                            if (!dueDate) return false;

                            const due = new Date(dueDate);
                            if (isNaN(due.getTime())) return false;

                            due.setHours(0, 0, 0, 0);
                            return due >= today && due <= futureDate;
                          }).length;

                          return `${activeCount} ${activeCount === 1 ? 'bill' : 'bills'} in the next ${upcomingDays} days`;
                        })()
                      }
                    </p>
                  </div>
                  <Receipt className="w-6 h-6 text-gray-900" />
                </div>
              </div>
            </motion.div>

            {/* Upcoming Bills */}
            <motion.div
              whileHover={{
                scale: 1.02,
                boxShadow: "0 8px 25px rgba(0, 0, 0, 0.1)"
              }}
              transition={{
                duration: 0.2,
                ease: "easeInOut"
              }}
              className="cursor-pointer"
            >
              <div
                className="relative rounded-[24px] overflow-hidden"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.5)',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                }}
              >
                {/* Shiny effect overlay */}
                <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
                <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

                <div className="relative z-10 p-4 flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-700">Upcoming Bills</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {upcomingLoading ? (
                        <Loader2 className="w-6 h-6 animate-spin" />
                      ) : (
                        (() => {
                          // Filter by allowed categories (matching Active Bills logic)
                          return upcomingBills.filter(bill => {
                            const billCategory = (bill.category || 'others').toLowerCase();
                            return ALLOWED_BILL_CATEGORIES.includes(billCategory);
                          }).length;
                        })()
                      )}
                    </p>
                    <p className="text-sm text-gray-500">
                      Next {upcomingDays} days
                    </p>
                  </div>
                  <Calendar className="w-6 h-6 text-gray-900" />
                </div>
              </div>
            </motion.div>

            {/* Calendar View */}
            <motion.div
              whileHover={{
                scale: 1.02,
                boxShadow: "0 8px 25px rgba(0, 0, 0, 0.1)"
              }}
              transition={{
                duration: 0.2,
                ease: "easeInOut"
              }}
              className="cursor-pointer"
            >
              <div
                className="relative rounded-[24px] overflow-hidden"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.5)',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                }}
              >
                {/* Shiny effect overlay */}
                <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
                <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

                <div className="relative z-10 p-4 flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-700">Calendar View</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {billsLoading ? (
                        <Loader2 className="w-6 h-6 animate-spin" />
                      ) : (
                        summaryCardsData.calendarView
                      )}
                    </p>
                    <p className="text-sm text-gray-500">This month</p>
                  </div>
                  <Calendar className="w-6 h-6 text-gray-900" />
                </div>
              </div>
            </motion.div>
          </div>

          {/* Main Layout: Categories (Left) and Calendar (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6">
            {/* Left: Categories by Day of Week */}
            <div
              className="relative rounded-[24px] overflow-hidden flex flex-col"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.5)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
              }}
            >
              {/* Shiny effect overlay */}
              <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
              <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

              <div className="relative z-10 rounded-2xl flex flex-col h-full">
                <div className="p-6 pb-3 border-b border-gray-200/70 flex-shrink-0">
                  <h3 className="text-lg font-semibold text-gray-900">Categories</h3>
                </div>
                <div className="p-6 space-y-2 overflow-y-auto" style={{ height: '420px' }}>
                  {Object.entries(billsByDayOfWeek).map(([day, data]) => {
                    const amount = data.amount || 0;
                    const bills = data.bills || [];
                    // Bills are always expenses in this context, so show as negative/red
                    const colorClass = amount !== 0 ? 'bg-red-100' : 'bg-gray-100';
                    const textColor = amount !== 0 ? 'text-red-700' : 'text-gray-700';
                    const absAmount = Math.abs(amount);

                    return (
                      <div key={day} className="rounded-lg border border-gray-200 overflow-hidden bg-white">
                        <div className="flex items-center gap-3 p-3 hover:bg-gray-50 transition-colors cursor-pointer">
                          <div className={`w-3 h-3 rounded-full ${colorClass} flex-shrink-0`} />
                          <span className="flex-1 text-sm font-medium text-black">{day}</span>
                          <span className={`text-sm font-semibold ${textColor}`}>
                            {amount !== 0 ? '-' : ''}${absAmount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                          </span>
                        </div>
                        {bills.length > 0 && (
                          <div className="px-3 pb-3 pt-1 space-y-1.5">
                            {bills.map((bill) => (
                              <div key={bill.id} className="flex items-center text-xs pl-3 py-1.5 rounded bg-gray-50 hover:bg-gray-100 transition-colors">
                                {(bill.dueDate || bill.nextDueDate) && (
                                  <span className="text-[10px] text-gray-400 font-medium w-8 text-center shrink-0 mr-2 border-r border-gray-200">
                                    {format(new Date(bill.nextDueDate || bill.dueDate), 'M/d')}
                                  </span>
                                )}
                                <span className="text-gray-700 font-medium truncate flex-1 mr-2">{bill.name}</span>
                                <span className="text-gray-600 font-semibold whitespace-nowrap">
                                  ${typeof bill.amount === 'number' ? bill.amount.toFixed(2) : parseFloat(bill.amount || 0).toFixed(2)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right: Calendar with Bills */}
            <div
              className="relative rounded-[24px] overflow-hidden"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.5)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
              }}
            >
              {/* Shiny effect overlay */}
              <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
              <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

              <div className="relative z-10 rounded-2xl flex flex-col h-full">
                <div className="p-6 pb-2 border-b border-gray-200/70 flex-shrink-0">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-gray-900">Bills Calendar</h3>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const prevMonth = new Date(calendarMonth);
                          prevMonth.setMonth(prevMonth.getMonth() - 1);
                          setCalendarMonth(prevMonth);
                        }}
                        className="h-6 w-6 p-0"
                      >
                        <ChevronLeft className="w-3 h-3" />
                      </Button>
                      <span className="text-xs font-medium text-gray-700 min-w-[100px] text-center">
                        {format(calendarMonth, 'MMM yyyy')}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const nextMonth = new Date(calendarMonth);
                          nextMonth.setMonth(nextMonth.getMonth() + 1);
                          setCalendarMonth(nextMonth);
                        }}
                        className="h-6 w-6 p-0"
                      >
                        <ChevronRight className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                  <div className="p-3 flex flex-col flex-1 min-h-0">
                    {/* Calendar Grid */}
                    <div className="flex flex-col flex-1 min-h-0">
                      {/* Days of week header */}
                      <div className="grid grid-cols-7 gap-0.5 mb-5 flex-shrink-0">
                        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, idx) => (
                          <div key={idx} className="text-center text-[10px] font-medium text-gray-600 py-1">
                            {day}
                          </div>
                        ))}
                      </div>

                      {/* Calendar days */}
                      {(() => {
                        const year = calendarMonth.getFullYear();
                        const month = calendarMonth.getMonth();
                        const firstDay = new Date(year, month, 1);
                        const lastDay = new Date(year, month + 1, 0);
                        const daysInMonth = lastDay.getDate();
                        const startingDayOfWeek = firstDay.getDay();

                        const days = [];

                        // Empty cells for days before month starts
                        for (let i = 0; i < startingDayOfWeek; i++) {
                          days.push(<div key={`empty-${i}`} className="flex-1" />);
                        }

                        // Days of the month - using allBills (includes Plaid and backend data)
                        for (let day = 1; day <= daysInMonth; day++) {
                          const date = new Date(year, month, day);
                          const dateKey = format(date, 'yyyy-MM-dd');
                          // Get bills from calendarBillsData which uses allBills (live Plaid + backend data)
                          const billsForDay = calendarBillsData.get(dateKey) || [];
                          // Get upcoming bills for this date
                          const upcomingBillsForDay = upcomingBillsCalendarData.get(dateKey) || [];
                          const isToday = format(date, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');

                          // Calculate total amount for the day
                          const totalAmount = billsForDay.reduce((sum, bill) => {
                            const amount = typeof bill.amount === 'number' ? bill.amount : parseFloat(bill.amount) || 0;
                            return sum + amount;
                          }, 0);

                          const hasBills = billsForDay.length > 0;

                          // Check bill statuses
                          let dayStatus = 'none';
                          let paidCount = 0;
                          let unpaidCount = 0;

                          if (hasBills) {
                            const statuses = billsForDay.map(bill => checkBillPaymentStatus(bill, date));
                            paidCount = statuses.filter(s => s === 'paid').length;
                            unpaidCount = statuses.filter(s => s === 'unpaid').length;

                            if (unpaidCount === 0 && paidCount > 0) {
                              dayStatus = 'paid'; // All paid
                            } else if (unpaidCount > 0) {
                              // Has unpaid bills
                              const now = new Date();
                              now.setHours(0, 0, 0, 0);
                              if (date < now) {
                                dayStatus = 'overdue';
                              } else {
                                dayStatus = 'upcoming';
                              }
                            }
                          }

                          days.push(
                            <div
                              key={day}
                              className={`flex-1 p-3 border rounded flex flex-col items-center justify-center min-h-[60px] cursor-pointer transition-colors
                                ${isToday ? 'border-purple-500 border-2 shadow-sm' : 'border-gray-200'}
                                ${dayStatus === 'paid' ? 'bg-green-100 border-green-200' :
                                  dayStatus === 'overdue' ? 'bg-red-100 border-red-200' :
                                    dayStatus === 'upcoming' ? 'bg-orange-100 border-orange-200' :
                                      isToday ? 'bg-purple-50' : 'bg-white'
                                }
                              `}
                            >
                              <span className={`text-sm font-medium ${dayStatus === 'paid' ? 'text-green-700 font-bold' :
                                dayStatus === 'overdue' ? 'text-red-700 font-bold' :
                                  dayStatus === 'upcoming' ? 'text-orange-700 font-bold' :
                                    isToday ? 'text-purple-900 font-bold' : 'text-gray-900'
                                }`}>
                                {day}
                              </span>

                              {dayStatus === 'paid' && (
                                <span className="text-[9px] text-green-600 font-bold leading-tight mt-1">
                                  Paid
                                </span>
                              )}

                              {dayStatus === 'overdue' && (
                                <span className="text-[9px] text-red-600 font-bold leading-tight mt-1">
                                  Due
                                </span>
                              )}

                              {dayStatus === 'upcoming' && (
                                <span className="text-[9px] text-orange-600 font-bold leading-tight mt-1">
                                  {billsForDay.length}
                                </span>
                              )}
                            </div>
                          );
                        }

                        return (
                          <div className="grid grid-cols-7 gap-0.5 flex-1 auto-rows-fr">
                            {days}
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bills Breakdown Section */}
          {(summaryData?.billsByCategory && Object.keys(summaryData.billsByCategory).length > 0) ||
            (summaryData?.billsByFrequency && Object.keys(summaryData.billsByFrequency).length > 0) ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Bills by Category */}
              {summaryData?.billsByCategory && Object.keys(summaryData.billsByCategory).length > 0 && (
                <div className="relative rounded-2xl overflow-hidden">
                  <div className="absolute inset-0 bg-white rounded-2xl border border-gray-200 shadow-sm pointer-events-none" />

                  <div className="relative z-10 rounded-2xl">
                    <div className="p-6 border-b border-gray-200/70">
                      <h3 className="text-lg font-semibold text-gray-900">Bills by Category</h3>
                    </div>
                    <div className="p-6">
                      <div className="space-y-3">
                        {Object.entries(summaryData.billsByCategory).map(([category, count]) => (
                          <div key={category} className="flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-700 capitalize">
                              {category.replace('_', ' ')}
                            </span>
                            <span className="text-sm text-gray-600">{count} bills</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Bills by Frequency */}
              {summaryData?.billsByFrequency && Object.keys(summaryData.billsByFrequency).length > 0 && (
                <div className="relative rounded-2xl overflow-hidden">
                  <div className="absolute inset-0 bg-white rounded-2xl border border-gray-200 shadow-sm pointer-events-none" />

                  <div className="relative z-10 rounded-2xl">
                    <div className="p-6 border-b border-gray-200/70">
                      <h3 className="text-lg font-semibold text-gray-900">Bills by Frequency</h3>
                    </div>
                    <div className="p-6">
                      <div className="space-y-3">
                        {Object.entries(summaryData.billsByFrequency).map(([frequency, count]) => (
                          <div key={frequency} className="flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-700 capitalize">
                              {frequency}
                            </span>
                            <span className="text-sm text-gray-600">{count} bills</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : null}

          {/* Upcoming Bills Section */}
          <div
            className="relative rounded-[24px] overflow-hidden"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.5)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
            }}
          >
            {/* Shiny effect overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

            <div className="relative z-10 rounded-2xl">
              <div className="p-6 border-b border-gray-200/70">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Calendar className="w-5 h-5 text-gray-600" />
                    <h2 className="text-lg font-semibold text-gray-900">Upcoming Bills</h2>
                    <Badge variant="outline" className="text-xs">
                      Next {upcomingDays} days
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="upcoming-days" className="text-sm text-gray-600">
                      Days:
                    </Label>
                    <div className="w-36">
                      <Select value={String(upcomingDays)} onValueChange={(v) => handleUpcomingDaysChange(parseInt(v))}>
                        <SelectTrigger className="h-10 rounded-md border-gray-300">
                          <SelectValue placeholder="Days" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="7">7 days</SelectItem>
                          <SelectItem value="14">14 days</SelectItem>
                          <SelectItem value="30">30 days</SelectItem>
                          <SelectItem value="60">60 days</SelectItem>
                          <SelectItem value="90">90 days</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6">
                {(() => {
                  if (upcomingLoading) {
                    return (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="w-6 h-6 animate-spin text-purple-600" />
                        <span className="ml-2 text-gray-600">Loading upcoming bills...</span>
                      </div>
                    );
                  }

                  // Enhanced filtering logic for upcoming bills
                  let filteredUpcomingBills = [...upcomingBills];

                  // Filter by category if selected
                  if (filters.category && filters.category !== '') {
                    filteredUpcomingBills = filteredUpcomingBills.filter((bill) => {
                      const billCategory = (bill.category || 'others').toLowerCase();
                      const filterCategory = filters.category.toLowerCase();

                      // Handle category mapping
                      if (filterCategory === 'rent') {
                        return billCategory === 'rent' || billCategory === 'housing';
                      } else if (filterCategory === 'other') {
                        return billCategory === 'others' || billCategory === 'other';
                      } else {
                        return billCategory === filterCategory;
                      }
                    });
                  }

                  // Filter by status if selected
                  if (filters.status && filters.status !== '') {
                    filteredUpcomingBills = filteredUpcomingBills.filter((bill) => {
                      const effectiveStatus = getEffectiveStatus(bill).toLowerCase();
                      const filterStatus = filters.status.toLowerCase();

                      // Handle "active" status (not paid)
                      if (filterStatus === 'active') {
                        return effectiveStatus !== 'paid';
                      }

                      // For other statuses, match exactly
                      return effectiveStatus === filterStatus;
                    });
                  }

                  // Sort bills if sortBy and sortOrder are selected
                  if (filters.sortBy && filters.sortBy !== '' && filters.sortOrder && filters.sortOrder !== '') {
                    filteredUpcomingBills.sort((a, b) => {
                      let aValue, bValue;

                      switch (filters.sortBy) {
                        case 'amount':
                          aValue = typeof a.amount === 'number' ? a.amount : parseFloat(a.amount) || 0;
                          bValue = typeof b.amount === 'number' ? b.amount : parseFloat(b.amount) || 0;
                          break;
                        case 'due_date':
                          aValue = a.dueDate || a.due_date || a.nextDueDate || a.next_due_date || '';
                          bValue = b.dueDate || b.due_date || b.nextDueDate || b.next_due_date || '';
                          aValue = aValue ? new Date(aValue).getTime() : 0;
                          bValue = bValue ? new Date(bValue).getTime() : 0;
                          break;
                        case 'name':
                          aValue = (a.name || '').toLowerCase();
                          bValue = (b.name || '').toLowerCase();
                          break;
                        case 'vendor':
                          aValue = (a.vendor || a.merchant || '').toLowerCase();
                          bValue = (b.vendor || b.merchant || '').toLowerCase();
                          break;
                        default:
                          return 0;
                      }

                      if (aValue < bValue) return filters.sortOrder === 'asc' ? -1 : 1;
                      if (aValue > bValue) return filters.sortOrder === 'asc' ? 1 : -1;
                      return 0;
                    });
                  }

                  if (filteredUpcomingBills.length === 0) {
                    const hasFilters = (filters.category && filters.category !== '') ||
                      (filters.status && filters.status !== '');
                    return (
                      <div className="text-center py-8">
                        <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                        {hasFilters ? (
                          <>
                            <p className="text-gray-500 font-medium">No bills found</p>
                            <p className="text-sm text-gray-400 mt-1">
                              Try adjusting your filters or clear them to see all bills
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="text-gray-500">
                              No upcoming bills in the next {upcomingDays} days
                            </p>
                            <p className="text-sm text-gray-400 mt-1">All caught up!</p>
                          </>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {filteredUpcomingBills.map((bill) => (
                        <div key={bill.id} className="relative rounded-2xl overflow-hidden">
                          <div className="absolute inset-0 bg-white/10 backdrop-blur-xl rounded-2xl border border-white/20 shadow-sm pointer-events-none" />
                          <div className="relative z-10 rounded-2xl overflow-hidden">
                            <div className="absolute inset-0 bg-white/10 backdrop-blur-xl rounded-2xl border border-white/20 shadow-sm pointer-events-none" />
                            <motion.div
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="relative z-10 bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow"
                            >
                              <div className="flex items-start justify-between mb-3">
                                <div>
                                  <h3 className="font-semibold text-gray-900">{bill.name}</h3>
                                  <p className="text-sm text-gray-500">
                                    {bill.merchant || bill.vendor}
                                  </p>
                                </div>
                                <Badge variant="outline" className="text-xs">
                                  {bill.category}
                                </Badge>
                              </div>

                              <div className="space-y-2 mb-3">
                                <div className="flex items-center justify-between">
                                  <span className="text-sm text-gray-600">Amount</span>
                                  <span className="font-semibold text-gray-900">
                                    ${bill.amount}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between">
                                  <span className="text-sm text-gray-600">Due Date</span>
                                  <span className="text-sm text-gray-900">
                                    {(() => {
                                      const dueDateValue =
                                        bill.nextDueDate ||
                                        bill.next_due_date ||
                                        bill.dueDate ||
                                        bill.due_date;
                                      if (dueDateValue) {
                                        try {
                                          return format(
                                            new Date(dueDateValue),
                                            'MMM d, yyyy'
                                          );
                                        } catch (e) {
                                          return 'Invalid date';
                                        }
                                      }
                                      return 'Not set';
                                    })()}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between">
                                  <span className="text-sm text-gray-600">Frequency</span>
                                  <span className="text-sm text-gray-900 capitalize">
                                    {bill.frequency}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center justify-between pt-3 border-t border-gray-200">
                                {getEffectiveStatus(bill) !== 'paid' && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleMarkAsPaid(bill)}
                                    className="text-xs"
                                    disabled={processingBills.has(bill.id)}
                                  >
                                    {processingBills.has(bill.id) ? (
                                      <>
                                        <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                        Processing...
                                      </>
                                    ) : (
                                      'Mark Paid'
                                    )}
                                  </Button>
                                )}
                              </div>
                            </motion.div>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>

          {/* Your Bills Section */}
          <div
            className="relative rounded-[24px] overflow-hidden"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.5)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
            }}
          >
            {/* Shiny effect overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

            <div className="relative z-10 rounded-2xl">
              <div className="p-6 border-b border-gray-200/70">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Receipt className="w-5 h-5 text-gray-600" />
                    <h2 className="text-lg font-semibold text-gray-900">
                      Your Bills ({(() => {
                        // Use the same upcomingBills data as the Upcoming Bills section
                        if (upcomingLoading || !upcomingBills || upcomingBills.length === 0) return 0;
                        return upcomingBills.length;
                      })()})
                    </h2>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleSettingsClick}
                    className="cursor-pointer"
                  >
                    <Settings className="w-4 h-4" />
                  </Button>
                </div>
              </div>


              {/* Bills Content */}
              <div className="p-6">
                {upcomingLoading ? (
                  <SkeletonList rows={6} />
                ) : upcomingBills.length === 0 ? (
                  <div className="text-center py-12">
                    <Receipt className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No Bills Found</h3>
                    <p className="text-gray-500 mb-6">No upcoming utility bills in the next {upcomingDays} days.</p>
                  </div>
                ) : (
                  <>
                    {/* Saved Payment Methods Section */}
                    <div className="mb-6">
                      <div className="relative rounded-2xl overflow-hidden">
                        <div className="absolute inset-0 bg-white rounded-2xl border border-gray-200 shadow-sm pointer-events-none" />

                        <Card className="relative z-10 bg-white border-0 shadow-none">
                          <CardHeader className="pb-3">
                            <div className="flex items-center space-x-3">
                              <CreditCard className="w-6 h-6 text-purple-600" />
                              <CardTitle className="text-lg text-gray-900">Saved Payment Methods</CardTitle>
                            </div>
                          </CardHeader>
                          <CardContent className="pt-0">
                            {loadingPaymentMethods ? (
                              <div className="flex items-center justify-center py-8">
                                <Loader2 className="w-6 h-6 animate-spin text-purple-600 mr-3" />
                                <span className="text-gray-600">Loading payment methods...</span>
                              </div>
                            ) : paymentMethodsError ? (
                              <div className="flex items-center justify-center py-8">
                                <AlertTriangle className="w-6 h-6 text-red-500 mr-3" />
                                <div className="text-center">
                                  <p className="text-red-600 font-medium">Failed to load payment methods</p>
                                  <p className="text-sm text-gray-500 mt-1">{paymentMethodsError}</p>
                                </div>
                              </div>
                            ) : savedPaymentMethods.length > 0 ? (
                              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                                {savedPaymentMethods.map((method, index) => (
                                  <motion.div
                                    key={method.id}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="bg-transparent rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow"
                                  >
                                    <div className="flex items-center justify-between mb-2">
                                      <div className="flex items-center space-x-2">
                                        <CreditCard className="w-4 h-4 text-gray-600" />
                                        <span className="text-sm font-medium text-gray-900 capitalize">
                                          {method.brand} Card
                                        </span>
                                      </div>
                                      <Badge variant="outline" className="text-xs">
                                        {method.id}
                                      </Badge>
                                    </div>
                                    <div className="space-y-1">
                                      <div className="flex justify-between text-sm">
                                        <span className="text-gray-600">Last 4 digits:</span>
                                        <span className="font-mono font-medium">**** {method.last4}</span>
                                      </div>
                                      <div className="flex justify-between text-sm">
                                        <span className="text-gray-600">Expires:</span>
                                        <span className="font-medium">
                                          {method.expMonth.toString().padStart(2, '0')}/{method.expYear}
                                        </span>
                                      </div>
                                    </div>

                                    {/* Save Payment Method Actions */}
                                    <div className="mt-3 pt-3 border-t border-gray-100">
                                      <div className="flex gap-2">
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          onClick={() => savePaymentMethodForFuture(method.id, false)}
                                          disabled={savingPaymentMethods.has(method.id)}
                                          className="text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50 flex-1"
                                        >
                                          {savingPaymentMethods.has(method.id) ? (
                                            <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                          ) : (
                                            <CreditCard className="w-3 h-3 mr-1" />
                                          )}
                                          {savingPaymentMethods.has(method.id) ? 'Saving...' : 'Save Again'}
                                        </Button>
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          onClick={() => savePaymentMethodForFuture(method.id, true)}
                                          disabled={savingPaymentMethods.has(method.id)}
                                          className="text-xs text-purple-600 hover:text-purple-700 hover:bg-purple-50 flex-1"
                                        >
                                          {savingPaymentMethods.has(method.id) ? (
                                            <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                          ) : (
                                            <CheckCircle className="w-3 h-3 mr-1" />
                                          )}
                                          {savingPaymentMethods.has(method.id) ? 'Saving...' : 'Set Default'}
                                        </Button>
                                      </div>

                                      {/* Save Error Display */}
                                      {savePaymentMethodErrors.has(method.id) && (
                                        <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                                          <div className="flex items-center space-x-1">
                                            <AlertTriangle className="w-3 h-3" />
                                            <span className="font-medium">Save Failed</span>
                                          </div>
                                          <div className="mt-1">
                                            {savePaymentMethodErrors.get(method.id)}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  </motion.div>
                                ))}
                              </div>
                            ) : (
                              <div className="text-center py-8">
                                <CreditCard className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                                <p className="text-gray-600 font-medium">No saved payment methods</p>
                                <p className="text-sm text-gray-500 mt-1">
                                  Save payment methods when making payments to see them here
                                </p>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      </div>
                    </div>

                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                      {upcomingLoading ? (
                        <SkeletonList rows={3} />
                      ) : upcomingBills.length === 0 ? (
                        <div className="col-span-full text-center py-12">
                          <Receipt className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                          <h3 className="text-lg font-medium text-gray-900 mb-2">No Bills Found</h3>
                          <p className="text-gray-500">No upcoming utility bills in the next {upcomingDays} days.</p>
                        </div>
                      ) : (
                        upcomingBills.map((bill) => (
                          <div key={`${bill.id}-${processingBills.has(bill.id) ? 'processing' : 'normal'}`} className="relative rounded-2xl overflow-hidden">
                            <div className="absolute inset-0 bg-white/10 backdrop-blur-xl rounded-2xl border border-white/20 shadow-sm pointer-events-none" />
                            <div className="relative z-10 rounded-2xl overflow-hidden">
                              <div className="absolute inset-0 bg-white/10 backdrop-blur-xl rounded-2xl border border-white/20 shadow-sm pointer-events-none" />
                              <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="relative z-10 bg-white rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow"
                              >
                                <div className="flex items-start justify-between mb-4">
                                  <div>
                                    <h3 className="font-semibold text-gray-900">{bill.name}</h3>
                                    <p className="text-sm text-gray-500">{bill.vendor}</p>
                                  </div>
                                  <Badge
                                    variant={getEffectiveStatus(bill) === 'paid' ? 'default' : 'secondary'}
                                    className={
                                      getEffectiveStatus(bill) === 'paid'
                                        ? 'bg-green-100 text-green-800'
                                        : getEffectiveStatus(bill) === 'overdue'
                                          ? 'bg-red-100 text-red-800'
                                          : 'bg-yellow-100 text-yellow-800'
                                    }
                                  >
                                    {getEffectiveStatus(bill) === 'paid' ? 'Paid' :
                                      getEffectiveStatus(bill) === 'pending' ? 'Pending' :
                                        getEffectiveStatus(bill) === 'overdue' ? 'Overdue' :
                                          getEffectiveStatus(bill) || 'Pending'}
                                  </Badge>
                                </div>

                                <div className="space-y-3 mb-4">
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm text-gray-600">Amount</span>
                                    <span className="font-semibold text-gray-900">${bill.amount}</span>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm text-gray-600">Due Date</span>
                                    <span className="text-sm text-gray-900">
                                      {(() => {
                                        const dueDateValue = bill.nextDueDate || bill.next_due_date || bill.dueDate || bill.due_date;
                                        if (dueDateValue) {
                                          try {
                                            return format(new Date(dueDateValue), 'MMM d, yyyy');
                                          } catch (e) {
                                            return 'Invalid date';
                                          }
                                        }
                                        return 'Not set';
                                      })()}
                                    </span>
                                  </div>
                                  {getEffectiveStatus(bill) === 'paid' && (
                                    <div className="flex items-center justify-between">
                                      <span className="text-sm text-gray-600">Paid Date</span>
                                      <span className="text-sm text-green-600 font-medium">
                                        {format(new Date(), 'MMM d, yyyy')}
                                      </span>
                                    </div>
                                  )}
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm text-gray-600">Frequency</span>
                                    <span className="text-sm text-gray-900 capitalize">{bill.frequency}</span>
                                  </div>

                                  {/* Payment Status Display */}
                                  {bill.paymentIntentId && (
                                    <div className="flex items-center justify-between">
                                      <span className="text-sm text-gray-600">Payment Status</span>
                                      <div className="flex items-center space-x-2">
                                        {loadingPaymentStatuses.has(bill.id) ? (
                                          <div className="flex items-center space-x-1">
                                            <Loader2 className="w-3 h-3 animate-spin text-blue-500" />
                                            <span className="text-xs text-blue-600">Loading...</span>
                                          </div>
                                        ) : paymentStatusErrors.has(bill.id) ? (
                                          <div className="flex items-center space-x-1">
                                            <AlertTriangle className="w-3 h-3 text-red-500" />
                                            <span className="text-xs text-red-600">Error</span>
                                          </div>
                                        ) : paymentStatuses.has(bill.id) ? (
                                          <div className="flex items-center space-x-1">
                                            {(() => {
                                              const status = paymentStatuses.get(bill.id);
                                              const statusConfig = {
                                                'succeeded': { icon: CheckCircle, color: 'text-green-500', bgColor: 'bg-green-100', textColor: 'text-green-800' },
                                                'processing': { icon: Loader2, color: 'text-blue-500', bgColor: 'bg-blue-100', textColor: 'text-blue-800' },
                                                'requires_payment_method': { icon: AlertTriangle, color: 'text-yellow-500', bgColor: 'bg-yellow-100', textColor: 'text-yellow-800' },
                                                'requires_action': { icon: AlertTriangle, color: 'text-orange-500', bgColor: 'bg-orange-100', textColor: 'text-orange-800' },
                                                'failed': { icon: X, color: 'text-red-500', bgColor: 'bg-red-100', textColor: 'text-red-800' }
                                              };
                                              const config = statusConfig[status.status] || { icon: Clock, color: 'text-gray-500', bgColor: 'bg-gray-100', textColor: 'text-gray-800' };
                                              const IconComponent = config.icon;
                                              return (
                                                <>
                                                  <IconComponent className={`w-3 h-3 ${config.color}`} />
                                                  <Badge className={`text-xs ${config.bgColor} ${config.textColor}`}>
                                                    {status.status.replace('_', ' ')}
                                                  </Badge>
                                                </>
                                              );
                                            })()}
                                          </div>
                                        ) : (
                                          <div className="flex items-center space-x-1">
                                            <Clock className="w-3 h-3 text-gray-400" />
                                            <span className="text-xs text-gray-500">No status</span>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>

                                <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                                  <div className="flex gap-2">
                                    {getEffectiveStatus(bill) !== 'paid' && (
                                      <Button
                                        size="sm"
                                        onClick={() => handleStripePayment(bill)}
                                        className="text-xs bg-purple-600 hover:bg-purple-700 text-white"
                                      >
                                        <CreditCard className="w-3 h-3 mr-1" />
                                        Pay with Stripe
                                      </Button>
                                    )}
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleGetBillDetails(bill.id)}
                                      className="text-xs"
                                    >
                                      View Details
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleDeleteBill(bill)}
                                      className="text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
                                    >
                                      <X className="w-3 h-3 mr-1" />
                                      Delete
                                    </Button>
                                    {bill.paymentIntentId && (
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => fetchPaymentStatus(bill)}
                                        disabled={loadingPaymentStatuses.has(bill.id)}
                                        className="text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                      >
                                        {loadingPaymentStatuses.has(bill.id) ? (
                                          <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                        ) : (
                                          <CheckCircle className="w-3 h-3 mr-1" />
                                        )}
                                        Refresh Status
                                      </Button>
                                    )}

                                    {/* Payment Confirmation Buttons */}
                                    {bill.paymentIntentId && savedPaymentMethods.length > 0 && (
                                      <div className="flex flex-wrap gap-1 mt-2">
                                        {savedPaymentMethods.map((method) => (
                                          <Button
                                            key={method.id}
                                            variant="outline"
                                            size="sm"
                                            onClick={() => confirmPaymentIntent(bill, method.id)}
                                            disabled={confirmingPayments.has(bill.id)}
                                            className="text-xs text-green-600 hover:text-green-700 hover:bg-green-50"
                                          >
                                            {confirmingPayments.has(bill.id) ? (
                                              <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                            ) : (
                                              <CheckCircle className="w-3 h-3 mr-1" />
                                            )}
                                            Pay with {method.brand} ****{method.last4}
                                          </Button>
                                        ))}
                                      </div>
                                    )}

                                    {/* Subscription Creation Buttons */}
                                    {savedPaymentMethods.length > 0 && (
                                      <div className="flex flex-wrap gap-1 mt-2">
                                        {savedPaymentMethods.map((method) => (
                                          <Button
                                            key={`sub-${method.id}`}
                                            variant="outline"
                                            size="sm"
                                            onClick={() => createSubscriptionForBill(bill, method.id)}
                                            disabled={creatingSubscriptions.has(bill.id)}
                                            className="text-xs text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                                          >
                                            {creatingSubscriptions.has(bill.id) ? (
                                              <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                            ) : (
                                              <Receipt className="w-3 h-3 mr-1" />
                                            )}
                                            Auto-pay with {method.brand} ****{method.last4}
                                          </Button>
                                        ))}
                                      </div>
                                    )}

                                    {/* Payment Confirmation Status */}
                                    {bill.paymentIntentId && paymentConfirmations.has(bill.id) && (
                                      <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded-lg">
                                        <div className="flex items-center space-x-2">
                                          <CheckCircle className="w-4 h-4 text-green-600" />
                                          <span className="text-xs text-green-800 font-medium">
                                            Payment Confirmed
                                          </span>
                                        </div>
                                        <div className="text-xs text-green-700 mt-1">
                                          Status: {paymentConfirmations.get(bill.id).status}
                                        </div>
                                      </div>
                                    )}

                                    {/* Payment Confirmation Error */}
                                    {bill.paymentIntentId && paymentConfirmationErrors.has(bill.id) && (
                                      <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-lg">
                                        <div className="flex items-center space-x-2">
                                          <AlertTriangle className="w-4 h-4 text-red-600" />
                                          <span className="text-xs text-red-800 font-medium">
                                            Confirmation Failed
                                          </span>
                                        </div>
                                        <div className="text-xs text-red-700 mt-1">
                                          {paymentConfirmationErrors.get(bill.id)}
                                        </div>
                                      </div>
                                    )}

                                    {/* Subscription Creation Status */}
                                    {subscriptionCreations.has(bill.id) && (
                                      <div className="mt-2 p-2 bg-orange-50 border border-orange-200 rounded-lg">
                                        <div className="flex items-center space-x-2">
                                          <Receipt className="w-4 h-4 text-orange-600" />
                                          <span className="text-xs text-orange-800 font-medium">
                                            Subscription Created
                                          </span>
                                        </div>
                                        <div className="text-xs text-orange-700 mt-1">
                                          Status: {subscriptionCreations.get(bill.id).status}
                                          {subscriptionCreations.get(bill.id).subscriptionId && (
                                            <div className="mt-1 font-mono">
                                              ID: {subscriptionCreations.get(bill.id).subscriptionId}
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    )}

                                    {/* Subscription Creation Error */}
                                    {subscriptionCreationErrors.has(bill.id) && (
                                      <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-lg">
                                        <div className="flex items-center space-x-2">
                                          <AlertTriangle className="w-4 h-4 text-red-600" />
                                          <span className="text-xs text-red-800 font-medium">
                                            Subscription Failed
                                          </span>
                                        </div>
                                        <div className="text-xs text-red-700 mt-1">
                                          {subscriptionCreationErrors.get(bill.id)}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>

                              </motion.div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Pagination removed - using filtered upcomingBills which doesn't need pagination */}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add Bill Form */}
      {showAddForm && createPortal(
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
            onClick={() => setShowAddForm(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-lg shadow-2xl max-w-4xl w-full p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-xl font-semibold mb-6">Add New Bill</h2>
              <form onSubmit={handleAddBill} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Left Column */}
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="name">Bill Name</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Electric Bill"
                      />
                    </div>
                    <div>
                      <Label htmlFor="vendor">Vendor</Label>
                      <Input
                        id="vendor"
                        value={formData.vendor}
                        onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                        placeholder="ConEd"
                      />
                    </div>
                    <div>
                      <Label htmlFor="amount">Amount</Label>
                      <Input
                        id="amount"
                        type="number"
                        step="0.01"
                        value={formData.amount}
                        onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                        placeholder="89.99"
                      />
                    </div>
                  </div>

                  {/* Right Column */}
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="dueDate">Due Date</Label>
                      <DatePicker
                        value={formData.dueDate}
                        onChange={(val) => setFormData({ ...formData, dueDate: val })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="category">Category</Label>
                      <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                        <SelectTrigger className="h-10 rounded-md border-gray-300">
                          <SelectValue placeholder="Category" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="utilities">Utilities</SelectItem>
                          <SelectItem value="rent">Rent</SelectItem>
                          <SelectItem value="insurance">Insurance</SelectItem>
                          <SelectItem value="subscription">Subscription</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="frequency">Frequency</Label>
                      <Select value={formData.frequency} onValueChange={(v) => setFormData({ ...formData, frequency: v })}>
                        <SelectTrigger className="h-10 rounded-md border-gray-300">
                          <SelectValue placeholder="Frequency" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="monthly">Monthly</SelectItem>
                          <SelectItem value="quarterly">Quarterly</SelectItem>
                          <SelectItem value="yearly">Yearly</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                {/* Additional Settings Row */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <Label htmlFor="notificationDaysBefore">Notification Days Before</Label>
                    <Input
                      id="notificationDaysBefore"
                      type="number"
                      min="1"
                      max="30"
                      value={formData.notificationDaysBefore}
                      onChange={(e) => setFormData({ ...formData, notificationDaysBefore: parseInt(e.target.value) || 3 })}
                      placeholder="3"
                    />
                  </div>
                  <div>
                    <Label htmlFor="lateFeeAmount">Late Fee Amount</Label>
                    <Input
                      id="lateFeeAmount"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.lateFeeAmount}
                      onChange={(e) => setFormData({ ...formData, lateFeeAmount: parseFloat(e.target.value) || 0 })}
                      placeholder="0.00"
                    />
                  </div>
                </div>

                {formError && <FormError message={formError} />}

                <div className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowAddForm(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button type="submit" className="flex-1">
                    Add Bill
                  </Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        </AnimatePresence>,
        document.body
      )}

      {/* AI Detection Results Modal */}
      {showAiDetectionModal && createPortal(
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
            onClick={handleCloseAiModal}
          >
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              className="mx-auto max-w-6xl w-full px-4 pb-4 max-h-[80vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-end mb-4 flex-shrink-0">
                <button
                  onClick={handleCloseAiModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {aiDetectionResults && (
                <div className="space-y-4 border rounded-lg p-3 bg-white overflow-y-auto flex-1">
                  {/* Detection Summary */}
                  <div className="bg-gray-50 rounded-lg p-3">
                    <div className="grid grid-cols-3 gap-3 text-center">
                      <div>
                        <p className="text-xl font-bold text-purple-600">
                          {aiDetectionResults.detected || 0}
                        </p>
                        <p className="text-xs text-gray-600">Bills Detected</p>
                      </div>
                      <div>
                        <p className="text-xl font-bold text-blue-600">
                          {aiDetectionResults.patterns?.length || 0}
                        </p>
                        <p className="text-xs text-gray-600">Patterns Found</p>
                      </div>
                      <div>
                        <p className="text-xl font-bold text-green-600">
                          {aiDetectionParams.confidenceThreshold}%
                        </p>
                        <p className="text-xs text-gray-600">Confidence</p>
                      </div>
                    </div>
                  </div>

                  {/* Message */}
                  {aiDetectionResults.message && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <p className="text-blue-800 text-sm">{aiDetectionResults.message}</p>
                    </div>
                  )}

                  {/* Detected Patterns */}
                  {aiDetectionResults.patterns && aiDetectionResults.patterns.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold mb-3">Detected Patterns</h3>
                      <div className="space-y-3">
                        {aiDetectionResults.patterns.map((pattern, index) => {
                          // Get data from aiAnalysis object (backend response structure)
                          const aiAnalysis = pattern.aiAnalysis || {};

                          // Amount from aiAnalysis.estimated_amount (can be 0, so check for undefined)
                          const amount = aiAnalysis.estimated_amount !== undefined
                            ? aiAnalysis.estimated_amount
                            : (pattern.estimated_amount !== undefined
                              ? pattern.estimated_amount
                              : (pattern.amount || 0));

                          // Frequency from aiAnalysis.frequency
                          const frequency = aiAnalysis.frequency ||
                            pattern.frequency ||
                            'N/A';

                          // Confidence from aiAnalysis.confidence (already a percentage like 30, 85, not 0-1)
                          const confidence = aiAnalysis.confidence !== undefined
                            ? aiAnalysis.confidence
                            : (pattern.confidence !== undefined ? pattern.confidence : 0);

                          // Confidence is already a percentage (30, 85, etc.), not 0-1
                          const confidencePercent = typeof confidence === 'number'
                            ? Math.round(confidence)
                            : (typeof confidence === 'string'
                              ? Math.round(parseFloat(confidence) || 0)
                              : 0);

                          // Format amount properly (0 is a valid value)
                          const formattedAmount = typeof amount === 'number'
                            ? amount.toFixed(2)
                            : (typeof amount === 'string'
                              ? parseFloat(amount || 0).toFixed(2)
                              : '0.00');

                          // Merchant name
                          const merchantName = pattern.merchant ||
                            aiAnalysis.merchant_pattern ||
                            pattern.name ||
                            'Unknown';

                          return (
                            <div key={index} className="bg-gray-50 rounded-lg p-4">
                              <div className="flex items-center justify-between mb-2">
                                <h4 className="font-medium">{merchantName}</h4>
                                <Badge variant="outline">
                                  {confidencePercent}% confidence
                                </Badge>
                              </div>
                              <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                                <div>
                                  <span className="font-medium">Amount:</span> ${formattedAmount}
                                </div>
                                <div>
                                  <span className="font-medium">Frequency:</span> {frequency}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* No Results */}
                  {aiDetectionResults.detected === 0 && (
                    <div className="text-center py-4">
                      <div className="bg-gray-50 rounded-lg p-3">
                        <h4 className="font-medium mb-2 text-sm">Current Parameters:</h4>
                        <div className="grid grid-cols-3 gap-3 text-xs">
                          <div>
                            <span className="font-medium">Lookback:</span> {aiDetectionParams.lookbackMonths} months
                          </div>
                          <div>
                            <span className="font-medium">Min Occurrences:</span> {aiDetectionParams.minOccurrences}
                          </div>
                          <div>
                            <span className="font-medium">Confidence:</span> {aiDetectionParams.confidenceThreshold}%
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex gap-2 mt-4 flex-shrink-0">
                <Button
                  onClick={handleCloseAiModal}
                  variant="outline"
                  size="sm"
                  className="flex-1"
                >
                  Close
                </Button>
                <Button
                  onClick={() => {
                    handleCloseAiModal();
                    scanForBills();
                  }}
                  size="sm"
                  className="flex-1 bg-purple-600 hover:bg-purple-700"
                >
                  Scan Again
                </Button>
              </div>
            </motion.div>
          </motion.div>
        </AnimatePresence>,
        document.body
      )}

      {/* Autopay Processing Results Modal */}
      <AnimatePresence>
        {showAutopayModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50"
            onClick={handleCloseAutopayModal}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-lg shadow-xl max-w-4xl w-full p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-green-600" />
                  <h2 className="text-lg font-semibold">Autopay Processing Results</h2>
                </div>
                <button
                  onClick={handleCloseAutopayModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {autopayResults && (
                <div className="space-y-4">
                  {/* Processing Summary */}
                  <div className="bg-gray-50 rounded-lg p-3">
                    <div className="grid grid-cols-4 gap-3 text-center">
                      <div>
                        <p className="text-xl font-bold text-green-600">
                          {autopayResults.processed || 0}
                        </p>
                        <p className="text-xs text-gray-600">Processed</p>
                      </div>
                      <div>
                        <p className="text-xl font-bold text-red-600">
                          {autopayResults.failed || 0}
                        </p>
                        <p className="text-xs text-gray-600">Failed</p>
                      </div>
                      <div>
                        <p className="text-xl font-bold text-blue-600">
                          ${autopayResults.totalAmount || 0}
                        </p>
                        <p className="text-xs text-gray-600">Total Amount</p>
                      </div>
                      <div>
                        <p className="text-xl font-bold text-purple-600">
                          {autopayResults.dryRun ? 'Yes' : 'No'}
                        </p>
                        <p className="text-xs text-gray-600">Dry Run</p>
                      </div>
                    </div>
                  </div>

                  {/* Results Details */}
                  {autopayResults.results && autopayResults.results.length > 0 && (
                    <div>
                      <h3 className="text-base font-semibold mb-3">Processing Results</h3>
                      <div className="space-y-2">
                        {autopayResults.results.map((result, index) => (
                          <div key={index} className="bg-gray-50 rounded-lg p-3">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium">{result.billName || `Bill ${index + 1}`}</p>
                                <p className="text-sm text-gray-600">
                                  Amount: ${result.amount || 0}
                                </p>
                              </div>
                              <Badge
                                variant={result.success ? 'default' : 'destructive'}
                                className={result.success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}
                              >
                                {result.success ? 'Success' : 'Failed'}
                              </Badge>
                            </div>
                            {result.error && (
                              <p className="text-sm text-red-600 mt-2">{result.error}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* No Results */}
                  {(!autopayResults.results || autopayResults.results.length === 0) && (
                    <div className="text-center py-4">
                      <CreditCard className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <h3 className="text-base font-medium text-gray-900 mb-2">No Bills Processed</h3>
                      <p className="text-gray-500 mb-3 text-sm">
                        No eligible bills were found for autopay processing.
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div className="flex gap-2 mt-4">
                <Button
                  onClick={handleCloseAutopayModal}
                  variant="outline"
                  size="sm"
                  className="flex-1"
                >
                  Close
                </Button>
                <Button
                  onClick={() => {
                    handleCloseAutopayModal();
                    handleProcessAutopay();
                  }}
                  size="sm"
                  className="flex-1 bg-green-600 hover:bg-green-700"
                >
                  Process Again
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bill Details Modal */}
      {showBillDetailsModal && selectedBill && createPortal(
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
            onClick={handleCloseBillDetailsModal}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-lg shadow-2xl max-w-6xl w-full text-xs"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Receipt className="w-6 h-6 text-purple-600" />
                    <h2 className="text-xl font-semibold text-gray-900">Bill Details</h2>
                  </div>
                  <button
                    onClick={handleCloseBillDetailsModal}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-6">
                {billDetailsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-purple-600" />
                    <span className="ml-2 text-gray-600">Loading bill details...</span>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Bill Header */}
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h3 className="text-xl font-semibold text-gray-900">{selectedBill.name}</h3>
                          <p className="text-gray-600">{selectedBill.vendor}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold text-gray-900">${selectedBill.amount}</p>
                          <Badge
                            variant={getEffectiveStatus(selectedBill) === 'paid' ? 'default' : 'secondary'}
                            className={
                              getEffectiveStatus(selectedBill) === 'paid'
                                ? 'bg-green-100 text-green-800'
                                : getEffectiveStatus(selectedBill) === 'overdue'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-yellow-100 text-yellow-800'
                            }
                          >
                            {getEffectiveStatus(selectedBill) === 'paid' ? 'Paid' :
                              getEffectiveStatus(selectedBill) === 'pending' ? 'Pending' :
                                getEffectiveStatus(selectedBill) === 'overdue' ? 'Overdue' :
                                  getEffectiveStatus(selectedBill) || 'Pending'}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    {/* Bill Information Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Basic Information */}
                      <div className="space-y-4">
                        <h4 className="text-lg font-semibold text-gray-900">Basic Information</h4>
                        <div className="space-y-3">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Category:</span>
                            <span className="font-medium capitalize">{selectedBill.category}</span>
                          </div>
                          {selectedBill.subcategory && (
                            <div className="flex justify-between">
                              <span className="text-gray-600">Subcategory:</span>
                              <span className="font-medium capitalize">{selectedBill.subcategory}</span>
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span className="text-gray-600">Frequency:</span>
                            <span className="font-medium capitalize">{selectedBill.frequency}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Due Date:</span>
                            <span className="font-medium">
                              {format(new Date(selectedBill.dueDate), 'MMM d, yyyy')}
                            </span>
                          </div>
                          {selectedBill.nextDueDate && (
                            <div className="flex justify-between">
                              <span className="text-gray-600">Next Due:</span>
                              <span className="font-medium">
                                {format(new Date(selectedBill.nextDueDate), 'MMM d, yyyy')}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Payment Information */}
                      <div className="space-y-4">
                        <h4 className="text-lg font-semibold text-gray-900">Payment Information</h4>
                        {paymentInfoLoading ? (
                          <div className="flex items-center justify-center py-4">
                            <Loader2 className="w-4 h-4 animate-spin text-purple-600 mr-2" />
                            <span className="text-gray-600">Loading payment information...</span>
                          </div>
                        ) : (
                          <div className="space-y-4">
                            {/* Payment Status */}
                            {paymentStatus && (
                              <div className="bg-blue-50 rounded-lg p-3">
                                <h5 className="font-medium text-blue-900 mb-2">Current Status</h5>
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                  <div className="flex justify-between">
                                    <span className="text-blue-700">Status:</span>
                                    <span className="font-medium text-blue-900 capitalize">
                                      {paymentStatus.status || 'Unknown'}
                                    </span>
                                  </div>
                                  {paymentStatus.nextPaymentDate && (
                                    <div className="flex justify-between">
                                      <span className="text-blue-700">Next Payment:</span>
                                      <span className="font-medium text-blue-900">
                                        {format(new Date(paymentStatus.nextPaymentDate), 'MMM d, yyyy')}
                                      </span>
                                    </div>
                                  )}
                                  {paymentStatus.paymentFrequency && (
                                    <div className="flex justify-between">
                                      <span className="text-blue-700">Frequency:</span>
                                      <span className="font-medium text-blue-900 capitalize">
                                        {paymentStatus.paymentFrequency}
                                      </span>
                                    </div>
                                  )}
                                  {paymentStatus.autoPayEnabled !== undefined && (
                                    <div className="flex justify-between">
                                      <span className="text-blue-700">Auto Pay:</span>
                                      <span className="font-medium text-blue-900">
                                        {paymentStatus.autoPayEnabled ? 'Enabled' : 'Disabled'}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* Payment Methods */}
                            {paymentMethods.length > 0 && (
                              <div>
                                <h5 className="font-medium text-gray-900 mb-2">Available Payment Methods</h5>
                                <div className="space-y-2">
                                  {paymentMethods.map((method, index) => (
                                    <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                                      <div className="flex items-center gap-2">
                                        <CreditCard className="w-4 h-4 text-gray-600" />
                                        <span className="text-sm font-medium">
                                          {method.type || 'Payment Method'}
                                        </span>
                                        {method.last4 && (
                                          <span className="text-xs text-gray-500">
                                            •••• {method.last4}
                                          </span>
                                        )}
                                      </div>
                                      {method.isDefault && (
                                        <Badge className="bg-green-100 text-green-700 text-xs">Default</Badge>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Payment History */}
                            {paymentHistory.length > 0 && (
                              <div>
                                <h5 className="font-medium text-gray-900 mb-2">Recent Payments</h5>
                                <div className="space-y-2 max-h-40 overflow-y-auto">
                                  {paymentHistory.slice(0, 5).map((payment, index) => (
                                    <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                                      <div className="flex items-center gap-2">
                                        <CheckCircle className="w-4 h-4 text-green-600" />
                                        <div>
                                          <div className="text-sm font-medium">
                                            ${payment.amount || payment.amountPaid || '0.00'}
                                          </div>
                                          <div className="text-xs text-gray-500">
                                            {payment.paymentDate && format(new Date(payment.paymentDate), 'MMM d, yyyy')}
                                          </div>
                                        </div>
                                      </div>
                                      <div className="text-right">
                                        <div className="text-xs text-gray-500 capitalize">
                                          {payment.method || payment.paymentMethod || 'Unknown'}
                                        </div>
                                        {payment.status && (
                                          <Badge className={`text-xs ${payment.status === 'completed' ? 'bg-green-100 text-green-700' :
                                            payment.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                                              'bg-red-100 text-red-700'
                                            }`}>
                                            {payment.status}
                                          </Badge>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Fallback to basic bill payment info */}
                            {!paymentStatus && paymentMethods.length === 0 && paymentHistory.length === 0 && (
                              <div className="space-y-3">
                                {selectedBill.autopayAccount && (
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">Auto-pay Account:</span>
                                    <span className="font-medium">{selectedBill.autopayAccount}</span>
                                  </div>
                                )}
                                {selectedBill.paymentMethod && (
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">Payment Method:</span>
                                    <span className="font-medium capitalize">{selectedBill.paymentMethod}</span>
                                  </div>
                                )}
                                {selectedBill.lastPaidDate && (
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">Last Paid:</span>
                                    <span className="font-medium">
                                      {format(new Date(selectedBill.lastPaidDate), 'MMM d, yyyy')}
                                    </span>
                                  </div>
                                )}
                                {selectedBill.lastPaidAmount && (
                                  <div className="flex justify-between">
                                    <span className="text-gray-600">Last Amount:</span>
                                    <span className="font-medium">${selectedBill.lastPaidAmount}</span>
                                  </div>
                                )}
                                {!selectedBill.autopayAccount && !selectedBill.paymentMethod && !selectedBill.lastPaidDate && (
                                  <div className="text-center py-4 text-gray-500">
                                    <CreditCard className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                                    <p className="text-sm">No payment information available</p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Additional Information */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Settings */}
                      <div className="space-y-4">
                        <h4 className="text-lg font-semibold text-gray-900">Settings</h4>
                        <div className="space-y-3">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Recurring:</span>
                            <span className="font-medium">{selectedBill.isRecurring ? 'Yes' : 'No'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">AI Detected:</span>
                            <span className="font-medium">{selectedBill.aiDetected ? 'Yes' : 'No'}</span>
                          </div>
                          {selectedBill.confidenceScore && (
                            <div className="flex justify-between">
                              <span className="text-gray-600">Confidence Score:</span>
                              <span className="font-medium">{(selectedBill.confidenceScore * 100).toFixed(1)}%</span>
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span className="text-gray-600">Notification Days:</span>
                            <span className="font-medium">{selectedBill.notificationDaysBefore} days</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Late Fee:</span>
                            <span className="font-medium">${selectedBill.lateFeeAmount}</span>
                          </div>
                        </div>
                      </div>

                      {/* Timestamps */}
                      <div className="space-y-4">
                        <h4 className="text-lg font-semibold text-gray-900">Timestamps</h4>
                        <div className="space-y-3">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Created:</span>
                            <span className="font-medium text-sm">
                              {format(new Date(selectedBill.createdAt), 'MMM d, yyyy h:mm a')}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Updated:</span>
                            <span className="font-medium text-sm">
                              {format(new Date(selectedBill.updatedAt), 'MMM d, yyyy h:mm a')}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Reminder Sent:</span>
                            <span className="font-medium">{selectedBill.reminderSent ? 'Yes' : 'No'}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Notes */}
                    {selectedBill.notes && (
                      <div className="space-y-2">
                        <h4 className="text-lg font-semibold text-gray-900">Notes</h4>
                        <div className="bg-gray-50 rounded-lg p-4">
                          <p className="text-gray-700">{selectedBill.notes}</p>
                        </div>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex gap-3 pt-4 border-t border-gray-200">
                      {getEffectiveStatus(selectedBill) !== 'paid' && (
                        <Button
                          onClick={() => handleMarkAsPaid(selectedBill)}
                          className="flex-1 bg-green-600 hover:bg-green-700"
                          disabled={processingBills.has(selectedBill.id)}
                        >
                          {processingBills.has(selectedBill.id) ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Processing...
                            </>
                          ) : (
                            <>
                              <CheckCircle className="w-4 h-4 mr-2" />
                              Mark as Paid
                            </>
                          )}
                        </Button>
                      )}
                      <Button
                        onClick={() => {
                          handleCloseBillDetailsModal();
                          handleEditBill(selectedBill);
                        }}
                        variant="outline"
                        className="flex-1"
                      >
                        <Settings className="w-4 h-4 mr-2" />
                        Edit Bill
                      </Button>
                      <Button
                        onClick={() => {
                          handleCloseBillDetailsModal();
                          handleDeleteBill(selectedBill);
                        }}
                        variant="outline"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <X className="w-4 h-4 mr-2" />
                        Delete
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        </AnimatePresence>,
        document.body
      )}

      {/* Bill Edit Form Modal */}
      {showEditForm && createPortal(
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
            onClick={handleCloseEditForm}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-lg shadow-2xl max-w-6xl w-full text-xs"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Settings className="w-6 h-6 text-purple-600" />
                    <h2 className="text-xl font-semibold text-gray-900">Edit Bill</h2>
                  </div>
                  <button
                    onClick={handleCloseEditForm}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-6">
                <form onSubmit={handleEditBillSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Left Column */}
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="edit-name">Bill Name</Label>
                        <Input
                          id="edit-name"
                          value={editFormData.name || ''}
                          onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                          placeholder="Internet Service"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="edit-vendor">Vendor</Label>
                        <Input
                          id="edit-vendor"
                          value={editFormData.vendor || ''}
                          onChange={(e) => setEditFormData({ ...editFormData, vendor: e.target.value })}
                          placeholder="Comcast"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="edit-amount">Amount</Label>
                        <Input
                          id="edit-amount"
                          type="number"
                          step="0.01"
                          value={editFormData.amount || ''}
                          onChange={(e) => setEditFormData({ ...editFormData, amount: e.target.value })}
                          placeholder="79.99"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="edit-nextDueDate">Next Due Date *</Label>
                        <DatePicker
                          value={editFormData.nextDueDate || ''}
                          onChange={(val) => setEditFormData({ ...editFormData, nextDueDate: val })}
                          placeholder="Select next due date"
                          required
                        />
                        {editFormData.nextDueDate && (
                          <p className="text-xs text-gray-500 mt-1">
                            Current: {new Date(editFormData.nextDueDate).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Right Column */}
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="edit-category">Category</Label>
                        <Select value={editFormData.category || 'utilities'} onValueChange={(v) => setEditFormData({ ...editFormData, category: v })}>
                          <SelectTrigger className="h-10 rounded-md border-gray-300">
                            <SelectValue placeholder="Category" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="utilities">Utilities</SelectItem>
                            <SelectItem value="rent">Rent</SelectItem>
                            <SelectItem value="insurance">Insurance</SelectItem>
                            <SelectItem value="subscription">Subscription</SelectItem>
                            <SelectItem value="loans">Loans</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="edit-frequency">Frequency</Label>
                        <Select value={editFormData.frequency || 'monthly'} onValueChange={(v) => setEditFormData({ ...editFormData, frequency: v })}>
                          <SelectTrigger className="h-10 rounded-md border-gray-300">
                            <SelectValue placeholder="Frequency" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="monthly">Monthly</SelectItem>
                            <SelectItem value="quarterly">Quarterly</SelectItem>
                            <SelectItem value="yearly">Yearly</SelectItem>
                            <SelectItem value="weekly">Weekly</SelectItem>
                            <SelectItem value="one-time">One-time</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="edit-notificationDays">Notification Days Before</Label>
                        <Input
                          id="edit-notificationDays"
                          type="number"
                          min="1"
                          max="30"
                          value={editFormData.notificationDaysBefore || 3}
                          onChange={(e) => setEditFormData({ ...editFormData, notificationDaysBefore: parseInt(e.target.value) || 3 })}
                          placeholder="3"
                        />
                      </div>
                      <div>
                        <Label htmlFor="edit-lateFee">Late Fee Amount</Label>
                        <Input
                          id="edit-lateFee"
                          type="number"
                          step="0.01"
                          min="0"
                          value={editFormData.lateFeeAmount || 0}
                          onChange={(e) => setEditFormData({ ...editFormData, lateFeeAmount: parseFloat(e.target.value) || 0 })}
                          placeholder="0.00"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Additional Settings Row */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="edit-isRecurring"
                          checked={editFormData.isRecurring || false}
                          onCheckedChange={(checked) => setEditFormData({ ...editFormData, isRecurring: checked })}
                        />
                        <Label htmlFor="edit-isRecurring">Recurring Bill</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="edit-autopayEnabled"
                          checked={editFormData.autopayEnabled || false}
                          onCheckedChange={(checked) => setEditFormData({ ...editFormData, autopayEnabled: checked })}
                        />
                        <Label htmlFor="edit-autopayEnabled">Enable Auto-pay</Label>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="edit-notes">Notes (Optional)</Label>
                        <textarea
                          id="edit-notes"
                          value={editFormData.notes || ''}
                          onChange={(e) => setEditFormData({ ...editFormData, notes: e.target.value })}
                          placeholder="Additional notes about this bill..."
                          className="w-full p-2 border border-gray-300 rounded-md h-20 resize-none"
                        />
                      </div>
                    </div>
                  </div>

                  {editFormError && <FormError message={editFormError} />}

                  <div className="flex gap-3 pt-4 border-t border-gray-200">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleCloseEditForm}
                      className="flex-1"
                      disabled={editFormLoading}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      className="flex-1"
                      disabled={editFormLoading}
                    >
                      {editFormLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Updating...
                        </>
                      ) : (
                        'Update Bill'
                      )}
                    </Button>
                  </div>
                </form>
              </div>
            </motion.div>
          </motion.div>
        </AnimatePresence>,
        document.body
      )}

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && billToDelete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50"
            onClick={handleCloseDeleteConfirm}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-lg shadow-xl max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                    <X className="w-6 h-6 text-red-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Delete Bill</h3>
                    <p className="text-sm text-gray-600">This action cannot be undone.</p>
                  </div>
                </div>

                <div className="mb-6">
                  <p className="text-gray-700 mb-2">
                    Are you sure you want to delete this bill?
                  </p>
                  <div className="bg-gray-50 rounded-lg p-3">
                    <p className="font-medium text-gray-900">{billToDelete.name}</p>
                    <p className="text-sm text-gray-600">{billToDelete.vendor}</p>
                    <p className="text-sm text-gray-600">${billToDelete.amount}</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button
                    onClick={handleCloseDeleteConfirm}
                    variant="outline"
                    className="flex-1"
                    disabled={deleteLoading}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={confirmDeleteBill}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                    disabled={deleteLoading}
                  >
                    {deleteLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Deleting...
                      </>
                    ) : (
                      <>
                        <X className="w-4 h-4 mr-2" />
                        Delete Bill
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stripe Payment Modal */}
      {showInlinePayment && billForInlinePayment && createPortal(
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-[10000]"
            onClick={handleCancelInlinePayment}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-lg shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <StripeInlinePayment
                bill={billForInlinePayment}
                onPaymentSuccess={handleStripePaymentSuccess}
                onCancel={handleCancelInlinePayment}
              />
            </motion.div>
          </motion.div>
        </AnimatePresence>,
        document.body
      )}

      {/* Payment Form Modal */}
      <AnimatePresence>
        {showPaymentForm && billToPay && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50"
            onClick={handleClosePaymentForm}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-lg shadow-xl max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">Mark Bill as Paid</h3>
                      <p className="text-sm text-gray-600">{billToPay.name} - {billToPay.vendor}</p>
                    </div>
                  </div>
                  <button
                    onClick={handleClosePaymentForm}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-6">
                <form onSubmit={handlePaymentSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="paidAmount">Amount Paid</Label>
                    <Input
                      id="paidAmount"
                      type="number"
                      step="0.01"
                      value={paymentFormData.paidAmount}
                      onChange={(e) => setPaymentFormData({ ...paymentFormData, paidAmount: e.target.value })}
                      placeholder="79.99"
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Original amount: ${billToPay.amount}
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="paidDate">Payment Date</Label>
                    <DatePicker
                      value={paymentFormData.paidDate}
                      onChange={(val) => setPaymentFormData({ ...paymentFormData, paidDate: val })}
                      placeholder="Select payment date"
                      required
                    />
                  </div>

                  {paymentFormError && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                      <p className="text-red-800 text-sm">{paymentFormError}</p>
                    </div>
                  )}

                  <div className="flex gap-3 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleClosePaymentForm}
                      className="flex-1"
                      disabled={paymentFormLoading}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                      disabled={paymentFormLoading}
                    >
                      {paymentFormLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Mark as Paid
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Autopay Configuration Modal */}
      <AnimatePresence>
        {showAutopayConfigModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50"
            onClick={handleCloseAutopayConfig}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-lg shadow-xl max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                      <CreditCard className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">Configure Autopay Processing</h3>
                      <p className="text-sm text-gray-600">Set parameters for autopay processing</p>
                    </div>
                  </div>
                  <button
                    onClick={handleCloseAutopayConfig}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-6">
                <form onSubmit={handleAutopayConfigSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="dryRun">Dry Run Mode</Label>
                    <div className="flex items-center gap-3 mt-2">
                      <Switch
                        id="dryRun"
                        checked={autopayConfigData.dryRun}
                        onCheckedChange={(checked) => setAutopayConfigData({ ...autopayConfigData, dryRun: checked })}
                      />
                      <Label htmlFor="dryRun" className="text-sm">
                        {autopayConfigData.dryRun ? 'Simulation Mode (No actual payments)' : 'Live Mode (Real payments will be processed)'}
                      </Label>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {autopayConfigData.dryRun
                        ? 'This will simulate the autopay process without making actual payments.'
                        : 'This will process real payments for eligible bills.'}
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="maxAmount">Maximum Amount per Bill</Label>
                    <Input
                      id="maxAmount"
                      type="number"
                      step="0.01"
                      value={autopayConfigData.maxAmount}
                      onChange={(e) => setAutopayConfigData({ ...autopayConfigData, maxAmount: e.target.value })}
                      placeholder="100.00"
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Only bills with amounts up to this limit will be processed for autopay.
                    </p>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleCloseAutopayConfig}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                    >
                      <CreditCard className="w-4 h-4 mr-2" />
                      Process Autopay
                    </Button>
                  </div>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageWrapper>
  );
}

// Export with error boundary
const BillsWithErrorBoundary = () => (
  <BillsErrorBoundary>
    <Bills />
  </BillsErrorBoundary>
);

export default BillsWithErrorBoundary;
