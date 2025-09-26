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
import FloatingChatButton from "../components/chat/FloatingChatButton";
// Button already imported above
import { useAuth } from "../services/auth/AuthContext";
import { useBills } from "../hooks/useBills";
import { useGoals } from "../hooks/useGoals";
import { useTransactions } from "../hooks/useTransactions";
import { useFinancialData } from "../hooks/useFinancialData";
import { useDashboardData } from "../hooks/useDashboardData";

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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Get authentication state
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  // Real data hooks for comprehensive backend integration
  const { bills: directBills, loading: directBillsLoading } = useBills({}, isAuthenticated);
  const { data: billsDataRaw, loading: billsLoading } = useBills({}, isAuthenticated);
  const { goals, loading: goalsLoading } = useGoals({}, isAuthenticated);
  const { transactions: realTransactions, loading: transactionsLoading } = useTransactions({ limit: 500 }, isAuthenticated);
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

  const allAnalytics = React.useMemo(() => {
    return {
      ...realAnalytics,
      ...dashboardAnalytics,
      ...derivedData
    };
  }, [realAnalytics, dashboardAnalytics, derivedData]);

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
        // Fetch forecast, runway, trends, scenarios, analytics, and trends analytics data
        await Promise.all([
          fetchForecast(),
          fetchRunway(),
          fetchTrends(),
          fetchScenarios(),
          fetchAnalytics(),
          fetchTrendsAnalytics()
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

  // Generate chart data from real backend data and forecast
  const chartData = React.useMemo(() => {
    console.log('🔍 CashFlow: Generating chart data with real backend data');
    console.log('🔍 CashFlow: allBills:', allBills.length, 'allGoals:', allGoals.length, 'allTransactions:', allTransactions.length);
    
    // Get base balance from real financial data
    const baseBalance = financialSummary?.currentBalance || 
                      derivedData?.currentBalance || 
                      dashboardSummary?.currentBalance || 
                      0;
    
    console.log('🔍 CashFlow: Base balance:', baseBalance);
    
    // Calculate real financial metrics
    const monthlyIncome = financialSummary?.totalIncome || 
                         derivedData?.monthlyIncome || 
                         allAnalytics?.monthlyIncome || 
                         0;
    
    const monthlyBillsTotal = allBills.reduce((sum, bill) => {
      const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
      return sum + amount;
    }, 0);
    
    const monthlyGoalsTotal = allGoals.reduce((sum, goal) => {
      const contribution = goal.monthly_contribution || goal.monthlyContribution || 0;
      return sum + contribution;
    }, 0);
    
    const monthlyExpenses = allTransactions.reduce((sum, tx) => {
      const amount = Math.abs(Number(tx.amount || 0));
      const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
      const isCurrentMonth = txDate.getMonth() === new Date().getMonth() && 
                            txDate.getFullYear() === new Date().getFullYear();
      return isCurrentMonth && amount > 0 ? sum + amount : sum;
    }, 0) / 30; // Average daily expenses
    
    console.log('🔍 CashFlow: Real metrics - Income:', monthlyIncome, 'Bills:', monthlyBillsTotal, 'Goals:', monthlyGoalsTotal, 'Daily Expenses:', monthlyExpenses);
    
    // Determine the number of days to show based on timeframe
    const daysToShow = 
      timeframe === '1' ? 1 :
      timeframe === '7' ? 7 : 
      timeframe === '30' ? 30 :
      timeframe === '90' ? 90 :
      timeframe === '365' ? 365 :
      30;
    
    // If we have forecast data, use it as a base but enhance with real data
    const balances = forecastData?.forecast || forecastData?.projected_balances || forecastData?.balances || [];
    
    if (Array.isArray(balances) && balances.length > 0) {
      console.log('🔍 CashFlow: Using enhanced forecast data with real backend metrics');
      
      // Override forecast data with real backend calculations for accurate Y-axis values
      const dailyIncome = monthlyIncome / 30;
      const dailyExpenses = (monthlyBillsTotal + monthlyGoalsTotal + (monthlyExpenses * 30)) / 30;
      const startingBalance = Math.max(baseBalance, 0);
      
      if (timeframe === '30') {
        const weeklyIncome = dailyIncome * 7;
        const weeklyExpenses = dailyExpenses * 7;
        return Array.from({ length: 5 }, (_, weekIndex) => ({
          date: new Date(Date.now() + (weekIndex * 7 * 24 * 60 * 60 * 1000)).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          balance: Math.round(startingBalance + ((weeklyIncome - weeklyExpenses) * (weekIndex + 1))),
          day: `Week ${weekIndex + 1}`
        }));
      }
      
      if (timeframe === '7') {
        return Array.from({ length: 7 }, (_, dayIndex) => {
          const dayBalance = startingBalance + ((dailyIncome - dailyExpenses) * (dayIndex + 1));
          const date = new Date(Date.now() + (dayIndex * 24 * 60 * 60 * 1000));
          return {
            date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            balance: Math.round(dayBalance),
            day: (dayIndex + 1).toString()
          };
        });
      }
      
      if (timeframe === '90') {
        const biWeeklyIncome = dailyIncome * 14;
        const biWeeklyExpenses = dailyExpenses * 14;
        return Array.from({ length: 7 }, (_, periodIndex) => {
          const dayNumber = (periodIndex * 14) + 1;
          const periodBalance = startingBalance + ((biWeeklyIncome - biWeeklyExpenses) * (periodIndex + 1));
          return {
            date: new Date(Date.now() + (dayNumber * 24 * 60 * 60 * 1000)).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            balance: Math.round(periodBalance),
            day: `Day ${dayNumber}`
          };
        });
      }
      
      if (timeframe === '365') {
        const monthlyNetChange = monthlyIncome - (monthlyBillsTotal + monthlyGoalsTotal + (monthlyExpenses * 30));
        return Array.from({ length: 12 }, (_, monthIndex) => {
          const date = new Date();
          date.setMonth(date.getMonth() + monthIndex);
          return {
            date: date.toLocaleDateString('en-US', { month: 'short' }),
            balance: Math.round(Math.max(baseBalance, 0) + (monthlyNetChange * (monthIndex + 1))),
            day: date.toLocaleDateString('en-US', { month: 'short' })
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
    
    const dailyNetChange = (monthlyIncome / 30) - (monthlyBillsTotal / 30) - (monthlyGoalsTotal / 30) - monthlyExpenses;
    console.log('🔍 CashFlow: Monthly metrics - Income:', monthlyIncome, 'Bills:', monthlyBillsTotal, 'Goals:', monthlyGoalsTotal, 'Transaction expenses:', monthlyExpenses * 30);
    console.log('🔍 CashFlow: Daily net change:', dailyNetChange, 'Base balance:', baseBalance);
    
    // Use a more realistic base balance if current balance is too low
    const startingBalance = Math.max(baseBalance, 0);
    console.log('🔍 CashFlow: Starting balance for chart:', startingBalance);
    
    if (timeframe === '1') {
      // Generate 1 day - show the impact of daily expenses
      const dailyIncome = monthlyIncome / 30;
      const dailyExpenses = (monthlyBillsTotal + monthlyGoalsTotal + (monthlyExpenses * 30)) / 30;
      const endBalance = startingBalance + dailyIncome - dailyExpenses;
      
      return [{
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        balance: Math.round(endBalance),
        day: 'Today'
      }];
    }
    
    if (timeframe === '7') {
      // Generate 7 days of data - show weekly progression
      const dailyIncome = monthlyIncome / 30;
      const dailyExpenses = (monthlyBillsTotal + monthlyGoalsTotal + (monthlyExpenses * 30)) / 30;
      
      return Array.from({ length: 7 }, (_, dayIndex) => {
        const dayBalance = startingBalance + ((dailyIncome - dailyExpenses) * (dayIndex + 1));
        const date = new Date(Date.now() + (dayIndex * 24 * 60 * 60 * 1000));
          return {
            date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          balance: Math.round(dayBalance),
          day: (dayIndex + 1).toString()
          };
        });
    }
    
    if (timeframe === '30') {
      // Generate 5 weeks of data - show monthly progression
      const weeklyIncome = (monthlyIncome / 30) * 7;
      const weeklyExpenses = ((monthlyBillsTotal + monthlyGoalsTotal + (monthlyExpenses * 30)) / 30) * 7;
      
      return Array.from({ length: 5 }, (_, weekIndex) => {
        const weekBalance = startingBalance + ((weeklyIncome - weeklyExpenses) * (weekIndex + 1));
          return {
          date: new Date(Date.now() + (weekIndex * 7 * 24 * 60 * 60 * 1000)).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          balance: Math.round(weekBalance),
          day: `Week ${weekIndex + 1}`
          };
        });
    }
    
    if (timeframe === '90') {
      // Generate 7 bi-weekly periods - show quarterly progression
      const biWeeklyIncome = (monthlyIncome / 30) * 14;
      const biWeeklyExpenses = ((monthlyBillsTotal + monthlyGoalsTotal + (monthlyExpenses * 30)) / 30) * 14;
      
      return Array.from({ length: 7 }, (_, periodIndex) => {
        const periodBalance = startingBalance + ((biWeeklyIncome - biWeeklyExpenses) * (periodIndex + 1));
        const dayNumber = (periodIndex * 14) + 1;
          return {
          date: new Date(Date.now() + (dayNumber * 24 * 60 * 60 * 1000)).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          balance: Math.round(periodBalance),
          day: `Day ${dayNumber}`
          };
        });
    }
    
    if (timeframe === '365') {
      // Generate 12 months - show yearly progression
      const monthlyNetChange = monthlyIncome - (monthlyBillsTotal + monthlyGoalsTotal + (monthlyExpenses * 30));
      
      return Array.from({ length: 12 }, (_, monthIndex) => {
        const monthBalance = startingBalance + (monthlyNetChange * (monthIndex + 1));
        const date = new Date();
        date.setMonth(date.getMonth() + monthIndex);
        return {
          date: date.toLocaleDateString('en-US', { month: 'short' }),
          balance: Math.round(monthBalance),
          day: date.toLocaleDateString('en-US', { month: 'short' })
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
  }, [forecastData, timeframe, allBills, allGoals, allTransactions, financialSummary, derivedData, dashboardSummary, allAnalytics]);

  // Generate expense breakdown from real backend data
  const expenseBreakdown = React.useMemo(() => {
    console.log('🔍 CashFlow: Generating expense breakdown from real backend data');

    const colors = ['#4f46e5', '#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#6b7280', '#8b5cf6', '#ef4444'];
    
    // Calculate real expenses from backend data
    const monthlyBillsTotal = allBills.reduce((sum, bill) => {
      const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
      return sum + amount;
    }, 0);
    
    const monthlyGoalsTotal = allGoals.reduce((sum, goal) => {
      const contribution = goal.monthly_contribution || goal.monthlyContribution || 0;
      return sum + contribution;
    }, 0);
    
    // Calculate transaction expenses by category
    const categoryExpenses = {};
    allTransactions.forEach(tx => {
      const amount = Math.abs(Number(tx.amount || 0));
      const category = tx.category || tx.category_name || tx.subcategory || 'Other';
      const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
      const isCurrentMonth = txDate.getMonth() === new Date().getMonth() && 
                            txDate.getFullYear() === new Date().getFullYear();
      
      if (isCurrentMonth && amount > 0) {
        categoryExpenses[category] = (categoryExpenses[category] || 0) + amount;
      }
    });
    
    const transactionExpenses = Object.values(categoryExpenses).reduce((sum, amount) => sum + amount, 0);
    
    // Use forecast data if available, otherwise use real data
    const totalExpenses = forecastData?.expensePrediction || 
                         (monthlyBillsTotal + monthlyGoalsTotal + transactionExpenses) || 
                         100;
    
    console.log('🔍 CashFlow: Expense breakdown - Bills:', monthlyBillsTotal, 'Goals:', monthlyGoalsTotal, 'Transactions:', transactionExpenses, 'Total:', totalExpenses);
    
    if (totalExpenses > 0) {
      const breakdown = [
        { name: 'Bills & Fixed', value: Math.round(monthlyBillsTotal), color: colors[0] },
        { name: 'Savings & Goals', value: Math.round(monthlyGoalsTotal), color: colors[1] },
        { name: 'Transactions', value: Math.round(transactionExpenses), color: colors[2] }
      ].filter(item => item.value > 0);
      
      // Add other categories if we have detailed transaction data
      const topCategories = Object.entries(categoryExpenses)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 3)
        .map(([category, amount], index) => ({
          name: category,
          value: Math.round(amount),
          color: colors[index + 3]
        }))
        .filter(item => item.value > 0);
      
      return breakdown.length > 0 ? breakdown : topCategories;
    }

    return [];
  }, [forecastData, allBills, allGoals, allTransactions]);

  // Run scenario analysis
  const runScenario = async () => {
    if (!scenarioAmount || isNaN(scenarioAmount)) {
      toast.error('Please enter a valid amount');
      return;
    }
    
    setIsLoadingScenario(true);
    try {
      console.log('🚀 Running scenario analysis for amount:', scenarioAmount);
      
      const payload = {
        name: 'One-off spend',
        description: 'Ad-hoc scenario analysis',
        timeline_months: 1,
        one_time_expenses: [{ 
          name: 'Planned spend', 
          amount: parseFloat(scenarioAmount), 
          date: new Date().toISOString().slice(0,10) 
        }],
        recurring_changes: []
      };
      
      const response = await apiClient.post('/cash-flow/scenarios', payload);
      console.log('✅ Scenario analysis response:', response.data);
      
      const impactAnalysis = response.data?.impact_analysis;
      setScenarioResult({
        can_afford: impactAnalysis?.can_afford || true,
        impact: impactAnalysis?.impact || 'Scenario created successfully.',
        recommendation: impactAnalysis?.recommendation || 'Review the forecast panel for detailed impact.',
        alternative: impactAnalysis?.alternative || null,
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

  const [showInsightsPopup, setShowInsightsPopup] = useState(false);
  const [insightsLoading, setInsightsLoading] = useState(false);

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
                    <p className="text-sm text-gray-500 font-normal">
                      {user?.firstName || user?.fullName?.split(' ')[0] || user?.email?.split('@')[0] || 'User'}, {forecastData?.insights?.[0]?.title || forecastData?.insights?.[0]?.description || 'AI-powered financial forecasting from live data'}
                    </p>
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
                        interval={timeframe === '365' ? 'preserveStartEnd' : timeframe === '90' ? 'preserveStartEnd' : 0}
                        angle={0}
                        textAnchor="middle"
                        height={timeframe === '365' ? 50 : timeframe === '90' ? 50 : 30}
                        tickFormatter={(value, index) => {
                          // Ensure week labels are displayed for 30-day timeframe
                          if (timeframe === '30' && value && typeof value === 'string' && value.startsWith('Week')) {
                            return value;
                          }
                          // Ensure day labels are displayed for 90-day timeframe
                          if (timeframe === '90' && value && typeof value === 'string' && value.startsWith('Day')) {
                            return value;
                          }
                          // Ensure month labels are displayed for 365-day timeframe
                          if (timeframe === '365' && value && typeof value === 'string' && ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].includes(value)) {
                            return value;
                          }
                          return value;
                        }}
                      />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: '#6b7280', fontSize: 12 }} 
                        tickFormatter={(value) => `$${(value/1000)}k`}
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

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-slate-50 rounded-lg p-4 border">
                  <div className="flex items-center gap-2 mb-2 text-gray-600">
                    <ArrowUpRight className="w-4 h-4 text-green-600" />
                    <span>Income Forecast</span>
                  </div>
                  <p className="text-2xl font-bold text-gray-800">
                    ${(() => {
                      const monthlyIncome = financialSummary?.totalIncome || 
                                          derivedData?.monthlyIncome || 
                                          allAnalytics?.monthlyIncome || 
                                          0;
                      
                      // Calculate income based on timeframe
                      let timeframeIncome = 0;
                      if (timeframe === '1') {
                        timeframeIncome = monthlyIncome / 30; // Daily income
                      } else if (timeframe === '7') {
                        timeframeIncome = (monthlyIncome / 30) * 7; // Weekly income
                      } else if (timeframe === '30') {
                        timeframeIncome = monthlyIncome; // Monthly income
                      } else if (timeframe === '90') {
                        timeframeIncome = monthlyIncome * 3; // Quarterly income
                      } else if (timeframe === '365') {
                        timeframeIncome = monthlyIncome * 12; // Yearly income
                      }
                      
                      const forecastIncome = forecastData?.summary?.totalIncome || 
                                           forecastData?.forecasts?.base?.summary?.totalIncome || 
                                           0;
                      
                      return (timeframeIncome || forecastIncome).toLocaleString();
                    })()}
                  </p>
                  {(() => {
                    const realIncome = financialSummary?.totalIncome || derivedData?.monthlyIncome || allAnalytics?.monthlyIncome;
                    return realIncome ? (
                      <div className="text-xs text-green-600 mt-1">
                        💡 Live Data
                      </div>
                    ) : null;
                  })()}
                </div>

                <div className="bg-slate-50 rounded-lg p-4 border">
                  <div className="flex items-center gap-2 mb-2 text-gray-600">
                    <ArrowDownRight className="w-4 h-4 text-red-600" />
                    <span>Expense Forecast</span>
                  </div>
                  <p className="text-2xl font-bold text-gray-800">
                    ${(() => {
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
                      
                      // Calculate expenses based on timeframe
                      let timeframeExpenses = 0;
                      if (timeframe === '1') {
                        timeframeExpenses = monthlyExpenses / 30; // Daily expenses
                      } else if (timeframe === '7') {
                        timeframeExpenses = (monthlyExpenses / 30) * 7; // Weekly expenses
                      } else if (timeframe === '30') {
                        timeframeExpenses = monthlyExpenses; // Monthly expenses
                      } else if (timeframe === '90') {
                        timeframeExpenses = monthlyExpenses * 3; // Quarterly expenses
                      } else if (timeframe === '365') {
                        timeframeExpenses = monthlyExpenses * 12; // Yearly expenses
                      }
                      
                      const forecastExpenses = forecastData?.summary?.totalExpenses || 
                                             forecastData?.forecasts?.base?.summary?.totalExpenses || 
                                             0;
                      
                      return (timeframeExpenses || forecastExpenses).toLocaleString();
                    })()}
                  </p>
                  {(() => {
                    const hasRealData = allBills.length > 0 || allGoals.length > 0 || allTransactions.length > 0;
                    return hasRealData ? (
                      <div className="text-xs text-blue-600 mt-1">
                        💡 Live Data ({allBills.length} bills, {allGoals.length} goals, {allTransactions.length} transactions)
                      </div>
                    ) : null;
                  })()}
                </div>

                <div className="bg-slate-50 rounded-lg p-4 border">
                  <div className="flex items-center gap-2 mb-2 text-gray-600">
                    <TrendingUp className="w-4 h-4 text-indigo-600" />
                    <span>Net Change</span>
                  </div>
                  <p className={`text-2xl font-bold ${(() => {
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
                    
                    // Calculate timeframe-specific values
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
                    return netChange >= 0 ? 'text-green-600' : 'text-red-600';
                  })()}`}>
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
                      
                      // Calculate timeframe-specific net change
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
                      
                      const realNetChange = timeframeIncome - timeframeExpenses;
                      const forecastNetChange = forecastData?.summary?.net_change || 
                                              forecastData?.summary?.netCashFlow || 
                                              0;
                      const netChange = realNetChange || forecastNetChange;
                      
                      return (netChange >= 0 ? '+' : '') + '$' + Math.abs(netChange).toLocaleString();
                    })()}
                  </p>
                  {(() => {
                    const hasRealData = (financialSummary?.totalIncome || derivedData?.monthlyIncome || allAnalytics?.monthlyIncome) && 
                                       (allBills.length > 0 || allGoals.length > 0 || allTransactions.length > 0);
                    return hasRealData ? (
                      <div className="text-xs text-indigo-600 mt-1">
                        💡 Live Calculation
                      </div>
                    ) : null;
                  })()}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Spending Analytics */}
        {analyticsData && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <Card className="border-0 shadow-sm bg-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <BarChart3 className="w-6 h-6 text-indigo-600" />
                  <span className="text-xl font-bold text-gray-800">Spending Analytics</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {/* Total Spending */}
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-blue-600">Total Spending</p>
                        <p className="text-2xl font-bold text-blue-900">${analyticsData.totalSpending || 0}</p>
                      </div>
                      <DollarSign className="w-8 h-8 text-blue-600" />
                    </div>
                  </div>

                  {/* Total Receipts */}
                  <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-green-600">Total Receipts</p>
                        <p className="text-2xl font-bold text-green-900">{analyticsData.totalReceipts || 0}</p>
                      </div>
                      <FileText className="w-8 h-8 text-green-600" />
                    </div>
                  </div>

                  {/* Average Amount */}
                  <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-purple-600">Average Amount</p>
                        <p className="text-2xl font-bold text-purple-900">${analyticsData.averageAmount || 0}</p>
                      </div>
                      <TrendingUp className="w-8 h-8 text-purple-600" />
                    </div>
                  </div>

                  {/* Matched Transactions */}
                  <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-orange-600">Matched Transactions</p>
                        <p className="text-2xl font-bold text-orange-900">{analyticsData.matchedTransactions || 0}</p>
                      </div>
                      <Target className="w-8 h-8 text-orange-600" />
                    </div>
                  </div>
                </div>

                {/* Category Breakdown */}
                {analyticsData.categoryBreakdown && analyticsData.categoryBreakdown.length > 0 && (
                  <div className="mt-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Category Breakdown</h3>
                    <div className="space-y-2">
                      {analyticsData.categoryBreakdown.map((category, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <span className="font-medium text-gray-900">{category.category}</span>
                          <div className="flex items-center gap-4">
                            <span className="text-sm text-gray-500">{category.transactionCount} transactions</span>
                            <span className="font-bold text-indigo-600">${category.amount}</span>
                            <span className="text-sm text-gray-500">({category.percentage}%)</span>
                          </div>
                        </div>
                      ))}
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
              <div className="px-6 pb-6">
                <Button onClick={openInsightsPopup} className="bg-indigo-600 text-white hover:bg-indigo-700" disabled={insightsLoading}>
                  View Insights & Risks
                </Button>
              </div>
            </Card>
          </motion.div>
        )}

        {/* Financial Trends Analytics */}
        {trendsAnalyticsData && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="border-0 shadow-sm bg-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <TrendingUp className="w-6 h-6 text-indigo-600" />
                  <span className="text-xl font-bold text-gray-800">Financial Trends Analytics</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {/* Trend Indicators */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  {/* Spending Trend */}
                  <div className="bg-gradient-to-br from-red-50 to-red-100 p-4 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-red-600">Spending Trend</p>
                        <p className="text-2xl font-bold text-red-900 capitalize">
                          {trendsAnalyticsData.spendingTrend || 'stable'}
                        </p>
                      </div>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        trendsAnalyticsData.spendingTrend === 'increasing' ? 'bg-red-500' :
                        trendsAnalyticsData.spendingTrend === 'decreasing' ? 'bg-green-500' : 'bg-gray-500'
                      }`}>
                        {trendsAnalyticsData.spendingTrend === 'increasing' ? (
                          <ArrowUpRight className="w-5 h-5 text-white" />
                        ) : trendsAnalyticsData.spendingTrend === 'decreasing' ? (
                          <ArrowDownRight className="w-5 h-5 text-white" />
                        ) : (
                          <div className="w-3 h-3 bg-white rounded-full"></div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Income Trend */}
                  <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-green-600">Income Trend</p>
                        <p className="text-2xl font-bold text-green-900 capitalize">
                          {trendsAnalyticsData.incomeTrend || 'stable'}
                        </p>
                      </div>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        trendsAnalyticsData.incomeTrend === 'increasing' ? 'bg-green-500' :
                        trendsAnalyticsData.incomeTrend === 'decreasing' ? 'bg-red-500' : 'bg-gray-500'
                      }`}>
                        {trendsAnalyticsData.incomeTrend === 'increasing' ? (
                          <ArrowUpRight className="w-5 h-5 text-white" />
                        ) : trendsAnalyticsData.incomeTrend === 'decreasing' ? (
                          <ArrowDownRight className="w-5 h-5 text-white" />
                        ) : (
                          <div className="w-3 h-3 bg-white rounded-full"></div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Monthly Comparison */}
                {trendsAnalyticsData.monthlyComparison && (
                  <div className="mt-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Comparison</h3>
                    
                    {/* Monthly Comparison Chart */}
                    <div className="mb-6">
                      <ResponsiveContainer width="100%" height={250}>
                        <AreaChart data={[
                          {
                            month: 'Previous Month',
                            income: trendsAnalyticsData.monthlyComparison.previousMonth?.income || 0,
                            spending: trendsAnalyticsData.monthlyComparison.previousMonth?.spending || 0
                          },
                          {
                            month: 'Current Month',
                            income: trendsAnalyticsData.monthlyComparison.currentMonth?.income || 0,
                            spending: trendsAnalyticsData.monthlyComparison.currentMonth?.spending || 0
                          }
                        ]}>
                          <defs>
                            <linearGradient id="incomeComparisonGradient" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                              <stop offset="95%" stopColor="#10b981" stopOpacity={0.1}/>
                            </linearGradient>
                            <linearGradient id="spendingComparisonGradient" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8}/>
                              <stop offset="95%" stopColor="#ef4444" stopOpacity={0.1}/>
                            </linearGradient>
                          </defs>
                          <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                          <YAxis tick={{ fontSize: 12 }} />
                          <Tooltip 
                            formatter={(value, name) => [`$${value}`, name === 'income' ? 'Income' : 'Spending']}
                          />
                          <Area
                            type="monotone"
                            dataKey="income"
                            stackId="1"
                            stroke="#10b981"
                            fill="url(#incomeComparisonGradient)"
                            name="income"
                          />
                          <Area
                            type="monotone"
                            dataKey="spending"
                            stackId="2"
                            stroke="#ef4444"
                            fill="url(#spendingComparisonGradient)"
                            name="spending"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Current Month */}
                      <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg border border-blue-200">
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                          <h4 className="font-semibold text-blue-900">Current Month</h4>
                        </div>
                        <div className="space-y-3">
                          <div className="flex justify-between items-center p-2 bg-white rounded-lg">
                            <span className="text-sm text-blue-700 font-medium">Income</span>
                            <span className="font-bold text-blue-900 text-lg">
                              ${trendsAnalyticsData.monthlyComparison.currentMonth?.income || 0}
                            </span>
                          </div>
                          <div className="flex justify-between items-center p-2 bg-white rounded-lg">
                            <span className="text-sm text-blue-700 font-medium">Spending</span>
                            <span className="font-bold text-blue-900 text-lg">
                              ${trendsAnalyticsData.monthlyComparison.currentMonth?.spending || 0}
                            </span>
                          </div>
                          <div className="flex justify-between items-center p-2 bg-blue-100 rounded-lg">
                            <span className="text-sm text-blue-800 font-medium">Net</span>
                            <span className={`font-bold text-lg ${
                              ((trendsAnalyticsData.monthlyComparison.currentMonth?.income || 0) - 
                               (trendsAnalyticsData.monthlyComparison.currentMonth?.spending || 0)) >= 0 
                                ? 'text-green-600' : 'text-red-600'
                            }`}>
                              ${(trendsAnalyticsData.monthlyComparison.currentMonth?.income || 0) - 
                                (trendsAnalyticsData.monthlyComparison.currentMonth?.spending || 0)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Previous Month */}
                      <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-4 rounded-lg border border-gray-200">
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-3 h-3 rounded-full bg-gray-500"></div>
                          <h4 className="font-semibold text-gray-900">Previous Month</h4>
                        </div>
                        <div className="space-y-3">
                          <div className="flex justify-between items-center p-2 bg-white rounded-lg">
                            <span className="text-sm text-gray-700 font-medium">Income</span>
                            <span className="font-bold text-gray-900 text-lg">
                              ${trendsAnalyticsData.monthlyComparison.previousMonth?.income || 0}
                            </span>
                          </div>
                          <div className="flex justify-between items-center p-2 bg-white rounded-lg">
                            <span className="text-sm text-gray-700 font-medium">Spending</span>
                            <span className="font-bold text-gray-900 text-lg">
                              ${trendsAnalyticsData.monthlyComparison.previousMonth?.spending || 0}
                            </span>
                          </div>
                          <div className="flex justify-between items-center p-2 bg-gray-100 rounded-lg">
                            <span className="text-sm text-gray-800 font-medium">Net</span>
                            <span className={`font-bold text-lg ${
                              ((trendsAnalyticsData.monthlyComparison.previousMonth?.income || 0) - 
                               (trendsAnalyticsData.monthlyComparison.previousMonth?.spending || 0)) >= 0 
                                ? 'text-green-600' : 'text-red-600'
                            }`}>
                              ${(trendsAnalyticsData.monthlyComparison.previousMonth?.income || 0) - 
                                (trendsAnalyticsData.monthlyComparison.previousMonth?.spending || 0)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Change Indicators */}
                    {trendsAnalyticsData.monthlyComparison.change && (
                      <div className="mt-6">
                        <h4 className="font-semibold text-gray-900 mb-3">Month-over-Month Changes</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span className="text-sm font-medium text-gray-700">Income Change</span>
                            <span className={`font-bold flex items-center gap-1 ${
                              (trendsAnalyticsData.monthlyComparison.change.incomeChange || 0) >= 0 
                                ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {(trendsAnalyticsData.monthlyComparison.change.incomeChange || 0) >= 0 ? '+' : ''}
                              ${trendsAnalyticsData.monthlyComparison.change.incomeChange || 0}
                              {(trendsAnalyticsData.monthlyComparison.change.incomeChange || 0) >= 0 ? (
                                <ArrowUpRight className="w-4 h-4" />
                              ) : (
                                <ArrowDownRight className="w-4 h-4" />
                              )}
                            </span>
                          </div>
                          
                          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span className="text-sm font-medium text-gray-700">Spending Change</span>
                            <span className={`font-bold flex items-center gap-1 ${
                              (trendsAnalyticsData.monthlyComparison.change.spendingChange || 0) >= 0 
                                ? 'text-red-600' : 'text-green-600'
                            }`}>
                              {(trendsAnalyticsData.monthlyComparison.change.spendingChange || 0) >= 0 ? '+' : ''}
                              ${trendsAnalyticsData.monthlyComparison.change.spendingChange || 0}
                              {(trendsAnalyticsData.monthlyComparison.change.spendingChange || 0) >= 0 ? (
                                <ArrowUpRight className="w-4 h-4" />
                              ) : (
                                <ArrowDownRight className="w-4 h-4" />
                              )}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Scenario Planning */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="border-0 shadow-sm bg-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <Brain className="w-6 h-6 text-indigo-600" />
                  <span className="text-xl font-bold text-gray-800">AI Scenario Planning</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <label className="text-sm font-medium text-gray-700">Test a spending scenario</label>
                  <div className="flex gap-3 mt-2">
                    <Input
                      placeholder="Amount ($)"
                      value={scenarioAmount}
                      onChange={(e) => setScenarioAmount(e.target.value)}
                      className="bg-gray-100 border-gray-200 focus:border-gray-200 focus:ring-0 focus:outline-none focus:ring-offset-0 focus:ring-transparent focus:border-gray-200 focus:shadow-none"
                      style={{
                        outline: 'none',
                        boxShadow: 'none'
                      }}
                    />
                    <Button 
                      onClick={runScenario}
                      disabled={isLoadingScenario || !scenarioAmount}
                      className="bg-gray-100 hover:bg-gray-200 text-black border-gray-200"
                    >
                      {isLoadingScenario ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <Zap className="w-4 h-4 mr-2 text-black" />
                          Analyze
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {scenarioResult && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-4"
                  >
                    <div className={`p-4 rounded-lg border ${
                      scenarioResult.can_afford 
                        ? 'bg-green-50 border-green-200' 
                        : 'bg-red-50 border-red-200'
                    }`}>
                      <div className="flex items-center gap-2 mb-2">
                        {scenarioResult.can_afford ? (
                          <CheckCircle className="w-5 h-5 text-green-600" />
                        ) : (
                          <AlertCircle className="w-5 h-5 text-red-600" />
                        )}
                        <span className={`font-semibold ${
                          scenarioResult.can_afford ? 'text-green-800' : 'text-red-800'
                        }`}>
                          {scenarioResult.can_afford ? 'Affordable' : 'High Risk'}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700">{scenarioResult.impact}</p>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <h4 className="text-gray-800 font-medium mb-1">AI Recommendation</h4>
                        <p className="text-sm text-gray-600">{scenarioResult.recommendation}</p>
                      </div>
                      {scenarioResult.alternative && (
                        <div>
                          <h4 className="text-gray-800 font-medium mb-1">Alternative</h4>
                          <p className="text-sm text-gray-600">{scenarioResult.alternative}</p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}

                {/* Financial Runway - Simple Display */}
                <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Runway Days:</span>
                      <span className="font-semibold text-gray-900">
                        {runwayData?.runwayDays ? `${runwayData.runwayDays} days` : 'Loading...'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Severity:</span>
                      <span className="font-semibold text-gray-900">
                        {runwayData?.severity || 'Loading...'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Risk Assessment & Confidence */}
                <div className="space-y-4">
                  {/* Confidence Level */}
                  {forecastData?.confidenceLevel && (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <Brain className="w-4 h-4 text-blue-600" />
                        <span className="text-sm font-medium text-blue-800">AI Confidence Level</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-blue-100 rounded-full h-2">
                          <div 
                            className={`bg-blue-600 h-2 rounded-full transition-all duration-300 ${forecastData.confidenceLevel === 'high' ? 'w-[85%]' : forecastData.confidenceLevel === 'medium' ? 'w-[65%]' : 'w-[35%]'}`}
                          ></div>
                        </div>
                        <span className="text-sm font-medium text-blue-800 capitalize">
                          {forecastData.confidenceLevel} ({forecastData.confidenceLevel === 'high' ? '85%' : forecastData.confidenceLevel === 'medium' ? '65%' : '35%'})
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Data Quality */}
                  {forecastData?.metadata?.dataQuality && (
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
                      <div className="flex items-center gap-2 mb-1">
                        <CheckCircle className="w-4 h-4 text-gray-600" />
                        <span className="text-sm font-medium text-gray-800">Data Quality</span>
                      </div>
                      <p className="text-sm text-gray-600 capitalize">
                        {forecastData.metadata.dataQuality} • Last updated: {new Date(forecastData.metadata.lastUpdated || forecastData.generatedAt).toLocaleDateString()}
                      </p>
                    </div>
                  )}

                  {/* Risk Factors */}
                  {forecastData?.risk_factors && forecastData.risk_factors.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-gray-800 font-medium flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-red-600" />
                        Risk Assessment
                        <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded-full">
                          {forecastData.risk_factors.length} risks detected
                        </span>
                      </h4>
                      {(() => {
                        // Deduplicate risk factors based on type and description
                        const uniqueRisks = forecastData.risk_factors.filter((risk, index, array) => {
                          return array.findIndex(r => 
                            r.type === risk.type && 
                            r.description === risk.description
                          ) === index;
                        });
                        
                        return uniqueRisks.map((risk, index) => (
                          <div key={`${risk.type}-${index}`} className={`p-3 border rounded-lg ${
                            risk.severity === 'high' ? 'bg-red-50 border-red-200' :
                            risk.severity === 'medium' ? 'bg-yellow-50 border-yellow-200' :
                            'bg-orange-50 border-orange-200'
                          }`}>
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <AlertCircle className={`w-4 h-4 ${
                                  risk.severity === 'high' ? 'text-red-600' :
                                  risk.severity === 'medium' ? 'text-yellow-600' :
                                  'text-orange-600'
                                }`} />
                                <span className={`text-sm font-medium ${
                                  risk.severity === 'high' ? 'text-red-800' :
                                  risk.severity === 'medium' ? 'text-yellow-800' :
                                  'text-orange-800'
                                }`}>
                                  {risk.type?.replace('_', ' ').toUpperCase() || 'RISK'}
                                </span>
                              </div>
                              <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                                risk.severity === 'high' ? 'bg-red-100 text-red-800' :
                                risk.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-orange-100 text-orange-800'
                              }`}>
                                {risk.severity?.toUpperCase() || 'LOW'}
                              </span>
                            </div>
                            <p className="text-sm text-gray-700 mb-2">{risk.description}</p>
                            <div className="flex items-center gap-4 text-xs text-gray-500">
                              <span>Impact: <span className="font-medium">{risk.impact}</span></span>
                              {risk.amount && <span>Amount: <span className="font-medium">${risk.amount}</span></span>}
                            </div>
                          </div>
                        ));
                      })()}
                    </div>
                  )}

                  {/* Risk Assessment Summary */}
                  {forecastData?.forecasts?.base?.riskAssessment && (
                    <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <Shield className="w-4 h-4 text-purple-600" />
                        <span className="text-sm font-medium text-purple-800">Overall Risk Level</span>
                      </div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`text-lg font-bold ${
                          forecastData.forecasts.base.riskAssessment.level === 'high' ? 'text-red-600' :
                          forecastData.forecasts.base.riskAssessment.level === 'medium' ? 'text-yellow-600' :
                          'text-green-600'
                        }`}>
                          {forecastData.forecasts.base.riskAssessment.level?.toUpperCase() || 'UNKNOWN'}
                        </span>
                        <span className="text-sm text-gray-600">
                          ({forecastData.forecasts.base.riskAssessment.totalRisks || 0} total risks)
                        </span>
                      </div>
                      {forecastData.forecasts.base.riskAssessment.breakdown && (
                        <div className="flex gap-2 text-xs">
                          <span className="bg-red-100 text-red-800 px-2 py-1 rounded">
                            High: {forecastData.forecasts.base.riskAssessment.breakdown.high || 0}
                          </span>
                          <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded">
                            Medium: {forecastData.forecasts.base.riskAssessment.breakdown.medium || 0}
                          </span>
                          <span className="bg-green-100 text-green-800 px-2 py-1 rounded">
                            Low: {forecastData.forecasts.base.riskAssessment.breakdown.low || 0}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>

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
                  <span className="text-xl font-bold text-gray-800">Spending Analysis</span>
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
                      {expenseBreakdown.map((item) => (
                        <div key={item.name} className="flex items-center justify-between text-sm">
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
        </div>

        {/* AI Insights */}
        {(forecastData?.insights && forecastData.insights.length > 0) && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <Card className="border-0 shadow-sm bg-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <Brain className="w-6 h-6 text-indigo-600" />
                  <span className="text-xl font-bold text-gray-800">AI Insights</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {forecastData.insights.map((insight, index) => (
                    <div key={index} className="flex items-start gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <CheckCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-800 mb-1">{insight.title || insight.description || 'Insight'}</h4>
                        <p className="text-sm text-gray-700">{insight.description || insight.title || 'No description available'}</p>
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
                  
                  {/* Financial Trends */}
                  {trendsData && (
                    <div className="p-4 bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-lg">
                      <div className="flex items-center gap-2 mb-3">
                        <TrendingUp className="w-5 h-5 text-purple-600" />
                        <h4 className="text-lg font-semibold text-gray-800">Financial Trends</h4>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Income Trends */}
                        <div className="space-y-2">
                          <h5 className="font-medium text-gray-700">Income Analysis</h5>
                          <div className="space-y-1 text-sm">
                            <div className="flex justify-between">
                              <span className="text-gray-600">Average:</span>
                              <span className="font-medium">${trendsData.income?.average || 0}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Median:</span>
                              <span className="font-medium">${trendsData.income?.median || 0}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Trend:</span>
                              <span className={`font-medium ${trendsData.income?.trend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {trendsData.income?.trend >= 0 ? '+' : ''}{trendsData.income?.trend || 0}%
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        {/* Expense Trends */}
                        <div className="space-y-2">
                          <h5 className="font-medium text-gray-700">Expense Analysis</h5>
                          <div className="space-y-1 text-sm">
                            <div className="flex justify-between">
                              <span className="text-gray-600">Average:</span>
                              <span className="font-medium">${trendsData.expenses?.average || 0}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Median:</span>
                              <span className="font-medium">${trendsData.expenses?.median || 0}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Trend:</span>
                              <span className={`font-medium ${trendsData.expenses?.trend >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                                {trendsData.expenses?.trend >= 0 ? '+' : ''}{trendsData.expenses?.trend || 0}%
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      {/* Patterns */}
                      {trendsData.patterns && (
                        <div className="mt-4 pt-4 border-t border-purple-200">
                          <h5 className="font-medium text-gray-700 mb-2">Spending Patterns</h5>
                          <div className="grid grid-cols-3 gap-4 text-sm">
                            <div className="text-center">
                              <div className="text-gray-600">Income Pattern</div>
                              <div className="font-medium">{trendsData.patterns.income || 0}%</div>
                            </div>
                            <div className="text-center">
                              <div className="text-gray-600">Expense Pattern</div>
                              <div className="font-medium">{trendsData.patterns.expenses || 0}%</div>
                            </div>
                            <div className="text-center">
                              <div className="text-gray-600">Net Cash Flow</div>
                              <div className={`font-medium ${trendsData.patterns.netCashFlow >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {trendsData.patterns.netCashFlow >= 0 ? '+' : ''}{trendsData.patterns.netCashFlow || 0}%
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  
                  {/* Scenario Analysis */}
                  {scenariosData && scenariosData.forecasts && (
                    <div className="p-4 bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg">
                      <div className="flex items-center gap-2 mb-3">
                        <Target className="w-5 h-5 text-green-600" />
                        <h4 className="text-lg font-semibold text-gray-800">Scenario Analysis</h4>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Base Scenario */}
                        {scenariosData.forecasts.base && (
                          <div className="space-y-2">
                            <h5 className="font-medium text-gray-700">Base Scenario</h5>
                            <div className="space-y-1 text-sm">
                              <div className="flex justify-between">
                                <span className="text-gray-600">Final Balance:</span>
                                <span className="font-medium">${scenariosData.forecasts.base.summary?.finalBalance || 0}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Net Cash Flow:</span>
                                <span className="font-medium">${scenariosData.forecasts.base.summary?.netCashFlow || 0}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Runway Days:</span>
                                <span className="font-medium">{scenariosData.forecasts.base.runway?.runwayDays || 0}</span>
                              </div>
                            </div>
                          </div>
                        )}
                        
                        {/* Optimistic Scenario */}
                        {scenariosData.forecasts.optimistic && (
                          <div className="space-y-2">
                            <h5 className="font-medium text-gray-700">Optimistic Scenario</h5>
                            <div className="space-y-1 text-sm">
                              <div className="flex justify-between">
                                <span className="text-gray-600">Final Balance:</span>
                                <span className="font-medium text-green-600">${scenariosData.forecasts.optimistic.summary?.finalBalance || 0}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Net Cash Flow:</span>
                                <span className="font-medium text-green-600">${scenariosData.forecasts.optimistic.summary?.netCashFlow || 0}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Runway Days:</span>
                                <span className="font-medium text-green-600">{scenariosData.forecasts.optimistic.runway?.runwayDays || 0}</span>
                              </div>
                            </div>
                          </div>
                        )}
                        
                        {/* Pessimistic Scenario */}
                        {scenariosData.forecasts.pessimistic && (
                          <div className="space-y-2">
                            <h5 className="font-medium text-gray-700">Pessimistic Scenario</h5>
                            <div className="space-y-1 text-sm">
                              <div className="flex justify-between">
                                <span className="text-gray-600">Final Balance:</span>
                                <span className="font-medium text-red-600">${scenariosData.forecasts.pessimistic.summary?.finalBalance || 0}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Net Cash Flow:</span>
                                <span className="font-medium text-red-600">${scenariosData.forecasts.pessimistic.summary?.netCashFlow || 0}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Runway Days:</span>
                                <span className="font-medium text-red-600">{scenariosData.forecasts.pessimistic.runway?.runwayDays || 0}</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                      
                      {/* Scenario Summary */}
                      <div className="mt-4 pt-4 border-t border-green-200">
                        <h5 className="font-medium text-gray-700 mb-2">Scenario Comparison</h5>
                        <div className="grid grid-cols-3 gap-4 text-sm">
                          <div className="text-center">
                            <div className="text-gray-600">Base</div>
                            <div className="font-medium">${scenariosData.forecasts.base?.summary?.finalBalance || 0}</div>
                          </div>
                          <div className="text-center">
                            <div className="text-gray-600">Optimistic</div>
                            <div className="font-medium text-green-600">${scenariosData.forecasts.optimistic?.summary?.finalBalance || 0}</div>
                          </div>
                          <div className="text-center">
                            <div className="text-gray-600">Pessimistic</div>
                            <div className="font-medium text-red-600">${scenariosData.forecasts.pessimistic?.summary?.finalBalance || 0}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>

      {/* Floating AI Chat */}
      <FloatingChatButton />

      {/* Insights/Risk/Trends Popup */}
      {showInsightsPopup && (
        <div className="fixed inset-0 z-[9002] flex items-center justify-center bg-black/60 p-4" onClick={() => setShowInsightsPopup(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto" onClick={(e)=>e.stopPropagation()}>
            <div className="p-5 border-b flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-900">Live Insights & Trends</h3>
                <p className="text-sm text-gray-600">Data refreshed on open to reflect latest backend values.</p>
              </div>
              <button aria-label="Close" onClick={() => setShowInsightsPopup(false)} className="ml-4 rounded-full p-2 hover:bg-gray-100 text-gray-500">✕</button>
            </div>
            <div className="p-5 space-y-6">
              {/* Confidence */}
              {forecastData?.confidenceLevel && (
                <div className="mb-4">
                  <div className="text-sm font-medium text-gray-800 mb-1">AI Confidence Level</div>
                  <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-3 bg-blue-400" style={{ width: `${forecastData.confidenceLevel?.percentage || 0}%` }}></div>
                  </div>
                  <div className="text-sm text-gray-600 mt-1">{forecastData.confidenceLevel?.label} ({forecastData.confidenceLevel?.percentage || 0}%)</div>
                </div>
              )}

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
    </div>
  );
}
