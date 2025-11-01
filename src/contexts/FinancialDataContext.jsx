import React, { createContext, useContext, useCallback, useEffect, useState } from 'react';
import { useAuth } from '../services/auth/AuthContext';
import { BalanceService } from '../services/api/balanceService';
import { TransactionService } from '../services/api/transactionService';
import { PlaidService } from '../services/api/plaidService';
import { ReceiptService } from '../services/api/receiptService';

const FinancialDataContext = createContext();

export const useFinancialDataContext = () => {
  const context = useContext(FinancialDataContext);
  if (!context) {
    throw new Error('useFinancialDataContext must be used within a FinancialDataProvider');
  }
  return context;
};

export const FinancialDataProvider = ({ children }) => {
  const { isAuthenticated, loading: authLoading } = useAuth();
  
  // State for all financial data
  const [plaidData, setPlaidData] = useState({
    accounts: [],
    totalBalance: 0,
    derivedData: {},
    loading: false,
    error: null
  });
  
  const [transactionsData, setTransactionsData] = useState({
    transactions: [],
    loading: false,
    error: null
  });
  
  const [plaidItemsData, setPlaidItemsData] = useState({
    items: [],
    balances: [],
    loading: false,
    error: null
  });
  
  const [receiptsData, setReceiptsData] = useState({
    receipts: [],
    loading: false,
    error: null
  });

  // New state for liabilities and recurring transactions
  const [liabilitiesData, setLiabilitiesData] = useState({
    liabilities: [],
    loading: false,
    error: null
  });

  const [recurringTransactionsData, setRecurringTransactionsData] = useState({
    recurring: [],
    loading: false,
    error: null
  });

  // Module-level guards to prevent duplicate initial fetches in React 18 StrictMode
  // (These survive re-mounts during development.)
  // eslint-disable-next-line no-unused-vars
  const globalRef = (FinancialDataProvider.__initFlags = FinancialDataProvider.__initFlags || {
    initialized: false,
    fetched: {
      plaid: false,
      plaidItems: false,
      transactions: false,
      receipts: false,
      liabilities: false,
      recurring: false
    }
  });
  
  // Track if data is already being fetched to prevent multiple calls
  const [isFetchingPlaid, setIsFetchingPlaid] = useState(false);
  const [isFetchingTransactions, setIsFetchingTransactions] = useState(false);
  const [isFetchingPlaidItems, setIsFetchingPlaidItems] = useState(false);
  const [isFetchingReceipts, setIsFetchingReceipts] = useState(false);
  const [isFetchingLiabilities, setIsFetchingLiabilities] = useState(false);
  const [isFetchingRecurring, setIsFetchingRecurring] = useState(false);

  // Fetch Plaid balance data
  const fetchPlaidData = useCallback(async () => {
    if (!isAuthenticated || isFetchingPlaid) return;
    
    setIsFetchingPlaid(true);
    setPlaidData(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const response = await BalanceService.getBalanceSummary();
      const summary = response.data;
      
      console.log('✅ FinancialDataContext: fetchPlaidData response:', { response, summary });
      
      if (summary && summary.accounts) {
        console.log('✅ FinancialDataContext: Setting plaidData with totalBalance:', summary.totalBalance);
        setPlaidData({
          accounts: summary.accounts,
          totalBalance: summary.totalBalance,
          derivedData: summary.derivedData,
          loading: false,
          error: null
        });
      } else {
        console.warn('⚠️ FinancialDataContext: No accounts data available');
        setPlaidData({
          accounts: [],
          totalBalance: 0,
          derivedData: {},
          loading: false,
          error: 'No balance data available'
        });
      }
    } catch (error) {
      console.error('❌ FinancialDataContext: fetchPlaidData error:', error);
      setPlaidData(prev => ({
        ...prev,
        loading: false,
        error: error.message || 'Failed to fetch balance data'
      }));
    } finally {
      setIsFetchingPlaid(false);
    }
  }, [isAuthenticated, isFetchingPlaid]);

  // Sync and fetch Plaid transactions data using sync endpoint
  const fetchPlaidTransactionsData = useCallback(async () => {
    if (!isAuthenticated || isFetchingTransactions) return;
    
    setIsFetchingTransactions(true);
    setTransactionsData(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      console.log('🔄 FinancialDataContext: Syncing and fetching Plaid transactions...');
      
      // First, get Plaid items to get the item IDs (same logic as balance display)
      const itemsResponse = await PlaidService.getItems();
      
      if (!itemsResponse.success || !itemsResponse.data) {
        console.warn('⚠️ FinancialDataContext: No Plaid items found, using empty transactions');
        setTransactionsData({
          transactions: [],
          loading: false,
          error: null
        });
        return;
      }

      const items = itemsResponse.data.items || itemsResponse.data.data || itemsResponse.data || [];
      console.log('✅ FinancialDataContext: Found Plaid items:', items.length);

      // Filter out items with invalid IDs
      const validItems = items.filter(item => {
        const itemId = item.item_id || item.id;
        return itemId && itemId !== 'undefined' && itemId !== 'null' && String(itemId).trim() !== '';
      });

      if (validItems.length === 0) {
        console.warn('⚠️ FinancialDataContext: No valid Plaid items found to sync');
        return;
      }

      console.log(`✅ FinancialDataContext: Found ${validItems.length} valid items out of ${items.length} total items`);

      // Sync transactions for each Plaid item using the sync endpoint
      const today = new Date();
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(today.getDate() - 30);

      const startDate = thirtyDaysAgo.toISOString().split('T')[0]; // Format: YYYY-MM-DD
      const endDate = today.toISOString().split('T')[0]; // Format: YYYY-MM-DD
      const count = 500; // As per the API documentation example

      console.log('🔄 FinancialDataContext: Syncing transactions for date range:', startDate, 'to', endDate);

      // Sync transactions for each valid item
      const syncPromises = validItems.map(item => {
        const itemId = item.item_id || item.id;
        
        console.log('🔄 FinancialDataContext: Syncing transactions for item:', itemId);
        return PlaidService.syncItemTransactions(itemId, { 
          startDate, 
          endDate, 
          count 
        });
      });

      const syncResults = await Promise.allSettled(syncPromises);
      
      // Log sync results
      syncResults.forEach((result, index) => {
        const item = validItems[index];
        const itemId = item?.item_id || item?.id;
        
        if (result.status === 'fulfilled' && result.value.success) {
          console.log(`✅ FinancialDataContext: Sync successful for item ${itemId}`);
        } else {
          const error = result.status === 'rejected' 
            ? result.reason?.message || result.reason 
            : result.value?.error || 'Unknown error';
          console.warn(`⚠️ FinancialDataContext: Sync failed for item ${itemId}:`, error);
        }
      });

      // After syncing, fetch the updated transactions from accounts
      const accountsResponse = await PlaidService.getAllTransactions({ 
        limit: 100,
        offset: 0 
      });
      
      if (!accountsResponse.success || !accountsResponse.data) {
        console.warn('⚠️ FinancialDataContext: No Plaid accounts found after sync');
        setTransactionsData({
          transactions: [],
          loading: false,
          error: null
        });
        return;
      }

      // Since Plaid transaction endpoints are not available yet, 
      // we'll just set empty transactions for now
      console.log('ℹ️ FinancialDataContext: Plaid transaction endpoints not available yet, using empty transactions');

      console.log('✅ FinancialDataContext: Plaid accounts response after sync:', accountsResponse.data);

      // Extract transactions from accounts data
      let allPlaidTransactions = [];
      const accountsData = accountsResponse.data.data || accountsResponse.data || [];
      
      if (Array.isArray(accountsData)) {
        // Process each account to extract transactions
        accountsData.forEach(account => {
          if (account.transactions && Array.isArray(account.transactions) && account.transactions.length > 0) {
            const processedTransactions = account.transactions.map(tx => ({
              ...tx,
              item_id: account.item_id || account.id,
              account_id: tx.account_id || tx.accountId || account.account_id,
              source: 'plaid',
              institution_name: account.institution_name || account.institution?.name || account.name
            }));
            allPlaidTransactions = [...allPlaidTransactions, ...processedTransactions];
          }
        });
      }

      // Sort by date (newest first)
      allPlaidTransactions.sort((a, b) => {
        const dateA = new Date(a.date || a.createdAt || a.transaction_date);
        const dateB = new Date(b.date || b.createdAt || b.transaction_date);
        return dateB - dateA;
      });

      console.log('✅ FinancialDataContext: Total Plaid transactions after sync:', allPlaidTransactions.length);
      
      setTransactionsData({
        transactions: allPlaidTransactions,
        loading: false,
        error: null
      });
      
    } catch (error) {
      console.error('❌ FinancialDataContext: Error syncing and fetching Plaid transactions:', error);
      setTransactionsData(prev => ({
        ...prev,
        loading: false,
        error: error.message || 'Failed to sync and fetch Plaid transactions data'
      }));
    } finally {
      setIsFetchingTransactions(false);
    }
  }, [isAuthenticated, isFetchingTransactions]);

  // Fetch transactions data (fallback to regular transactions if Plaid fails)
  const fetchTransactionsData = useCallback(async () => {
    if (!isAuthenticated || isFetchingTransactions) return;
    
    setIsFetchingTransactions(true);
    setTransactionsData(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      // Try Plaid transactions first
      await fetchPlaidTransactionsData();
    } catch (error) {
      // Fallback to regular transactions
    try {
      const response = await TransactionService.getTransactions({ limit: 100 });
      
      let transactions = [];
      if (response && response.data) {
        if (Array.isArray(response.data)) {
          transactions = response.data;
        } else if (response.data.transactions && Array.isArray(response.data.transactions)) {
          transactions = response.data.transactions;
        } else if (response.data.data && Array.isArray(response.data.data)) {
          transactions = response.data.data;
        }
      }
      
      setTransactionsData({
        transactions,
        loading: false,
        error: null
      });
      } catch (fallbackError) {
      setTransactionsData(prev => ({
        ...prev,
        loading: false,
          error: fallbackError.message || 'Failed to fetch transactions data'
      }));
      }
    } finally {
      setIsFetchingTransactions(false);
    }
  }, [isAuthenticated, isFetchingTransactions, fetchPlaidTransactionsData]);

  // Fetch receipts data and convert to transaction format
  const fetchReceiptsData = useCallback(async () => {
    if (!isAuthenticated || isFetchingReceipts) return;
    
    setIsFetchingReceipts(true);
    setReceiptsData(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const response = await ReceiptService.getReceipts({ limit: 1000 });
      
      let receipts = [];
      if (response && response.data) {
        if (Array.isArray(response.data)) {
          receipts = response.data;
        } else if (response.data.data && response.data.data.receipts && Array.isArray(response.data.data.receipts)) {
          receipts = response.data.data.receipts;
        } else if (response.data.receipts && Array.isArray(response.data.receipts)) {
          receipts = response.data.receipts;
        }
      }
      
      setReceiptsData({
        receipts,
        loading: false,
        error: null
      });
    } catch (error) {
      setReceiptsData(prev => ({
        ...prev,
        loading: false,
        error: error.message || 'Failed to fetch receipts data'
      }));
    } finally {
      setIsFetchingReceipts(false);
    }
  }, [isAuthenticated, isFetchingReceipts]);

  // Fetch liabilities data
  const fetchLiabilitiesData = useCallback(async () => {
    if (!isAuthenticated || isFetchingLiabilities) return;
    
    setIsFetchingLiabilities(true);
    setLiabilitiesData(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const response = await PlaidService.getLiabilities();
      
      if (response.success && response.data) {
        setLiabilitiesData({
          liabilities: response.data.liabilities || response.data || [],
          loading: false,
          error: null
        });
      } else {
        setLiabilitiesData({
          liabilities: [],
          loading: false,
          error: response.error || 'No liabilities data available'
        });
      }
    } catch (error) {
      setLiabilitiesData(prev => ({
        ...prev,
        loading: false,
        error: error.message || 'Failed to fetch liabilities data'
      }));
    } finally {
      setIsFetchingLiabilities(false);
    }
  }, [isAuthenticated, isFetchingLiabilities]);

  // Fetch recurring transactions data
  const fetchRecurringTransactionsData = useCallback(async () => {
    if (!isAuthenticated || isFetchingRecurring) return;
    
    setIsFetchingRecurring(true);
    setRecurringTransactionsData(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const response = await PlaidService.getRecurringTransactions();
      
      if (response.success && response.data) {
        setRecurringTransactionsData({
          recurring: response.data.recurring || response.data || [],
          loading: false,
          error: null
        });
      } else {
        setRecurringTransactionsData({
          recurring: [],
          loading: false,
          error: response.error || 'No recurring transactions data available'
        });
      }
    } catch (error) {
      setRecurringTransactionsData(prev => ({
        ...prev,
        loading: false,
        error: error.message || 'Failed to fetch recurring transactions data'
      }));
    } finally {
      setIsFetchingRecurring(false);
    }
  }, [isAuthenticated, isFetchingRecurring]);

  // Skip separate Plaid items fetching - use data from balance service instead
  const fetchPlaidItemsData = useCallback(async () => {
    if (!isAuthenticated || isFetchingPlaidItems) return;
    
    setIsFetchingPlaidItems(true);
    setPlaidItemsData(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      console.log('🔍 Fetching Plaid items data...');
      const response = await PlaidService.getItems();
      
      if (response.success && response.data) {
        setPlaidItemsData({
          items: response.data.data || response.data || [],
          balances: [],
          loading: false,
          error: null
        });
        console.log('✅ Plaid items fetched successfully:', response.data);
      } else {
        setPlaidItemsData({
          items: [],
          balances: [],
          loading: false,
          error: response.error || 'No Plaid items available'
        });
        console.log('⚠️ No Plaid items found:', response.error);
      }
    } catch (error) {
      setPlaidItemsData(prev => ({
        ...prev,
        loading: false,
        error: error.message || 'Failed to fetch Plaid items'
      }));
      console.error('❌ Error fetching Plaid items:', error);
    } finally {
      setIsFetchingPlaidItems(false);
    }
  }, [isAuthenticated, isFetchingPlaidItems]);

  // Note: Plaid items data is now fetched directly from the API via fetchPlaidItemsData()

  // Initial data fetch when authenticated - simplified to avoid multiple calls
  useEffect(() => {
    // Check if we're on onboarding pages using window.location
    const isOnboardingPage = window.location.pathname.startsWith('/onboarding/');
    
    // Only fetch data if authenticated, not loading, and NOT on onboarding pages
    if (isAuthenticated && !authLoading && !isOnboardingPage) {
      console.log('🔄 FinancialDataContext: Fetching data for authenticated user on non-onboarding page');
      
      // Guard against React StrictMode double-mount by using module-level flags
      if (!FinancialDataProvider.__initFlags.initialized) {
        FinancialDataProvider.__initFlags.initialized = true;
        // Stagger the calls slightly to avoid burst requests and let de-dup work
        if (!FinancialDataProvider.__initFlags.fetched.plaid) {
          FinancialDataProvider.__initFlags.fetched.plaid = true;
          fetchPlaidData();
        }
        setTimeout(() => {
          if (!FinancialDataProvider.__initFlags.fetched.plaidItems) {
            FinancialDataProvider.__initFlags.fetched.plaidItems = true;
            fetchPlaidItemsData();
          }
        }, 50);
        setTimeout(() => {
          if (!FinancialDataProvider.__initFlags.fetched.transactions) {
            FinancialDataProvider.__initFlags.fetched.transactions = true;
            fetchTransactionsData();
          }
        }, 100);
        setTimeout(() => {
          if (!FinancialDataProvider.__initFlags.fetched.receipts) {
            FinancialDataProvider.__initFlags.fetched.receipts = true;
            fetchReceiptsData();
          }
        }, 150);
      }
    } else if (!isAuthenticated) {
      // Clear all data when not authenticated
      setPlaidData({
        accounts: [],
        totalBalance: 0,
        derivedData: {},
        loading: false,
        error: null
      });
      setTransactionsData({
        transactions: [],
        loading: false,
        error: null
      });
      setPlaidItemsData({
        items: [],
        balances: [],
        loading: false,
        error: null
      });
      setReceiptsData({
        receipts: [],
        loading: false,
        error: null
      });
    }
  }, [isAuthenticated, authLoading, fetchPlaidData, fetchTransactionsData, fetchReceiptsData, fetchPlaidItemsData]);

  // Manual refresh functions
  const refetchPlaidData = useCallback(() => {
    if (isAuthenticated) {
      fetchPlaidData();
    }
  }, [isAuthenticated, fetchPlaidData]);

  const refetchTransactionsData = useCallback(() => {
    if (isAuthenticated) {
      fetchTransactionsData();
    }
  }, [isAuthenticated, fetchTransactionsData]);

  const refetchPlaidItemsData = useCallback(() => {
    if (isAuthenticated) {
      fetchPlaidItemsData();
    }
  }, [isAuthenticated, fetchPlaidItemsData]);

  const refetchReceiptsData = useCallback(() => {
    if (isAuthenticated) {
      fetchReceiptsData();
    }
  }, [isAuthenticated, fetchReceiptsData]);

  const refetchAllData = useCallback(() => {
    if (isAuthenticated) {
      Promise.all([
        fetchPlaidData(),
        fetchTransactionsData(),
        fetchPlaidItemsData(),
        fetchReceiptsData(),
        fetchLiabilitiesData(),
        fetchRecurringTransactionsData()
      ]).catch(error => {
        // Silent error handling
      });
    }
  }, [isAuthenticated, fetchPlaidData, fetchTransactionsData, fetchPlaidItemsData, fetchReceiptsData, fetchLiabilitiesData, fetchRecurringTransactionsData]);

  // Convert receipts to transaction format and merge with Plaid transactions
  const allTransactions = React.useMemo(() => {
    const plaidTransactions = transactionsData.transactions || [];
    const receipts = receiptsData.receipts || [];
    
    // Convert receipts to transaction format
    const receiptTransactions = receipts.map(receipt => ({
      id: `receipt_${receipt.id || receipt._id || Date.now()}`,
      amount: -(Math.abs(typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0))), // Negative for expense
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
    
    // Combine Plaid transactions and receipt transactions
    const combined = [...plaidTransactions, ...receiptTransactions];
    
    // Remove duplicates based on id and sort by date (newest first)
    const unique = combined.filter((tx, index, self) => 
      index === self.findIndex(t => t.id === tx.id)
    ).sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));
    
    return unique;
  }, [transactionsData.transactions, receiptsData.receipts]);

  const value = {
    // Plaid balance data (for Dashboard, HeroSection, etc.)
    plaidAccounts: plaidData.accounts,
    plaidTotalBalance: plaidData.totalBalance,
    plaidDerivedData: plaidData.derivedData,
    plaidLoading: plaidData.loading,
    plaidError: plaidData.error,
    refetchPlaid: refetchPlaidData,
    
    // Transactions data (for Dashboard, SmartNudges, etc.) - now includes receipts
    transactions: allTransactions,
    transactionsLoading: transactionsData.loading || receiptsData.loading,
    transactionsError: transactionsData.error || receiptsData.error,
    refetchTransactions: refetchTransactionsData,
    
    // Raw Plaid items data (for components that need it)
    plaidItems: plaidItemsData.items,
    plaidItemsLoading: plaidItemsData.loading,
    plaidItemsError: plaidItemsData.error,
    refetchPlaidItems: refetchPlaidItemsData,
    
    // Receipts data (raw receipts for components that need them)
    receipts: receiptsData.receipts,
    receiptsLoading: receiptsData.loading,
    receiptsError: receiptsData.error,
    refetchReceipts: refetchReceiptsData,

    // Liabilities data (credit cards, mortgages, student loans)
    liabilities: liabilitiesData.liabilities,
    liabilitiesLoading: liabilitiesData.loading,
    liabilitiesError: liabilitiesData.error,
    refetchLiabilities: fetchLiabilitiesData,

    // Recurring transactions data (bills, subscriptions)
    recurringTransactions: recurringTransactionsData.recurring,
    recurringLoading: recurringTransactionsData.loading,
    recurringError: recurringTransactionsData.error,
    refetchRecurring: fetchRecurringTransactionsData,
    
    // Combined refresh function
    refetchAll: refetchAllData,
    
    // Loading states
    isLoading: (
      plaidData.loading ||
      transactionsData.loading ||
      receiptsData.loading ||
      plaidItemsData.loading
    ),
    hasError: plaidData.error || transactionsData.error || plaidItemsData.error || receiptsData.error
  };

  return (
    <FinancialDataContext.Provider value={value}>
      {children}
    </FinancialDataContext.Provider>
  );
};
