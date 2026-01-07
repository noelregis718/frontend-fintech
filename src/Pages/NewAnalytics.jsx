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
  ChevronUp,
  Store
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { TransactionService } from '../services/api/transactionService';
import { CashFlowService } from '../services/api/cashFlowService';
import { useAuth } from '../services/auth/AuthContext';
import { useFinancialDataContext } from '../contexts/FinancialDataContext';
import { useBills } from '../hooks/useBills';
import { useGoals } from '../hooks/useGoals';
import { useTransactions } from '../hooks/useTransactions';
import { useReceipts } from '../hooks/useReceipts';
import { useDataRefresh } from '../hooks/useDataRefresh';
import { toast } from 'react-hot-toast';
import PageWrapper from '../components/layout/PageWrapper';
import { CategoryHeatmapTreemap } from './AnalyticsV2';
import {
  getTransactionAmountAbs,
  isCreditTransaction,
  isDebitTransaction,
  isTransferTransaction
} from '../utils/transactionClassification';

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
  
  // State for timeframe
  const [timeframe, setTimeframe] = useState(30); // Default 30 days
  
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

  // UI state: tooltip for category distribution chart
  const [categoryHover, setCategoryHover] = React.useState(null);
  const [hoveredCategory, setHoveredCategory] = React.useState(null);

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

  // Calculate top merchants and unusual spending alerts
  const merchantsAndAlerts = React.useMemo(() => {
    const now = new Date();
    const daysAgo = new Date(now.getTime() - timeframe * 24 * 60 * 60 * 1000);

    // Filter transactions from selected timeframe
    const recentTx = (realTransactions || []).filter(tx => {
      const d = new Date(tx.date || tx.createdAt || tx.transaction_date);
      return d >= daysAgo && d <= now;
    });

    // Calculate top merchants
    const merchantMap = new Map();
    const categoryAverages = new Map();
    const categoryTransactions = new Map();

    recentTx.forEach(tx => {
      const amount = Number(tx.amount) || 0;
      const type = String(tx.type || tx.transaction_type || tx.tx_type || '').toLowerCase();
      const isExpense = type === 'debit' || type === 'payment';
      
      if (isExpense && amount > 0) {
        const absAmount = Math.abs(amount);
        const merchant = tx.merchant_name || tx.merchant || tx.name || tx.description || 'Unknown';
        const category = tx.category || tx.personal_finance_category?.primary || 'Other';
        
        // Track merchant spending
        if (merchantMap.has(merchant)) {
          const existing = merchantMap.get(merchant);
          merchantMap.set(merchant, {
            name: merchant,
            total: existing.total + absAmount,
            count: existing.count + 1,
            category: category,
            lastDate: new Date(tx.date || tx.createdAt || tx.transaction_date) > new Date(existing.lastDate) 
              ? (tx.date || tx.createdAt || tx.transaction_date) 
              : existing.lastDate
          });
        } else {
          merchantMap.set(merchant, {
            name: merchant,
            total: absAmount,
            count: 1,
            category: category,
            lastDate: tx.date || tx.createdAt || tx.transaction_date
          });
        }

        // Track category transactions for average calculation
        if (!categoryTransactions.has(category)) {
          categoryTransactions.set(category, []);
        }
        categoryTransactions.get(category).push(absAmount);
      }
    });

    // Calculate category averages
    categoryTransactions.forEach((amounts, category) => {
      const sum = amounts.reduce((a, b) => a + b, 0);
      const avg = sum / amounts.length;
      categoryAverages.set(category, avg);
    });

    // Get top merchants (sorted by total spending)
    const topMerchants = Array.from(merchantMap.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 5)
      .map(m => ({
        name: m.name,
        total: m.total,
        count: m.count,
        category: m.category,
        lastDate: m.lastDate,
        average: m.total / m.count
      }));

    // Calculate unusual spending alerts (transactions > 2x category average)
    const unusualAlerts = [];
    recentTx.forEach(tx => {
      const amount = Number(tx.amount) || 0;
      const type = String(tx.type || tx.transaction_type || tx.tx_type || '').toLowerCase();
      const isExpense = type === 'debit' || type === 'payment';
      
      if (isExpense && amount > 0) {
        const absAmount = Math.abs(amount);
        const category = tx.category || tx.personal_finance_category?.primary || 'Other';
        const merchant = tx.merchant_name || tx.merchant || tx.name || tx.description || 'Unknown';
        const avgForCategory = categoryAverages.get(category) || 0;
        
        // Flag as unusual if > 2x category average and > $50
        if (avgForCategory > 0 && absAmount > (avgForCategory * 2) && absAmount > 50) {
          const deviation = ((absAmount - avgForCategory) / avgForCategory) * 100;
          unusualAlerts.push({
            merchant: merchant,
            amount: absAmount,
            category: category,
            date: tx.date || tx.createdAt || tx.transaction_date,
            average: avgForCategory,
            deviation: deviation,
            severity: absAmount > (avgForCategory * 3) ? 'high' : absAmount > (avgForCategory * 2.5) ? 'medium' : 'low'
          });
        }
      }
    });

    // Sort alerts by deviation percentage (highest first) and limit to top 5
    const topAlerts = unusualAlerts
      .sort((a, b) => b.deviation - a.deviation)
      .slice(0, 5);

    return {
      topMerchants,
      unusualAlerts: topAlerts
    };
  }, [realTransactions, timeframe]);

  const calculateRealMetrics = React.useMemo(() => {
    const now = new Date();
    const daysAgo = new Date(now.getTime() - timeframe * 24 * 60 * 60 * 1000);
    const next30 = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 30);

    // Transactions (selected timeframe)
    const windowTx = (realTransactions || []).filter(tx => {
      const d = new Date(tx.date || tx.createdAt || tx.transaction_date);
      return d >= daysAgo && d <= now;
    });
    
    // Calculate expenses by category for top category
    const categoryMap = new Map();
    const txnExpenses = windowTx.reduce((sum, tx) => {
      if (isTransferTransaction(tx)) return sum;
      if (isDebitTransaction(tx)) {
        const absAmount = getTransactionAmountAbs(tx);
        const category = tx.category || tx.personal_finance_category?.primary || 'Other';
        categoryMap.set(category, (categoryMap.get(category) || 0) + absAmount);
        return sum + absAmount;
      }
      return sum;
    }, 0);
    
    const txnIncome = windowTx.reduce((sum, tx) => {
      if (isTransferTransaction(tx)) return sum;
      if (!isCreditTransaction(tx)) return sum;
      return sum + getTransactionAmountAbs(tx);
    }, 0);

    // Bills (paid/due in selected timeframe) - also track by category
    const billsInTimeframe = (bills || []).reduce((sum, bill) => {
      const due = new Date(bill.due_date || bill.dueDate || bill.nextDueDate || bill.date || bill.createdAt);
      if (Number.isNaN(due.getTime())) return sum;
      // Include bills that were due/paid within the selected timeframe
      const inTimeframe = due >= daysAgo && due <= now;
      if (!inTimeframe) return sum;
      const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
      if (amount > 0) {
        const category = bill.category || 'Bills & Utilities';
        categoryMap.set(category, (categoryMap.get(category) || 0) + Math.abs(amount));
      }
      return sum + Math.abs(amount);
    }, 0);

    // Receipts (selected timeframe) - also track by category
    const receiptsLast30 = (receipts || []).reduce((sum, receipt) => {
      const receiptDate = new Date(receipt.date || receipt.uploadDate || receipt.createdAt);
      if (receiptDate < daysAgo || receiptDate > now) return sum;
      const amount = typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0);
      if (amount > 0) {
        const category = receipt.category || 'Receipt Expenses';
        categoryMap.set(category, (categoryMap.get(category) || 0) + Math.abs(amount));
      }
      return sum + Math.abs(amount);
    }, 0);

    const totalExpenses = billsInTimeframe + txnExpenses + receiptsLast30; // goals excluded (match CashFlow)
    const totalIncome = txnIncome; // Income from transactions in selected timeframe

    // Find top spending category
    let topCategory = 'N/A';
    if (categoryMap.size > 0) {
      const sortedCategories = Array.from(categoryMap.entries()).sort((a, b) => b[1] - a[1]);
      topCategory = sortedCategories[0][0] || 'N/A';
    }

    // Calculate Transaction Frequency - average transactions per day
    const totalTransactionCount = windowTx.length + 
      (bills || []).filter(bill => {
        const due = new Date(bill.due_date || bill.dueDate || bill.nextDueDate || bill.date || bill.createdAt);
        if (Number.isNaN(due.getTime())) return false;
        return due >= daysAgo && due <= now;
      }).length +
      (receipts || []).filter(receipt => {
        const receiptDate = new Date(receipt.date || receipt.uploadDate || receipt.createdAt);
        return receiptDate >= daysAgo && receiptDate <= now;
      }).length;
    
    const transactionFrequency = timeframe > 0 ? totalTransactionCount / timeframe : 0;

    // Calculate Expense Trend Indicator - compare current period vs previous period
    const previousPeriodStart = new Date(now.getTime() - (timeframe * 2) * 24 * 60 * 60 * 1000);
    const previousPeriodEnd = daysAgo;
    
    // Calculate previous period expenses
    const previousWindowTx = (realTransactions || []).filter(tx => {
      const d = new Date(tx.date || tx.createdAt || tx.transaction_date);
      return d >= previousPeriodStart && d < previousPeriodEnd;
    });
    
    const previousTxnExpenses = previousWindowTx.reduce((sum, tx) => {
      const amount = Number(tx.amount) || 0;
      const type = String(tx.type || tx.transaction_type || tx.tx_type || '').toLowerCase();
      const isExpense = type === 'debit' || type === 'payment';
      return isExpense ? sum + Math.abs(amount) : sum;
    }, 0);
    
    const previousBillsInTimeframe = (bills || []).reduce((sum, bill) => {
      const due = new Date(bill.due_date || bill.dueDate || bill.nextDueDate || bill.date || bill.createdAt);
      if (Number.isNaN(due.getTime())) return sum;
      const inTimeframe = due >= previousPeriodStart && due < previousPeriodEnd;
      if (!inTimeframe) return sum;
      const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
      return sum + Math.abs(amount);
    }, 0);
    
    const previousReceipts = (receipts || []).reduce((sum, receipt) => {
      const receiptDate = new Date(receipt.date || receipt.uploadDate || receipt.createdAt);
      if (receiptDate < previousPeriodStart || receiptDate >= previousPeriodEnd) return sum;
      const amount = typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0);
      return sum + Math.abs(amount);
    }, 0);
    
    const previousTotalExpenses = previousBillsInTimeframe + previousTxnExpenses + previousReceipts;
    
    // Calculate trend percentage
    let expenseTrend = 'Stable';
    let trendPercentage = 0;
    if (previousTotalExpenses > 0) {
      trendPercentage = ((totalExpenses - previousTotalExpenses) / previousTotalExpenses) * 100;
      if (trendPercentage > 5) {
        expenseTrend = 'Increasing';
      } else if (trendPercentage < -5) {
        expenseTrend = 'Decreasing';
      } else {
        expenseTrend = 'Stable';
      }
    } else if (totalExpenses > 0 && previousTotalExpenses === 0) {
      expenseTrend = 'Increasing';
      trendPercentage = 100;
    }

    return {
      monthlyIncome: Math.round(totalIncome),
      monthlyExpenses: Math.round(totalExpenses),
      topSpendingCategory: topCategory,
      averageDailySpending: totalExpenses / timeframe,
      transactionFrequency: transactionFrequency,
      expenseTrend: expenseTrend,
      expenseTrendPercentage: trendPercentage,
      totalBalance: plaidTotalBalance || 0,
      accountCount: plaidAccounts?.length || 0
    };
  }, [realTransactions, bills, receipts, timeframe, plaidTotalBalance, plaidAccounts]);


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
  const fetchCategorySpending = React.useCallback(async () => {
    try {
      console.log('🚀 Fetching category spending from backend endpoint...');
      
      const now = new Date();
      const daysAgo = new Date(now.getTime() - timeframe * 24 * 60 * 60 * 1000);
      const startDate = daysAgo.toISOString().split('T')[0];
      const endDate = now.toISOString().split('T')[0];

      // Try to fetch from backend endpoint first
      try {
        const response = await TransactionService.getSpendingByCategory({
          period: 'month',
          startDate,
          endDate
        });

        console.log('✅ Backend category spending response:', response);

        // Handle different response structures
        let spendingData = response;
        if (response && response.success && response.data) {
          spendingData = response.data;
        } else if (response && response.data) {
          spendingData = response.data;
        }

        // Normalize the response structure
        const totalSpending = spendingData?.totalSpending || 0;
        const categoriesArray = Array.isArray(spendingData?.categories) 
          ? spendingData.categories 
          : (spendingData?.categories && typeof spendingData.categories === 'object' 
              ? Object.entries(spendingData.categories).map(([category, amount]) => ({
                  category,
                  amount: typeof amount === 'number' ? amount : parseFloat(amount) || 0
                }))
              : []);

        // Calculate percentages and sort
        const categories = categoriesArray
          .map(cat => ({
            category: cat.category || cat.name || 'Other',
            amount: typeof cat.amount === 'number' ? cat.amount : parseFloat(cat.amount) || 0,
            percentage: totalSpending > 0 ? (cat.amount / totalSpending) * 100 : 0
          }))
          .filter(cat => cat.amount > 0)
          .sort((a, b) => b.amount - a.amount);

        const summary = spendingData?.summary || {
          transactionCount: spendingData?.transactionCount || categories.reduce((sum, cat) => sum + (cat.count || 0), 0),
          averageTransaction: totalSpending > 0 && categories.length > 0 ? totalSpending / categories.length : 0,
          topCategory: categories[0]?.category || null,
          totalItems: categories.length
        };

        console.log('✅ Category spending from backend:', { 
          totalSpending, 
          categories: categories.length, 
          summary,
          breakdown: categories.map(c => `${c.category}: $${c.amount.toFixed(2)} (${c.percentage.toFixed(1)}%)`)
        });

        setCategorySpending({ totalSpending, categories, summary });
        return;
      } catch (endpointError) {
        console.warn('⚠️ Backend endpoint failed, falling back to local computation:', endpointError);
        // Fall through to local computation
      }

      // Fallback: Compute locally if endpoint fails
      console.log('🔄 Computing category spending locally...');
      
      // Initialize category map (now and daysAgo already declared above)
      const byCategory = new Map();
      let totalSpending = 0;
      let itemCount = 0;

      // Process transactions (selected timeframe)
      const recentTransactions = (realTransactions || []).filter(tx => {
        const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
        return txDate >= daysAgo;
      });

      console.log('📊 Processing transactions:', recentTransactions.length);

      recentTransactions.forEach(tx => {
        const rawAmount = Number(tx.amount || 0) || 0;
        const type = String(tx.type || tx.transaction_type || tx.tx_type || '').toLowerCase();
        
        // Only process expenses
        let isExpense = false;
        let amount = 0;
        
        if (type) {
          if (type === 'debit' || type === 'payment' || type === 'purchase') {
            isExpense = true;
            amount = Math.abs(rawAmount);
          } else if (!type.includes('credit') && !type.includes('deposit')) {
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
          const category = tx.category || 'Transaction Expenses';
          byCategory.set(category, (byCategory.get(category) || 0) + amount);
          totalSpending += amount;
          itemCount += 1;
        }
      });

      // Process bills (due in selected timeframe)
      console.log('📊 Processing bills:', (bills || []).length);
      (bills || []).forEach(bill => {
        const dueDate = new Date(bill.due_date || bill.dueDate || bill.nextDueDate);
        if (dueDate >= daysAgo && dueDate <= now) {
          const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
          if (amount > 0) {
            const category = bill.category || 'Bills & Utilities';
            byCategory.set(category, (byCategory.get(category) || 0) + amount);
            totalSpending += amount;
            itemCount += 1;
          }
        }
      });

      // Process receipts (selected timeframe)
      console.log('📊 Processing receipts:', (receipts || []).length);
      (receipts || []).forEach(receipt => {
        const receiptDate = new Date(receipt.date || receipt.uploadDate || receipt.createdAt);
        if (receiptDate >= daysAgo) {
          const amount = typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0);
          if (amount > 0) {
            const category = receipt.category || 'Receipt Expenses';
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

      console.log('✅ Category spending computed locally:', { 
        totalSpending, 
        categories: categories.length, 
        summary,
        breakdown: categories.map(c => `${c.category}: $${c.amount.toFixed(2)} (${c.percentage.toFixed(1)}%)`)
      });
      
      setCategorySpending({ totalSpending, categories, summary });
    } catch (err) {
      console.error('❌ Error fetching category spending:', err);
      setCategorySpending(null);
    }
  }, [timeframe, realTransactions, bills, receipts]);

  // Calculate spending patterns from Plaid transaction data (last 7 days)
  const calculatePatternsData = async () => {
    try {
      console.log('🚀 Calculating spending patterns from Plaid transactions (last 7 days)...');
      
      const transactions = Array.isArray(realTransactions) ? realTransactions : [];
      
      // Filter for Plaid transactions only
      const plaidTransactions = transactions.filter(tx => {
        return tx.source === 'plaid' || 
               tx.item_id || 
               tx.plaid_item_id || 
               tx.account_id || 
               tx.plaid_account_id ||
               (tx.type && !tx.isReceipt && !tx.source?.includes('receipt'));
      });
      
      console.log('📊 Plaid transactions found:', plaidTransactions.length);
      
      const now = new Date();
      now.setHours(23, 59, 59, 999); // End of today
      
      // Filter for current month (for Monthly Transactions and Average Transaction)
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      startOfMonth.setHours(0, 0, 0, 0);
      
      const currentMonthTransactions = plaidTransactions.filter(tx => {
        const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
        return txDate >= startOfMonth && txDate <= now;
      });
      
      console.log('📊 Plaid transactions in current month:', currentMonthTransactions.length);
      
      // Filter for last 7 days (for Daily Spending Pattern chart)
      const sevenDaysAgo = new Date(now);
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6); // Include today, so 6 days back = 7 days total
      sevenDaysAgo.setHours(0, 0, 0, 0); // Start of that day
      
      const last7DaysTransactions = plaidTransactions.filter(tx => {
        const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
        return txDate >= sevenDaysAgo && txDate <= now;
      });
      
      console.log('📊 Transactions in last 7 days:', last7DaysTransactions.length);
      
      if (last7DaysTransactions.length === 0) {
        console.log('⚠️ No Plaid transactions in last 7 days');
        // Create empty data for last 7 days
        const emptyDailySpending = {};
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        for (let i = 6; i >= 0; i--) {
          const date = new Date(now);
          date.setDate(date.getDate() - i);
          const dayName = dayNames[date.getDay()];
          const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          emptyDailySpending[dateStr] = { amount: 0, dayName };
        }
        setPatternsData({
          dailySpending: emptyDailySpending,
          peakHours: '12PM - 6PM',
          averageTransaction: 0,
          monthlyTransactions: 0
        });
        return;
      }

      // Calculate daily spending for last 7 days
      const dailySpendingMap = new Map();
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      
      // Initialize all 7 days with 0
      for (let i = 6; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        date.setHours(0, 0, 0, 0);
        const dateKey = date.toISOString().split('T')[0]; // YYYY-MM-DD
        const dayName = dayNames[date.getDay()];
        const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        dailySpendingMap.set(dateKey, { amount: 0, dayName, dateStr, date });
      }

      // Sum up spending for each day
      last7DaysTransactions.forEach(tx => {
        const amount = Math.abs(Number(tx.amount) || 0);
        if (amount <= 0) return;

        const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
        txDate.setHours(0, 0, 0, 0);
        const dateKey = txDate.toISOString().split('T')[0];
        
        if (dailySpendingMap.has(dateKey)) {
          const dayData = dailySpendingMap.get(dateKey);
          dayData.amount += amount;
          dailySpendingMap.set(dateKey, dayData);
        }
      });

      // Convert to object format for chart (ordered by date)
      const dailySpending = {};
      const sortedDates = Array.from(dailySpendingMap.keys()).sort();
      sortedDates.forEach(dateKey => {
        const dayData = dailySpendingMap.get(dateKey);
        dailySpending[dayData.dateStr] = dayData.amount;
      });

      // Calculate hourly spending for peak hours (from last 7 days)
      const hourlySpending = new Array(24).fill(0);
      last7DaysTransactions.forEach(tx => {
        const amount = Math.abs(Number(tx.amount) || 0);
        if (amount <= 0) return;

        const date = new Date(tx.date || tx.createdAt || tx.transaction_date);
        const hour = date.getHours();
        hourlySpending[hour] += amount;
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

      // Calculate Monthly Transactions count (from current month Plaid transactions)
      const monthlyTransactionsCount = currentMonthTransactions.length;
      
      // Calculate Average Transaction (from current month Plaid transactions)
      let monthlyTotalAmount = 0;
      let monthlyTransactionCount = 0;
      
      currentMonthTransactions.forEach(tx => {
        const amount = Math.abs(Number(tx.amount) || 0);
        if (amount > 0) {
          monthlyTotalAmount += amount;
          monthlyTransactionCount += 1;
        }
      });
      
      const averageTransaction = monthlyTransactionCount > 0 ? monthlyTotalAmount / monthlyTransactionCount : 0;

      const patternsData = {
        dailySpending,
        peakHours,
        averageTransaction,
        monthlyTransactions: monthlyTransactionsCount
      };

      console.log('✅ Patterns data calculated (last 7 days from Plaid):', patternsData);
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
        const date = new Date(tx.date || tx.createdAt || tx.transaction_date);
        const dateKey = date.toISOString().split('T')[0];
        
        // Initialize if not exists
        if (!dailyData.has(dateKey)) {
          dailyData.set(dateKey, 0);
          dailyExpenses.set(dateKey, 0);
          dailyIncome.set(dateKey, 0);
        }
        
        if (isTransferTransaction(tx)) return;

        const absAmount = getTransactionAmountAbs(tx);
        if (isCreditTransaction(tx)) {
          const incomeAmount = absAmount;
          dailyIncome.set(dateKey, dailyIncome.get(dateKey) + incomeAmount);
          dailyData.set(dateKey, dailyData.get(dateKey) + incomeAmount);
        } else if (isDebitTransaction(tx)) {
          const expenseAmount = absAmount;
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
        
         const dObj = new Date(date);
         const label = `${dObj.toLocaleString('en-US', { month: 'short' })} ${String(dObj.getDate()).padStart(2,'0')}`; // e.g., Jun 01
         dates.push(label);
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
          if (type === 'debit' || type === 'payment' || type === 'purchase') {
            isExpense = true;
          } else if (!type.includes('credit') && !type.includes('deposit')) {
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

  // Update category spending, patterns, and trends when real transactions, bills, goals, or timeframe change
  useEffect(() => {
    if (realTransactions && realTransactions.length > 0 && isAuthenticated) {
      console.log('🔄 Real transactions, bills, goals, or timeframe updated, refreshing analytics data...');
      fetchCategorySpending();
      calculatePatternsData();
      calculateTrendsData();
    }
  }, [realTransactions, bills, goals, isAuthenticated, timeframe]);

  // Subscribe to automatic data refresh (every 15 minutes or on token refresh)
  useDataRefresh(() => {
    if (isAuthenticated && !authLoading) {
      console.log('🔄 NewAnalytics: Auto-refreshing analytics data...');
      Promise.all([
        fetchTrends(),
        fetchRunway(),
        fetchForecast(),
        fetchCategorySpending(),
        calculatePatternsData(),
        calculateTrendsData()
      ]).catch(error => {
        console.error('❌ NewAnalytics: Error during auto-refresh:', error);
      });
    }
  }, [isAuthenticated, authLoading]);

  return (
    <PageWrapper contentClassName="space-y-6 pt-6">
        {/* Simple Header (matches other pages) */}
        <div className="flex items-end justify-between gap-4 w-full">
                    <div>
            <h1 className="text-3xl font-bold text-gray-900">Analytics</h1>
            <p className="text-gray-600 mt-1">Advanced financial intelligence and insights</p>
                    </div>
                </div>

        {/* Financial Metrics Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          {/* Top Spending Category */}
          <div className="relative rounded-2xl overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-purple-300/50 shadow-[0_18px_45px_rgba(147,51,234,0.25)] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />
            
          <motion.div
            className="relative z-10 bg-transparent rounded-lg shadow-none border-0 px-5 py-4 transition-all duration-200"
            whileHover={{ scale: 1.02 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <div className="space-y-1 text-center">
              <div className="text-xl font-semibold text-gray-900">
                {calculateRealMetrics.topSpendingCategory || 'N/A'}
              </div>
              <div className="text-[11px] tracking-wide uppercase text-gray-600 font-medium">Top Spending Category</div>
            </div>
          </motion.div>
          </div>

          {/* Average Daily Spending */}
          <div className="relative rounded-2xl overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-purple-300/50 shadow-[0_18px_45px_rgba(147,51,234,0.25)] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />
            
          <motion.div
            className="relative z-10 bg-transparent rounded-lg shadow-none border-0 px-5 py-4 transition-all duration-200"
            whileHover={{ scale: 1.02 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <div className="space-y-1 text-center">
              <div className="text-xl font-semibold text-gray-900">
                ${Math.round(calculateRealMetrics.averageDailySpending).toLocaleString()}
              </div>
              <div className="text-[11px] tracking-wide uppercase text-gray-600 font-medium">Average Daily Spending</div>
            </div>
          </motion.div>
          </div>

          {/* Transaction Frequency */}
          <div className="relative rounded-2xl overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-purple-300/50 shadow-[0_18px_45px_rgba(147,51,234,0.25)] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />
            
          <motion.div
            className="relative z-10 bg-transparent rounded-lg shadow-none border-0 px-5 py-4 transition-all duration-200"
            whileHover={{ scale: 1.02 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <div className="space-y-1 text-center">
              <div className="text-xl font-semibold text-gray-900">
                {calculateRealMetrics.transactionFrequency.toFixed(1)}
              </div>
              <div className="text-[11px] tracking-wide uppercase text-gray-600 font-medium">Transaction Frequency</div>
              <div className="text-[10px] text-gray-500">per day</div>
            </div>
          </motion.div>
          </div>

          {/* Expense Trend Indicator */}
          <div className="relative rounded-2xl overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-purple-300/50 shadow-[0_18px_45px_rgba(147,51,234,0.25)] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />
            
          <motion.div
            className="relative z-10 bg-transparent rounded-lg shadow-none border-0 px-5 py-4 transition-all duration-200"
            whileHover={{ scale: 1.02 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <div className="space-y-1 text-center">
              <div className={`text-xl font-semibold ${
                calculateRealMetrics.expenseTrend === 'Increasing' 
                  ? 'text-red-600' 
                  : calculateRealMetrics.expenseTrend === 'Decreasing' 
                    ? 'text-green-600' 
                    : 'text-gray-900'
              }`}>
                {calculateRealMetrics.expenseTrend}
              </div>
              <div className="text-[11px] tracking-wide uppercase text-gray-600 font-medium">Expense Trend</div>
              {calculateRealMetrics.expenseTrendPercentage !== 0 && (
                <div className={`text-[10px] ${
                  calculateRealMetrics.expenseTrendPercentage > 0 ? 'text-red-500' : 'text-green-500'
                }`}>
                  {calculateRealMetrics.expenseTrendPercentage > 0 ? '+' : ''}
                  {calculateRealMetrics.expenseTrendPercentage.toFixed(1)}%
                </div>
              )}
            </div>
          </motion.div>
          </div>
        </motion.div>

        {/* Income vs Expenses Chart Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          {/* Navigation Tabs */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex space-x-1">
            {['Overview', 'Categories', 'Patterns'].map((tab, index) => (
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
            {/* Timeframe Dropdown - Only show on Categories tab */}
            {activeTab === 'Categories' && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">Timeframe:</span>
                <Select value={String(timeframe)} onValueChange={(value) => setTimeframe(Number(value))}>
                  <SelectTrigger className="w-[140px] h-9 text-sm border-gray-200 bg-white shadow-sm hover:bg-gray-50">
                    <SelectValue placeholder="Select timeframe" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="7">Last 7 days</SelectItem>
                    <SelectItem value="14">Last 14 days</SelectItem>
                    <SelectItem value="30">Last 30 days</SelectItem>
                    <SelectItem value="90">Last 90 days</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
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
                <div className="relative rounded-2xl overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-2xl pointer-events-none" />
                  <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
                  <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
                  <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-purple-300/50 shadow-[0_18px_45px_rgba(147,51,234,0.25)] pointer-events-none" />
                  <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />
                  
                <Card className="relative z-10 bg-transparent shadow-none border-0 rounded-xl overflow-hidden">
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
                          
                          // Calculate income and expenses for this month using same robust logic as metrics
                          let monthIncome = 0;
                          let monthExpenses = 0;
                          
                          monthTransactions.forEach(tx => {
                            if (isTransferTransaction(tx)) return;
                            const absAmount = getTransactionAmountAbs(tx);
                            if (isCreditTransaction(tx)) {
                              monthIncome += absAmount;
                            } else if (isDebitTransaction(tx)) {
                              monthExpenses += absAmount;
                            }
                          });
                          
                          // Add bills for this month (bills are separate from transactions)
                          const monthBills = (bills || []).reduce((sum, bill) => {
                            const due = new Date(bill.due_date || bill.dueDate || bill.nextDueDate || bill.date || bill.createdAt);
                            if (Number.isNaN(due.getTime())) return sum;
                            const inMonth = due >= monthDate && due < nextMonth;
                            if (!inMonth) return sum;
                            const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
                            return sum + Math.abs(amount);
                          }, 0);
                          
                          // Note: Receipts are already included in realTransactions via allTransactions, so we don't double-count
                          // But we need to add bills separately as they're not in transactions
                          monthExpenses += monthBills;
                          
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
                        const chartWidth = 800;
                        const chartHeight = 300;
                        const paddingX = 30;
                        const innerWidth = chartWidth - paddingX * 2;
                        const pointSpacing = monthlyData.length > 1 ? innerWidth / (monthlyData.length - 1) : innerWidth;

                        return (
                          <div className="relative w-full h-full">
                            {/* Chart Area */}
                            <svg width="100%" height="100%" viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="overflow-visible">
                              {/* Grid Lines */}
                              {[0, 0.25, 0.5, 0.75, 1].map((ratio, index) => (
                                <line
                                  key={index}
                                  x1="0"
                                  y1={chartHeight * ratio}
                                  x2={chartWidth}
                                  y2={chartHeight * ratio}
                                  stroke="#f3f4f6"
                                  strokeWidth="1"
                                />
                              ))}

                              {/* Zero Line */}
                              <line
                                x1="0"
                                y1={chartHeight - ((0 - minValue) / range) * chartHeight}
                                x2={chartWidth}
                                y2={chartHeight - ((0 - minValue) / range) * chartHeight}
                                stroke="#e5e7eb"
                                strokeWidth="1"
                                strokeDasharray="5,5"
                              />

                              {/* Income Line */}
                              <motion.path
                                d={`M ${paddingX} ${chartHeight - ((monthlyData[0].income - minValue) / range) * chartHeight} ${monthlyData.map((data, i) => 
                                  `L ${paddingX + i * pointSpacing} ${chartHeight - ((data.income - minValue) / range) * chartHeight}`
                                ).join(' ')}`}
                                fill="none"
                                stroke="#3b82f6"
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                initial={{ pathLength: 0 }}
                                animate={{ pathLength: 1 }}
                                transition={{ duration: 2, delay: 0.3 }}
                              />

                              {/* Expenses Line */}
                              <motion.path
                                d={`M ${paddingX} ${chartHeight - ((monthlyData[0].expenses - minValue) / range) * chartHeight} ${monthlyData.map((data, i) => 
                                  `L ${paddingX + i * pointSpacing} ${chartHeight - ((data.expenses - minValue) / range) * chartHeight}`
                                ).join(' ')}`}
                                fill="none"
                                stroke="#334155"
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                initial={{ pathLength: 0 }}
                                animate={{ pathLength: 1 }}
                                transition={{ duration: 2, delay: 0.5 }}
                              />

                              {/* Data Points */}
                              {monthlyData.map((data, index) => (
                                <motion.g key={`income-${index}`} className="group">
                                  <motion.circle
                                    cx={paddingX + index * pointSpacing}
                                    cy={chartHeight - ((data.income - minValue) / range) * chartHeight}
                                    r="4"
                                    fill="#3b82f6"
                                    stroke="#ffffff"
                                    strokeWidth="2"
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{ delay: 1 + index * 0.08 }}
                                    whileHover={{ scale: 1.25 }}
                                  />
                                  {/* Tooltip */}
                                  <motion.text
                                    x={paddingX + index * pointSpacing}
                                    y={chartHeight - ((data.income - minValue) / range) * chartHeight - 12}
                                    textAnchor="middle"
                                    className="text-xs font-semibold fill-gray-800 opacity-0 group-hover:opacity-100 transition-opacity"
                                  >
                                    ${Math.round(data.income).toLocaleString()}
                                  </motion.text>
                                </motion.g>
                              ))}

                              {monthlyData.map((data, index) => (
                                <motion.g key={`expenses-${index}`} className="group">
                                  <motion.circle
                                    cx={paddingX + index * pointSpacing}
                                    cy={chartHeight - ((data.expenses - minValue) / range) * chartHeight}
                                    r="4"
                                    fill="#334155"
                                    stroke="#ffffff"
                                    strokeWidth="2"
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{ delay: 1.1 + index * 0.08 }}
                                    whileHover={{ scale: 1.25 }}
                                  />
                                  {/* Tooltip */}
                                  <motion.text
                                    x={paddingX + index * pointSpacing}
                                    y={chartHeight - ((data.expenses - minValue) / range) * chartHeight - 15}
                                    textAnchor="middle"
                                    className="text-xs font-semibold fill-gray-800 opacity-0 group-hover:opacity-100 transition-opacity"
                                  >
                                    ${Math.round(data.expenses).toLocaleString()}
                                  </motion.text>
                                </motion.g>
                              ))}
                            </svg>

                            {/* X-axis Labels (compact with padding) */}
                            <div className="absolute bottom-0 left-0 right-0 px-2">
                              <div className="relative" style={{ height: 22 }}>
                                {monthlyData.map((data, index) => (
                                  <span
                                    key={index}
                                    className="absolute text-[11px] text-gray-500"
                                    style={{ left: `calc(${((paddingX + index * pointSpacing) / chartWidth) * 100}% - 10px)` }}
                                  >
                                    {data.month}
                                  </span>
                                ))}
                              </div>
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
                          <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                          <span className="text-sm text-gray-600 font-medium">Monthly Income</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className="w-3 h-3 bg-slate-700 rounded-full"></div>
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
                            
                            // Use the SAME logic as Budget page for accurate real data
                            const monthTransactions = (realTransactions || []).filter(tx => {
                              const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
                              return txDate >= monthDate && txDate < nextMonth;
                            });
                            
                            // Only active bills (same as Budget page)
                            const monthBills = (bills || []).filter(bill => {
                              const isActive = bill.status !== 'cancelled' && bill.is_recurring !== false;
                              const frequency = bill.frequency || 'monthly';
                              
                              // For monthly bills, always include them
                              if (frequency === 'monthly' && isActive) {
                                return true;
                              }
                              
                              // For other frequencies, check if they fall in current month
                              const billDate = new Date(bill.dueDate || bill.date || bill.createdAt);
                              return billDate >= monthDate && billDate < nextMonth && isActive;
                            });
                            
                            const monthReceipts = (receipts || []).filter(receipt => {
                              const receiptDate = new Date(receipt.date || receipt.uploadDate || receipt.createdAt);
                              return receiptDate >= monthDate && receiptDate < nextMonth;
                            });
                            
                            let monthIncome = 0;
                            let monthExpenses = 0;
                            
                            // Process transactions - ONLY count expenses (same as Budget page)
                            monthTransactions.forEach(tx => {
                              if (isTransferTransaction(tx)) return;
                              const absAmount = getTransactionAmountAbs(tx);
                              if (isCreditTransaction(tx)) {
                                monthIncome += absAmount;
                              } else if (isDebitTransaction(tx)) {
                                monthExpenses += absAmount;
                              }
                            });
                            
                            // Process bills (only active ones, same as Budget page)
                            monthBills.forEach(bill => {
                              const amount = Math.abs(parseFloat(bill.amount) || 0);
                              monthExpenses += amount;
                            });
                            
                            // Process receipts with deduplication (same as Budget page)
                            const receiptIdsInTx = new Set();
                            monthTransactions.forEach(tx => {
                              if (tx.receipt_id || tx.isReceipt) {
                                receiptIdsInTx.add(tx.receipt_id || tx.id);
                              }
                              // Also check if transaction description matches receipt amount/merchant
                              if (tx.description) {
                                monthReceipts.forEach(receipt => {
                                  const txAmount = Math.abs(parseFloat(tx.amount) || 0);
                                  const receiptAmount = Math.abs(parseFloat(receipt.amount) || 0);
                                  if (Math.abs(txAmount - receiptAmount) < 0.01) {
                                    receiptIdsInTx.add(receipt.id || receipt._id);
                                  }
                                });
                              }
                            });
                            
                            monthReceipts.forEach(receipt => {
                              const receiptId = receipt.id || receipt._id;
                              if (!receiptIdsInTx.has(receiptId)) {
                                const amount = Math.abs(parseFloat(receipt.amount) || 0);
                                monthExpenses += amount;
                              }
                            });
                            
                            months.push({ income: monthIncome, expenses: monthExpenses });
                          }
                          
                          return months;
                        })();
                        
                        // Calculate totals over 6 months (matching the graph)
                        const now = new Date();
                        let totalIncome = 0;
                        let totalExpenses = 0;
                        
                        // Calculate for each of the 6 months shown in the graph
                        for (let i = 5; i >= 0; i--) {
                          const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
                          const nextMonth = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1);
                          
                          // Get month data
                          const monthTransactions = (realTransactions || []).filter(tx => {
                            const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
                            return txDate >= monthDate && txDate < nextMonth;
                          });
                          
                          const monthBills = (bills || []).filter(bill => {
                            const isActive = bill.status !== 'cancelled' && bill.is_recurring !== false;
                            const frequency = bill.frequency || 'monthly';
                            
                            if (frequency === 'monthly' && isActive) {
                              return true;
                            }
                            
                            const billDate = new Date(bill.dueDate || bill.date || bill.createdAt);
                            return billDate >= monthDate && billDate < nextMonth && isActive;
                          });
                          
                          const monthReceipts = (receipts || []).filter(receipt => {
                            const receiptDate = new Date(receipt.date || receipt.uploadDate || receipt.createdAt);
                            return receiptDate >= monthDate && receiptDate < nextMonth;
                          });
                          
                          // Calculate expenses from transactions (same as Budget page logic)
                          const monthTransactionExpenses = monthTransactions.reduce((sum, tx) => {
                            if (isTransferTransaction(tx)) return sum;
                            if (!isDebitTransaction(tx)) return sum;
                            return sum + getTransactionAmountAbs(tx);
                          }, 0);
                          
                          // Calculate income from transactions
                          const monthTransactionIncome = monthTransactions.reduce((sum, tx) => {
                            if (isTransferTransaction(tx)) return sum;
                            if (!isCreditTransaction(tx)) return sum;
                            return sum + getTransactionAmountAbs(tx);
                          }, 0);
                          
                          // Calculate bill expenses (same as Budget page)
                          const monthBillExpenses = monthBills.reduce((sum, bill) => {
                            const amount = Math.abs(parseFloat(bill.amount) || 0);
                            return sum + amount;
                          }, 0);
                          
                          // Calculate receipt expenses with deduplication (same as Budget page)
                          const receiptIdsInTx = new Set();
                          monthTransactions.forEach(tx => {
                            if (tx.receipt_id || tx.isReceipt) {
                              receiptIdsInTx.add(tx.receipt_id || tx.id);
                            }
                            // Also check if transaction description matches receipt amount/merchant
                            if (tx.description) {
                              monthReceipts.forEach(receipt => {
                                const txAmount = Math.abs(parseFloat(tx.amount) || 0);
                                const receiptAmount = Math.abs(parseFloat(receipt.amount) || 0);
                                if (Math.abs(txAmount - receiptAmount) < 0.01) {
                                  receiptIdsInTx.add(receipt.id || receipt._id);
                                }
                              });
                            }
                          });
                          
                          const monthReceiptExpenses = monthReceipts.reduce((sum, receipt) => {
                            const receiptId = receipt.id || receipt._id;
                            if (!receiptIdsInTx.has(receiptId)) {
                              const amount = Math.abs(parseFloat(receipt.amount) || 0);
                              return sum + amount;
                            }
                            return sum;
                          }, 0);
                          
                          // Add to totals (exclude receipts per requirement)
                          totalExpenses += monthTransactionExpenses + monthBillExpenses;
                          totalIncome += monthTransactionIncome;
                        }
                        
                        // Net Loss = Total Income - Total Expenses (over 6 months)
                        const netFlow = totalIncome - totalExpenses;
                        
                        // Debug logging
                        console.log('🔍 Analytics Overview - Real Backend Data (6 Months):', {
                          totalIncome,
                          totalExpenses,
                          netFlow,
                          note: 'Calculated over 6 months matching the graph, using Budget page logic with proper deduplication'
                        });
                        
                        return null;
                      })()}
                    </div>
                  </CardContent>
                </Card>
                </div>
              </motion.div>
            )}

            {/* Trends tab removed */}
          </AnimatePresence>
        </motion.div>

        {/* Categories Tab Content */}
        {activeTab === 'Categories' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="space-y-6"
          >
            {/* Category TreeMap Heatmap */}
            <div className="relative rounded-2xl overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-2xl pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
              <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-purple-300/50 shadow-[0_18px_45px_rgba(147,51,234,0.25)] pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />
              
              <Card className="relative z-10 bg-transparent shadow-none border-0 rounded-xl overflow-hidden">
                <CardHeader>
                  <CardTitle className="text-xl font-bold text-gray-900">
                    Spending Heatmap by Category & Merchant
                  </CardTitle>
                  <p className="text-sm text-gray-600">
                    Each block is a category, and each tile inside shows a company or place where money is going.
                  </p>
                </CardHeader>
                <CardContent>
                  <CategoryHeatmapTreemap transactions={realTransactions} />
                </CardContent>
              </Card>
            </div>

            {/* Category Distribution Pie Chart */}
            <div className="relative rounded-2xl overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-2xl pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
              <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-purple-300/50 shadow-[0_18px_45px_rgba(147,51,234,0.25)] pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />
              
            <Card className="relative z-10 bg-transparent shadow-none border-0 rounded-xl overflow-hidden">
              <CardHeader>
                <CardTitle className="text-xl font-bold text-gray-900">Category Distribution</CardTitle>
                        <p className="text-sm text-gray-600">Visual breakdown of spending categories - Last {timeframe} days</p>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col items-center">
                  {/* Chart Section */}
                  <div className="relative h-80 flex items-center justify-center mb-6">
                    {/* Tooltip */}
                    {categoryHover && (
                      <div
                        className="absolute -mt-24 bg-white text-gray-900 text-sm px-3 py-2 rounded-lg border border-gray-200 shadow-md z-10"
                        style={{ left: categoryHover.x, top: categoryHover.y }}
                      >
                        <div className="font-semibold">{categoryHover.category}</div>
                        <div className="text-xs text-gray-600">${categoryHover.amount.toLocaleString()} • {categoryHover.percentage}%</div>
                      </div>
                    )}
                    {(() => {
                      const allCategories = categorySpending?.categories || [];
                      const total = allCategories.reduce((sum, c) => sum + (c.amount || 0), 0);
                      if (!total || allCategories.length === 0) {
                        return <div className="text-gray-500">No category data available</div>;
                      }

                      // Limit to top 10 categories for better visibility
                      const categories = allCategories.slice(0, 10);

                      // Enhanced pie chart with better colors and animations
                      const radius = 100;
                      const cx = 150;
                      const cy = 150;
                      let startAngle = 0;
                      
                      // Generate unique colors for each category using a vibrant color palette
                      const colorPalette = [
                        '#ef4444', '#f97316', '#eab308', '#84cc16', '#22c55e', '#10b981', '#14b8a6', '#06b6d4',
                        '#0ea5e9', '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e',
                        '#f59e0b', '#f97316', '#fb923c', '#fb7185', '#f87171', '#ef4444', '#dc2626', '#b91c1c',
                        '#7c2d12', '#92400e', '#78350f', '#713f12', '#854d0e', '#a16207', '#ca8a04', '#eab308',
                        '#84cc16', '#65a30d', '#4d7c0f', '#365314', '#1e3a8a', '#1e40af', '#2563eb', '#3b82f6',
                        '#60a5fa', '#93c5fd', '#dbeafe', '#7c3aed', '#6d28d9', '#5b21b6', '#4c1d95', '#3730a3',
                        '#4338ca', '#6366f1', '#818cf8', '#a78bfa', '#c4b5fd', '#ddd6fe', '#ede9fe', '#f3e8ff',
                        '#0d9488', '#14b8a6', '#2dd4bf', '#5eead4', '#99f6e4', '#ccfbf1', '#cffafe', '#a5f3fc',
                        '#67e8f9', '#22d3ee', '#06b6d4', '#0891b2', '#0e7490', '#155e75', '#164e63', '#134e4a',
                        '#065f46', '#047857', '#059669', '#10b981', '#34d399', '#6ee7b7', '#a7f3d0', '#d1fae5',
                        '#374151', '#4b5563', '#6b7280', '#9ca3af', '#d1d5db', '#e5e7eb', '#f3f4f6', '#f9fafb'
                      ];
                      
                      // Create a map to assign unique colors to each category
                      const categoryColorMap = new Map();
                      categories.forEach((cat, idx) => {
                        if (!categoryColorMap.has(cat.category)) {
                          // Use index modulo palette length to cycle through colors
                          const colorIndex = categoryColorMap.size % colorPalette.length;
                          categoryColorMap.set(cat.category, colorPalette[colorIndex]);
                        }
                      });

                      // First pass: calculate all arc data
                      const arcData = categories.map((cat, idx) => {
                        const value = cat.amount || 0;
                        const slice = value / total;
                        const angle = slice * Math.PI * 2;
                        const endAngle = startAngle + angle;
                        
                        const midAngle = startAngle + angle / 2;
                        let labelRadius = radius + (angle > Math.PI / 6 ? 45 : 40);
                        let labelX = cx + labelRadius * Math.cos(midAngle);
                        let labelY = cy + labelRadius * Math.sin(midAngle);
                        const percentage = Math.round(slice * 100);
                        
                        startAngle = endAngle;
                        
                        return {
                          cat,
                          idx,
                          value,
                          slice,
                          angle,
                          endAngle,
                          midAngle,
                          labelX,
                          labelY,
                          labelRadius,
                          percentage
                        };
                      });
                      
                      // Second pass: adjust label positions to avoid overlaps for small percentages
                      const adjustedArcs = arcData.map((arc, idx) => {
                        let { labelY, labelX, percentage } = arc;
                        
                        // If percentage is 1% or less and on the right side (labels stacked vertically)
                        if (percentage <= 1 && labelX > cx) {
                          // Check how many other small percentage labels are above this one (smaller y values)
                          // and have similar x positions (stacked vertically on the right side)
                          const labelsAbove = arcData.filter((a, i) => 
                            i < idx && 
                            a.percentage <= 1 && 
                            Math.abs(a.labelX - labelX) < 20 && 
                            a.labelY < labelY &&
                            a.labelX > cx
                          );
                          // Shift down by 8px for the label directly above (if any)
                          if (labelsAbove.length > 0) {
                            labelY += 8;
                          }
                        }
                        
                        // Calculate arc path
                        const x1 = cx + radius * Math.cos(arc.midAngle - arc.angle / 2);
                        const y1 = cy + radius * Math.sin(arc.midAngle - arc.angle / 2);
                        const x2 = cx + radius * Math.cos(arc.midAngle + arc.angle / 2);
                        const y2 = cy + radius * Math.sin(arc.midAngle + arc.angle / 2);
                        const largeArc = arc.angle > Math.PI ? 1 : 0;
                        const path = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;
                        
                        const color = categoryColorMap.get(arc.cat.category) || colorPalette[arc.idx % colorPalette.length];
                        
                        return { 
                          path, 
                          color, 
                          labelX, 
                          labelY, 
                          label: `${percentage}%`,
                          category: arc.cat.category,
                          amount: arc.value,
                          percentage
                        };
                      });
                      
                      const arcs = adjustedArcs;

                      return (
                        <svg width="100%" height="100%" viewBox="0 0 300 300" className="drop-shadow-sm">
                          {/* Pie slices */}
                          {arcs.map((a, i) => (
                            <motion.g key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.1 }}>
                              <path 
                                d={a.path} 
                                fill={a.color} 
                                stroke="#ffffff" 
                                strokeWidth="2"
                                className="transition-opacity cursor-pointer"
                                opacity={hoveredCategory ? (hoveredCategory === a.category ? 1 : 0.45) : 1}
                                onMouseMove={(e) => {
                                  const rect = e.currentTarget.ownerSVGElement.getBoundingClientRect();
                                  const x = e.clientX - rect.left + 10;
                                  const y = e.clientY - rect.top + 10;
                                  setCategoryHover({ x, y, category: a.category || 'Category', amount: Math.round(a.amount || 0), percentage: a.percentage });
                                  setHoveredCategory(a.category || null);
                                }}
                                onMouseLeave={() => { setCategoryHover(null); setHoveredCategory(null); }}
                              />
                              {/* Labels for all slices */}
                              {a.label && a.percentage > 0 && (
                                <text 
                                  x={a.labelX} 
                                  y={a.labelY} 
                                  fontSize="11" 
                                  fontWeight="700"
                                  textAnchor="middle" 
                                  fill={a.color}
                                  className="drop-shadow-sm"
                                  style={{ 
                                    filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.1))',
                                    pointerEvents: 'none'
                                  }}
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
                      );
                    })()}
                  </div>

                  {/* Category Details Below Chart */}
                  <div className="w-full space-y-2">
                    {(() => {
                      const categories = categorySpending?.categories || [];
                      const total = categories.reduce((sum, c) => sum + (c.amount || 0), 0) || 1;
                      if (categories.length === 0) return null;
                      
                      // Generate unique colors for each category (same logic as chart)
                      const colorPalette = [
                        '#ef4444', '#f97316', '#eab308', '#84cc16', '#22c55e', '#10b981', '#14b8a6', '#06b6d4',
                        '#0ea5e9', '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e',
                        '#f59e0b', '#f97316', '#fb923c', '#fb7185', '#f87171', '#ef4444', '#dc2626', '#b91c1c',
                        '#7c2d12', '#92400e', '#78350f', '#713f12', '#854d0e', '#a16207', '#ca8a04', '#eab308',
                        '#84cc16', '#65a30d', '#4d7c0f', '#365314', '#1e3a8a', '#1e40af', '#2563eb', '#3b82f6',
                        '#60a5fa', '#93c5fd', '#dbeafe', '#7c3aed', '#6d28d9', '#5b21b6', '#4c1d95', '#3730a3',
                        '#4338ca', '#6366f1', '#818cf8', '#a78bfa', '#c4b5fd', '#ddd6fe', '#f3e8ff', '#0d9488',
                        '#14b8a6', '#2dd4bf', '#5eead4', '#99f6e4', '#ccfbf1', '#cffafe', '#a5f3fc', '#67e8f9',
                        '#22d3ee', '#06b6d4', '#0891b2', '#0e7490', '#155e75', '#164e63', '#134e4a', '#065f46',
                        '#047857', '#059669', '#10b981', '#34d399', '#6ee7b7', '#a7f3d0', '#d1fae5', '#374151',
                        '#4b5563', '#6b7280', '#9ca3af', '#d1d5db', '#e5e7eb', '#f3f4f6', '#f9fafb'
                      ];
                      
                      // Create a map to assign unique colors to each category
                      const categoryColorMap = new Map();
                      categories.forEach((cat, idx) => {
                        if (!categoryColorMap.has(cat.category)) {
                          const colorIndex = categoryColorMap.size % colorPalette.length;
                          categoryColorMap.set(cat.category, colorPalette[colorIndex]);
                        }
                      });

                      return categories
                        .slice()
                        .sort((a, b) => (b.amount || 0) - (a.amount || 0))
                        .map((cat, idx) => {
                          const percentage = total > 0 ? Math.round(((cat.amount || 0) / total) * 100) : 0;
                          const color = categoryColorMap.get(cat.category) || colorPalette[idx % colorPalette.length];
                          
                          return (
                            <div
                              key={idx}
                              className={`flex items-center justify-between p-2.5 rounded-lg border transition-all ${
                                hoveredCategory === cat.category
                                  ? 'bg-indigo-50 border-indigo-200 shadow-sm'
                                  : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                              }`}
                              onMouseEnter={() => setHoveredCategory(cat.category || null)}
                              onMouseLeave={() => setHoveredCategory(null)}
                            >
                              <div className="flex items-center gap-3 flex-1 min-w-0">
                                <div
                                  className="w-3 h-3 rounded-full flex-shrink-0"
                                  style={{ backgroundColor: color }}
                                ></div>
                                <span className="text-sm font-medium text-gray-900 truncate">
                                  {cat.category || 'Other'}
                                </span>
                              </div>
                              <div className="flex items-center gap-3 ml-4">
                                <span className="text-sm font-semibold text-gray-900">
                                  ${Number(cat.amount || 0).toFixed(2)}
                                </span>
                                <span className="text-xs text-gray-600 w-12 text-right">
                                  ({percentage}%)
                                </span>
                              </div>
                            </div>
                          );
                        });
                    })()}
                  </div>

                        </div>
              </CardContent>
            </Card>
            </div>

            {/* Top Merchants & Unusual Spending Alerts */}
            <div className="relative rounded-2xl overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-b from-blue-400/85 via-blue-300/65 to-white/92 rounded-2xl pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-b from-blue-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-t from-blue-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
              <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-blue-300/50 shadow-[0_18px_45px_rgba(59,130,246,0.25)] pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />
              
            <Card className="relative z-10 bg-transparent shadow-none border-0 rounded-xl overflow-hidden">
              <CardHeader>
                <CardTitle className="text-xl font-bold text-gray-900">Top Merchants & Alerts</CardTitle>
                <p className="text-sm text-gray-600">Where you spend most and unusual transactions</p>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* Top Merchants Section */}
                        <div>
                    <div className="flex items-center gap-2 mb-4">
                      <Store className="w-5 h-5 text-indigo-600" />
                      <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Top Merchants</h3>
                        </div>
                    <div className="space-y-2">
                      {merchantsAndAlerts.topMerchants.length > 0 ? (
                        merchantsAndAlerts.topMerchants.map((merchant, idx) => {
                          const date = new Date(merchant.lastDate);
                          const formattedDate = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                          
                          return (
                            <motion.div
                              key={idx}
                              className="flex items-center justify-between p-3 rounded-lg border border-gray-200 bg-gray-50 hover:bg-indigo-50 hover:border-indigo-200 transition-all"
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: idx * 0.05 }}
                            >
                              <div className="flex items-center gap-3 flex-1 min-w-0">
                                <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                                  <Store className="w-4 h-4 text-indigo-600" />
                        </div>
                                <div className="flex-1 min-w-0">
                                  <div className="font-semibold text-gray-900 truncate">{merchant.name}</div>
                                  <div className="text-xs text-gray-600">
                                    {merchant.count} transaction{merchant.count !== 1 ? 's' : ''} • {merchant.category} • {formattedDate}
                        </div>
                      </div>
                    </div>
                              <div className="text-right ml-4">
                                <div className="text-base font-bold text-gray-900">${merchant.total.toFixed(2)}</div>
                                <div className="text-xs text-gray-600">Avg: ${merchant.average.toFixed(2)}</div>
                              </div>
                            </motion.div>
                          );
                        })
                      ) : (
                        <div className="text-sm text-gray-500 text-center py-4">No merchant data available</div>
                  )}
                </div>
                  </div>

                  {/* Divider */}
                  <div className="border-t border-gray-200"></div>

                  {/* Unusual Spending Alerts Section */}
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <AlertCircle className="w-5 h-5 text-amber-600" />
                      <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Unusual Spending Alerts</h3>
                    </div>
                    <div className="space-y-2">
                      {merchantsAndAlerts.unusualAlerts.length > 0 ? (
                        merchantsAndAlerts.unusualAlerts.map((alert, idx) => {
                          const date = new Date(alert.date);
                          const formattedDate = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                          const severityColor = alert.severity === 'high' ? 'bg-red-100 border-red-300 text-red-800' 
                            : alert.severity === 'medium' ? 'bg-amber-100 border-amber-300 text-amber-800' 
                            : 'bg-yellow-100 border-yellow-300 text-yellow-800';
                      
                      return (
                        <motion.div 
                          key={idx} 
                              className={`flex items-center justify-between p-3 rounded-lg border ${severityColor} transition-all`}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: idx * 0.05 }}
                        >
                              <div className="flex items-center gap-3 flex-1 min-w-0">
                                <AlertTriangle className={`w-5 h-5 flex-shrink-0 ${
                                  alert.severity === 'high' ? 'text-red-600' 
                                  : alert.severity === 'medium' ? 'text-amber-600' 
                                  : 'text-yellow-600'
                                }`} />
                                <div className="flex-1 min-w-0">
                                  <div className="font-semibold truncate">{alert.merchant}</div>
                                  <div className="text-xs opacity-80">
                                    {alert.category} • {formattedDate}
                            </div>
                                  <div className="text-xs opacity-80 mt-1">
                                    Category avg: ${alert.average.toFixed(2)} • {Math.round(alert.deviation)}% above average
                          </div>
                                </div>
                              </div>
                              <div className="text-right ml-4">
                                <div className="text-base font-bold">${alert.amount.toFixed(2)}</div>
                                <div className={`text-xs font-medium ${
                                  alert.severity === 'high' ? 'text-red-700' 
                                  : alert.severity === 'medium' ? 'text-amber-700' 
                                  : 'text-yellow-700'
                                }`}>
                                  {alert.severity === 'high' ? 'Very High' 
                                   : alert.severity === 'medium' ? 'High' 
                                   : 'Elevated'}
                                </div>
                          </div>
                        </motion.div>
                      );
                        })
                      ) : (
                        <div className="text-sm text-gray-500 text-center py-4">
                          <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-500" />
                          <div>No unusual spending detected</div>
                          <div className="text-xs mt-1">All transactions are within normal ranges</div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
            </div>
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
          <div className="relative rounded-2xl overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-purple-300/50 shadow-[0_18px_45px_rgba(147,51,234,0.25)] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />

            <Card className="relative z-10 bg-transparent shadow-none border-0 rounded-xl overflow-hidden">
              <CardHeader>
                <CardTitle className="text-xl font-bold text-gray-900">Daily Spending Pattern</CardTitle>
                <p className="text-sm text-gray-600">Spending by day</p>
              </CardHeader>
              <CardContent className="p-6">
                {patternsData && patternsData.dailySpending ? (
                  <div className="space-y-6">
                    {/* Chart */}
                    <div className="h-80 flex items-end justify-between gap-2 px-4">
                      {Object.entries(patternsData.dailySpending).map(([dateStr, amount]) => {
                        const maxAmount = Math.max(...Object.values(patternsData.dailySpending));
                        const height = maxAmount > 0 ? (amount / maxAmount) * 200 : 0;
                        return (
                          <div key={dateStr} className="flex flex-col items-center gap-2 flex-1 min-w-0">
                            {/* Amount label above bar */}
                            <div className="text-xs font-semibold text-gray-700 text-center whitespace-nowrap">
                              ${Number(amount).toFixed(2)}
                            </div>
                            {/* Bar */}
                            <motion.div
                              className="w-full max-w-12 bg-gradient-to-t from-purple-600 to-purple-500 rounded-t-xl relative shadow-lg transition-all duration-300 ease-out hover:from-purple-700 hover:to-purple-500 hover:shadow-xl hover:scale-105 cursor-pointer"
                              initial={{ height: 0 }}
                              animate={{ height: height }}
                              transition={{ duration: 0.8, delay: 0.2 }}
                              style={{ height: `${height}px`, minHeight: '4px' }}
                              whileHover={{ scale: 1.05 }}
                            />
                            {/* Date label below bar */}
                            <div className="text-xs text-gray-600 font-medium text-center whitespace-nowrap">
                              {dateStr}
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
          </div>

            {/* Patterns Metrics Cards */}
            {patternsData && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Peak Hours Card */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.1 }}
                >
                  <div className="relative rounded-2xl overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-2xl pointer-events-none" />
                    <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
                    <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
                    <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-purple-300/50 shadow-[0_18px_45px_rgba(147,51,234,0.25)] pointer-events-none" />
                    <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />

                    <Card className="relative z-10 bg-transparent shadow-none border-0 rounded-xl overflow-hidden hover:shadow-lg transition-all duration-300">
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
                  </div>
                </motion.div>

                {/* Average Transaction Card */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                >
                  <div className="relative rounded-2xl overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-2xl pointer-events-none" />
                    <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
                    <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
                    <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-purple-300/50 shadow-[0_18px_45px_rgba(147,51,234,0.25)] pointer-events-none" />
                    <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />

                    <Card className="relative z-10 bg-transparent shadow-none border-0 rounded-xl overflow-hidden hover:shadow-lg transition-all duration-300">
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
                  </div>
                </motion.div>

                {/* Monthly Transactions Card */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.3 }}
                >
                  <div className="relative rounded-2xl overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-2xl pointer-events-none" />
                    <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
                    <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
                    <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-purple-300/50 shadow-[0_18px_45px_rgba(147,51,234,0.25)] pointer-events-none" />
                    <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />

                    <Card className="relative z-10 bg-transparent shadow-none border-0 rounded-xl overflow-hidden hover:shadow-lg transition-all duration-300">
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
                  </div>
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
              <div className="grid lg:grid-cols-2 gap-4 items-stretch">
                {/* Trend Summary */}
                {trendsData && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                    className="h-full"
                  >
                    <Card className="border-0 bg-white shadow-sm rounded-xl hover:shadow-lg transition-all duration-300 h-full flex flex-col">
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
                      <CardContent className="space-y-3 flex-1">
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
                                <span className="font-semibold text-gray-900">{Number(trendsData.income?.average ?? 0).toFixed(2)}</span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-sm text-gray-600">Median:</span>
                                <span className="font-semibold text-gray-900">{Number(trendsData.income?.median ?? 0).toFixed(2)}</span>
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
                                <span className="font-semibold text-gray-900">{Number(trendsData.expenses?.average ?? 0).toFixed(2)}</span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-sm text-gray-600">Median:</span>
                                <span className="font-semibold text-gray-900">{Number(trendsData.expenses?.median ?? 0).toFixed(2)}</span>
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
                    className="h-full"
                  >
                    <Card className="border-0 bg-white shadow-sm rounded-xl hover:shadow-lg transition-all duration-300 h-full flex flex-col">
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
                      <CardContent className="space-y-3 flex-1">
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
    </PageWrapper>
  );
}
