import React, { createContext, useContext, useMemo } from 'react';
import { useAuth } from '../services/auth/AuthContext';
import { BalanceService } from '../services/api/balanceService';
import { PlaidService } from '../services/api/plaidService';
import { TransactionService } from '../services/api/transactionService';
import { ReceiptService } from '../services/api/receiptService';
import { CashFlowService } from '../services/api/cashFlowService';
import { AnalyticsService } from '../services/api/analyticsService';
import { toLocalYMD } from '../utils/dateParams';
import { useQuery, useQueryClient } from '@tanstack/react-query';

const TRANSACTION_KEY_CANDIDATES = ['transaction_id', 'transactionId', 'amount', 'merchant', 'name', 'date', 'account_id', 'accountId'];

const collectArrays = (value, depth = 0, visited = new Set()) => {
  if (value == null || depth > 4) return [];

  if (Array.isArray(value)) {
    return [value];
  }

  if (typeof value !== 'object') {
    return [];
  }

  if (visited.has(value)) {
    return [];
  }
  visited.add(value);

  const arrays = [];
  for (const key of Object.keys(value)) {
    arrays.push(...collectArrays(value[key], depth + 1, visited));
  }

  return arrays;
};

const extractTransactionsFromPayload = (payload) => {
  if (!payload) return [];

  const candidateArrays = collectArrays(payload);

  for (const array of candidateArrays) {
    if (!Array.isArray(array) || array.length === 0) continue;
    const hasTransactionShape = array.some(item => {
      if (item == null || typeof item !== 'object') return false;
      return TRANSACTION_KEY_CANDIDATES.some(key => key in item);
    });
    if (hasTransactionShape) {
      return array;
    }
  }

  return [];
};

const annotateTransactions = (transactions = [], itemId = null, item = null) => {
  const institutionName = item?.institution_name || item?.name || null;

  return transactions.map((tx, index) => {
    const amount = typeof tx.amount === 'string' ? Number(tx.amount) : Number(tx.amount ?? 0);
    const derivedId =
      tx.transactionId ||
      tx.id ||
      tx._id ||
      `${itemId || 'plaid'}-${tx.date || Date.now()}-${index}`;

    return {
      ...tx,
      id: tx.id || derivedId,
      transactionId: tx.transactionId || derivedId,
      amount: Number.isFinite(amount) ? amount : 0,
      item_id: tx.item_id || tx.itemId || itemId || null,
      source: tx.source || 'plaid',
      institution_name: tx.institution_name || tx.institutionName || institutionName,
      institutionName: tx.institutionName || tx.institution_name || institutionName,
      account_id: tx.account_id || tx.accountId || tx.account?.account_id || null,
      account_name: tx.account_name || tx.account?.name || null,
      // Explicitly preserve merchantLogoUrl from Plaid response
      merchantLogoUrl: tx.merchantLogoUrl || null,
      merchant: tx.merchant || null
    };
  });
};

const normalizeError = (error, fallbackMessage) => {
  if (!error) return new Error(fallbackMessage);
  if (error instanceof Error) return error;
  if (typeof error === 'string') return new Error(error);
  if (typeof error.message === 'string') return new Error(error.message);
  return new Error(fallbackMessage);
};

const fetchPlaidBalance = async () => {
  try {
    const response = await BalanceService.getBalanceSummary();
    const summary = response?.data;

    if (summary && Array.isArray(summary.accounts)) {
      return {
        accounts: summary.accounts,
        totalBalance: summary.totalBalance || 0,
        derivedData: summary.derivedData || {}
      };
    }

    throw new Error('No balance data available');
  } catch (error) {
    throw normalizeError(error, 'Failed to fetch balance data');
  }
};

const fetchPlaidItems = async () => {
  try {
    const response = await PlaidService.getItems();
    console.log('🔍 fetchPlaidItems: Raw response:', response);
    if (response?.success && response.data) {
      // PlaidService wraps response: { success, data: backendResponse }
      // Backend returns: { success, data: plaidItems, total }
      // So items are at: response.data.data (the backend's data property)
      const payload = response.data.data || response.data.items || response.data || [];
      console.log('🔍 fetchPlaidItems: Extracted payload:', payload, 'Is array:', Array.isArray(payload));
      return Array.isArray(payload) ? payload : (payload.items || []);
    }
    return [];
  } catch (error) {
    throw normalizeError(error, 'Failed to fetch Plaid items');
  }
};

