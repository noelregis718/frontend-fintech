import { useState, useEffect } from 'react';
import { useAuth } from '../services/auth/AuthContext';
import dashboardService from '../services/api/dashboardService';
import userService from '../services/api/userService';
import { CashFlowService } from '../services/api/cashFlowService';
import { useBills } from './useBills';
import { useGoals } from './useGoals';
import { useTransactions } from './useTransactions';
import { useFinancialData } from './useFinancialData';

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
  
  // Fetch real backend data using existing hooks
  const { bills: allBills, loading: billsLoading } = useBills({}, isAuthenticated);
  const { goals: allGoals, loading: goalsLoading } = useGoals({}, isAuthenticated);
  const { transactions: allTransactions, loading: transactionsLoading } = useTransactions({ limit: 100 }, isAuthenticated);
  const { financialSummary: financialData, loading: financialLoading } = useFinancialData({ isAuthenticated: isAuthenticated && !loading });
  
  // User profile state
  const [userProfile, setUserProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  
  // Runway data state
  const [runwayData, setRunwayData] = useState(null);
  const [runwayLoading, setRunwayLoading] = useState(false);
  
  // Dashboard data state
  const [financialSummary, setFinancialSummary] = useState({
    currentBalance: 0,
    monthlyIncome: 0,
    monthlyExpenses: 0,
    monthlySavings: 0,
    weeklyGrowth: 0,
    runwayDays: 0,
    spendingBalance: 0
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

  // Load user profile
  const loadUserProfile = async () => {
    if (!isAuthenticated) return;
    
    setProfileLoading(true);
    try {
      console.log('🔍 Loading user profile for dashboard...');
      const response = await userService.getProfile();
      
      if (response.success && response.data) {
        console.log('✅ User profile loaded for dashboard:', response.data);
        setUserProfile(response.data);
      }
    } catch (error) {
      console.error('❌ Error loading user profile for dashboard:', error);
    } finally {
      setProfileLoading(false);
    }
  };

  // Load runway data from backend
  const loadRunwayData = async (currentBalance, monthlyExpenses, monthlyIncome) => {
    if (!isAuthenticated) return;
    
    setRunwayLoading(true);
    try {
      console.log('🚀 Loading runway data from backend...', {
        currentBalance,
        monthlyExpenses,
        monthlyIncome
      });
      
      const response = await CashFlowService.getRunway({
        currentBalance,
        monthlyExpenses,
        monthlyIncome,
        includeScenarios: true
      });
      
      if (response.success && response.data) {
        console.log('✅ Runway data loaded:', response.data);
        setRunwayData(response.data);
        
        // Update financial summary with runway data
        setFinancialSummary(prev => ({
          ...prev,
          runwayDays: response.data.runwayDays || response.data.runway_days || prev.runwayDays,
          runwayDate: response.data.runwayDate || response.data.runway_date,
          runwaySeverity: response.data.severity
        }));
      } else {
        console.warn('⚠️ Failed to load runway data:', response.message);
      }
    } catch (error) {
      console.error('❌ Error loading runway data:', error);
    } finally {
      setRunwayLoading(false);
    }
  };

  // Calculate financial summary from real backend data
  const calculateFinancialSummary = () => {
    console.log('💰 Calculating financial summary from real data...');
    console.log('📊 Available data:', {
      userProfile: !!userProfile,
      monthlyIncomeRaw: userProfile?.monthlyIncome,
      allBills: allBills?.length || 0,
      allGoals: allGoals?.length || 0,
      allTransactions: allTransactions?.length || 0,
      financialData: !!financialData
    });
    
    // Get monthly income from user profile (parse as number)
    const monthlyIncomeRaw = userProfile?.monthlyIncome || financialData?.totalIncome || 0;
    const monthlyIncome = typeof monthlyIncomeRaw === 'string' ? parseFloat(monthlyIncomeRaw) || 0 : (monthlyIncomeRaw || 0);
    
    // Calculate monthly expenses (bills + goals)
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    
    console.log('📅 Current month range:', {
      monthStart: monthStart.toLocaleDateString(),
      monthEnd: monthEnd.toLocaleDateString()
    });
    
    const monthlyBills = (allBills || []).reduce((sum, bill) => {
      const dueDate = new Date(bill.due_date || bill.dueDate || bill.nextDueDate);
      const isThisMonth = dueDate >= monthStart && dueDate <= monthEnd;
      if (!isThisMonth) return sum;
      const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
      return sum + amount;
    }, 0);
    
    const monthlyGoals = (allGoals || []).reduce((sum, goal) => {
      const targetDate = goal.target_date ? new Date(goal.target_date) : null;
      const isActive = !targetDate || targetDate >= monthStart;
      if (!isActive) return sum;
      return sum + (goal.monthly_contribution || goal.monthlyContribution || 0);
    }, 0);
    
    const monthlyTransactions = (allTransactions || []).reduce((sum, tx) => {
      const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
      const isThisMonth = txDate >= monthStart && txDate <= monthEnd;
      const amount = Math.abs(Number(tx.amount || 0));
      return isThisMonth && amount > 0 ? sum + amount : sum;
    }, 0);
    
    const monthlyExpenses = monthlyBills + monthlyGoals + monthlyTransactions;
    
    console.log('💸 Monthly expenses breakdown:', {
      bills: monthlyBills,
      goals: monthlyGoals,
      transactions: monthlyTransactions,
      total: monthlyExpenses
    });
    
    // Calculate current balance - try multiple sources
    const currentBalance = financialData?.currentBalance || 
                          financialData?.availableBalance || 
                          financialData?.balance || 
                          0;
    
    console.log('💰 Current balance sources:', {
      financialDataCurrentBalance: financialData?.currentBalance,
      financialDataAvailableBalance: financialData?.availableBalance,
      financialDataBalance: financialData?.balance,
      finalBalance: currentBalance
    });
    
    // Calculate monthly savings (income - expenses)
    const monthlySavings = Math.max(0, monthlyIncome - monthlyExpenses);
    
    // Calculate runway days (how long can you survive on current balance)
    const dailyExpenses = monthlyExpenses / 30;
    const runwayDays = dailyExpenses > 0 ? Math.floor(currentBalance / dailyExpenses) : 0;
    
    // Calculate spending balance (balance minus monthly expenses)
    const spendingBalance = Math.max(0, currentBalance - monthlyExpenses);
    
    // Calculate weekly growth (simplified)
    const weeklyGrowth = 0; // Can be calculated from historical data
    
    const summary = {
      currentBalance,
      monthlyIncome,
      monthlyExpenses,
      monthlySavings,
      weeklyGrowth,
      runwayDays,
      spendingBalance
    };
    
    console.log('✅ FINAL Calculated financial summary:', summary);
    setFinancialSummary(summary);
  };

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
          runwayDays: summary.runwayDays || 0,
          spendingBalance: summary.spendingBalance || 0
        });
      } else {
        console.warn('⚠️ Failed to load financial summary from API, will calculate from real data');
        // Don't set error, just calculate from real data
      }
    } catch (error) {
      console.warn('⚠️ Error loading financial summary from API, will calculate from real data:', error);
      // Don't set error, just calculate from real data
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


  // Load user profile first
  useEffect(() => {
    if (isAuthenticated && !loading) {
      console.log('🔍 User is authenticated, loading user profile...');
      loadUserProfile();
    }
  }, [isAuthenticated, loading]);

  // Load all dashboard data when component mounts and user is authenticated
  useEffect(() => {
    if (isAuthenticated && !loading) {
      console.log('🔍 User is authenticated, loading dashboard data...');
      loadFinancialSummary();
      loadTransactions();
      loadAnalytics();
    }
  }, [isAuthenticated, loading]);

  // Calculate financial summary whenever backend data changes
  useEffect(() => {
    if (isAuthenticated && !loading && userProfile) {
      console.log('🔄 Backend data changed, recalculating financial summary...');
      calculateFinancialSummary();
    }
  }, [isAuthenticated, loading, userProfile, allBills, allGoals, allTransactions, financialData]);

  // Manual refresh function
  const refreshData = () => {
    if (isAuthenticated && !loading) {
      console.log('🔄 Manually refreshing dashboard data...');
      loadUserProfile();
      loadFinancialSummary();
      loadTransactions();
      loadAnalytics();
      // Trigger recalculation
      if (userProfile) {
        calculateFinancialSummary();
      }
    }
  };

  // Combined loading state
  const isLoading = isLoadingSummary || isLoadingTransactions || isLoadingAnalytics || profileLoading || billsLoading || goalsLoading || transactionsLoading || financialLoading;
  
  // Combined error state
  const hasError = summaryError || transactionsError || analyticsError;
  const errorMessage = summaryError || transactionsError || analyticsError;

  return {
    // Data
    financialSummary,
    transactions,
    analytics,
    billsCount: (allBills || []).length,
    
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
