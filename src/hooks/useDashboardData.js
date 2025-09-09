import { useState, useEffect } from 'react';
import { useAuth } from '../services/auth/AuthContext';
import dashboardService from '../services/api/dashboardService';

export const useDashboardData = () => {
  // Safely get auth context with error handling
  let authContext;
  try {
    authContext = useAuth();
  } catch (error) {
    console.error('❌ Error accessing AuthContext in useDashboardData:', error);
    authContext = null;
  }
  
  // Safely destructure auth context with fallbacks
  const { isAuthenticated, loading } = authContext || {};
  
  // Dashboard data state
  const [financialSummary, setFinancialSummary] = useState({
    currentBalance: 0,
    monthlyIncome: 0,
    monthlyExpenses: 0,
    monthlySavings: 0,
    weeklyGrowth: 0,
    runwayDays: 0
  });
  const [transactions, setTransactions] = useState([]);
  const [analytics, setAnalytics] = useState({});
  
  // Loading and error states
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(false);
  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState(false);
  const [summaryError, setSummaryError] = useState(null);
  const [transactionsError, setTransactionsError] = useState(null);
  const [analyticsError, setAnalyticsError] = useState(null);

  // Load financial summary data from API
  const loadFinancialSummary = async () => {
    if (!isAuthenticated) return;
    
    setIsLoadingSummary(true);
    setSummaryError(null);
    try {
      console.log('🔍 Loading financial summary from API...');
      const response = await dashboardService.getFinancialSummary();
      
      if (response.success && response.data) {
        const summary = response.data;
        console.log('✅ Financial summary loaded successfully:', summary);
        
        setFinancialSummary({
          currentBalance: summary.currentBalance || 0,
          monthlyIncome: summary.monthlyIncome || 0,
          monthlyExpenses: summary.monthlyExpenses || 0,
          monthlySavings: summary.monthlySavings || 0,
          weeklyGrowth: summary.weeklyGrowth || 0,
          runwayDays: summary.runwayDays || 0
        });
      } else {
        console.warn('⚠️ Failed to load financial summary:', response.error);
        setSummaryError(response.error || 'Failed to load financial summary');
      }
    } catch (error) {
      console.error('❌ Error loading financial summary:', error);
      setSummaryError(error.message || 'Failed to load financial summary');
    } finally {
      setIsLoadingSummary(false);
    }
  };

  // Load transactions data from API
  const loadTransactions = async () => {
    if (!isAuthenticated) return;
    
    setIsLoadingTransactions(true);
    setTransactionsError(null);
    try {
      console.log('🔍 Loading transactions from API...');
      const response = await dashboardService.getTransactions();
      
      if (response.success && response.data) {
        const transactionsData = response.data;
        console.log('✅ Transactions loaded successfully:', transactionsData);
        
        setTransactions(Array.isArray(transactionsData) ? transactionsData : []);
      } else {
        console.warn('⚠️ Failed to load transactions:', response.error);
        setTransactionsError(response.error || 'Failed to load transactions');
        setTransactions([]);
      }
    } catch (error) {
      console.error('❌ Error loading transactions:', error);
      setTransactionsError(error.message || 'Failed to load transactions');
      setTransactions([]);
    } finally {
      setIsLoadingTransactions(false);
    }
  };

  // Load analytics data from API
  const loadAnalytics = async () => {
    if (!isAuthenticated) return;
    
    setIsLoadingAnalytics(true);
    setAnalyticsError(null);
    try {
      console.log('🔍 Loading analytics from API...');
      const response = await dashboardService.getAnalytics();
      
      if (response.success && response.data) {
        const analyticsData = response.data;
        console.log('✅ Analytics loaded successfully:', analyticsData);
        
        setAnalytics(analyticsData || {});
      } else {
        console.warn('⚠️ Failed to load analytics:', response.error);
        setAnalyticsError(response.error || 'Failed to load analytics');
        setAnalytics({});
      }
    } catch (error) {
      console.error('❌ Error loading analytics:', error);
      setAnalyticsError(error.message || 'Failed to load analytics');
      setAnalytics({});
    } finally {
      setIsLoadingAnalytics(false);
    }
  };


  // Load all dashboard data when component mounts and user is authenticated
  useEffect(() => {
    if (isAuthenticated && !loading) {
      console.log('🔍 User is authenticated, loading dashboard data...');
      loadFinancialSummary();
      loadTransactions();
      loadAnalytics();
    }
  }, [isAuthenticated, loading]);

  // Manual refresh function
  const refreshData = () => {
    if (isAuthenticated && !loading) {
      console.log('🔄 Manually refreshing dashboard data...');
      loadFinancialSummary();
      loadTransactions();
      loadAnalytics();
    }
  };

  // Combined loading state
  const isLoading = isLoadingSummary || isLoadingTransactions || isLoadingAnalytics;
  
  // Combined error state
  const hasError = summaryError || transactionsError || analyticsError;
  const errorMessage = summaryError || transactionsError || analyticsError;

  return {
    // Data
    financialSummary,
    transactions,
    analytics,
    
    // Loading states
    isLoading,
    isLoadingSummary,
    isLoadingTransactions,
    isLoadingAnalytics,
    
    // Error states
    hasError,
    errorMessage,
    summaryError,
    transactionsError,
    analyticsError,
    
    // Actions
    refreshData,
    loadFinancialSummary,
    loadTransactions,
    loadAnalytics
  };
};
