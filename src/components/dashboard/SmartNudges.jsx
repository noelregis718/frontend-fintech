import React from 'react';
import { motion } from 'framer-motion';
import DatePicker from '../ui/datePicker';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../ui/select';
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import apiClient from '../../services/api/apiClient';
import { TransactionService } from '../../services/api/transactionService';
import { PlaidService } from '../../services/api/plaidService';
import toast from 'react-hot-toast';
import { 
  Gift, 
  Star, 
  Zap,
  DollarSign,
  Calendar,
  Loader2,
  ArrowUpRight,
  ArrowDownRight,
  FileText,
  Info,
  X,
  Scissors,
  Search,
  Building2,
  Eye,
  EyeOff
} from "lucide-react";
import { useFinancialDataContext } from '../../contexts/FinancialDataContext';
import { createPortal } from 'react-dom';

export default function SmartNudges({ onAdvancedSearch, transactions: passedTransactions, loading: passedLoading, error: passedError }) {
  const [txLoading, setTxLoading] = React.useState(false);
  const [txError, setTxError] = React.useState(null);
  const [transactions, setTransactions] = React.useState([]);
  
  // Get connected accounts first (needed for enrichment)
  const { plaidAccounts } = useFinancialDataContext();
  
  // Create account lookup map for enriching transactions with bank account info
  const accountLookupMap = React.useMemo(() => {
    const map = new Map();
    (plaidAccounts || []).forEach((account) => {
      const accountId = account.account_id || account.id;
      if (accountId) {
        map.set(accountId, {
          institution_name: account.institution_name || account.institutionName || account.name || null,
          account_name: account.name || account.account_name || account.official_name || null
        });
      }
    });
    return map;
  }, [plaidAccounts]);
  
  // Enrich passed transactions with account info if they're provided
  const enrichedPassedTransactions = React.useMemo(() => {
    if (!passedTransactions) return null;
    
    return passedTransactions.map(tx => {
      const accountId = tx.account_id || tx.accountId || tx.account?.account_id || tx.account?.id;
      const accountInfo = accountId ? accountLookupMap.get(accountId) : null;
      const existingAccount = tx.account || tx.Account || null;
      const existingInstitution = tx.institution || tx.Institution || null;
      
      return {
        ...tx,
        institution_name: tx.institution_name || existingInstitution?.name || accountInfo?.institution_name || null,
        account_name: tx.account_name || existingAccount?.name || tx.account?.name || accountInfo?.account_name || null
      };
    });
  }, [passedTransactions, accountLookupMap]);
  
  // Use enriched passed transactions if available, otherwise use local state
  const displayTransactions = enrichedPassedTransactions || transactions;
  const displayLoading = passedLoading !== undefined ? passedLoading : txLoading;
  const displayError = passedError !== undefined ? passedError : txError;
  const [showAll, setShowAll] = React.useState(false);
  const [showCreate, setShowCreate] = React.useState(false);
  const [createLoading, setCreateLoading] = React.useState(false);
  const [analytics, setAnalytics] = React.useState(null);
  const [analyticsLoading, setAnalyticsLoading] = React.useState(false);
  // Popup-specific state
  const [popupPeriod, setPopupPeriod] = React.useState('week');
  const [popupAnalytics, setPopupAnalytics] = React.useState(null);
  const [popupSpending, setPopupSpending] = React.useState(null);
  const [popupDuplicates, setPopupDuplicates] = React.useState(null);
  const [showBulkModal, setShowBulkModal] = React.useState(false);
  const [bulkCategory, setBulkCategory] = React.useState('');
  const [bulkLoading, setBulkLoading] = React.useState(false);
  const [bulkOperationType, setBulkOperationType] = React.useState('categorize');
  const [bulkResponse, setBulkResponse] = React.useState(null);
  const [bulkOperationData, setBulkOperationData] = React.useState({});
  const [aiLoading, setAiLoading] = React.useState(false);
  const [popupSelected, setPopupSelected] = React.useState(null);
  const [popupSelectedLoading, setPopupSelectedLoading] = React.useState(false);
  const [showEditModal, setShowEditModal] = React.useState(false);
  const [popupEditLoading, setPopupEditLoading] = React.useState(false);
  const [popupEditForm, setPopupEditForm] = React.useState({ amount: '', description: '', merchant: '', category: '' });
  const [popupTxLoading, setPopupTxLoading] = React.useState(false);
  const [popupTransactions, setPopupTransactions] = React.useState([]);
  const [showSpendingByCategory, setShowSpendingByCategory] = React.useState(true);
  const [popupDaysFilter, setPopupDaysFilter] = React.useState(30);
  const [popupSearchTerm, setPopupSearchTerm] = React.useState('');

  const handleBulkTaxDeductible = async (value) => {
    try {
      setBulkLoading(true);
      // Apply to the currently listed transactions in the popup
      const ids = (popupTransactions || []).map(t => t.id).filter(Boolean);
      if (ids.length === 0) {
        toast('No transactions to update');
        return;
      }
      const payload = { operations: [{ type: 'tax_deductible', transactionIds: ids, data: { taxDeductible: !!value } }] };
      const res = await TransactionService.bulkUpdateTransactions(payload);
      const data = res?.data?.data || res?.data;
      toast.success(data?.message || `Updated ${ids.length} transactions`);
      await fetchPopupData(popupPeriod);
      setShowBulkModal(false);
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Bulk update failed');
    } finally {
      setBulkLoading(false);
    }
  };

  const handleBulkUpdate = async () => {
    try {
      setBulkLoading(true);
      setBulkResponse(null);
      
      // Get transaction IDs from popup transactions
      const transactionIds = (popupTransactions || []).map(t => t.id).filter(Boolean);
      if (transactionIds.length === 0) {
        toast.error('No transactions selected');
        return;
      }

      // Build operation data based on type
      let operationData = {};
      switch (bulkOperationType) {
        case 'categorize':
          operationData = { category: bulkCategory || 'general' };
          break;
        case 'tax_deductible':
          operationData = { taxDeductible: bulkOperationData.taxDeductible ?? true };
          break;
        default:
          operationData = bulkOperationData;
      }

      // If we're categorizing, use the dedicated bulkCategorize endpoint
      if (bulkOperationType === 'categorize') {
        try {
          console.log('🚀 Bulk Categorize Request:', { transactionIds, category: bulkCategory || 'general' });
          const res = await TransactionService.bulkCategorize(transactionIds, bulkCategory || 'general');
          const count = res?.data?.count ?? res?.count ?? transactionIds.length;

          const responseData = {
            success: true,
            data: {
              processed: count,
              successful: count,
              failed: 0,
              operations: [
                {
                  type: 'categorize',
                  transactionIds,
                  success: true,
                  updatedCount: count,
                  data: { category: bulkCategory || 'general' }
                }
              ]
            },
            message: `Processed ${count} operations, ${count} successful, 0 failed`
          };

          console.log('✅ Bulk Categorize Response (normalized):', responseData);
          setBulkResponse(responseData);
          toast.success(responseData.message);
          await fetchPopupData(popupPeriod);
        } catch (e) {
          console.error('❌ Bulk Categorize Error:', e);
          const errorResponse = {
            success: false,
            message: e?.response?.data?.message || e?.message || 'Bulk categorize failed',
            error: e?.response?.data || e?.message
          };
          setBulkResponse(errorResponse);
          toast.error(errorResponse.message);
        }
        return;
      }

      const payload = {
        operations: [{
          type: bulkOperationType,
          transactionIds: transactionIds,
          data: operationData
        }]
      };

      console.log('🚀 Bulk Update Request:', payload);
      const res = await TransactionService.bulkUpdateTransactions(payload);
      
      // Handle response structure
      const responseData = res?.data || res;
      console.log('✅ Bulk Update Response:', responseData);
      
      setBulkResponse(responseData);
      
      if (responseData?.success) {
        const message = responseData?.message || `Processed ${responseData?.data?.processed || 0} operations, ${responseData?.data?.successful || 0} successful, ${responseData?.data?.failed || 0} failed`;
        toast.success(message);
        await fetchPopupData(popupPeriod);
      } else {
        toast.error(responseData?.message || 'Bulk update failed');
      }
    } catch (e) {
      console.error('❌ Bulk Update Error:', e);
      setBulkResponse({
        success: false,
        message: e?.response?.data?.message || e?.message || 'Bulk update failed',
        error: e?.response?.data || e?.message
      });
      toast.error(e?.response?.data?.message || 'Bulk update failed');
    } finally {
      setBulkLoading(false);
    }
  };
  
  // Split transaction modal state
  const [showSplitModal, setShowSplitModal] = React.useState(false);
  const [selectedTransactionForSplit, setSelectedTransactionForSplit] = React.useState(null);
  const [splitLoading, setSplitLoading] = React.useState(false);
  const [splits, setSplits] = React.useState([]);
  const [splitErrors, setSplitErrors] = React.useState({});

  // Debug: Monitor analytics changes
  React.useEffect(() => {
    console.log('🔄 SmartNudges: popupAnalytics changed:', popupAnalytics);
  }, [popupAnalytics]);

  const fetchAnalytics = React.useCallback(async () => {
    // Analytics endpoint removed - not available in backend
    console.log('📊 Analytics endpoint not available, skipping analytics fetch');
    setAnalytics(null);
    setAnalyticsLoading(false);
  }, []);
  const loadTransactionDetails = React.useCallback(async (id) => {
    if (!id) return;
    try {
      setPopupSelectedLoading(true);
      const res = await TransactionService.getTransactionById(id);
      const data = res?.data?.data || res?.data || res;
      setPopupSelected(data || null);
      if (data) {
        setPopupEditForm({ amount: Number(data.amount || 0), description: data.description || '', merchant: data.merchant || '', category: data.category || '' });
      }
    } catch (e) {
      setPopupSelected(null);
    } finally {
      setPopupSelectedLoading(false);
    }
  }, []);

  const openEditFor = React.useCallback(async (id) => {
    if (!id) return;
    try {
      setPopupSelectedLoading(true);
      const res = await TransactionService.getTransactionById(id);
      const data = res?.data?.data || res?.data || res;
      setPopupSelected(data || null);
      if (data) {
        setPopupEditForm({ amount: Number(data.amount || 0), description: data.description || '', merchant: data.merchant || '', category: data.category || '' });
        setShowEditModal(true);
      }
    } catch (e) {
      setPopupSelected(null);
    } finally {
      setPopupSelectedLoading(false);
    }
  }, []);

  const fetchPopupData = React.useCallback(async (period = 'week') => {
    setPopupPeriod(period);
    try {
      // Skip backend analytics - always compute from transactions for accuracy
      let data = null;
      // try {
      //   const res = await TransactionService.getAnalytics(period);
      //   data = res?.data || res;
      //   setPopupAnalytics(data || null);
      // } catch {
      //   setPopupAnalytics(null);
      // }
      // Spending by category (uses explicit date range from image params)
      try {
        const rangeForSpending = data?.dateRange || computeRange(period);
        // Endpoint expects period to be 'month' (per Swagger). We'll always send 'month'
        // and control the actual range via start/end to avoid validation errors.
        const sres = await TransactionService.getSpendingByCategory({
          period: 'month',
          startDate: rangeForSpending.start,
          endDate: rangeForSpending.end,
        });
        const sbc = sres?.data || sres || {};
        const normalized = {
          ...sbc,
          totalSpending: sbc.totalSpending ?? 0,
          period: {
            start: rangeForSpending.start,
            end: rangeForSpending.end,
            type: period,
          },
          categories: Array.isArray(sbc.categories) ? sbc.categories : [],
          summary: sbc.summary || { transactionCount: 0, averageTransaction: 0, topCategory: null }
        };
        setPopupSpending(normalized);
      } catch {
        setPopupSpending(null);
      }
      const range = data?.dateRange || computeRange(period);
      const start = range?.start;
      const end = range?.end;
      setPopupTxLoading(true);
      try {
        const qs = start && end ? `?limit=100&offset=0&startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}&sortBy=date&sortOrder=desc` : `?limit=100&offset=0`;
        const txRes = await apiClient.get(`/transactions${qs}`);
        let list = txRes?.data?.data?.transactions || txRes?.data?.transactions || [];
        
        // Enrich transactions with account information
        list = list.map(tx => {
          const accountId = tx.account_id || tx.accountId || tx.account?.account_id || tx.account?.id;
          const accountInfo = accountId ? accountLookupMap.get(accountId) : null;
          
          // Also check if transaction already has account/institution embedded
          const existingAccount = tx.account || tx.Account || null;
          const existingInstitution = tx.institution || tx.Institution || null;
          
          return {
            ...tx,
            institution_name: tx.institution_name || existingInstitution?.name || accountInfo?.institution_name || null,
            account_name: tx.account_name || existingAccount?.name || tx.account?.name || accountInfo?.account_name || null
          };
        });
        
        setPopupTransactions(Array.isArray(list) ? list : []);
        // Always compute stats from transactions to ensure accuracy (override backend data)
        const totals = (Array.isArray(list) ? list : []).reduce((acc, t) => {
          const amt = Number(t.amount) || 0;
          const type = (t.type || '').toLowerCase();
          // For transactions in this context, treat all as expenses unless explicitly marked as income
          if (type === 'income' || type === 'credit') {
            acc.totalIncome += amt;
          } else {
            // Default all other transactions to expenses
            acc.totalExpenses += amt;
          }
          acc.totalTransactions += 1;
          return acc;
        }, { totalTransactions: 0, totalIncome: 0, totalExpenses: 0 });
        const net = totals.totalIncome - totals.totalExpenses;
        
        console.log('🔄 SmartNudges: Computed analytics from transactions:', {
          transactions: list.length,
          totals,
          net,
          period,
          transactionList: list.map(t => ({ description: t.description, amount: t.amount, type: t.type }))
        });
        
        const analyticsData = { 
          period, 
          dateRange: range, 
          statistics: { 
            ...totals, 
            netCashFlow: net, 
            avgTransaction: totals.totalTransactions ? ( (totals.totalIncome + totals.totalExpenses) / totals.totalTransactions) : 0, 
            aiCategorized: 0, 
            aiCategorizedPercentage: 0 
          } 
        };
        
        console.log('🔄 SmartNudges: Setting analytics data:', analyticsData);
        setPopupAnalytics(analyticsData);
      } finally {
        setPopupTxLoading(false);
      }
      // Load duplicates with default options
      try {
        const dres = await TransactionService.getDuplicates({ days: 3, amountTolerance: 0.01 });
        setPopupDuplicates(dres?.data || dres);
      } catch {
        setPopupDuplicates(null);
      }
    } catch (e) {
      setPopupAnalytics(null);
      setPopupTransactions([]);
    }
  }, [accountLookupMap]);

  // Split transaction handlers
  const handleSplitTransaction = React.useCallback((transaction) => {
    setSelectedTransactionForSplit(transaction);
    // Initialize with 2 splits by default
    setSplits([
      {
        amount: '',
        description: '',
        category: 'Other',
        notes: ''
      },
      {
        amount: '',
        description: '',
        category: 'Other',
        notes: ''
      }
    ]);
    setSplitErrors({});
    setShowSplitModal(true);
  }, []);

  const handleSplitSubmit = React.useCallback(async () => {
    if (!selectedTransactionForSplit) return;
    
    setSplitLoading(true);
    setSplitErrors({});
    
    try {
      // Validate splits
      const newErrors = {};
      let isValid = true;
      let totalAmount = 0;

      if (splits.length < 2) {
        newErrors.general = 'You must have at least 2 splits';
        isValid = false;
      }

      splits.forEach((split, index) => {
        if (!split.amount || parseFloat(split.amount) <= 0) {
          newErrors[`${index}-amount`] = 'Amount must be greater than 0';
          isValid = false;
        } else {
          totalAmount += parseFloat(split.amount);
        }
        
        if (!split.description.trim()) {
          newErrors[`${index}-description`] = 'Description is required';
          isValid = false;
        }
      });

      const originalAmount = parseFloat(selectedTransactionForSplit.amount) || 0;
      if (Math.abs(totalAmount - originalAmount) > 0.01) {
        newErrors.total = `Total split amount ($${totalAmount.toFixed(2)}) must equal original amount ($${originalAmount.toFixed(2)})`;
        isValid = false;
      }

      if (!isValid) {
        setSplitErrors(newErrors);
        return;
      }

      // Prepare split data
      const splitData = {
        splits: splits.map(split => ({
          amount: parseFloat(split.amount),
          description: split.description.trim(),
          category: split.category,
          notes: split.notes.trim()
        }))
      };

      console.log('🔄 SmartNudges: Splitting transaction:', selectedTransactionForSplit.id, splitData);
      
      // Call the split transaction API
      await TransactionService.splitTransaction(selectedTransactionForSplit.id, splitData);
      
      toast.success('Transaction split successfully!');
      setShowSplitModal(false);
      setSelectedTransactionForSplit(null);
      setSplits([]);
      setSplitErrors({});
      
      // Refresh the popup data
      await fetchPopupData(popupPeriod);
      
    } catch (error) {
      console.error('Error splitting transaction:', error);
      toast.error('Failed to split transaction. Please try again.');
    } finally {
      setSplitLoading(false);
    }
  }, [selectedTransactionForSplit, splits, popupPeriod, fetchPopupData]);

  const handleCloseSplitModal = React.useCallback(() => {
    setShowSplitModal(false);
    setSelectedTransactionForSplit(null);
    setSplits([]);
    setSplitErrors({});
  }, []);

  const computeRange = (period) => {
    const now = new Date();
    let start;
    if (period === 'week') {
      start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (period === 'month') {
      start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else if (period === 'quarter') {
      start = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    } else if (period === 'year') {
      start = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
    } else {
      start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }
    return { start: start.toISOString(), end: now.toISOString() };
  };

  const [createForm, setCreateForm] = React.useState({
    amount: 0,
    description: '',
    merchant: '',
    category: '',
    type: 'debit',
    date: new Date().toISOString().slice(0,10)
  });

  // Build fast lookup sets for filtering (using plaidAccounts defined earlier)
  const allowedAccountIds = React.useMemo(() => new Set((plaidAccounts || []).map(a => a.account_id || a.id).filter(Boolean)), [plaidAccounts]);
  const allowedItemIds = React.useMemo(() => new Set((plaidAccounts || []).map(a => a.item_id || a.plaid_item_id || a.itemId).filter(Boolean)), [plaidAccounts]);

  const syncAndFetchTransactions = React.useCallback(async () => {
    setTxLoading(true);
    setTxError(null);
    try {
      console.log('🔄 SmartNudges: Fetching transactions using the working method...');
      
      // Simple approach: Just fetch from /transactions endpoint
      // The backend should return ALL transactions (Plaid + receipts + manual) merged
      const response = await TransactionService.getTransactions({ 
        limit: 200, 
        page: 1,
        sortBy: 'date',
        sortOrder: 'desc'
      });
      
      console.log('✅ SmartNudges: Raw response:', response);
      
      // Extract transactions from various possible response structures
      let transactions = [];
      const data = response?.data;
      
      if (Array.isArray(data)) {
        transactions = data;
      } else if (data?.transactions && Array.isArray(data.transactions)) {
        transactions = data.transactions;
      } else if (data?.data?.transactions && Array.isArray(data.data.transactions)) {
        transactions = data.data.transactions;
      } else if (data?.data && Array.isArray(data.data)) {
        transactions = data.data;
      }
      
      console.log('✅ SmartNudges: Extracted transactions:', transactions.length);
      console.log('🔍 SmartNudges: Sample transactions:', transactions.slice(0, 5));
      
      // Count by source
      const plaidCount = transactions.filter(t => 
        t.source === 'plaid' || 
        t.item_id || 
        t.plaid_item_id || 
        t.account_id || 
        t.plaid_account_id
      ).length;
      const receiptCount = transactions.filter(t => t.source === 'receipt' || t.isReceipt).length;
      
      console.log('📊 SmartNudges: Transaction breakdown:', {
        total: transactions.length,
        plaid: plaidCount,
        receipts: receiptCount,
        other: transactions.length - plaidCount - receiptCount
      });
      
      // Mark sources if not already marked and enrich with account info
      const marked = transactions.map(tx => {
        let enrichedTx = { ...tx };
        
        // Mark source if not already marked
        if (!enrichedTx.source) {
          if (tx.item_id || tx.plaid_item_id || tx.account_id || tx.plaid_account_id) {
            enrichedTx.source = 'plaid';
          } else if (tx.isReceipt) {
            enrichedTx.source = 'receipt';
          }
        }
        
        // Enrich with bank account information
        const accountId = tx.account_id || tx.accountId || tx.account?.account_id || tx.account?.id;
        const accountInfo = accountId ? accountLookupMap.get(accountId) : null;
        
        // Also check if transaction already has account/institution embedded
        const existingAccount = tx.account || tx.Account || null;
        const existingInstitution = tx.institution || tx.Institution || null;
        
        enrichedTx.institution_name = tx.institution_name || existingInstitution?.name || accountInfo?.institution_name || null;
        enrichedTx.account_name = tx.account_name || existingAccount?.name || tx.account?.name || accountInfo?.account_name || null;
        
        return enrichedTx;
      });
      
      setTransactions(marked);
      
    } catch (err) {
      console.error('❌ SmartNudges: Error fetching transactions:', err);
      console.error('❌ Error details:', err.response?.data || err.message);
      setTxError(err?.response?.data?.message || err?.message || 'Failed to load transactions');
      setTransactions([]);
    } finally {
      setTxLoading(false);
    }
  }, [accountLookupMap]);

  React.useEffect(() => {
    // Only fetch transactions if no passed transactions are provided
    if (!passedTransactions) {
      syncAndFetchTransactions();
    }
    fetchAnalytics();
    const handler = () => {
      if (!passedTransactions) {
        syncAndFetchTransactions();
      }
      fetchAnalytics();
    };
    window.addEventListener('ankfin:transactions:refresh', handler);
    return () => window.removeEventListener('ankfin:transactions:refresh', handler);
  }, [syncAndFetchTransactions, fetchAnalytics, passedTransactions]);

  // Keep the filter in sync with connected accounts
  React.useEffect(() => {
    if (!passedTransactions) {
      syncAndFetchTransactions();
    }
  }, [allowedAccountIds, allowedItemIds, passedTransactions, syncAndFetchTransactions]);

  // Helper to get modal transactions filtered by timeframe and search term
  const getPopupFilteredTransactions = () => {
    const baseList = Array.isArray(displayTransactions) ? displayTransactions : [];
    if (!baseList.length) return [];

    // Timeframe filter
    let filtered = baseList;
    if (popupDaysFilter && popupDaysFilter > 0) {
      const now = new Date();
      const cutoffTime = now.getTime() - popupDaysFilter * 24 * 60 * 60 * 1000;
      filtered = filtered.filter(tx => {
        const rawDate = tx.date || tx.createdAt || tx.transaction_date;
        if (!rawDate) return false;
        const d = new Date(rawDate);
        if (Number.isNaN(d.getTime())) return false;
        return d.getTime() >= cutoffTime;
      });
    }

    // Text search filter
    const term = popupSearchTerm.trim().toLowerCase();
    if (term) {
      filtered = filtered.filter(tx => {
        const fields = [
          tx.description,
          tx.merchant,
          tx.category,
          tx.category_name,
          tx.institution_name,
          tx.account_name
        ];
        return fields.some(
          f => typeof f === 'string' && f.toLowerCase().includes(term)
        );
      });
    }

    return filtered;
  };

  return (
    <>
      <Card className="border-0 shadow-sm bg-white">
      <CardHeader className="py-3">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <FileText className="w-4 h-4 text-indigo-600" />
            <span className="text-sm font-semibold text-gray-800 whitespace-nowrap">Transactions</span>
          </div>
          <div className="flex items-center">
            <button onClick={() => { setShowAll(true); }} title="Know more"
              className="text-xs text-gray-600 hover:text-indigo-600 focus:outline-none inline-flex items-center gap-1">
              <Info className="w-3 h-3" /> Know More
            </button>
            <span className="mx-2 text-gray-300">|</span>
            <button onClick={() => setShowCreate(true)} title="Add transaction"
              className="text-xs text-gray-600 hover:text-indigo-600 focus:outline-none inline-flex items-center gap-1">
              + Add
            </button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 pb-0">
        {/* Analytics summary */}
        {analytics && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-2">
            <div className="rounded-lg bg-gray-50 p-2">
              <p className="text-[10px] text-gray-500">Total Transactions</p>
              <p className="text-xs font-semibold text-gray-900">{analytics.statistics?.totalTransactions ?? 0}</p>
            </div>
            <div className="rounded-lg bg-emerald-50 p-2">
              <p className="text-[10px] text-emerald-700">Total Income</p>
              <p className="text-xs font-semibold text-emerald-700">${(analytics.statistics?.totalIncome ?? 0).toLocaleString()}</p>
            </div>
            <div className="rounded-lg bg-rose-50 p-2">
              <p className="text-[10px] text-rose-700">Total Expenses</p>
              <p className="text-xs font-semibold text-rose-700">${(analytics.statistics?.totalExpenses ?? 0).toLocaleString()}</p>
            </div>
            <div className="rounded-lg bg-indigo-50 p-2">
              <p className="text-[10px] text-indigo-700">Net Cash Flow</p>
              <p className="text-xs font-semibold text-indigo-700">${(analytics.statistics?.netCashFlow ?? 0).toLocaleString()}</p>
            </div>
          </div>
        )}

        {/* Recent transactions container */}
        <div className="mt-1 mb-0">
          <div className="flex items-center justify-between mb-0">
            <p className="text-sm font-medium text-gray-900">Recent transactions</p>
            <div className="flex items-center gap-3">
              <button onClick={syncAndFetchTransactions} className="text-xs text-indigo-600 hover:underline focus:outline-none">
                {displayLoading ? 'Loading...' : 'Refresh'}
              </button>
            </div>
          </div>

          {displayLoading ? (
            <div className="flex items-center gap-2 text-gray-600">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> <span className="text-xs">Loading...</span>
            </div>
          ) : displayError ? (
            <p className="text-xs text-red-600">{displayError}</p>
          ) : displayTransactions.length === 0 ? (
            <div className="flex items-center gap-2 text-gray-500">
              <FileText className="w-3.5 h-3.5" /> <span className="text-xs">No transactions found.</span>
            </div>
          ) : (
            <div 
              className="rounded-md border border-gray-200 overflow-y-auto overflow-x-hidden w-full mb-0"
              style={{ maxHeight: 300, scrollbarWidth: 'thin', scrollbarColor: '#d1d5db #f3f4f6' }}
            >
              <ul className="divide-y divide-gray-100">
              {displayTransactions.map((tx) => {
                const isCredit = (tx.type || '').toLowerCase() === 'credit';
                const amount = Number(tx.amount) || 0;
                const categoryRaw = (tx.category || tx.category_name || tx.subcategory || '').toString();
                const category = categoryRaw
                  .toLowerCase()
                  .split('_')
                  .map(s => s.charAt(0).toUpperCase() + s.slice(1))
                  .join(' ') || 'General';
                const typeLabel = (tx.transaction_type || tx.type || '').toString().replace(/_/g, ' ').toLowerCase();
                
                // Get bank name - prioritize shorter institution name
                const bankName = tx.institution_name || tx.account_name || null;
                
                return (
                  <li key={tx.id || `${tx.date}-${tx.description}`} className="p-2.5 bg-white hover:bg-gray-50 transition-colors">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 flex-1 min-w-0">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm ${isCredit ? 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200' : 'bg-rose-50 text-rose-600 ring-1 ring-rose-200'}`}>
                          {isCredit ? <ArrowDownRight className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 mb-1">
                            <p className="text-xs font-semibold text-gray-900 truncate">{tx.description || tx.merchant || 'Transaction'}</p>
                            {(tx.source === 'receipt' || tx.isReceipt) && (
                              <Badge variant="secondary" className="text-[9px] px-1.5 py-0.5 bg-blue-100 text-blue-700 flex-shrink-0">
                                Receipt
                              </Badge>
                            )}
                            {typeLabel && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 flex-shrink-0">
                                {typeLabel.replace(/\b\w/g, c => c.toUpperCase())}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px] text-gray-500">
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              <span>{tx.date ? new Date(tx.date).toLocaleDateString() : '—'}</span>
                            </div>
                            {category && (
                              <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-medium whitespace-nowrap">
                                {category}
                              </span>
                            )}
                            {bankName && (
                              <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 whitespace-nowrap">
                                <Building2 className="w-3 h-3 flex-shrink-0" />
                                <span className="font-medium" title={`${tx.institution_name || ''}${tx.institution_name && tx.account_name ? ' • ' : ''}${tx.account_name || ''}`}>
                                  {bankName}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className={`flex items-center gap-0.5 text-sm font-bold flex-shrink-0 ${isCredit ? 'text-emerald-600' : 'text-rose-600'}`}>
                        <DollarSign className="w-3.5 h-3.5" />
                        <span>{amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  </li>
                );
              })}
              </ul>
            </div>
          )}
        </div>

        {/* All Transactions Popup with overlay */}
        {showAll && createPortal(
          <div className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60" onClick={() => setShowAll(false)}>
            <div className="w-[95vw] max-w-4xl bg-white border border-gray-200 rounded-xl shadow-2xl max-h-[90vh] flex flex-col" onClick={(e)=>e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b border-gray-200 flex-shrink-0">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                <h3 className="text-sm font-semibold text-gray-900">All Transactions</h3>
              </div>
              <div className="flex items-center gap-3">
                {/* Timeframe filter for modal transactions - matches app dropdown style */}
                <div className="flex items-center gap-2 text-[11px] text-gray-600">
                  <span className="whitespace-nowrap">Timeframe</span>
                  <Select
                    value={String(popupDaysFilter)}
                    onValueChange={(value) => setPopupDaysFilter(Number(value) || 30)}
                  >
                    <SelectTrigger className="h-8 px-2 py-1 rounded-md border-gray-300 bg-white shadow-sm text-[11px] min-w-[110px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="text-[11px]">
                      <SelectItem value="7">Last 7 days</SelectItem>
                      <SelectItem value="15">Last 15 days</SelectItem>
                      <SelectItem value="30">Last 30 days</SelectItem>
                      <SelectItem value="45">Last 45 days</SelectItem>
                      <SelectItem value="90">Last 90 days</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {/* Search within timeframe */}
                <div className="flex items-center gap-2 text-[11px] text-gray-600">
                  <span className="hidden md:inline whitespace-nowrap">Search</span>
                  <div className="relative">
                    <Search className="w-3 h-3 text-gray-400 absolute left-2 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={popupSearchTerm}
                      onChange={(e) => setPopupSearchTerm(e.target.value)}
                      placeholder="e.g. Uber"
                      className="h-8 pl-5 pr-2 py-1 border border-gray-300 rounded-md bg-white text-[11px] focus:outline-none focus:ring-1 focus:ring-indigo-500 min-w-[120px]"
                    />
                  </div>
                </div>
                <button onClick={() => setShowAll(false)} className="p-1 text-gray-500 hover:text-gray-700 focus:outline-none">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            {(() => {
              const popupFilteredTransactions = getPopupFilteredTransactions();
              if (popupFilteredTransactions.length === 0) {
                return null;
              }

              const totalIncome = popupFilteredTransactions
                .filter(tx => (tx.type || '').toLowerCase().includes('income') || (tx.type || '').toLowerCase().includes('credit'))
                .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);

              const totalExpenses = popupFilteredTransactions
                .filter(tx => !(tx.type || '').toLowerCase().includes('income') && !(tx.type || '').toLowerCase().includes('credit'))
                .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);

              const netCashFlow = totalIncome - totalExpenses;

              const searchLabel = popupSearchTerm.trim();
              const searchTotal = searchLabel
                ? popupFilteredTransactions
                    .filter(tx => !(tx.type || '').toLowerCase().includes('income') && !(tx.type || '').toLowerCase().includes('credit'))
                    .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0)
                : 0;

              return (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 border-b border-gray-200 flex-shrink-0">
                  <div className="rounded-lg bg-gray-50 p-3">
                    <p className="text-xs text-gray-500">Total Transactions</p>
                    <p className="text-sm font-semibold text-gray-900">{popupFilteredTransactions.length}</p>
                  </div>
                  <div className="rounded-lg bg-emerald-50 p-3">
                    <p className="text-xs text-emerald-700">Total Income</p>
                    <p className="text-sm font-semibold text-emerald-700">
                      ${totalIncome.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-lg bg-rose-50 p-3">
                    <p className="text-xs text-rose-700">Total Expenses</p>
                    <p className="text-sm font-semibold text-rose-700">
                      ${totalExpenses.toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-lg bg-indigo-50 p-3">
                    <p className="text-xs text-indigo-700">Net Cash Flow</p>
                    <p className="text-sm font-semibold text-indigo-700">
                      ${netCashFlow.toLocaleString()}
                    </p>
                  </div>
                  {searchLabel && (
                    <div className="rounded-lg bg-yellow-50 p-3 md:col-span-2">
                      <p className="text-xs text-yellow-800">
                        Total spent on "<span className="font-semibold">{searchLabel}</span>" in this timeframe
                      </p>
                      <p className="text-sm font-semibold text-yellow-800">
                        ${searchTotal.toLocaleString()}
                      </p>
                    </div>
                  )}
                </div>
              );
            })()}
            {(() => {
              const popupFilteredTransactions = getPopupFilteredTransactions();
              if (popupFilteredTransactions.length === 0) {
                return null;
              }

              // Calculate spending by category from real transactions
              const categorySpending = popupFilteredTransactions.reduce((acc, tx) => {
                const category = tx.category || tx.category_name || 'Uncategorized';
                const amount = Number(tx.amount) || 0;
                if (!acc[category]) {
                  acc[category] = 0;
                }
                acc[category] += amount;
                return acc;
              }, {});

              const categoryArray = Object.entries(categorySpending)
                .map(([category, amount]) => ({ category, amount }))
                .sort((a, b) => b.amount - a.amount);

              // When hidden, show only a small "View section" control without extra text
              if (!showSpendingByCategory) {
                return (
                  <div className="px-4 py-2 border-b border-gray-200 bg-gray-50 flex items-center justify-end flex-shrink-0">
                    <button
                      onClick={() => setShowSpendingByCategory(true)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View section
                    </button>
                  </div>
                );
              }

              return (
                <div className="p-4 border-b border-gray-200 flex-shrink-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-gray-900">Spending by Category</p>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-600">
                        Total: ${Object.values(categorySpending).reduce((sum, amount) => sum + amount, 0).toLocaleString()}
                      </span>
                      <button
                        onClick={() => setShowSpendingByCategory(false)}
                        className="inline-flex items-center gap-1 text-[11px] text-gray-600 hover:text-indigo-600"
                      >
                        <EyeOff className="w-3 h-3" />
                        Hide section
                      </button>
                    </div>
                  </div>
                  {categoryArray.length > 0 ? (
                    <ul className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-2">
                      {categoryArray.map((c, i) => (
                        <li key={i} className="flex items-center justify-between bg-gray-50 rounded-md p-2">
                          <span className="text-sm text-gray-700">{c.category}</span>
                          <span className="text-sm font-semibold text-gray-900">${c.amount.toLocaleString()}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-gray-500">No category data available.</p>
                  )}
                </div>
              );
            })()}
            {popupDuplicates && Array.isArray(popupDuplicates.duplicates) && (
              <div className="p-4 border-b border-gray-200 flex-shrink-0">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-900">Potential Duplicates</p>
                  <span className="text-xs text-gray-600">Count: {popupDuplicates.count ?? popupDuplicates.duplicates.length}</span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <input
                    type="text"
                    value={bulkCategory}
                    onChange={(e) => setBulkCategory(e.target.value)}
                    className="border border-gray-300 rounded-md px-2 py-1 text-xs"
                    placeholder="Category"
                  />
                  <button
                    disabled={bulkLoading}
                    onClick={async () => {
                      try {
                        setBulkLoading(true);
                        const ids = popupDuplicates.duplicates.flatMap(g => [g.original?.id, ...(g.duplicates?.map(d => d.id) || [])]).filter(Boolean);
                        const res = await TransactionService.bulkCategorize(ids, bulkCategory || 'general');
                        const count = res?.data?.count ?? res?.count ?? ids.length;
                        // Refresh transactions after bulk action
                        await fetchPopupData(popupPeriod);
                        // eslint-disable-next-line no-alert
                        alert(`Categorized ${count} transactions to "${bulkCategory}"`);
                      } catch (err) {
                        // eslint-disable-next-line no-alert
                        alert(err?.response?.data?.message || 'Bulk categorize failed');
                      } finally {
                        setBulkLoading(false);
                      }
                    }}
                    className="ml-auto text-xs px-2 py-1 rounded bg-indigo-600 text-white disabled:opacity-60"
                  >
                    {bulkLoading ? 'Applying…' : 'Apply category to duplicates'}
                  </button>
                  <button
                    disabled={aiLoading}
                    onClick={async () => {
                      try {
                        setAiLoading(true);
                        const res = await TransactionService.aiCategorize({ limit: 50, forceRecategorize: false });
                        // eslint-disable-next-line no-alert
                        alert(`AI categorized: processed ${res?.data?.processed ?? 0}, successful ${res?.data?.successful ?? 0}, failed ${res?.data?.failed ?? 0}`);
                        await fetchPopupData(popupPeriod);
                      } catch (err) {
                        // eslint-disable-next-line no-alert
                        alert(err?.response?.data?.message || 'AI categorize failed');
                      } finally {
                        setAiLoading(false);
                      }
                    }}
                    className="text-xs px-2 py-1 rounded bg-slate-600 text-white disabled:opacity-60"
                  >
                    {aiLoading ? 'AI categorizing…' : 'AI Categorize'}
                  </button>
                </div>

                <ul className="mt-2 divide-y divide-gray-200 rounded-md border border-gray-200 overflow-hidden">
                  {popupDuplicates.duplicates.map((group, idx) => (
                    <li key={idx} className="p-3 bg-white">
                      <div className="text-sm text-gray-700 mb-2">
                        <span className="font-semibold">Original:</span> {group.original?.description} • ${Number(group.original?.amount || 0).toLocaleString()} • {group.original?.merchant || '—'}
                        <span className="ml-2 text-xs text-gray-500">Confidence: {group.confidence ?? 0}%</span>
                      </div>
                      {Array.isArray(group.duplicates) && group.duplicates.length > 0 ? (
                        <ul className="pl-3 list-disc text-sm text-gray-600">
                          {group.duplicates.map((d) => (
                            <li key={d.id}>
                              {d.description} • ${Number(d.amount || 0).toLocaleString()} • {d.merchant || '—'} • {d.date ? new Date(d.date).toLocaleDateString() : '—'}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-gray-500">No duplicates listed</p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div 
              className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100" 
              style={{
                scrollbarWidth: 'thin',
                scrollbarColor: '#d1d5db #f3f4f6'
              }}
            >
              {displayLoading ? (
                <div className="p-4 flex items-center gap-2 text-gray-600">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading...
                </div>
              ) : displayError ? (
                <div className="p-4 flex items-center gap-2 text-red-600">
                  <FileText className="w-4 h-4" /> {displayError}
                </div>
              ) : (() => {
                const popupFilteredTransactions = getPopupFilteredTransactions();

                if (popupFilteredTransactions.length === 0) {
                  return (
                <div className="p-4 flex items-center gap-2 text-gray-500">
                  <FileText className="w-4 h-4" /> No transactions found.
                </div>
                  );
                }

                return (
                <ul className="divide-y divide-gray-200 min-h-0 pb-2">
                  {popupFilteredTransactions.map((tx) => {
                    const isCredit = (tx.type || '').toLowerCase() === 'credit';
                    const amount = Number(tx.amount) || 0;
                    const bankName = tx.institution_name || tx.account_name || null;
                    
                    return (
                      <li key={tx.id || `${tx.date}-${tx.description}`} className="p-3 bg-white hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-b-0">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${isCredit ? 'bg-emerald-50 text-emerald-600 ring-2 ring-emerald-200' : 'bg-rose-50 text-rose-600 ring-2 ring-rose-200'}`}>
                              {isCredit ? <ArrowDownRight className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1.5">
                                <p className="text-sm font-semibold text-gray-900 truncate">{tx.description || tx.merchant || 'Transaction'}</p>
                                {(tx.source === 'receipt' || tx.isReceipt) && (
                                  <Badge variant="secondary" className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 flex-shrink-0">
                                    Receipt
                                  </Badge>
                                )}
                              </div>
                              <div className="flex items-center flex-wrap gap-2 text-xs text-gray-600 mb-2">
                                <div className="flex items-center gap-1">
                                  <Calendar className="w-3.5 h-3.5" />
                                  <span>{tx.date ? new Date(tx.date).toLocaleDateString() : '—'}</span>
                                </div>
                                {tx.category && (
                                  <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-medium">
                                    {tx.category}
                                  </span>
                                )}
                                {bankName && (
                                  <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                                    <Building2 className="w-3.5 h-3.5 flex-shrink-0" />
                                    <span className="font-medium truncate max-w-[150px]" title={`${tx.institution_name || ''}${tx.institution_name && tx.account_name ? ' • ' : ''}${tx.account_name || ''}`}>
                                      {bankName}
                                    </span>
                                  </div>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => loadTransactionDetails(tx.id)}
                                  className="text-xs px-2.5 py-1 rounded border border-gray-300 hover:bg-gray-100 transition-colors"
                                >
                                  View
                                </button>
                                <button 
                                  onClick={() => openEditFor(tx.id)}
                                  className="text-xs px-2.5 py-1 rounded border border-indigo-300 text-indigo-600 hover:bg-indigo-50 transition-colors"
                                >
                                  Edit
                                </button>
                                <button 
                                  onClick={() => handleSplitTransaction(tx)}
                                  className="text-xs px-2.5 py-1 rounded border border-blue-300 text-blue-600 hover:bg-blue-50 flex items-center gap-1 transition-colors"
                                >
                                  <Scissors className="w-3 h-3" />
                                  Split
                                </button>
                                <button
                                  onClick={async () => {
                                    if (!tx.id) return;
                                    const ok = window.confirm('Delete this transaction? This cannot be undone.');
                                    if (!ok) return;
                                    try {
                                      await TransactionService.deleteTransaction(tx.id);
                                      toast.success('Transaction deleted successfully');
                                      await fetchPopupData(popupPeriod);
                                    } catch (err) {
                                      toast.error(err?.response?.data?.message || 'Failed to delete');
                                    }
                                  }}
                                  className="text-xs px-2.5 py-1 rounded border border-red-300 text-red-600 hover:bg-red-50 transition-colors"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          </div>
                          <div className={`flex items-center gap-0.5 text-base font-bold flex-shrink-0 ${isCredit ? 'text-emerald-600' : 'text-rose-600'}`}>
                            <DollarSign className="w-4 h-4" />
                            <span>{amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                );
              })()}
            </div>
            {popupSelected && (
              <div className="p-4 border-t border-gray-200 bg-gray-50">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-semibold text-gray-900">Transaction Details</p>
                  <div className="flex items-center gap-3">
                    <button onClick={() => setShowEditModal(true)} className="text-xs text-indigo-600 hover:underline">Edit</button>
                    <button onClick={() => setPopupSelected(null)} className="text-xs text-gray-600 hover:underline">Close</button>
                  </div>
                </div>
                {popupSelectedLoading ? (
                  <div className="flex items-center gap-2 text-gray-600">
                    <Loader2 className="w-4 h-4 animate-spin" /> Loading details…
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div><span className="text-gray-500">Description:</span> <span className="font-medium text-gray-900">{popupSelected.description || '—'}</span></div>
                    <div><span className="text-gray-500">Amount:</span> <span className="font-medium text-gray-900">${Number(popupSelected.amount || 0).toLocaleString()}</span></div>
                    <div><span className="text-gray-500">Category:</span> <span className="font-medium text-gray-900">{popupSelected.category || '—'}</span></div>
                    <div><span className="text-gray-500">Type:</span> <span className="font-medium text-gray-900">{popupSelected.type || '—'}</span></div>
                    <div><span className="text-gray-500">Merchant:</span> <span className="font-medium text-gray-900">{popupSelected.merchant || '—'}</span></div>
                    <div><span className="text-gray-500">Date:</span> <span className="font-medium text-gray-900">{popupSelected.date ? new Date(popupSelected.date).toLocaleString() : '—'}</span></div>
                    {(popupSelected.institution_name || popupSelected.account_name) && (
                      <div className="col-span-2">
                        <span className="text-gray-500">Bank Account:</span>
                        <div className="flex items-center gap-2 mt-1">
                          <Building2 className="w-4 h-4 text-gray-500" />
                          <div className="flex flex-col">
                            {popupSelected.institution_name && (
                              <span className="font-medium text-gray-900">{popupSelected.institution_name}</span>
                            )}
                            {popupSelected.account_name && (
                              <span className="text-xs text-gray-500">{popupSelected.account_name}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                    <div className="col-span-2"><span className="text-gray-500">Status:</span> <span className="font-medium text-gray-900">{popupSelected.status || '—'}</span></div>
                  </div>
                )}
              </div>
            )}

            {showEditModal && (
              <div className="fixed z-50 top-24 left-1/2 -translate-x-1/2 w-[92vw] max-w-xl bg-white border border-gray-200 rounded-xl shadow-2xl">
                <div className="flex items-center justify-between p-4 border-b border-gray-200">
                  <h3 className="text-sm font-semibold text-gray-900">Edit Transaction</h3>
                  <button onClick={() => setShowEditModal(false)} className="p-1 text-gray-500 hover:text-gray-700 focus:outline-none">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {popupSelectedLoading ? (
                  <div className="p-4 flex items-center gap-2 text-gray-600">
                    <Loader2 className="w-4 h-4 animate-spin" /> Loading…
                  </div>
                ) : (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!popupSelected?.id) return;
                      try {
                        setPopupEditLoading(true);
                        const payload = {
                          amount: popupEditForm.amount,
                          description: popupEditForm.description,
                          merchant: popupEditForm.merchant,
                          category: popupEditForm.category
                        };
                        const res = await TransactionService.updateTransaction(popupSelected.id, payload);
                        const data = res?.data?.data || res?.data || res;
                        toast.success('Transaction updated');
                        setPopupSelected(data || popupSelected);
                        setShowEditModal(false);
                        await fetchPopupData(popupPeriod);
                      } catch (err) {
                        toast.error(err?.response?.data?.message || 'Failed to update');
                      } finally {
                        setPopupEditLoading(false);
                      }
                    }}
                    className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3"
                  >
                    <label className="text-sm text-gray-700">
                      Amount
                      <input type="number" step="0.01" className="mt-1 w-full border border-gray-300 rounded-md px-2 py-1"
                        value={popupEditForm.amount}
                        onChange={(e)=>setPopupEditForm({ ...popupEditForm, amount: parseFloat(e.target.value || '0') })} />
                    </label>
                    <label className="text-sm text-gray-700">
                      Category
                      <input type="text" className="mt-1 w-full border border-gray-300 rounded-md px-2 py-1"
                        value={popupEditForm.category}
                        onChange={(e)=>setPopupEditForm({ ...popupEditForm, category: e.target.value })} />
                    </label>
                    <label className="text-sm text-gray-700 md:col-span-2">
                      Description
                      <input type="text" className="mt-1 w-full border border-gray-300 rounded-md px-2 py-1"
                        value={popupEditForm.description}
                        onChange={(e)=>setPopupEditForm({ ...popupEditForm, description: e.target.value })} />
                    </label>
                    <label className="text-sm text-gray-700">
                      Merchant
                      <input type="text" className="mt-1 w-full border border-gray-300 rounded-md px-2 py-1"
                        value={popupEditForm.merchant}
                        onChange={(e)=>setPopupEditForm({ ...popupEditForm, merchant: e.target.value })} />
                    </label>
                    <div className="md:col-span-2 flex items-center justify-end gap-2">
                      <button type="button" onClick={() => setShowEditModal(false)} className="text-sm text-gray-600 hover:underline">Cancel</button>
                      <button disabled={popupEditLoading} type="submit" className="px-3 py-1.5 rounded-md bg-indigo-600 text-white text-sm disabled:opacity-60">{popupEditLoading ? 'Saving…' : 'Save changes'}</button>
                    </div>
                  </form>
                )}
              </div>
            )}
            </div>
          </div>,
        document.body
        )}

        {/* Add Transaction popup with overlay (rendered via portal like Dialog) */}
        {showCreate && typeof document !== 'undefined' && createPortal(
          <div className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60" onClick={() => setShowCreate(false)}>
            <div className="w-[92vw] max-w-xl bg-white border border-gray-200 rounded-xl shadow-2xl" onClick={(e)=>e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="text-sm font-semibold text-gray-900">Create Transaction</h3>
              <button onClick={() => setShowCreate(false)} className="p-1 text-gray-500 hover:text-gray-700 focus:outline-none">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setCreateLoading(true);
                try {
                  const payload = {
                    amount: createForm.amount,
                    description: createForm.description,
                    merchant: createForm.merchant,
                    category: createForm.category,
                    type: createForm.type,
                    date: createForm.date,
                    // optional flags the backend may expect
                    isRecurring: false,
                    taxDeductible: false,
                    tags: []
                  };
                  const res = await TransactionService.createTransaction(payload);
                  if (res?.data?.success) {
                    toast.success('Transaction created');
                  } else {
                    toast.success('Transaction created');
                  }
                  setShowCreate(false);
                  fetchTransactions();
                } catch (err) {
                  toast.error(err?.response?.data?.message || 'Failed to create transaction');
                } finally {
                  setCreateLoading(false);
                }
              }}
              className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3"
            >
              <label className="text-sm text-gray-700">
                Amount
                <input type="number" step="0.01" className="mt-1 w-full border border-gray-300 rounded-md px-2 py-1"
                  value={createForm.amount}
                  onChange={(e) => setCreateForm({ ...createForm, amount: parseFloat(e.target.value || '0') })}
                  required />
              </label>
              <label className="text-sm text-gray-700">
                Date
                <div className="mt-1">
                  <DatePicker value={createForm.date} onChange={(val)=> setCreateForm({ ...createForm, date: val })} />
                </div>
              </label>
              <label className="text-sm text-gray-700 md:col-span-2">
                Description
                <input type="text" className="mt-1 w-full border border-gray-300 rounded-md px-2 py-1"
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  required />
              </label>
              <label className="text-sm text-gray-700">
                Merchant
                <input type="text" className="mt-1 w-full border border-gray-300 rounded-md px-2 py-1"
                  value={createForm.merchant}
                  onChange={(e) => setCreateForm({ ...createForm, merchant: e.target.value })}
                />
              </label>
              <label className="text-sm text-gray-700">
                Category
                <input type="text" className="mt-1 w-full border border-gray-300 rounded-md px-2 py-1"
                  value={createForm.category}
                  onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}
                  required />
              </label>
              <label className="text-sm text-gray-700">
                Type
                <div className="mt-1">
                  <Select value={createForm.type} onValueChange={(v)=> setCreateForm({ ...createForm, type: v })}>
                    <SelectTrigger className="h-10 rounded-md border-gray-300">
                      <SelectValue placeholder="Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="credit">credit</SelectItem>
                      <SelectItem value="debit">debit</SelectItem>
                      <SelectItem value="expense">expense</SelectItem>
                      <SelectItem value="income">income</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </label>

              <div className="md:col-span-2 flex items-center justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="text-sm text-gray-600 hover:underline">Cancel</button>
                <button disabled={createLoading} type="submit" className="px-3 py-1.5 rounded-md bg-indigo-600 text-white text-sm disabled:opacity-60">
                  {createLoading ? 'Saving…' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>,
          document.body
        )}

        {/* Edit Transaction popup with overlay */}
        {showEditModal && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-start justify-center p-4" onClick={() => setShowEditModal(false)}>
            <div className="w-[92vw] max-w-xl bg-white border border-gray-200 rounded-xl shadow-2xl" onClick={(e)=>e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="text-sm font-semibold text-gray-900">Edit Transaction</h3>
              <button onClick={() => setShowEditModal(false)} className="p-1 text-gray-500 hover:text-gray-700 focus:outline-none">
                <X className="w-4 h-4" />
              </button>
            </div>
            {popupSelectedLoading ? (
              <div className="p-4 flex items-center gap-2 text-gray-600">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading…
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!popupSelected?.id) return;
                  try {
                    setPopupEditLoading(true);
                    const payload = {
                      amount: popupEditForm.amount,
                      description: popupEditForm.description,
                      merchant: popupEditForm.merchant,
                      category: popupEditForm.category
                    };
                    const res = await TransactionService.updateTransaction(popupSelected.id, payload);
                    const data = res?.data?.data || res?.data || res;
                    toast.success('Transaction updated');
                    setPopupSelected(data || popupSelected);
                    setShowEditModal(false);
                    await fetchPopupData(popupPeriod);
                  } catch (err) {
                    toast.error(err?.response?.data?.message || 'Failed to update');
                  } finally {
                    setPopupEditLoading(false);
                  }
                }}
                className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3"
              >
                <label className="text-sm text-gray-700">
                  Amount
                  <input type="number" step="0.01" className="mt-1 w-full border border-gray-300 rounded-md px-2 py-1"
                    value={popupEditForm.amount}
                    onChange={(e)=>setPopupEditForm({ ...popupEditForm, amount: parseFloat(e.target.value || '0') })} />
                </label>
                <label className="text-sm text-gray-700">
                  Category
                  <input type="text" className="mt-1 w-full border border-gray-300 rounded-md px-2 py-1"
                    value={popupEditForm.category}
                    onChange={(e)=>setPopupEditForm({ ...popupEditForm, category: e.target.value })} />
                </label>
                <label className="text-sm text-gray-700 md:col-span-2">
                  Description
                  <input type="text" className="mt-1 w-full border border-gray-300 rounded-md px-2 py-1"
                    value={popupEditForm.description}
                    onChange={(e)=>setPopupEditForm({ ...popupEditForm, description: e.target.value })} />
                </label>
                <label className="text-sm text-gray-700">
                  Merchant
                  <input type="text" className="mt-1 w-full border border-gray-300 rounded-md px-2 py-1"
                    value={popupEditForm.merchant}
                    onChange={(e)=>setPopupEditForm({ ...popupEditForm, merchant: e.target.value })} />
                </label>
                <div className="md:col-span-2 flex items-center justify-end gap-2">
                  <button type="button" onClick={() => setShowEditModal(false)} className="text-sm text-gray-600 hover:underline">Cancel</button>
                  <button disabled={popupEditLoading} type="submit" className="px-3 py-1.5 rounded-md bg-indigo-600 text-white text-sm disabled:opacity-60">{popupEditLoading ? 'Saving…' : 'Save changes'}</button>
                </div>
              </form>
            )}
          </div>
        </div>
        )}

        {/* Split Transaction Modal */}
        {showSplitModal && selectedTransactionForSplit && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl mx-4 max-h-[90vh] flex flex-col">
              <div className="p-5 border-b flex items-center justify-between flex-shrink-0">
                <div className="flex items-center gap-2">
                  <Scissors className="w-5 h-5 text-blue-600" />
                  <h3 className="font-semibold text-gray-900">Split Transaction</h3>
                  <span className="text-sm text-gray-500">
                    ${parseFloat(selectedTransactionForSplit.amount || 0).toFixed(2)}
                  </span>
                </div>
                <button 
                  onClick={handleCloseSplitModal}
                  className="p-1 text-gray-500 hover:text-gray-700 focus:outline-none"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-5">
                {/* Original Transaction Info */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold text-blue-900">{selectedTransactionForSplit.description}</h4>
                      <p className="text-sm text-blue-700">
                        {selectedTransactionForSplit.merchant && `${selectedTransactionForSplit.merchant} • `}
                        {selectedTransactionForSplit.date ? new Date(selectedTransactionForSplit.date).toLocaleDateString() : ''}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-blue-900">
                        ${parseFloat(selectedTransactionForSplit.amount || 0).toFixed(2)}
                      </p>
                      <p className="text-sm text-blue-700 capitalize">{selectedTransactionForSplit.category}</p>
                    </div>
                  </div>
                </div>

                {/* Split Configuration */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-lg font-semibold">Split Configuration</h4>
                    <button
                      onClick={() => setSplits([...splits, { amount: '', description: '', category: 'Other', notes: '' }])}
                      className="text-sm px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
                      disabled={splits.length >= 10}
                    >
                      + Add Split
                    </button>
                  </div>

                  {/* Total Amount Validation */}
                  {(() => {
                    const totalAmount = splits.reduce((sum, split) => sum + (parseFloat(split.amount) || 0), 0);
                    const originalAmount = parseFloat(selectedTransactionForSplit.amount) || 0;
                    const isAmountValid = Math.abs(totalAmount - originalAmount) <= 0.01;
                    
                    return (
                      <div className={`p-3 rounded-lg border ${
                        isAmountValid 
                          ? 'bg-green-50 border-green-200' 
                          : 'bg-red-50 border-red-200'
                      }`}>
                        <div className="flex items-center gap-2">
                          <span className={`font-medium ${
                            isAmountValid ? 'text-green-800' : 'text-red-800'
                          }`}>
                            Total Split Amount: ${totalAmount.toFixed(2)}
                          </span>
                          <span className="text-sm text-gray-600">
                            (Original: ${originalAmount.toFixed(2)})
                          </span>
                        </div>
                        {!isAmountValid && (
                          <p className="text-sm text-red-700 mt-1">
                            Amounts must match exactly
                          </p>
                        )}
                      </div>
                    );
                  })()}

                  {/* Split Forms */}
                  <div className="space-y-4">
                    {splits.map((split, index) => (
                      <div key={index} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-4">
                          <h5 className="font-medium text-gray-900">Split {index + 1}</h5>
                          {splits.length > 1 && (
                            <button
                              onClick={() => setSplits(splits.filter((_, i) => i !== index))}
                              className="text-sm px-2 py-1 text-red-600 hover:text-red-700"
                            >
                              Remove
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Amount */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Amount *</label>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={split.amount}
                              onChange={(e) => {
                                const newSplits = [...splits];
                                newSplits[index].amount = e.target.value;
                                setSplits(newSplits);
                              }}
                              placeholder="0.00"
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            {splitErrors[`${index}-amount`] && (
                              <p className="text-sm text-red-600 mt-1">{splitErrors[`${index}-amount`]}</p>
                            )}
                          </div>

                          {/* Category */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
                            <select
                              value={split.category}
                              onChange={(e) => {
                                const newSplits = [...splits];
                                newSplits[index].category = e.target.value;
                                setSplits(newSplits);
                              }}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                              <option value="Food & Dining">Food & Dining</option>
                              <option value="Transportation">Transportation</option>
                              <option value="Shopping">Shopping</option>
                              <option value="Entertainment">Entertainment</option>
                              <option value="Bills & Utilities">Bills & Utilities</option>
                              <option value="Healthcare">Healthcare</option>
                              <option value="Education">Education</option>
                              <option value="Travel">Travel</option>
                              <option value="Household">Household</option>
                              <option value="Other">Other</option>
                            </select>
                          </div>

                          {/* Description */}
                          <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
                            <input
                              type="text"
                              value={split.description}
                              onChange={(e) => {
                                const newSplits = [...splits];
                                newSplits[index].description = e.target.value;
                                setSplits(newSplits);
                              }}
                              placeholder="Enter description for this split"
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            {splitErrors[`${index}-description`] && (
                              <p className="text-sm text-red-600 mt-1">{splitErrors[`${index}-description`]}</p>
                            )}
                          </div>

                          {/* Notes */}
                          <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Notes (Optional)</label>
                            <textarea
                              value={split.notes}
                              onChange={(e) => {
                                const newSplits = [...splits];
                                newSplits[index].notes = e.target.value;
                                setSplits(newSplits);
                              }}
                              placeholder="Additional notes for this split"
                              rows={2}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* General Errors */}
                  {splitErrors.general && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-sm text-red-600">{splitErrors.general}</p>
                    </div>
                  )}

                  {splitErrors.total && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-sm text-red-600">{splitErrors.total}</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-5 border-t flex justify-end gap-2 flex-shrink-0 bg-white">
                <button 
                  onClick={handleCloseSplitModal}
                  className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
                  disabled={splitLoading}
                >
                  Cancel
                </button>
                <button 
                  onClick={handleSplitSubmit}
                  disabled={splitLoading || splits.length < 2}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                >
                  {splitLoading ? 'Splitting...' : 'Split Transaction'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bulk Updates Modal */}
        {showBulkModal && createPortal(
          <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60" onClick={() => setShowBulkModal(false)}>
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
              <div className="p-5 border-b flex items-center justify-between flex-shrink-0">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-indigo-600" />
                  <h3 className="font-semibold text-gray-900">Bulk Update Transactions</h3>
                  <span className="text-sm text-gray-500">
                    {popupTransactions.length} transaction{popupTransactions.length !== 1 ? 's' : ''}
                  </span>
                </div>
                <button 
                  onClick={() => {
                    setShowBulkModal(false);
                    setBulkResponse(null);
                    setBulkCategory('');
                    setBulkOperationData({});
                  }}
                  className="p-1 text-gray-500 hover:text-gray-700 focus:outline-none"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-5">
                {/* Operation Type Selection */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Request Type
                  </label>
                  <Select value={bulkOperationType} onValueChange={(value) => {
                    setBulkOperationType(value);
                    setBulkResponse(null);
                    setBulkOperationData({});
                  }}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select operation type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="categorize">Categorize</SelectItem>
                      <SelectItem value="tax_deductible">Tax Deductible</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Dynamic Form Fields Based on Operation Type */}
                {bulkOperationType === 'categorize' && (
                  <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Category
                    </label>
                    <input
                      type="text"
                      value={bulkCategory}
                      onChange={(e) => setBulkCategory(e.target.value)}
                      placeholder="Enter category name"
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                )}

                {bulkOperationType === 'tax_deductible' && (
                  <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Tax Deductible
                    </label>
                    <Select 
                      value={bulkOperationData.taxDeductible?.toString() || 'true'} 
                      onValueChange={(value) => setBulkOperationData({ taxDeductible: value === 'true' })}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="true">Yes</SelectItem>
                        <SelectItem value="false">No</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Response Display */}
                {bulkResponse && (
                  <div className={`mb-6 p-4 rounded-lg border-2 ${bulkResponse.success ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                    <div className="flex items-start gap-3">
                      {bulkResponse.success ? (
                        <div className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <span className="text-white text-xs">✓</span>
                        </div>
                      ) : (
                        <div className="w-5 h-5 rounded-full bg-red-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <span className="text-white text-xs">✗</span>
                        </div>
                      )}
                      <div className="flex-1">
                        <h4 className={`font-semibold mb-2 ${bulkResponse.success ? 'text-green-900' : 'text-red-900'}`}>
                          {bulkResponse.success ? 'Success' : 'Error'}
                        </h4>
                        {bulkResponse.message && (
                          <p className={`text-sm mb-2 ${bulkResponse.success ? 'text-green-800' : 'text-red-800'}`}>
                            {bulkResponse.message}
                          </p>
                        )}
                        {bulkResponse.data && (
                          <div className="space-y-1 text-xs">
                            <div className="flex items-center gap-2">
                              <span className="font-medium">Processed:</span>
                              <span className={bulkResponse.success ? 'text-green-700' : 'text-red-700'}>{bulkResponse.data.processed || 0}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">Successful:</span>
                              <span className="text-green-700">{bulkResponse.data.successful || 0}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">Failed:</span>
                              <span className="text-red-700">{bulkResponse.data.failed || 0}</span>
                            </div>
                            {bulkResponse.data.operations && Array.isArray(bulkResponse.data.operations) && (
                              <div className="mt-2 pt-2 border-t border-gray-300">
                                <p className="font-medium mb-1">Operations:</p>
                                {bulkResponse.data.operations.map((op, idx) => (
                                  <div key={idx} className="ml-2 text-xs">
                                    <span className="font-medium">{op.type}:</span>
                                    <span className={op.success ? 'text-green-700' : 'text-red-700'}>
                                      {' '}{op.success ? 'Success' : 'Failed'} ({op.updatedCount || 0} updated)
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                        {bulkResponse.error && (
                          <div className="mt-2 pt-2 border-t border-red-300">
                            <p className="text-xs text-red-700 font-mono">{JSON.stringify(bulkResponse.error, null, 2)}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Transaction Count Info */}
                <div className="mb-6 p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600">
                    This will update <span className="font-semibold text-gray-900">{popupTransactions.length}</span> transaction{popupTransactions.length !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>

              <div className="p-5 border-t flex items-center justify-end gap-3 flex-shrink-0">
                <button
                  onClick={() => {
                    setShowBulkModal(false);
                    setBulkResponse(null);
                    setBulkCategory('');
                    setBulkOperationData({});
                  }}
                  className="px-4 py-2 text-sm border border-gray-300 rounded-md hover:bg-gray-50"
                  disabled={bulkLoading}
                >
                  Cancel
                </button>
                <button
                  onClick={handleBulkUpdate}
                  disabled={bulkLoading || (bulkOperationType === 'categorize' && !bulkCategory.trim())}
                  className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {bulkLoading ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Processing...
                    </span>
                  ) : (
                    'Execute'
                  )}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
      </CardContent>
    </Card>
    </>
  );
}
