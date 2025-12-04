import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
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
  FileText,
  X
} from "lucide-react";
import { motion } from "framer-motion";
import { AreaChart, Area, LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, PieChart as RechartsPieChart, Pie, Cell, CartesianGrid } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '../components/ui/line-charts-4';
import { toast } from "react-hot-toast";
import apiClient from "../services/api/apiClient";
import { CashFlowService } from "../services/api/cashFlowService";
import { TransactionService } from "../services/api/transactionService";
// Button already imported above
import { useAuth } from "../services/auth/AuthContext";
import { useBills } from "../hooks/useBills";
import { useFinancialDataContext } from "../contexts/FinancialDataContext";
import { useGoals } from "../hooks/useGoals";
import { useTransactions } from "../hooks/useTransactions";
import { useDataRefresh } from "../hooks/useDataRefresh";
// Removed useFinancialData import - using centralized context instead
import PageWrapper from "../components/layout/PageWrapper";
import { useDashboardData } from "../hooks/useDashboardData";
import { useReceipts } from "../hooks/useReceipts";
import { usePlaidCashFlow } from "../hooks/usePlaidCashFlow";
import { BillService } from "../services/api/billService";
import userService from "../services/api/userService";

export default function CashFlow() {
  const [timeframe, setTimeframe] = useState('30');
  const [scenarioAmount, setScenarioAmount] = useState('');
  const [scenarioResult, setScenarioResult] = useState(null);
  const [isLoadingScenario, setIsLoadingScenario] = useState(false);
  const [isScenarioModalOpen, setIsScenarioModalOpen] = useState(false);
  
  // API Data States
  const [forecastData, setForecastData] = useState(null);
  const [scenariosData, setScenariosData] = useState(null);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [trendsAnalyticsData, setTrendsAnalyticsData] = useState(null);
  const [transactionCount, setTransactionCount] = useState(0);
  const [categorySpending, setCategorySpending] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showInsightsPopup, setShowInsightsPopup] = useState(false);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [categoryHover, setCategoryHover] = useState(null);
  const [hoveredCategory, setHoveredCategory] = useState(null);

  // Get authentication state
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  // Real data hooks for comprehensive backend integration
  const { bills: directBills, loading: directBillsLoading } = useBills({}, isAuthenticated);
  const { data: billsDataRaw, loading: billsLoading } = useBills({}, isAuthenticated);
  const { goals, loading: goalsLoading } = useGoals({}, isAuthenticated);
  const { transactions: realTransactions, loading: transactionsLoading } = useTransactions({ limit: 500 }, isAuthenticated);
  const { receipts, loading: receiptsLoading } = useReceipts({}, isAuthenticated);
  
  // Fetch upcoming bills to include future bills in the graph
  const [upcomingBills, setUpcomingBills] = useState([]);
  // Bills fetched via Bills page API endpoint
  const [pageBills, setPageBills] = useState([]);
  const [pageBillsLoading, setPageBillsLoading] = useState(false);
  const [upcomingBillsLoading, setUpcomingBillsLoading] = useState(false);
  
  // Fetch upcoming bills function
  const fetchUpcomingBills = async (days = 365) => {
    if (!isAuthenticated || authLoading) return;
    
    setUpcomingBillsLoading(true);
    try {
      console.log('🔄 CashFlow: Fetching upcoming bills for', days, 'days...');
      const response = await BillService.getUpcomingBills({ days });
      console.log('✅ CashFlow: Upcoming bills response:', response.data);
      
      let bills = [];
      if (response.data && response.data.success) {
        if (Array.isArray(response.data.data)) {
          bills = response.data.data;
        } else if (Array.isArray(response.data.data.bills)) {
          bills = response.data.data.bills;
        } else if (Array.isArray(response.data.data.results)) {
          bills = response.data.data.results;
        }
      }
      
      console.log('✅ CashFlow: Processed upcoming bills:', bills.length, bills);
      setUpcomingBills(bills);
    } catch (error) {
      console.error('❌ CashFlow: Error fetching upcoming bills:', error);
      setUpcomingBills([]);
    } finally {
      setUpcomingBillsLoading(false);
    }
  };

  // Extract Plaid-derived goals from transactions (savings patterns)
  const extractPlaidGoalsFromTransactions = (transactions = []) => {
    console.log('🔄 CashFlow: Extracting Plaid goals from transactions...');
    
    // Group transactions by merchant/category to identify savings patterns
    const savingsPatterns = {};
    const savingsCategories = ['savings', 'investment', 'deposit', 'transfer'];
    
    transactions.forEach(tx => {
      const merchant = (tx.merchant || tx.name || '').toLowerCase();
      const category = (tx.category || '').toLowerCase();
      const amount = Math.abs(Number(tx.amount || 0));
      
      // Look for savings-related transactions
      const isSavings = savingsCategories.some(cat => 
        merchant.includes(cat) || category.includes(cat)
      ) || merchant.includes('savings') || category.includes('savings');
      
      if (isSavings && amount > 0) {
        const key = merchant || category || 'savings';
        if (!savingsPatterns[key]) {
          savingsPatterns[key] = {
            totalAmount: 0,
            count: 0,
            lastDate: null,
            merchant: tx.merchant || tx.name,
            category: tx.category
          };
        }
        
        savingsPatterns[key].totalAmount += amount;
        savingsPatterns[key].count += 1;
        savingsPatterns[key].lastDate = tx.date || tx.createdAt;
      }
    });
    
    // Convert patterns to goal-like objects
    const plaidGoals = Object.entries(savingsPatterns)
      .filter(([key, pattern]) => pattern.count >= 2 && pattern.totalAmount > 100) // At least 2 transactions, $100+ total
      .map(([key, pattern]) => ({
        id: `plaid-goal-${key}`,
        title: `Savings: ${pattern.merchant || key}`,
        targetAmount: pattern.totalAmount * 1.5, // Project 50% more
        currentAmount: pattern.totalAmount,
        monthlyContribution: pattern.totalAmount / Math.max(1, pattern.count),
        targetDate: new Date(Date.now() + 6 * 30 * 24 * 60 * 60 * 1000), // 6 months from now
        category: 'savings',
        isPlaidDerived: true,
        lastContribution: pattern.lastDate
      }));
    
    console.log('✅ CashFlow: Extracted Plaid goals:', plaidGoals.length, plaidGoals);
    return plaidGoals;
  };
  // Use centralized financial data instead of separate API calls
  const { 
    plaidAccounts, 
    plaidTotalBalance, 
    plaidDerivedData,
    transactions: contextTransactions 
  } = useFinancialDataContext();
  
  // Real Plaid cash flow data - this is the main data source now
  const {
    income: plaidIncome,
    expenses: plaidExpenses,
    net: plaidNet,
    currentBalance: plaidCurrentBalance,
    accountCount: plaidAccountCount,
    transactions: plaidTransactions,
    incomeTransactions,
    expenseTransactions,
    loading: plaidCashFlowLoading,
    error: plaidCashFlowError,
    refetch: refetchPlaidCashFlow,
    getMonthlyAverages
  } = usePlaidCashFlow(timeframe);
  
  // Use centralized financial data instead of separate hook
  const financialSummary = plaidDerivedData;
  const derivedData = plaidDerivedData;
  const financialLoading = false; // Data already loaded from context
  
  // Get other data from useDashboardData
  const { 
    financialSummary: dashboardSummary, 
    transactions: dashboardTransactions, 
    analytics: dashboardAnalytics,
    isLoading: dashboardLoading 
  } = useDashboardData();
  
  // Use empty defaults for missing data
  const realAnalytics = dashboardAnalytics || {};
  const financialGoals = [];
  const financialBills = [];

  // Fetch bills via the Bills page API endpoint as an additional source
  useEffect(() => {
    let isMounted = true;
    const fetchPageBills = async () => {
      try {
        setPageBillsLoading(true);
        const res = await FinancialService.getBills();
        const data = res?.data || res?.data?.data || res?.data?.bills || res?.bills || [];
        if (isMounted && Array.isArray(data)) setPageBills(data);
      } catch (_e) {
        if (isMounted) setPageBills([]);
      } finally {
        if (isMounted) setPageBillsLoading(false);
      }
    };
    fetchPageBills();
    return () => { isMounted = false; };
  }, []);
  const realForecast = {};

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
      ...(Array.isArray(contextTransactions) ? contextTransactions : []),
      ...(Array.isArray(realTransactions) ? realTransactions : []),
      ...(Array.isArray(dashboardTransactions) ? dashboardTransactions : [])
    ];
    // Remove duplicates based on id
    const unique = combined.filter((tx, index, self) => 
      index === self.findIndex(t => t.id === tx.id)
    );
    console.log('🔍 CashFlow: Final allTransactions array:', unique.length, 'transactions (includes receipts from context)');
    return unique;
  }, [contextTransactions, realTransactions, dashboardTransactions]);

  // Compute final transaction count (prioritize context data which includes receipts)
  const finalTransactionCount = React.useMemo(() => {
    // Prioritize contextTransactions which include receipts from FinancialDataContext
    const count = contextTransactions?.length || realTransactions?.length || dashboardTransactions?.length || allTransactions?.length || 0;
    console.log('🔍 CashFlow: Final transaction count computed:', count, {
      fromContextTransactions: contextTransactions?.length || 0,
      fromRealTransactions: realTransactions?.length || 0,
      fromDashboard: dashboardTransactions?.length || 0,
      fromAllTransactions: allTransactions?.length || 0,
      usingContextTransactions: !!(contextTransactions?.length)
    });
    return count;
  }, [contextTransactions, realTransactions, dashboardTransactions, allTransactions]);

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

    // Add bills from Bills page API endpoint
    if (Array.isArray(pageBills)) {
      console.log('🔍 CashFlow: pageBills (Bills page API):', pageBills);
      combined.push(...pageBills);
    }
    
    // Add upcoming bills (future bills)
    if (Array.isArray(upcomingBills)) {
      console.log('🔍 CashFlow: upcomingBills (future bills):', upcomingBills);
      combined.push(...upcomingBills);
    }
    
    // Remove duplicates based on id
    const unique = combined.filter((bill, index, self) => 
      index === self.findIndex(b => b.id === bill.id)
    );
    
    console.log('🔍 CashFlow: Final allBills array:', unique.length, 'bills (including future bills)');
    return unique;
  }, [directBills, billsDataRaw, financialBills, upcomingBills, pageBills]);

  const allGoals = React.useMemo(() => {
    // Extract Plaid-derived goals from transactions
    const plaidGoals = extractPlaidGoalsFromTransactions(allTransactions);
    
    const combined = [
      ...(Array.isArray(goals) ? goals : []),
      ...(Array.isArray(financialGoals) ? financialGoals : []),
      ...plaidGoals
    ];
    
    // Process and enhance goals with timeframe calculations
    const processedGoals = combined.map(goal => {
      const targetDate = goal.target_date ? new Date(goal.target_date) : null;
      const currentAmount = goal.current_amount || goal.currentAmount || 0;
      const targetAmount = goal.target_amount || goal.targetAmount || 0;
      const monthlyContribution = goal.monthly_contribution || goal.monthlyContribution || 0;
      
      // Calculate goal completion status and remaining timeframe
      const isCompleted = currentAmount >= targetAmount;
      const remainingAmount = Math.max(0, targetAmount - currentAmount);
      
      // Calculate months remaining based on target date or amount
      let monthsRemaining = 0;
      if (!isCompleted) {
        if (targetDate) {
          const now = new Date();
          monthsRemaining = Math.ceil((targetDate - now) / (1000 * 60 * 60 * 24 * 30.44));
        } else if (monthlyContribution > 0) {
          monthsRemaining = Math.ceil(remainingAmount / monthlyContribution);
        }
      }
      
      return {
        ...goal,
        isCompleted,
        remainingAmount,
        monthsRemaining: Math.max(0, monthsRemaining),
        targetDate,
        currentAmount,
        targetAmount,
        monthlyContribution
      };
    });
    
    // Remove duplicates based on id
    const unique = processedGoals.filter((goal, index, self) => 
      index === self.findIndex(g => g.id === goal.id)
    );
    
    console.log('🔍 CashFlow: Final allGoals array:', unique.length, 'goals');
    console.log('🔍 CashFlow: Goals details:', unique.map(g => ({
      name: g.title || g.name,
      targetAmount: g.targetAmount,
      currentAmount: g.currentAmount,
      monthlyContribution: g.monthlyContribution,
      monthsRemaining: g.monthsRemaining,
      isCompleted: g.isCompleted
    })));
    
    return unique;
  }, [goals, financialGoals, allTransactions]);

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

  // Fetch comprehensive spending by category including transactions, bills, goals, and receipts
  const fetchCategorySpending = async () => {
    try {
      console.log('🚀 Fetching comprehensive category spending...');
      
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      // Expand date range to include more bills - last 60 days and next 90 days
      const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
      const ninetyDaysAhead = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
      
      // Initialize category map with source tracking
      // Key format: "category|source" to track both category and source
      const byCategory = new Map();
      const sourceBreakdown = {
        receipts: { amount: 0, count: 0, items: [] },
        bills: { amount: 0, count: 0, items: [] },
        goals: { amount: 0, count: 0, items: [] },
        transactions: { amount: 0, count: 0, items: [] }
      };
      let totalSpending = 0;
      let itemCount = 0;

      // Get all transactions from various sources (use existing allTransactions from component)
      // Note: allTransactions is already defined in the component scope

      // Process transactions (last 30 days)
      const recentTransactions = (allTransactions || []).filter(tx => {
        const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
        return txDate >= thirtyDaysAgo;
      });

      console.log('📊 Processing transactions:', recentTransactions.length);
      
      // Track receipt IDs that are already in transactions to avoid double counting
      const receiptIdsInTransactions = new Set();
      recentTransactions.forEach(tx => {
        if (tx.receipt_id || tx.isReceipt) {
          receiptIdsInTransactions.add(tx.receipt_id || tx.id);
        }
        // Also check if transaction description matches receipt amount/merchant
        if (tx.description && receipts && receipts.length > 0) {
          receipts.forEach(receipt => {
            const txAmount = Math.abs(parseFloat(tx.amount) || 0);
            const receiptAmount = Math.abs(parseFloat(receipt.amount) || 0);
            // If amounts match and dates are close, likely same transaction
            if (Math.abs(txAmount - receiptAmount) < 0.01) {
              receiptIdsInTransactions.add(receipt.id || receipt._id);
            }
          });
        }
      });

      recentTransactions.forEach(tx => {
        const rawAmount = Number(tx.amount || 0) || 0;
        const type = String(tx.type || tx.transaction_type || tx.tx_type || '').toLowerCase();
        
        // Only process expenses
        let isExpense = false;
        let amount = 0;
        
        if (type) {
          if (type === 'debit' || type === 'expense' || type === 'payment' || type === 'purchase') {
            isExpense = true;
            amount = Math.abs(rawAmount);
          } else if (!type.includes('income') && !type.includes('credit') && !type.includes('deposit')) {
            if (rawAmount >= 0) {
              isExpense = true;
              amount = rawAmount;
            }
          }
        } else {
          if (rawAmount >= 0) {
            isExpense = true;
            amount = rawAmount;
          }
        }
        
        if (isExpense && amount > 0) {
          let category = 'Transaction Expenses';
          
          // Try to categorize based on transaction data
          const txCategory = (tx.category || tx.merchant_category || tx.description || '').toLowerCase();
          if (txCategory.includes('food') || txCategory.includes('restaurant') || txCategory.includes('grocery')) {
            category = 'Food & Dining';
          } else if (txCategory.includes('transport') || txCategory.includes('gas') || txCategory.includes('uber') || txCategory.includes('lyft')) {
            category = 'Transportation';
          } else if (txCategory.includes('entertainment') || txCategory.includes('movie') || txCategory.includes('streaming')) {
            category = 'Entertainment';
          } else if (txCategory.includes('shopping') || txCategory.includes('retail') || txCategory.includes('amazon')) {
            category = 'Shopping';
          } else if (txCategory.includes('health') || txCategory.includes('medical') || txCategory.includes('pharmacy')) {
            category = 'Healthcare';
          } else if (txCategory.includes('education') || txCategory.includes('school') || txCategory.includes('tuition')) {
            category = 'Education';
          } else if (txCategory.includes('travel') || txCategory.includes('hotel') || txCategory.includes('flight')) {
            category = 'Travel';
          } else if (txCategory.includes('home') || txCategory.includes('household')) {
            category = 'Household';
          } else if (tx.isReceipt) {
            category = 'Receipt Expenses';
          }
          
          // Track by category with source
          const categoryKey = `${category}|Transaction`;
          byCategory.set(categoryKey, (byCategory.get(categoryKey) || 0) + amount);
          totalSpending += amount;
          itemCount += 1;
        }
      });

      // Process bills - use existing allBills from component
      // Note: allBills is already defined in the component scope via useMemo
      const billsToProcess = allBills || [];
      console.log('📊 Processing bills:', billsToProcess.length, 'bills found');
      console.log('📊 All bills data:', billsToProcess);
      console.log('📊 Date range for bills:', { sixtyDaysAgo, now, ninetyDaysAhead });
      
      let billsProcessed = 0;
      let billsSkipped = 0;
      
      // Process ALL bills regardless of date - bills are recurring expenses that should be counted
      billsToProcess.forEach(bill => {
        const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
        
        if (amount > 0) {
          billsProcessed++;
          const dueDateStr = bill.due_date || bill.dueDate || bill.nextDueDate || bill.createdAt || bill.created_at;
          let dueDate = new Date();
          
          if (dueDateStr) {
            const parsedDate = new Date(dueDateStr);
            if (!isNaN(parsedDate.getTime())) {
              dueDate = parsedDate;
            }
          }
          
          console.log('✅ Processing bill:', bill.name || bill.description || 'Unnamed Bill', 'Amount:', amount, 'Due:', dueDate);
          
          let category = 'Bills & Utilities';
          
          // Categorize bills
          const billName = (bill.name || bill.description || '').toLowerCase();
          const billCategory = (bill.category || '').toLowerCase();
          
          if (billName.includes('rent') || billName.includes('mortgage') || billName.includes('housing')) {
            category = 'Housing';
          } else if (billName.includes('electric') || billName.includes('gas') || billName.includes('water') || billName.includes('utility') || billCategory === 'utilities') {
            category = 'Utilities';
          } else if (billName.includes('insurance') || billCategory === 'insurance') {
            category = 'Insurance';
          } else if (billName.includes('phone') || billName.includes('internet') || billName.includes('cable') || billCategory === 'communications') {
            category = 'Communications';
          } else if (billName.includes('loan') || billName.includes('credit') || billName.includes('payment') || billCategory === 'debt') {
            category = 'Debt Payments';
          } else if (billCategory === 'food' || billCategory === 'dining') {
            category = 'Food';
          } else if (billCategory === 'transport' || billCategory === 'transportation') {
            category = 'Transport';
          } else if (billCategory === 'entertainment') {
            category = 'Entertainment';
          } else if (billCategory === 'shopping') {
            category = 'Shopping';
          } else if (billCategory === 'health' || billCategory === 'healthcare') {
            category = 'Healthcare';
          }
          
          // Track by category with source
          const categoryKey = `${category}|Bill`;
          byCategory.set(categoryKey, (byCategory.get(categoryKey) || 0) + amount);
          totalSpending += amount;
          itemCount += 1;
          
          // Track bill details
          sourceBreakdown.bills.amount += amount;
          sourceBreakdown.bills.count += 1;
          sourceBreakdown.bills.items.push({
            id: bill.id || bill._id,
            name: bill.name || bill.description || 'Bill',
            amount: amount,
            dueDate: dueDate,
            category: category
          });
        } else {
          console.log('⚠️ Bill has zero or negative amount:', bill.name || bill.description || 'Unnamed Bill');
          billsSkipped++;
        }
      });
      
      console.log('📊 Bills processing summary:', { 
        total: billsToProcess.length, 
        processed: billsProcessed, 
        skipped: billsSkipped,
        billsTotal: sourceBreakdown.bills.amount,
        billsCount: sourceBreakdown.bills.count
      });

      // Process goals (monthly contributions)
      console.log('📊 Processing goals:', (goals || []).length);
      (goals || []).forEach(goal => {
        const targetDate = goal.target_date ? new Date(goal.target_date) : null;
        const isActive = !targetDate || targetDate >= thirtyDaysAgo;
        
        if (isActive) {
          const contribution = goal.monthly_contribution || goal.monthlyContribution || 0;
          if (contribution > 0) {
            let category = 'Savings Goals';
            
            // Categorize goals
            const goalName = (goal.title || goal.name || '').toLowerCase();
            if (goalName.includes('emergency') || goalName.includes('safety')) {
              category = 'Emergency Fund';
            } else if (goalName.includes('vacation') || goalName.includes('travel')) {
              category = 'Travel Goals';
            } else if (goalName.includes('home') || goalName.includes('house')) {
              category = 'Home Goals';
            } else if (goalName.includes('car') || goalName.includes('vehicle')) {
              category = 'Vehicle Goals';
            } else if (goalName.includes('education') || goalName.includes('school')) {
              category = 'Education Goals';
            } else if (goalName.includes('retirement')) {
              category = 'Retirement Savings';
            }
            
            // Track by category with source
            const categoryKey = `${category}|Goal`;
            byCategory.set(categoryKey, (byCategory.get(categoryKey) || 0) + contribution);
            totalSpending += contribution;
            itemCount += 1;
            
            // Track goal details
            sourceBreakdown.goals.amount += contribution;
            sourceBreakdown.goals.count += 1;
            sourceBreakdown.goals.items.push({
              id: goal.id || goal._id,
              name: goal.title || goal.name || 'Goal',
              amount: contribution,
              category: category
            });
          }
        }
      });
      
      // Track transaction details (exclude receipts already counted)
      recentTransactions.forEach(tx => {
        const rawAmount = Number(tx.amount || 0) || 0;
        const type = String(tx.type || tx.transaction_type || tx.tx_type || '').toLowerCase();
        
        let isExpense = false;
        let amount = 0;
        
        if (type) {
          if (type === 'debit' || type === 'expense' || type === 'payment' || type === 'purchase') {
            isExpense = true;
            amount = Math.abs(rawAmount);
          } else if (!type.includes('income') && !type.includes('credit') && !type.includes('deposit')) {
            if (rawAmount >= 0) {
              isExpense = true;
              amount = rawAmount;
            }
          }
        } else {
          if (rawAmount >= 0) {
            isExpense = true;
            amount = rawAmount;
          }
        }
        
        if (isExpense && amount > 0) {
          // Only track if not a receipt (receipts are tracked separately)
          if (!tx.receipt_id && !tx.isReceipt && !receiptIdsInTransactions.has(tx.id)) {
            sourceBreakdown.transactions.amount += amount;
            sourceBreakdown.transactions.count += 1;
            sourceBreakdown.transactions.items.push({
              id: tx.id || tx._id,
              name: tx.description || tx.merchant_name || tx.name || 'Transaction',
              amount: amount,
              date: new Date(tx.date || tx.createdAt || tx.transaction_date),
              category: tx.category || 'Transaction Expenses'
            });
          }
        }
      });

      // Process receipts (last 30 days) - only count receipts NOT already in transactions
      console.log('📊 Processing receipts:', (receipts || []).length);
      (receipts || []).forEach(receipt => {
        const receiptId = receipt.id || receipt._id;
        // Skip if this receipt is already counted in transactions
        if (receiptIdsInTransactions.has(receiptId)) {
          return;
        }
        
        const receiptDate = new Date(receipt.date || receipt.uploadDate || receipt.createdAt);
        if (receiptDate >= thirtyDaysAgo) {
          const amount = typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0);
          if (amount > 0) {
            let category = 'Receipt Expenses';
            
            // Categorize receipts
            const vendorName = (receipt.vendorName || receipt.merchant || '').toLowerCase();
            const receiptCategory = (receipt.category || '').toLowerCase();
            
            if (receiptCategory.includes('food') || receiptCategory.includes('restaurant') || vendorName.includes('restaurant') || vendorName.includes('food')) {
              category = 'Food';
            } else if (receiptCategory.includes('gas') || receiptCategory.includes('fuel') || vendorName.includes('gas')) {
              category = 'Transport';
            } else if (receiptCategory.includes('grocery') || vendorName.includes('grocery') || vendorName.includes('supermarket')) {
              category = 'Food';
            } else if (receiptCategory.includes('shopping') || vendorName.includes('store') || vendorName.includes('retail')) {
              category = 'Shopping';
            } else if (receiptCategory.includes('pharmacy') || vendorName.includes('pharmacy') || vendorName.includes('drug')) {
              category = 'Healthcare';
            }
            
            // Track by category with source
            const categoryKey = `${category}|Receipt`;
            byCategory.set(categoryKey, (byCategory.get(categoryKey) || 0) + amount);
            totalSpending += amount;
            itemCount += 1;
            
            // Track receipt details
            sourceBreakdown.receipts.amount += amount;
            sourceBreakdown.receipts.count += 1;
            sourceBreakdown.receipts.items.push({
              id: receiptId,
              name: receipt.vendorName || receipt.merchant || 'Receipt',
              amount: amount,
              date: receiptDate,
              category: category
            });
          }
        }
      });

      // Convert to array and parse category and source
      const categories = Array.from(byCategory.entries())
        .map(([categoryKey, amount]) => {
          const [category, source] = categoryKey.split('|');
          return {
            category,
            source: source || 'Other',
            amount,
            percentage: totalSpending > 0 ? (amount / totalSpending) * 100 : 0
          };
        })
        .sort((a, b) => b.amount - a.amount);

      const summary = {
        transactionCount: itemCount,
        averageTransaction: itemCount > 0 ? totalSpending / itemCount : 0,
        topCategory: categories[0]?.category || null,
        totalItems: itemCount,
        sourceBreakdown: sourceBreakdown
      };

      console.log('✅ Comprehensive category spending computed:', { 
        totalSpending, 
        categories: categories.length, 
        summary,
        sourceBreakdown: {
          receipts: { amount: sourceBreakdown.receipts.amount, count: sourceBreakdown.receipts.count },
          bills: { amount: sourceBreakdown.bills.amount, count: sourceBreakdown.bills.count },
          goals: { amount: sourceBreakdown.goals.amount, count: sourceBreakdown.goals.count },
          transactions: { amount: sourceBreakdown.transactions.amount, count: sourceBreakdown.transactions.count }
        },
        breakdown: categories.map(c => `${c.category}: $${c.amount.toFixed(2)} (${c.percentage.toFixed(1)}%)`)
      });
      
      setCategorySpending({ totalSpending, categories, summary, sourceBreakdown });
    } catch (err) {
      console.error('❌ Error computing comprehensive category spending:', err);
      setCategorySpending(null);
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
          fetchScenarios(),
          fetchAnalytics(),
          fetchTrendsAnalytics(),
          fetchTransactionCount(),
          fetchCategorySpending()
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

  // Subscribe to automatic data refresh (every 15 minutes or on token refresh)
  useDataRefresh(() => {
    if (isAuthenticated && !authLoading) {
      console.log('🔄 CashFlow: Auto-refreshing cash flow data...');
      Promise.all([
        fetchUserProfile(),
        fetchForecast(),
        fetchScenarios(),
        fetchAnalytics(),
        fetchTrendsAnalytics(),
        fetchTransactionCount(),
        fetchUpcomingBills(365),
        fetchCategorySpending()
      ]).catch(error => {
        console.error('❌ CashFlow: Error during auto-refresh:', error);
      });
    }
  }, [isAuthenticated, authLoading]);

  // Update transaction count when allTransactions changes (primary source)
  useEffect(() => {
    if (allTransactions && allTransactions.length >= 0) {
      console.log('🔄 Updating transaction count from allTransactions:', allTransactions.length);
      setTransactionCount(allTransactions.length);
    }
  }, [allTransactions]);

  // Recalculate category spending when transactions, bills, goals, or receipts change
  useEffect(() => {
    if (isAuthenticated && !authLoading && (allTransactions?.length > 0 || allBills?.length > 0 || goals?.length > 0 || receipts?.length > 0)) {
      console.log('🔄 Recalculating category spending due to data changes...');
      fetchCategorySpending();
    }
  }, [allTransactions, allBills, goals, receipts, isAuthenticated, authLoading]);

  // Lock body scroll when scenario modal is open
  useEffect(() => {
    if (isScenarioModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    
    // Cleanup on unmount
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isScenarioModalOpen]);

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

  // Fetch upcoming bills when component mounts
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      console.log('🔄 CashFlow: Fetching upcoming bills for graph...');
      fetchUpcomingBills(365); // Fetch bills for the next year
    }
  }, [isAuthenticated, authLoading]);

  // Force refresh tiles when key data changes
  useEffect(() => {
    console.log('🔄 CashFlow: Key data changed, refreshing tiles...', {
      plaidAccounts: plaidAccounts?.length || 0,
      plaidTotalBalance,
      allBills: allBills.length,
      allGoals: allGoals.length,
      allTransactions: allTransactions.length,
      allReceipts: allReceipts.length
    });
  }, [plaidAccounts, plaidTotalBalance, allBills, allGoals, allTransactions, allReceipts]);

  // Removed old standalone tile calculations. Tiles now strictly derive from chart data below.

  // Helper function to format date with ordinal suffix (1st, 2nd, 3rd, 4th, etc.)
  const formatDateWithOrdinal = (date) => {
    if (!date) return '';
    const dateObj = date instanceof Date ? date : new Date(date);
    if (isNaN(dateObj.getTime())) return '';
    const day = dateObj.getDate();
    const suffix = day % 10 === 1 && day % 100 !== 11 ? 'st' :
                   day % 10 === 2 && day % 100 !== 12 ? 'nd' :
                   day % 10 === 3 && day % 100 !== 13 ? 'rd' : 'th';
    return `${day}${suffix}`;
  };

  // Generate chart data from real backend data and forecast
  const chartData = React.useMemo(() => {
    console.log('🔍 CashFlow: Generating chart data with Plaid + backend');
    console.log('🔍 CashFlow: allBills:', allBills.length, 'allGoals:', allGoals.length, 'allTransactions:', allTransactions.length, 'allReceipts:', allReceipts.length);
    
    // Log goal details for debugging
    const activeGoals = allGoals.filter(g => !g.isCompleted);
    const completedGoals = allGoals.filter(g => g.isCompleted);
    console.log('🔍 CashFlow: Active goals:', activeGoals.length, activeGoals.map(g => ({
      name: g.title || g.name,
      monthsRemaining: g.monthsRemaining,
      isPlaidDerived: g.isPlaidDerived
    })));
    console.log('🔍 CashFlow: Completed goals:', completedGoals.length);
    
    // Prefer Plaid totals when available
    const plaidCurrent = plaidDerivedData?.totalCurrentBalance ?? plaidTotalBalance ?? 0;
    const baseBalance = (plaidCurrent > 0 ? plaidCurrent : null) ||
                      financialSummary?.currentBalance || 
                      derivedData?.currentBalance || 
                      dashboardSummary?.currentBalance || 
                      0;
    
    // If base balance is 0 or very low, start with a more realistic balance
    // This prevents the graph from starting at negative values
    const effectiveStartingBalance = baseBalance === 0 ? 1000 : Math.max(baseBalance, 500);
    
    console.log('🔍 CashFlow: Base balance:', baseBalance, 'Effective starting balance:', effectiveStartingBalance);
    
    // If we have live Plaid transactions, build the series directly from them so tiles and graph match
    if (Array.isArray(plaidTransactions) && plaidTransactions.length > 0) {
      try {
        const now = new Date();
        const plaidDays = 
          timeframe === '1' ? 1 :
          timeframe === '7' ? 7 : 
          timeframe === '30' ? 30 :
          timeframe === '90' ? 90 :
          timeframe === '365' ? 365 : 30;

        // Build a bucket for each day in range (earliest -> latest)
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (plaidDays - 1));
        const dayKeys = [];
        for (let i = 0; i < plaidDays; i++) {
          const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
          const key = d.toISOString().slice(0, 10);
          dayKeys.push(key);
        }

        const buckets = Object.fromEntries(dayKeys.map(k => [k, { income: 0, expenses: 0, net: 0, dateObj: new Date(k) }]));

        // Filter transactions into timeframe and aggregate by day (normalize shape)
        plaidTransactions.forEach(tx => {
          const d = new Date(tx.date || tx.createdAt || tx.transaction_date);
          if (d < new Date(start)) return;
          if (d > now) return;
          const key = d.toISOString().slice(0, 10);
          if (!buckets[key]) return;

          const rawAmount = Number(tx.amount || 0) || 0;
          const type = String(tx.type || tx.transaction_type || tx.tx_type || '').toLowerCase();

          // In Plaid, expenses are often positive amounts; use type to determine sign
          let signed = rawAmount;
          if (type) {
            if (type === 'income' || type === 'credit') signed = Math.abs(rawAmount);
            else if (type === 'debit' || type === 'expense' || type === 'payment') signed = -Math.abs(rawAmount);
          } else {
            // Fallback: treat positive as expense (negative net), negative as income
            signed = rawAmount >= 0 ? -Math.abs(rawAmount) : Math.abs(rawAmount);
          }

          if (signed >= 0) buckets[key].income += Math.abs(signed); else buckets[key].expenses += Math.abs(signed);
          buckets[key].net += signed;
        });

        // Compute starting balance so that ending balance equals current Plaid balance
        const plaidEnding = Number(plaidCurrentBalance ?? plaidDerivedData?.totalCurrentBalance ?? plaidTotalBalance ?? 0);
        const totalDelta = dayKeys.reduce((s, k) => s + (buckets[k]?.net || 0), 0);
        let running = Math.round(plaidEnding - totalDelta);

        const series = dayKeys.map((k, idx) => {
          running += buckets[k].net;
          return {
            date: buckets[k].dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            day: formatDateWithOrdinal(buckets[k].dateObj),
            balance: Math.round(running),
            income: Math.round(buckets[k].income),
            expenses: Math.round(buckets[k].expenses),
            events: []
          };
        });

        // Ensure we always return something usable
        if (series.length > 0) return series;
      } catch (_e) {
        console.warn('⚠️ CashFlow: Plaid-driven chart generation failed, falling back to existing logic');
      }
    }

    // If Plaid tx are unavailable, drive the chart directly from unified transactions list
    if (Array.isArray(allTransactions) && allTransactions.length > 0) {
      try {
        const now = new Date();
        const rangeDays = 
          timeframe === '1' ? 1 :
          timeframe === '7' ? 7 :
          timeframe === '30' ? 30 :
          timeframe === '90' ? 90 :
          timeframe === '365' ? 365 : 30;

        // Build daily keys for the selected range
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (rangeDays - 1));
        const dayKeys = [];
        for (let i = 0; i < rangeDays; i++) {
          const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
          dayKeys.push(d.toISOString().slice(0, 10));
        }

        const buckets = Object.fromEntries(dayKeys.map(k => [k, { income: 0, expenses: 0, net: 0, dateObj: new Date(k) }]));

        // Aggregate by transaction type/date: credits increase balance, debits decrease
        allTransactions.forEach(tx => {
          const d = new Date(tx.date || tx.createdAt || tx.transaction_date);
          if (d < new Date(start) || d > now) return;
          const key = d.toISOString().slice(0, 10);
          if (!buckets[key]) return;

          const rawAmount = Number(tx.amount || 0) || 0;
          const type = String(tx.type || tx.transaction_type || '').toLowerCase();

          // Normalize sign using type when available; default to positive=credit, negative=debit
          let signed = rawAmount;
          if (type) {
            if (type === 'income' || type === 'credit') signed = Math.abs(rawAmount);
            else if (type === 'debit' || type === 'expense' || type === 'payment') signed = -Math.abs(rawAmount);
          }

          if (signed >= 0) buckets[key].income += Math.abs(signed); else buckets[key].expenses += Math.abs(signed);
          buckets[key].net += signed;
        });

        // Choose an ending balance; prefer Plaid when present, otherwise use summaries
        const endingBalance = Number(
          plaidCurrentBalance ??
          plaidDerivedData?.totalCurrentBalance ??
          plaidTotalBalance ??
          financialSummary?.currentBalance ??
          derivedData?.currentBalance ??
          dashboardSummary?.currentBalance ??
          0
        );

        const totalDelta = dayKeys.reduce((sum, k) => sum + (buckets[k]?.net || 0), 0);
        let running = Math.round(endingBalance - totalDelta);

        const series = dayKeys.map((k, idx) => {
          running += buckets[k].net;
          return {
            date: buckets[k].dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            day: formatDateWithOrdinal(buckets[k].dateObj),
            balance: Math.round(running),
            income: Math.round(buckets[k].income),
            expenses: Math.round(buckets[k].expenses),
            events: []
          };
        });

        if (series.length > 0) return series;
      } catch (_e2) {
        console.warn('⚠️ CashFlow: allTransactions-driven chart generation failed, continuing with forecast logic');
      }
    }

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
    
      // Receipts are now included in allTransactions from FinancialDataContext, so we don't count them separately
      // This prevents double counting in the spending analysis
      
      return { billsTotal, goalsTotal, transactionExpenses, receiptsTotal: 0, total: billsTotal + goalsTotal + transactionExpenses };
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
          dayEvents.push({ 
            type: 'bill', 
            name: bill.name || 'Bill', 
            amount, 
            date: new Date(bill.due_date || bill.dueDate),
            isFuture: new Date(bill.due_date || bill.dueDate) > new Date()
          });
        });
        
        // Log bills for debugging
        if (billsForDay.length > 0) {
          console.log('📅 Bills for', targetDate.toLocaleDateString(), ':', billsForDay.map(b => ({
            name: b.name,
            amount: b.amount,
            dueDate: b.due_date || b.dueDate,
            isFuture: new Date(b.due_date || b.dueDate) > new Date()
          })));
        }
        
        // Check goal contributions on this day (with proper timeframe calculation)
        const goalsForDay = allGoals.filter(goal => {
          const targetDate = goal.target_date ? new Date(goal.target_date) : null;
          const contributionDay = goal.contribution_day || goal.contributionDay || 1;
          const currentAmount = goal.current_amount || goal.currentAmount || 0;
          const targetAmount = goal.target_amount || goal.targetAmount || 0;
          const monthlyContribution = goal.monthly_contribution || goal.monthlyContribution || 0;
          
          // Check if goal is still active (not completed)
          const isGoalCompleted = currentAmount >= targetAmount;
          if (isGoalCompleted) return false;
          
          // Check if we're within the goal's timeframe
          const isWithinTimeframe = !targetDate || targetDate >= dayStart;
          if (!isWithinTimeframe) return false;
          
          // Check if it's the contribution day (1st of month or custom day)
          const isContributionDay = dayStart.getDate() === contributionDay || dayStart.getDate() === 1;
          
          // For Plaid-derived goals, check if we should continue contributing
          if (goal.isPlaidDerived) {
            const monthsRemaining = goal.monthsRemaining || 0;
            const isStillActive = monthsRemaining > 0;
            return isContributionDay && isStillActive;
          }
          
          return isContributionDay;
        });
        
        goalsForDay.forEach(goal => {
          const amount = goal.monthly_contribution || goal.monthlyContribution || 0;
          const targetDate = goal.target_date ? new Date(goal.target_date) : null;
          const currentAmount = goal.current_amount || goal.currentAmount || 0;
          const targetAmount = goal.target_amount || goal.targetAmount || 0;
          const remainingAmount = targetAmount - currentAmount;
          
          // Calculate remaining months until goal completion
          const monthsRemaining = targetDate ? 
            Math.ceil((targetDate - dayStart) / (1000 * 60 * 60 * 24 * 30.44)) : 
            Math.ceil(remainingAmount / amount);
          
          dayExpenses += amount;
          dayEvents.push({ 
            type: 'goal', 
            name: goal.title || goal.name || 'Goal', 
            amount, 
            date: dayStart,
            targetDate: targetDate,
            monthsRemaining: Math.max(0, monthsRemaining),
            isActive: true
          });
        });
        
        // Log goals for debugging
        if (goalsForDay.length > 0) {
          console.log('📅 Goals for', targetDate.toLocaleDateString(), ':', goalsForDay.map(g => ({
            name: g.title || g.name,
            amount: g.monthly_contribution || g.monthlyContribution,
            targetDate: g.target_date,
            currentAmount: g.current_amount || g.currentAmount,
            targetAmount: g.target_amount || g.targetAmount,
            monthsRemaining: g.target_date ? Math.ceil((new Date(g.target_date) - dayStart) / (1000 * 60 * 60 * 24 * 30.44)) : 'N/A'
          })));
        }
        
        // Check transactions on this day (including future transactions from Plaid)
        const transactionsForDay = allTransactions.filter(tx => {
          const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
          return txDate >= dayStart && txDate <= dayEnd;
        });
        transactionsForDay.forEach(tx => {
          const amount = Math.abs(Number(tx.amount || 0));
          dayExpenses += amount;
          dayEvents.push({ 
            type: 'transaction', 
            name: tx.merchant || tx.name || 'Transaction', 
            amount, 
            date: new Date(tx.date || tx.createdAt),
            isFuture: new Date(tx.date || tx.createdAt) > new Date()
          });
        });
        
        // Log transactions for debugging
        if (transactionsForDay.length > 0) {
          console.log('📅 Transactions for', targetDate.toLocaleDateString(), ':', transactionsForDay.map(tx => ({
            name: tx.merchant || tx.name,
            amount: tx.amount,
            date: tx.date || tx.createdAt,
            isFuture: new Date(tx.date || tx.createdAt) > new Date()
          })));
        }
        
        // Receipts are now included in allTransactions from FinancialDataContext, so we don't process them separately
        // This prevents double counting in the spending analysis
        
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
    
    console.log('🔍 CashFlow: Live data metrics - Plaid:', { plaidTotalBalance, plaidCurrent: plaidCurrent });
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
            day: formatDateWithOrdinal(event.date),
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
            day: formatDateWithOrdinal(event.date),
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
            day: formatDateWithOrdinal(event.date),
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
            day: formatDateWithOrdinal(event.date),
            income: Math.round(event.dayIncome),
            expenses: Math.round(event.dayExpenses),
            events: event.events
          };
        });
      }
      
      // Default for when forecast array exists but timeframe isn't one of the above
      return balances.slice(0, daysToShow).map((item, index) => {
        const date = item.date ? new Date(item.date) : new Date(Date.now() + (index * 24 * 60 * 60 * 1000));
        return {
          date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          balance: Math.round(item.balance || item.runningBalance || item.amount || item.projected_balance || 0),
          day: formatDateWithOrdinal(date)
        };
      });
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
      // Use the same sequenced event calculation as other timeframes to ensure parity
      const sequencedEvents = createDateSequencedForecast(1);
      let runningBalance = startingBalance;
      return sequencedEvents.map((event) => {
        runningBalance += event.netChange;
        return {
          date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          balance: Math.round(runningBalance),
          day: formatDateWithOrdinal(event.date),
          income: Math.round(event.dayIncome),
          expenses: Math.round(event.dayExpenses),
          events: event.events
        };
      });
    }
    
    if (timeframe === '7') {
      // Use date-sequenced forecast for next 7 days from today
      const sequencedEvents = createDateSequencedForecast(7);
      let runningBalance = startingBalance;
      
      return sequencedEvents.map((event, index) => {
        runningBalance += event.netChange;
        return {
          date: event.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          balance: Math.round(runningBalance),
          day: formatDateWithOrdinal(event.date),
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
        day: formatDateWithOrdinal(date)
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

  // Use live transactions/Plaid for tile values (timeframe-aware)
  const tileValues = React.useMemo(() => {
    // Calculate comprehensive expenses and income from Plaid data for the selected timeframe
    const now = new Date();
    const days = timeframe === '1' ? 1 : timeframe === '7' ? 7 : timeframe === '30' ? 30 : timeframe === '90' ? 90 : timeframe === '365' ? 365 : 30;
    const start = new Date(now);
    start.setDate(start.getDate() - (days - 1));
    start.setHours(0, 0, 0, 0);
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    
    // Filter transactions for the selected timeframe
    const timeframeTransactions = Array.isArray(allTransactions) ? allTransactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
      return txDate >= start && txDate <= end;
    }) : [];
    
    // Filter receipts for the selected timeframe
    const timeframeReceipts = Array.isArray(receipts) ? receipts.filter(receipt => {
      const receiptDate = new Date(receipt.uploadDate || receipt.createdAt || receipt.date);
      return receiptDate >= start && receiptDate <= end;
    }) : [];
    
    // Track receipts already in transactions to avoid duplicates
    const receiptIdsInTransactions = new Set();
    timeframeTransactions.forEach(tx => {
      if (tx.receipt_id || tx.isReceipt) {
        receiptIdsInTransactions.add(tx.receipt_id || tx.id);
      }
      // Also check if transaction description matches receipt amount/merchant
      if (tx.description || tx.merchant || tx.name) {
        timeframeReceipts.forEach(receipt => {
          const txAmount = Math.abs(parseFloat(tx.amount) || 0);
          const receiptAmount = Math.abs(parseFloat(receipt.amount) || 0);
          // If amounts match and dates are close, likely same transaction
          if (Math.abs(txAmount - receiptAmount) < 0.01) {
            receiptIdsInTransactions.add(receipt.id || receipt._id);
          }
        });
      }
    });
    
    // Calculate income from Plaid transactions (using improved detection logic)
    const timeframeIncome = timeframeTransactions.reduce((sum, tx) => {
      const rawAmount = Number(tx.amount) || 0;
      const type = String(tx.type || tx.transaction_type || tx.tx_type || '').toLowerCase();
      const description = String(tx.description || tx.merchant || tx.name || '').toLowerCase();
      
      // Determine if this is income/deposit
      let isIncome = false;
      
      // Check transaction type for income indicators
      if (type === 'income' || type === 'credit' || type === 'deposit' || type === 'transfer' || type === 'refund') {
        isIncome = true;
      }
      
      // Check description for income keywords
      if (!isIncome) {
        if (description.includes('deposit') || description.includes('salary') || 
            description.includes('payroll') || description.includes('paycheck') ||
            description.includes('income') || description.includes('refund') ||
            description.includes('interest') || description.includes('dividend') ||
            description.includes('transfer in') || description.includes('credit')) {
          isIncome = true;
        } else if (description.includes('purchase') || description.includes('payment') ||
                   description.includes('bill') || description.includes('fee') ||
                   description.includes('charge') || description.includes('withdrawal') ||
                   description.includes('debit')) {
          // This is expense, not income
          isIncome = false;
        }
      }
      
      // Fallback: use amount sign (in Plaid, negative amounts are often income)
      if (!isIncome && type === '') {
        if (rawAmount < 0) {
          isIncome = true;
        }
      }
      
      if (isIncome) {
        return sum + Math.abs(rawAmount);
      }
      return sum;
    }, 0);
    
    // Calculate expenses from Plaid transactions (using improved detection logic)
    const timeframeTransactionExpenses = timeframeTransactions.reduce((sum, tx) => {
      const rawAmount = Number(tx.amount) || 0;
      const type = String(tx.type || tx.transaction_type || tx.tx_type || '').toLowerCase();
      const description = String(tx.description || tx.merchant || tx.name || '').toLowerCase();
      
      // Determine if this is an expense
      let isExpense = false;
      
      // Check transaction type for expense indicators
      if (type === 'debit' || type === 'expense' || type === 'payment' || type === 'purchase' || type === 'withdrawal') {
        isExpense = true;
      }
      
      // Check description for expense keywords
      if (!isExpense) {
        if (description.includes('purchase') || description.includes('payment') ||
            description.includes('bill') || description.includes('fee') ||
            description.includes('charge') || description.includes('withdrawal') ||
            description.includes('debit')) {
          isExpense = true;
        } else if (description.includes('deposit') || description.includes('salary') || 
                   description.includes('payroll') || description.includes('paycheck') ||
                   description.includes('income') || description.includes('refund') ||
                   description.includes('interest') || description.includes('dividend') ||
                   description.includes('transfer in') || description.includes('credit')) {
          // This is income, not expense
          isExpense = false;
        }
      }
      
      // Fallback: use amount sign (in Plaid, positive amounts are often expenses)
      if (!isExpense && type === '') {
        if (rawAmount > 0) {
          isExpense = true;
        }
      }
      
      if (isExpense) {
        return sum + Math.abs(rawAmount);
      }
      return sum;
    }, 0);
    
    // Calculate expenses from receipts (not already in transactions)
    const timeframeReceiptExpenses = timeframeReceipts.reduce((sum, receipt) => {
      const receiptId = receipt.id || receipt._id;
      if (!receiptIdsInTransactions.has(receiptId)) {
        const amount = Math.abs(parseFloat(receipt.amount) || 0);
        return sum + amount;
      }
      return sum;
    }, 0);
    
    // Calculate bills paid in the timeframe
    const timeframeBillsTotal = Array.isArray(allBills) ? allBills.reduce((sum, bill) => {
      const billDate = new Date(bill.dueDate || bill.date || bill.createdAt || bill.paidDate);
      const billStatus = bill.status || 'pending';
      
      // Include bills that were paid during this timeframe
      if (billStatus === 'paid' && bill.paidDate) {
        const paidDate = new Date(bill.paidDate);
        if (paidDate >= start && paidDate <= end) {
          const amount = Math.abs(parseFloat(bill.amount) || 0);
          return sum + amount;
        }
      }
      
      // Include bills that are due during this timeframe (for unpaid bills)
      if (billStatus !== 'paid' && billStatus !== 'cancelled') {
        if (billDate >= start && billDate <= end) {
          const amount = Math.abs(parseFloat(bill.amount) || 0);
          return sum + amount;
        }
      }
      
      return sum;
    }, 0) : 0;
    
    // Total expenses = transaction expenses + receipt expenses + bills
    const totalExpenses = timeframeTransactionExpenses + timeframeReceiptExpenses + timeframeBillsTotal;
    
    // Net cash flow = income - expenses
    const netCashFlow = timeframeIncome - totalExpenses;
    
    console.log('✅ CashFlow: Using Plaid data for tiles (timeframe-aware):', {
      timeframe: `${days} days`,
      income: timeframeIncome,
      expenses: totalExpenses,
      net: netCashFlow,
      breakdown: {
        transactionExpenses: timeframeTransactionExpenses,
        receiptExpenses: timeframeReceiptExpenses,
        bills: timeframeBillsTotal
      }
    });
    
    return {
      income: Math.round(timeframeIncome),
      expenses: Math.round(totalExpenses),
      net: Math.round(netCashFlow)
    };
  }, [allBills, allTransactions, receipts, timeframe]);

  // Use real Plaid balance data for tiles
  const tileBalances = React.useMemo(() => {
    // Prioritize real Plaid balance data
    if (plaidCurrentBalance > 0) {
      console.log('✅ CashFlow: Using real Plaid balance for tiles:', plaidCurrentBalance);
      return {
        start: plaidCurrentBalance,
        end: plaidCurrentBalance,
        delta: 0 // Current balance doesn't change in this context
      };
    }

    // Fallback to chart data if no Plaid balance available
    if (!Array.isArray(chartData) || chartData.length === 0) {
      return { start: 0, end: 0, delta: 0 };
    }
    const start = Number(chartData[0]?.balance || 0);
    const end = Number(chartData[chartData.length - 1]?.balance || 0);
    return {
      start: Math.round(start),
      end: Math.round(end),
      delta: Math.round(end - start)
    };
  }, [plaidCurrentBalance, chartData]);

  // Generate expense breakdown (Bills next 30 days + Transactions in timeframe; goals excluded)
  const expenseBreakdown = React.useMemo(() => {
    console.log('🔍 CashFlow: Generating expense breakdown (Bills next 30d + Goals + Transactions timeframe).');

    const colors = ['#4f46e5', '#10b981', '#3b82f6']; // bills, goals, transactions

    // 2) Fallback to backend/timeframe computation if chart events are not available
    const now = new Date();
    let timeframeStart = new Date();
    let timeframeEnd = now;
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

    // Merge live bills with upcomingBills to ensure near-term bills are counted
    const mergedBills = [
      ...(Array.isArray(allBills) ? allBills : []),
      ...(Array.isArray(upcomingBills) ? upcomingBills : [])
    ];
    // De-duplicate by id/name+date to avoid double counting
    const uniqueBills = mergedBills.filter((bill, idx, arr) => {
      const key = `${bill.id || bill._id || bill.name}-${bill.due_date || bill.dueDate || bill.nextDueDate}`;
      return idx === arr.findIndex(b => `${b.id || b._id || b.name}-${b.due_date || b.dueDate || b.nextDueDate}` === key);
    });

    // Bills: upcoming NEXT 30 days only
    const thirtyDaysAhead = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 30);
    const timeframeBillsTotal = uniqueBills.reduce((sum, bill) => {
      const dueDate = new Date(bill.due_date || bill.dueDate || bill.nextDueDate);
      const isInPeriod = dueDate >= now && dueDate <= thirtyDaysAhead;
      if (!isInPeriod) return sum;
      const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
      return sum + amount;
    }, 0);
    // Goals: include contributions within the selected timeframe
    const timeframeGoalsTotal = allGoals.reduce((sum, goal) => {
      const targetDate = goal.target_date ? new Date(goal.target_date) : null;
      if (targetDate && targetDate < timeframeStart) return sum;
      const contribution = goal.monthly_contribution || goal.monthlyContribution || 0;
      let monthCount = 0;
      const current = new Date(timeframeStart);
      while (current <= timeframeEnd) {
        if (!targetDate || targetDate >= current) monthCount++;
        current.setMonth(current.getMonth() + 1);
      }
      return sum + (contribution * monthCount);
    }, 0);

    const transactionExpenses = allTransactions.reduce((sum, tx) => {
      const amount = Math.abs(Number(tx.amount || 0));
      const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
      const isInTimeframe = txDate >= timeframeStart && txDate <= timeframeEnd;
      return isInTimeframe && amount > 0 ? sum + amount : sum;
    }, 0);

    // Don't count receipts separately since they're already included in allTransactions from FinancialDataContext
    // const receiptsExpenses = allReceipts.reduce((sum, receipt) => {
    //   const receiptDate = new Date(receipt.date || receipt.uploadDate || receipt.createdAt);
    //   const isInPeriod = receiptDate >= timeframeStart && receiptDate <= timeframeEnd;
    //   const amount = typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0);
    //   return isInPeriod && amount > 0 ? sum + amount : sum;
    // }, 0);

    const totalExpenses = timeframeBillsTotal + timeframeGoalsTotal + transactionExpenses;
    
    console.log('🔍 CashFlow: Expense breakdown calculation (no double counting):', {
      timeframeBillsTotal,
      timeframeGoalsTotal,
      transactionExpenses,
      totalExpenses,
      transactionCount: allTransactions.length,
      receiptsCount: allReceipts.length,
      breakdown: { bills: Math.round(timeframeBillsTotal), goals: Math.round(timeframeGoalsTotal), transactions: Math.round(transactionExpenses) }
    });
    
    if (totalExpenses > 0) {
      return [
        { name: 'Bills & Fixed', value: Math.round(timeframeBillsTotal), color: colors[0] },
        { name: 'Savings & Goals', value: Math.round(timeframeGoalsTotal), color: colors[1] },
        { name: 'Transactions', value: Math.round(transactionExpenses), color: colors[2] }
        // Receipts are now included in Transactions from FinancialDataContext
      ].filter(item => item.value > 0);
    }

    return [];
  }, [chartData, allBills, upcomingBills, allGoals, allTransactions, timeframe]);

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

      const impactMsg = `After spending ${Math.round(spendAmount)}, projected final balance: ${Math.round(projectedFinalAfterSpend)}. Runway: ${runwayDays} days. Net cash flow: ${Math.round(netCashFlow)}. Risk level: ${riskLevel}.`;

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
      <PageWrapper contentClassName="space-y-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading...</p>
          </div>
        </div>
      </PageWrapper>
    );
  }

  // Show message if not authenticated
  if (!isAuthenticated) {
    return (
      <PageWrapper contentClassName="space-y-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <TrendingUp className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Please Sign In</h2>
            <p className="text-gray-600">You need to be signed in to view your cash flow forecast.</p>
          </div>
        </div>
      </PageWrapper>
    );
  }

  const openInsightsPopup = async () => {
    try {
      setInsightsLoading(true);
      // Refresh live data just before opening the modal
      await Promise.all([
        fetchForecast(),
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
    <PageWrapper contentClassName="space-y-6">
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
            <SelectTrigger className="w-32 bg-white border-gray-300 rounded-lg px-3 py-2 hover:bg-gray-50">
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
          <CardHeader className="px-4.5">
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <TrendingUp className="w-5 h-5 text-purple-600" />
                <div>
                  <span className="text-xl font-bold text-gray-900">
                    {timeframe === '1' ? '1-Day' :
                     timeframe === '7' ? '7-Day' :
                     timeframe === '30' ? '30-Day' :
                     timeframe === '90' ? '90-Day' :
                     timeframe === '365' ? '365-Day' :
                     '30-Day'} Cash Flow Forecast
                  </span>
                </div>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="ps-4.5 pe-4.5 pb-6">
            {loading ? (
              <div className="flex items-center justify-center h-80">
                <div className="text-center">
                  <Loader2 className="w-12 h-12 text-indigo-600 animate-spin mx-auto mb-2" />
                  <p className="text-gray-500">Loading forecast data...</p>
                </div>
              </div>
            ) : chartData && chartData.length > 0 ? (
              <>
                <ChartContainer
                  config={{
                    balance: {
                      label: 'Cash Flow Balance',
                      color: 'rgb(59, 130, 246)',
                    },
                  }}
                  className="h-80 w-full mb-6 [&_.recharts-curve.recharts-tooltip-cursor]:stroke-initial"
                >
                  <LineChart
                    data={chartData}
                    margin={{
                      top: 5,
                      right: 5,
                      left: 5,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid
                      strokeDasharray="4 8"
                      stroke="rgb(var(--input))"
                      strokeOpacity={1}
                      horizontal={true}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="day"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: 'rgb(var(--muted-foreground))' }}
                      tickMargin={10}
                      tickFormatter={(value) => {
                        // Return the ordinal date directly (e.g., "30th", "31st", "5th")
                        return value || '';
                      }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: 'rgb(var(--muted-foreground))' }}
                      tickFormatter={(value) => `$${value.toFixed(0)}`}
                      domain={yAxisConfig.domain}
                      ticks={yAxisConfig.ticks}
                      tickMargin={10}
                    />
                    <ChartTooltip
                      content={({ active, payload, label }) => {
                        if (active && payload && payload.length) {
                          return (
                            <div className="rounded-lg border bg-popover p-3 shadow-sm shadow-black/5 min-w-[150px]">
                              <div className="text-xs font-medium text-muted-foreground tracking-wide mb-2.5">
                                Day {label}
                              </div>
                              <div className="space-y-2">
                                {payload.map((entry, index) => (
                                  <div key={index} className="flex items-center gap-2 text-xs">
                                    <div className="size-3.5 border-4 rounded-full bg-background" style={{ borderColor: entry.color }}></div>
                                    <span className="text-muted-foreground">Balance:</span>
                                    <span className="font-semibold text-popover-foreground">
                                      ${typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                      cursor={{ strokeDasharray: '3 3', stroke: 'rgb(var(--input))' }}
                    />
                    <Line
                      dataKey="balance"
                      type="monotone"
                      stroke="rgb(59, 130, 246)"
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 4, fill: 'rgb(59, 130, 246)' }}
                    />
                  </LineChart>
                </ChartContainer>
              </>
              ) : (
              <div className="flex items-center justify-center h-80">
                <div className="text-center">
                  <TrendingUp className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                  <p className="text-gray-500">No forecast data available</p>
                </div>
              </div>
            )}


            {/* Enhanced Interactive Dashboard Widgets */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Income Forecast Widget */}
              <motion.div 
                className="group cursor-pointer bg-gradient-to-br from-green-50 to-emerald-100 rounded-lg p-3 border border-green-200 hover:shadow-md transition-all duration-300"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <div className="p-1 bg-green-500 rounded-lg group-hover:bg-green-600 transition-colors">
                      <ArrowUpRight className="w-3 h-3 text-white" />
                </div>
                    <div>
                      <h3 className="text-xs font-semibold text-green-800">Income</h3>
                      <p className="text-[10px] text-green-600 leading-tight">Actual {timeframe === '1' ? 'daily' : timeframe === '7' ? 'weekly' : timeframe === '30' ? 'monthly' : timeframe === '90' ? 'quarterly' : 'yearly'} income</p>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-1">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-lg font-bold text-green-900">
                      ${tileValues.income.toLocaleString()}
                    </span>
                    <span className="text-xs text-green-600 font-medium">USD</span>
                  </div>
                  {plaidAccountCount > 0 && (
                    <div className="text-[10px] text-green-700">
                      {plaidAccountCount} account{plaidAccountCount > 1 ? 's' : ''}
                    </div>
                  )}
                </div>
              </motion.div>

              {/* Expense Forecast Widget */}
              <motion.div 
                className="group cursor-pointer bg-gradient-to-br from-red-50 to-rose-100 rounded-lg p-3 border border-red-200 hover:shadow-md transition-all duration-300"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <div className="p-1 bg-red-500 rounded-lg group-hover:bg-red-600 transition-colors">
                      <ArrowDownRight className="w-3 h-3 text-white" />
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold text-red-800">Expenses</h3>
                      <p className="text-[10px] text-red-600 leading-tight">Actual {timeframe === '1' ? 'daily' : timeframe === '7' ? 'weekly' : timeframe === '30' ? 'monthly' : timeframe === '90' ? 'quarterly' : 'yearly'} spending</p>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-1">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-lg font-bold text-red-900">
                      ${tileValues.expenses.toLocaleString()}
                    </span>
                    <span className="text-xs text-red-600 font-medium">USD</span>
                  </div>
                  {plaidAccountCount > 0 && (
                    <div className="text-[10px] text-red-700">
                      {plaidAccountCount} account{plaidAccountCount > 1 ? 's' : ''}
                    </div>
                  )}
                </div>
              </motion.div>

              {/* Net Change Widget */}
              <motion.div 
                className={`group cursor-pointer rounded-lg p-3 border hover:shadow-md transition-all duration-300 ${
                  tileValues.net >= 0 
                      ? 'bg-gradient-to-br from-blue-50 to-indigo-100 border-blue-200' 
                    : 'bg-gradient-to-br from-orange-50 to-red-100 border-orange-200'
                }`}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div>
                      <h3 className="text-xs font-semibold text-blue-800">Net Cash Flow</h3>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-1">
                  <div className="flex items-baseline gap-1.5">
                    <span className={`text-2xl font-bold ${
                      tileValues.net >= 0 ? 'text-blue-900' : 'text-orange-900'
                    }`}>
                      {(tileValues.net >= 0 ? '+' : '') + '$' + Math.abs(tileValues.net).toLocaleString()}
                    </span>
                    <span className={`text-xs font-medium ${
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
          <Card className="border-0 shadow-sm bg-white min-h-[380px]">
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

              {/* Enhanced Category Breakdown with Storytelling (simplified) */}
              {analyticsData.categoryBreakdown && analyticsData.categoryBreakdown.length > 0 && (
                <div className="mt-8">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Spending Categories</h3>
                  <p className="text-sm text-gray-600">Detailed breakdown temporarily simplified.</p>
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
                          type="category"
                          allowDuplicatedCategory={false}
                          interval="preserveStartEnd"
                          minTickGap={30}
                          tickMargin={8}
                          padding={{ left: 10, right: 10 }}
                          tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short' })}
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


      <div className="grid lg:grid-cols-2 gap-6 items-stretch">
        {/* Left Column - Merged AI Insights + Risk */}
        <div className="space-y-6 flex flex-col h-full">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
            <Card className="border-0 shadow-sm bg-white h-full flex flex-col">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-500 rounded-lg"><Brain className="w-6 h-6 text-white" /></div>
                    <div>
                      <span className="text-xl font-bold text-gray-800">AI Insights & Risk</span>
                      <p className="text-sm text-gray-600 mt-1">Recommendations and current risk posture</p>
                    </div>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-1 space-y-5">
                {/* Risk Summary */}
                {forecastData?.forecasts?.base?.riskAssessment && (
                  <div className="p-4 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-lg border border-purple-200">
                    <div className="flex items-center justify-between mb-3">
                      <span className={`text-base font-bold ${
                        forecastData.forecasts.base.riskAssessment.level === 'high' ? 'text-red-600' :
                        forecastData.forecasts.base.riskAssessment.level === 'medium' ? 'text-yellow-600' : 'text-green-600'}`}>{forecastData.forecasts.base.riskAssessment.level?.toUpperCase() || 'UNKNOWN'}</span>
                      <span className="text-xs text-gray-600">{forecastData.forecasts.base.riskAssessment.totalRisks || 0} total risks</span>
                    </div>
                    {forecastData.forecasts.base.riskAssessment.breakdown && (
                      <div className="grid grid-cols-3 gap-3 text-xs">
                        <div className="text-center p-3 bg-red-100 rounded-lg"><div className="font-bold text-red-800 text-base">{forecastData.forecasts.base.riskAssessment.breakdown.high || 0}</div><div className="text-red-600 text-xs">High</div></div>
                        <div className="text-center p-3 bg-yellow-100 rounded-lg"><div className="font-bold text-yellow-800 text-base">{forecastData.forecasts.base.riskAssessment.breakdown.medium || 0}</div><div className="text-yellow-600 text-xs">Medium</div></div>
                        <div className="text-center p-3 bg-green-100 rounded-lg"><div className="font-bold text-green-800 text-base">{forecastData.forecasts.base.riskAssessment.breakdown.low || 0}</div><div className="text-green-600 text-xs">Low</div></div>
                      </div>
                    )}
                  </div>
                )}

                {/* Insights */}
                <div className="space-y-3">
                  {forecastData?.insights && forecastData.insights.length > 0 ? (
                    forecastData.insights.slice(0, 3).map((insight, index) => (
                      <div key={index} className="flex items-start gap-3 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg">
                        <CheckCircle className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-800 text-sm mb-1">{insight.title || insight.description || 'Insight'}</h4>
                          <p className="text-xs text-gray-600">{insight.description || insight.title || 'No description available'}</p>
                          {insight.severity && (
                            <span className={`inline-block mt-2 px-2 py-1 text-xs font-medium rounded-full ${
                              insight.severity === 'high' ? 'bg-red-100 text-red-800' :
                              insight.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'}`}>
                              {insight.severity.toUpperCase()}
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center text-gray-500 py-6">No AI insights available</div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Right Column - Spending Analysis */}
        <div className="space-y-6 flex flex-col">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card className="border-0 shadow-sm bg-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <PieChart className="w-6 h-6 text-indigo-600" />
                  <span className="text-xl font-bold text-gray-800">Spending Analysis</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-center gap-6">
                {(() => {
                  const categories = categorySpending?.categories || [];
                  const total = categories.reduce((sum, c) => sum + (c.amount || 0), 0);
                  
                  if (!total || categories.length === 0) {
                    return (
                      <div className="w-full text-center py-8 text-gray-500">
                        No category data available. Data will appear once you have transactions, bills, or receipts.
                      </div>
                    );
                  }

                  // Color palette matching the provided code
                  const colorMap = {
                    'Housing': '#4f46e5',           // Purple (indigo-600)
                    'Food': '#10b981',              // Green (emerald-500)
                    'Food & Dining': '#10b981',     // Green (alias)
                    'Groceries': '#10b981',         // Green (alias)
                    'Transport': '#3b82f6',         // Blue
                    'Transportation': '#3b82f6',    // Blue (alias)
                    'Utilities': '#f59e0b',         // Orange (amber-500)
                    'Bills & Utilities': '#f59e0b', // Orange (alias)
                    'Entertainment': '#ec4899',     // Pink
                    'Other': '#6b7280',             // Gray
                    'Shopping': '#eab308',          // Yellow
                    'Healthcare': '#06b6d4',        // Cyan
                    'Education': '#6366f1',          // Indigo
                    'Travel': '#f59e0b',            // Amber
                    'Household': '#6b7280',         // Gray
                    'Insurance': '#059669',         // Green-600
                    'Communications': '#7c3aed',    // Purple-600
                    'Debt Payments': '#dc2626',     // Red-600
                    'Savings Goals': '#16a34a',     // Green-600
                    'Emergency Fund': '#0d9488',    // Teal-600
                    'Travel Goals': '#0891b2',      // Cyan-600
                    'Home Goals': '#7c2d12',        // Orange-800
                    'Vehicle Goals': '#374151',     // Gray-700
                    'Education Goals': '#1e40af',    // Blue-800
                    'Retirement Savings': '#065f46', // Green-800
                    'Receipt Expenses': '#be123c',   // Rose-700
                    'Transaction Expenses': '#6366f1' // Indigo-500
                  };

                  // Group by category and source to avoid duplicates
                  const categorySourceMap = new Map();
                  
                  categories.forEach((cat) => {
                    let categoryName = cat.category || 'Other';
                    let source = cat.source || 'Other';
                    let displayName = categoryName;
                    
                    // Normalize category names
                    if (categoryName.toLowerCase().includes('housing') || categoryName.toLowerCase().includes('home') || categoryName.toLowerCase().includes('rent') || categoryName.toLowerCase().includes('mortgage')) {
                      displayName = 'Housing';
                    } else if (categoryName.toLowerCase().includes('food') || categoryName.toLowerCase().includes('dining') || categoryName.toLowerCase().includes('grocery') || categoryName.toLowerCase().includes('restaurant')) {
                      displayName = 'Food';
                    } else if (categoryName.toLowerCase().includes('transport') || categoryName.toLowerCase().includes('car') || categoryName.toLowerCase().includes('gas') || categoryName.toLowerCase().includes('uber') || categoryName.toLowerCase().includes('lyft')) {
                      displayName = 'Transport';
                    } else if (categoryName.toLowerCase().includes('utility') || categoryName.toLowerCase().includes('bill')) {
                      displayName = 'Utilities';
                    } else if (categoryName.toLowerCase().includes('entertainment') || categoryName.toLowerCase().includes('movie') || categoryName.toLowerCase().includes('streaming')) {
                      displayName = 'Entertainment';
                    } else if (categoryName.toLowerCase().includes('shopping') || categoryName.toLowerCase().includes('retail')) {
                      displayName = 'Shopping';
                    } else if (categoryName.toLowerCase().includes('health') || categoryName.toLowerCase().includes('medical') || categoryName.toLowerCase().includes('pharmacy')) {
                      displayName = 'Healthcare';
                    } else {
                      displayName = 'Other';
                    }
                    
                    // Format source name for display
                    let sourceDisplay = '';
                    if (source === 'Receipt') {
                      sourceDisplay = 'Receipt Capture';
                    } else if (source === 'Bill') {
                      sourceDisplay = 'Bills';
                    } else if (source === 'Goal') {
                      sourceDisplay = 'Goals';
                    } else if (source === 'Transaction') {
                      sourceDisplay = 'Transactions';
                    } else {
                      sourceDisplay = source;
                    }
                    
                    // Create unique key: category + source
                    const key = `${displayName}|${sourceDisplay}`;
                    const existing = categorySourceMap.get(key);
                    
                    if (existing) {
                      // Add to existing entry to avoid duplicates
                      existing.value += Math.round(cat.amount || 0);
                    } else {
                      // Assign color based on source - bills get a distinct color
                      let color;
                      if (source === 'Bill' || sourceDisplay === 'Bills') {
                        // Distinct color for bills - using a vibrant purple/indigo
                        color = '#8b5cf6'; // Purple-500 (violet-500)
                      } else if (source === 'Receipt' || sourceDisplay === 'Receipt Capture') {
                        color = '#be123c'; // Rose-700
                      } else if (source === 'Goal' || sourceDisplay === 'Goals') {
                        color = '#16a34a'; // Green-600
                      } else {
                        // Use category-based color for transactions
                        color = colorMap[displayName] || colorMap[categoryName] || '#6b7280';
                      }
                      
                      categorySourceMap.set(key, {
                        name: `${displayName} (${sourceDisplay})`,
                        categoryName: displayName,
                        source: sourceDisplay,
                        value: Math.round(cat.amount || 0),
                        color: color,
                        originalCategory: categoryName
                      });
                    }
                  });

                  // Convert map to array
                  const groupedBreakdown = Array.from(categorySourceMap.values());

                  // Sort by value descending
                  groupedBreakdown.sort((a, b) => b.value - a.value);

                  return (
                    <>
                      {/* Donut Chart - Left Side */}
                      <div 
                        className="h-40 w-40 flex-shrink-0"
                        onMouseLeave={() => setHoveredCategory(null)}
                      >
                        <ResponsiveContainer width="100%" height="100%">
                          <RechartsPieChart>
                            <Tooltip
                              content={({ active, payload }) => {
                                // Only show tooltip when actively hovering over a segment
                                if (!active || !payload || !payload.length) {
                                  // Clear hover state when not hovering
                                  if (hoveredCategory) {
                                    setHoveredCategory(null);
                                  }
                                  return null;
                                }
                                const data = payload[0];
                                if (!data || !data.name) {
                                  return null;
                                }
                                // Set hover state when hovering
                                if (hoveredCategory !== data.name) {
                                  setHoveredCategory(data.name);
                                }
                                return (
                                  <div className="bg-gray-900 text-white px-3 py-2 rounded-lg shadow-lg text-sm z-50 pointer-events-none">
                                    <div className="font-semibold">{data.name}</div>
                                    <div>${(data.value || 0).toLocaleString()}</div>
                                  </div>
                                );
                              }}
                              cursor={false}
                            />
                            <Pie
                              data={groupedBreakdown}
                              cx="50%"
                              cy="50%"
                              innerRadius={45}
                              outerRadius={70}
                              paddingAngle={3}
                              dataKey="value"
                            >
                              {groupedBreakdown.map((entry, index) => (
                                <Cell 
                                  key={`cell-${index}`} 
                                  fill={entry.color} 
                                  stroke={entry.color}
                                  style={{ 
                                    opacity: hoveredCategory && hoveredCategory !== entry.name ? 0.5 : 1,
                                    cursor: 'pointer',
                                    transition: 'opacity 0.2s'
                                  }}
                                />
                              ))}
                            </Pie>
                          </RechartsPieChart>
                        </ResponsiveContainer>
                      </div>

                      {/* Legend - Right Side */}
                      <div className="space-y-2 flex-1">
                        {groupedBreakdown.map((item, index) => (
                          <div 
                            key={index} 
                            className="flex items-center justify-between text-sm"
                            onMouseEnter={() => setHoveredCategory(item.name)}
                            onMouseLeave={() => setHoveredCategory(null)}
                            style={{
                              opacity: hoveredCategory && hoveredCategory !== item.name ? 0.5 : 1,
                              transition: 'opacity 0.2s'
                            }}
                          >
                            <div className="flex items-center gap-2">
                              <div 
                                className="w-2.5 h-2.5 rounded-full" 
                                style={{ backgroundColor: item.color }}
                              />
                              <span className="text-gray-600">{item.name}</span>
                            </div>
                            <span className="font-medium text-gray-800">
                              ${item.value.toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  );
                })()}
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>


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
      </div>
    )}

    {/* Financial Intelligence Storytelling Section removed for layout simplification */}
    </PageWrapper>
  );
}
