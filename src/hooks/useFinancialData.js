import { useState, useEffect, useCallback } from 'react';
import { financialService } from '../services/api/financialService';

/**
 * Custom hook for managing financial data in dashboard
 * @param {Object} options - Configuration options
 * @param {boolean} options.isAuthenticated - Whether user is authenticated
 * @param {number} options.refreshInterval - Auto-refresh interval in milliseconds
 * @returns {Object} Financial data and management functions
 */
export function useFinancialData(options = {}) {
  const { isAuthenticated = false, refreshInterval = 120000 } = options; // 2 minutes instead of 30 seconds

  console.log('🔄 useFinancialData: Hook initialized with isAuthenticated:', isAuthenticated);

  // State management
  const [financialSummary, setFinancialSummary] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [accountBalances, setAccountBalances] = useState([]);
  const [goals, setGoals] = useState([]);
  const [bills, setBills] = useState([]);
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastFetched, setLastFetched] = useState(null);

  // Fetch financial summary data
  const fetchFinancialSummary = useCallback(async () => {
    if (!isAuthenticated) {
      console.log('⚠️ useFinancialData: Not authenticated, skipping financial summary fetch');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      console.log('🔄 useFinancialData: Fetching financial summary...');
      const response = await financialService.getFinancialSummary();

      if (response.success) {
        setFinancialSummary(response.data);
        setLastFetched(new Date());
        console.log('✅ useFinancialData: Financial summary updated:', response.data);
      } else {
        setError(response.error);
        console.error('❌ useFinancialData: Failed to fetch financial summary:', response.error);
        
        // Set fallback data if fetch fails
        if (response.requiresLogin) {
          console.log('⚠️ useFinancialData: Login required, setting fallback data');
          setFinancialSummary({
            currentBalance: 0,
            totalIncome: 0,
            totalExpenses: 0,
            savingsThisMonth: 0,
            changes: {
              balance: '0%',
              income: '0%',
              expenses: '0%',
              savings: '0%'
            }
          });
        }
      }
    } catch (err) {
      setError(err.message);
      console.error('❌ useFinancialData: Error fetching financial summary:', err);
      
      // Set fallback data on error
      setFinancialSummary({
        currentBalance: 0,
        totalIncome: 0,
        totalExpenses: 0,
        savingsThisMonth: 0,
        changes: {
          balance: '0%',
          income: '0%',
          expenses: '0%',
          savings: '0%'
        }
      });
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  // Fetch analytics data
  const fetchAnalytics = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      console.log('🔄 useFinancialData: Fetching analytics...');
      const response = await financialService.getAnalytics();

      if (response.success) {
        setAnalytics(response.data);
        console.log('✅ useFinancialData: Analytics updated');
      } else {
        console.warn('⚠️ useFinancialData: Analytics fetch failed:', response.error);
      }
    } catch (err) {
      console.warn('⚠️ useFinancialData: Error fetching analytics:', err);
    }
  }, [isAuthenticated]);

  // Fetch account balances
  const fetchAccountBalances = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      console.log('🔄 useFinancialData: Fetching account balances...');
      const response = await financialService.getAccountBalances();

      if (response.success) {
        setAccountBalances(response.data);
        console.log('✅ useFinancialData: Account balances updated');
      } else {
        console.warn('⚠️ useFinancialData: Account balances fetch failed:', response.error);
      }
    } catch (err) {
      console.warn('⚠️ useFinancialData: Error fetching account balances:', err);
    }
  }, [isAuthenticated]);

  // Fetch goals data
  const fetchGoals = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      console.log('🔄 useFinancialData: Fetching goals...');
      const response = await financialService.getGoals();

      if (response.success) {
        setGoals(response.data);
        console.log('✅ useFinancialData: Goals updated');
      } else {
        console.warn('⚠️ useFinancialData: Goals fetch failed:', response.error);
      }
    } catch (err) {
      console.warn('⚠️ useFinancialData: Error fetching goals:', err);
    }
  }, [isAuthenticated]);

  // Fetch bills data
  const fetchBills = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      console.log('🔄 useFinancialData: Fetching bills...');
      const response = await financialService.getBills();

      if (response.success) {
        setBills(response.data);
        console.log('✅ useFinancialData: Bills updated');
      } else {
        console.warn('⚠️ useFinancialData: Bills fetch failed:', response.error);
      }
    } catch (err) {
      console.warn('⚠️ useFinancialData: Error fetching bills:', err);
    }
  }, [isAuthenticated]);

  // Fetch cash flow forecast
  const fetchForecast = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      console.log('🔄 useFinancialData: Fetching cash flow forecast...');
      const response = await financialService.getCashFlowForecast();

      if (response.success) {
        setForecast(response.data);
        console.log('✅ useFinancialData: Cash flow forecast updated');
      } else {
        console.warn('⚠️ useFinancialData: Cash flow forecast fetch failed:', response.error);
      }
    } catch (err) {
      console.warn('⚠️ useFinancialData: Error fetching cash flow forecast:', err);
    }
  }, [isAuthenticated]);

  // Fetch all financial data sequentially to avoid rate limiting
  const fetchAllData = useCallback(async () => {
    if (!isAuthenticated) return;

    console.log('🔄 useFinancialData: Fetching all financial data sequentially...');
    
    // Fetch data sequentially to avoid rate limiting
    try {
      // Add timeout for the entire fetch process
      const fetchWithTimeout = async (fetchFunction, timeout = 30000) => {
        return Promise.race([
          fetchFunction(),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Fetch timeout')), timeout)
          )
        ]);
      };

      await fetchWithTimeout(fetchFinancialSummary);
      await new Promise(resolve => setTimeout(resolve, 500));
      
      await fetchWithTimeout(fetchAnalytics);
      await new Promise(resolve => setTimeout(resolve, 500));
      
      await fetchWithTimeout(fetchAccountBalances);
      await new Promise(resolve => setTimeout(resolve, 500));
      
      await fetchWithTimeout(fetchGoals);
      await new Promise(resolve => setTimeout(resolve, 500));
      
      await fetchWithTimeout(fetchBills);
      await new Promise(resolve => setTimeout(resolve, 500));
      
      await fetchWithTimeout(fetchForecast);
      
      console.log('✅ useFinancialData: All data fetched successfully');
    } catch (error) {
      console.error('❌ useFinancialData: Error in sequential fetch:', error);
      // Clear stuck requests on error
      financialService.clearStuckRequests();
    }
  }, [isAuthenticated, fetchFinancialSummary, fetchAnalytics, fetchAccountBalances, fetchGoals, fetchBills, fetchForecast]);

  // Manual refresh function
  const refetch = useCallback(() => {
    console.log('🔄 useFinancialData: Manual refresh triggered');
    // Clear any stuck requests before refreshing
    financialService.clearStuckRequests();
    fetchAllData();
  }, [fetchAllData]);

  // Auto-refresh effect
  useEffect(() => {
    if (!isAuthenticated || !refreshInterval) return;

    const interval = setInterval(() => {
      console.log('🔄 useFinancialData: Auto-refresh triggered');
      fetchAllData();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [isAuthenticated, refreshInterval, fetchAllData]);

  // Initial data fetch
  useEffect(() => {
    console.log('🔄 useFinancialData: useEffect triggered, isAuthenticated:', isAuthenticated);
    if (isAuthenticated) {
      console.log('🔄 useFinancialData: Initial data fetch triggered');
      fetchAllData();
    } else {
      console.log('⚠️ useFinancialData: Not authenticated, skipping data fetch');
      // Set fallback data even when not authenticated to show something
      setFinancialSummary({
        currentBalance: 0,
        totalIncome: 0,
        totalExpenses: 0,
        savingsThisMonth: 0,
        changes: {
          balance: '0%',
          income: '0%',
          expenses: '0%',
          savings: '0%'
        }
      });
      setGoals([]);
      setBills([]);
      setForecast(null);
    }
  }, [isAuthenticated, fetchAllData]);

  // Calculate derived values
  const derivedData = {
    // Current balance with real-time updates
    currentBalance: financialSummary?.currentBalance || 0,
    
    // Monthly totals
    monthlyIncome: financialSummary?.totalIncome || 0,
    monthlyExpenses: financialSummary?.totalExpenses || 0,
    monthlySavings: financialSummary?.savingsThisMonth || 0,
    
    // Percentage changes
    balanceChange: financialSummary?.changes?.balance || '0%',
    incomeChange: financialSummary?.changes?.income || '0%',
    expensesChange: financialSummary?.changes?.expenses || '0%',
    savingsChange: financialSummary?.changes?.savings || '0%',
    
    // Account balances from Plaid
    totalAccountBalance: accountBalances?.reduce((sum, account) => 
      sum + (account.balance?.available || 0), 0) || 0,
    
    // Analytics insights
    insights: analytics?.insights || [],
    categoryBreakdown: analytics?.categoryBreakdown || {},
    
    // Data freshness
    isDataFresh: lastFetched ? (Date.now() - lastFetched.getTime()) < 60000 : false,
    lastUpdated: lastFetched
  };

  return {
    // Data
    financialSummary,
    analytics,
    accountBalances,
    goals,
    bills,
    forecast,
    derivedData,
    
    // State
    loading,
    error,
    lastFetched,
    
    // Actions
    refetch,
    fetchFinancialSummary,
    fetchAnalytics,
    fetchAccountBalances,
    fetchGoals,
    fetchBills,
    fetchForecast,
    fetchAllData
  };
}
