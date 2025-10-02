import { useState, useEffect } from 'react';
import { useAuth } from '../services/auth/AuthContext';
import dashboardService from '../services/api/dashboardService';
import userService from '../services/api/userService';
import { CashFlowService } from '../services/api/cashFlowService';
import { useBills } from './useBills';
import { useGoals } from './useGoals';
import { useTransactions } from './useTransactions';
import { useFinancialData } from './useFinancialData';
import { usePlaidData } from './usePlaidData';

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
  
  // Only fetch Plaid data - remove all other backend integrations
  // const { bills: allBills, loading: billsLoading } = useBills({}, isAuthenticated);
  // const { goals: allGoals, loading: goalsLoading } = useGoals({}, isAuthenticated);
  // const { transactions: allTransactions, loading: transactionsLoading } = useTransactions({ limit: 100 }, isAuthenticated);
  // const { financialSummary: financialData, loading: financialLoading } = useFinancialData({ isAuthenticated: isAuthenticated && !loading });
  
  // Fetch Plaid account data - only once when authenticated
  const { 
    accountBalances: plaidAccounts, 
    totalBalance: plaidTotalBalance, 
    derivedData: plaidDerivedData,
    loading: plaidLoading, 
    error: plaidError,
    refetch: refetchPlaidData 
  } = usePlaidData({ 
    isAuthenticated: isAuthenticated && !loading,
    refreshInterval: 0 // Disable auto-refresh completely
  });
  
  // Remove all backend data states - only use Plaid data
  // const [userProfile, setUserProfile] = useState(null);
  // const [profileLoading, setProfileLoading] = useState(false);
  // const [runwayData, setRunwayData] = useState(null);
  // const [runwayLoading, setRunwayLoading] = useState(false);
  // const [financialSummary, setFinancialSummary] = useState({...});
  // const [transactions, setTransactions] = useState([]);
  // const [analytics, setAnalytics] = useState({});
  // const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  // const [isLoadingTransactions, setIsLoadingTransactions] = useState(false);
  // const [isLoadingAnalytics, setIsLoadingAnalytics] = useState(false);
  // const [summaryError, setSummaryError] = useState(null);
  // const [transactionsError, setTransactionsError] = useState(null);
  // const [analyticsError, setAnalyticsError] = useState(null);

  // Remove all backend data loading functions - only use Plaid data
  // const loadUserProfile = async () => { ... };
  // const loadRunwayData = async () => { ... };

  // Remove all backend calculations - only use Plaid data
  // const calculateFinancialSummary = () => { ... };

  // Remove all backend API loading functions - only use Plaid data
  // const loadFinancialSummary = async () => { ... };
  // const loadTransactions = async () => { ... };
  // const loadAnalytics = async () => { ... };


  // Remove all backend data loading effects - only use Plaid data
  // useEffect(() => { loadUserProfile(); }, [isAuthenticated, loading]);
  // useEffect(() => { loadFinancialSummary(); loadTransactions(); loadAnalytics(); }, [isAuthenticated, loading]);
  // useEffect(() => { calculateFinancialSummary(); }, [userProfile, allBills, allGoals, allTransactions, financialData]);

  // Manual refresh function - only refresh Plaid data
  const refreshData = () => {
    if (isAuthenticated && !loading) {
      console.log('🔄 Manually refreshing Plaid data only...');
      refetchPlaidData();
    }
  };

  // Only show loading when Plaid data is loading AND we have no data yet
  const isLoading = plaidLoading && (!plaidAccounts || plaidAccounts.length === 0) && plaidTotalBalance === 0;
  
  // Only show Plaid errors
  const hasError = plaidError;
  const errorMessage = plaidError;

  return {
    // Only Plaid data - remove all backend data
    financialSummary: null, // Remove backend financial summary
    transactions: [], // Remove backend transactions
    analytics: {}, // Remove backend analytics
    billsCount: 0, // Remove backend bills count
    
    // Plaid data only - with safe defaults
    plaidAccounts: plaidAccounts || [],
    plaidTotalBalance: plaidTotalBalance || 0,
    plaidDerivedData: plaidDerivedData || {
      totalCurrentBalance: 0,
      totalAvailableBalance: 0,
      accountCount: 0,
      itemCount: 0,
      isDataFresh: false,
      lastUpdated: null,
      accountsByType: {},
      spendingBalance: 0
    },
    
    // Loading states - only Plaid
    isLoading,
    plaidLoading,
    
    // Error states - only Plaid
    hasError,
    errorMessage,
    plaidError,
    
    // Actions - only Plaid
    refreshData,
    refetchPlaidData
  };
};