const fetchPlaidTransactions = async () => {
  try {
    console.log('🔄 FinancialDataContext: Fetching transactions from /api/transactions');

    // Pull 12 months to support Dashboard time-period toggles.
    const now = new Date();
    const start = new Date(now);
    start.setMonth(start.getMonth() - 12);

    const startDate = toLocalYMD(start);
    const endDate = toLocalYMD(now);

    const limit = 500;
    let offset = 0;
    let all = [];

    // Page through results in case the user has >limit transactions.
    // Backend returns: { success, data: { transactions, pagination } }
    while (true) {
      const response = await TransactionService.getTransactions({
        startDate,
        endDate,
        limit,
        offset
      });

      if (!response || !response.data) {
        console.warn('⚠️ FinancialDataContext: No transaction data received');
        break;
      }

      const payload = response?.data?.data ?? response?.data ?? response;
      const batch = Array.isArray(payload?.transactions) ? payload.transactions : extractTransactionsFromPayload(payload);

      // Debug: Log first transaction to verify merchantLogoUrl is present from API
      if (batch && batch.length > 0 && offset === 0) {
        console.log('🔍 FinancialDataContext - First transaction from API:', {
          id: batch[0]?.id,
          description: batch[0]?.description,
          merchant: batch[0]?.merchant,
          merchantLogoUrl: batch[0]?.merchantLogoUrl,
          hasLogo: !!batch[0]?.merchantLogoUrl,
          allKeys: Object.keys(batch[0] || {})
        });
      }

      all = all.concat(annotateTransactions(batch));

      const pagination = payload?.pagination;
      if (pagination && typeof pagination.hasMore === 'boolean') {
        if (!pagination.hasMore) break;
        offset = pagination.nextOffset ?? offset + limit;
        continue;
      }

      if (!Array.isArray(batch) || batch.length < limit) break;
      offset += limit;
    }

    console.log('✅ FinancialDataContext: Fetched transactions:', all.length);

    // Sort by date (newest first)
    const allTransactions = all.sort((a, b) => {
      const dateA = new Date(a.date || a.createdAt || 0);
      const dateB = new Date(b.date || b.createdAt || 0);
      return dateB - dateA;
    });

    return allTransactions;
  } catch (error) {
    throw normalizeError(error, 'Failed to sync and fetch transactions');
  }
};

const fetchReceipts = async () => {
  try {
    const response = await ReceiptService.getReceipts({ limit: 1000 });
    if (!response) return [];

    if (Array.isArray(response.data)) {
      return response.data;
    }

    if (Array.isArray(response?.data?.data?.receipts)) {
      return response.data.data.receipts;
    }

    if (Array.isArray(response?.data?.receipts)) {
      return response.data.receipts;
    }

    return [];
  } catch (error) {
    throw normalizeError(error, 'Failed to fetch receipts data');
  }
};

const fetchLiabilities = async () => {
  try {
    const response = await PlaidService.getLiabilities();
    console.log('🔍 fetchLiabilities: Raw response:', response);

    if (response?.success && response.data) {
      // The backend often wraps the actual data in another .data property
      // Or it might return it directly. We'll check both.
      const rawData = response.data;
      let payload = rawData.data || rawData;

      // Ensure we have an object to work with
      if (!payload || typeof payload !== 'object') {
        console.warn('⚠️ fetchLiabilities: Payload is not an object:', payload);
        return { credit: [], mortgage: [], student: [] };
      }

      console.log('🔍 fetchLiabilities: Extracted payload:', payload);

      // Handle the case where liabilities might be nested under a 'liabilities' key
      if (payload.liabilities && typeof payload.liabilities === 'object') {
        payload = payload.liabilities;
      }

      // Check if we have the expected structure
      if (payload.credit || payload.mortgage || payload.student) {
        return {
          credit: Array.isArray(payload.credit) ? payload.credit : [],
          mortgage: Array.isArray(payload.mortgage) ? payload.mortgage : [],
          student: Array.isArray(payload.student) ? payload.student : []
        };
      }

      console.warn('⚠️ fetchLiabilities: Payload missing expected keys, returning as-is if it looks like a list');
      return payload;
    }
    return { credit: [], mortgage: [], student: [] };
  } catch (error) {
    console.error('❌ fetchLiabilities: Error fetching liabilities:', error);
    throw normalizeError(error, 'Failed to fetch liabilities data');
  }
};

