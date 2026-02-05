import { useState, useEffect, useCallback, useRef } from 'react';
import { PlaidService } from '../services/api/plaidService';

/**
 * Custom hook for managing Plaid account data
 * @param {Object} options - Configuration options
 * @param {boolean} options.isAuthenticated - Whether user is authenticated
 * @param {number} options.refreshInterval - Auto-refresh interval in milliseconds
 * @returns {Object} Plaid data and management functions
 */
export function usePlaidData(options = {}) {
  const { isAuthenticated = false, refreshInterval = 300000 } = options; // 5 minutes default

  console.log('🔄 usePlaidData: Hook initialized with isAuthenticated:', isAuthenticated);

  // State management
  const [plaidItems, setPlaidItems] = useState([]);
  const [accountBalances, setAccountBalances] = useState([]);
  const [totalBalance, setTotalBalance] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastFetched, setLastFetched] = useState(null);
  const [isRequestInProgress, setIsRequestInProgress] = useState(false);
  const isRequestInProgressRef = useRef(false);

  // Fetch connected Plaid items (bank connections)
  const fetchPlaidItems = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      console.log('🔄 usePlaidData: Fetching Plaid items...');
      const response = await PlaidService.getItems();
      
      if (response.success && response.data) {
        console.log('✅ usePlaidData: Plaid items fetched successfully:', response.data);
        
        // Handle different response formats
        let items = [];
        if (Array.isArray(response.data)) {
          items = response.data;
        } else if (response.data.items && Array.isArray(response.data.items)) {
          items = response.data.items;
        } else if (response.data.data && Array.isArray(response.data.data)) {
          items = response.data.data;
        }
        
        setPlaidItems(items);
        return items;
      } else {
        console.warn('⚠️ usePlaidData: No Plaid items found or error:', response.error);
        setPlaidItems([]);
        return [];
      }
    } catch (error) {
      console.error('❌ usePlaidData: Error fetching Plaid items:', error);
      setError(error.message || 'Failed to fetch Plaid items');
      setPlaidItems([]);
      return [];
    }
  }, [isAuthenticated]);

  // Fetch account balances for all connected items
  const fetchAccountBalances = useCallback(async (items = null) => {
    if (!isAuthenticated) return;

    const itemsToProcess = items || plaidItems;
    if (!itemsToProcess || itemsToProcess.length === 0) {
      console.log('⚠️ usePlaidData: No items to fetch balances for');
      setAccountBalances([]);
      setTotalBalance(0);
      return;
    }

    try {
      console.log('🔄 usePlaidData: Fetching account balances for', itemsToProcess.length, 'items...');
      
      const allBalances = [];
      let totalBalanceAmount = 0;

      // Fetch balances for each connected item
      for (const item of itemsToProcess) {
        try {
          const itemId = item.id || item.item_id;
          if (!itemId) continue;

          console.log('🔄 usePlaidData: Fetching balances for item:', itemId);
          const response = await PlaidService.getItemBalances(itemId);
          
          if (response.success && response.data) {
            console.log('✅ usePlaidData: Balances fetched for item:', itemId, response.data);
            
            // Handle different response formats
            let accounts = [];
            if (Array.isArray(response.data)) {
              accounts = response.data;
            } else if (response.data.accounts && Array.isArray(response.data.accounts)) {
              accounts = response.data.accounts;
            } else if (response.data.data && Array.isArray(response.data.data)) {
              accounts = response.data.data;
            }

            // Process each account
            accounts.forEach(account => {
              const balance = account.balances?.current || account.balances?.available || account.balance || 0;
              const accountData = {
                account_id: account.account_id || account.id,
                name: account.name || account.official_name || 'Account',
                type: account.type || 'depository',
                subtype: account.subtype || 'checking',
                balance: balance,
                available: account.balances?.available || balance,
                current: account.balances?.current || balance,
                institution_name: item.institution_name || item.name || 'Bank',
                item_id: itemId
              };
              
              allBalances.push(accountData);
              totalBalanceAmount += balance;
            });
          } else {
            console.warn('⚠️ usePlaidData: Failed to fetch balances for item:', itemId, response.error);
          }
        } catch (itemError) {
          console.error('❌ usePlaidData: Error fetching balances for item:', item.id, itemError);
        }
      }

      console.log('✅ usePlaidData: All balances processed:', {
        totalAccounts: allBalances.length,
        totalBalance: totalBalanceAmount
      });

      // Only update state if we have valid data to prevent inconsistent displays
      if (allBalances.length > 0 && totalBalanceAmount >= 0) {
        setAccountBalances(allBalances);
        setTotalBalance(totalBalanceAmount);
        setError(null);
      } else {
        console.warn('⚠️ usePlaidData: Invalid balance data received, not updating state');
      }
    } catch (error) {
      console.error('❌ usePlaidData: Error fetching account balances:', error);
      setError(error.message || 'Failed to fetch account balances');
      setAccountBalances([]);
      setTotalBalance(0);
    }
  }, [isAuthenticated, plaidItems]);

  // Fetch all Plaid data with request deduplication
  const fetchAllPlaidData = useCallback(async () => {
    if (!isAuthenticated) return;
    
    // Prevent multiple simultaneous requests
    if (isRequestInProgressRef.current) {
      console.log('⚠️ usePlaidData: Request already in progress, skipping...');
      return;
    }

    isRequestInProgressRef.current = true;
    setIsRequestInProgress(true);
    setLoading(true);
    setError(null);

    try {
      console.log('🔄 usePlaidData: Fetching all Plaid data...');
      
      // First fetch items
      const items = await fetchPlaidItems();
      
      // Then fetch balances for those items
      if (items && items.length > 0) {
        await fetchAccountBalances(items);
      } else {
        setAccountBalances([]);
        setTotalBalance(0);
      }

      setLastFetched(new Date());
    } catch (error) {
      console.error('❌ usePlaidData: Error fetching all Plaid data:', error);
      setError(error.message || 'Failed to fetch Plaid data');
    } finally {
      setLoading(false);
      setIsRequestInProgress(false);
      isRequestInProgressRef.current = false;
    }
  }, [isAuthenticated, fetchPlaidItems, fetchAccountBalances]);

  // Load data only once when authenticated - remove auto-refresh
  useEffect(() => {
    if (isAuthenticated) {
      // Load data only once, no auto-refresh to prevent multiple requests
      console.log('🔄 usePlaidData: Loading Plaid data once...', { isAuthenticated });
      fetchAllPlaidData();
    } else {
      // Only clear data if it's currently populated to avoid infinite re-renders
      // (setting state to a new [] creates a new reference, which destabilizes
      // the useCallback dependency chain and re-triggers this effect)
      setPlaidItems(prev => prev.length > 0 ? [] : prev);
      setAccountBalances(prev => prev.length > 0 ? [] : prev);
      setTotalBalance(prev => prev !== 0 ? 0 : prev);
      setError(prev => prev !== null ? null : prev);
      setLastFetched(prev => prev !== null ? null : prev);
    }
  }, [isAuthenticated, fetchAllPlaidData]);

  // Manual refresh function
  const refetch = useCallback(() => {
    if (isAuthenticated) {
      console.log('🔄 usePlaidData: Manual refresh triggered');
      fetchAllPlaidData();
    }
  }, [isAuthenticated, fetchAllPlaidData]);

  // Calculate derived values
  const derivedData = {
    // Total balance from all accounts
    totalBalance: totalBalance,
    
    // Available balance (sum of available from all accounts)
    totalAvailableBalance: accountBalances.reduce((sum, account) => 
      sum + (account.available || 0), 0),
    
    // Current balance (sum of current from all accounts)
    totalCurrentBalance: accountBalances.reduce((sum, account) => 
      sum + (account.current || 0), 0),
    
    // Account count
    accountCount: accountBalances.length,
    itemCount: plaidItems.length,
    
    // Data freshness
    isDataFresh: lastFetched ? (Date.now() - lastFetched.getTime()) < 300000 : false, // 5 minutes
    lastUpdated: lastFetched,
    
    // Account breakdown by type
    accountsByType: accountBalances.reduce((acc, account) => {
      const type = account.type || 'other';
      if (!acc[type]) acc[type] = [];
      acc[type].push(account);
      return acc;
    }, {}),
    
    // Spending balance (available balance minus any pending transactions)
    spendingBalance: accountBalances.reduce((sum, account) => 
      sum + (account.available || account.balance || 0), 0)
  };

  return {
    // Data
    plaidItems,
    accountBalances,
    totalBalance,
    derivedData,
    
    // State
    loading,
    error,
    lastFetched,
    
    // Actions
    refetch,
    fetchPlaidItems,
    fetchAccountBalances,
    fetchAllPlaidData
  };
}

