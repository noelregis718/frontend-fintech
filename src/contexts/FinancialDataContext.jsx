import React, { createContext, useContext, useMemo } from 'react';
import { useAuth } from '../services/auth/AuthContext';
import { BalanceService } from '../services/api/balanceService';
import { PlaidService } from '../services/api/plaidService';
import { TransactionService } from '../services/api/transactionService';
import { ReceiptService } from '../services/api/receiptService';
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
      tx.transaction_id ||
      tx.transactionId ||
      tx.id ||
      tx._id ||
      `${itemId || 'plaid'}-${tx.date || Date.now()}-${index}`;

    return {
      ...tx,
      id: tx.id || derivedId,
      transaction_id: tx.transaction_id || tx.transactionId || derivedId,
      amount: Number.isFinite(amount) ? amount : 0,
      item_id: tx.item_id || tx.itemId || itemId || null,
      source: tx.source || 'plaid',
      institution_name: tx.institution_name || institutionName,
      account_id: tx.account_id || tx.accountId || tx.account?.account_id || null,
      account_name: tx.account_name || tx.account?.name || null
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
    if (response?.success && response.data) {
      const payload = response.data.data || response.data || [];
      return Array.isArray(payload) ? payload : payload.items || [];
    }
    return [];
  } catch (error) {
    throw normalizeError(error, 'Failed to fetch Plaid items');
  }
};

const fetchPlaidTransactions = async () => {
  try {
    console.log('🔄 FinancialDataContext: Fetching transactions from /api/transactions');
    
    // Fetch transactions from the unified /api/transactions endpoint
    // This endpoint returns all transactions (Plaid-synced + manual + receipts) from the database
    const response = await TransactionService.getTransactions({ limit: 500 });
    
    if (!response || !response.data) {
      console.warn('⚠️ FinancialDataContext: No transaction data received');
      return [];
    }

    // Extract transactions from response
    let transactions = [];
    if (Array.isArray(response.data)) {
      transactions = response.data;
    } else if (response.data.data && Array.isArray(response.data.data)) {
      transactions = response.data.data;
    } else if (response.data.transactions && Array.isArray(response.data.transactions)) {
      transactions = response.data.transactions;
    }

    console.log('✅ FinancialDataContext: Fetched transactions:', transactions.length);

    // Sort by date (newest first)
    const allTransactions = transactions.sort((a, b) => {
      const dateA = new Date(a.date || a.createdAt || a.transaction_date || 0);
      const dateB = new Date(b.date || b.createdAt || b.transaction_date || 0);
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
    if (response?.success && response.data) {
      return response.data.liabilities || response.data || [];
    }
    return [];
  } catch (error) {
    throw normalizeError(error, 'Failed to fetch liabilities data');
  }
};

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

  const recurringQuery = useQuery({
    queryKey: ['financial', 'recurring'],
    queryFn: fetchRecurringTransactions,
    enabled: queriesEnabled,
    staleTime: 5 * 60 * 1000,
    cacheTime: 10 * 60 * 1000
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
    
    const unique = combined
      .filter((tx, index, self) => index === self.findIndex(t => t.id === tx.id))
      .sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));
    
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

    liabilities: liabilitiesQuery.data || [],
    liabilitiesLoading: liabilitiesQuery.isFetching,
    liabilitiesError: liabilitiesQuery.error?.message || null,
    refetchLiabilities: () => invalidate(['financial', 'liabilities']),

    recurringTransactions: recurringQuery.data || [],
    recurringLoading: recurringQuery.isFetching,
    recurringError: recurringQuery.error?.message || null,
    refetchRecurring: () => invalidate(['financial', 'recurring']),

    refetchAll: async () => {
      // Invalidate all financial queries and refetch balances
      await queryClient.invalidateQueries({ queryKey: ['financial'] });
      await plaidBalanceQuery.refetch();
    },

    isLoading: [
      plaidBalanceQuery.isFetching,
      plaidTransactionsQuery.isFetching,
      receiptsQuery.isFetching,
      plaidItemsQuery.isFetching
    ].some(Boolean),
    hasError: Boolean(
      plaidBalanceQuery.error ||
      plaidTransactionsQuery.error ||
      receiptsQuery.error ||
      plaidItemsQuery.error
    )
  };

  return (
    <FinancialDataContext.Provider value={value}>
      {children}
    </FinancialDataContext.Provider>
  );
};