// Recurring transactions endpoint is currently not supported by backend
/*
const fetchRecurringTransactions = async () => {
  try {
    const response = await PlaidService.getRecurringTransactions();
    if (response?.success && response.data) {
      return response.data.recurring || response.data || [];
    }
    return [];
  } catch (error) {
    throw normalizeError(error, 'Failed to fetch recurring transactions');
  }
};
*/

const fetchForecast = async () => {
  try {
    // Fetch all supported resolutions to ensure each view has its optimal dataset
    // Backend accepts: daily, weekly, monthly, quarterly, half-yearly, yearly
    const resolutions = ['daily', 'weekly', 'monthly', 'quarterly', 'half-yearly', 'yearly'];
    const results = await Promise.all(
      resolutions.map(period => CashFlowService.getForecast({ period }))
    );

    const dailyRes = results[0]?.success ? results[0].data : null;
    const weeklyRes = results[1]?.success ? results[1].data : null;
    const monthlyRes = results[2]?.success ? results[2].data : null;
    const quarterlyRes = results[3]?.success ? results[3].data : null;
    const halfYearlyRes = results[4]?.success ? results[4].data : null;
    const yearlyRes = results[5]?.success ? results[5].data : null;

    if (dailyRes || weeklyRes || monthlyRes || quarterlyRes || halfYearlyRes || yearlyRes) {
      // Use monthly or whatever is available as the base summary
      const baseData = monthlyRes || dailyRes || halfYearlyRes || quarterlyRes || yearlyRes || weeklyRes;

      return {
        ...baseData,
        periods: {
          daily: dailyRes || weeklyRes,
          weekly: weeklyRes || monthlyRes,
          monthly: monthlyRes || quarterlyRes || weeklyRes,
          "half-yearly": halfYearlyRes || yearlyRes || monthlyRes || quarterlyRes,
          quarterly: quarterlyRes || yearlyRes || monthlyRes,
          yearly: yearlyRes || halfYearlyRes || monthlyRes
        }
      };
    }
    return null;
  } catch (error) {
    throw normalizeError(error, 'Failed to fetch cash flow forecast');
  }
};

const fetchSpendingAnalytics = async () => {
  try {
    const response = await AnalyticsService.getSpendingAnalytics({ period: 'monthly' });
    if (response?.data?.success || response?.success) {
      return response.data?.data || response.data || null;
    }
    return null;
  } catch (error) {
    throw normalizeError(error, 'Failed to fetch spending analytics');
  }
};

const FinancialDataContext = createContext();

export function useFinancialDataContext() {
  const context = useContext(FinancialDataContext);
  if (!context) {
    throw new Error('useFinancialDataContext must be used within a FinancialDataProvider');
  }
  return context;
}

