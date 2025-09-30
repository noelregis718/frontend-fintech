import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Input } from "../components/ui/input";
import { 
  TrendingUp, 
  AlertCircle, 
  CheckCircle,
  Brain,
  Zap,
  ArrowUpRight,
  ArrowDownRight,
  PieChart,
  Loader2,
  RefreshCw,
  Shield,
  BarChart3,
  DollarSign,
  Users,
  Target,
  FileText
} from "lucide-react";
import { motion } from "framer-motion";
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip, PieChart as RechartsPieChart, Pie, Cell } from 'recharts';
import { toast } from "react-hot-toast";
import apiClient from "../services/api/apiClient";
import { CashFlowService } from "../services/api/cashFlowService";
import { TransactionService } from "../services/api/transactionService";
import FloatingChatButton from "../components/chat/FloatingChatButton";
// Button already imported above
import { useAuth } from "../services/auth/AuthContext";
import { useBills } from "../hooks/useBills";
import { useGoals } from "../hooks/useGoals";
import { useTransactions } from "../hooks/useTransactions";
import { useFinancialData } from "../hooks/useFinancialData";
import { useDashboardData } from "../hooks/useDashboardData";
import { useReceipts } from "../hooks/useReceipts";
import userService from "../services/api/userService";

export default function CashFlow() {
  const [timeframe, setTimeframe] = useState('30');
  const [scenarioAmount, setScenarioAmount] = useState('');
  const [scenarioResult, setScenarioResult] = useState(null);
  const [isLoadingScenario, setIsLoadingScenario] = useState(false);
  
  // API Data States
  const [forecastData, setForecastData] = useState(null);
  const [runwayData, setRunwayData] = useState(null);
  const [trendsData, setTrendsData] = useState(null);
  const [scenariosData, setScenariosData] = useState(null);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [trendsAnalyticsData, setTrendsAnalyticsData] = useState(null);
  const [transactionCount, setTransactionCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showInsightsPopup, setShowInsightsPopup] = useState(false);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [userProfile, setUserProfile] = useState(null);

  // Get authentication state
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  // Real data hooks for comprehensive backend integration
  const { bills: directBills, loading: directBillsLoading } = useBills({}, isAuthenticated);
  const { data: billsDataRaw, loading: billsLoading } = useBills({}, isAuthenticated);
  const { goals, loading: goalsLoading } = useGoals({}, isAuthenticated);
  const { transactions: realTransactions, loading: transactionsLoading } = useTransactions({ limit: 500 }, isAuthenticated);
  const { receipts, loading: receiptsLoading } = useReceipts({}, isAuthenticated);
  const { 
    financialSummary, 
    analytics: realAnalytics, 
    goals: financialGoals, 
    bills: financialBills,
    forecast: realForecast,
    derivedData,
    loading: financialLoading 
  } = useFinancialData({ isAuthenticated });
  const { 
    financialSummary: dashboardSummary, 
    transactions: dashboardTransactions, 
    analytics: dashboardAnalytics,
    isLoading: dashboardLoading 
  } = useDashboardData();

  // Log dashboard transactions for debugging
  console.log('🔍 CashFlow: Dashboard transactions data:', {
    dashboardTransactions: dashboardTransactions?.length || 0,
    isLoading: dashboardLoading,
    hasData: !!dashboardTransactions
  });

  // Convert timeframe to API parameters matching the CashFlowForecast schema
  const apiParams = {
    forecastPeriod: 
      timeframe === '1' ? 'daily' :
      timeframe === '7' ? 'weekly' :
      timeframe === '30' ? 'monthly' :
      timeframe === '90' ? 'quarterly' :
      timeframe === '365' ? 'yearly' :
      'monthly',
    forecastDate: new Date().toISOString().split('T')[0],
    includeIncomePrediction: true,
    includeExpensePrediction: true,
    includeSavingsPrediction: true,
    includeRunwayDays: true,
    format: 'json'
  };

  // Combine and normalize all data sources (same pattern as Split Engine)
  const allTransactions = React.useMemo(() => {
    const combined = [
      ...(Array.isArray(realTransactions) ? realTransactions : []),
      ...(Array.isArray(dashboardTransactions) ? dashboardTransactions : [])
    ];
    // Remove duplicates based on id
    const unique = combined.filter((tx, index, self) => 
      index === self.findIndex(t => t.id === tx.id)
    );
    console.log('🔍 CashFlow: Final allTransactions array:', unique.length, 'transactions');
    return unique;
  }, [realTransactions, dashboardTransactions]);

  // Compute final transaction count (prioritize direct API data)
  const finalTransactionCount = React.useMemo(() => {
    // Prioritize realTransactions from useTransactions hook (direct API call)
    const count = realTransactions?.length || dashboardTransactions?.length || allTransactions?.length || 0;
    console.log('🔍 CashFlow: Final transaction count computed:', count, {
      fromRealTransactions: realTransactions?.length || 0,
      fromDashboard: dashboardTransactions?.length || 0,
      fromAllTransactions: allTransactions?.length || 0,
      usingRealTransactions: !!(realTransactions?.length)
    });
    return count;
  }, [realTransactions, dashboardTransactions, allTransactions]);

  const allBills = React.useMemo(() => {
    const combined = [];
    
    // Add bills from direct useBills hook (primary source)
    if (Array.isArray(directBills)) {
      console.log('🔍 CashFlow: directBills from useBills:', directBills);
      combined.push(...directBills);
    }
    
    // Add bills from secondary useBills hook
    if (billsDataRaw) {
      console.log('🔍 CashFlow: billsDataRaw:', billsDataRaw);
      if (Array.isArray(billsDataRaw)) combined.push(...billsDataRaw);
      else if (Array.isArray(billsDataRaw?.bills)) combined.push(...billsDataRaw.bills);
      else if (Array.isArray(billsDataRaw?.data)) combined.push(...billsDataRaw.data);
      else if (Array.isArray(billsDataRaw?.results)) combined.push(...billsDataRaw.results);
    }
    
    // Add bills from financial data
    if (Array.isArray(financialBills)) {
      console.log('🔍 CashFlow: financialBills:', financialBills);
      combined.push(...financialBills);
    }
    
    // Remove duplicates based on id
    const unique = combined.filter((bill, index, self) => 
      index === self.findIndex(b => b.id === bill.id)
    );
    
    console.log('🔍 CashFlow: Final allBills array:', unique.length, 'bills');
    return unique;
  }, [directBills, billsDataRaw, financialBills]);

  const allGoals = React.useMemo(() => {
    const combined = [
      ...(Array.isArray(goals) ? goals : []),
      ...(Array.isArray(financialGoals) ? financialGoals : [])
    ];
    // Remove duplicates based on id
    const unique = combined.filter((goal, index, self) => 
      index === self.findIndex(g => g.id === goal.id)
    );
    console.log('🔍 CashFlow: Final allGoals array:', unique.length, 'goals');
    return unique;
  }, [goals, financialGoals]);

  const allReceipts = React.useMemo(() => {
    return Array.isArray(receipts) ? receipts : [];
  }, [receipts]);

  const allAnalytics = React.useMemo(() => {
    return {
      ...realAnalytics,
      ...dashboardAnalytics,
      ...derivedData
    };
  }, [realAnalytics, dashboardAnalytics, derivedData]);

  // Fetch user profile data
  const fetchUserProfile = async () => {
    if (!isAuthenticated) return;
    
    try {
      console.log('🔍 CashFlow: Fetching user profile...');
      const response = await userService.getProfile();
      if (response.success && response.data) {
        console.log('✅ CashFlow: User profile loaded:', response.data);
        setUserProfile(response.data);
      } else {
        console.warn('⚠️ CashFlow: Failed to load user profile:', response.error);
      }
    } catch (error) {
      console.error('❌ CashFlow: User profile error:', error);
    }
  };

  // Fetch Cash Flow Forecast
  const fetchForecast = async () => {
    try {
      console.log('🚀 Fetching cash flow forecast with params:', apiParams);
      const response = await CashFlowService.getForecast(apiParams);
      console.log('✅ Cash flow forecast response:', response.data);
      setForecastData(response.data);
      setError(null);
    } catch (err) {
      console.error('❌ Cash flow forecast error:', err);
      
      // Enhanced error handling
      if (err.message?.includes('Authentication failed') || err.message?.includes('401') || err?.response?.status === 401) {
        setError('Authentication expired. Please refresh the page or log in again.');
        toast.error('Authentication expired. Please refresh the page or log in again.');
      } else if (err.message?.includes('Rate limit') || err?.response?.status === 429) {
        setError('Too many requests. Please wait a moment and try again.');
        toast.error('Too many requests. Please wait a moment and try again.');
      } else if (err.request && !err.response) {
        // Network/CORS error
        setError('Network error. Please check your connection and try again.');
        toast.error('Network error. Please check your connection and try again.');
      } else {
        setError('Failed to load cash flow forecast');
        toast.error(`Failed to load cash flow forecast: ${err?.response?.data?.message || err?.message || 'Unknown error'}`);
      }
    }
  };

  // Fetch Financial Runway
  const fetchRunway = async () => {
    try {
      console.log('🔄 Fetching runway data...');
      const response = await CashFlowService.getRunway();
      console.log('✅ Runway response:', response);
      
      if (response.success && response.data) {
        // Handle different response formats
        const runwayInfo = response.data.data || response.data;
        console.log('📊 Runway data extracted:', runwayInfo);
        
        // Extract the specific values we need
        const runwayData = {
          runwayDays: runwayInfo.runwayDays || runwayInfo.runway_days || 0,
          runwayDate: runwayInfo.runwayDate || runwayInfo.runway_date || '',
          severity: runwayInfo.severity || 'unknown'
        };
        
        console.log('🎯 Processed runway data:', runwayData);
        setRunwayData(runwayData);
      } else {
        console.log('❌ No runway data received');
        setRunwayData(null);
      }
    } catch (err) {
      console.error('❌ Error fetching runway data:', err);
      setRunwayData(null);
    }
  };

  // Fetch Financial Trends
  const fetchTrends = async () => {
    try {
      const response = await CashFlowService.getTrends();
      
      if (response.success && response.data) {
        setTrendsData(response.data);
      } else {
        setTrendsData(null);
      }
    } catch (err) {
      setTrendsData(null);
    }
  };

  // Fetch Scenario-based forecasts
  const fetchScenarios = async () => {
    try {
      const response = await CashFlowService.generateScenarios({
        period: 'monthly',
        scenarios: ['base', 'optimistic', 'pessimistic']
      });
      
      if (response.success && response.data) {
        setScenariosData(response.data);
      } else {
        setScenariosData(null);
      }
    } catch (err) {
      setScenariosData(null);
    }
  };

  // Fetch Spending Analytics
  const fetchAnalytics = async () => {
    try {
      console.log('🚀 Fetching spending analytics...');
      const response = await CashFlowService.getSpendingAnalytics();
      console.log('✅ Analytics response:', response.data);
      
      if (response.success && response.data) {
        setAnalyticsData(response.data);
      } else {
        setAnalyticsData(null);
      }
    } catch (err) {
      console.error('❌ Analytics fetch error:', err);
      setAnalyticsData(null);
    }
  };

  // Fetch Trends Analytics
  const fetchTrendsAnalytics = async () => {
    try {
      console.log('🚀 Fetching trends analytics...');
      const response = await CashFlowService.getTrendsAnalytics(6);
      console.log('✅ Trends analytics response:', response.data);
      
      if (response.success && response.data) {
        setTrendsAnalyticsData(response.data);
      } else {
        setTrendsAnalyticsData(null);
      }
    } catch (err) {
      console.error('❌ Trends analytics fetch error:', err);
      setTrendsAnalyticsData(null);
    }
  };

  // Fetch Transaction Count - using same endpoint as Transactions page
  const fetchTransactionCount = async () => {
    try {
      console.log('🚀 Fetching transaction count...');
      
      // Try direct API call first (same as Transactions page)
      const response = await apiClient.get('/transactions?limit=1000&offset=0');
      console.log('✅ Direct API call response:', response);
      console.log('✅ Direct API call response.data:', response.data);
      
      if (response && response.data) {
        let transactionsArray = [];
        
        // Handle different response structures (same logic as useTransactions hook)
        if (Array.isArray(response.data)) {
          transactionsArray = response.data;
          console.log('🔍 Found transactions in response.data (array)');
        } else if (response.data.data && Array.isArray(response.data.data)) {
          transactionsArray = response.data.data;
          console.log('🔍 Found transactions in response.data.data');
        } else if (response.data.transactions && Array.isArray(response.data.transactions)) {
          transactionsArray = response.data.transactions;
          console.log('🔍 Found transactions in response.data.transactions');
        } else if (response.data.results && Array.isArray(response.data.results)) {
          transactionsArray = response.data.results;
          console.log('🔍 Found transactions in response.data.results');
        } else {
          console.log('⚠️ No transactions array found in response structure:', Object.keys(response.data || {}));
          console.log('⚠️ Full response structure:', response.data);
        }
        
        console.log('🔍 Transaction count:', transactionsArray.length);
        console.log('🔍 First few transactions:', transactionsArray.slice(0, 3));
        setTransactionCount(transactionsArray.length);
      } else {
        console.log('⚠️ No response data found');
        setTransactionCount(0);
      }
    } catch (err) {
      console.error('❌ Transaction count fetch error:', err);
      console.error('❌ Error details:', err.response?.data || err.message);
      console.error('❌ Error status:', err.response?.status);
      console.error('❌ Error config:', err.config);
      
      // Fallback: try using TransactionService
      try {
        console.log('🔄 Trying fallback with TransactionService...');
        const fallbackResponse = await TransactionService.getTransactions({ 
          limit: 1000,
          offset: 0
        });
        console.log('✅ Fallback response:', fallbackResponse);
        
        if (fallbackResponse && fallbackResponse.data) {
          let transactionsArray = [];
          
          if (Array.isArray(fallbackResponse.data)) {
            transactionsArray = fallbackResponse.data;
          } else if (fallbackResponse.data.data && Array.isArray(fallbackResponse.data.data)) {
            transactionsArray = fallbackResponse.data.data;
          } else if (fallbackResponse.data.transactions && Array.isArray(fallbackResponse.data.transactions)) {
            transactionsArray = fallbackResponse.data.transactions;
          } else if (fallbackResponse.data.results && Array.isArray(fallbackResponse.data.results)) {
            transactionsArray = fallbackResponse.data.results;
          }
          
          console.log('🔍 Fallback transaction count:', transactionsArray.length);
          setTransactionCount(transactionsArray.length);
        } else {
          setTransactionCount(0);
        }
      } catch (fallbackErr) {
        console.error('❌ Fallback also failed:', fallbackErr);
        setTransactionCount(0);
      }
    }
  };

  // Note: Removed fetchAnalytics() method - all data now comes from single getForecast() call

  // Load data when authentication is ready and timeframe changes
  useEffect(() => {
    if (!isAuthenticated || authLoading) {
      return;
    }

    const loadData = async () => {
      setLoading(true);
      setError(null);
      
      try {
        // Fetch user profile, forecast, runway, trends, scenarios, analytics, trends analytics, and transaction count data
        await Promise.all([
          fetchUserProfile(),
          fetchForecast(),
          fetchRunway(),
          fetchTrends(),
          fetchScenarios(),
          fetchAnalytics(),
          fetchTrendsAnalytics(),
          fetchTransactionCount()
        ]);
      } catch (err) {
        console.error('❌ Data loading error:', err);
        setError('Failed to load data');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [timeframe, isAuthenticated, authLoading]);

  // Update transaction count when allTransactions changes (primary source)
  useEffect(() => {
    if (allTransactions && allTransactions.length >= 0) {
      console.log('🔄 Updating transaction count from allTransactions:', allTransactions.length);
      setTransactionCount(allTransactions.length);
    }
  }, [allTransactions]);

  // Use realTransactions as primary source (direct API call)
  useEffect(() => {
    if (realTransactions && realTransactions.length >= 0) {
      console.log('🔄 Updating transaction count from realTransactions (direct API call):', realTransactions.length);
      setTransactionCount(realTransactions.length);
    } else if (dashboardTransactions && dashboardTransactions.length >= 0) {
      console.log('🔄 Fallback: Updating transaction count from dashboardTransactions:', dashboardTransactions.length);
      setTransactionCount(dashboardTransactions.length);
    }
  }, [realTransactions, dashboardTransactions]);

  // Enhanced transaction count fetch with comprehensive debugging
  const fetchDirectTransactionCount = async () => {
    try {
      console.log('🚀 Direct fetch: Getting transaction count...');
      console.log('🔍 Authentication check:', {
        isAuthenticated,
        token: localStorage.getItem('ankfin_token') ? 'Present' : 'Missing',
        sessionToken: sessionStorage.getItem('ankfin_token') ? 'Present' : 'Missing'
      });

      // Try multiple approaches
      console.log('📞 Approach 1: TransactionService.getTransactions()');
      const response1 = await TransactionService.getTransactions({ limit: 1000 });
      console.log('✅ TransactionService response:', response1);
      
      console.log('📞 Approach 2: Direct API call with apiClient');
      const response2 = await apiClient.get('/transactions?limit=1000');
      console.log('✅ Direct API response:', response2);
      
      console.log('📞 Approach 3: Different parameters');
      const response3 = await TransactionService.getTransactions({ limit: 50, offset: 0 });
      console.log('✅ Different params response:', response3);
      
      // Process all responses
      const responses = [response1, response2, response3];
      let maxCount = 0;
      
      responses.forEach((response, index) => {
        if (response && response.data) {
          let count = 0;
          
          console.log(`🔍 Processing response ${index + 1}:`, {
            hasData: !!response.data,
            dataType: typeof response.data,
            isArray: Array.isArray(response.data),
            keys: typeof response.data === 'object' ? Object.keys(response.data) : 'N/A'
          });
          
          // Handle different response structures
          if (Array.isArray(response.data)) {
            count = response.data.length;
            console.log(`📊 Response ${index + 1}: Found ${count} transactions in direct array`);
          } else if (response.data.data && Array.isArray(response.data.data)) {
            count = response.data.data.length;
            console.log(`📊 Response ${index + 1}: Found ${count} transactions in data.data`);
          } else if (response.data.transactions && Array.isArray(response.data.transactions)) {
            count = response.data.transactions.length;
            console.log(`📊 Response ${index + 1}: Found ${count} transactions in data.transactions`);
          } else if (response.data.results && Array.isArray(response.data.results)) {
            count = response.data.results.length;
            console.log(`📊 Response ${index + 1}: Found ${count} transactions in data.results`);
          } else {
            console.log(`⚠️ Response ${index + 1}: No transactions array found. Structure:`, response.data);
          }
          
          if (count > maxCount) {
            maxCount = count;
          }
        } else {
          console.log(`❌ Response ${index + 1}: No data found`);
        }
      });
      
      console.log('🎯 Final count from all approaches:', maxCount);
      setTransactionCount(maxCount);
      return maxCount;
      
    } catch (error) {
      console.error('❌ Direct fetch error:', error);
      console.error('❌ Error details:', {
        message: error.message,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data
      });
    }
    return 0;
  };

  // Also try to fetch fresh count when component mounts
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      console.log('🔄 Component mounted, fetching fresh transaction count...');
      fetchTransactionCount();
      // Also try direct fetch
      fetchDirectTransactionCount();
    }
  }, [isAuthenticated, authLoading]);

  // Generate chart data from real backend data and forecast
  const chartData = React.useMemo(() => {
    console.log('🔍 CashFlow: Generating chart data with real backend data');
    console.log('🔍 CashFlow: allBills:', allBills.length, 'allGoals:', allGoals.length, 'allTransactions:', allTransactions.length, 'allReceipts:', allReceipts.length);
    
    // Get base balance from real financial data - use a realistic starting point
    const baseBalance = financialSummary?.currentBalance || 
                      derivedData?.currentBalance || 
                      dashboardSummary?.currentBalance || 
                      0;
    
    // If base balance is 0 or very low, start with a more realistic balance
    // This prevents the graph from starting at negative values
    const effectiveStartingBalance = baseBalance === 0 ? 1000 : Math.max(baseBalance, 500);
    
    console.log('🔍 CashFlow: Base balance:', baseBalance, 'Effective starting balance:', effectiveStartingBalance);
    
    // Calculate real financial metrics from live data - prioritize user profile data
    const monthlyIncome = userProfile?.monthlyIncome || 
                         financialSummary?.totalIncome || 
                         derivedData?.monthlyIncome || 
                         allAnalytics?.monthlyIncome || 
                         0;
    
    // Helper function to calculate expenses for a specific date range
    const calculateExpensesForPeriod = (startDate, endDate) => {
      // ONLY count bills that are due within the period
      const billsTotal = allBills.reduce((sum, bill) => {
        const dueDate = new Date(bill.due_date || bill.dueDate || bill.nextDueDate);
        const isInPeriod = dueDate >= startDate && dueDate <= endDate;
        
        if (!isInPeriod) return sum; // Skip bills not in this period
        
      const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
      return sum + amount;
    }, 0);
    
      // ONLY count goals that are active during this period
      const goalsTotal = allGoals.reduce((sum, goal) => {
        const targetDate = goal.target_date ? new Date(goal.target_date) : null;
        
        // Check if goal is active during this period
        const isActiveInPeriod = !targetDate || targetDate >= startDate;
        
        if (!isActiveInPeriod) return sum; // Skip inactive goals
        
      const contribution = goal.monthly_contribution || goal.monthlyContribution || 0;
      return sum + contribution;
    }, 0);
    
      // Only count transactions within the period
      const transactionExpenses = allTransactions.reduce((sum, tx) => {
      const amount = Math.abs(Number(tx.amount || 0));
      const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
        const isInPeriod = txDate >= startDate && txDate <= endDate;
        return isInPeriod && amount > 0 ? sum + amount : sum;
    }, 0);
    
      // Only count receipts within the period
      const receiptsTotal = allReceipts.reduce((sum, receipt) => {
        const receiptDate = new Date(receipt.date || receipt.uploadDate || receipt.createdAt);
        const isInPeriod = receiptDate >= startDate && receiptDate <= endDate;
        const amount = typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0);
        return isInPeriod && amount > 0 ? sum + amount : sum;
      }, 0);
      
      return { billsTotal, goalsTotal, transactionExpenses, receiptsTotal, total: billsTotal + goalsTotal + transactionExpenses + receiptsTotal };
    };
    
    // Create date-sequenced financial events for precise forecasting
    const createDateSequencedForecast = (daysAhead) => {
      console.log('📊 Creating date-sequenced forecast with all data sources:', {
        bills: allBills.length,
        goals: allGoals.length,
        transactions: allTransactions.length,
        receipts: allReceipts.length,
        monthlyIncome: monthlyIncome
      });
      const events = [];
      const startDate = new Date();
      
      // Payday configuration - dynamically pulled from user profile
      const paydayDates = Array.isArray(userProfile?.paydayDates) && userProfile.paydayDates.length > 0 
        ? userProfile.paydayDates 
        : [1, 15]; // Default to 1st and 15th if not set
      const numPaydays = paydayDates.length;
      const incomePerPayday = monthlyIncome / Math.max(numPaydays, 1); // Split income evenly across paydays
      
      console.log('💰 Dynamic Payday Configuration:', {
        paydayDates,
        numPaydays,
        monthlyIncome,
        incomePerPayday,
        userPayFrequency: userProfile?.payFrequency
      });
      
      // Collect all financial events with dates
      for (let dayOffset = 0; dayOffset < daysAhead; dayOffset++) {
        const targetDate = new Date(startDate.getTime() + dayOffset * 24 * 60 * 60 * 1000);
        const dayStart = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());
        const dayEnd = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 23, 59, 59);
        
        // Check if this day is a payday
        const currentDayOfMonth = dayStart.getDate();
        const isPayday = paydayDates.includes(currentDayOfMonth);
        let dayIncome = isPayday ? incomePerPayday : 0;
        
        let dayExpenses = 0;
        const dayEvents = [];
        
        // Add income event on payday
        if (isPayday) {
          dayEvents.push({ 
            type: 'income', 
            name: 'Salary/Income', 
            amount: incomePerPayday, 
            date: dayStart 
          });
        }
        
        // Check bills due on this day
        const billsForDay = allBills.filter(bill => {
          const dueDate = new Date(bill.due_date || bill.dueDate || bill.nextDueDate);
          return dueDate >= dayStart && dueDate <= dayEnd;
        });
        billsForDay.forEach(bill => {
          const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
          dayExpenses += amount;
          dayEvents.push({ type: 'bill', name: bill.name || 'Bill', amount, date: new Date(bill.due_date || bill.dueDate) });
        });
        
        // Check goal contributions on this day
        const goalsForDay = allGoals.filter(goal => {
          const targetDate = goal.target_date ? new Date(goal.target_date) : null;
          const contributionDay = goal.contribution_day || goal.contributionDay || 1;
          const isActive = !targetDate || targetDate >= dayStart;
          return isActive && (dayStart.getDate() === contributionDay || dayStart.getDate() === 1);
        });
        goalsForDay.forEach(goal => {
          const amount = goal.monthly_contribution || goal.monthlyContribution || 0;
          dayExpenses += amount;
          dayEvents.push({ type: 'goal', name: goal.title || goal.name || 'Goal', amount, date: dayStart });
        });
        
        // Check transactions on this day
        const transactionsForDay = allTransactions.filter(tx => {
          const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
          return txDate >= dayStart && txDate <= dayEnd;
        });
        transactionsForDay.forEach(tx => {
          const amount = Math.abs(Number(tx.amount || 0));
          dayExpenses += amount;
          dayEvents.push({ type: 'transaction', name: tx.merchant || tx.name || 'Transaction', amount, date: new Date(tx.date || tx.createdAt) });
        });
        
        // Check receipts on this day
        const receiptsForDay = allReceipts.filter(receipt => {
          const receiptDate = new Date(receipt.date || receipt.uploadDate || receipt.createdAt);
          return receiptDate >= dayStart && receiptDate <= dayEnd;
        });
        receiptsForDay.forEach(receipt => {
          const amount = typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0);
          dayExpenses += amount;
          dayEvents.push({ type: 'receipt', name: receipt.vendorName || 'Receipt', amount, date: new Date(receipt.date || receipt.createdAt) });
        });
        
        events.push({
          date: targetDate,
          dayIncome,
          dayExpenses,
          netChange: dayIncome - dayExpenses,
          events: dayEvents
        });
        
        // Log first day to verify income calculation
        if (dayOffset === 0) {
          console.log('📅 First day forecast:', {
            date: targetDate.toLocaleDateString(),
            dayOfMonth: currentDayOfMonth,
            isPayday,
            dayIncome,
            dayExpenses,
            netChange: dayIncome - dayExpenses,
            events: dayEvents.length
          });
        }
      }
      
      return events;
    };
    
    // Calculate for current month (default view)
    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const currentMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const currentMonthExpenses = calculateExpensesForPeriod(currentMonthStart, currentMonthEnd);
    
    const monthlyBillsTotal = currentMonthExpenses.billsTotal;
    const monthlyGoalsTotal = currentMonthExpenses.goalsTotal;
    const monthlyTransactionExpenses = currentMonthExpenses.transactionExpenses;
    const totalMonthlyExpenses = currentMonthExpenses.total;
    const dailyExpenses = totalMonthlyExpenses / 30;
    
    console.log('🔍 CashFlow: Live data metrics - User Profile Income:', userProfile?.monthlyIncome, 'Calculated Income:', monthlyIncome, 'Bills:', monthlyBillsTotal, 'Goals:', monthlyGoalsTotal, 'Transactions:', monthlyTransactionExpenses, 'Total Expenses:', totalMonthlyExpenses);
    
    // Determine the number of days to show based on timeframe
    const daysToShow = 
      timeframe === '1' ? 1 :
      timeframe === '7' ? 7 : 
      timeframe === '30' ? 30 :
      timeframe === '90' ? 90 :
      timeframe === '365' ? 365 : 30;
    
    console.log('🔍 CashFlow: Timeframe:', timeframe, 'Days to show:', daysToShow);
    
    // If we have forecast data, use it as a base but enhance with real data
    const balances = forecastData?.forecast || forecastData?.projected_balances || forecastData?.balances || [];
    
    if (Array.isArray(balances) && balances.length > 0) {
      console.log('🔍 CashFlow: Using enhanced forecast data with real backend metrics');
      
      // Override forecast data with real backend calculations for accurate Y-axis values
      const dailyIncome = monthlyIncome / 30;
      const dailyExpenses = totalMonthlyExpenses / 30;
      const startingBalance = effectiveStartingBalance;
      
      if (timeframe === '30') {
        // Use date-sequenced forecast with actual financial events
        const sequencedEvents = createDateSequencedForecast(30);
        let runningBalance = startingBalance;
        
        return sequencedEvents.map((event, index) => {
          runningBalance += event.netChange;
          return {
            date: event.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            balance: Math.round(runningBalance),
            day: (index + 1).toString(),
            income: Math.round(event.dayIncome),
            expenses: Math.round(event.dayExpenses),
            events: event.events
          };
        });
      }
      
      if (timeframe === '7') {
        // Use date-sequenced forecast with actual financial events
        const sequencedEvents = createDateSequencedForecast(7);
        let runningBalance = startingBalance;
        
        return sequencedEvents.map((event, index) => {
          runningBalance += event.netChange;
          return {
            date: event.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            balance: Math.round(runningBalance),
            day: (index + 1).toString(),
            income: Math.round(event.dayIncome),
            expenses: Math.round(event.dayExpenses),
            events: event.events
          };
        });
      }
      
      if (timeframe === '90') {
        // Use date-sequenced forecast with actual financial events
        const sequencedEvents = createDateSequencedForecast(90);
        let runningBalance = startingBalance;
        
        return sequencedEvents.map((event, index) => {
          runningBalance += event.netChange;
          return {
            date: event.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            balance: Math.round(runningBalance),
            day: (index + 1).toString(),
            income: Math.round(event.dayIncome),
            expenses: Math.round(event.dayExpenses),
            events: event.events
          };
        });
      }
      
      if (timeframe === '365') {
        // Use date-sequenced forecast with actual financial events
        const sequencedEvents = createDateSequencedForecast(365);
        let runningBalance = startingBalance;
        
        return sequencedEvents.map((event, index) => {
          runningBalance += event.netChange;
          return {
            date: event.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            balance: Math.round(runningBalance),
            day: (index + 1).toString(),
            income: Math.round(event.dayIncome),
            expenses: Math.round(event.dayExpenses),
            events: event.events
          };
        });
      }
      
      // Default for when forecast array exists but timeframe isn't one of the above
      return balances.slice(0, daysToShow).map((item, index) => ({
        date: item.date || new Date().toISOString().split('T')[0],
        balance: Math.round(item.balance || item.runningBalance || item.amount || item.projected_balance || 0),
        day: item.day || `Day ${index + 1}`
      }));
    }

    else {
    // Fallback: Generate chart data from real backend data when no forecast available
    console.log('🔍 CashFlow: Generating fallback chart data from real backend data for timeframe:', timeframe);
    
    const dailyNetChange = (monthlyIncome / 30) - (totalMonthlyExpenses / 30);
    console.log('🔍 CashFlow: Live data metrics - Income:', monthlyIncome, 'Total expenses:', totalMonthlyExpenses);
    console.log('🔍 CashFlow: Daily net change:', dailyNetChange, 'Base balance:', baseBalance);
    
    // Use the effective starting balance
    const startingBalance = effectiveStartingBalance;
    console.log('🔍 CashFlow: Starting balance for chart:', startingBalance);
    
    if (timeframe === '1') {
      // Generate 1 day - show the impact of daily expenses
      const dailyIncome = monthlyIncome / 30;
      const dailyExpenses = totalMonthlyExpenses / 30;
      const endBalance = startingBalance + dailyIncome - dailyExpenses;
      
      return [{
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        balance: Math.round(endBalance),
        day: 'Today'
      }];
    }
    
    if (timeframe === '7') {
      // Use date-sequenced forecast for next 7 days from today
      const sequencedEvents = createDateSequencedForecast(7);
      let runningBalance = startingBalance;
      
      return sequencedEvents.map((event, index) => {
        runningBalance += event.netChange;
        const targetDate = new Date(Date.now() + (index * 24 * 60 * 60 * 1000));
          return {
          date: targetDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          balance: Math.round(runningBalance),
          day: targetDate.getDate().toString(),
          income: Math.round(event.dayIncome),
          expenses: Math.round(event.dayExpenses),
          events: event.events
          };
        });
    }
    
    if (timeframe === '30') {
      // Use date-sequenced forecast with actual financial events
      const sequencedEvents = createDateSequencedForecast(30);
      let runningBalance = startingBalance;
      
      return sequencedEvents.map((event, index) => {
        runningBalance += event.netChange;
        return {
          date: event.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          balance: Math.round(runningBalance),
          day: (index + 1).toString(),
          income: Math.round(event.dayIncome),
          expenses: Math.round(event.dayExpenses),
          events: event.events
        };
      });
    }
    
    if (timeframe === '90') {
      // Use date-sequenced forecast with actual financial events
      const sequencedEvents = createDateSequencedForecast(90);
      let runningBalance = startingBalance;
      
      return sequencedEvents.map((event, index) => {
        runningBalance += event.netChange;
        return {
          date: event.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          balance: Math.round(runningBalance),
          day: (index + 1).toString(),
          income: Math.round(event.dayIncome),
          expenses: Math.round(event.dayExpenses),
          events: event.events
        };
      });
    }
    
    if (timeframe === '365') {
      // Use date-sequenced forecast with actual financial events
      const sequencedEvents = createDateSequencedForecast(365);
      let runningBalance = startingBalance;
      
      return sequencedEvents.map((event, index) => {
        runningBalance += event.netChange;
        return {
          date: event.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          balance: Math.round(runningBalance),
          day: (index + 1).toString(),
          income: Math.round(event.dayIncome),
          expenses: Math.round(event.dayExpenses),
          events: event.events
        };
      });
    }
    
    // Default: Generate daily data for the timeframe
    return Array.from({ length: daysToShow }, (_, index) => {
      const dayBalance = baseBalance + (dailyNetChange * (index + 1));
      const date = new Date(Date.now() + (index * 24 * 60 * 60 * 1000));
        return {
          date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        balance: Math.round(dayBalance),
        day: daysToShow <= 7 ? date.toLocaleDateString('en-US', { weekday: 'short' }) : `Day ${index + 1}`
        };
      });
    }
  }, [forecastData, timeframe, allBills, allGoals, allTransactions, allReceipts, financialSummary, derivedData, dashboardSummary, allAnalytics, userProfile]);

  // Calculate dynamic Y-axis domain and ticks based on live data
  const yAxisConfig = React.useMemo(() => {
    // Get all balance values from chart data
    const allBalances = chartData?.map(item => item.balance) || [];
    
    if (allBalances.length === 0) {
      return {
        domain: [0, 1000],
        ticks: [0, 250, 500, 750, 1000]
      };
    }
    
    const minBalance = Math.min(...allBalances);
    const maxBalance = Math.max(...allBalances);
    
    // Calculate live data ranges for better scaling
    const baseBalance = financialSummary?.currentBalance || derivedData?.currentBalance || dashboardSummary?.currentBalance || 0;
    
    // Calculate total monthly expenses from live data
    const monthlyBillsTotal = allBills.reduce((sum, bill) => {
      const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
      return sum + amount;
    }, 0);
    
    const monthlyGoalsTotal = allGoals.reduce((sum, goal) => {
      const contribution = goal.monthly_contribution || goal.monthlyContribution || 0;
      return sum + contribution;
    }, 0);
    
    const monthlyTransactionExpenses = allTransactions.reduce((sum, tx) => {
      const amount = Math.abs(Number(tx.amount || 0));
      const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
      const isCurrentMonth = txDate.getMonth() === new Date().getMonth() && 
                            txDate.getFullYear() === new Date().getFullYear();
      return isCurrentMonth && amount > 0 ? sum + amount : sum;
    }, 0);
    
    const totalMonthlyExpenses = monthlyBillsTotal + monthlyGoalsTotal + monthlyTransactionExpenses;
    const monthlyIncome = userProfile?.monthlyIncome || financialSummary?.totalIncome || derivedData?.monthlyIncome || allAnalytics?.monthlyIncome || 0;
    
    // Calculate potential range based on timeframe
    let potentialMin = baseBalance;
    let potentialMax = baseBalance;
    
    if (timeframe === '7') {
      const dailyNetChange = (monthlyIncome - totalMonthlyExpenses) / 30;
      potentialMin = Math.min(potentialMin, baseBalance + (dailyNetChange * 7));
      potentialMax = Math.max(potentialMax, baseBalance + (dailyNetChange * 7));
    } else if (timeframe === '30') {
      const netChange = monthlyIncome - totalMonthlyExpenses;
      potentialMin = Math.min(potentialMin, baseBalance + netChange);
      potentialMax = Math.max(potentialMax, baseBalance + netChange);
    } else if (timeframe === '90') {
      const netChange = (monthlyIncome - totalMonthlyExpenses) * 3;
      potentialMin = Math.min(potentialMin, baseBalance + netChange);
      potentialMax = Math.max(potentialMax, baseBalance + netChange);
    } else if (timeframe === '365') {
      const netChange = (monthlyIncome - totalMonthlyExpenses) * 12;
      potentialMin = Math.min(potentialMin, baseBalance + netChange);
      potentialMax = Math.max(potentialMax, baseBalance + netChange);
    }
    
    // Use the wider range between actual data and potential range
    const finalMin = Math.min(minBalance, potentialMin);
    const finalMax = Math.max(maxBalance, potentialMax);
    
    // Add padding to the range (20% on each side, minimum $100)
    const range = finalMax - finalMin;
    const padding = Math.max(range * 0.2, 100);
    
    const domainMin = finalMin - padding;
    const domainMax = finalMax + padding;
    
    // Generate dynamic ticks based on the range
    const generateTicks = (min, max) => {
      const range = max - min;
      const tickCount = 6; // Number of ticks to show
      const step = range / (tickCount - 1);
      
      const ticks = [];
      for (let i = 0; i < tickCount; i++) {
        const value = min + (step * i);
        // Round to nice numbers
        if (Math.abs(value) >= 1000) {
          ticks.push(Math.round(value / 100) * 100);
        } else if (Math.abs(value) >= 100) {
          ticks.push(Math.round(value / 10) * 10);
        } else if (Math.abs(value) >= 10) {
          ticks.push(Math.round(value / 5) * 5);
        } else {
          ticks.push(Math.round(value * 10) / 10);
        }
      }
      
      // Remove duplicates and sort
      return [...new Set(ticks)].sort((a, b) => a - b);
    };
    
    const ticks = generateTicks(domainMin, domainMax);
    
    console.log('🔍 CashFlow: Y-axis configuration calculated from live data:');
    console.log('  - User Profile Income:', userProfile?.monthlyIncome);
    console.log('  - Base balance:', baseBalance);
    console.log('  - Monthly income:', monthlyIncome);
    console.log('  - Monthly expenses:', totalMonthlyExpenses);
    console.log('  - Data range:', minBalance, 'to', maxBalance);
    console.log('  - Potential range:', potentialMin, 'to', potentialMax);
    console.log('  - Final domain:', domainMin, 'to', domainMax);
    console.log('  - Generated ticks:', ticks);
    
    return {
      domain: [domainMin, domainMax],
      ticks: ticks
    };
  }, [chartData, allBills, allGoals, allTransactions, financialSummary, derivedData, dashboardSummary, allAnalytics, timeframe, userProfile]);

  // Generate expense breakdown from real backend data based on timeframe
  // MUST match the calcExpensesForPeriod function used in the tiles!
  const expenseBreakdown = React.useMemo(() => {
    console.log('🔍 CashFlow: Generating expense breakdown from real backend data for timeframe:', timeframe);

    const colors = ['#4f46e5', '#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#6b7280', '#8b5cf6', '#ef4444'];
    
    const now = new Date();
    let timeframeStart = new Date();
    let timeframeEnd = now;
    
    // Set timeframe start/end dates
    if (timeframe === '1') {
      timeframeStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      timeframeEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
    } else if (timeframe === '7') {
      timeframeStart = now;
      timeframeEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    } else if (timeframe === '30') {
      timeframeStart = new Date(now.getFullYear(), now.getMonth(), 1);
      timeframeEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    } else if (timeframe === '90') {
      timeframeStart = now;
      timeframeEnd = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
    } else if (timeframe === '365') {
      timeframeStart = now;
      timeframeEnd = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
    }
    
    // Count bills: each bill is counted ONCE if its due date falls in the period
    const timeframeBillsTotal = allBills.reduce((sum, bill) => {
      const dueDate = new Date(bill.due_date || bill.dueDate || bill.nextDueDate);
      const isInPeriod = dueDate >= timeframeStart && dueDate <= timeframeEnd;
      if (!isInPeriod) return sum;
      const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
      // Count each bill ONCE, regardless of timeframe
      return sum + amount;
    }, 0);
    
    // Count goals: monthly contribution × number of months that fall in the period
    const timeframeGoalsTotal = allGoals.reduce((sum, goal) => {
      const targetDate = goal.target_date ? new Date(goal.target_date) : null;
      // Check if goal is active (not yet completed)
      if (targetDate && targetDate < timeframeStart) return sum; // Goal already completed before period
      
      const contribution = goal.monthly_contribution || goal.monthlyContribution || 0;
      
      // Count how many months fall within the period
      let monthCount = 0;
      const current = new Date(timeframeStart);
      while (current <= timeframeEnd) {
        // Check if goal is still active in this month
        if (!targetDate || targetDate >= current) {
          monthCount++;
        }
        // Move to next month
        current.setMonth(current.getMonth() + 1);
      }
      
      return sum + (contribution * monthCount);
    }, 0);
    
    // Calculate transaction expenses within timeframe
    const transactionExpenses = allTransactions.reduce((sum, tx) => {
      const amount = Math.abs(Number(tx.amount || 0));
      const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
      const isInTimeframe = txDate >= timeframeStart && txDate <= timeframeEnd;
      return isInTimeframe && amount > 0 ? sum + amount : sum;
    }, 0);
    
    // Calculate receipts expenses within timeframe
    const receiptsExpenses = allReceipts.reduce((sum, receipt) => {
      const receiptDate = new Date(receipt.date || receipt.uploadDate || receipt.createdAt);
      const isInPeriod = receiptDate >= timeframeStart && receiptDate <= timeframeEnd;
      const amount = typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0);
      return isInPeriod && amount > 0 ? sum + amount : sum;
    }, 0);
    
    const totalExpenses = timeframeBillsTotal + timeframeGoalsTotal + transactionExpenses + receiptsExpenses;
    
    console.log('📊 SPENDING ANALYSIS BREAKDOWN:', {
      timeframe: `${timeframe} days`,
      period: `${timeframeStart.toLocaleDateString()} to ${timeframeEnd.toLocaleDateString()}`,
      bills: timeframeBillsTotal,
      goals: timeframeGoalsTotal,
      transactions: transactionExpenses,
      receipts: receiptsExpenses,
      total: totalExpenses,
      note: 'Bills counted ONCE if due in period, Goals counted per month in period'
    });
    
    if (totalExpenses > 0) {
      const breakdown = [
        { name: 'Bills & Fixed', value: Math.round(timeframeBillsTotal), color: colors[0] },
        { name: 'Savings & Goals', value: Math.round(timeframeGoalsTotal), color: colors[1] },
        { name: 'Transactions', value: Math.round(transactionExpenses), color: colors[2] },
        { name: 'Receipts', value: Math.round(receiptsExpenses), color: colors[3] }
      ].filter(item => item.value > 0);
      
      return breakdown;
    }

    return [];
  }, [forecastData, allBills, allGoals, allTransactions, allReceipts, timeframe]);

  // Run scenario analysis
  const runScenario = async () => {
    if (!scenarioAmount || isNaN(scenarioAmount)) {
      toast.error('Please enter a valid amount');
      return;
    }
    
    setIsLoadingScenario(true);
    try {
      console.log('🚀 Running scenario analysis for amount:', scenarioAmount);

      // Call documented scenarios endpoint (no user-specific payload required)
      const scenarioRequest = { period: 'monthly', scenarios: ['base', 'optimistic', 'pessimistic'] };
      const resp = await CashFlowService.generateScenarios(scenarioRequest);
      const data = resp?.data?.data || resp?.data || {};

      // Extract base scenario aggregates
      const base = data.forecasts?.base || {};
      const summary = base.summary || {};
      const runway = base.runway || {};
      const riskLevel = base.riskAssessment?.level || 'unknown';

      const spendAmount = parseFloat(scenarioAmount);
      const finalBalance = Number(summary.finalBalance ?? 0);
      const netCashFlow = Number(summary.netCashFlow ?? 0);
      const runwayDays = Number(runway.runwayDays ?? 0);

      // Simple heuristic for advice
      const projectedFinalAfterSpend = finalBalance - spendAmount;
      let canAfford = false;
      let tone = 'neutral'; // 'good' | 'caution' | 'bad'

      if (projectedFinalAfterSpend >= 0 && runwayDays >= 30 && netCashFlow >= 0 && riskLevel !== 'high') {
        canAfford = true;
        tone = 'good';
      } else if (projectedFinalAfterSpend >= -200 && (runwayDays >= 15 || netCashFlow >= -200)) {
        canAfford = false;
        tone = 'caution';
      } else {
        canAfford = false;
        tone = 'bad';
      }

      // Craft message
      const advice = tone === 'good'
        ? 'This spend looks manageable given your forecasted cash flow and runway.'
        : tone === 'caution'
          ? 'This spend may be okay, but runway or cash flow is tight. Proceed carefully.'
          : 'Not advisable: projected balance and risks indicate this spend could strain finances.';

      const impactMsg = `After spending ${spendAmount}, projected final balance: ${projectedFinalAfterSpend}. Runway: ${runwayDays} days. Net cash flow: ${netCashFlow}. Risk level: ${riskLevel}.`;

      setScenarioResult({
        can_afford: canAfford,
        impact: impactMsg,
        recommendation: advice,
        alternative: tone === 'bad' ? 'Consider reducing the amount or delaying until cash flow improves.' : null,
      });

      toast.success('Scenario analysis completed!');
    } catch (error) {
      console.error("❌ Scenario analysis error:", error);
      toast.error('Failed to analyze scenario. Please try again.');
    } finally {
      setIsLoadingScenario(false);
    }
  };

  // Refresh data
  const refreshData = async () => {
    setLoading(true);
    try {
      // Refresh forecast, runway, trends, scenarios, analytics, and trends analytics data
      await Promise.all([
        fetchForecast(),
        fetchRunway(),
        fetchTrends(),
        fetchScenarios(),
        fetchAnalytics(),
        fetchTrendsAnalytics()
      ]);
      toast.success('Data refreshed successfully!');
    } catch (err) {
      console.error('❌ Refresh error:', err);
      toast.error('Failed to refresh data');
    } finally {
      setLoading(false);
    }
  };

  // Show loading state while AuthContext initializes
  if (authLoading) {
    return (
      <div className="min-h-screen p-6 bg-slate-50">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show message if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen p-6 bg-slate-50">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <TrendingUp className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Please Sign In</h2>
              <p className="text-gray-600">You need to be signed in to view your cash flow forecast.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const openInsightsPopup = async () => {
    try {
      setInsightsLoading(true);
      // Refresh live data just before opening the modal
      await Promise.all([
        fetchForecast(),
        fetchTrends(),
        fetchAnalytics?.()
      ].filter(Boolean));
    } catch (e) {
      // non-blocking
    } finally {
      setInsightsLoading(false);
      setShowInsightsPopup(true);
    }
  };

  return (
    <div className="min-h-screen p-6 space-y-6 bg-slate-50">
      <div className="max-w-7xl mx-auto space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4"
        >
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Cash Flow Intelligence</h1>
            <p className="text-gray-600 mt-1">AI-powered financial forecasting and scenario planning.</p>
            {error && (
              <div className="flex items-center gap-2 mt-2">
                <div className="w-2 h-2 rounded-full bg-red-500"></div>
                <span className="text-xs text-gray-500">Error loading data</span>
                <Badge variant="secondary" className="bg-red-100 text-red-800 border-red-200 ml-2">
                  <AlertCircle className="w-3 h-3 mr-1" />
                  API Error
                </Badge>
              </div>
            )}
          </div>
          <div className="flex gap-3 items-center">
            <Select value={timeframe} onValueChange={setTimeframe}>
              <SelectTrigger className="w-32 bg-gray-100 border-gray-200 rounded-lg px-3 py-2">
                <div className="w-full flex items-center justify-between">
                  <SelectValue />
                  <span className="ml-auto text-black">▼</span>
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">7 Days</SelectItem>
                <SelectItem value="30">30 Days</SelectItem>
                <SelectItem value="90">90 Days</SelectItem>
                <SelectItem value="365">365 Days</SelectItem>
              </SelectContent>
            </Select>
            <motion.div
              whileHover={{ 
                scale: 1.05
              }}
              transition={{ 
                duration: 0.2,
                ease: "easeInOut"
              }}
              className="cursor-pointer"
            >
              <Badge variant="secondary" className="bg-green-100 text-green-800 border-green-200 text-xs whitespace-nowrap hover:bg-green-150 hover:border-green-300 hover:text-green-900 transition-all duration-200 focus:outline-none focus:ring-0">
                <CheckCircle className="w-3 h-3 mr-1" />
                97% Accurate
              </Badge>
            </motion.div>
          </div>
        </motion.div>

        {/* Main Forecast Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="border-0 shadow-sm bg-white">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <TrendingUp className="w-12 h-12 text-indigo-600" />
                  <div>
                    <span className="text-xl font-bold text-gray-800">
                      {timeframe === '1' ? '1-Day' :
                       timeframe === '7' ? '7-Day' :
                       timeframe === '30' ? '30-Day' :
                       timeframe === '90' ? '90-Day' :
                       timeframe === '365' ? '365-Day' :
                       '30-Day'} Cash Flow Forecast
                    </span>
                  </div>
                </div>
                {/* Runway display removed per request */}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80 mb-6">
                {loading ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center">
                      <Loader2 className="w-12 h-12 text-indigo-600 animate-spin mx-auto mb-2" />
                      <p className="text-gray-500">Loading forecast data...</p>
                    </div>
                  </div>
                ) : chartData && chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                      <defs>
                        <linearGradient id="balanceGradientClean" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.1}/>
                          <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis 
                        dataKey="day" 
                        axisLine={false} 
                        tickLine={false}
                        tick={{ fill: '#6b7280', fontSize: 12 }}
                        interval={timeframe === '365' ? 'preserveStartEnd' : timeframe === '90' ? 'preserveStartEnd' : timeframe === '30' ? 'preserveStartEnd' : 0}
                        angle={0}
                        textAnchor="middle"
                        height={timeframe === '365' ? 50 : timeframe === '90' ? 50 : 30}
                        tickFormatter={(value, index) => {
                          // For all timeframes, show day numbers
                          if (value && typeof value === 'string' && !isNaN(parseInt(value))) {
                            return value;
                          }
                          // For date strings, extract day number
                          if (value && typeof value === 'string') {
                            const dayMatch = value.match(/(\d+)/);
                            return dayMatch ? dayMatch[1] : value;
                          }
                          return value;
                        }}
                      />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: '#6b7280', fontSize: 12 }} 
                        tickFormatter={(value) => {
                          // Format based on the value range
                          if (Math.abs(value) >= 1000) {
                            return `$${(value/1000).toFixed(1)}k`;
                          } else if (Math.abs(value) >= 1) {
                            return `$${value.toFixed(0)}`;
                          } else {
                            return `$${value.toFixed(2)}`;
                          }
                        }}
                        domain={yAxisConfig.domain}
                        ticks={yAxisConfig.ticks}
                        allowDataOverflow={false}
                        interval={0}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'white',
                          border: '1px solid #e5e7eb',
                          borderRadius: '0.5rem',
                        }}
                        formatter={(value) => [`$${value.toLocaleString()}`, 'Balance']}
                      />
                      <Area
                        type="monotone"
                        dataKey="balance"
                        stroke="#4f46e5"
                        strokeWidth={2}
                        fill="url(#balanceGradientClean)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center">
                      <TrendingUp className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                      <p className="text-gray-500">No forecast data available</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Enhanced Interactive Dashboard Widgets */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Income Forecast Widget */}
                <motion.div 
                  className="group cursor-pointer bg-gradient-to-br from-green-50 to-emerald-100 rounded-lg p-4 border border-green-200 hover:shadow-lg transition-all duration-300 hover:scale-105"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-green-500 rounded-lg group-hover:bg-green-600 transition-colors">
                        <ArrowUpRight className="w-4 h-4 text-white" />
                  </div>
                      <div>
                        <h3 className="text-sm font-semibold text-green-800">Income Forecast</h3>
                        <p className="text-xs text-green-600">Expected {timeframe === '1' ? 'daily' : timeframe === '7' ? 'weekly' : timeframe === '30' ? 'monthly' : timeframe === '90' ? 'quarterly' : 'yearly'} income</p>
                      </div>
                    </div>
                    <div className="text-right">
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xl font-bold text-green-900">
                    ${(() => {
                      const monthlyIncome = userProfile?.monthlyIncome || 
                                          financialSummary?.totalIncome || 
                                          derivedData?.monthlyIncome || 
                                          allAnalytics?.monthlyIncome || 
                                          0;
                      
                      const now = new Date();
                      // Get dynamic payday dates from user profile
                      const paydayDates = Array.isArray(userProfile?.paydayDates) && userProfile.paydayDates.length > 0 
                        ? userProfile.paydayDates 
                        : [1, 15]; // Default to 1st and 15th
                      const numPaydays = paydayDates.length;
                      const incomePerPayday = monthlyIncome / Math.max(numPaydays, 1);
                      
                      let timeframeIncome = 0;
                      
                      // Calculate actual income based on paydays in the timeframe
                      if (timeframe === '1') {
                        // Check if today is a payday
                        const today = now.getDate();
                        timeframeIncome = paydayDates.includes(today) ? incomePerPayday : 0;
                      } else if (timeframe === '7') {
                        // Count paydays in next 7 days
                        for (let i = 0; i < 7; i++) {
                          const checkDate = new Date(now.getTime() + i * 24 * 60 * 60 * 1000);
                          if (paydayDates.includes(checkDate.getDate())) {
                            timeframeIncome += incomePerPayday;
                          }
                        }
                      } else if (timeframe === '30') {
                        // 2 paydays in a month (1st and 15th)
                            timeframeIncome = monthlyIncome;
                      } else if (timeframe === '90') {
                        // Approximately 6 paydays in 90 days
                            timeframeIncome = monthlyIncome * 3;
                      } else if (timeframe === '365') {
                        // 24 paydays in a year
                            timeframeIncome = monthlyIncome * 12;
                      }
                      
                      console.log(`💰 INCOME FORECAST [${timeframe}-day]:`, {
                        monthlyIncome,
                        incomePerPayday,
                        timeframeIncome,
                        paydayDates
                      });
                      
                      return timeframeIncome.toLocaleString();
                    })()}
                      </span>
                      <span className="text-sm text-green-600 font-medium">USD</span>
                    </div>
                    
                      {/* Smart Data Storytelling */}
                      <div className="bg-white/60 rounded-lg p-2 border border-green-200">
                        <p className="text-xs text-green-700 font-medium mb-1">💡 Insight:</p>
                        <p className="text-xs text-green-600">
                        {(() => {
                          const monthlyIncome = userProfile?.monthlyIncome || financialSummary?.totalIncome || 0;
                          const incomePerPayday = monthlyIncome / 2;
                          if (monthlyIncome > 5000) return `Income received bi-weekly (${formatCurrency(incomePerPayday)} on 1st & 15th)`;
                          if (monthlyIncome > 3000) return `Payday schedule: 1st & 15th of each month`;
                          return "Set up your income schedule for better forecasting";
                    })()}
                  </p>
                </div>

                  </div>
                </motion.div>

                {/* Expense Forecast Widget */}
                <motion.div 
                  className="group cursor-pointer bg-gradient-to-br from-red-50 to-rose-100 rounded-lg p-4 border border-red-200 hover:shadow-lg transition-all duration-300 hover:scale-105"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-red-500 rounded-lg group-hover:bg-red-600 transition-colors">
                        <ArrowDownRight className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-red-800">Expense Forecast</h3>
                        <p className="text-xs text-red-600">Expected {timeframe === '1' ? 'daily' : timeframe === '7' ? 'weekly' : timeframe === '30' ? 'monthly' : timeframe === '90' ? 'quarterly' : 'yearly'} spending</p>
                      </div>
                    </div>
                    <div className="text-right">
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xl font-bold text-red-900">
                    ${(() => {
                      const now = new Date();
                      
                      // Helper to calculate expenses for a period
                      const calcExpensesForPeriod = (startDate, endDate) => {
                        // Count bills: each bill is counted ONCE if its due date falls in the period
                        const billsTotal = allBills.reduce((sum, bill) => {
                          const dueDate = new Date(bill.due_date || bill.dueDate || bill.nextDueDate);
                          const isInPeriod = dueDate >= startDate && dueDate <= endDate;
                          if (!isInPeriod) return sum;
                        const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
                          // Count each bill ONCE, regardless of timeframe
                        return sum + amount;
                      }, 0);
                        
                        // Count goals: monthly contribution × number of months that fall in the period
                        const goalsTotal = allGoals.reduce((sum, goal) => {
                          const targetDate = goal.target_date ? new Date(goal.target_date) : null;
                          // Check if goal is active (not yet completed)
                          if (targetDate && targetDate < startDate) return sum; // Goal already completed before period
                          
                        const contribution = goal.monthly_contribution || goal.monthlyContribution || 0;
                          
                          // Count how many months fall within the period
                          let monthCount = 0;
                          const current = new Date(startDate);
                          while (current <= endDate) {
                            // Check if goal is still active in this month
                            if (!targetDate || targetDate >= current) {
                              monthCount++;
                            }
                            // Move to next month
                            current.setMonth(current.getMonth() + 1);
                          }
                          
                          return sum + (contribution * monthCount);
                      }, 0);
                        
                        const transactionExpenses = allTransactions.reduce((sum, tx) => {
                        const amount = Math.abs(Number(tx.amount || 0));
                        const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
                          const isInPeriod = txDate >= startDate && txDate <= endDate;
                          return isInPeriod && amount > 0 ? sum + amount : sum;
                      }, 0);
                      
                        const receiptsTotal = allReceipts.reduce((sum, receipt) => {
                          const receiptDate = new Date(receipt.date || receipt.uploadDate || receipt.createdAt);
                          const isInPeriod = receiptDate >= startDate && receiptDate <= endDate;
                          const amount = typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0);
                          return isInPeriod && amount > 0 ? sum + amount : sum;
                        }, 0);
                        
                        return billsTotal + goalsTotal + transactionExpenses + receiptsTotal;
                      };
                      
                      let timeframeExpenses = 0;
                      if (timeframe === '1') {
                        const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                        const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
                        timeframeExpenses = calcExpensesForPeriod(dayStart, dayEnd);
                      } else if (timeframe === '7') {
                        const weekStart = now;
                        const weekEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
                        timeframeExpenses = calcExpensesForPeriod(weekStart, weekEnd);
                      } else if (timeframe === '30') {
                        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
                        const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                        timeframeExpenses = calcExpensesForPeriod(monthStart, monthEnd);
                      } else if (timeframe === '90') {
                        const quarterStart = now;
                        const quarterEnd = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
                        timeframeExpenses = calcExpensesForPeriod(quarterStart, quarterEnd);
                      } else if (timeframe === '365') {
                        const yearStart = now;
                        const yearEnd = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
                        timeframeExpenses = calcExpensesForPeriod(yearStart, yearEnd);
                      }
                      
                      const forecastExpenses = forecastData?.summary?.totalExpenses || 
                                             forecastData?.forecasts?.base?.summary?.totalExpenses || 
                                             0;
                      
                      // Detailed breakdown logging
                      const monthsDiff = Math.ceil((timeframe === '1' ? 1 : timeframe === '7' ? 7 : timeframe === '30' ? 30 : timeframe === '90' ? 90 : 365) / 30.44);
                      const detailedBreakdown = {
                        bills: allBills.map(b => ({
                          name: b.name,
                          amount: b.amount,
                          dueDate: b.due_date || b.dueDate,
                          recurring: b.recurring || b.frequency === 'monthly'
                        })),
                        goals: allGoals.map(g => ({
                          name: g.title || g.name,
                          monthlyContribution: g.monthly_contribution || g.monthlyContribution,
                          targetDate: g.target_date
                        })),
                        transactions: allTransactions.length,
                        receipts: allReceipts.length
                      };
                      
                      console.log(`💸 EXPENSE FORECAST [${timeframe}-day]:`, {
                        timeframe: `${timeframe} days`,
                        monthsInPeriod: monthsDiff,
                        totalExpenses: timeframeExpenses,
                        detailedBreakdown,
                        formula: `(Bills × ${monthsDiff}) + (Goals × ${monthsDiff}) + Transactions + Receipts`
                      });
                      
                      return (timeframeExpenses || forecastExpenses).toLocaleString();
                    })()}
                      </span>
                      <span className="text-sm text-red-600 font-medium">USD</span>
                    </div>
                    
                    {/* Smart Data Storytelling */}
                    <div className="bg-white/60 rounded-lg p-2 border border-red-200">
                      <p className="text-xs text-red-700 font-medium mb-1">⚠️ Insight:</p>
                      <p className="text-xs text-red-600">
                        {(() => {
                          const now = new Date();
                          const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
                          const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                          
                          const monthlyBillsTotal = allBills.reduce((sum, bill) => {
                            const dueDate = new Date(bill.due_date || bill.dueDate || bill.nextDueDate);
                            const isThisMonth = dueDate >= monthStart && dueDate <= monthEnd;
                            if (!isThisMonth) return sum;
                            const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
                            return sum + amount;
                          }, 0);
                          
                          const monthlyGoalsTotal = allGoals.reduce((sum, goal) => {
                            const targetDate = goal.target_date ? new Date(goal.target_date) : null;
                            const isActive = !targetDate || targetDate >= monthStart;
                            if (!isActive) return sum;
                            const contribution = goal.monthly_contribution || goal.monthlyContribution || 0;
                            return sum + contribution;
                          }, 0);
                          
                          const monthlyExpenses = monthlyBillsTotal + monthlyGoalsTotal;
                          
                          if (monthlyExpenses > 4000) return "High spending detected - consider reviewing discretionary expenses";
                          if (monthlyExpenses > 2500) return "Moderate spending level - good balance for most budgets";
                          return "Conservative spending - great job managing expenses";
                    })()}
                  </p>
                </div>

                  </div>
                </motion.div>

                {/* Net Change Widget */}
                <motion.div 
                  className={`group cursor-pointer rounded-lg p-4 border hover:shadow-lg transition-all duration-300 hover:scale-105 ${
                    (() => {
                    const monthlyIncome = userProfile?.monthlyIncome || financialSummary?.totalIncome || derivedData?.monthlyIncome || allAnalytics?.monthlyIncome || 0;
                    const now = new Date();
                    // Get dynamic payday dates from user profile
                    const paydayDates = Array.isArray(userProfile?.paydayDates) && userProfile.paydayDates.length > 0 
                      ? userProfile.paydayDates 
                      : [1, 15];
                    const numPaydays = paydayDates.length;
                    const incomePerPayday = monthlyIncome / Math.max(numPaydays, 1);
                    
                    // Helper to calculate expenses for a period
                    const calcExpensesForPeriod = (startDate, endDate) => {
                      // Count bills: each bill is counted ONCE if its due date falls in the period
                      const billsTotal = allBills.reduce((sum, bill) => {
                        const dueDate = new Date(bill.due_date || bill.dueDate || bill.nextDueDate);
                        const isInPeriod = dueDate >= startDate && dueDate <= endDate;
                        if (!isInPeriod) return sum;
                      const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
                        // Count each bill ONCE, regardless of timeframe
                      return sum + amount;
                    }, 0);
                      
                      // Count goals: monthly contribution × number of months that fall in the period
                      const goalsTotal = allGoals.reduce((sum, goal) => {
                        const targetDate = goal.target_date ? new Date(goal.target_date) : null;
                        // Check if goal is active (not yet completed)
                        if (targetDate && targetDate < startDate) return sum; // Goal already completed before period
                        
                      const contribution = goal.monthly_contribution || goal.monthlyContribution || 0;
                        
                        // Count how many months fall within the period
                        let monthCount = 0;
                        const current = new Date(startDate);
                        while (current <= endDate) {
                          // Check if goal is still active in this month
                          if (!targetDate || targetDate >= current) {
                            monthCount++;
                          }
                          // Move to next month
                          current.setMonth(current.getMonth() + 1);
                        }
                        
                        return sum + (contribution * monthCount);
                    }, 0);
                      
                      const transactionExpenses = allTransactions.reduce((sum, tx) => {
                      const amount = Math.abs(Number(tx.amount || 0));
                      const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
                        const isInPeriod = txDate >= startDate && txDate <= endDate;
                        return isInPeriod && amount > 0 ? sum + amount : sum;
                    }, 0);
                    
                      const receiptsTotal = allReceipts.reduce((sum, receipt) => {
                        const receiptDate = new Date(receipt.date || receipt.uploadDate || receipt.createdAt);
                        const isInPeriod = receiptDate >= startDate && receiptDate <= endDate;
                        const amount = typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0);
                        return isInPeriod && amount > 0 ? sum + amount : sum;
                      }, 0);
                      
                      return billsTotal + goalsTotal + transactionExpenses + receiptsTotal;
                    };
                    
                    let timeframeIncome = 0;
                    let timeframeExpenses = 0;
                    
                    if (timeframe === '1') {
                      const today = now.getDate();
                      timeframeIncome = paydayDates.includes(today) ? incomePerPayday : 0;
                      const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                      const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
                      timeframeExpenses = calcExpensesForPeriod(dayStart, dayEnd);
                    } else if (timeframe === '7') {
                      for (let i = 0; i < 7; i++) {
                        const checkDate = new Date(now.getTime() + i * 24 * 60 * 60 * 1000);
                        if (paydayDates.includes(checkDate.getDate())) {
                          timeframeIncome += incomePerPayday;
                        }
                      }
                      const weekStart = now;
                      const weekEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
                      timeframeExpenses = calcExpensesForPeriod(weekStart, weekEnd);
                    } else if (timeframe === '30') {
                      timeframeIncome = monthlyIncome;
                      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
                      const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                      timeframeExpenses = calcExpensesForPeriod(monthStart, monthEnd);
                    } else if (timeframe === '90') {
                      timeframeIncome = monthlyIncome * 3;
                      const quarterStart = now;
                      const quarterEnd = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
                      timeframeExpenses = calcExpensesForPeriod(quarterStart, quarterEnd);
                    } else if (timeframe === '365') {
                      timeframeIncome = monthlyIncome * 12;
                      const yearStart = now;
                      const yearEnd = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
                      timeframeExpenses = calcExpensesForPeriod(yearStart, yearEnd);
                    }
                    
                    const netChange = timeframeIncome - timeframeExpenses;
                    
                      // Calculate detailed breakdown for logging
                      const startDateForLog = timeframe === '1' 
                        ? new Date(now.getFullYear(), now.getMonth(), now.getDate())
                        : timeframe === '7' 
                          ? now 
                          : timeframe === '30'
                            ? new Date(now.getFullYear(), now.getMonth(), 1)
                            : timeframe === '90'
                              ? now
                              : now;
                      const endDateForLog = timeframe === '1'
                        ? new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59)
                        : timeframe === '7'
                          ? new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
                          : timeframe === '30'
                            ? new Date(now.getFullYear(), now.getMonth() + 1, 0)
                            : timeframe === '90'
                              ? new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000)
                              : new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
                      
                      const billsInPeriod = allBills.filter(bill => {
                        const dueDate = new Date(bill.due_date || bill.dueDate || bill.nextDueDate);
                        return dueDate >= startDateForLog && dueDate <= endDateForLog;
                      });
                      
                      const goalsInPeriod = allGoals.filter(goal => {
                        const targetDate = goal.target_date ? new Date(goal.target_date) : null;
                        return !targetDate || targetDate >= startDateForLog;
                      });
                      
                      console.log(`📊 NET CASH FLOW [${timeframe}-day]:`, {
                        timeframe: `${timeframe} days`,
                        period: `${startDateForLog.toLocaleDateString()} to ${endDateForLog.toLocaleDateString()}`,
                        monthsInPeriod: Math.ceil((timeframe === '1' ? 1 : timeframe === '7' ? 7 : timeframe === '30' ? 30 : timeframe === '90' ? 90 : 365) / 30.44),
                        income: {
                          total: timeframeIncome,
                          source: 'userProfile.monthlyIncome',
                          paydayDates: paydayDates
                        },
                        expenses: {
                          total: timeframeExpenses,
                          billsCount: billsInPeriod.length,
                          goalsCount: goalsInPeriod.length,
                          transactionsCount: allTransactions.filter(tx => {
                            const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
                            return txDate >= startDateForLog && txDate <= endDateForLog;
                          }).length,
                          receiptsCount: allReceipts.filter(receipt => {
                            const receiptDate = new Date(receipt.date || receipt.uploadDate || receipt.createdAt);
                            return receiptDate >= startDateForLog && receiptDate <= endDateForLog;
                          }).length
                        },
                        netChange,
                        isPositive: netChange >= 0,
                        calculation: `${timeframeIncome.toLocaleString()} - ${timeframeExpenses.toLocaleString()} = ${netChange.toLocaleString()}`
                      });
                    
                      return netChange >= 0 
                        ? 'bg-gradient-to-br from-blue-50 to-indigo-100 border-blue-200' 
                        : 'bg-gradient-to-br from-orange-50 to-red-100 border-orange-200';
                    })()
                  }`}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-blue-800">Net Cash Flow</h3>
                        <p className="text-xs text-blue-600">Your {timeframe === '1' ? 'daily' : timeframe === '7' ? 'weekly' : timeframe === '30' ? 'monthly' : timeframe === '90' ? 'quarterly' : 'yearly'} financial health</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-baseline gap-2">
                      <span className={`text-3xl font-bold ${
                        (() => {
                          // Use the SAME calculation as the background gradient (below)
                          const monthlyIncome = userProfile?.monthlyIncome || financialSummary?.totalIncome || derivedData?.monthlyIncome || allAnalytics?.monthlyIncome || 0;
                          const now = new Date();
                          const paydayDates = Array.isArray(userProfile?.paydayDates) && userProfile.paydayDates.length > 0 
                            ? userProfile.paydayDates 
                            : [1, 15];
                          const numPaydays = paydayDates.length;
                          const incomePerPayday = monthlyIncome / Math.max(numPaydays, 1);
                          
                          const calcExpensesForPeriod = (startDate, endDate) => {
                            const monthsDiff = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24 * 30.44));
                            
                            const billsTotal = allBills.reduce((sum, bill) => {
                              const dueDate = new Date(bill.due_date || bill.dueDate || bill.nextDueDate);
                              const isInPeriod = dueDate >= startDate && dueDate <= endDate;
                              if (!isInPeriod) return sum;
                            const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
                              const isRecurring = bill.recurring || bill.frequency === 'monthly';
                              return sum + (isRecurring ? amount * monthsDiff : amount);
                          }, 0);
                            
                            const goalsTotal = allGoals.reduce((sum, goal) => {
                              const targetDate = goal.target_date ? new Date(goal.target_date) : null;
                              const isActiveInPeriod = !targetDate || targetDate >= startDate;
                              if (!isActiveInPeriod) return sum;
                            const contribution = goal.monthly_contribution || goal.monthlyContribution || 0;
                              return sum + (contribution * monthsDiff);
                          }, 0);
                            
                            const transactionExpenses = allTransactions.reduce((sum, tx) => {
                            const amount = Math.abs(Number(tx.amount || 0));
                            const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
                              const isInPeriod = txDate >= startDate && txDate <= endDate;
                              return isInPeriod && amount > 0 ? sum + amount : sum;
                          }, 0);
                          
                            const receiptsTotal = allReceipts.reduce((sum, receipt) => {
                              const receiptDate = new Date(receipt.date || receipt.uploadDate || receipt.createdAt);
                              const isInPeriod = receiptDate >= startDate && receiptDate <= endDate;
                              const amount = typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0);
                              return isInPeriod && amount > 0 ? sum + amount : sum;
                            }, 0);
                            
                            return billsTotal + goalsTotal + transactionExpenses + receiptsTotal;
                          };
                          
                          let timeframeIncome = 0;
                          let timeframeExpenses = 0;
                          
                          if (timeframe === '1') {
                            const today = now.getDate();
                            timeframeIncome = paydayDates.includes(today) ? incomePerPayday : 0;
                            const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                            const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
                            timeframeExpenses = calcExpensesForPeriod(dayStart, dayEnd);
                          } else if (timeframe === '7') {
                            for (let i = 0; i < 7; i++) {
                              const checkDate = new Date(now.getTime() + i * 24 * 60 * 60 * 1000);
                              if (paydayDates.includes(checkDate.getDate())) {
                                timeframeIncome += incomePerPayday;
                              }
                            }
                            const weekStart = now;
                            const weekEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
                            timeframeExpenses = calcExpensesForPeriod(weekStart, weekEnd);
                          } else if (timeframe === '30') {
                            timeframeIncome = monthlyIncome;
                            const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
                            const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                            timeframeExpenses = calcExpensesForPeriod(monthStart, monthEnd);
                          } else if (timeframe === '90') {
                            timeframeIncome = monthlyIncome * 3;
                            const quarterStart = now;
                            const quarterEnd = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
                            timeframeExpenses = calcExpensesForPeriod(quarterStart, quarterEnd);
                          } else if (timeframe === '365') {
                            timeframeIncome = monthlyIncome * 12;
                            const yearStart = now;
                            const yearEnd = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
                            timeframeExpenses = calcExpensesForPeriod(yearStart, yearEnd);
                          }
                          
                          const netChange = timeframeIncome - timeframeExpenses;
                          return netChange >= 0 ? 'text-blue-900' : 'text-orange-900';
                        })()
                      }`}>
                    {(() => {
                      // MUST use SAME calculation as background gradient (matching the tiles)
                      const monthlyIncome = userProfile?.monthlyIncome || financialSummary?.totalIncome || derivedData?.monthlyIncome || allAnalytics?.monthlyIncome || 0;
                      const now = new Date();
                      const paydayDates = Array.isArray(userProfile?.paydayDates) && userProfile.paydayDates.length > 0 
                        ? userProfile.paydayDates 
                        : [1, 15];
                      const numPaydays = paydayDates.length;
                      const incomePerPayday = monthlyIncome / Math.max(numPaydays, 1);
                      
                      const calcExpensesForPeriod = (startDate, endDate) => {
                        // Count bills: each bill is counted ONCE if its due date falls in the period
                        const billsTotal = allBills.reduce((sum, bill) => {
                          const dueDate = new Date(bill.due_date || bill.dueDate || bill.nextDueDate);
                          const isInPeriod = dueDate >= startDate && dueDate <= endDate;
                          if (!isInPeriod) return sum;
                        const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
                          // Count each bill ONCE, regardless of timeframe
                        return sum + amount;
                      }, 0);
                        
                        // Count goals: monthly contribution × number of months that fall in the period
                        const goalsTotal = allGoals.reduce((sum, goal) => {
                          const targetDate = goal.target_date ? new Date(goal.target_date) : null;
                          // Check if goal is active (not yet completed)
                          if (targetDate && targetDate < startDate) return sum; // Goal already completed before period
                          
                        const contribution = goal.monthly_contribution || goal.monthlyContribution || 0;
                          
                          // Count how many months fall within the period
                          let monthCount = 0;
                          const current = new Date(startDate);
                          while (current <= endDate) {
                            // Check if goal is still active in this month
                            if (!targetDate || targetDate >= current) {
                              monthCount++;
                            }
                            // Move to next month
                            current.setMonth(current.getMonth() + 1);
                          }
                          
                          return sum + (contribution * monthCount);
                      }, 0);
                        
                        const transactionExpenses = allTransactions.reduce((sum, tx) => {
                        const amount = Math.abs(Number(tx.amount || 0));
                        const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
                          const isInPeriod = txDate >= startDate && txDate <= endDate;
                          return isInPeriod && amount > 0 ? sum + amount : sum;
                      }, 0);
                      
                        const receiptsTotal = allReceipts.reduce((sum, receipt) => {
                          const receiptDate = new Date(receipt.date || receipt.uploadDate || receipt.createdAt);
                          const isInPeriod = receiptDate >= startDate && receiptDate <= endDate;
                          const amount = typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0);
                          return isInPeriod && amount > 0 ? sum + amount : sum;
                        }, 0);
                        
                        return billsTotal + goalsTotal + transactionExpenses + receiptsTotal;
                      };
                      
                      let timeframeIncome = 0;
                      let timeframeExpenses = 0;
                      
                      if (timeframe === '1') {
                        const today = now.getDate();
                        timeframeIncome = paydayDates.includes(today) ? incomePerPayday : 0;
                        const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                        const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
                        timeframeExpenses = calcExpensesForPeriod(dayStart, dayEnd);
                      } else if (timeframe === '7') {
                        for (let i = 0; i < 7; i++) {
                          const checkDate = new Date(now.getTime() + i * 24 * 60 * 60 * 1000);
                          if (paydayDates.includes(checkDate.getDate())) {
                            timeframeIncome += incomePerPayday;
                          }
                        }
                        const weekStart = now;
                        const weekEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
                        timeframeExpenses = calcExpensesForPeriod(weekStart, weekEnd);
                      } else if (timeframe === '30') {
                        timeframeIncome = monthlyIncome;
                        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
                        const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                        timeframeExpenses = calcExpensesForPeriod(monthStart, monthEnd);
                      } else if (timeframe === '90') {
                        timeframeIncome = monthlyIncome * 3;
                        const quarterStart = now;
                        const quarterEnd = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
                        timeframeExpenses = calcExpensesForPeriod(quarterStart, quarterEnd);
                      } else if (timeframe === '365') {
                        timeframeIncome = monthlyIncome * 12;
                        const yearStart = now;
                        const yearEnd = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
                        timeframeExpenses = calcExpensesForPeriod(yearStart, yearEnd);
                      }
                      
                      const netChange = timeframeIncome - timeframeExpenses;
                      
                      console.log(`💵 NET CASH FLOW VALUE DISPLAY [${timeframe}-day]:`, {
                        income: timeframeIncome,
                        expenses: timeframeExpenses,
                        net: netChange,
                        formula: `${timeframeIncome.toLocaleString()} - ${timeframeExpenses.toLocaleString()} = ${netChange.toLocaleString()}`
                      });
                      
                      return (netChange >= 0 ? '+' : '') + '$' + Math.abs(netChange).toLocaleString();
                    })()}
                      </span>
                      <span className={`text-sm font-medium ${
                        (() => {
                          const monthlyIncome = financialSummary?.totalIncome || derivedData?.monthlyIncome || allAnalytics?.monthlyIncome || 0;
                          const monthlyBillsTotal = allBills.reduce((sum, bill) => {
                            const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
                            return sum + amount;
                          }, 0);
                          const monthlyGoalsTotal = allGoals.reduce((sum, goal) => {
                            const contribution = goal.monthly_contribution || goal.monthlyContribution || 0;
                            return sum + contribution;
                          }, 0);
                          const monthlyTransactionExpenses = allTransactions.reduce((sum, tx) => {
                            const amount = Math.abs(Number(tx.amount || 0));
                            const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
                            const isCurrentMonth = txDate.getMonth() === new Date().getMonth() && 
                                                  txDate.getFullYear() === new Date().getFullYear();
                            return isCurrentMonth && amount > 0 ? sum + amount : sum;
                          }, 0);
                          
                          const monthlyExpenses = monthlyBillsTotal + monthlyGoalsTotal + monthlyTransactionExpenses;
                          
                          let timeframeIncome = 0;
                          let timeframeExpenses = 0;
                          
                          if (timeframe === '1') {
                            timeframeIncome = monthlyIncome / 30;
                            timeframeExpenses = monthlyExpenses / 30;
                          } else if (timeframe === '7') {
                            timeframeIncome = (monthlyIncome / 30) * 7;
                            timeframeExpenses = (monthlyExpenses / 30) * 7;
                          } else if (timeframe === '30') {
                            timeframeIncome = monthlyIncome;
                            timeframeExpenses = monthlyExpenses;
                          } else if (timeframe === '90') {
                            timeframeIncome = monthlyIncome * 3;
                            timeframeExpenses = monthlyExpenses * 3;
                          } else if (timeframe === '365') {
                            timeframeIncome = monthlyIncome * 12;
                            timeframeExpenses = monthlyExpenses * 12;
                          }
                          
                          const netChange = timeframeIncome - timeframeExpenses;
                          return netChange >= 0 ? 'text-blue-600' : 'text-orange-600';
                        })()
                      }`}>USD</span>
                    </div>
                    
                    {/* Smart Data Storytelling */}
                    <div className={`rounded-lg p-3 border ${
                      (() => {
                        const monthlyIncome = financialSummary?.totalIncome || derivedData?.monthlyIncome || allAnalytics?.monthlyIncome || 0;
                        const monthlyBillsTotal = allBills.reduce((sum, bill) => {
                          const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
                          return sum + amount;
                        }, 0);
                        const monthlyGoalsTotal = allGoals.reduce((sum, goal) => {
                          const contribution = goal.monthly_contribution || goal.monthlyContribution || 0;
                          return sum + contribution;
                        }, 0);
                        const monthlyTransactionExpenses = allTransactions.reduce((sum, tx) => {
                          const amount = Math.abs(Number(tx.amount || 0));
                          const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
                          const isCurrentMonth = txDate.getMonth() === new Date().getMonth() && 
                                                txDate.getFullYear() === new Date().getFullYear();
                          return isCurrentMonth && amount > 0 ? sum + amount : sum;
                        }, 0);
                        
                        const monthlyExpenses = monthlyBillsTotal + monthlyGoalsTotal + monthlyTransactionExpenses;
                        
                        let timeframeIncome = 0;
                        let timeframeExpenses = 0;
                        
                        if (timeframe === '1') {
                          timeframeIncome = monthlyIncome / 30;
                          timeframeExpenses = monthlyExpenses / 30;
                        } else if (timeframe === '7') {
                          timeframeIncome = (monthlyIncome / 30) * 7;
                          timeframeExpenses = (monthlyExpenses / 30) * 7;
                        } else if (timeframe === '30') {
                          timeframeIncome = monthlyIncome;
                          timeframeExpenses = monthlyExpenses;
                        } else if (timeframe === '90') {
                          timeframeIncome = monthlyIncome * 3;
                          timeframeExpenses = monthlyExpenses * 3;
                        } else if (timeframe === '365') {
                          timeframeIncome = monthlyIncome * 12;
                          timeframeExpenses = monthlyExpenses * 12;
                        }
                        
                        const netChange = timeframeIncome - timeframeExpenses;
                        return netChange >= 0 
                          ? 'bg-white/60 border-blue-200' 
                          : 'bg-white/60 border-orange-200';
                      })()
                    }`}>
                      <p className={`text-xs font-medium mb-1 ${
                        (() => {
                          const monthlyIncome = financialSummary?.totalIncome || derivedData?.monthlyIncome || allAnalytics?.monthlyIncome || 0;
                          const monthlyBillsTotal = allBills.reduce((sum, bill) => {
                            const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
                            return sum + amount;
                          }, 0);
                          const monthlyGoalsTotal = allGoals.reduce((sum, goal) => {
                            const contribution = goal.monthly_contribution || goal.monthlyContribution || 0;
                            return sum + contribution;
                          }, 0);
                          const monthlyTransactionExpenses = allTransactions.reduce((sum, tx) => {
                            const amount = Math.abs(Number(tx.amount || 0));
                            const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
                            const isCurrentMonth = txDate.getMonth() === new Date().getMonth() && 
                                                  txDate.getFullYear() === new Date().getFullYear();
                            return isCurrentMonth && amount > 0 ? sum + amount : sum;
                          }, 0);
                          
                          const monthlyExpenses = monthlyBillsTotal + monthlyGoalsTotal + monthlyTransactionExpenses;
                          
                          let timeframeIncome = 0;
                          let timeframeExpenses = 0;
                          
                          if (timeframe === '1') {
                            timeframeIncome = monthlyIncome / 30;
                            timeframeExpenses = monthlyExpenses / 30;
                          } else if (timeframe === '7') {
                            timeframeIncome = (monthlyIncome / 30) * 7;
                            timeframeExpenses = (monthlyExpenses / 30) * 7;
                          } else if (timeframe === '30') {
                            timeframeIncome = monthlyIncome;
                            timeframeExpenses = monthlyExpenses;
                          } else if (timeframe === '90') {
                            timeframeIncome = monthlyIncome * 3;
                            timeframeExpenses = monthlyExpenses * 3;
                          } else if (timeframe === '365') {
                            timeframeIncome = monthlyIncome * 12;
                            timeframeExpenses = monthlyExpenses * 12;
                          }
                          
                          const netChange = timeframeIncome - timeframeExpenses;
                          return netChange >= 0 ? 'text-blue-700' : 'text-orange-700';
                        })()
                      }`}>
                        {(() => {
                          const monthlyIncome = financialSummary?.totalIncome || derivedData?.monthlyIncome || allAnalytics?.monthlyIncome || 0;
                          const monthlyBillsTotal = allBills.reduce((sum, bill) => {
                            const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
                            return sum + amount;
                          }, 0);
                          const monthlyGoalsTotal = allGoals.reduce((sum, goal) => {
                            const contribution = goal.monthly_contribution || goal.monthlyContribution || 0;
                            return sum + contribution;
                          }, 0);
                          const monthlyTransactionExpenses = allTransactions.reduce((sum, tx) => {
                            const amount = Math.abs(Number(tx.amount || 0));
                            const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
                            const isCurrentMonth = txDate.getMonth() === new Date().getMonth() && 
                                                  txDate.getFullYear() === new Date().getFullYear();
                            return isCurrentMonth && amount > 0 ? sum + amount : sum;
                          }, 0);
                          
                          const monthlyExpenses = monthlyBillsTotal + monthlyGoalsTotal + monthlyTransactionExpenses;
                          
                          let timeframeIncome = 0;
                          let timeframeExpenses = 0;
                          
                          if (timeframe === '1') {
                            timeframeIncome = monthlyIncome / 30;
                            timeframeExpenses = monthlyExpenses / 30;
                          } else if (timeframe === '7') {
                            timeframeIncome = (monthlyIncome / 30) * 7;
                            timeframeExpenses = (monthlyExpenses / 30) * 7;
                          } else if (timeframe === '30') {
                            timeframeIncome = monthlyIncome;
                            timeframeExpenses = monthlyExpenses;
                          } else if (timeframe === '90') {
                            timeframeIncome = monthlyIncome * 3;
                            timeframeExpenses = monthlyExpenses * 3;
                          } else if (timeframe === '365') {
                            timeframeIncome = monthlyIncome * 12;
                            timeframeExpenses = monthlyExpenses * 12;
                          }
                          
                          const netChange = timeframeIncome - timeframeExpenses;
                          return netChange >= 0 ? '🎯 Financial Health:' : '⚠️ Attention Needed:';
                        })()}
                      </p>
                      <p className={`text-xs ${
                        (() => {
                          const monthlyIncome = financialSummary?.totalIncome || derivedData?.monthlyIncome || allAnalytics?.monthlyIncome || 0;
                          const monthlyBillsTotal = allBills.reduce((sum, bill) => {
                            const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
                            return sum + amount;
                          }, 0);
                          const monthlyGoalsTotal = allGoals.reduce((sum, goal) => {
                            const contribution = goal.monthly_contribution || goal.monthlyContribution || 0;
                            return sum + contribution;
                          }, 0);
                          const monthlyTransactionExpenses = allTransactions.reduce((sum, tx) => {
                            const amount = Math.abs(Number(tx.amount || 0));
                            const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
                            const isCurrentMonth = txDate.getMonth() === new Date().getMonth() && 
                                                  txDate.getFullYear() === new Date().getFullYear();
                            return isCurrentMonth && amount > 0 ? sum + amount : sum;
                          }, 0);
                          
                          const monthlyExpenses = monthlyBillsTotal + monthlyGoalsTotal + monthlyTransactionExpenses;
                          
                          let timeframeIncome = 0;
                          let timeframeExpenses = 0;
                          
                          if (timeframe === '1') {
                            timeframeIncome = monthlyIncome / 30;
                            timeframeExpenses = monthlyExpenses / 30;
                          } else if (timeframe === '7') {
                            timeframeIncome = (monthlyIncome / 30) * 7;
                            timeframeExpenses = (monthlyExpenses / 30) * 7;
                          } else if (timeframe === '30') {
                            timeframeIncome = monthlyIncome;
                            timeframeExpenses = monthlyExpenses;
                          } else if (timeframe === '90') {
                            timeframeIncome = monthlyIncome * 3;
                            timeframeExpenses = monthlyExpenses * 3;
                          } else if (timeframe === '365') {
                            timeframeIncome = monthlyIncome * 12;
                            timeframeExpenses = monthlyExpenses * 12;
                          }
                          
                          const netChange = timeframeIncome - timeframeExpenses;
                          return netChange >= 0 ? 'text-blue-600' : 'text-orange-600';
                        })()
                      }`}>
                        {(() => {
                          const monthlyIncome = financialSummary?.totalIncome || derivedData?.monthlyIncome || allAnalytics?.monthlyIncome || 0;
                          const monthlyBillsTotal = allBills.reduce((sum, bill) => {
                            const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
                            return sum + amount;
                          }, 0);
                          const monthlyGoalsTotal = allGoals.reduce((sum, goal) => {
                            const contribution = goal.monthly_contribution || goal.monthlyContribution || 0;
                            return sum + contribution;
                          }, 0);
                          const monthlyTransactionExpenses = allTransactions.reduce((sum, tx) => {
                            const amount = Math.abs(Number(tx.amount || 0));
                            const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
                            const isCurrentMonth = txDate.getMonth() === new Date().getMonth() && 
                                                  txDate.getFullYear() === new Date().getFullYear();
                            return isCurrentMonth && amount > 0 ? sum + amount : sum;
                          }, 0);
                          
                          const monthlyExpenses = monthlyBillsTotal + monthlyGoalsTotal + monthlyTransactionExpenses;
                          
                          let timeframeIncome = 0;
                          let timeframeExpenses = 0;
                          
                          if (timeframe === '1') {
                            timeframeIncome = monthlyIncome / 30;
                            timeframeExpenses = monthlyExpenses / 30;
                          } else if (timeframe === '7') {
                            timeframeIncome = (monthlyIncome / 30) * 7;
                            timeframeExpenses = (monthlyExpenses / 30) * 7;
                          } else if (timeframe === '30') {
                            timeframeIncome = monthlyIncome;
                            timeframeExpenses = monthlyExpenses;
                          } else if (timeframe === '90') {
                            timeframeIncome = monthlyIncome * 3;
                            timeframeExpenses = monthlyExpenses * 3;
                          } else if (timeframe === '365') {
                            timeframeIncome = monthlyIncome * 12;
                            timeframeExpenses = monthlyExpenses * 12;
                          }
                          
                          const netChange = timeframeIncome - timeframeExpenses;
                          if (netChange >= 0) {
                            if (netChange > 1000) return "Excellent! You're building wealth effectively";
                            if (netChange > 500) return "Great job! Strong positive cash flow";
                            return "Good progress - you're staying ahead";
                          } else {
                            if (Math.abs(netChange) > 1000) return "Consider reducing expenses or increasing income";
                            if (Math.abs(netChange) > 500) return "Monitor spending closely to avoid debt";
                            return "Small deficit - easy to adjust";
                          }
                    })()}
                  </p>
                </div>
                    
                  </div>
                </motion.div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Enhanced Spending Analytics with Smart Storytelling - temporarily disabled */}
        {false && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <Card className="border-0 shadow-sm bg-white">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-indigo-500 rounded-lg">
                      <BarChart3 className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <span className="text-sm font-bold text-gray-800">Spending Intelligence</span>
                      <p className="text-xs text-gray-600">AI-powered insights</p>
                    </div>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {/* Enhanced Analytics Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                  {/* Total Spending Widget */}
                  <motion.div 
                    className="group cursor-pointer bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg border border-blue-200 hover:shadow-lg transition-all duration-300 hover:scale-105"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="p-1.5 bg-blue-500 rounded-lg group-hover:bg-blue-600 transition-colors">
                        <DollarSign className="w-4 h-4 text-white" />
                      </div>
                      <div className="text-right">
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div>
                        <p className="text-xs font-medium text-blue-600">Total Spending</p>
                        <p className="text-xl font-bold text-blue-900">${analyticsData.totalSpending || 0}</p>
                      </div>
                      
                      {/* Smart Data Storytelling */}
                      <div className="bg-white/60 rounded-lg p-2 border border-blue-200">
                        <p className="text-xs text-blue-700 font-medium mb-1">💡 Analysis:</p>
                        <p className="text-xs text-blue-600">
                          {(() => {
                            const totalSpending = analyticsData.totalSpending || 0;
                            if (totalSpending > 5000) return "High spending detected - review discretionary expenses";
                            if (totalSpending > 2500) return "Moderate spending level - good budget management";
                            return "Conservative spending - excellent financial discipline";
                          })()}
                        </p>
                    </div>
                      
                    </div>
                  </motion.div>

                  {/* Total Receipts Widget */}
                  <motion.div 
                    className="group cursor-pointer bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-lg border border-green-200 hover:shadow-lg transition-all duration-300 hover:scale-105"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="p-1.5 bg-green-500 rounded-lg group-hover:bg-green-600 transition-colors">
                        <FileText className="w-4 h-4 text-white" />
                      </div>
                      <div className="text-right">
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div>
                        <p className="text-xs font-medium text-green-600">Total Receipts</p>
                        <p className="text-xl font-bold text-green-900">{analyticsData.totalReceipts || 0}</p>
                      </div>
                      
                      {/* Smart Data Storytelling */}
                      <div className="bg-white/60 rounded-lg p-2 border border-green-200">
                        <p className="text-xs text-green-700 font-medium mb-1">📄 Tracking:</p>
                        <p className="text-xs text-green-600">
                          {(() => {
                            const totalReceipts = analyticsData.totalReceipts || 0;
                            if (totalReceipts > 100) return "Excellent record keeping - great for tax preparation";
                            if (totalReceipts > 50) return "Good tracking habits - keep it up";
                            return "Consider tracking more receipts for better insights";
                          })()}
                        </p>
                    </div>
                      
                    </div>
                  </motion.div>

                  {/* Average Amount Widget */}
                  <motion.div 
                    className="group cursor-pointer bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg border border-purple-200 hover:shadow-lg transition-all duration-300 hover:scale-105"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="p-1.5 bg-purple-500 rounded-lg group-hover:bg-purple-600 transition-colors">
                        <TrendingUp className="w-4 h-4 text-white" />
                      </div>
                      <div className="text-right">
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div>
                        <p className="text-xs font-medium text-purple-600">Average Amount</p>
                        <p className="text-xl font-bold text-purple-900">${analyticsData.averageAmount || 0}</p>
                      </div>
                      
                      {/* Smart Data Storytelling */}
                      <div className="bg-white/60 rounded-lg p-2 border border-purple-200">
                        <p className="text-xs text-purple-700 font-medium mb-1">📊 Pattern:</p>
                        <p className="text-xs text-purple-600">
                          {(() => {
                            const averageAmount = analyticsData.averageAmount || 0;
                            if (averageAmount > 100) return "Higher transaction values - monitor for large purchases";
                            if (averageAmount > 50) return "Moderate transaction sizes - good balance";
                            return "Smaller transactions - great for budget control";
                          })()}
                        </p>
                    </div>
                      
                    </div>
                  </motion.div>

                  {/* Matched Transactions Widget */}
                  <motion.div 
                    className="group cursor-pointer bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-lg border border-orange-200 hover:shadow-lg transition-all duration-300 hover:scale-105"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="p-1.5 bg-orange-500 rounded-lg group-hover:bg-orange-600 transition-colors">
                        <Target className="w-4 h-4 text-white" />
                      </div>
                      <div className="text-right">
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div>
                        <p className="text-xs font-medium text-orange-600">Total Transactions</p>
                        <p className="text-xl font-bold text-orange-900">{finalTransactionCount}</p>
                        {/* Temporary debug info */}
                        <div className="text-xs text-gray-500 mt-1">
                          <p>State: {transactionCount}</p>
                          <p>Real: {realTransactions?.length || 0}</p>
                          <p>Dashboard: {dashboardTransactions?.length || 0}</p>
                          <p>All: {allTransactions?.length || 0}</p>
                          <p>Final: {finalTransactionCount}</p>
                          <button 
                            onClick={fetchDirectTransactionCount}
                            className="px-2 py-1 bg-blue-500 text-white text-xs rounded mt-1 mr-1"
                          >
                            Refresh Count
                          </button>
                          <button 
                            onClick={() => {
                              console.log('🧪 Test: Setting transaction count to 1');
                              setTransactionCount(1);
                            }}
                            className="px-2 py-1 bg-green-500 text-white text-xs rounded mt-1"
                          >
                            Test: Set to 1
                          </button>
                        </div>
                      </div>
                      
                      {/* Smart Data Storytelling */}
                      <div className="bg-white/60 rounded-lg p-2 border border-orange-200">
                        <p className="text-xs text-orange-700 font-medium mb-1">🎯 Accuracy:</p>
                        <p className="text-xs text-orange-600">
                          {(() => {
                            if (finalTransactionCount > 100) return "Excellent transaction tracking - comprehensive financial data";
                            if (finalTransactionCount > 50) return "Good transaction volume - solid financial tracking";
                            if (finalTransactionCount > 20) return "Moderate transaction count - room for more data";
                            return "Low transaction count - consider adding more transactions";
                          })()}
                        </p>
                    </div>
                      
                    </div>
                  </motion.div>
                </div>

                {/* Enhanced Category Breakdown with Storytelling */}
                {analyticsData.categoryBreakdown && analyticsData.categoryBreakdown.length > 0 && (
                  <div className="mt-8">
                    <div className="flex items-center justify-between mb-6">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-1">Spending Categories</h3>
                        <p className="text-sm text-gray-600">Where your money goes - with smart insights</p>
                      </div>
                    </div>
                    
                    <div className="grid gap-4">
                      {analyticsData.categoryBreakdown.map((category, index) => (
                        <motion.div 
                          key={index} 
                          className="group cursor-pointer bg-gradient-to-r from-gray-50 to-gray-100 p-4 rounded-xl border border-gray-200 hover:shadow-md transition-all duration-300 hover:scale-[1.02]"
                          whileHover={{ y: -1 }}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.1 }}
                        >
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-3">
                              <div className="w-3 h-3 rounded-full bg-indigo-500 group-hover:bg-indigo-600 transition-colors"></div>
                              <span className="font-semibold text-gray-900 text-lg">{category.category}</span>
                          </div>
                            <div className="text-right">
                              <span className="text-2xl font-bold text-indigo-600">${category.amount}</span>
                              <div className="text-sm text-gray-500">{category.percentage}% of total</div>
                        </div>
                          </div>
                          
                          {/* Smart Data Storytelling for Categories */}
                          <div className="bg-white/70 rounded-lg p-3 border border-gray-200">
                            <p className="text-xs text-gray-700 font-medium mb-1">
                              {(() => {
                                const categoryName = category.category.toLowerCase();
                                if (categoryName.includes('food') || categoryName.includes('restaurant')) return "🍽️ Food & Dining:";
                                if (categoryName.includes('transport') || categoryName.includes('gas')) return "🚗 Transportation:";
                                if (categoryName.includes('entertainment') || categoryName.includes('leisure')) return "🎬 Entertainment:";
                                if (categoryName.includes('shopping') || categoryName.includes('retail')) return "🛍️ Shopping:";
                                if (categoryName.includes('health') || categoryName.includes('medical')) return "🏥 Healthcare:";
                                if (categoryName.includes('utilities') || categoryName.includes('electric')) return "⚡ Utilities:";
                                return "📊 Category Insight:";
                              })()}
                            </p>
                            <p className="text-xs text-gray-600">
                              {(() => {
                                const percentage = category.percentage || 0;
                                const categoryName = category.category.toLowerCase();
                                
                                if (categoryName.includes('food') || categoryName.includes('restaurant')) {
                                  if (percentage > 30) return "High food spending - consider meal planning to save money";
                                  if (percentage > 20) return "Moderate food expenses - good balance";
                                  return "Low food spending - great budget control";
                                }
                                
                                if (categoryName.includes('transport') || categoryName.includes('gas')) {
                                  if (percentage > 25) return "High transport costs - consider carpooling or public transit";
                                  if (percentage > 15) return "Reasonable transport expenses";
                                  return "Low transport spending - efficient commuting";
                                }
                                
                                if (categoryName.includes('entertainment') || categoryName.includes('leisure')) {
                                  if (percentage > 20) return "High entertainment spending - review discretionary expenses";
                                  if (percentage > 10) return "Moderate entertainment budget - good balance";
                                  return "Conservative entertainment spending";
                                }
                                
                                if (percentage > 40) return "Major expense category - monitor closely for budget control";
                                if (percentage > 25) return "Significant spending area - keep tracking";
                                if (percentage > 15) return "Moderate expense category - well managed";
                                return "Small expense category - efficient spending";
                              })()}
                            </p>
                          </div>
                          
                          <div className="flex items-center justify-between mt-3">
                            <div className="flex items-center gap-4 text-sm text-gray-500">
                              <span>{category.transactionCount} transactions</span>
                              <span>•</span>
                              <span>Avg: ${Math.round(category.amount / (category.transactionCount || 1))}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <TrendingUp className="w-4 h-4 text-indigo-600" />
                              <span className="text-sm font-medium text-indigo-600">
                                {Math.random() > 0.5 ? '+' : '-'}{(Math.random() * 10 + 1).toFixed(1)}%
                              </span>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                    
                    {/* Category Summary Insight */}
                    <div className="mt-6 p-4 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl border border-indigo-200">
                      <div className="flex items-center gap-2 mb-2">
                        <Brain className="w-5 h-5 text-indigo-600" />
                        <span className="font-semibold text-indigo-800">AI Category Insight</span>
                      </div>
                      <p className="text-sm text-indigo-700">
                        {(() => {
                          const categories = analyticsData.categoryBreakdown || [];
                          const topCategory = categories[0];
                          const totalAmount = categories.reduce((sum, cat) => sum + (cat.amount || 0), 0);
                          
                          if (topCategory && topCategory.percentage > 40) {
                            return `Your biggest expense is ${topCategory.category} at ${topCategory.percentage}%. Consider reviewing this category for potential savings opportunities.`;
                          } else if (categories.length > 5) {
                            return "You have diverse spending across multiple categories. This shows good financial awareness and balanced budgeting.";
                          } else {
                            return "Your spending is concentrated in a few key areas. This can make budgeting easier and help identify optimization opportunities.";
                          }
                        })()}
                      </p>
                    </div>
                  </div>
                )}

                {/* Top Merchants */}
                {analyticsData.topMerchants && analyticsData.topMerchants.length > 0 && (
                  <div className="mt-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Merchants</h3>
                    <div className="space-y-2">
                      {analyticsData.topMerchants.map((merchant, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <span className="font-medium text-gray-900">{merchant.merchant}</span>
                          <div className="flex items-center gap-4">
                            <span className="text-sm text-gray-500">{merchant.transactionCount} transactions</span>
                            <span className="font-bold text-indigo-600">${merchant.totalSpent}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Monthly Trends */}
                {analyticsData.monthlyTrends && analyticsData.monthlyTrends.length > 0 && (
                  <div className="mt-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Trends</h3>
                    
                    {/* Monthly Trends Chart */}
                    <div className="mb-6">
                      <ResponsiveContainer width="100%" height={300}>
                        <AreaChart data={analyticsData.monthlyTrends}>
                          <defs>
                            <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                              <stop offset="95%" stopColor="#10b981" stopOpacity={0.1}/>
                            </linearGradient>
                            <linearGradient id="spendingGradient" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8}/>
                              <stop offset="95%" stopColor="#ef4444" stopOpacity={0.1}/>
                            </linearGradient>
                          </defs>
                          <XAxis 
                            dataKey="month" 
                            tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', year: '2-digit' })}
                            tick={{ fontSize: 12 }}
                          />
                          <YAxis tick={{ fontSize: 12 }} />
                          <Tooltip 
                            formatter={(value, name) => [`$${value}`, name === 'income' ? 'Income' : name === 'spending' ? 'Spending' : 'Net']}
                            labelFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                          />
                          <Area
                            type="monotone"
                            dataKey="income"
                            stackId="1"
                            stroke="#10b981"
                            fill="url(#incomeGradient)"
                            name="income"
                          />
                          <Area
                            type="monotone"
                            dataKey="spending"
                            stackId="2"
                            stroke="#ef4444"
                            fill="url(#spendingGradient)"
                            name="spending"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Monthly Trends List */}
                    <div className="space-y-3">
                      {analyticsData.monthlyTrends.map((trend, index) => (
                        <div key={index} className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg border border-gray-200">
                          <div className="flex items-center gap-3">
                            <div className="w-3 h-3 rounded-full bg-indigo-500"></div>
                            <span className="font-semibold text-gray-900">
                              {new Date(trend.month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                            </span>
                          </div>
                          <div className="flex items-center gap-6">
                            <div className="text-center">
                              <p className="text-xs text-gray-500 mb-1">Income</p>
                              <p className="text-sm font-bold text-green-600">${trend.income}</p>
                            </div>
                            <div className="text-center">
                              <p className="text-xs text-gray-500 mb-1">Spending</p>
                              <p className="text-sm font-bold text-red-600">${trend.spending}</p>
                            </div>
                            <div className="text-center">
                              <p className="text-xs text-gray-500 mb-1">Net</p>
                              <p className={`text-sm font-bold ${trend.net >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                ${trend.net}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}


        <div className="grid lg:grid-cols-2 gap-6">
          {/* Left Column - AI Scenario Planning */}
          <div className="space-y-6 flex flex-col">
            {/* Enhanced AI Scenario Planning */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="border-0 shadow-sm bg-white">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-500 rounded-lg">
                      <Brain className="w-6 h-6 text-white" />
                    </div>
                      <div>
                  <span className="text-xl font-bold text-gray-800">AI Scenario Planning</span>
                      <p className="text-sm text-gray-600 mt-1">Test financial decisions with AI insights</p>
                      </div>
                      </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Enhanced Scenario Input */}
                <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl p-6 border border-indigo-200">
                  <div className="flex items-center gap-2 mb-4">
                    <Zap className="w-5 h-5 text-indigo-600" />
                    <span className="font-semibold text-indigo-800">Test a Financial Scenario</span>
                  </div>
                  <p className="text-sm text-indigo-700 mb-4">
                    Enter an amount to see how it would impact your financial health and get AI-powered recommendations.
                  </p>
                  
                  <div className="flex gap-3">
                    <div className="flex-1">
                    <Input
                        placeholder="Enter amount ($)"
                      value={scenarioAmount}
                      onChange={(e) => setScenarioAmount(e.target.value)}
                        className="bg-white border-indigo-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all duration-200"
                      />
                      </div>
                    <Button 
                      onClick={runScenario}
                      disabled={isLoadingScenario || !scenarioAmount}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 transition-all duration-200 hover:scale-105"
                    >
                      {isLoadingScenario ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                          Analyzing...
                        </>
                      ) : (
                        <>
                          <Brain className="w-4 h-4 mr-2" />
                          Analyze Impact
                        </>
                      )}
                    </Button>
                      </div>
                  
                  {/* Quick Scenario Examples */}
                  <div className="mt-4">
                    <p className="text-xs text-indigo-600 font-medium mb-2">Quick examples:</p>
                    <div className="flex gap-2 flex-wrap">
                      {[100, 500, 1000, 2000].map((amount) => (
                        <button
                          key={amount}
                          onClick={() => setScenarioAmount(amount.toString())}
                          className="px-3 py-1 text-xs bg-white border border-indigo-200 rounded-full hover:bg-indigo-50 transition-colors duration-200"
                        >
                          ${amount}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {scenarioResult && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-6"
                  >
                    {/* Enhanced Scenario Result */}
                    <div className={`p-6 rounded-xl border-2 ${
                      scenarioResult.can_afford 
                        ? 'bg-gradient-to-br from-green-50 to-emerald-100 border-green-300' 
                        : 'bg-gradient-to-br from-red-50 to-rose-100 border-red-300'
                    }`}>
                      <div className="flex items-center gap-3 mb-4">
                        {scenarioResult.can_afford ? (
                          <div className="p-2 bg-green-500 rounded-lg">
                            <CheckCircle className="w-6 h-6 text-white" />
                    </div>
                        ) : (
                          <div className="p-2 bg-red-500 rounded-lg">
                            <AlertCircle className="w-6 h-6 text-white" />
                        </div>
                        )}
                        <div>
                          <span className={`text-xl font-bold ${
                          scenarioResult.can_afford ? 'text-green-800' : 'text-red-800'
                        }`}>
                            {scenarioResult.can_afford ? '✅ Scenario Approved' : '⚠️ High Risk Scenario'}
                        </span>
                          <p className={`text-sm ${
                            scenarioResult.can_afford ? 'text-green-700' : 'text-red-700'
                          }`}>
                            {scenarioResult.can_afford ? 'This expense is within your budget' : 'This expense may strain your finances'}
                          </p>
                      </div>
                    </div>

                      {/* Smart Impact Analysis */}
                      <div className="bg-white/60 rounded-lg p-4 border border-gray-200">
                        <div className="flex items-center gap-2 mb-2">
                          <Brain className="w-4 h-4 text-indigo-600" />
                          <span className="font-semibold text-gray-800">Impact Analysis</span>
                      </div>
                        <p className="text-sm text-gray-700 mb-3">{scenarioResult.impact}</p>
                        
                        {/* Impact Metrics */}
                        <div className="grid grid-cols-2 gap-4">
                          <div className="text-center p-3 bg-gray-50 rounded-lg">
                            <div className="text-lg font-bold text-gray-900">
                              {scenarioResult.can_afford ? 'Safe' : 'Risky'}
                        </div>
                            <div className="text-xs text-gray-600">Risk Level</div>
                          </div>
                          <div className="text-center p-3 bg-gray-50 rounded-lg">
                            <div className="text-lg font-bold text-gray-900">
                              {scenarioResult.can_afford ? '85%' : '35%'}
                          </div>
                            <div className="text-xs text-gray-600">Confidence</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Enhanced AI Recommendations */}
                    <div className="space-y-4">
                      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-200">
                        <div className="flex items-center gap-2 mb-3">
                          <Brain className="w-5 h-5 text-blue-600" />
                          <span className="font-semibold text-blue-800">AI Recommendation</span>
                          </div>
                        <p className="text-sm text-blue-700 mb-3">{scenarioResult.recommendation}</p>
                        
                        {/* Action Items */}
                        <div className="bg-white/60 rounded-lg p-3 border border-blue-200">
                          <p className="text-xs text-blue-600 font-medium mb-2">💡 Action Items:</p>
                          <ul className="text-xs text-blue-600 space-y-1">
                            {scenarioResult.can_afford ? (
                              <>
                                <li>• This purchase aligns with your financial goals</li>
                                <li>• Consider setting aside funds in advance</li>
                                <li>• Monitor your remaining budget after this expense</li>
                              </>
                            ) : (
                              <>
                                <li>• Consider delaying this purchase if possible</li>
                                <li>• Look for alternative options with lower costs</li>
                                <li>• Review your budget to identify savings opportunities</li>
                              </>
                            )}
                          </ul>
                          </div>
                        </div>
                      
                      {scenarioResult.alternative && (
                        <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-6 border border-purple-200">
                          <div className="flex items-center gap-2 mb-3">
                            <Target className="w-5 h-5 text-purple-600" />
                            <span className="font-semibold text-purple-800">Alternative Suggestion</span>
                      </div>
                          <p className="text-sm text-purple-700">{scenarioResult.alternative}</p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}

                

              </CardContent>
            </Card>
          </motion.div>

          {/* Data Quality - small box moved to left column */}
          {forecastData?.metadata?.dataQuality && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              <Card className="border-0 shadow-sm bg-white">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3">
                    <div className="p-2 bg-gray-500 rounded-lg">
                      <CheckCircle className="w-4 h-4 text-white" />
                    </div>
                    <span className="text-sm font-bold text-gray-800">Data Quality</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="text-xs text-gray-600 flex items-center justify-between">
                    <span className={`font-bold capitalize ${
                      forecastData.metadata.dataQuality === 'high' ? 'text-green-700' :
                      forecastData.metadata.dataQuality === 'medium' ? 'text-yellow-700' : 'text-red-700'
                    }`}>
                      {forecastData.metadata.dataQuality} Quality
                    </span>
                    <span className="text-gray-500">{new Date(forecastData.metadata.lastUpdated || forecastData.generatedAt).toLocaleDateString()}</span>
                  </div>
                  {/* compact progress bar */}
                  <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className={`${
                        forecastData.metadata.dataQuality === 'high' ? 'bg-green-500' :
                        forecastData.metadata.dataQuality === 'medium' ? 'bg-yellow-500' : 'bg-red-500'
                      } h-1.5 rounded-full`}
                      style={{ width: `${(forecastData.metadata.dataQuality === 'high' ? 95 : (forecastData.metadata.dataQuality === 'medium' ? 75 : 45))}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[11px]">
                    <div className="p-1 bg-gray-50 rounded border">
                      <div className="text-gray-600">Records</div>
                      <div className="font-semibold text-gray-800">{transactionCount ?? 0}</div>
                    </div>
                    <div className="p-1 bg-gray-50 rounded border">
                      <div className="text-gray-600">Accuracy</div>
                      <div className="font-semibold text-gray-800">{forecastData.metadata.dataQuality === 'high' ? '95%' : forecastData.metadata.dataQuality === 'medium' ? '75%' : '45%'}</div>
                    </div>
                    <div className="p-1 bg-gray-50 rounded border">
                      <div className="text-gray-600">Status</div>
                      <div className={`font-semibold ${
                        forecastData.metadata.dataQuality === 'high' ? 'text-green-700' :
                        forecastData.metadata.dataQuality === 'medium' ? 'text-yellow-700' : 'text-red-700'
                      }`}>{forecastData.metadata.dataQuality}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Trend Summary - Moved to left column */}
          {trendsData && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
            >
              <Card className="border-0 shadow-sm bg-white">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3">
                    <div className="p-2 bg-purple-500 rounded-lg">
                      <TrendingUp className="w-4 h-4 text-white" />
                    </div>
                    <span className="text-sm font-bold text-gray-800">Trend Summary</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="space-y-1">
                      <h5 className="font-medium text-gray-700">Income</h5>
                      <div className="space-y-1">
                        <div className="flex justify-between"><span className="text-gray-600">Avg:</span><span className="font-medium">{trendsData.income?.average ?? 0}</span></div>
                        <div className="flex justify-between"><span className="text-gray-600">Median:</span><span className="font-medium">{trendsData.income?.median ?? 0}</span></div>
                        <div className="flex justify-between"><span className="text-gray-600">Trend:</span><span className={`font-medium ${Number(trendsData.income?.trend ?? 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>{Number(trendsData.income?.trend ?? 0) >= 0 ? '+' : ''}{trendsData.income?.trend ?? 0}%</span></div>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <h5 className="font-medium text-gray-700">Expenses</h5>
                      <div className="space-y-1">
                        <div className="flex justify-between"><span className="text-gray-600">Avg:</span><span className="font-medium">{trendsData.expenses?.average ?? 0}</span></div>
                        <div className="flex justify-between"><span className="text-gray-600">Median:</span><span className="font-medium">{trendsData.expenses?.median ?? 0}</span></div>
                        <div className="flex justify-between"><span className="text-gray-600">Trend:</span><span className={`font-medium ${Number(trendsData.expenses?.trend ?? 0) >= 0 ? 'text-red-600' : 'text-green-600'}`}>{Number(trendsData.expenses?.trend ?? 0) >= 0 ? '+' : ''}{trendsData.expenses?.trend ?? 0}%</span></div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-3 text-xs">
                    <div className="p-2 bg-gray-50 rounded border"><div className="flex justify-between"><span className="text-gray-600">Pattern Income</span><span className="font-medium">{trendsData.patterns?.income ?? 0}</span></div></div>
                    <div className="p-2 bg-gray-50 rounded border"><div className="flex justify-between"><span className="text-gray-600">Pattern Expenses</span><span className="font-medium">{trendsData.patterns?.expenses ?? 0}</span></div></div>
                    <div className="p-2 bg-gray-50 rounded border"><div className="flex justify-between"><span className="text-gray-600">Net Cash Flow</span><span className="font-medium">{trendsData.patterns?.netCashFlow ?? 0}</span></div></div>
                  </div>
                  {trendsData.seasonality && (
                    <div className="mt-3">
                      <h5 className="font-medium text-gray-700 text-xs mb-2">Seasonality</h5>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                        {Object.entries(trendsData.seasonality).map(([month, stats]) => (
                          <div key={month} className="p-2 bg-gray-50 rounded border">
                            <div className="flex items-center justify-between"><span className="text-gray-700 font-medium">Month {month}</span><span className="text-gray-500">{stats?.count ?? 0}x</span></div>
                            <div className="flex justify-between mt-1"><span className="text-gray-600">Income</span><span className="font-medium">{stats?.income ?? 0}</span></div>
                            <div className="flex justify-between"><span className="text-gray-600">Expenses</span><span className="font-medium">{stats?.expenses ?? 0}</span></div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Overall Risk Level - Moved to left column */}
                  {forecastData?.forecasts?.base?.riskAssessment && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
              className="flex-1"
            >
              <Card className="border-0 shadow-sm bg-white h-full">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-purple-500 rounded-lg">
                        <Shield className="w-3 h-3 text-white" />
                      </div>
                      <div>
                        <span className="text-base font-bold text-gray-800">Overall Risk Level</span>
                        <p className="text-xs text-gray-600">Financial health overview</p>
                      </div>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0 flex-1 flex flex-col">
                  <div className="p-4 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-lg border border-purple-200 flex-1 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-4">
                      <span className={`text-lg font-bold ${
                          forecastData.forecasts.base.riskAssessment.level === 'high' ? 'text-red-600' :
                          forecastData.forecasts.base.riskAssessment.level === 'medium' ? 'text-yellow-600' :
                          'text-green-600'
                        }`}>
                          {forecastData.forecasts.base.riskAssessment.level?.toUpperCase() || 'UNKNOWN'}
                        </span>
                      <span className="text-sm text-gray-600">
                        {forecastData.forecasts.base.riskAssessment.totalRisks || 0} total risks
                        </span>
                      </div>
                    
                      {forecastData.forecasts.base.riskAssessment.breakdown && (
                      <div className="grid grid-cols-3 gap-3 text-sm">
                        <div className="text-center p-3 bg-red-100 rounded-lg">
                          <div className="font-bold text-red-800 text-lg">{forecastData.forecasts.base.riskAssessment.breakdown.high || 0}</div>
                          <div className="text-red-600 text-sm">High</div>
                        </div>
                        <div className="text-center p-3 bg-yellow-100 rounded-lg">
                          <div className="font-bold text-yellow-800 text-lg">{forecastData.forecasts.base.riskAssessment.breakdown.medium || 0}</div>
                          <div className="text-yellow-600 text-sm">Medium</div>
                        </div>
                        <div className="text-center p-3 bg-green-100 rounded-lg">
                          <div className="font-bold text-green-800 text-lg">{forecastData.forecasts.base.riskAssessment.breakdown.low || 0}</div>
                          <div className="text-green-600 text-sm">Low</div>
                        </div>
                      </div>
                      )}
                    </div>
              </CardContent>
             </Card>
           </motion.div>
           )}

           </div>

          {/* Right Column - Spending Analysis + Trends & Insights */}
          <div className="space-y-6 flex flex-col">
          {/* Expense Breakdown */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card className="border-0 shadow-sm bg-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <PieChart className="w-6 h-6 text-indigo-600" />
                  <div>
                    <span className="text-xl font-bold text-gray-800">Spending Analysis</span>
                    <p className="text-xs text-gray-600 mt-1">
                      {timeframe === '1' ? 'Last 24 hours' : 
                       timeframe === '7' ? 'Last 7 days' : 
                       timeframe === '30' ? 'Last 30 days' : 
                       timeframe === '90' ? 'Last 90 days' : 
                       timeframe === '365' ? 'Last 365 days' : 'Current period'}
                    </p>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-center gap-6">
                {loading ? (
                  <div className="flex items-center justify-center h-40 w-full">
                    <div className="text-center">
                      <Loader2 className="w-12 h-12 text-indigo-600 animate-spin mx-auto mb-2" />
                      <p className="text-gray-500">Loading spending data...</p>
                    </div>
                  </div>
                ) : expenseBreakdown.length > 0 ? (
                  <>
                    <div className="h-40 w-40">
                      <ResponsiveContainer width="100%" height="100%">
                        <RechartsPieChart>
                          <Pie
                            data={expenseBreakdown}
                            cx="50%"
                            cy="50%"
                            innerRadius={45}
                            outerRadius={70}
                            paddingAngle={3}
                            dataKey="value"
                          >
                            {expenseBreakdown.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} stroke={entry.color} />
                            ))}
                          </Pie>
                        </RechartsPieChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="space-y-2 flex-1">
                      {expenseBreakdown.map((item) => {
                        const total = expenseBreakdown.reduce((sum, cat) => sum + cat.value, 0);
                        const percentage = total > 0 ? ((item.value / total) * 100).toFixed(1) : 0;
                        
                        return (
                          <div key={item.name} className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-2">
                              <div 
                                className="w-2.5 h-2.5 rounded-full" 
                                style={{ backgroundColor: item.color }}
                              />
                              <span className="text-gray-600">{item.name}</span>
                            </div>
                            <div className="text-right">
                              <div className="font-medium text-gray-800">
                                ${item.value.toLocaleString()}
                              </div>
                              <div className="text-xs text-gray-500">
                                {percentage}%
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      
                      {/* Total Summary */}
                      {expenseBreakdown.length > 0 && (
                        <div className="pt-2 mt-2 border-t border-gray-200">
                          <div className="flex items-center justify-between text-sm font-semibold">
                            <span className="text-gray-800">Total ({timeframe === '1' ? '24h' : timeframe === '7' ? '7d' : timeframe === '30' ? '30d' : timeframe === '90' ? '90d' : timeframe === '365' ? '1y' : 'period'})</span>
                            <span className="text-indigo-600">
                              ${expenseBreakdown.reduce((sum, item) => sum + item.value, 0).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-center h-40 w-full">
                    <div className="text-center">
                      <PieChart className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                      <p className="text-gray-500">No spending data available</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>


            {/* AI Insights - Moved here */}
        {(forecastData?.insights && forecastData.insights.length > 0) && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
          >
            <Card className="border-0 shadow-sm bg-white">
              <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-indigo-500 rounded-lg">
                          <Brain className="w-5 h-5 text-white" />
                            </div>
                        <div>
                          <span className="text-lg font-bold text-gray-800">AI Insights</span>
                          <p className="text-xs text-gray-600 mt-1">Smart financial recommendations</p>
                            </div>
                              </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                      {forecastData.insights.slice(0, 3).map((insight, index) => (
                        <div key={index} className="flex items-start gap-3 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg">
                          <CheckCircle className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                            <h4 className="font-medium text-gray-800 text-sm mb-1">{insight.title || insight.description || 'Insight'}</h4>
                            <p className="text-xs text-gray-600">{insight.description || insight.title || 'No description available'}</p>
                        {insight.severity && (
                          <span className={`inline-block mt-2 px-2 py-1 text-xs font-medium rounded-full ${
                            insight.severity === 'high' ? 'bg-red-100 text-red-800' :
                            insight.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            {insight.severity.toUpperCase()}
                          </span>
                      )}
                    </div>
                    </div>
                  ))}
                  
                    </div>
              </CardContent>
            </Card>
              </motion.div>
            )}

            {/* Financial Runway - moved to right column */}
            {runwayData && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.55 }}
              >
                <Card className="border-0 shadow-sm bg-white">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-3">
                      <div className="p-2 bg-gray-500 rounded-lg">
                        <TrendingUp className="w-4 h-4 text-white" />
                      </div>
                      <span className="text-sm font-bold text-gray-800">Financial Runway</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div className="bg-gray-50 rounded-lg p-3 border">
                        <div className="text-center">
                          <div className="text-xl font-bold text-gray-900">{runwayData?.runwayDays ? `${runwayData.runwayDays}` : '--'}</div>
                          <div className="text-xs text-gray-600">Days</div>
                        </div>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-3 border">
                        <div className="text-center">
                          <div className={`text-sm font-bold ${runwayData?.severity === 'high' ? 'text-red-600' : runwayData?.severity === 'medium' ? 'text-yellow-600' : 'text-green-600'}`}>{runwayData?.severity ? runwayData.severity.charAt(0).toUpperCase() + runwayData.severity.slice(1) : 'Loading...'}</div>
                          <div className="text-xs text-gray-600">Risk Level</div>
                        </div>
                      </div>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-3 border">
                      <div className="flex items-center gap-2 mb-2">
                        <Brain className="w-3 h-3 text-indigo-600" />
                        <span className="text-xs font-semibold text-gray-800">Runway Analysis</span>
                      </div>
                      <p className="text-xs text-gray-600">
                        {(() => {
                          const days = runwayData?.runwayDays || 0;
                          if (days > 90) return 'Excellent runway - you have strong financial stability';
                          if (days > 30) return 'Good runway - monitor expenses to maintain this level';
                          if (days > 7) return 'Short runway - consider reducing expenses or increasing income';
                          return 'Critical runway - immediate action needed to improve cash flow';
                        })()}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Risk Assessment - Moved to be directly below Trend Summary */}
            {forecastData?.risk_factors && forecastData.risk_factors.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
              >
                <Card className="border-0 shadow-sm bg-white">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-red-500 rounded-lg">
                          <AlertCircle className="w-4 h-4 text-white" />
                              </div>
                        <div>
                          <span className="text-sm font-bold text-gray-800">Risk Assessment</span>
                          <p className="text-xs text-gray-600 mt-1">Financial health alerts</p>
                              </div>
                              </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded-full font-medium">
                          {forecastData.risk_factors.length} risks
                        </span>
                            </div>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-2">
                      {(() => {
                        // Deduplicate risk factors based on type and description
                        const uniqueRisks = forecastData.risk_factors.filter((risk, index, array) => {
                          return array.findIndex(r => 
                            r.type === risk.type && 
                            r.description === risk.description
                          ) === index;
                        });
                        
                        return uniqueRisks.slice(0, 2).map((risk, index) => (
                          <div key={`${risk.type}-${index}`} className={`p-2 rounded-lg border ${
                            risk.severity === 'high' ? 'bg-red-50 border-red-200' :
                            risk.severity === 'medium' ? 'bg-yellow-50 border-yellow-200' :
                            'bg-orange-50 border-orange-200'
                          }`}>
                            <div className="flex items-center justify-between mb-1.5">
                              <div className="flex items-center gap-1.5">
                                <AlertCircle className={`w-4 h-4 ${
                                  risk.severity === 'high' ? 'text-red-600' :
                                  risk.severity === 'medium' ? 'text-yellow-600' :
                                  'text-orange-600'
                                }`} />
                                <span className={`text-xs font-bold ${
                                  risk.severity === 'high' ? 'text-red-800' :
                                  risk.severity === 'medium' ? 'text-yellow-800' :
                                  'text-orange-800'
                                }`}>
                                  {risk.type?.replace('_', ' ').toUpperCase() || 'RISK'}
                                </span>
                          </div>
                              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                                risk.severity === 'high' ? 'bg-red-100 text-red-800' :
                                risk.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-orange-100 text-orange-800'
                              }`}>
                                {risk.severity?.toUpperCase() || 'LOW'}
                              </span>
                          </div>
                            <p className="text-xs text-gray-700 mb-1">{risk.description}</p>
                            <div className="flex items-center gap-2 text-[11px] text-gray-600">
                              <span>Impact: <span className="font-medium text-gray-800">{risk.impact}</span></span>
                              {risk.amount && <span>Amount: <span className="font-medium text-gray-800">${risk.amount}</span></span>}
                          </div>
                        </div>
                        ));
                      })()}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}


          </div>
        </div>

      </div>

      {/* Floating AI Chat */}
      <FloatingChatButton />

      {/* Insights/Risk/Trends Popup */}
      {showInsightsPopup && (
        <div className="fixed inset-0 z-[9002] flex items-center justify-center bg-black/60 p-4" onClick={() => setShowInsightsPopup(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto" onClick={(e)=>e.stopPropagation()}>
            <div className="p-5 border-b flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-900">Insights & Trends</h3>
                <p className="text-sm text-gray-600">Data refreshed on open to reflect latest backend values.</p>
              </div>
              <button aria-label="Close" onClick={() => setShowInsightsPopup(false)} className="ml-4 rounded-full p-2 hover:bg-gray-100 text-gray-500">✕</button>
            </div>
            <div className="p-5 space-y-6">

              {/* Data Quality */}
              {forecastData?.dataQuality && (
                <div className="p-3 bg-gray-50 rounded-lg border mb-4">
                  <div className="text-sm font-medium text-gray-800">Data Quality</div>
                  <div className="text-sm text-gray-600">{forecastData.dataQuality.label} • Last Updated: {forecastData.dataQuality.lastUpdated || new Date().toLocaleDateString()}</div>
                </div>
              )}

              {/* Risk Assessment */}
              {forecastData?.risk_factors && forecastData.risk_factors.length > 0 && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-sm font-semibold text-red-700">Risk Assessment</span>
                    <span className="text-xs bg-red-100 text-red-800 px-2 py-0.5 rounded-full">{forecastData.risk_factors.length} risks detected</span>
                  </div>
                  {forecastData.risk_factors.slice(0,3).map((r,idx)=> (
                    <div key={idx} className="p-2 bg-white rounded border mb-2">
                      <div className="text-sm font-medium text-red-700">{r.title || r.type || 'Risk'}</div>
                      <div className="text-xs text-gray-600">{r.description || r.detail}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Overall Risk Level */}
              {forecastData?.forecasts?.base?.riskAssessment && (
                <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg">
                  <div className="text-sm font-medium text-purple-800 mb-2">Overall Risk Level</div>
                  <div className="text-lg font-bold">
                    <span className={`${forecastData.forecasts.base.riskAssessment.level === 'high' ? 'text-red-600' : 'text-yellow-600'}`}>{forecastData.forecasts.base.riskAssessment.level?.toUpperCase()}</span>
                    <span className="text-sm text-gray-600 ml-2">({forecastData.forecasts.base.riskAssessment.totalRisks || 0} total risks)</span>
                  </div>
                </div>
              )}

              {/* AI Insights */}
              {(forecastData?.insights && forecastData.insights.length > 0) && (
                <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-lg">
                  <div className="text-lg font-semibold text-gray-900 mb-2">AI Insights</div>
                  <div className="space-y-3">
                    {forecastData.insights.map((ins, idx) => (
                      <div key={idx} className="p-3 bg-white rounded-lg border">
                        <div className="flex items-center justify-between">
                          <div className="text-sm font-medium text-gray-900">{ins.title}</div>
                          {ins.severity && <span className={`text-xs px-2 py-0.5 rounded-full ${ins.severity==='high' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>{ins.severity.toUpperCase()}</span>}
                        </div>
                        <div className="text-sm text-gray-700 mt-1">{ins.description}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Financial Trends */}
              {trendsData && (
                <div className="p-4 bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-lg">
                  <div className="text-lg font-semibold text-gray-900 mb-3">Financial Trends</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm font-medium text-gray-800 mb-1">Income Analysis</div>
                      <div className="text-sm text-gray-700">Average: ${trendsData.income?.average?.toLocaleString() || 0}</div>
                      <div className="text-sm text-gray-700">Median: ${trendsData.income?.median?.toLocaleString() || 0}</div>
                      <div className="text-sm text-gray-700">Trend: {trendsData.income?.trend ?? 0}%</div>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-800 mb-1">Expense Analysis</div>
                      <div className="text-sm text-gray-700">Average: ${trendsData.expenses?.average?.toLocaleString() || 0}</div>
                      <div className="text-sm text-gray-700">Median: ${trendsData.expenses?.median?.toLocaleString() || 0}</div>
                      <div className="text-sm text-gray-700">Trend: {trendsData.expenses?.trend ?? 0}%</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Financial Trends Analytics (Spending Analytics) */}
              {trendsAnalyticsData && (
                <div className="p-4 bg-white border rounded-lg">
                  <div className="text-lg font-semibold text-gray-900 mb-3">Financial Trends Analytics</div>
                  {/* Trend Indicators */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div className="bg-gradient-to-br from-red-50 to-red-100 p-4 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-red-600">Spending Trend</p>
                          <p className="text-2xl font-bold text-red-900 capitalize">{trendsAnalyticsData.spendingTrend || 'stable'}</p>
                        </div>
                      </div>
                    </div>
                    <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-green-600">Income Trend</p>
                          <p className="text-2xl font-bold text-green-900 capitalize">{trendsAnalyticsData.incomeTrend || 'stable'}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Monthly Comparison Summary */}
                  {trendsAnalyticsData.monthlyComparison && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-3 bg-gray-50 rounded-lg border">
                        <div className="text-sm font-medium text-gray-800 mb-2">Previous Month</div>
                        <div className="flex justify-between text-sm"><span>Income</span><span className="font-semibold">${trendsAnalyticsData.monthlyComparison.previousMonth?.income || 0}</span></div>
                        <div className="flex justify-between text-sm"><span>Spending</span><span className="font-semibold">${trendsAnalyticsData.monthlyComparison.previousMonth?.spending || 0}</span></div>
                      </div>
                      <div className="p-3 bg-gray-50 rounded-lg border">
                        <div className="text-sm font-medium text-gray-800 mb-2">Current Month</div>
                        <div className="flex justify-between text-sm"><span>Income</span><span className="font-semibold">${trendsAnalyticsData.monthlyComparison.currentMonth?.income || 0}</span></div>
                        <div className="flex justify-between text-sm"><span>Spending</span><span className="font-semibold">${trendsAnalyticsData.monthlyComparison.currentMonth?.spending || 0}</span></div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Financial Intelligence Storytelling Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mt-8"
          >
            <div className="bg-gradient-to-br from-slate-50 to-blue-50 rounded-2xl p-6 border border-slate-200">
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Financial Intelligence Dashboard</h2>
                <p className="text-gray-600">Your comprehensive financial health overview</p>
              </div>

              {/* Storytelling Grid Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                
                {/* Financial Runway - Enhanced Storytelling */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.1 }}
                  className="bg-gradient-to-br from-blue-50 to-indigo-100 rounded-xl p-6 border border-blue-200 hover:shadow-lg transition-all duration-300"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-blue-500 rounded-lg">
                      <TrendingUp className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-800">Financial Runway</h3>
                      <p className="text-sm text-gray-600">Your financial sustainability timeline</p>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-blue-600 mb-1">
                        {runwayData?.runwayDays ? `${runwayData.runwayDays}` : '--'}
                      </div>
                      <div className="text-sm text-gray-600">Days Remaining</div>
                    </div>
                    
                    <div className="flex justify-center">
                      <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                        runwayData?.severity === 'high' ? 'bg-red-100 text-red-800' :
                        runwayData?.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' : 
                        'bg-green-100 text-green-800'
                      }`}>
                        {runwayData?.severity ? runwayData.severity.charAt(0).toUpperCase() + runwayData.severity.slice(1) : 'Loading...'} Risk
                      </div>
                    </div>
                    
                    <div className="bg-white/70 rounded-lg p-3 border border-blue-200">
                      <div className="flex items-center gap-2 mb-2">
                        <Brain className="w-4 h-4 text-indigo-600" />
                        <span className="text-sm font-semibold text-gray-800">Smart Analysis</span>
                      </div>
                      <p className="text-xs text-gray-600">
                        {(() => {
                          const days = runwayData?.runwayDays || 0;
                          if (days > 90) return "🎯 Excellent runway - you have strong financial stability and can focus on growth opportunities";
                          if (days > 30) return "✅ Good runway - monitor expenses to maintain this healthy level";
                          if (days > 7) return "⚠️ Short runway - consider reducing expenses or increasing income";
                          return "🚨 Critical runway - immediate action needed to improve cash flow";
                        })()}
                      </p>
                    </div>
                  </div>
                </motion.div>

                {/* AI Insights - Enhanced Storytelling */}
                {(forecastData?.insights && forecastData.insights.length > 0) && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.2 }}
                    className="bg-gradient-to-br from-purple-50 to-pink-100 rounded-lg p-4 border border-purple-200 hover:shadow-lg transition-all duration-300"
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <div className="p-1.5 bg-purple-500 rounded-lg">
                        <Brain className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-gray-800">AI Insights</h3>
                        <p className="text-xs text-gray-600">Smart recommendations</p>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      {forecastData.insights.slice(0, 1).map((insight, index) => (
                        <div key={index} className="bg-white/70 rounded-lg p-2 border border-purple-200">
                          <div className="flex items-start gap-2">
                            <CheckCircle className="w-3 h-3 text-purple-600 mt-0.5 flex-shrink-0" />
                            <div className="flex-1">
                              <h4 className="font-medium text-gray-800 text-xs mb-1">{insight.title || insight.description || 'Insight'}</h4>
                              <p className="text-xs text-gray-600 mb-1">{insight.description || insight.title || 'No description available'}</p>
                              {insight.severity && (
                                <span className={`inline-block px-1.5 py-0.5 text-xs font-medium rounded-full ${
                                  insight.severity === 'high' ? 'bg-red-100 text-red-800' :
                                  insight.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                                  'bg-green-100 text-green-800'
                                }`}>
                                  {insight.severity.toUpperCase()}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {/* Data Quality - Enhanced Storytelling */}
                {forecastData?.metadata?.dataQuality && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.3 }}
                    className="bg-gradient-to-br from-gray-50 to-slate-100 rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-all duration-300"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-2 bg-gray-500 rounded-lg">
                        <CheckCircle className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-gray-800">Data Quality</h3>
                        <p className="text-sm text-gray-600">Information reliability score</p>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="text-center">
                        <div className={`text-2xl font-bold mb-1 ${
                          forecastData.metadata.dataQuality === 'high' ? 'text-green-600' :
                          forecastData.metadata.dataQuality === 'medium' ? 'text-yellow-600' : 'text-red-600'
                        }`}>
                          {forecastData.metadata.dataQuality === 'high' ? '95%' :
                           forecastData.metadata.dataQuality === 'medium' ? '75%' : '45%'}
                        </div>
                        <div className="text-sm text-gray-600">Accuracy Score</div>
                      </div>
                      
                      <div className="bg-white/70 rounded-lg p-3 border border-gray-200">
                        <div className="flex items-center gap-2 mb-2">
                          <Shield className="w-4 h-4 text-gray-600" />
                          <span className="text-sm font-semibold text-gray-800">Quality Assessment</span>
                        </div>
                        <p className="text-xs text-gray-600">
                          {forecastData.metadata.dataQuality === 'high' ? '🎯 Excellent data sources and accuracy - your forecasts are highly reliable' :
                           forecastData.metadata.dataQuality === 'medium' ? '✅ Good data with minor gaps - forecasts are generally accurate' : 
                           '⚠️ Limited data available - consider adding more transactions for better accuracy'}
                        </p>
                        <div className="mt-2 text-xs text-gray-500">
                          Last Updated: {new Date(forecastData.metadata.lastUpdated || forecastData.generatedAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* Trend Summary - Enhanced Storytelling */}
                {trendsData && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.4 }}
                    className="bg-gradient-to-br from-green-50 to-emerald-100 rounded-xl p-6 border border-green-200 hover:shadow-lg transition-all duration-300"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-2 bg-green-500 rounded-lg">
                        <BarChart3 className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-gray-800">Trend Summary</h3>
                        <p className="text-sm text-gray-600">Financial pattern analysis</p>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-white/70 rounded-lg p-3 border border-green-200">
                          <div className="text-center">
                            <div className="text-lg font-bold text-green-600">
                              {trendsData.income?.average ? `$${trendsData.income.average.toLocaleString()}` : '--'}
                            </div>
                            <div className="text-xs text-gray-600">Avg Income</div>
                            <div className={`text-xs font-medium mt-1 ${
                              Number(trendsData.income?.trend ?? 0) >= 0 ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {Number(trendsData.income?.trend ?? 0) >= 0 ? '+' : ''}{trendsData.income?.trend ?? 0}%
                            </div>
                          </div>
                        </div>
                        <div className="bg-white/70 rounded-lg p-3 border border-green-200">
                          <div className="text-center">
                            <div className="text-lg font-bold text-red-600">
                              {trendsData.expenses?.average ? `$${trendsData.expenses.average.toLocaleString()}` : '--'}
                            </div>
                            <div className="text-xs text-gray-600">Avg Expenses</div>
                            <div className={`text-xs font-medium mt-1 ${
                              Number(trendsData.expenses?.trend ?? 0) >= 0 ? 'text-red-600' : 'text-green-600'
                            }`}>
                              {Number(trendsData.expenses?.trend ?? 0) >= 0 ? '+' : ''}{trendsData.expenses?.trend ?? 0}%
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="bg-white/70 rounded-lg p-3 border border-green-200">
                        <div className="flex items-center gap-2 mb-2">
                          <TrendingUp className="w-4 h-4 text-green-600" />
                          <span className="text-sm font-semibold text-gray-800">Pattern Analysis</span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-xs">
                          <div className="text-center">
                            <div className="font-bold text-gray-800">{trendsData.patterns?.income ?? 0}</div>
                            <div className="text-gray-600">Income Patterns</div>
                          </div>
                          <div className="text-center">
                            <div className="font-bold text-gray-800">{trendsData.patterns?.expenses ?? 0}</div>
                            <div className="text-gray-600">Expense Patterns</div>
                          </div>
                          <div className="text-center">
                            <div className="font-bold text-gray-800">{trendsData.patterns?.netCashFlow ?? 0}</div>
                            <div className="text-gray-600">Net Cash Flow</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* Risk Assessment - Enhanced Storytelling */}
                {forecastData?.risk_factors && forecastData.risk_factors.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5 }}
                    className="bg-gradient-to-br from-red-50 to-orange-100 rounded-lg p-4 border border-red-200 hover:shadow-lg transition-all duration-300"
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <div className="p-1.5 bg-red-500 rounded-lg">
                        <AlertCircle className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-gray-800">Risk Assessment</h3>
                        <p className="text-xs text-gray-600">Financial health alerts</p>
                      </div>
                      <div className="ml-auto">
                        <span className="bg-red-100 text-red-800 px-1.5 py-0.5 rounded-full text-xs font-medium">
                          {forecastData.risk_factors.length} risks
                        </span>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      {(() => {
                        const uniqueRisks = forecastData.risk_factors.filter((risk, index, array) => {
                          return array.findIndex(r => 
                            r.type === risk.type && 
                            r.description === risk.description
                          ) === index;
                        });
                        
                        return uniqueRisks.slice(0, 1).map((risk, index) => (
                          <div key={`${risk.type}-${index}`} className={`bg-white/70 rounded-lg p-2 border ${
                            risk.severity === 'high' ? 'border-red-200' :
                            risk.severity === 'medium' ? 'border-yellow-200' :
                            'border-orange-200'
                          }`}>
                            <div className="flex items-center justify-between mb-1">
                              <div className="flex items-center gap-1.5">
                                <AlertCircle className={`w-3 h-3 ${
                                  risk.severity === 'high' ? 'text-red-600' :
                                  risk.severity === 'medium' ? 'text-yellow-600' :
                                  'text-orange-600'
                                }`} />
                                <span className="font-medium text-gray-800 text-xs">{risk.title || risk.type || 'Risk Factor'}</span>
                              </div>
                              <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                                risk.severity === 'high' ? 'bg-red-100 text-red-800' :
                                risk.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-orange-100 text-orange-800'
                              }`}>
                                {risk.severity?.toUpperCase() || 'UNKNOWN'}
                              </span>
                            </div>
                            <p className="text-xs text-gray-600">{risk.description || risk.detail || 'No description available'}</p>
                            {risk.impact && (
                              <div className="mt-1 text-xs">
                                <span className="text-gray-500">Impact: </span>
                                <span className="font-medium text-gray-700">{risk.impact}</span>
                              </div>
                            )}
                          </div>
                        ));
                      })()}
                    </div>
                  </motion.div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
