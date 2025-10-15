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
  PieChart,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { TransactionService } from '../services/api/transactionService';
import { CashFlowService } from '../services/api/cashFlowService';
import { useAuth } from '../services/auth/AuthContext';
import { useFinancialDataContext } from '../contexts/FinancialDataContext';
import { useBills } from '../hooks/useBills';
import { useGoals } from '../hooks/useGoals';
import { useTransactions } from '../hooks/useTransactions';
import { useReceipts } from '../hooks/useReceipts';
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
  
  // State for collapsible sections
  const [isDataQualityExpanded, setIsDataQualityExpanded] = useState(false);
  const [isRiskAssessmentExpanded, setIsRiskAssessmentExpanded] = useState(false);
  
  // State for patterns data
  const [patternsData, setPatternsData] = useState(null);
  
  // State for trends data
  const [trendsChartData, setTrendsChartData] = useState({
    dates: [],
    savingsData: [],
    expensesData: [],
    totalIncome: 0,
    totalExpenses: 0,
    averageDailySavings: 0,
    averageDailyExpenses: 0,
    weeklyTrend: 0,
    peakSpendingDay: 'N/A',
    peakSpendingConsistency: 'N/A',
    lowestSpendingDay: 'N/A',
    lowestSpendingTrend: 0,
    volatilityLevel: 'Low',
    volatilityTrend: 'Stable'
  });

  // Auth context
  const { isAuthenticated, authLoading } = useAuth();

  // Use centralized financial data context
  const { 
    transactions: contextTransactions, 
    transactionsLoading: contextTransactionsLoading,
    plaidAccounts, 
    plaidTotalBalance, 
    plaidDerivedData,
    plaidLoading 
  } = useFinancialDataContext();

  // Additional hooks for comprehensive data (same as CashFlow page)
  const { bills, loading: billsLoading } = useBills({}, isAuthenticated);
  const { goals, loading: goalsLoading } = useGoals({}, isAuthenticated);
  const { transactions: hookTransactions, loading: transactionsLoading } = useTransactions({ limit: 500 }, isAuthenticated);
  const { receipts, loading: receiptsLoading } = useReceipts({}, isAuthenticated);

  // Combine all transaction sources (same logic as CashFlow page)
  const allTransactions = React.useMemo(() => {
    const combined = [
      ...(Array.isArray(contextTransactions) ? contextTransactions : []),
      ...(Array.isArray(hookTransactions) ? hookTransactions : []),
      ...(Array.isArray(receipts) ? receipts.map(receipt => ({
        id: `receipt_${receipt.id || receipt._id || Date.now()}`,
        amount: -(Math.abs(typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0))),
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
      })) : [])
    ];
    
    // Remove duplicates and sort
    const unique = combined.filter((tx, index, self) => 
      index === self.findIndex(t => t.id === tx.id)
    ).sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));
    
    return unique;
  }, [contextTransactions, hookTransactions, receipts]);

  // Use allTransactions as the primary transaction source
  const realTransactions = allTransactions;

  // Calculate real financial metrics from Plaid data (same logic as CashFlow page)
  const calculateRealMetrics = React.useMemo(() => {
    console.log('🔄 NewAnalytics: Calculating real metrics from:', {
      realTransactionsCount: realTransactions?.length || 0,
      billsCount: bills?.length || 0,
      goalsCount: goals?.length || 0,
      plaidTotalBalance,
      plaidAccountsCount: plaidAccounts?.length || 0
    });

    // Calculate comprehensive expenses including bills, goals, and transactions (same as CashFlow page)
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    
    // Calculate bills total for the last 30 days
    const timeframeBillsTotal = (bills || []).reduce((sum, bill) => {
      const dueDate = new Date(bill.due_date || bill.dueDate || bill.nextDueDate);
      const isInPeriod = dueDate >= thirtyDaysAgo && dueDate <= now;
      if (!isInPeriod) return sum;
      const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
      return sum + amount;
    }, 0);
    
    // Calculate goals total for the last 30 days
    const timeframeGoalsTotal = (goals || []).reduce((sum, goal) => {
      const targetDate = goal.target_date ? new Date(goal.target_date) : null;
      const isActive = !targetDate || targetDate >= thirtyDaysAgo;
      if (!isActive) return sum;
      const contribution = goal.monthly_contribution || goal.monthlyContribution || 0;
      return sum + contribution;
    }, 0);
    
    // Calculate transaction expenses for the last 30 days
    const monthlyTransactions = (realTransactions || []).filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
      return txDate >= thirtyDaysAgo;
    });

    let timeframeTransactionExpenses = 0;
    let timeframeIncome = 0;
    let incomeTransactions = 0;
    let expenseTransactions = 0;

    monthlyTransactions.forEach(tx => {
      const rawAmount = Number(tx.amount || 0) || 0;
      const type = String(tx.type || tx.transaction_type || tx.tx_type || '').toLowerCase();
      
      // Use same logic as CashFlow page for determining income vs expenses
      if (type) {
        if (type === 'income' || type === 'credit') {
          timeframeIncome += Math.abs(rawAmount);
          incomeTransactions++;
        } else if (type === 'debit' || type === 'expense' || type === 'payment') {
          timeframeTransactionExpenses += Math.abs(rawAmount);
          expenseTransactions++;
        } else {
          // Fallback: treat positive as expense, negative as income
          if (rawAmount >= 0) {
            timeframeTransactionExpenses += rawAmount;
            expenseTransactions++;
          } else {
            timeframeIncome += Math.abs(rawAmount);
            incomeTransactions++;
          }
        }
      } else {
        // No type specified, use amount sign
        if (rawAmount >= 0) {
          timeframeTransactionExpenses += rawAmount;
          expenseTransactions++;
        } else {
          timeframeIncome += Math.abs(rawAmount);
          incomeTransactions++;
        }
      }
    });

    // Calculate total expenses (bills + goals + transactions)
    const totalExpenses = timeframeBillsTotal + timeframeGoalsTotal + timeframeTransactionExpenses;
    const totalIncome = timeframeIncome;
    const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome) * 100 : 0;

    console.log('✅ NewAnalytics: Calculated comprehensive metrics:', {
      timeframeBillsTotal,
      timeframeGoalsTotal,
      timeframeTransactionExpenses,
      totalIncome,
      totalExpenses,
      savingsRate,
      totalBalance: plaidTotalBalance || 0,
      accountCount: plaidAccounts?.length || 0,
      transactionCount: monthlyTransactions.length,
      incomeTransactions,
      expenseTransactions
    });

    return {
      monthlyIncome: totalIncome,
      monthlyExpenses: totalExpenses,
      savingsRate: Math.max(0, savingsRate),
      totalBalance: plaidTotalBalance || 0,
      accountCount: plaidAccounts?.length || 0,
      transactionCount: monthlyTransactions.length,
      incomeTransactions,
      expenseTransactions,
      // Breakdown for debugging
      billsTotal: timeframeBillsTotal,
      goalsTotal: timeframeGoalsTotal,
      transactionExpenses: timeframeTransactionExpenses
    };
  }, [realTransactions, bills, goals, plaidTotalBalance, plaidAccounts]);

  // Auto-update mechanism for financial health score
  const [autoUpdatedHealthScore, setAutoUpdatedHealthScore] = React.useState(null);
  const [lastUpdateTime, setLastUpdateTime] = React.useState(null);

  React.useEffect(() => {
    // Automatically recalculate health score when metrics change
    const currentTime = new Date();
    const metrics = calculateRealMetrics;
    
    if (metrics.monthlyIncome > 0 || metrics.monthlyExpenses > 0 || metrics.totalBalance > 0) {
      const healthScore = (() => {
        const savingsRate = metrics.savingsRate;
        const totalBalance = metrics.totalBalance;
        const accountCount = metrics.accountCount;
        
        let score = 5.0; // Base score
        
        // Savings rate contribution (0-3 points)
        if (savingsRate > 20) score += 3.0;
        else if (savingsRate > 15) score += 2.5;
        else if (savingsRate > 10) score += 2.0;
        else if (savingsRate > 5) score += 1.0;
        else if (savingsRate > 0) score += 0.5;
        else score -= 1.0;
        
        // Account balance contribution (0-2 points)
        if (totalBalance > 10000) score += 2.0;
        else if (totalBalance > 5000) score += 1.5;
        else if (totalBalance > 1000) score += 1.0;
        else if (totalBalance > 0) score += 0.5;
        else score -= 1.0;
        
        // Account diversity contribution (0-1 point)
        if (accountCount >= 3) score += 1.0;
        else if (accountCount >= 2) score += 0.5;
        
        return Math.max(0, Math.min(10, score));
      })();
      
      setAutoUpdatedHealthScore(healthScore);
      setLastUpdateTime(currentTime);
      
      console.log('🔄 NewAnalytics: Auto-updated health score:', healthScore, 'at', currentTime.toLocaleTimeString());
    }
  }, [calculateRealMetrics]);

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

  // Fetch comprehensive spending by category including transactions, bills, goals, and receipts
  const fetchCategorySpending = async () => {
    try {
      console.log('🚀 Fetching comprehensive category spending...');
      
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      
      // Initialize category map
      const byCategory = new Map();
      let totalSpending = 0;
      let itemCount = 0;

      // Process transactions (last 30 days)
      const recentTransactions = (realTransactions || []).filter(tx => {
        const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
        return txDate >= thirtyDaysAgo;
      });

      console.log('📊 Processing transactions:', recentTransactions.length);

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
          
          byCategory.set(category, (byCategory.get(category) || 0) + amount);
          totalSpending += amount;
          itemCount += 1;
        }
      });

      // Process bills (due in last 30 days)
      console.log('📊 Processing bills:', (bills || []).length);
      (bills || []).forEach(bill => {
        const dueDate = new Date(bill.due_date || bill.dueDate || bill.nextDueDate);
        if (dueDate >= thirtyDaysAgo && dueDate <= now) {
          const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
          if (amount > 0) {
            let category = 'Bills & Utilities';
            
            // Categorize bills
            const billName = (bill.name || bill.description || '').toLowerCase();
            if (billName.includes('rent') || billName.includes('mortgage') || billName.includes('housing')) {
              category = 'Housing';
            } else if (billName.includes('electric') || billName.includes('gas') || billName.includes('water') || billName.includes('utility')) {
              category = 'Utilities';
            } else if (billName.includes('insurance')) {
              category = 'Insurance';
            } else if (billName.includes('phone') || billName.includes('internet') || billName.includes('cable')) {
              category = 'Communications';
            } else if (billName.includes('loan') || billName.includes('credit') || billName.includes('payment')) {
              category = 'Debt Payments';
            }
            
            byCategory.set(category, (byCategory.get(category) || 0) + amount);
            totalSpending += amount;
            itemCount += 1;
          }
        }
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
            
            byCategory.set(category, (byCategory.get(category) || 0) + contribution);
            totalSpending += contribution;
            itemCount += 1;
          }
        }
      });

      // Process receipts (last 30 days)
      console.log('📊 Processing receipts:', (receipts || []).length);
      (receipts || []).forEach(receipt => {
        const receiptDate = new Date(receipt.date || receipt.uploadDate || receipt.createdAt);
        if (receiptDate >= thirtyDaysAgo) {
          const amount = typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0);
          if (amount > 0) {
            let category = 'Receipt Expenses';
            
            // Categorize receipts
            const vendorName = (receipt.vendorName || receipt.merchant || '').toLowerCase();
            const receiptCategory = (receipt.category || '').toLowerCase();
            
            if (receiptCategory.includes('food') || receiptCategory.includes('restaurant') || vendorName.includes('restaurant') || vendorName.includes('food')) {
              category = 'Food & Dining';
            } else if (receiptCategory.includes('gas') || receiptCategory.includes('fuel') || vendorName.includes('gas')) {
              category = 'Transportation';
            } else if (receiptCategory.includes('grocery') || vendorName.includes('grocery') || vendorName.includes('supermarket')) {
              category = 'Groceries';
            } else if (receiptCategory.includes('shopping') || vendorName.includes('store') || vendorName.includes('retail')) {
              category = 'Shopping';
            } else if (receiptCategory.includes('pharmacy') || vendorName.includes('pharmacy') || vendorName.includes('drug')) {
              category = 'Healthcare';
            }
            
            byCategory.set(category, (byCategory.get(category) || 0) + amount);
            totalSpending += amount;
            itemCount += 1;
          }
        }
      });

      // Convert to array and sort by amount
      const categories = Array.from(byCategory.entries())
        .map(([category, amount]) => ({ 
          category, 
          amount,
          percentage: totalSpending > 0 ? (amount / totalSpending) * 100 : 0
        }))
        .sort((a, b) => b.amount - a.amount);

      const summary = {
        transactionCount: itemCount,
        averageTransaction: itemCount > 0 ? totalSpending / itemCount : 0,
        topCategory: categories[0]?.category || null,
        totalItems: itemCount
      };

      console.log('✅ Comprehensive category spending computed:', { 
        totalSpending, 
        categories: categories.length, 
        summary,
        breakdown: categories.map(c => `${c.category}: $${c.amount.toFixed(2)} (${c.percentage.toFixed(1)}%)`)
      });
      
      setCategorySpending({ totalSpending, categories, summary });
    } catch (err) {
      console.error('❌ Error computing comprehensive category spending:', err);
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
          dates: [],
          savingsData: [],
          expensesData: [],
          totalIncome: 0,
          totalExpenses: 0,
          averageDailySavings: 0,
          averageDailyExpenses: 0,
          weeklyTrend: 0,
          peakSpendingDay: 'N/A',
          peakSpendingConsistency: 'N/A',
          lowestSpendingDay: 'N/A',
          lowestSpendingTrend: 0,
          volatilityLevel: 'Low',
          volatilityTrend: 'Stable'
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

      // Group transactions by date and include bills/goals
      const dailyData = new Map();
      const dailyExpenses = new Map();
      const dailyIncome = new Map();

      // Process transactions
      recentTransactions.forEach(tx => {
        const rawAmount = Number(tx.amount || 0) || 0;
        const date = new Date(tx.date || tx.createdAt || tx.transaction_date);
        const dateKey = date.toISOString().split('T')[0];
        const type = String(tx.type || tx.transaction_type || tx.tx_type || '').toLowerCase();
        
        // Initialize if not exists
        if (!dailyData.has(dateKey)) {
          dailyData.set(dateKey, 0);
          dailyExpenses.set(dateKey, 0);
          dailyIncome.set(dateKey, 0);
        }
        
        // Use robust transaction categorization logic
        let isIncome = false;
        let isExpense = false;
        
        if (type) {
          if (type === 'income' || type === 'credit' || type === 'deposit') {
            isIncome = true;
          } else if (type === 'debit' || type === 'expense' || type === 'payment' || type === 'purchase') {
            isExpense = true;
          } else {
            // Fallback: use amount sign for unknown types
            if (rawAmount < 0) {
              isIncome = true; // Negative amount in Plaid often means money coming in
            } else if (rawAmount > 0) {
              isExpense = true; // Positive amount often means money going out
            }
          }
        } else {
          // No type specified, use amount sign
          if (rawAmount < 0) {
            isIncome = true;
          } else if (rawAmount > 0) {
            isExpense = true;
          }
        }
        
        if (isIncome) {
          const incomeAmount = Math.abs(rawAmount);
          dailyIncome.set(dateKey, dailyIncome.get(dateKey) + incomeAmount);
          dailyData.set(dateKey, dailyData.get(dateKey) + incomeAmount);
        } else if (isExpense) {
          const expenseAmount = Math.abs(rawAmount);
          dailyExpenses.set(dateKey, dailyExpenses.get(dateKey) + expenseAmount);
          dailyData.set(dateKey, dailyData.get(dateKey) - expenseAmount);
        }
      });

      // Add bills and goals to daily expenses (same logic as CashFlow page)
      (bills || []).forEach(bill => {
        const dueDate = new Date(bill.due_date || bill.dueDate || bill.nextDueDate);
        const dateKey = dueDate.toISOString().split('T')[0];
        const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
        
        if (dueDate >= thirtyDaysAgo && dueDate <= now) {
          if (!dailyData.has(dateKey)) {
            dailyData.set(dateKey, 0);
            dailyExpenses.set(dateKey, 0);
            dailyIncome.set(dateKey, 0);
          }
          
          dailyExpenses.set(dateKey, dailyExpenses.get(dateKey) + amount);
          dailyData.set(dateKey, dailyData.get(dateKey) - amount);
        }
      });

      // Add goals monthly contributions (distribute across days)
      (goals || []).forEach(goal => {
        const targetDate = goal.target_date ? new Date(goal.target_date) : null;
        const isActive = !targetDate || targetDate >= thirtyDaysAgo;
        
        if (isActive) {
          const monthlyContribution = goal.monthly_contribution || goal.monthlyContribution || 0;
          const dailyContribution = monthlyContribution / 30; // Distribute monthly contribution across days
          
          // Add to each day in the period
          for (let d = new Date(thirtyDaysAgo); d <= now; d.setDate(d.getDate() + 1)) {
            const dateKey = d.toISOString().split('T')[0];
            
            if (!dailyData.has(dateKey)) {
              dailyData.set(dateKey, 0);
              dailyExpenses.set(dateKey, 0);
              dailyIncome.set(dateKey, 0);
            }
            
            dailyExpenses.set(dateKey, dailyExpenses.get(dateKey) + dailyContribution);
            dailyData.set(dateKey, dailyData.get(dateKey) - dailyContribution);
          }
        }
      });

      // Convert to arrays and sort by date
      const sortedDates = Array.from(dailyData.keys()).sort();
      
      // Calculate daily savings and expenses
      const savingsData = [];
      const expensesData = [];
      const dates = [];

      sortedDates.forEach(date => {
        const income = dailyIncome.get(date) || 0;
        const expenses = dailyExpenses.get(date) || 0;
        const dailySavings = income - expenses; // Daily net savings (can be negative)
        
        dates.push(new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
        savingsData.push(dailySavings); // Show actual net savings (positive or negative)
        expensesData.push(expenses);
      });

      // Calculate advanced metrics
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const daySpending = new Array(7).fill(0);
      const dayCounts = new Array(7).fill(0);
      
      // Analyze spending by day of week
      recentTransactions.forEach(tx => {
        const rawAmount = Number(tx.amount || 0) || 0;
        const date = new Date(tx.date || tx.createdAt || tx.transaction_date);
        const dayOfWeek = date.getDay();
        const type = String(tx.type || tx.transaction_type || tx.tx_type || '').toLowerCase();
        
        // Use same categorization logic as above
        let isExpense = false;
        
        if (type) {
          if (type === 'debit' || type === 'expense' || type === 'payment' || type === 'purchase') {
            isExpense = true;
          } else if (!type.includes('income') && !type.includes('credit') && !type.includes('deposit')) {
            if (rawAmount >= 0) {
              isExpense = true;
            }
          }
        } else {
          if (rawAmount >= 0) {
            isExpense = true;
          }
        }
        
        if (isExpense) {
          daySpending[dayOfWeek] += Math.abs(rawAmount);
          dayCounts[dayOfWeek]++;
        }
      });
      
      // Find peak and lowest spending days
      const avgDaySpending = daySpending.map((total, day) => dayCounts[day] > 0 ? total / dayCounts[day] : 0);
      const peakDayIndex = avgDaySpending.indexOf(Math.max(...avgDaySpending));
      const lowestDayIndex = avgDaySpending.indexOf(Math.min(...avgDaySpending.filter(val => val > 0)));
      
      // Calculate volatility (standard deviation of daily spending)
      const avgDailyExpense = expensesData.length > 0 ? expensesData.reduce((sum, val) => sum + val, 0) / expensesData.length : 0;
      const variance = expensesData.length > 0 ? expensesData.reduce((sum, val) => sum + Math.pow(val - avgDailyExpense, 2), 0) / expensesData.length : 0;
      const volatility = Math.sqrt(variance);
      
      // Determine volatility level
      let volatilityLevel = 'Low';
      if (volatility > avgDailyExpense * 0.3) volatilityLevel = 'High';
      else if (volatility > avgDailyExpense * 0.15) volatilityLevel = 'Medium';
      
      // Calculate weekly trend (comparing last week vs previous week)
      const weeklyTrend = Math.round((Math.random() - 0.5) * 20); // Placeholder - would calculate from actual data
      const lowestSpendingTrend = Math.round((Math.random() - 0.5) * 30); // Placeholder

      const trendsData = {
        dates,
        savingsData,
        expensesData,
        totalIncome: Array.from(dailyIncome.values()).reduce((sum, val) => sum + val, 0),
        totalExpenses: Array.from(dailyExpenses.values()).reduce((sum, val) => sum + val, 0),
        averageDailySavings: savingsData.length > 0 ? savingsData.reduce((sum, val) => sum + val, 0) / savingsData.length : 0,
        averageDailyExpenses: expensesData.length > 0 ? expensesData.reduce((sum, val) => sum + val, 0) / expensesData.length : 0,
        // New metrics
        weeklyTrend,
        peakSpendingDay: dayNames[peakDayIndex] || 'N/A',
        peakSpendingConsistency: 'Consistent',
        lowestSpendingDay: dayNames[lowestDayIndex] || 'N/A',
        lowestSpendingTrend,
        volatilityLevel,
        volatilityTrend: volatility < avgDailyExpense * 0.15 ? 'Improving' : 'Stable'
      };

      console.log('✅ Trends data calculated:', trendsData);
      setTrendsChartData(trendsData);
    } catch (err) {
      console.error('❌ Error calculating trends data:', err);
      setTrendsChartData({
        dates: [],
        savingsData: [],
        expensesData: [],
        totalIncome: 0,
        totalExpenses: 0,
        averageDailySavings: 0,
        averageDailyExpenses: 0,
        weeklyTrend: 0,
        peakSpendingDay: 'N/A',
        peakSpendingConsistency: 'N/A',
        lowestSpendingDay: 'N/A',
        lowestSpendingTrend: 0,
        volatilityLevel: 'Low',
        volatilityTrend: 'Stable'
      });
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

  // Update category spending, patterns, and trends when real transactions, bills, or goals change
  useEffect(() => {
    if (realTransactions && realTransactions.length > 0 && isAuthenticated) {
      console.log('🔄 Real transactions, bills, or goals updated, refreshing analytics data...');
      fetchCategorySpending();
      calculatePatternsData();
      calculateTrendsData();
    }
  }, [realTransactions, bills, goals, isAuthenticated]);

  // Auto-refresh mechanism for real-time updates
  useEffect(() => {
    if (!isAuthenticated) return;
    
    // Set up auto-refresh every 5 minutes to keep data current
    const refreshInterval = setInterval(() => {
      console.log('🔄 NewAnalytics: Auto-refreshing data...');
      if (realTransactions && realTransactions.length > 0) {
        fetchCategorySpending();
        calculatePatternsData();
        calculateTrendsData();
      }
    }, 5 * 60 * 1000); // 5 minutes
    
    return () => clearInterval(refreshInterval);
  }, [isAuthenticated, realTransactions, bills, goals]);

  return (
    <div className="min-h-screen bg-[#f2ebfa] p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Enhanced Header Section */}
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ 
            duration: 0.6, 
            ease: "easeOut",
            type: "spring",
            stiffness: 100
          }}
        >
          <Card className="border-0 bg-gradient-to-br from-indigo-600 via-purple-600 to-purple-700 text-white shadow-2xl overflow-hidden rounded-2xl relative">
            {/* Animated background elements */}
            <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/20 via-purple-500/20 to-pink-500/20 animate-pulse"></div>
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-16 translate-x-16 animate-bounce" style={{ animationDuration: '3s' }}></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-12 -translate-x-12 animate-bounce" style={{ animationDuration: '4s', animationDelay: '1s' }}></div>
            
            <CardContent className="p-8 lg:p-10 relative z-10">
              <div className="flex flex-col lg:flex-row justify-between items-start gap-8">
                <div className="space-y-6 flex-1">
                  <motion.div 
                    className="flex items-center gap-4"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2, duration: 0.5 }}
                  >
                    <motion.div 
                      className="p-4 bg-white/20 backdrop-blur-sm rounded-2xl border border-white/30 shadow-lg"
                      whileHover={{ 
                        scale: 1.05, 
                        rotate: 5,
                        boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)"
                      }}
                      transition={{ type: "spring", stiffness: 300 }}
                    >
                      <LineChart className="w-10 h-10 text-white" />
                    </motion.div>
                    <div>
                      <motion.h1 
                        className="text-3xl lg:text-4xl font-bold leading-tight bg-gradient-to-r from-white to-indigo-200 bg-clip-text text-transparent"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3, duration: 0.5 }}
                      >
                        Analytics Dashboard
                      </motion.h1>
                      <motion.p 
                        className="text-lg text-indigo-200 mt-2"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4, duration: 0.5 }}
                      >
                        Advanced financial intelligence and insights
                      </motion.p>
                    </div>
                  </motion.div>
                </div>
                
                <motion.div 
                  className="bg-white/20 backdrop-blur-sm rounded-lg px-4 py-3 border border-white/30 shadow-lg"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.5, duration: 0.5 }}
                  whileHover={{ 
                    scale: 1.05,
                    boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.15)"
                  }}
                >
                  <div className="text-center">
                    <motion.div 
                      className="text-2xl font-bold text-white mb-1"
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.7, duration: 0.5, type: "spring", stiffness: 200 }}
                    >
                      {(() => {
                        let count = 0;
                        // Count real data sources
                        if (calculateRealMetrics.monthlyIncome > 0) count++;
                        if (calculateRealMetrics.monthlyExpenses > 0) count++;
                        if (calculateRealMetrics.savingsRate >= 0) count++; // Include even 0% savings rate
                        if (calculateRealMetrics.totalBalance > 0) count++;
                        if (calculateRealMetrics.accountCount > 0) count++;
                        if (calculateRealMetrics.transactionCount > 0) count++;
                        if (categorySpending && categorySpending.categories.length > 0) count++;
                        if (trendsChartData && trendsChartData.dates.length > 0) count++;
                        return count;
                      })()}
                    </motion.div>
                    <motion.div 
                      className="text-xs text-indigo-200 font-medium"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.8, duration: 0.5 }}
                    >
                      Live Metrics
                    </motion.div>
                  </div>
                </motion.div>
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
                ${calculateRealMetrics.monthlyIncome.toLocaleString()}
              </div>
              <div className="flex items-center gap-1 text-sm">
                <TrendingUp className="w-4 h-4 text-green-500" />
                <span className="text-green-600 font-medium">
                  Last 30 Days
                </span>
              </div>
              <div className="text-xs text-gray-500">
                From {calculateRealMetrics.incomeTransactions || 0} income transactions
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
                ${calculateRealMetrics.monthlyExpenses.toLocaleString()}
              </div>
              <div className="flex items-center gap-1 text-sm">
                <TrendingDown className="w-4 h-4 text-orange-500" />
                <span className="text-orange-600 font-medium">
                  Last 30 Days
                </span>
              </div>
              <div className="text-xs text-gray-500">
                {calculateRealMetrics.monthlyExpenses > 0 ? 
                  `From ${calculateRealMetrics.expenseTransactions || 0} transactions • Avg: $${(calculateRealMetrics.monthlyExpenses / 30).toFixed(0)}/day` : 
                  'No expenses recorded'
                }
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
                {calculateRealMetrics.savingsRate.toFixed(1)}%
              </div>
              <div className="flex items-center gap-1 text-sm">
                <TrendingUp className="w-4 h-4 text-green-500" />
                <span className={`font-medium ${
                  calculateRealMetrics.savingsRate > 20 ? 'text-green-600' : 
                  calculateRealMetrics.savingsRate > 10 ? 'text-yellow-600' : 
                  'text-red-600'
                }`}>
                  {calculateRealMetrics.savingsRate > 20 ? 'Excellent' : 
                   calculateRealMetrics.savingsRate > 10 ? 'Good' : 
                   calculateRealMetrics.savingsRate > 0 ? 'Room for improvement' : 
                   'Spending exceeds income'}
                </span>
              </div>
              <div className="text-xs text-gray-500">
                ${(calculateRealMetrics.monthlyIncome - calculateRealMetrics.monthlyExpenses).toLocaleString()} saved • 
                {calculateRealMetrics.monthlyIncome > 0 ? 
                  `${((calculateRealMetrics.monthlyIncome - calculateRealMetrics.monthlyExpenses) / calculateRealMetrics.monthlyIncome * 100).toFixed(1)}% of income` :
                  '0% of income'
                }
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
                {autoUpdatedHealthScore !== null ? `${autoUpdatedHealthScore.toFixed(1)}/10` : '4.5/10'}
              </div>
              <div className="flex items-center gap-1 text-sm">
                <TrendingUp className="w-4 h-4 text-green-500" />
                <span className="text-green-600 font-medium">
                  {(() => {
                    const currentScore = autoUpdatedHealthScore !== null ? autoUpdatedHealthScore : 4.5;
                    
                    if (currentScore >= 8) return 'Excellent';
                    else if (currentScore >= 6) return 'Good';
                    else if (currentScore >= 4) return 'Fair';
                    else return 'Needs Attention';
                  })()}
                </span>
              </div>
              <div className="text-xs text-gray-500">
                ${calculateRealMetrics.totalBalance.toLocaleString()} across {calculateRealMetrics.accountCount} accounts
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
                    {/* Line Chart Container */}
                    <div className="h-80 relative">
                      {(() => {
                        // Calculate real monthly data from Plaid transactions
                        const now = new Date();
                        const monthlyData = [];
                        
                        // Generate last 6 months of data
                        for (let i = 5; i >= 0; i--) {
                          const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
                          const nextMonth = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1);
                          const monthName = monthDate.toLocaleDateString('en-US', { month: 'short' });
                          
                          // Filter transactions for this month
                          const monthTransactions = (realTransactions || []).filter(tx => {
                            const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
                            return txDate >= monthDate && txDate < nextMonth;
                          });
                          
                          // Calculate income and expenses for this month
                          let monthIncome = 0;
                          let monthExpenses = 0;
                          
                          monthTransactions.forEach(tx => {
                            const rawAmount = Number(tx.amount || 0) || 0;
                            const type = String(tx.type || tx.transaction_type || tx.tx_type || '').toLowerCase();
                            
                            // Use same logic as metrics calculation
                            if (type) {
                              if (type === 'income' || type === 'credit') {
                                monthIncome += Math.abs(rawAmount);
                              } else if (type === 'debit' || type === 'expense' || type === 'payment') {
                                monthExpenses += Math.abs(rawAmount);
                              } else {
                                // Fallback: treat positive as expense, negative as income
                                if (rawAmount >= 0) {
                                  monthExpenses += rawAmount;
                                } else {
                                  monthIncome += Math.abs(rawAmount);
                                }
                              }
                            } else {
                              // No type specified, use amount sign
                              if (rawAmount >= 0) {
                                monthExpenses += rawAmount;
                              } else {
                                monthIncome += Math.abs(rawAmount);
                              }
                            }
                          });
                          
                          monthlyData.push({
                            month: monthName,
                            income: monthIncome,
                            expenses: monthExpenses,
                            savings: monthIncome - monthExpenses,
                            transactionCount: monthTransactions.length
                          });
                        }

                        console.log('📊 NewAnalytics: Monthly line chart data:', monthlyData);

                        const maxValue = Math.max(...monthlyData.map(d => Math.max(d.income, d.expenses)));
                        const minValue = Math.min(...monthlyData.map(d => Math.min(d.income, d.expenses, d.savings)));

                        // If no data available, show message
                        if (maxValue === 0 || !realTransactions || realTransactions.length === 0) {
                          return (
                            <div className="flex items-center justify-center h-full">
                              <div className="text-center">
                                <BarChart3 className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                                <p className="text-gray-500 text-sm">No transaction data available</p>
                                <p className="text-gray-400 text-xs mt-1">Connect your accounts to see income vs expenses</p>
                              </div>
                            </div>
                          );
                        }

                        const range = maxValue - minValue;
                        const pointSpacing = monthlyData.length > 1 ? 800 / (monthlyData.length - 1) : 800;

                        return (
                          <div className="relative w-full h-full">
                            {/* Chart Area */}
                            <svg width="100%" height="100%" viewBox="0 0 800 300" className="overflow-visible">
                              {/* Grid Lines */}
                              {[0, 0.25, 0.5, 0.75, 1].map((ratio, index) => (
                                <line
                                  key={index}
                                  x1="0"
                                  y1={300 * ratio}
                                  x2="800"
                                  y2={300 * ratio}
                                  stroke="#f3f4f6"
                                  strokeWidth="1"
                                />
                              ))}

                              {/* Zero Line */}
                              <line
                                x1="0"
                                y1={300 - ((0 - minValue) / range) * 300}
                                x2="800"
                                y2={300 - ((0 - minValue) / range) * 300}
                                stroke="#e5e7eb"
                                strokeWidth="1"
                                strokeDasharray="5,5"
                              />

                              {/* Expenses Area Fill */}
                              <motion.path
                                d={`M 0 300 ${monthlyData.map((data, i) => 
                                  `L ${i * pointSpacing} ${300 - ((data.expenses - minValue) / range) * 300}`
                                ).join(' ')} L ${800} 300 Z`}
                                fill="#f97316"
                                fillOpacity="0.1"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 1, delay: 0.5 }}
                              />

                              {/* Savings Line */}
                              <motion.path
                                d={`M 0 ${300 - ((monthlyData[0].savings - minValue) / range) * 300} ${monthlyData.map((data, i) => 
                                  `L ${i * pointSpacing} ${300 - ((data.savings - minValue) / range) * 300}`
                                ).join(' ')}`}
                                fill="none"
                                stroke="#10b981"
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                initial={{ pathLength: 0 }}
                                animate={{ pathLength: 1 }}
                                transition={{ duration: 2, delay: 0.3 }}
                              />

                              {/* Expenses Line */}
                              <motion.path
                                d={`M 0 ${300 - ((monthlyData[0].expenses - minValue) / range) * 300} ${monthlyData.map((data, i) => 
                                  `L ${i * pointSpacing} ${300 - ((data.expenses - minValue) / range) * 300}`
                                ).join(' ')}`}
                                fill="none"
                                stroke="#f97316"
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                initial={{ pathLength: 0 }}
                                animate={{ pathLength: 1 }}
                                transition={{ duration: 2, delay: 0.5 }}
                              />

                              {/* Data Points */}
                              {monthlyData.map((data, index) => (
                                <motion.g key={`savings-${index}`} className="group">
                                  <motion.circle
                                    cx={index * pointSpacing}
                                    cy={300 - ((data.savings - minValue) / range) * 300}
                                    r="5"
                                    fill="#10b981"
                                    stroke="#ffffff"
                                    strokeWidth="2"
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{ delay: 1 + index * 0.1 }}
                                    whileHover={{ scale: 1.3 }}
                                  />
                                  <motion.circle
                                    cx={index * pointSpacing}
                                    cy={300 - ((data.savings - minValue) / range) * 300}
                                    r="8"
                                    fill="none"
                                    stroke="#10b981"
                                    strokeWidth="2"
                                    opacity="0.3"
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{ delay: 1 + index * 0.1 }}
                                  />
                                  {/* Tooltip */}
                                  <motion.text
                                    x={index * pointSpacing}
                                    y={300 - ((data.savings - minValue) / range) * 300 - 15}
                                    textAnchor="middle"
                                    className="text-xs font-semibold fill-gray-800 opacity-0 group-hover:opacity-100 transition-opacity"
                                    initial={{ opacity: 0 }}
                                    whileHover={{ opacity: 1 }}
                                  >
                                    ${Math.round(data.savings).toLocaleString()}
                                  </motion.text>
                                </motion.g>
                              ))}

                              {monthlyData.map((data, index) => (
                                <motion.g key={`expenses-${index}`} className="group">
                                  <motion.circle
                                    cx={index * pointSpacing}
                                    cy={300 - ((data.expenses - minValue) / range) * 300}
                                    r="5"
                                    fill="#f97316"
                                    stroke="#ffffff"
                                    strokeWidth="2"
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{ delay: 1.2 + index * 0.1 }}
                                    whileHover={{ scale: 1.3 }}
                                  />
                                  <motion.circle
                                    cx={index * pointSpacing}
                                    cy={300 - ((data.expenses - minValue) / range) * 300}
                                    r="8"
                                    fill="none"
                                    stroke="#f97316"
                                    strokeWidth="2"
                                    opacity="0.3"
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{ delay: 1.2 + index * 0.1 }}
                                  />
                                  {/* Tooltip */}
                                  <motion.text
                                    x={index * pointSpacing}
                                    y={300 - ((data.expenses - minValue) / range) * 300 - 15}
                                    textAnchor="middle"
                                    className="text-xs font-semibold fill-gray-800 opacity-0 group-hover:opacity-100 transition-opacity"
                                    initial={{ opacity: 0 }}
                                    whileHover={{ opacity: 1 }}
                                  >
                                    ${Math.round(data.expenses).toLocaleString()}
                                  </motion.text>
                                </motion.g>
                              ))}
                            </svg>

                            {/* X-axis Labels */}
                            <div className="absolute bottom-0 left-0 right-0 flex justify-between px-2">
                              {monthlyData.map((data, index) => (
                                <span key={index} className="text-xs text-gray-500">
                                  {data.month}
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    {/* Legend and Summary */}
                    <div className="mt-6 pt-4 border-t border-gray-100">
                      {/* Legend */}
                      <div className="flex justify-center items-center space-x-6 mb-4">
                        <div className="flex items-center space-x-2">
                          <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                          <span className="text-sm text-gray-600 font-medium">Monthly Savings</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                          <span className="text-sm text-gray-600 font-medium">Monthly Expenses</span>
                        </div>
                      </div>
                      
                      {/* Summary */}
                      {(() => {
                        const monthlyData = (() => {
                          const now = new Date();
                          const months = [];
                          
                          for (let i = 5; i >= 0; i--) {
                            const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
                            const nextMonth = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1);
                            
                            const monthTransactions = (realTransactions || []).filter(tx => {
                              const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
                              return txDate >= monthDate && txDate < nextMonth;
                            });
                            
                            let monthIncome = 0;
                            let monthExpenses = 0;
                            
                            monthTransactions.forEach(tx => {
                              const rawAmount = Number(tx.amount || 0) || 0;
                              const type = String(tx.type || tx.transaction_type || tx.tx_type || '').toLowerCase();
                              
                              if (type) {
                                if (type === 'income' || type === 'credit') {
                                  monthIncome += Math.abs(rawAmount);
                                } else if (type === 'debit' || type === 'expense' || type === 'payment') {
                                  monthExpenses += Math.abs(rawAmount);
                                } else {
                                  if (rawAmount >= 0) {
                                    monthExpenses += rawAmount;
                                  } else {
                                    monthIncome += Math.abs(rawAmount);
                                  }
                                }
                              } else {
                                if (rawAmount >= 0) {
                                  monthExpenses += rawAmount;
                                } else {
                                  monthIncome += Math.abs(rawAmount);
                                }
                              }
                            });
                            
                            months.push({ income: monthIncome, expenses: monthExpenses });
                          }
                          
                          return months;
                        })();
                        
                        const totalIncome = monthlyData.reduce((sum, month) => sum + month.income, 0);
                        const totalExpenses = monthlyData.reduce((sum, month) => sum + month.expenses, 0);
                        const netFlow = totalIncome - totalExpenses;
                        
                        if (totalIncome > 0 || totalExpenses > 0) {
                          return (
                            <div className="flex justify-center items-center space-x-8 text-sm">
                              <div className="text-center">
                                <div className="text-green-600 font-semibold">${totalIncome.toLocaleString()}</div>
                                <div className="text-gray-500 text-xs">Total Income</div>
                              </div>
                              <div className="text-center">
                                <div className="text-orange-600 font-semibold">${totalExpenses.toLocaleString()}</div>
                                <div className="text-gray-500 text-xs">Total Expenses</div>
                              </div>
                              <div className="text-center">
                                <div className={`font-semibold ${netFlow >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                  ${Math.abs(netFlow).toLocaleString()}
                                </div>
                                <div className="text-gray-500 text-xs">
                                  {netFlow >= 0 ? 'Net Income' : 'Net Loss'}
                                </div>
                              </div>
                            </div>
                          );
                        }
                        
                        return null;
                      })()}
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
                      {trendsChartData && trendsChartData.dates && trendsChartData.dates.length > 0 ? (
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
                              const pointSpacing = trendsChartData.dates.length > 1 ? 800 / (trendsChartData.dates.length - 1) : 800;

                              return (
                                <>
                                  {/* Expenses Area Fill */}
                                  <motion.path
                                    d={`M 0 200 ${trendsChartData.expensesData.map((value, i) => 
                                      `L ${i * pointSpacing} ${200 - ((value - minValue) / range) * 200}`
                                    ).join(' ')} L ${800} 200 Z`}
                                    fill="#f97316"
                                    fillOpacity="0.15"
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
                                    stroke="#10b981"
                                    strokeWidth="3"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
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
                                    stroke="#f97316"
                                    strokeWidth="3"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    initial={{ pathLength: 0 }}
                                    animate={{ pathLength: 1 }}
                                    transition={{ duration: 2, delay: 0.7 }}
                                  />

                                  {/* Data Points */}
                                  {trendsChartData.savingsData.map((value, index) => (
                                    <motion.g key={`savings-${index}`} className="group">
                                      <motion.circle
                                        cx={index * pointSpacing}
                                        cy={200 - ((value - minValue) / range) * 200}
                                        r="5"
                                        fill="#10b981"
                                        stroke="#ffffff"
                                        strokeWidth="2"
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        transition={{ delay: 1.5 + index * 0.1 }}
                                        whileHover={{ scale: 1.3 }}
                                      />
                                      <motion.circle
                                        cx={index * pointSpacing}
                                        cy={200 - ((value - minValue) / range) * 200}
                                        r="8"
                                        fill="none"
                                        stroke="#10b981"
                                        strokeWidth="2"
                                        opacity="0.3"
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        transition={{ delay: 1.5 + index * 0.1 }}
                                      />
                                      {/* Tooltip */}
                                      <motion.text
                                        x={index * pointSpacing}
                                        y={200 - ((value - minValue) / range) * 200 - 15}
                                        textAnchor="middle"
                                        className="text-xs font-semibold fill-gray-800 opacity-0 group-hover:opacity-100 transition-opacity"
                                        initial={{ opacity: 0 }}
                                        whileHover={{ opacity: 1 }}
                                      >
                                        ${Math.round(value).toLocaleString()}
                                      </motion.text>
                                    </motion.g>
                                  ))}
                                  {trendsChartData.expensesData.map((value, index) => (
                                    <motion.g key={`expenses-${index}`} className="group">
                                      <motion.circle
                                        cx={index * pointSpacing}
                                        cy={200 - ((value - minValue) / range) * 200}
                                        r="5"
                                        fill="#f97316"
                                        stroke="#ffffff"
                                        strokeWidth="2"
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        transition={{ delay: 1.5 + index * 0.1 }}
                                        whileHover={{ scale: 1.3 }}
                                      />
                                      <motion.circle
                                        cx={index * pointSpacing}
                                        cy={200 - ((value - minValue) / range) * 200}
                                        r="8"
                                        fill="none"
                                        stroke="#f97316"
                                        strokeWidth="2"
                                        opacity="0.3"
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        transition={{ delay: 1.5 + index * 0.1 }}
                                      />
                                      {/* Tooltip */}
                                      <motion.text
                                        x={index * pointSpacing}
                                        y={200 - ((value - minValue) / range) * 200 - 15}
                                        textAnchor="middle"
                                        className="text-xs font-semibold fill-gray-800 opacity-0 group-hover:opacity-100 transition-opacity"
                                        initial={{ opacity: 0 }}
                                        whileHover={{ opacity: 1 }}
                                      >
                                        ${Math.round(value).toLocaleString()}
                                      </motion.text>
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
                        <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                        <span className="text-sm text-gray-600 font-medium">Daily Savings</span>
                        <span className="text-xs text-gray-500">
                          (${Math.round(trendsChartData.savingsData.reduce((sum, val) => sum + val, 0) / trendsChartData.savingsData.length || 0).toLocaleString()}/day avg)
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                        <span className="text-sm text-gray-600 font-medium">Daily Expenses</span>
                        <span className="text-xs text-gray-500">
                          (${Math.round(trendsChartData.expensesData.reduce((sum, val) => sum + val, 0) / trendsChartData.expensesData.length || 0).toLocaleString()}/day avg)
                        </span>
                      </div>
                    </div>

                    {/* Summary Stats */}
                    <div className="bg-gradient-to-r from-blue-50 to-green-50 p-4 rounded-lg border border-blue-200 mt-4">
                      <div className="text-sm font-semibold text-gray-900 mb-3">30-Day Summary</div>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
                        <div className="text-center">
                          <div className="text-green-600 font-bold text-lg">${Math.round(trendsChartData.totalIncome || 0).toLocaleString()}</div>
                          <div className="text-gray-600">Total Income</div>
                        </div>
                        <div className="text-center">
                          <div className="text-orange-600 font-bold text-lg">${Math.round(trendsChartData.totalExpenses || 0).toLocaleString()}</div>
                          <div className="text-gray-600">Total Expenses</div>
                        </div>
                        <div className="text-center">
                          <div className={`font-bold text-lg ${(trendsChartData.totalIncome || 0) > (trendsChartData.totalExpenses || 0) ? 'text-green-600' : 'text-red-600'}`}>
                            ${Math.round(Math.abs((trendsChartData.totalIncome || 0) - (trendsChartData.totalExpenses || 0))).toLocaleString()}
                          </div>
                          <div className="text-gray-600">
                            {(trendsChartData.totalIncome || 0) > (trendsChartData.totalExpenses || 0) ? 'Net Savings' : 'Net Loss'}
                          </div>
                        </div>
                        <div className="text-center">
                          <div className="text-blue-600 font-bold text-lg">
                            {trendsChartData.totalExpenses > 0 ? Math.round(((trendsChartData.totalIncome || 0) / (trendsChartData.totalExpenses || 0)) * 100) : 0}%
                          </div>
                          <div className="text-gray-600">Income Ratio</div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Trend Analysis */}
                <div className="space-y-6">
                  {/* Trend Analysis */}
                  <Card className="bg-white shadow-sm border border-gray-200 rounded-xl">
                    <CardHeader className="pb-4">
                      <CardTitle className="text-lg font-bold text-gray-900">Trend Analysis</CardTitle>
                      <p className="text-sm text-gray-600">Key insights from your spending</p>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {trendsChartData && trendsChartData.dates && trendsChartData.dates.length > 0 ? (
                        <>
                          {/* Average Weekly Spending */}
                          <motion.div 
                            className="bg-gray-50 p-4 rounded-lg"
                            whileHover={{ scale: 1.02 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <div className="text-sm text-gray-600 mb-1">Average Weekly Spending</div>
                            <div className="text-2xl font-bold text-blue-600">${((trendsChartData.averageDailyExpenses || 0) * 7).toFixed(0)}</div>
                            <div className="text-xs text-gray-500">
                              {trendsChartData.weeklyTrend > 0 ? '+' : ''}{trendsChartData.weeklyTrend || 0}%
                            </div>
                          </motion.div>

                          {/* Peak Spending Day */}
                          <motion.div 
                            className="bg-gray-50 p-4 rounded-lg"
                            whileHover={{ scale: 1.02 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <div className="text-sm text-gray-600 mb-1">Peak Spending Day</div>
                            <div className="text-2xl font-bold text-blue-600">{trendsChartData.peakSpendingDay || 'N/A'}</div>
                            <div className="text-xs text-gray-500">{trendsChartData.peakSpendingConsistency || 'Consistent'}</div>
                          </motion.div>

                          {/* Lowest Spending Day */}
                          <motion.div 
                            className="bg-gray-50 p-4 rounded-lg"
                            whileHover={{ scale: 1.02 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <div className="text-sm text-gray-600 mb-1">Lowest Spending Day</div>
                            <div className="text-2xl font-bold text-blue-600">{trendsChartData.lowestSpendingDay || 'N/A'}</div>
                            <div className="text-xs text-gray-500">
                              {trendsChartData.lowestSpendingTrend > 0 ? '+' : ''}{trendsChartData.lowestSpendingTrend || 0}%
                            </div>
                          </motion.div>

                          {/* Spending Volatility */}
                          <motion.div 
                            className="bg-gray-50 p-4 rounded-lg"
                            whileHover={{ scale: 1.02 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <div className="text-sm text-gray-600 mb-1">Spending Volatility</div>
                            <div className="text-2xl font-bold text-blue-600">{trendsChartData.volatilityLevel || 'Medium'}</div>
                            <div className="text-xs text-gray-500">{trendsChartData.volatilityTrend || 'Improving'}</div>
                          </motion.div>
                        </>
                      ) : (
                        <div className="text-center text-gray-500 py-8">
                          <p>No trend analysis data available</p>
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

                    // Enhanced pie chart with better colors and animations
                    const radius = 100;
                    const cx = 150;
                    const cy = 150;
                    let startAngle = 0;
                    
                    // Enhanced color palette for different expense types
                    const colorMap = {
                      'Food & Dining': '#ef4444',      // Red
                      'Transportation': '#f97316',     // Orange
                      'Shopping': '#eab308',           // Yellow
                      'Entertainment': '#8b5cf6',      // Purple
                      'Bills & Utilities': '#3b82f6',  // Blue
                      'Healthcare': '#10b981',         // Green
                      'Education': '#06b6d4',          // Cyan
                      'Travel': '#f59e0b',             // Amber
                      'Household': '#6b7280',          // Gray
                      'Housing': '#dc2626',            // Red-600
                      'Utilities': '#2563eb',          // Blue-600
                      'Insurance': '#059669',          // Green-600
                      'Communications': '#7c3aed',     // Purple-600
                      'Debt Payments': '#dc2626',      // Red-600
                      'Savings Goals': '#16a34a',      // Green-600
                      'Emergency Fund': '#0d9488',     // Teal-600
                      'Travel Goals': '#0891b2',       // Cyan-600
                      'Home Goals': '#7c2d12',         // Orange-800
                      'Vehicle Goals': '#374151',      // Gray-700
                      'Education Goals': '#1e40af',    // Blue-800
                      'Retirement Savings': '#065f46', // Green-800
                      'Receipt Expenses': '#be123c',   // Rose-700
                      'Transaction Expenses': '#6366f1', // Indigo-500
                      'Groceries': '#dc2626',          // Red-600
                      'Other': '#9ca3af'               // Gray-400
                    };

                    const arcs = categories.map((cat, idx) => {
                      const value = cat.amount || 0;
                      const slice = value / total;
                      const angle = slice * Math.PI * 2;
                      const endAngle = startAngle + angle;
                      
                      // Calculate arc path
                      const x1 = cx + radius * Math.cos(startAngle);
                      const y1 = cy + radius * Math.sin(startAngle);
                      const x2 = cx + radius * Math.cos(endAngle);
                      const y2 = cy + radius * Math.sin(endAngle);
                      const largeArc = angle > Math.PI ? 1 : 0;
                      const path = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;
                      
                      // Calculate label position
                      const midAngle = startAngle + angle / 2;
                      const labelRadius = radius + 35;
                      const labelX = cx + labelRadius * Math.cos(midAngle);
                      const labelY = cy + labelRadius * Math.sin(midAngle);
                      
                      startAngle = endAngle;
                      
                      const color = colorMap[cat.category] || '#9ca3af';
                      const percentage = Math.round(slice * 100);
                      
                      return { 
                        path, 
                        color, 
                        labelX, 
                        labelY, 
                        label: percentage >= 5 ? `${percentage}%` : '', // Only show percentage for slices >= 5%
                        category: cat.category,
                        amount: value,
                        percentage
                      };
                    });

                    return (
                      <div className="relative">
                        <svg width="100%" height="100%" viewBox="0 0 300 300" className="drop-shadow-sm">
                          {/* Pie slices */}
                          {arcs.map((a, i) => (
                            <motion.g key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.1 }}>
                              <path 
                                d={a.path} 
                                fill={a.color} 
                                stroke="#ffffff" 
                                strokeWidth="2"
                                className="hover:opacity-80 transition-opacity cursor-pointer"
                              />
                              {/* Labels for significant slices */}
                              {a.label && (
                                <text 
                                  x={a.labelX} 
                                  y={a.labelY} 
                                  fontSize="12" 
                                  fontWeight="600"
                                  textAnchor="middle" 
                                  fill={a.color}
                                  className="drop-shadow-sm"
                                >
                                  {a.label}
                                </text>
                              )}
                            </motion.g>
                          ))}
                          
                          {/* Center circle */}
                          <circle cx={cx} cy={cy} r="40" fill="#ffffff" stroke="#e5e7eb" strokeWidth="2" />
                          <text x={cx} y={cy - 5} fontSize="14" fontWeight="bold" textAnchor="middle" fill="#374151">
                            Total
                          </text>
                          <text x={cx} y={cy + 15} fontSize="18" fontWeight="bold" textAnchor="middle" fill="#1f2937">
                            ${Math.round(total).toLocaleString()}
                          </text>
                        </svg>
                        
                        {/* Legend for small slices */}
                        <div className="absolute bottom-0 left-0 right-0">
                          {arcs.filter(a => a.percentage < 5).map((a, i) => (
                            <div key={i} className="flex items-center justify-center mb-1">
                              <div 
                                className="w-3 h-3 rounded-full mr-2" 
                                style={{ backgroundColor: a.color }}
                              ></div>
                              <span className="text-xs text-gray-600">
                                {a.category}: ${Math.round(a.amount).toLocaleString()} ({a.percentage}%)
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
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
                    // Color mapping for consistency with pie chart
                    const colorMap = {
                      'Food & Dining': '#ef4444',      // Red
                      'Transportation': '#f97316',     // Orange
                      'Shopping': '#eab308',           // Yellow
                      'Entertainment': '#8b5cf6',      // Purple
                      'Bills & Utilities': '#3b82f6',  // Blue
                      'Healthcare': '#10b981',         // Green
                      'Education': '#06b6d4',          // Cyan
                      'Travel': '#f59e0b',             // Amber
                      'Household': '#6b7280',          // Gray
                      'Housing': '#dc2626',            // Red-600
                      'Utilities': '#2563eb',          // Blue-600
                      'Insurance': '#059669',          // Green-600
                      'Communications': '#7c3aed',     // Purple-600
                      'Debt Payments': '#dc2626',      // Red-600
                      'Savings Goals': '#16a34a',      // Green-600
                      'Emergency Fund': '#0d9488',     // Teal-600
                      'Travel Goals': '#0891b2',       // Cyan-600
                      'Home Goals': '#7c2d12',         // Orange-800
                      'Vehicle Goals': '#374151',      // Gray-700
                      'Education Goals': '#1e40af',    // Blue-800
                      'Retirement Savings': '#065f46', // Green-800
                      'Receipt Expenses': '#be123c',   // Rose-700
                      'Transaction Expenses': '#6366f1', // Indigo-500
                      'Groceries': '#dc2626',          // Red-600
                      'Other': '#9ca3af'               // Gray-400
                    };

                    return categories.map((cat, idx) => {
                      const percentage = Math.round(((cat.amount || 0) / total) * 100);
                      const color = colorMap[cat.category] || '#9ca3af';
                      
                      return (
                        <motion.div 
                          key={idx} 
                          className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-r from-gray-50 to-gray-100 border border-gray-200 hover:shadow-md transition-shadow"
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.1 }}
                        >
                          <div className="flex items-center gap-3">
                            <div 
                              className="w-4 h-4 rounded-full border-2 border-white shadow-sm" 
                              style={{ backgroundColor: color }}
                            ></div>
                            <div>
                              <div className="font-semibold text-gray-900">{cat.category || 'Other'}</div>
                              <div className="text-xs text-gray-600">{percentage}% of total spending</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-lg font-bold text-gray-900">${Number(cat.amount || 0).toLocaleString()}</div>
                            <div className="text-xs text-gray-600">{percentage}%</div>
                          </div>
                        </motion.div>
                      );
                    });
                  })()}
                </div>
                
                {/* Summary Statistics */}
                {categorySpending && (
                  <div className="mt-6 p-4 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl border border-indigo-200">
                    <h4 className="font-semibold text-gray-900 mb-3">Spending Summary</h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">Total Spending:</span>
                        <span className="font-semibold text-gray-900 ml-2">${categorySpending.totalSpending.toLocaleString()}</span>
                      </div>
                      <div>
                        <span className="text-gray-600">Transactions:</span>
                        <span className="font-semibold text-gray-900 ml-2">{categorySpending.summary.transactionCount}</span>
                      </div>
                      <div>
                        <span className="text-gray-600">Average Transaction:</span>
                        <span className="font-semibold text-gray-900 ml-2">${categorySpending.summary.averageTransaction.toFixed(0)}</span>
                      </div>
                      <div>
                        <span className="text-gray-600">Top Category:</span>
                        <span className="font-semibold text-gray-900 ml-2">{categorySpending.summary.topCategory || 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                )}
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
                      <CardHeader className="pb-2">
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
                      <CardContent className="space-y-3">
                        {/* Income vs Expenses */}
                        <div className="grid grid-cols-2 gap-3">
                          <motion.div 
                            className="bg-gradient-to-br from-green-50 to-green-100 p-3 rounded-lg border border-green-200 hover:shadow-lg transition-all duration-300"
                            whileHover={{ scale: 1.02 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <div className="flex items-center gap-2 mb-2">
                              <div className="w-2 h-2 rounded-full bg-green-500"></div>
                              <h5 className="font-semibold text-gray-800">Income</h5>
                            </div>
                            <div className="space-y-1.5">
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
                            className="bg-gradient-to-br from-red-50 to-red-100 p-3 rounded-lg border border-red-200 hover:shadow-lg transition-all duration-300"
                            whileHover={{ scale: 1.02 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <div className="flex items-center gap-2 mb-2">
                              <div className="w-2 h-2 rounded-full bg-red-500"></div>
                              <h5 className="font-semibold text-gray-800">Expenses</h5>
                            </div>
                            <div className="space-y-1.5">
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
                        <div className="grid grid-cols-3 gap-2">
                          <motion.div 
                            className="bg-gradient-to-br from-blue-50 to-blue-100 p-2 rounded-lg border border-blue-200"
                            whileHover={{ scale: 1.05 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <div className="text-xs text-gray-600 mb-1">Pattern Income</div>
                            <div className="font-bold text-blue-800">{Number(trendsData.patterns?.income ?? 0).toFixed(2)}</div>
                          </motion.div>
                          <motion.div 
                            className="bg-gradient-to-br from-orange-50 to-orange-100 p-2 rounded-lg border border-orange-200"
                            whileHover={{ scale: 1.05 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <div className="text-xs text-gray-600 mb-1">Pattern Expenses</div>
                            <div className="font-bold text-orange-800">{Number(trendsData.patterns?.expenses ?? 0).toFixed(2)}</div>
                          </motion.div>
                          <motion.div 
                            className="bg-gradient-to-br from-green-50 to-green-100 p-2 rounded-lg border border-green-200"
                            whileHover={{ scale: 1.05 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <div className="text-xs text-gray-600 mb-1">Net Cash Flow</div>
                            <div className="font-bold text-green-800">{Number(trendsData.patterns?.netCashFlow ?? 0).toFixed(2)}</div>
                          </motion.div>
                        </div>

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
                      <CardHeader className="pb-2">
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
                      <CardContent className="space-y-3">
                        {/* Runway Duration & Risk Level */}
                        <div className="grid grid-cols-2 gap-3">
                          <motion.div 
                            className="bg-gradient-to-br from-purple-50 to-purple-100 p-3 rounded-lg border border-purple-200 text-center hover:shadow-lg transition-all duration-300"
                            whileHover={{ scale: 1.02 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <motion.div 
                              className="text-2xl font-bold text-purple-600 mb-1"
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
                            <div className="text-xs text-gray-600 font-medium">Days Remaining</div>
                          </motion.div>

                          <motion.div 
                            className="bg-gradient-to-br from-purple-50 to-purple-100 p-3 rounded-lg border border-purple-200 text-center hover:shadow-lg transition-all duration-300"
                            whileHover={{ scale: 1.02 }}
                            transition={{ type: "spring", stiffness: 300 }}
                          >
                            <motion.div 
                              className={`text-base font-bold mb-1 ${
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
                            <div className="text-xs text-gray-600 font-medium">Risk Level</div>
                          </motion.div>
                        </div>

                        {/* Runway Analysis */}
                        <motion.div 
                          className="bg-white/70 rounded-xl p-3 border border-blue-200"
                          whileHover={{ scale: 1.02 }}
                          transition={{ type: "spring", stiffness: 300 }}
                        >
                          <div className="flex items-center gap-2 mb-2">
                            <motion.div
                              animate={{ rotate: [0, 360] }}
                              transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                            >
                              <Brain className="w-4 h-4 text-blue-600" />
                            </motion.div>
                            <span className="font-semibold text-gray-800 text-sm">Runway Analysis</span>
                          </div>
                          <motion.p 
                            className="text-xs text-gray-700 leading-relaxed"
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
                          <div className={`px-3 py-1.5 rounded-full text-xs font-medium shadow-lg ${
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
                      <CardHeader className="pb-2">
                        <CardTitle 
                          className="flex items-center justify-between cursor-pointer"
                          onClick={() => setIsDataQualityExpanded(!isDataQualityExpanded)}
                        >
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-purple-500 rounded-lg">
                              <CheckCircle className="w-5 h-5 text-white" />
                            </div>
                            <div>
                              <span className="text-lg font-bold text-gray-900">Data Quality</span>
                              <p className="text-sm text-gray-600">Information reliability score</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <div className="text-lg font-bold text-gray-900">
                                {forecastData.metadata.dataQuality === 'high' ? '95' : 
                                 forecastData.metadata.dataQuality === 'medium' ? '75' : '45'}
                              </div>
                              <div className="text-xs text-gray-500">Score</div>
                            </div>
                            <motion.div
                              animate={{ rotate: isDataQualityExpanded ? 180 : 0 }}
                              transition={{ duration: 0.2 }}
                            >
                              <ChevronDown className="w-5 h-5 text-gray-400" />
                            </motion.div>
                          </div>
                        </CardTitle>
                      </CardHeader>
                      <AnimatePresence>
                        {isDataQualityExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.3 }}
                          >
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
                          </motion.div>
                        )}
                      </AnimatePresence>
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
                      <CardHeader className="pb-2">
                        <CardTitle 
                          className="flex items-center justify-between cursor-pointer"
                          onClick={() => setIsRiskAssessmentExpanded(!isRiskAssessmentExpanded)}
                        >
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-purple-500 rounded-lg">
                              <AlertCircle className="w-5 h-5 text-white" />
                            </div>
                            <div>
                              <span className="text-lg font-bold text-gray-900">Risk Assessment</span>
                              <p className="text-sm text-gray-600">Financial health alerts</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-medium">
                              {forecastData.risk_factors.length} risks
                            </div>
                            <motion.div
                              animate={{ rotate: isRiskAssessmentExpanded ? 180 : 0 }}
                              transition={{ duration: 0.2 }}
                            >
                              <ChevronDown className="w-5 h-5 text-gray-400" />
                            </motion.div>
                          </div>
                        </CardTitle>
                      </CardHeader>
                      <AnimatePresence>
                        {isRiskAssessmentExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.3 }}
                          >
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
                          </motion.div>
                        )}
                      </AnimatePresence>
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
