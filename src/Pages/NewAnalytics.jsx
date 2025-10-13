import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LineChart, 
  TrendingUp, 
  Brain, 
  DollarSign, 
  AlertTriangle,
  AlertCircle,
  CheckCircle,
  BarChart3,
  Loader2,
  TrendingDown,
  Target,
  Heart,
  Calendar,
  Wallet,
  Activity,
  PieChart
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { TransactionService } from '../services/api/transactionService';
import { CashFlowService } from '../services/api/cashFlowService';
import { useAuth } from '../services/auth/AuthContext';
import { useTransactions } from '../hooks/useTransactions';
import { useDashboardPlaid } from '../hooks/useDashboardPlaid';
import { toast } from 'react-hot-toast';

export default function NewAnalytics() {
  // State for data
  const [trendsData, setTrendsData] = useState(null);
  const [runwayData, setRunwayData] = useState(null);
  const [forecastData, setForecastData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [categorySpending, setCategorySpending] = useState(null);

  // State for active tab
  const [activeTab, setActiveTab] = useState('Overview');
  
  // State for patterns data
  const [patternsData, setPatternsData] = useState(null);
  
  // State for trends data
  const [trendsChartData, setTrendsChartData] = useState(null);

  // Auth context
  const { isAuthenticated, authLoading } = useAuth();

  // Use the same data sources as the dashboard
  const { transactions: realTransactions, loading: transactionsLoading } = useTransactions({ limit: 1000 }, isAuthenticated);
  const { 
    plaidAccounts, 
    plaidTotalBalance, 
    plaidDerivedData,
    loading: plaidLoading 
  } = useDashboardPlaid();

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
      console.error('❌ Error fetching trends:', err);
      setTrendsData(null);
    }
  };

  // Fetch Spending by Category using real transaction data (same as dashboard)
  const fetchCategorySpending = async () => {
    try {
      console.log('🚀 Fetching category spending from real transactions...');
      
      // Use the real transactions from the dashboard hook
      const transactions = Array.isArray(realTransactions) ? realTransactions : [];
      console.log('📊 Total transactions available:', transactions.length);
      
      if (transactions.length === 0) {
        console.log('⚠️ No transactions available for category analysis');
        setCategorySpending({ totalSpending: 0, categories: [], summary: { transactionCount: 0, averageTransaction: 0, topCategory: null } });
        return;
      }

      // Group transactions by category
      const byCategory = new Map();
      let totalSpending = 0;
      let transactionCount = 0;

      transactions.forEach(tx => {
        const amount = Math.abs(Number(tx.amount) || 0);
        const category = tx.category || tx.categoryName || 'Other';
        
        // Only include expense transactions (positive amounts)
        if (amount > 0) {
          byCategory.set(category, (byCategory.get(category) || 0) + amount);
          totalSpending += amount;
          transactionCount += 1;
        }
      });

      // Convert to array and sort by amount
      const categories = Array.from(byCategory.entries())
        .map(([category, amount]) => ({ category, amount }))
        .sort((a, b) => b.amount - a.amount);

      const summary = {
        transactionCount,
        averageTransaction: transactionCount > 0 ? totalSpending / transactionCount : 0,
        topCategory: categories[0]?.category || null
      };

      console.log('✅ Category spending computed:', { totalSpending, categories: categories.length, summary });
      setCategorySpending({ totalSpending, categories, summary });
    } catch (err) {
      console.error('❌ Error computing category spending:', err);
      setCategorySpending(null);
    }
  };

  // Calculate spending patterns from real transaction data
  const calculatePatternsData = async () => {
    try {
      console.log('🚀 Calculating spending patterns from real transactions...');
      
      const transactions = Array.isArray(realTransactions) ? realTransactions : [];
      console.log('📊 Total transactions available for patterns:', transactions.length);
      
      if (transactions.length === 0) {
        console.log('⚠️ No transactions available for patterns analysis');
        setPatternsData({
          dailySpending: { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0 },
          peakHours: '12PM - 6PM',
          averageTransaction: 0,
          monthlyTransactions: 0
        });
        return;
      }

      // Calculate daily spending patterns
      const dailySpending = { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0 };
      const hourlySpending = new Array(24).fill(0);
      let totalAmount = 0;
      let transactionCount = 0;

      transactions.forEach(tx => {
        const amount = Math.abs(Number(tx.amount) || 0);
        if (amount <= 0) return;

        const date = new Date(tx.date || tx.createdAt || tx.transaction_date);
        const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, etc.
        const hour = date.getHours();

        // Map day of week to our keys
        const dayMap = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const dayKey = dayMap[dayOfWeek];
        
        if (dayKey) {
          dailySpending[dayKey] += amount;
        }
        
        hourlySpending[hour] += amount;
        totalAmount += amount;
        transactionCount += 1;
      });

      // Find peak hours (4-hour window with highest spending)
      let maxSpending = 0;
      let peakStartHour = 12;
      for (let i = 0; i <= 20; i++) { // Check 4-hour windows
        const windowSpending = hourlySpending.slice(i, i + 4).reduce((sum, val) => sum + val, 0);
        if (windowSpending > maxSpending) {
          maxSpending = windowSpending;
          peakStartHour = i;
        }
      }

      const peakEndHour = peakStartHour + 4;
      const formatHour = (hour) => {
        if (hour === 0) return '12AM';
        if (hour < 12) return `${hour}AM`;
        if (hour === 12) return '12PM';
        return `${hour - 12}PM`;
      };
      const peakHours = `${formatHour(peakStartHour)} - ${formatHour(peakEndHour)}`;

      const patternsData = {
        dailySpending,
        peakHours,
        averageTransaction: transactionCount > 0 ? totalAmount / transactionCount : 0,
        monthlyTransactions: transactionCount
      };

      console.log('✅ Patterns data calculated:', patternsData);
      setPatternsData(patternsData);
    } catch (err) {
      console.error('❌ Error calculating patterns data:', err);
      setPatternsData(null);
    }
  };

  // Calculate Wallet Trends data from real transactions
  const calculateTrendsData = async () => {
    try {
      console.log('🚀 Calculating wallet trends from real transactions...');
      
      const transactions = Array.isArray(realTransactions) ? realTransactions : [];
      console.log('📊 Total transactions available for trends:', transactions.length);
      
      if (transactions.length === 0) {
        console.log('⚠️ No transactions available for trends analysis');
        setTrendsChartData({
          dailyData: [],
          savingsData: [],
          expensesData: []
        });
        return;
      }

      // Get last 30 days of data
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      
      // Filter transactions from last 30 days
      const recentTransactions = transactions.filter(tx => {
        const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
        return txDate >= thirtyDaysAgo;
      });

      console.log('📅 Recent transactions (30 days):', recentTransactions.length);

      // Group transactions by date
      const dailyData = new Map();
      const dailyExpenses = new Map();
      const dailyIncome = new Map();

      recentTransactions.forEach(tx => {
        const amount = Number(tx.amount) || 0;
        const date = new Date(tx.date || tx.createdAt || tx.transaction_date);
        const dateKey = date.toISOString().split('T')[0];
        
        // Initialize if not exists
        if (!dailyData.has(dateKey)) {
          dailyData.set(dateKey, 0);
          dailyExpenses.set(dateKey, 0);
          dailyIncome.set(dateKey, 0);
        }
        
        // Categorize by transaction type
        if (amount < 0 || (tx.type && tx.type.toLowerCase().includes('expense'))) {
          // Expense
          dailyExpenses.set(dateKey, dailyExpenses.get(dateKey) + Math.abs(amount));
          dailyData.set(dateKey, dailyData.get(dateKey) - Math.abs(amount));
        } else if (amount > 0 || (tx.type && tx.type.toLowerCase().includes('income'))) {
          // Income
          dailyIncome.set(dateKey, dailyIncome.get(dateKey) + amount);
          dailyData.set(dateKey, dailyData.get(dateKey) + amount);
        }
      });

      // Convert to arrays and sort by date
      const sortedDates = Array.from(dailyData.keys()).sort();
      
      // Calculate cumulative savings (running balance)
      let cumulativeSavings = 0;
      const savingsData = [];
      const expensesData = [];
      const dates = [];

      sortedDates.forEach(date => {
        const income = dailyIncome.get(date) || 0;
        const expenses = dailyExpenses.get(date) || 0;
        
        cumulativeSavings += income - expenses;
        
        dates.push(new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
        savingsData.push(cumulativeSavings);
        expensesData.push(expenses);
      });

      const trendsData = {
        dates,
        savingsData,
        expensesData,
        totalIncome: Array.from(dailyIncome.values()).reduce((sum, val) => sum + val, 0),
        totalExpenses: Array.from(dailyExpenses.values()).reduce((sum, val) => sum + val, 0),
        averageDailySavings: savingsData.length > 0 ? savingsData.reduce((sum, val) => sum + val, 0) / savingsData.length : 0,
        averageDailyExpenses: expensesData.length > 0 ? expensesData.reduce((sum, val) => sum + val, 0) / expensesData.length : 0
      };

      console.log('✅ Trends data calculated:', trendsData);
      setTrendsChartData(trendsData);
    } catch (err) {
      console.error('❌ Error calculating trends data:', err);
      setTrendsChartData(null);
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

  // Fetch Cash Flow Forecast (for Data Quality and Risk Assessment)
  const fetchForecast = async () => {
    try {
      console.log('🚀 Fetching cash flow forecast...');
      const apiParams = {
        forecastPeriod: 'monthly',
        forecastDate: new Date().toISOString().split('T')[0],
        includeIncomePrediction: true,
        includeExpensePrediction: true,
        includeSavingsPrediction: true,
        includeRunwayDays: true,
        format: 'json'
      };
      
      const response = await CashFlowService.getForecast(apiParams);
      console.log('✅ Cash flow forecast response:', response.data);
      setForecastData(response.data);
    } catch (err) {
      console.error('❌ Error fetching forecast data:', err);
      setForecastData(null);
    }
  };

  // Load data when authentication is ready
  useEffect(() => {
    if (!isAuthenticated || authLoading) {
      return;
    }

    const loadData = async () => {
      setLoading(true);
      setError(null);
      
      try {
        await Promise.all([
          fetchTrends(),
          fetchRunway(),
          fetchForecast(),
          fetchCategorySpending(),
          calculatePatternsData(),
          calculateTrendsData()
        ]);
      } catch (err) {
        console.error('❌ Data loading error:', err);
        setError('Failed to load analytics data');
        toast.error('Failed to load analytics data');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [isAuthenticated, authLoading]);

  // Update category spending, patterns, and trends when real transactions change
  useEffect(() => {
    if (realTransactions && realTransactions.length > 0 && isAuthenticated) {
      console.log('🔄 Real transactions updated, refreshing analytics data...');
      fetchCategorySpending();
      calculatePatternsData();
      calculateTrendsData();
    }
  }, [realTransactions, isAuthenticated]);

  return (
    <div className="min-h-screen bg-slate-50 p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Section */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Card className="border-0 bg-gradient-to-br from-indigo-600 to-purple-700 text-white shadow-lg overflow-hidden rounded-xl">
            <CardContent className="p-8 lg:p-10">
              <div className="flex flex-col lg:flex-row justify-between items-start gap-8">
                <div className="space-y-6 flex-1">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-white/20 backdrop-blur-sm rounded-xl border border-white/20">
                      <LineChart className="w-8 h-8 text-white" />
                    </div>
                    <div>
                      <h1 className="text-3xl lg:text-4xl font-bold leading-tight">
                        Analytics Dashboard
                      </h1>
                      <p className="text-lg text-indigo-200">
                        Advanced financial intelligence and insights
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/20">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-white">
                      {trendsData && runwayData && forecastData ? '4' : '0'}
                    </div>
                    <div className="text-sm text-indigo-200">Active Metrics</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Financial Metrics Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {/* Average Monthly Income */}
          <motion.div
            className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-lg transition-all duration-300"
            whileHover={{ scale: 1.02 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium text-gray-600">Average Monthly Income</h3>
              <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-white" />
              </div>
            </div>
            <div className="space-y-2">
              <div className="text-2xl font-bold text-gray-900">
                ${trendsData?.stats?.income ? Number(trendsData.stats.income).toFixed(0) : 
                  forecastData?.incomePrediction ? Number(forecastData.incomePrediction).toFixed(0) : '0'}
              </div>
              <div className="flex items-center gap-1 text-sm">
                <TrendingUp className="w-4 h-4 text-green-500" />
                <span className="text-green-600 font-medium">
                  {(() => {
                    const currentIncome = trendsData?.stats?.income || forecastData?.incomePrediction || 0;
                    const previousIncome = trendsData?.patterns?.income || 0;
                    const change = previousIncome > 0 ? ((currentIncome - previousIncome) / previousIncome) * 100 : 0;
                    return change > 0 ? `+${change.toFixed(1)}%` : `${change.toFixed(1)}%`;
                  })()}
                </span>
              </div>
            </div>
          </motion.div>

          {/* Average Monthly Expenses */}
          <motion.div
            className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-lg transition-all duration-300"
            whileHover={{ scale: 1.02 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium text-gray-600">Average Monthly Expenses</h3>
              <div className="w-10 h-10 bg-orange-500 rounded-lg flex items-center justify-center">
                <TrendingDown className="w-5 h-5 text-white" />
              </div>
            </div>
            <div className="space-y-2">
              <div className="text-2xl font-bold text-gray-900">
                ${trendsData?.stats?.expenses ? Number(trendsData.stats.expenses).toFixed(0) : 
                  forecastData?.expensePrediction ? Number(forecastData.expensePrediction).toFixed(0) : '0'}
              </div>
              <div className="flex items-center gap-1 text-sm">
                <TrendingDown className="w-4 h-4 text-orange-500" />
                <span className="text-orange-600 font-medium">
                  {(() => {
                    const currentExpenses = trendsData?.stats?.expenses || forecastData?.expensePrediction || 0;
                    const previousExpenses = trendsData?.patterns?.expenses || 0;
                    const change = previousExpenses > 0 ? ((currentExpenses - previousExpenses) / previousExpenses) * 100 : 0;
                    return change > 0 ? `+${change.toFixed(1)}%` : `${change.toFixed(1)}%`;
                  })()}
                </span>
              </div>
            </div>
          </motion.div>

          {/* Savings Rate */}
          <motion.div
            className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-lg transition-all duration-300"
            whileHover={{ scale: 1.02 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium text-gray-600">Savings Rate</h3>
              <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                <Target className="w-5 h-5 text-white" />
              </div>
            </div>
            <div className="space-y-2">
              <div className="text-2xl font-bold text-gray-900">
                {(() => {
                  const income = trendsData?.stats?.income || forecastData?.incomePrediction || 0;
                  const expenses = trendsData?.stats?.expenses || forecastData?.expensePrediction || 0;
                  const savings = income - expenses;
                  const savingsRate = income > 0 ? (savings / income) * 100 : 0;
                  return `${savingsRate.toFixed(1)}%`;
                })()}
              </div>
              <div className="flex items-center gap-1 text-sm">
                <TrendingUp className="w-4 h-4 text-green-500" />
                <span className="text-green-600 font-medium">
                  {(() => {
                    const currentIncome = trendsData?.stats?.income || forecastData?.incomePrediction || 0;
                    const currentExpenses = trendsData?.stats?.expenses || forecastData?.expensePrediction || 0;
                    const currentSavingsRate = currentIncome > 0 ? ((currentIncome - currentExpenses) / currentIncome) * 100 : 0;
                    
                    const previousIncome = trendsData?.patterns?.income || 0;
                    const previousExpenses = trendsData?.patterns?.expenses || 0;
                    const previousSavingsRate = previousIncome > 0 ? ((previousIncome - previousExpenses) / previousIncome) * 100 : 0;
                    
                    const change = previousSavingsRate > 0 ? currentSavingsRate - previousSavingsRate : 0;
                    return change > 0 ? `+${change.toFixed(1)}%` : `${change.toFixed(1)}%`;
                  })()}
                </span>
              </div>
            </div>
          </motion.div>

          {/* Financial Health Score */}
          <motion.div
            className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-lg transition-all duration-300"
            whileHover={{ scale: 1.02 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium text-gray-600">Financial Health Score</h3>
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                <Heart className="w-5 h-5 text-white" />
              </div>
            </div>
            <div className="space-y-2">
              <div className="text-2xl font-bold text-gray-900">
                {(() => {
                  const income = trendsData?.stats?.income || forecastData?.incomePrediction || 0;
                  const expenses = trendsData?.stats?.expenses || forecastData?.expensePrediction || 0;
                  const savings = income - expenses;
                  const savingsRate = income > 0 ? (savings / income) * 100 : 0;
                  const runwayDays = runwayData?.runwayDays || 0;
                  
                  // Calculate health score based on savings rate and runway
                  let healthScore = 5.0; // Base score
                  if (savingsRate > 20) healthScore += 2.0;
                  else if (savingsRate > 10) healthScore += 1.0;
                  else if (savingsRate > 0) healthScore += 0.5;
                  else healthScore -= 1.0;
                  
                  if (runwayDays > 90) healthScore += 1.5;
                  else if (runwayDays > 30) healthScore += 1.0;
                  else if (runwayDays > 0) healthScore += 0.5;
                  else healthScore -= 2.0;
                  
                  return `${Math.max(0, Math.min(10, healthScore)).toFixed(1)}/10`;
                })()}
              </div>
              <div className="flex items-center gap-1 text-sm">
                <TrendingUp className="w-4 h-4 text-green-500" />
                <span className="text-green-600 font-medium">
                  {(() => {
                    const currentIncome = trendsData?.stats?.income || forecastData?.incomePrediction || 0;
                    const currentExpenses = trendsData?.stats?.expenses || forecastData?.expensePrediction || 0;
                    const currentSavingsRate = currentIncome > 0 ? ((currentIncome - currentExpenses) / currentIncome) * 100 : 0;
                    const currentRunwayDays = runwayData?.runwayDays || 0;
                    
                    // Calculate current health score
                    let currentHealthScore = 5.0;
                    if (currentSavingsRate > 20) currentHealthScore += 2.0;
                    else if (currentSavingsRate > 10) currentHealthScore += 1.0;
                    else if (currentSavingsRate > 0) currentHealthScore += 0.5;
                    else currentHealthScore -= 1.0;
                    
                    if (currentRunwayDays > 90) currentHealthScore += 1.5;
                    else if (currentRunwayDays > 30) currentHealthScore += 1.0;
                    else if (currentRunwayDays > 0) currentHealthScore += 0.5;
                    else currentHealthScore -= 2.0;
                    
                    // Calculate previous health score (using patterns data as baseline)
                    const previousIncome = trendsData?.patterns?.income || 0;
                    const previousExpenses = trendsData?.patterns?.expenses || 0;
                    const previousSavingsRate = previousIncome > 0 ? ((previousIncome - previousExpenses) / previousIncome) * 100 : 0;
                    
                    let previousHealthScore = 5.0;
                    if (previousSavingsRate > 20) previousHealthScore += 2.0;
                    else if (previousSavingsRate > 10) previousHealthScore += 1.0;
                    else if (previousSavingsRate > 0) previousHealthScore += 0.5;
                    else previousHealthScore -= 1.0;
                    
                    const change = currentHealthScore - previousHealthScore;
                    return change > 0 ? `+${change.toFixed(1)}` : `${change.toFixed(1)}`;
                  })()}
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>

        {/* Income vs Expenses Chart Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          {/* Navigation Tabs */}
          <div className="flex space-x-1 mb-6">
            {['Overview', 'Trends', 'Categories', 'Patterns'].map((tab, index) => (
              <motion.button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  tab === activeTab
                    ? 'bg-white text-gray-900 shadow-sm border border-gray-200'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {tab}
              </motion.button>
            ))}
          </div>

          {/* Tab Content */}
          <AnimatePresence mode="wait">
            {activeTab === 'Overview' && (
              <motion.div
                key="overview"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
              >
                {/* Income vs Expenses Chart Card */}
                <Card className="bg-white shadow-sm border border-gray-200 rounded-xl overflow-hidden">
                  <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-xl font-bold text-gray-900">Income vs Expenses</CardTitle>
                        <p className="text-sm text-gray-600 mt-1">Monthly comparison of your financial flow</p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pb-6">
                    {/* Chart Container */}
                    <div className="h-80 flex items-end justify-center space-x-2">
                      {(() => {
                        // Generate sample monthly data based on trends data
                        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
                        const baseIncome = trendsData?.stats?.income || forecastData?.incomePrediction || 8000;
                        const baseExpenses = trendsData?.stats?.expenses || forecastData?.expensePrediction || 4000;
                        
                        // Create realistic monthly variations
                        const monthlyData = months.map((month, index) => {
                          const incomeVariation = (Math.random() - 0.5) * 0.2; // ±10% variation
                          const expenseVariation = (Math.random() - 0.5) * 0.15; // ±7.5% variation
                          
                          return {
                            month,
                            income: Math.round(baseIncome * (1 + incomeVariation + (index * 0.02))), // Slight upward trend
                            expenses: Math.round(baseExpenses * (1 + expenseVariation))
                          };
                        });

                        const maxValue = Math.max(...monthlyData.map(d => Math.max(d.income, d.expenses)));
                        const scaleFactor = 200 / maxValue; // Chart height is 200px

                        return (
                          <div className="flex items-end justify-center space-x-3 w-full">
                            {monthlyData.map((data, index) => (
                              <motion.div
                                key={data.month}
                                className="flex flex-col items-center space-y-2"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.1 }}
                              >
                                {/* Bars Container */}
                                <div className="flex items-end space-x-1">
                                  {/* Income Bar */}
                                  <motion.div
                                    className="bg-green-500 rounded-t-sm relative group"
                                    style={{ height: `${data.income * scaleFactor}px`, width: '20px' }}
                                    initial={{ height: 0 }}
                                    animate={{ height: `${data.income * scaleFactor}px` }}
                                    transition={{ duration: 0.8, delay: index * 0.1 + 0.3 }}
                                    whileHover={{ scale: 1.05 }}
                                  >
                                    {/* Tooltip */}
                                    <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap">
                                      ${data.income.toLocaleString()}
                                    </div>
                                  </motion.div>
                                  
                                  {/* Expenses Bar */}
                                  <motion.div
                                    className="bg-orange-500 rounded-t-sm relative group"
                                    style={{ height: `${data.expenses * scaleFactor}px`, width: '20px' }}
                                    initial={{ height: 0 }}
                                    animate={{ height: `${data.expenses * scaleFactor}px` }}
                                    transition={{ duration: 0.8, delay: index * 0.1 + 0.5 }}
                                    whileHover={{ scale: 1.05 }}
                                  >
                                    {/* Tooltip */}
                                    <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap">
                                      ${data.expenses.toLocaleString()}
                                    </div>
                                  </motion.div>
                                </div>
                                
                                {/* Month Label */}
                                <span className="text-xs text-gray-600 font-medium">{data.month}</span>
                              </motion.div>
                            ))}
                          </div>
                        );
                      })()}
                    </div>

                    {/* Legend */}
                    <div className="flex justify-center items-center space-x-6 mt-6 pt-4 border-t border-gray-100">
                      <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 bg-green-500 rounded-sm"></div>
                        <span className="text-sm text-gray-600">Income</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 bg-orange-500 rounded-sm"></div>
                        <span className="text-sm text-gray-600">Expenses</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {activeTab === 'Trends' && (
              <motion.div
                key="trends"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="grid grid-cols-1 lg:grid-cols-2 gap-6"
              >
                {/* Wallet Trends Chart */}
                <Card className="bg-white shadow-sm border border-gray-200 rounded-xl overflow-hidden">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-xl font-bold text-gray-900 flex items-center gap-2">
                      <Wallet className="w-5 h-5 text-purple-600" />
                      Wallet Trends
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pb-6">
                    {/* Line Chart Container */}
                    <div className="h-64 relative">
                      {trendsChartData && trendsChartData.dates.length > 0 ? (
                        <div className="relative w-full h-full">
                          {/* Chart Area */}
                          <svg width="100%" height="100%" viewBox="0 0 800 200" className="overflow-visible">
                            {/* Grid Lines */}
                            {[0, 0.25, 0.5, 0.75, 1].map((ratio, index) => (
                              <line
                                key={index}
                                x1="0"
                                y1={200 * ratio}
                                x2="800"
                                y2={200 * ratio}
                                stroke="#f3f4f6"
                                strokeWidth="1"
                              />
                            ))}

                            {/* Calculate chart dimensions */}
                            {(() => {
                              const maxSavings = Math.max(...trendsChartData.savingsData);
                              const minSavings = Math.min(...trendsChartData.savingsData);
                              const maxExpenses = Math.max(...trendsChartData.expensesData);
                              const maxValue = Math.max(maxSavings, maxExpenses);
                              const minValue = Math.min(minSavings, 0);
                              const range = maxValue - minValue;
                              const pointSpacing = 800 / (trendsChartData.dates.length - 1);

                              return (
                                <>
                                  {/* Expenses Area Fill */}
                                  <motion.path
                                    d={`M 0 200 ${trendsChartData.expensesData.map((value, i) => 
                                      `L ${i * pointSpacing} ${200 - ((value - minValue) / range) * 200}`
                                    ).join(' ')} L ${800} 200 Z`}
                                    fill="#3b82f6"
                                    fillOpacity="0.1"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    transition={{ duration: 1, delay: 1 }}
                                  />

                                  {/* Savings Line */}
                                  <motion.path
                                    d={`M 0 ${200 - ((trendsChartData.savingsData[0] - minValue) / range) * 200} ${trendsChartData.savingsData.map((value, i) => 
                                      `L ${i * pointSpacing} ${200 - ((value - minValue) / range) * 200}`
                                    ).join(' ')}`}
                                    fill="none"
                                    stroke="#3b82f6"
                                    strokeWidth="2"
                                    initial={{ pathLength: 0 }}
                                    animate={{ pathLength: 1 }}
                                    transition={{ duration: 2, delay: 0.5 }}
                                  />

                                  {/* Expenses Line */}
                                  <motion.path
                                    d={`M 0 ${200 - ((trendsChartData.expensesData[0] - minValue) / range) * 200} ${trendsChartData.expensesData.map((value, i) => 
                                      `L ${i * pointSpacing} ${200 - ((value - minValue) / range) * 200}`
                                    ).join(' ')}`}
                                    fill="none"
                                    stroke="#1f2937"
                                    strokeWidth="2"
                                    initial={{ pathLength: 0 }}
                                    animate={{ pathLength: 1 }}
                                    transition={{ duration: 2, delay: 0.7 }}
                                  />

                                  {/* Data Points */}
                                  {trendsChartData.savingsData.map((value, index) => (
                                    <motion.g key={`savings-${index}`}>
                                      <motion.circle
                                        cx={index * pointSpacing}
                                        cy={200 - ((value - minValue) / range) * 200}
                                        r="4"
                                        fill="#3b82f6"
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        transition={{ delay: 1.5 + index * 0.1 }}
                                        whileHover={{ scale: 1.5 }}
                                      />
                                    </motion.g>
                                  ))}
                                  {trendsChartData.expensesData.map((value, index) => (
                                    <motion.g key={`expenses-${index}`}>
                                      <motion.circle
                                        cx={index * pointSpacing}
                                        cy={200 - ((value - minValue) / range) * 200}
                                        r="4"
                                        fill="#1f2937"
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        transition={{ delay: 1.5 + index * 0.1 }}
                                        whileHover={{ scale: 1.5 }}
                                      />
                                    </motion.g>
                                  ))}
                                </>
                              );
                            })()}
                          </svg>

                          {/* X-axis Labels */}
                          <div className="absolute bottom-0 left-0 right-0 flex justify-between px-2">
                            {trendsChartData.dates.map((date, index) => (
                              <span key={index} className="text-xs text-gray-500">
                                {date}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center h-full text-gray-500">
                          <div className="text-center">
                            <Wallet className="w-12 h-12 mx-auto mb-2 opacity-50" />
                            <p>No trends data available</p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Legend */}
                    <div className="flex justify-center items-center space-x-6 mt-4 pt-4 border-t border-gray-100">
                      <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                        <span className="text-sm text-gray-600">Savings</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 bg-gray-800 rounded-full"></div>
                        <span className="text-sm text-gray-600">Expenses</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Trend Analysis & Forecast */}
                <div className="space-y-6">
                  {/* Trend Analysis */}
                  <Card className="bg-white shadow-sm border border-gray-200 rounded-xl">
                    <CardHeader className="pb-4">
                      <CardTitle className="text-lg font-bold text-gray-900">Trend Analysis</CardTitle>
                      <p className="text-sm text-gray-600">Key insights from your spending</p>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {trendsChartData ? (
                        <>
                          {/* Average Weekly Spending */}
                          <motion.div 
                            className="bg-gray-50 p-4 rounded-lg"
                            whileHover={{ scale: 1.02 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <div className="text-sm text-gray-600 mb-1">Average Daily Spending</div>
                            <div className="text-2xl font-bold text-blue-600">${trendsChartData.averageDailyExpenses.toFixed(0)}</div>
                            <div className="text-xs text-gray-500">Based on recent activity</div>
                          </motion.div>

                          {/* Peak Spending Day */}
                          <motion.div 
                            className="bg-gray-50 p-4 rounded-lg"
                            whileHover={{ scale: 1.02 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <div className="text-sm text-gray-600 mb-1">Total Income (30 days)</div>
                            <div className="text-2xl font-bold text-blue-600">${trendsChartData.totalIncome.toFixed(0)}</div>
                            <div className="text-xs text-gray-500">Recent period</div>
                          </motion.div>

                          {/* Lowest Spending Day */}
                          <motion.div 
                            className="bg-gray-50 p-4 rounded-lg"
                            whileHover={{ scale: 1.02 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <div className="text-sm text-gray-600 mb-1">Total Expenses (30 days)</div>
                            <div className="text-2xl font-bold text-blue-600">${trendsChartData.totalExpenses.toFixed(0)}</div>
                            <div className="text-xs text-gray-500">Recent period</div>
                          </motion.div>

                          {/* Spending Volatility */}
                          <motion.div 
                            className="bg-gray-50 p-4 rounded-lg"
                            whileHover={{ scale: 1.02 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <div className="text-sm text-gray-600 mb-1">Net Savings (30 days)</div>
                            <div className="text-2xl font-bold text-blue-600">${(trendsChartData.totalIncome - trendsChartData.totalExpenses).toFixed(0)}</div>
                            <div className="text-xs text-gray-500">Income - Expenses</div>
                          </motion.div>
                        </>
                      ) : (
                        <div className="text-center text-gray-500 py-8">
                          <p>No trend analysis data available</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Forecast */}
                  <Card className="bg-white shadow-sm border border-gray-200 rounded-xl">
                    <CardHeader className="pb-4">
                      <CardTitle className="text-lg font-bold text-gray-900">Forecast</CardTitle>
                      <p className="text-sm text-gray-600">Projected spending next month</p>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {trendsChartData ? (
                        <>
                          {/* Expected Spending */}
                          <motion.div 
                            className="bg-gradient-to-r from-blue-500 to-blue-600 p-6 rounded-lg text-white"
                            whileHover={{ scale: 1.02 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <div className="text-sm text-blue-100 mb-2">Expected Monthly Spending</div>
                            <div className="text-3xl font-bold">${(trendsChartData.averageDailyExpenses * 30).toFixed(0)}</div>
                            <div className="text-sm text-blue-100">Based on daily average</div>
                          </motion.div>

                          {/* Best Case / Worst Case */}
                          <div className="grid grid-cols-2 gap-3">
                            <motion.div 
                              className="bg-gray-50 p-4 rounded-lg"
                              whileHover={{ scale: 1.02 }}
                              transition={{ type: "spring", stiffness: 300 }}
                            >
                              <div className="text-sm text-gray-600 mb-1">Best Case</div>
                              <div className="text-xl font-bold text-green-600">${(trendsChartData.averageDailyExpenses * 30 * 0.9).toFixed(0)}</div>
                            </motion.div>
                            <motion.div 
                              className="bg-gray-50 p-4 rounded-lg"
                              whileHover={{ scale: 1.02 }}
                              transition={{ type: "spring", stiffness: 300 }}
                            >
                              <div className="text-sm text-gray-600 mb-1">Worst Case</div>
                              <div className="text-xl font-bold text-orange-600">${(trendsChartData.averageDailyExpenses * 30 * 1.1).toFixed(0)}</div>
                            </motion.div>
                          </div>
                        </>
                      ) : (
                        <div className="text-center text-gray-500 py-8">
                          <p>No forecast data available</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Categories Tab Content */}
        {activeTab === 'Categories' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-6"
          >
            {/* Category Distribution Pie Chart */}
            <Card className="bg-white shadow-sm border border-gray-200 rounded-xl overflow-hidden">
              <CardHeader>
                <CardTitle className="text-xl font-bold text-gray-900">Category Distribution</CardTitle>
                <p className="text-sm text-gray-600">Visual breakdown of spending categories</p>
              </CardHeader>
              <CardContent>
                <div className="relative h-80 flex items-center justify-center">
                  {(() => {
                    const categories = categorySpending?.categories || [];
                    const total = categories.reduce((sum, c) => sum + (c.amount || 0), 0);
                    if (!total || categories.length === 0) {
                      return <div className="text-gray-500">No category data available</div>;
                    }

                    // Pie chart with SVG arcs
                    const radius = 120;
                    const cx = 150;
                    const cy = 150;
                    let startAngle = 0;
                    const colors = ['#7c3aed', '#f59e0b', '#eab308', '#3b82f6', '#6b7280', '#10b981', '#ef4444'];

                    const arcs = categories.map((cat, idx) => {
                      const value = cat.amount || 0;
                      const slice = value / total;
                      const angle = slice * Math.PI * 2;
                      const endAngle = startAngle + angle;
                      const x1 = cx + radius * Math.cos(startAngle);
                      const y1 = cy + radius * Math.sin(startAngle);
                      const x2 = cx + radius * Math.cos(endAngle);
                      const y2 = cy + radius * Math.sin(endAngle);
                      const largeArc = angle > Math.PI ? 1 : 0;
                      const path = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;
                      const midAngle = startAngle + angle / 2;
                      const labelX = cx + (radius + 24) * Math.cos(midAngle);
                      const labelY = cy + (radius + 24) * Math.sin(midAngle);
                      startAngle = endAngle;
                      return { path, color: colors[idx % colors.length], labelX, labelY, label: `${cat.category || 'Other'} ${Math.round(slice * 100)}%` };
                    });

                    return (
                      <svg width="100%" height="100%" viewBox="0 0 300 300">
                        {arcs.map((a, i) => (
                          <g key={i}>
                            <path d={a.path} fill={a.color} className="shadow-sm" />
                            <text x={a.labelX} y={a.labelY} fontSize="12" textAnchor="middle" fill={a.color}>
                              {a.label}
                            </text>
                          </g>
                        ))}
                      </svg>
                    );
                  })()}
                </div>
              </CardContent>
            </Card>

            {/* Category Details List */}
            <Card className="bg-white shadow-sm border border-gray-200 rounded-xl overflow-hidden">
              <CardHeader>
                <CardTitle className="text-xl font-bold text-gray-900">Category Details</CardTitle>
                <p className="text-sm text-gray-600">Detailed spending by category</p>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {(() => {
                    const categories = (categorySpending?.categories || []).slice().sort((a, b) => (b.amount || 0) - (a.amount || 0));
                    const total = categories.reduce((sum, c) => sum + (c.amount || 0), 0) || 1;
                    if (categories.length === 0) return <div className="text-gray-500">No category data available</div>;
                    const colorDots = ['bg-purple-500','bg-orange-500','bg-yellow-500','bg-blue-500','bg-gray-500','bg-emerald-500','bg-red-500'];
                    return categories.map((cat, idx) => (
                      <div key={idx} className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-r from-gray-50 to-gray-100 border border-gray-200">
                        <div className="flex items-center gap-3">
                          <span className={`w-3 h-3 rounded-full ${colorDots[idx % colorDots.length]}`}></span>
                          <div>
                            <div className="font-semibold text-gray-900">{cat.category || 'Other'}</div>
                            <div className="text-xs text-gray-600">{Math.round(((cat.amount || 0) / total) * 100)}% of total spending</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-bold text-gray-900">${Number(cat.amount || 0).toFixed(0)}</div>
                          <div className="text-xs text-gray-600">{Math.round(((cat.amount || 0) / total) * 100)}%</div>
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Patterns Tab Content */}
        {activeTab === 'Patterns' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="space-y-6"
          >
            {/* Daily Spending Pattern Chart */}
            <Card className="bg-white shadow-sm border border-gray-200 rounded-xl overflow-hidden">
              <CardHeader>
                <CardTitle className="text-xl font-bold text-gray-900">Daily Spending Pattern</CardTitle>
                <p className="text-sm text-gray-600">Average spending by day of the week</p>
              </CardHeader>
              <CardContent className="p-6">
                {patternsData && patternsData.dailySpending ? (
                  <div className="space-y-6">
                    {/* Chart */}
                    <div className="h-80 flex items-end justify-between gap-4 px-4">
                      {Object.entries(patternsData.dailySpending).map(([day, amount]) => {
                        const maxAmount = Math.max(...Object.values(patternsData.dailySpending));
                        const height = maxAmount > 0 ? (amount / maxAmount) * 200 : 0;
                        return (
                          <div key={day} className="flex flex-col items-center gap-3 flex-1 min-w-0">
                            {/* Amount label above bar */}
                            <div className="text-xs font-semibold text-gray-700 text-center whitespace-nowrap">
                              ${Math.round(amount)}
                            </div>
                            {/* Bar */}
                            <motion.div
                              className="w-full max-w-12 bg-gradient-to-t from-purple-600 to-purple-500 rounded-t-lg relative"
                              initial={{ height: 0 }}
                              animate={{ height: height }}
                              transition={{ duration: 0.8, delay: 0.2 }}
                              style={{ height: `${height}px`, minHeight: '4px' }}
                            />
                            {/* Day label below bar */}
                            <div className="text-xs text-gray-600 font-medium text-center whitespace-nowrap">
                              {day}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-64 text-gray-500">
                    <div className="text-center">
                      <BarChart3 className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>No spending pattern data available</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Patterns Metrics Cards */}
            {patternsData && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Peak Hours Card */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.1 }}
                >
                  <Card className="bg-white shadow-sm border border-gray-200 rounded-xl overflow-hidden hover:shadow-lg transition-all duration-300">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl">
                          <Activity className="w-6 h-6 text-white" />
                        </div>
                        <div className="flex-1">
                          <h3 className="text-sm font-medium text-gray-600">Peak Hours</h3>
                          <p className="text-2xl font-bold text-gray-900">{patternsData.peakHours || '12PM - 6PM'}</p>
                          <p className="text-xs text-gray-500">Most active spending time</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>

                {/* Average Transaction Card */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                >
                  <Card className="bg-white shadow-sm border border-gray-200 rounded-xl overflow-hidden hover:shadow-lg transition-all duration-300">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-gradient-to-br from-green-500 to-lime-500 rounded-xl">
                          <DollarSign className="w-6 h-6 text-white" />
                        </div>
                        <div className="flex-1">
                          <h3 className="text-sm font-medium text-gray-600">Average Transaction</h3>
                          <p className="text-2xl font-bold text-gray-900">${Number(patternsData.averageTransaction || 0).toFixed(2)}</p>
                          <p className="text-xs text-gray-500">Typical purchase amount</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>

                {/* Monthly Transactions Card */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.3 }}
                >
                  <Card className="bg-white shadow-sm border border-gray-200 rounded-xl overflow-hidden hover:shadow-lg transition-all duration-300">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl">
                          <PieChart className="w-6 h-6 text-white" />
                        </div>
                        <div className="flex-1">
                          <h3 className="text-sm font-medium text-gray-600">Monthly Transactions</h3>
                          <p className="text-2xl font-bold text-gray-900">{patternsData.monthlyTransactions || 0}</p>
                          <p className="text-xs text-gray-500">Total number of purchases</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              </div>
            )}
          </motion.div>
        )}

        {/* Loading State */}
        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            <Card className="border-0 bg-white shadow-sm rounded-xl">
              <CardContent className="p-8">
                <div className="flex items-center justify-center gap-3">
                  <Loader2 className="w-6 h-6 animate-spin text-purple-600" />
                  <span className="text-gray-600">Loading analytics data...</span>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Error State */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Card className="border-0 bg-gradient-to-br from-red-50 to-red-100 shadow-sm rounded-xl">
              <CardContent className="p-6">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                  <span className="text-red-800">{error}</span>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Analytics Components */}
        <AnimatePresence>
          {!loading && !error && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="space-y-4"
            >
              <div className="grid lg:grid-cols-2 gap-4">
                {/* Trend Summary */}
                {trendsData && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                    className="h-fit"
                  >
                    <Card className="border-0 bg-white shadow-sm rounded-xl hover:shadow-lg transition-all duration-300">
                      <CardHeader className="pb-4">
                        <CardTitle className="flex items-center gap-3">
                          <div className="p-2 bg-purple-500 rounded-lg">
                            <BarChart3 className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <span className="text-lg font-bold text-gray-900">Trend Summary</span>
                            <p className="text-sm text-gray-600">Financial pattern analysis</p>
                          </div>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {/* Income vs Expenses */}
                        <div className="grid grid-cols-2 gap-3">
                          <motion.div 
                            className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-lg border border-green-200 hover:shadow-lg transition-all duration-300"
                            whileHover={{ scale: 1.02 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <div className="flex items-center gap-2 mb-3">
                              <div className="w-2 h-2 rounded-full bg-green-500"></div>
                              <h5 className="font-semibold text-gray-800">Income</h5>
                            </div>
                            <div className="space-y-2">
                              <div className="flex justify-between items-center">
                                <span className="text-sm text-gray-600">Avg:</span>
                                <span className="font-semibold text-gray-900">{trendsData.income?.average ?? 0}</span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-sm text-gray-600">Median:</span>
                                <span className="font-semibold text-gray-900">{trendsData.income?.median ?? 0}</span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-sm text-gray-600">Trend:</span>
                                <motion.span 
                                  className={`font-bold text-sm ${
                                    Number(trendsData.income?.trend ?? 0) >= 0 ? 'text-green-600' : 'text-red-600'
                                  }`}
                                  animate={{ 
                                    color: Number(trendsData.income?.trend ?? 0) >= 0 ? '#16a34a' : '#dc2626'
                                  }}
                                >
                                  {Number(trendsData.income?.trend ?? 0) >= 0 ? '+' : ''}{trendsData.income?.trend ?? 0}%
                                </motion.span>
                              </div>
                            </div>
                          </motion.div>

                          <motion.div 
                            className="bg-gradient-to-br from-red-50 to-red-100 p-4 rounded-lg border border-red-200 hover:shadow-lg transition-all duration-300"
                            whileHover={{ scale: 1.02 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <div className="flex items-center gap-2 mb-3">
                              <div className="w-2 h-2 rounded-full bg-red-500"></div>
                              <h5 className="font-semibold text-gray-800">Expenses</h5>
                            </div>
                            <div className="space-y-2">
                              <div className="flex justify-between items-center">
                                <span className="text-sm text-gray-600">Avg:</span>
                                <span className="font-semibold text-gray-900">{trendsData.expenses?.average ?? 0}</span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-sm text-gray-600">Median:</span>
                                <span className="font-semibold text-gray-900">{trendsData.expenses?.median ?? 0}</span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-sm text-gray-600">Trend:</span>
                                <motion.span 
                                  className={`font-bold text-sm ${
                                    Number(trendsData.expenses?.trend ?? 0) >= 0 ? 'text-red-600' : 'text-green-600'
                                  }`}
                                  animate={{ 
                                    color: Number(trendsData.expenses?.trend ?? 0) >= 0 ? '#dc2626' : '#16a34a'
                                  }}
                                >
                                  {Number(trendsData.expenses?.trend ?? 0) >= 0 ? '+' : ''}{trendsData.expenses?.trend ?? 0}%
                                </motion.span>
                              </div>
                            </div>
                          </motion.div>
                        </div>

                        {/* Pattern Analysis */}
                        <div className="grid grid-cols-3 gap-3">
                          <motion.div 
                            className="bg-gradient-to-br from-blue-50 to-blue-100 p-3 rounded-lg border border-blue-200"
                            whileHover={{ scale: 1.05 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <div className="text-xs text-gray-600 mb-1">Pattern Income</div>
                            <div className="font-bold text-blue-800">{Number(trendsData.patterns?.income ?? 0).toFixed(2)}</div>
                          </motion.div>
                          <motion.div 
                            className="bg-gradient-to-br from-orange-50 to-orange-100 p-3 rounded-lg border border-orange-200"
                            whileHover={{ scale: 1.05 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <div className="text-xs text-gray-600 mb-1">Pattern Expenses</div>
                            <div className="font-bold text-orange-800">{Number(trendsData.patterns?.expenses ?? 0).toFixed(2)}</div>
                          </motion.div>
                          <motion.div 
                            className="bg-gradient-to-br from-green-50 to-green-100 p-3 rounded-lg border border-green-200"
                            whileHover={{ scale: 1.05 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <div className="text-xs text-gray-600 mb-1">Net Cash Flow</div>
                            <div className="font-bold text-green-800">{Number(trendsData.patterns?.netCashFlow ?? 0).toFixed(2)}</div>
                          </motion.div>
                        </div>

                        {/* Seasonality */}
                        {trendsData.seasonality && (
                          <div>
                            <h5 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                              <TrendingUp className="w-4 h-4 text-purple-600" />
                              Seasonality
                            </h5>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                              {Object.entries(trendsData.seasonality).map(([month, stats], index) => (
                                <motion.div 
                                  key={month} 
                                  className="bg-white/70 rounded-lg p-3 border border-purple-200"
                                  initial={{ opacity: 0, y: 20 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{ delay: index * 0.1 }}
                                  whileHover={{ scale: 1.02 }}
                                >
                                  <div className="flex items-center justify-between mb-2">
                                    <span className="font-semibold text-gray-800">Month {month}</span>
                                    <span className="text-xs text-purple-600 font-medium">{stats?.count ?? 0}x</span>
                                  </div>
                                  <div className="space-y-1">
                                    <div className="flex justify-between text-xs">
                                      <span className="text-gray-600">Income</span>
                                      <span className="font-medium text-green-600">{Number(stats?.income ?? 0).toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between text-xs">
                                      <span className="text-gray-600">Expenses</span>
                                      <span className="font-medium text-red-600">{Number(stats?.expenses ?? 0).toFixed(2)}</span>
                                    </div>
                                  </div>
                                </motion.div>
                              ))}
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                )}

                {/* Financial Runway */}
                {runwayData && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="h-fit"
                  >
                    <Card className="border-0 bg-white shadow-sm rounded-xl hover:shadow-lg transition-all duration-300">
                      <CardHeader className="pb-4">
                        <CardTitle className="flex items-center gap-3">
                          <div className="p-2 bg-purple-500 rounded-lg">
                            <TrendingUp className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <span className="text-lg font-bold text-gray-900">Financial Runway</span>
                            <p className="text-sm text-gray-600">Your financial sustainability timeline</p>
                          </div>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-6">
                        {/* Runway Duration & Risk Level */}
                        <div className="grid grid-cols-2 gap-3">
                          <motion.div 
                            className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg border border-purple-200 text-center hover:shadow-lg transition-all duration-300"
                            whileHover={{ scale: 1.02 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <motion.div 
                              className="text-3xl font-bold text-purple-600 mb-2"
                              animate={{ 
                                scale: [1, 1.05, 1]
                              }}
                              transition={{ 
                                duration: 2, 
                                repeat: Infinity,
                                ease: "easeInOut"
                              }}
                            >
                              {runwayData?.runwayDays ? `${runwayData.runwayDays}` : '--'}
                            </motion.div>
                            <div className="text-sm text-gray-600 font-medium">Days Remaining</div>
                          </motion.div>

                          <motion.div 
                            className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg border border-purple-200 text-center hover:shadow-lg transition-all duration-300"
                            whileHover={{ scale: 1.02 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <motion.div 
                              className={`text-lg font-bold mb-2 ${
                                runwayData?.severity === 'high' ? 'text-red-600' : 
                                runwayData?.severity === 'medium' ? 'text-yellow-600' : 
                                'text-green-600'
                              }`}
                              animate={{ 
                                scale: [1, 1.05, 1]
                              }}
                              transition={{ 
                                duration: 1.5, 
                                repeat: Infinity,
                                ease: "easeInOut"
                              }}
                            >
                              {runwayData?.severity ? runwayData.severity.charAt(0).toUpperCase() + runwayData.severity.slice(1) : 'Loading...'}
                            </motion.div>
                            <div className="text-sm text-gray-600 font-medium">Risk Level</div>
                          </motion.div>
                        </div>

                        {/* Runway Analysis */}
                        <motion.div 
                          className="bg-white/70 rounded-xl p-4 border border-blue-200"
                          whileHover={{ scale: 1.02 }}
                          transition={{ type: "spring", stiffness: 300 }}
                        >
                          <div className="flex items-center gap-3 mb-3">
                            <motion.div
                              animate={{ rotate: [0, 360] }}
                              transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                            >
                              <Brain className="w-5 h-5 text-blue-600" />
                            </motion.div>
                            <span className="font-semibold text-gray-800">Runway Analysis</span>
                          </div>
                          <motion.p 
                            className="text-sm text-gray-700 leading-relaxed"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.5 }}
                          >
                            {(() => {
                              const days = runwayData?.runwayDays || 0;
                              if (days > 90) return '🎯 Excellent runway - you have strong financial stability and can focus on growth opportunities';
                              if (days > 30) return '✅ Good runway - monitor expenses to maintain this healthy level';
                              if (days > 7) return '⚠️ Short runway - consider reducing expenses or increasing income';
                              return '🚨 Critical runway - immediate action needed to improve cash flow';
                            })()}
                          </motion.p>
                        </motion.div>

                        {/* Runway Status Indicator */}
                        <motion.div 
                          className="flex items-center justify-center"
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: 0.7 }}
                        >
                          <div className={`px-4 py-2 rounded-full text-sm font-medium shadow-lg ${
                            runwayData?.severity === 'high' ? 'bg-gradient-to-r from-red-100 to-red-200 text-red-800 border border-red-300' :
                            runwayData?.severity === 'medium' ? 'bg-gradient-to-r from-yellow-100 to-yellow-200 text-yellow-800 border border-yellow-300' : 
                            'bg-gradient-to-r from-green-100 to-green-200 text-green-800 border border-green-300'
                          }`}>
                            {runwayData?.severity === 'high' ? '🚨 Critical Risk' :
                             runwayData?.severity === 'medium' ? '⚠️ Medium Risk' : 
                             '✅ Low Risk'}
                          </div>
                        </motion.div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}
              </div>

              {/* Second Row - Data Quality and Risk Assessment */}
              <div className="grid lg:grid-cols-2 gap-4">
                {/* Data Quality */}
                {forecastData?.metadata?.dataQuality && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                    className="h-fit"
                  >
                    <Card className="border-0 bg-white shadow-sm rounded-xl hover:shadow-lg transition-all duration-300">
                      <CardHeader className="pb-4">
                        <CardTitle className="flex items-center gap-3">
                          <div className="p-2 bg-purple-500 rounded-lg">
                            <CheckCircle className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <span className="text-lg font-bold text-gray-900">Data Quality</span>
                            <p className="text-sm text-gray-600">Information reliability score</p>
                          </div>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-6">
                         {/* Circular Progress Score */}
                         <div className="flex flex-col items-center space-y-4">
                           <div className="relative w-32 h-32">
                             {/* Background Circle */}
                             <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 120 120">
                               <circle
                                 cx="60"
                                 cy="60"
                                 r="50"
                                 stroke="#e5e7eb"
                                 strokeWidth="8"
                                 fill="none"
                               />
                               {/* Progress Circle */}
                               <motion.circle
                                 cx="60"
                                 cy="60"
                                 r="50"
                                 stroke={
                                   forecastData.metadata.dataQuality === 'high' ? '#10b981' :
                                   forecastData.metadata.dataQuality === 'medium' ? '#f59e0b' : 
                                   '#ef4444'
                                 }
                                 strokeWidth="8"
                                 fill="none"
                                 strokeLinecap="round"
                                 initial={{ strokeDasharray: "0 314" }}
                                 animate={{ 
                                   strokeDasharray: `${(forecastData.metadata.dataQuality === 'high' ? 95 : (forecastData.metadata.dataQuality === 'medium' ? 75 : 45)) * 3.14} 314` 
                                 }}
                                 transition={{ duration: 1.5, ease: "easeOut" }}
                               />
                             </svg>
                             
                             {/* Score Text */}
                             <div className="absolute inset-0 flex flex-col items-center justify-center">
                               <motion.div 
                                 className="text-3xl font-bold text-gray-900"
                                 animate={{ scale: [1, 1.05, 1] }}
                                 transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                               >
                                 {forecastData.metadata.dataQuality === 'high' ? '95' : 
                                  forecastData.metadata.dataQuality === 'medium' ? '75' : '45'}
                               </motion.div>
                               <div className="text-xs text-gray-600 font-medium">OUT OF 100</div>
                             </div>
                           </div>
                         </div>


                        {/* Quality Metrics */}
                        <div className="grid grid-cols-3 gap-3">
                          <motion.div 
                            className="bg-gradient-to-br from-blue-50 to-blue-100 p-3 rounded-lg border border-blue-200"
                            whileHover={{ scale: 1.05 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <div className="text-xs text-gray-600 mb-1">Records</div>
                            <div className="font-bold text-blue-800">{forecastData.metadata.transactionCount || 0}</div>
                          </motion.div>
                          <motion.div 
                            className="bg-gradient-to-br from-purple-50 to-purple-100 p-3 rounded-lg border border-purple-200"
                            whileHover={{ scale: 1.05 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <div className="text-xs text-gray-600 mb-1">Accuracy</div>
                            <div className="font-bold text-purple-800">
                              {forecastData.metadata.dataQuality === 'high' ? '95%' : 
                               forecastData.metadata.dataQuality === 'medium' ? '75%' : '45%'}
                            </div>
                          </motion.div>
                          <motion.div 
                            className="bg-gradient-to-br from-green-50 to-green-100 p-3 rounded-lg border border-green-200"
                            whileHover={{ scale: 1.05 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <div className="text-xs text-gray-600 mb-1">Status</div>
                            <div className={`font-bold ${
                              forecastData.metadata.dataQuality === 'high' ? 'text-green-700' :
                              forecastData.metadata.dataQuality === 'medium' ? 'text-yellow-700' : 'text-red-700'
                            }`}>
                              {forecastData.metadata.dataQuality}
                            </div>
                          </motion.div>
                        </div>

                        {/* Status Indicator */}
                        <motion.div 
                          className="flex items-center justify-center"
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: 0.7 }}
                        >
                          <div className={`px-4 py-2 rounded-full text-sm font-medium shadow-lg ${
                            forecastData.metadata.dataQuality === 'high' ? 'bg-gradient-to-r from-green-100 to-green-200 text-green-800 border border-green-300' :
                            forecastData.metadata.dataQuality === 'medium' ? 'bg-gradient-to-r from-yellow-100 to-yellow-200 text-yellow-800 border border-yellow-300' : 
                            'bg-gradient-to-r from-red-100 to-red-200 text-red-800 border border-red-300'
                          }`}>
                            {forecastData.metadata.dataQuality === 'high' ? '✅ Excellent Quality' :
                             forecastData.metadata.dataQuality === 'medium' ? '⚠️ Good Quality' : 
                             '🚨 Needs Attention'}
                          </div>
                        </motion.div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}

                {/* Risk Assessment */}
                {forecastData?.risk_factors && forecastData.risk_factors.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.4 }}
                    className="h-fit"
                  >
                    <Card className="border-0 bg-white shadow-sm rounded-xl hover:shadow-lg transition-all duration-300">
                      <CardHeader className="pb-4">
                        <CardTitle className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-purple-500 rounded-lg">
                              <AlertCircle className="w-5 h-5 text-white" />
                            </div>
                            <div>
                              <span className="text-lg font-bold text-gray-900">Risk Assessment</span>
                              <p className="text-sm text-gray-600">Financial health alerts</p>
                            </div>
                          </div>
                          <div className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-medium">
                            {forecastData.risk_factors.length} risks
                          </div>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {/* Risk Summary */}
                        <motion.div 
                          className="bg-gradient-to-br from-red-50 to-red-100 p-4 rounded-lg border border-red-200 hover:shadow-lg transition-all duration-300"
                          whileHover={{ scale: 1.02 }}
                          transition={{ type: "spring", stiffness: 300 }}
                        >
                          <div className="flex items-center gap-3 mb-3">
                            <Brain className="w-5 h-5 text-red-600" />
                            <span className="font-semibold text-gray-800">Risk Analysis</span>
                          </div>
                          <div className="text-sm text-gray-700 leading-relaxed">
                            {forecastData.risk_factors.length > 3 ? 
                              `🚨 High risk detected - ${forecastData.risk_factors.length} critical issues identified that require immediate attention` :
                              forecastData.risk_factors.length > 1 ?
                              `⚠️ Moderate risk detected - ${forecastData.risk_factors.length} issues identified that should be monitored` :
                              `📊 Low risk detected - ${forecastData.risk_factors.length} minor issue identified`
                            }
                          </div>
                        </motion.div>

                        {/* Risk Items */}
                        <div className="space-y-3">
                          {(() => {
                            // Deduplicate risk factors based on type and description
                            const uniqueRisks = forecastData.risk_factors.filter((risk, index, array) => {
                              return array.findIndex(r => 
                                r.type === risk.type && 
                                r.description === risk.description
                              ) === index;
                            });
                            
                            return uniqueRisks.slice(0, 3).map((risk, index) => (
                              <motion.div 
                                key={`${risk.type}-${index}`} 
                                className={`p-3 rounded-xl border ${
                                  risk.severity === 'high' ? 'bg-gradient-to-br from-red-50 to-red-100 border-red-200' :
                                  risk.severity === 'medium' ? 'bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200' :
                                  'bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200'
                                }`}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.1 }}
                                whileHover={{ scale: 1.02 }}
                              >
                                <div className="flex items-center justify-between mb-2">
                                  <div className="flex items-center gap-2">
                                    <AlertCircle className={`w-4 h-4 ${
                                      risk.severity === 'high' ? 'text-red-600' :
                                      risk.severity === 'medium' ? 'text-yellow-600' :
                                      'text-orange-600'
                                    }`} />
                                    <span className={`text-sm font-bold ${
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
                                <div className="flex items-center gap-4 text-xs text-gray-600">
                                  <span>Impact: <span className="font-medium text-gray-800">{risk.impact}</span></span>
                                  {risk.amount && <span>Amount: <span className="font-medium text-gray-800">${Number(risk.amount).toFixed(2)}</span></span>}
                                </div>
                              </motion.div>
                            ));
                          })()}
                        </div>

                        {/* Risk Level Indicator */}
                        <motion.div 
                          className="flex items-center justify-center"
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: 0.8 }}
                        >
                          <div className={`px-4 py-2 rounded-full text-sm font-medium shadow-lg ${
                            forecastData.risk_factors.length > 3 ? 'bg-gradient-to-r from-red-100 to-red-200 text-red-800 border border-red-300' :
                            forecastData.risk_factors.length > 1 ? 'bg-gradient-to-r from-yellow-100 to-yellow-200 text-yellow-800 border border-yellow-300' : 
                            'bg-gradient-to-r from-green-100 to-green-200 text-green-800 border border-green-300'
                          }`}>
                            {forecastData.risk_factors.length > 3 ? '🚨 High Risk Level' :
                             forecastData.risk_factors.length > 1 ? '⚠️ Medium Risk Level' : 
                             '✅ Low Risk Level'}
                          </div>
                        </motion.div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