export const FinancialDataProvider = ({ children }) => {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const queryClient = useQueryClient();

  const isBrowser = typeof window !== 'undefined';
  const isOnboardingPage = isBrowser && window.location.pathname.startsWith('/onboarding/');
  const queriesEnabled = isAuthenticated && !authLoading && !isOnboardingPage;

  const plaidBalanceQuery = useQuery({
    queryKey: ['financial', 'plaid-balance'],
    queryFn: fetchPlaidBalance,
    enabled: queriesEnabled,
    staleTime: 60 * 1000,
    cacheTime: 5 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000, // Auto-refresh every 5 minutes
    refetchIntervalInBackground: true // Continue refreshing even when tab is in background
  });

  const plaidItemsQuery = useQuery({
    queryKey: ['financial', 'plaid-items'],
    queryFn: fetchPlaidItems,
    enabled: queriesEnabled,
    staleTime: 5 * 60 * 1000,
    cacheTime: 10 * 60 * 1000
  });

  const plaidTransactionsQuery = useQuery({
    queryKey: ['financial', 'transactions'],
    queryFn: fetchPlaidTransactions,
    enabled: queriesEnabled,
    staleTime: 30 * 1000,
    cacheTime: 5 * 60 * 1000
  });

  const receiptsQuery = useQuery({
    queryKey: ['financial', 'receipts'],
    queryFn: fetchReceipts,
    enabled: queriesEnabled,
    staleTime: 60 * 1000,
    cacheTime: 10 * 60 * 1000
  });

  const liabilitiesQuery = useQuery({
    queryKey: ['financial', 'liabilities'],
    queryFn: fetchLiabilities,
    enabled: queriesEnabled,
    staleTime: 5 * 60 * 1000,
    cacheTime: 10 * 60 * 1000
  });

  // Recurring transactions are currently not supported by backend
  /*
  const recurringQuery = useQuery({
    queryKey: ['financial', 'recurring'],
    queryFn: fetchRecurringTransactions,
    enabled: queriesEnabled,
    staleTime: 5 * 60 * 1000,
    cacheTime: 10 * 60 * 1000
  });
  */

  const forecastQuery = useQuery({
    queryKey: ['financial', 'forecast'],
    queryFn: fetchForecast,
    enabled: queriesEnabled,
    staleTime: 2 * 60 * 1000, // 2 minutes
    cacheTime: 10 * 60 * 1000
  });

  const spendingAnalyticsQuery = useQuery({
    queryKey: ['financial', 'spending-analytics'],
    queryFn: fetchSpendingAnalytics,
    enabled: queriesEnabled,
    staleTime: 5 * 60 * 1000,
    cacheTime: 15 * 60 * 1000
  });

  const allTransactions = useMemo(() => {
    const plaidTransactions = plaidTransactionsQuery.data || [];
    const receipts = receiptsQuery.data || [];

    const receiptTransactions = receipts.map((receipt, index) => ({
      id: `receipt_${receipt.id || receipt._id || index}`,
      amount: -(Math.abs(typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0))),
      date: receipt.date || receipt.uploadDate || receipt.createdAt || new Date().toISOString(),
      description: receipt.vendorName || receipt.merchant || receipt.description || 'Receipt',
      merchant: receipt.vendorName || receipt.merchant || 'Receipt',
      category: receipt.category || 'Other',
      type: 'expense',
      transaction_type: 'debit',
      source: 'receipt',
      receipt_id: receipt.id || receipt._id,
      account_name: 'Receipt',
      isReceipt: true
    }));

    const combined = [...plaidTransactions, ...receiptTransactions];

    // Deduplication based on UNIQUE fields from backend schema:
    // 1. plaidTransactionId - unique for Plaid transactions (@@unique constraint in Prisma)
    // 2. id - unique UUID for every transaction
    // Do NOT use composite key (amount+date+description) as it incorrectly removes 
    // legitimate duplicate transactions (e.g., two ATM withdrawals of same amount on same day)
    const seen = new Set();
    const unique = combined.filter((tx) => {
      // For Plaid transactions: use plaidTransactionId as primary key
      // Backend ensures each plaidTransactionId is unique via upsert
      if (tx.plaidTransactionId) {
        if (seen.has(`plaid:${tx.plaidTransactionId}`)) {
          console.log('🔄 Duplicate found by plaidTransactionId:', tx.description || tx.name, 'id:', tx.plaidTransactionId);
          return false;
        }
        seen.add(`plaid:${tx.plaidTransactionId}`);
        return true;
      }

      // For receipts/manual transactions: use id as primary key
      if (tx.id) {
        if (seen.has(`id:${tx.id}`)) {
          console.log('🔄 Duplicate found by id:', tx.description || tx.name, 'id:', tx.id);
          return false;
        }
        seen.add(`id:${tx.id}`);
        return true;
      }

      // Fallback: if no unique ID exists, include the transaction
      return true;
    }).sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));

    console.log('🔍 Transaction deduplication:', {
      total: combined.length,
      unique: unique.length,
      duplicatesRemoved: combined.length - unique.length,
      // Log first 5 transactions to see their unique IDs
      sampleTransactions: unique.slice(0, 5).map(tx => ({
        id: tx.id,
        plaidTransactionId: tx.plaidTransactionId,
        plaidItemId: tx.plaidItemId,
        description: tx.description || tx.name,
        amount: tx.amount,
        date: tx.date
      }))
    });

    return unique;
  }, [plaidTransactionsQuery.data, receiptsQuery.data]);

  const invalidate = (key) => queryClient.invalidateQueries({ queryKey: key });

  const value = {
    plaidAccounts: plaidBalanceQuery.data?.accounts || [],
    plaidTotalBalance: plaidBalanceQuery.data?.totalBalance || 0,
    plaidDerivedData: plaidBalanceQuery.data?.derivedData || {},
    plaidLoading: plaidBalanceQuery.isFetching,
    plaidError: plaidBalanceQuery.error?.message || null,
    refetchPlaid: async () => {
      // Invalidate and refetch balances
      await queryClient.invalidateQueries({ queryKey: ['financial', 'plaid-balance'] });
      await plaidBalanceQuery.refetch();
    },

    transactions: allTransactions,
    transactionsLoading: plaidTransactionsQuery.isFetching || receiptsQuery.isFetching,
    transactionsError: plaidTransactionsQuery.error?.message || receiptsQuery.error?.message || null,
    refetchTransactions: async () => {
      // Invalidate transactions and receipts, and also refresh balances
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['financial', 'transactions'] }),
        queryClient.invalidateQueries({ queryKey: ['financial', 'receipts'] }),
        queryClient.invalidateQueries({ queryKey: ['financial', 'plaid-balance'] })
      ]);
      // Refetch balances after transaction sync
      await plaidBalanceQuery.refetch();
    },

    plaidItems: plaidItemsQuery.data || [],
    plaidItemsLoading: plaidItemsQuery.isFetching,
    plaidItemsError: plaidItemsQuery.error?.message || null,
    refetchPlaidItems: () => invalidate(['financial', 'plaid-items']),

    receipts: receiptsQuery.data || [],
    receiptsLoading: receiptsQuery.isFetching,
    receiptsError: receiptsQuery.error?.message || null,
    refetchReceipts: () => invalidate(['financial', 'receipts']),

    liabilities: liabilitiesQuery.data || { credit: [], mortgage: [], student: [] },
    liabilitiesLoading: liabilitiesQuery.isFetching,
    liabilitiesError: liabilitiesQuery.error?.message || null,
    refetchLiabilities: () => invalidate(['financial', 'liabilities']),

    recurringTransactions: [], // recurringQuery.data || [],
    recurringLoading: false, // recurringQuery.isFetching,
    recurringError: null, // recurringQuery.error?.message || null,
    refetchRecurring: () => { }, // invalidate(['financial', 'recurring']),

    forecastData: forecastQuery.data || null,
    forecastLoading: forecastQuery.isFetching,
    forecastError: forecastQuery.error?.message || null,
    refetchForecast: async () => {
      await queryClient.invalidateQueries({ queryKey: ['financial', 'forecast'] });
      await forecastQuery.refetch();
    },

    spendingData: spendingAnalyticsQuery.data || null,
    spendingLoading: spendingAnalyticsQuery.isFetching,
    spendingError: spendingAnalyticsQuery.error?.message || null,
    refetchSpending: async () => {
      await queryClient.invalidateQueries({ queryKey: ['financial', 'spending-analytics'] });
      await spendingAnalyticsQuery.refetch();
    },

    refetchAll: async () => {
      // Invalidate all financial queries and refetch balances
      await queryClient.invalidateQueries({ queryKey: ['financial'] });
      await plaidBalanceQuery.refetch();
    },

    isLoading: [
      plaidBalanceQuery.isFetching,
      plaidTransactionsQuery.isFetching,
      receiptsQuery.isFetching,
      plaidItemsQuery.isFetching,
      forecastQuery.isFetching,
      spendingAnalyticsQuery.isFetching
    ].some(Boolean),
    hasError: Boolean(
      plaidBalanceQuery.error ||
      plaidTransactionsQuery.error ||
      receiptsQuery.error ||
      plaidItemsQuery.error ||
      forecastQuery.error ||
      spendingAnalyticsQuery.error
    ),
    errorMessage: plaidTransactionsQuery.error?.message ||
      spendingAnalyticsQuery.error?.message ||
      forecastQuery.error?.message ||
      plaidBalanceQuery.error?.message || null
  };

  return (
    <FinancialDataContext.Provider value={value}>
      {children}
    </FinancialDataContext.Provider>
  );
};
