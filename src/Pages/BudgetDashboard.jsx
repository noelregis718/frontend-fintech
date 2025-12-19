import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { DonutChart } from '../components/ui/donut-chart';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from 'recharts';
import { PieChart, Pie, Cell, LabelList } from 'recharts';
import { ChartContainer as PieChartContainer, ChartTooltip as PieChartTooltip, ChartTooltipContent as PieChartTooltipContent } from '../components/ui/pie-chart';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '../components/ui/line-chart';
import { useAuth } from '../services/auth/AuthContext';
import { useFinancialDataContext } from '../contexts/FinancialDataContext';
import { useBudget } from '../hooks/useBudget';
import { BudgetService } from '../services/api/budgetService';
import { BudgetAdjustmentModal } from '../components/budget/BudgetAdjustmentModal';
import PageWrapper from '../components/layout/PageWrapper';
import { toast } from 'react-hot-toast';
import {
  getTransactionAmountAbs,
  isDebitTransaction,
  isTransferTransaction
} from '../utils/transactionClassification';
import { format } from 'date-fns';
import { 
  ArrowLeft, 
  Calendar, 
  Utensils, 
  Coffee, 
  Globe, 
  Car, 
  TrendingUp,
  Edit
} from 'lucide-react';

export default function BudgetDashboard() {
  const { user } = useAuth();
  const { transactions } = useFinancialDataContext();
  const { budget, categories, loading: budgetLoading, fetchBudget, saveBudget, updateBudget } = useBudget({ autoFetch: true });
  
  const [timePeriod, setTimePeriod] = useState('day');
  const [categorySpending, setCategorySpending] = useState([]);
  const [loadingSpending, setLoadingSpending] = useState(false);
  const [showBudgetModal, setShowBudgetModal] = useState(false);

  // Fetch budget on mount
  useEffect(() => {
    if (user?.id && fetchBudget) {
      fetchBudget();
    }
  }, [user?.id, fetchBudget]);

  // Get current date formatted
  const currentDate = useMemo(() => {
    return format(new Date(), 'MMM dd, yyyy');
  }, []);

  // Calculate date range based on time period
  const getDateRange = useMemo(() => {
    const now = new Date();
    now.setHours(23, 59, 59, 999);
    
    switch (timePeriod) {
      case 'day':
        const startOfDay = new Date(now);
        startOfDay.setHours(0, 0, 0, 0);
        return { start: startOfDay, end: now };
      case 'week':
        const startOfWeek = new Date(now);
        startOfWeek.setDate(startOfWeek.getDate() - 6);
        startOfWeek.setHours(0, 0, 0, 0);
        return { start: startOfWeek, end: now };
      case 'month':
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        startOfMonth.setHours(0, 0, 0, 0);
        return { start: startOfMonth, end: now };
      case 'year':
        const startOfYear = new Date(now.getFullYear(), 0, 1);
        startOfYear.setHours(0, 0, 0, 0);
        return { start: startOfYear, end: now };
      case 'all':
        return { start: new Date(0), end: now };
      default:
        return { start: new Date(now.getFullYear(), now.getMonth(), 1), end: now };
    }
  }, [timePeriod]);

  // Fetch spending by category
  useEffect(() => {
    const fetchCategorySpending = async () => {
      if (!user?.id) return;
      
      setLoadingSpending(true);
      try {
        const result = await BudgetService.getSpendingByCategory(user.id, {
          startDate: getDateRange.start.toISOString(),
          endDate: getDateRange.end.toISOString()
        });
        
        if (result.success && result.data) {
          const categories = result.data.categories || [];
          console.log('📊 BudgetDashboard: Category spending data:', categories);
          setCategorySpending(categories);
        } else {
          console.log('📊 BudgetDashboard: No category spending data, using categories');
        }
      } catch (error) {
        console.error('Error fetching category spending:', error);
      } finally {
        setLoadingSpending(false);
      }
    };

    fetchCategorySpending();
  }, [user?.id, getDateRange.start, getDateRange.end]);

  // Calculate spending for selected period
  const periodSpending = useMemo(() => {
    if (!transactions || transactions.length === 0) return 0;

    const filteredTransactions = transactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      return txDate >= getDateRange.start && txDate <= getDateRange.end;
    });

    return filteredTransactions.reduce((sum, tx) => {
      if (isTransferTransaction(tx)) return sum;
      if (!isDebitTransaction(tx)) return sum;
      const merchantName = String(tx.merchantName || tx.name || '').toLowerCase();
      const isReceipt = Boolean(tx.isReceipt) || merchantName.includes('receipt');
      const isExpense = isReceipt || isDebitTransaction(tx);
      const amountAbs = getTransactionAmountAbs(tx);
      return isExpense && amountAbs > 0 ? sum + amountAbs : sum;
    }, 0);
  }, [transactions, getDateRange]);

  // Get total budget amount
  const totalBudget = useMemo(() => {
    if (!budget) return 0;
    
    if (budget.totalAmount) return parseFloat(budget.totalAmount);
    if (budget.amount) return parseFloat(budget.amount);
    if (budget.totalBudget) return parseFloat(budget.totalBudget);
    
    if (categories && categories.length > 0) {
      return categories.reduce((sum, cat) => {
        const budgetAmount = parseFloat(cat.budgetAmount || cat.budget || cat.allocated || 0);
        return sum + budgetAmount;
      }, 0);
    }
    
    return 0;
  }, [budget, categories]);

  // Calculate percentage
  const percentage = totalBudget > 0 ? Math.min((periodSpending / totalBudget) * 100, 100) : 0;

  // Handle save budget
  const handleSaveBudget = async (budgetData) => {
    try {
      console.log('Saving budget:', budgetData);
      
      let result;

      // Check if we have an existing budget ID - use PUT for update, POST for create
      if (budget && budget.id) {
        // Update existing budget using PUT endpoint
        console.log('Updating existing budget:', budget.id);
        result = await updateBudget(budget.id, {
          amount: budgetData.amount,
          autoRollover: budgetData.autoRollover !== undefined ? budgetData.autoRollover : true,
          notes: budgetData.notes || null,
          isActive: budgetData.isActive !== undefined ? budgetData.isActive : true
        });
      } else {
        // Create new budget using POST endpoint
        console.log('Creating new budget');
        
        // Calculate dates if not provided
        const now = new Date();
        const startDate = budgetData.startDate || new Date(now.getFullYear(), now.getMonth(), 1);
        const endDate = budgetData.endDate || (() => {
          const period = budgetData.period || 'monthly';
          if (period === 'monthly') {
            return new Date(now.getFullYear(), now.getMonth() + 1, 0);
          } else if (period === 'weekly') {
            const weekEnd = new Date(startDate);
            weekEnd.setDate(weekEnd.getDate() + 6);
            return weekEnd;
          } else if (period === 'yearly') {
            return new Date(now.getFullYear(), 11, 31);
          }
          return new Date(now.getFullYear(), now.getMonth() + 1, 0);
        })();

        result = await saveBudget({
          amount: budgetData.amount,
          period: budgetData.period || 'monthly',
          startDate: startDate,
          endDate: endDate,
          autoRollover: budgetData.autoRollover !== undefined ? budgetData.autoRollover : true,
          notes: budgetData.notes || null
        });
      }

      if (result && result.success) {
        console.log('Budget saved successfully!', result.data);
        toast.success('Budget updated successfully!');
        
        // Refresh budget data after saving
        if (fetchBudget) {
          await fetchBudget();
        }
      } else {
        throw new Error(result?.error || 'Failed to save budget');
      }
    } catch (error) {
      console.error('Failed to save budget:', error);
      toast.error(error.message || 'Failed to save budget');
      throw error;
    }
  };

  // Handle delete budget
  const handleDeleteBudget = async () => {
    try {
      if (!budget || !budget.id) {
        throw new Error('No budget to delete');
      }
      
      const result = await BudgetService.deleteBudget(user.id, budget.id);
      
      if (result.success) {
        toast.success('Budget deleted successfully!');
        // Refresh budget data after deleting
        if (fetchBudget) {
          await fetchBudget();
        }
      } else {
        throw new Error(result.error || 'Failed to delete budget');
      }
    } catch (error) {
      console.error('Failed to delete budget:', error);
      toast.error(error.message || 'Failed to delete budget');
      throw error;
    }
  };

  // Get progress color
  const getProgressColor = () => {
    if (percentage >= 100) return '#EF4444';
    if (percentage >= 80) return '#F59E0B';
    return '#10B981';
  };

  const progressColor = getProgressColor();

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  // Calculate category spending for cards (top 4) - using real transaction data
  const topCategoryCards = useMemo(() => {
    if (!transactions || transactions.length === 0) {
      // If no transactions, show categories with budget only
      if (!categories || categories.length === 0) return [];
      
      return categories.slice(0, 4).map(cat => {
        const categoryName = (cat.name || cat.category || 'Uncategorized').toLowerCase();
        const budgetAmount = parseFloat(cat.budgetAmount || cat.budget || cat.allocated || 0);
        
        // Get icon based on category name
        let Icon = Utensils;
        if (categoryName.includes('food') || categoryName.includes('dining') || categoryName.includes('restaurant')) {
          Icon = Utensils;
        } else if (categoryName.includes('coffee') || categoryName.includes('cafe')) {
          Icon = Coffee;
        } else if (categoryName.includes('travel') || categoryName.includes('trip')) {
          Icon = Globe;
        } else if (categoryName.includes('taxi') || categoryName.includes('uber') || categoryName.includes('lyft') || categoryName.includes('transport')) {
          Icon = Car;
        }
        
        return {
          name: cat.name || cat.category || 'Uncategorized',
          percentage: totalBudget > 0 ? (budgetAmount / totalBudget) * 100 : 0,
          spent: 0,
          budget: budgetAmount,
          icon: Icon
        };
      });
    }

    // Filter transactions by time period
    const filteredTransactions = transactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      return txDate >= getDateRange.start && txDate <= getDateRange.end;
    });

    // Calculate spending per category from transactions
    const categorySpendingMap = new Map();
    
    filteredTransactions.forEach(tx => {
      if (isTransferTransaction(tx)) return;
      if (!isDebitTransaction(tx)) return;
      
      const merchantName = String(tx.merchantName || tx.name || '').toLowerCase();
      const isReceipt = Boolean(tx.isReceipt) || merchantName.includes('receipt');
      const isExpense = isReceipt || isDebitTransaction(tx);
      if (!isExpense) return;
      
      const amountAbs = getTransactionAmountAbs(tx);
      if (amountAbs <= 0) return;
      
      // Get category from transaction
      const txCategory = (tx.category || 'Uncategorized').toLowerCase();
      const currentSpent = categorySpendingMap.get(txCategory) || 0;
      categorySpendingMap.set(txCategory, currentSpent + amountAbs);
    });

    // Only show user-created budget categories (categories with budgets)
    const categoryData = [];
    
    if (categories && categories.length > 0) {
      categories.forEach(cat => {
        const categoryName = (cat.name || cat.category || 'Uncategorized').toLowerCase();
        const budgetAmount = parseFloat(cat.budgetAmount || cat.budget || cat.allocated || 0);
        
        // Only include categories that have a budget set (budget > 0)
        if (budgetAmount > 0) {
          const spentAmount = categorySpendingMap.get(categoryName) || 0;
          
          // Get icon based on category name
          let Icon = Utensils;
          if (categoryName.includes('food') || categoryName.includes('dining') || categoryName.includes('restaurant')) {
            Icon = Utensils;
          } else if (categoryName.includes('coffee') || categoryName.includes('cafe')) {
            Icon = Coffee;
          } else if (categoryName.includes('travel') || categoryName.includes('trip')) {
            Icon = Globe;
          } else if (categoryName.includes('taxi') || categoryName.includes('uber') || categoryName.includes('lyft') || categoryName.includes('transport')) {
            Icon = Car;
          }
          
          // Calculate spending percentage for the selected time period
          const spendingPercentage = budgetAmount > 0 
            ? (spentAmount / budgetAmount) * 100 
            : 0;
          
          categoryData.push({
            name: cat.name || cat.category || 'Uncategorized',
            percentage: spendingPercentage, // Spending percentage for the time period
            spent: spentAmount,
            budget: budgetAmount,
            icon: Icon
          });
        }
      });
    }

    // Sort by spending amount (descending) and take top 4
    return categoryData
      .sort((a, b) => b.spent - a.spent)
      .slice(0, 4);
  }, [transactions, categories, totalBudget, getDateRange]);

  // Get budget category names for filtering
  const budgetCategoryNames = useMemo(() => {
    if (!categories || categories.length === 0) return [];
    return categories.map(cat => 
      (cat.name || cat.category || 'Uncategorized').toLowerCase()
    );
  }, [categories]);

  // Helper function to check if transaction matches budget category
  const matchesBudgetCategory = (tx) => {
    if (budgetCategoryNames.length === 0) return false; // If no budget categories, exclude all
    
    const txCategory = (tx.category || tx.merchantCategory || 'Uncategorized').toLowerCase().trim();
    if (!txCategory || txCategory === 'uncategorized') return false;
    
    // Check for exact match or partial match
    return budgetCategoryNames.some(budgetCat => {
      const normalizedBudgetCat = budgetCat.toLowerCase().trim();
      // Exact match
      if (txCategory === normalizedBudgetCat) return true;
      // Partial match (transaction category contains budget category or vice versa)
      if (txCategory.includes(normalizedBudgetCat) || normalizedBudgetCat.includes(txCategory)) return true;
      // Check for common variations (e.g., "food" matches "dining", "restaurant")
      const commonMatches = {
        'food': ['dining', 'restaurant', 'groceries', 'food'],
        'coffee': ['cafe', 'coffee', 'beverage'],
        'travel': ['travel', 'trip', 'hotel', 'flight'],
        'taxi': ['taxi', 'uber', 'lyft', 'transport', 'ride'],
      };
      
      for (const [key, values] of Object.entries(commonMatches)) {
        if (normalizedBudgetCat.includes(key) && values.some(v => txCategory.includes(v))) return true;
        if (txCategory.includes(key) && values.some(v => normalizedBudgetCat.includes(v))) return true;
      }
      
      return false;
    });
  };

  // Line graph data - spending based on time period (only budget category transactions)
  const lineGraphData = useMemo(() => {
    if (!transactions || transactions.length === 0) return [];

    const { start, end } = getDateRange;
    
    // Filter transactions by date and budget categories
    const filteredTransactions = transactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      const inDateRange = txDate >= start && txDate <= end;
      
      // Only include transactions that match budget categories
      if (!inDateRange) return false;
      
      // Filter out transfers and non-debit transactions
      if (isTransferTransaction(tx)) return false;
      if (!isDebitTransaction(tx)) return false;
      
      // Check if transaction matches budget category
      return matchesBudgetCategory(tx);
    });

    if (timePeriod === 'day') {
      // Show hourly data for the day - budget spending only
      const hours = Array.from({ length: 24 }, (_, i) => i);
      return hours.map((hour) => {
        const hourStart = new Date(start);
        hourStart.setHours(hour, 0, 0, 0);
        const hourEnd = new Date(hourStart);
        hourEnd.setHours(hour, 59, 59, 999);

        const hourTransactions = filteredTransactions.filter(tx => {
          const txDate = new Date(tx.date || tx.createdAt);
          return txDate >= hourStart && txDate <= hourEnd;
        });

        const spending = hourTransactions.reduce((sum, tx) => {
          const merchantName = String(tx.merchantName || tx.name || '').toLowerCase();
          const isReceipt = Boolean(tx.isReceipt) || merchantName.includes('receipt');
          const isExpense = isReceipt || isDebitTransaction(tx);
          const amountAbs = getTransactionAmountAbs(tx);
          return isExpense && amountAbs > 0 ? sum + amountAbs : sum;
        }, 0);

        return {
          day: `${hour}:00`,
          spending: spending
        };
      });
    } else if (timePeriod === 'week') {
      // Show daily data for the week - budget spending only
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const now = new Date();
      const weekStart = new Date(now);
      weekStart.setDate(weekStart.getDate() - now.getDay() + 1); // Monday
      weekStart.setHours(0, 0, 0, 0);

      return days.map((dayName, index) => {
        const dayStart = new Date(weekStart);
        dayStart.setDate(dayStart.getDate() + index);
        const dayEnd = new Date(dayStart);
        dayEnd.setHours(23, 59, 59, 999);

        const dayTransactions = filteredTransactions.filter(tx => {
          const txDate = new Date(tx.date || tx.createdAt);
          return txDate >= dayStart && txDate <= dayEnd;
        });

        const spending = dayTransactions.reduce((sum, tx) => {
          const merchantName = String(tx.merchantName || tx.name || '').toLowerCase();
          const isReceipt = Boolean(tx.isReceipt) || merchantName.includes('receipt');
          const isExpense = isReceipt || isDebitTransaction(tx);
          const amountAbs = getTransactionAmountAbs(tx);
          return isExpense && amountAbs > 0 ? sum + amountAbs : sum;
        }, 0);

        return {
          day: dayName,
          spending: spending
        };
      });
    } else if (timePeriod === 'month') {
      // Show weekly data for the month
      const weeks = [];
      const monthStart = new Date(start);
      const monthEnd = new Date(end);
      let currentWeekStart = new Date(monthStart);
      
      while (currentWeekStart <= monthEnd) {
        let weekEnd = new Date(currentWeekStart);
        weekEnd.setDate(weekEnd.getDate() + 6);
        weekEnd.setHours(23, 59, 59, 999);
        if (weekEnd > monthEnd) weekEnd = new Date(monthEnd);

        const weekTransactions = filteredTransactions.filter(tx => {
          const txDate = new Date(tx.date || tx.createdAt);
          return txDate >= currentWeekStart && txDate <= weekEnd;
        });

        const spending = weekTransactions.reduce((sum, tx) => {
          const merchantName = String(tx.merchantName || tx.name || '').toLowerCase();
          const isReceipt = Boolean(tx.isReceipt) || merchantName.includes('receipt');
          const isExpense = isReceipt || isDebitTransaction(tx);
          const amountAbs = getTransactionAmountAbs(tx);
          return isExpense && amountAbs > 0 ? sum + amountAbs : sum;
        }, 0);

        weeks.push({
          day: `W${weeks.length + 1}`,
          spending: spending
        });

        currentWeekStart = new Date(weekEnd);
        currentWeekStart.setDate(currentWeekStart.getDate() + 1);
        currentWeekStart.setHours(0, 0, 0, 0);
      }

      return weeks;
    } else if (timePeriod === 'year') {
      // Show monthly data for the year
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const yearStart = new Date(start);
      
      return months.map((monthName, index) => {
        const monthStart = new Date(yearStart.getFullYear(), index, 1);
        let monthEnd = new Date(yearStart.getFullYear(), index + 1, 0);
        monthEnd.setHours(23, 59, 59, 999);
        if (monthEnd > end) monthEnd = new Date(end);
        if (monthStart > end) {
          return { day: monthName, spending: 0 };
        }

        const monthTransactions = filteredTransactions.filter(tx => {
          const txDate = new Date(tx.date || tx.createdAt);
          return txDate >= monthStart && txDate <= monthEnd;
        });

        const spending = monthTransactions.reduce((sum, tx) => {
          const merchantName = String(tx.merchantName || tx.name || '').toLowerCase();
          const isReceipt = Boolean(tx.isReceipt) || merchantName.includes('receipt');
          const isExpense = isReceipt || isDebitTransaction(tx);
          const amountAbs = getTransactionAmountAbs(tx);
          return isExpense && amountAbs > 0 ? sum + amountAbs : sum;
        }, 0);

        return {
          day: monthName,
          spending: spending
        };
      });
    } else {
      // 'all' - show yearly data
      const years = [];
      const allStart = new Date(start);
      const allEnd = new Date(end);
      let currentYear = allStart.getFullYear();
      
      while (currentYear <= allEnd.getFullYear()) {
        const yearStart = new Date(currentYear, 0, 1);
        let yearEnd = new Date(currentYear, 11, 31);
        yearEnd.setHours(23, 59, 59, 999);
        if (yearEnd > allEnd) yearEnd = new Date(allEnd);
        if (yearStart > allEnd) break;

        const yearTransactions = filteredTransactions.filter(tx => {
          const txDate = new Date(tx.date || tx.createdAt);
          return txDate >= yearStart && txDate <= yearEnd;
        });

        const spending = yearTransactions.reduce((sum, tx) => {
          const merchantName = String(tx.merchantName || tx.name || '').toLowerCase();
          const isReceipt = Boolean(tx.isReceipt) || merchantName.includes('receipt');
          const isExpense = isReceipt || isDebitTransaction(tx);
          const amountAbs = getTransactionAmountAbs(tx);
          return isExpense && amountAbs > 0 ? sum + amountAbs : sum;
        }, 0);

        years.push({
          day: currentYear.toString(),
          spending: spending
        });

        currentYear++;
      }

      return years;
    }
  }, [transactions, timePeriod, getDateRange, budgetCategoryNames]);

  // Calculate Y-axis domain and ticks based on data and budget
  const { yAxisDomain, yAxisTicks } = useMemo(() => {
    if (!lineGraphData || lineGraphData.length === 0) {
      // If no data, use budget as reference
      const maxBudget = totalBudget > 0 ? totalBudget : 100;
      let roundedMax;
      if (maxBudget <= 10) {
        roundedMax = Math.ceil(maxBudget);
      } else if (maxBudget <= 50) {
        roundedMax = Math.ceil(maxBudget / 5) * 5;
      } else if (maxBudget <= 100) {
        roundedMax = Math.ceil(maxBudget / 10) * 10;
      } else if (maxBudget <= 500) {
        roundedMax = Math.ceil(maxBudget / 25) * 25;
      } else {
        roundedMax = Math.ceil(maxBudget / 50) * 50;
      }
      const domain = [0, Math.max(roundedMax, 50)];
      const ticks = Array.from({ length: 5 }, (_, i) => (domain[1] / 4) * i);
      return { yAxisDomain: domain, yAxisTicks: ticks };
    }

    // Find max spending value
    const maxSpending = Math.max(...lineGraphData.map(d => d.spending || 0));
    
    // Use the larger of max spending or total budget
    const maxValue = Math.max(maxSpending, totalBudget);
    
    // Round up to a nice number
    let roundedMax;
    if (maxValue <= 10) {
      roundedMax = Math.ceil(maxValue);
    } else if (maxValue <= 50) {
      roundedMax = Math.ceil(maxValue / 5) * 5;
    } else if (maxValue <= 100) {
      roundedMax = Math.ceil(maxValue / 10) * 10;
    } else if (maxValue <= 500) {
      roundedMax = Math.ceil(maxValue / 25) * 25;
    } else {
      roundedMax = Math.ceil(maxValue / 50) * 50;
    }
    
    const domain = [0, Math.max(roundedMax, 50)];
    
    // Generate nice tick values (4-5 ticks)
    const tickCount = 5;
    const tickStep = domain[1] / (tickCount - 1);
    const ticks = Array.from({ length: tickCount }, (_, i) => Math.round(tickStep * i));
    
    return { yAxisDomain: domain, yAxisTicks: ticks };
  }, [lineGraphData, totalBudget]);

  // Donut chart data - budget spending from transactions for selected time period
  const donutChartData = useMemo(() => {
    if (!transactions || transactions.length === 0) return [];
    if (!categories || categories.length === 0) return [];

    const { start, end } = getDateRange;
    
    // Filter transactions by date range and budget categories
    const filteredTransactions = transactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      const inDateRange = txDate >= start && txDate <= end;
      
      if (!inDateRange) return false;
      if (isTransferTransaction(tx)) return false;
      if (!isDebitTransaction(tx)) return false;
      
      // Only include transactions that match budget categories
      return matchesBudgetCategory(tx);
    });

    // Calculate spending per category from transactions
    const categorySpendingMap = new Map();
    
    filteredTransactions.forEach(tx => {
      const merchantName = String(tx.merchantName || tx.name || '').toLowerCase();
      const isReceipt = Boolean(tx.isReceipt) || merchantName.includes('receipt');
      const isExpense = isReceipt || isDebitTransaction(tx);
      if (!isExpense) return;
      
      const amountAbs = getTransactionAmountAbs(tx);
      if (amountAbs <= 0) return;
      
      const txCategory = (tx.category || 'Uncategorized').toLowerCase();
      const currentSpent = categorySpendingMap.get(txCategory) || 0;
      categorySpendingMap.set(txCategory, currentSpent + amountAbs);
    });

    // Map to donut chart data - only include categories with budgets
    const colors = ['#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#6366F1'];
    const donutData = [];
    
    categories.forEach((cat, index) => {
      const categoryName = (cat.name || cat.category || 'Uncategorized').toLowerCase();
      const budgetAmount = parseFloat(cat.budgetAmount || cat.budget || cat.allocated || 0);
      
      // Only include categories that have a budget set (budget > 0)
      if (budgetAmount > 0) {
        const spentAmount = categorySpendingMap.get(categoryName) || 0;
        
        // Only show categories with spending
        if (spentAmount > 0) {
          donutData.push({
            label: cat.name || cat.category || 'Uncategorized',
            value: spentAmount,
            color: colors[index % colors.length]
          });
        }
      }
    });

    // Sort by spending amount (descending) and take top 6
    return donutData
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [transactions, categories, getDateRange, budgetCategoryNames]);

  const totalDonutValue = donutChartData.reduce((sum, item) => sum + item.value, 0);

  // Pie chart data for Budget Details
  const pieChartData = useMemo(() => {
    const colorMap = {
      food: '#F59E0B',
      coffee: '#8B5CF6',
      travel: '#10B981',
      taxi: '#3B82F6',
      shopping: '#EC4899',
      other: '#6366F1'
    };

    // Try to use category spending first
    if (categorySpending && categorySpending.length > 0) {
      const data = categorySpending.slice(0, 5).map((cat) => {
        const categoryName = (cat.name || cat.category || 'Uncategorized').toLowerCase();
        let colorKey = 'other';
        if (categoryName.includes('food') || categoryName.includes('dining')) colorKey = 'food';
        else if (categoryName.includes('coffee') || categoryName.includes('cafe')) colorKey = 'coffee';
        else if (categoryName.includes('travel')) colorKey = 'travel';
        else if (categoryName.includes('taxi') || categoryName.includes('uber') || categoryName.includes('transport')) colorKey = 'taxi';
        else if (categoryName.includes('shopping')) colorKey = 'shopping';

        return {
          category: colorKey,
          visitors: Math.round(cat.spent || 0),
          fill: colorMap[colorKey] || colorMap.other,
          name: cat.name || cat.category || 'Uncategorized'
        };
      }).filter(item => item.visitors > 0);
      
      console.log('📊 BudgetDashboard: Pie chart data from spending:', data);
      return data;
    }
    
    // Fallback to categories with budget amounts
    if (categories && categories.length > 0) {
      const data = categories.slice(0, 5).map((cat) => {
        const categoryName = (cat.name || cat.category || 'Uncategorized').toLowerCase();
        let colorKey = 'other';
        if (categoryName.includes('food') || categoryName.includes('dining')) colorKey = 'food';
        else if (categoryName.includes('coffee') || categoryName.includes('cafe')) colorKey = 'coffee';
        else if (categoryName.includes('travel')) colorKey = 'travel';
        else if (categoryName.includes('taxi') || categoryName.includes('uber') || categoryName.includes('transport')) colorKey = 'taxi';
        else if (categoryName.includes('shopping')) colorKey = 'shopping';

        const budgetAmount = Math.round(parseFloat(cat.budgetAmount || cat.budget || cat.allocated || 0));
        return {
          category: colorKey,
          visitors: budgetAmount,
          fill: colorMap[colorKey] || colorMap.other,
          name: cat.name || cat.category || 'Uncategorized'
        };
      }).filter(item => item.visitors > 0);
      
      console.log('📊 BudgetDashboard: Pie chart data from categories:', data);
      return data;
    }
    
    console.log('📊 BudgetDashboard: No pie chart data available');
    return [];
  }, [categorySpending, categories]);

  // Pie chart config
  const pieChartConfig = {
    visitors: {
      label: "Spending",
    },
    food: {
      label: "Food",
      color: "#F59E0B",
    },
    coffee: {
      label: "Coffee",
      color: "#8B5CF6",
    },
    travel: {
      label: "Travel",
      color: "#10B981",
    },
    taxi: {
      label: "Taxi",
      color: "#3B82F6",
    },
    shopping: {
      label: "Shopping",
      color: "#EC4899",
    },
    other: {
      label: "Other",
      color: "#6366F1",
    },
  };

  // Latest expenses (recent transactions) - only from budget categories
  const latestExpenses = useMemo(() => {
    if (!transactions || transactions.length === 0) return [];
    if (!categories || categories.length === 0) return [];

    // Get budget category names
    const budgetCategoryNames = categories
      .map(cat => (cat.name || cat.category || 'Uncategorized').toLowerCase())
      .filter(name => name !== 'uncategorized');

    return transactions
      .filter(tx => {
        // Filter out transfers and non-debit transactions
        if (isTransferTransaction(tx)) return false;
        if (!isDebitTransaction(tx)) return false;
        
        // Only include transactions that match budget categories
        const txCategory = (tx.category || 'Uncategorized').toLowerCase();
        
        // Check if transaction category matches any budget category
        const matchesBudget = budgetCategoryNames.some(budgetCat => {
          const normalizedBudgetCat = budgetCat.toLowerCase().trim();
          // Exact match
          if (txCategory === normalizedBudgetCat) return true;
          // Partial match
          if (txCategory.includes(normalizedBudgetCat) || normalizedBudgetCat.includes(txCategory)) return true;
          
          // Check for common variations
          const commonMatches = {
            'food': ['dining', 'restaurant', 'groceries', 'food'],
            'coffee': ['cafe', 'coffee', 'beverage'],
            'travel': ['travel', 'trip', 'hotel', 'flight'],
            'taxi': ['taxi', 'uber', 'lyft', 'transport', 'ride'],
          };
          
          for (const [key, values] of Object.entries(commonMatches)) {
            if (normalizedBudgetCat.includes(key) && values.some(v => txCategory.includes(v))) return true;
            if (txCategory.includes(key) && values.some(v => normalizedBudgetCat.includes(v))) return true;
          }
          
          return false;
        });
        
        return matchesBudget;
      })
      .sort((a, b) => {
        const dateA = new Date(a.date || a.createdAt);
        const dateB = new Date(b.date || b.createdAt);
        return dateB - dateA;
      })
      .slice(0, timePeriod === 'year' || timePeriod === 'all' ? 15 : 5)
      .map(tx => {
        // Find matching budget category name for display
        const txCategory = (tx.category || 'Uncategorized').toLowerCase();
        const matchingCategory = categories.find(cat => {
          const catName = (cat.name || cat.category || 'Uncategorized').toLowerCase();
          return catName === txCategory || 
                 catName.includes(txCategory) || 
                 txCategory.includes(catName);
        });
        
        return {
          date: format(new Date(tx.date || tx.createdAt), 'MM/dd/yy'),
          description: tx.description || tx.merchantName || tx.name || 'Transaction',
          amount: getTransactionAmountAbs(tx),
          category: matchingCategory ? (matchingCategory.name || matchingCategory.category || 'Other') : (tx.category || 'Other')
        };
      });
  }, [transactions, categories, timePeriod]);

  // Radial progress calculation
  const radius = 80;
  const centerX = 100;
  const centerY = 100;
  const strokeWidth = 14;
  const startX = 20;
  const startY = 100;
  const startAngle = 180;
  const percentageAngle = (percentage / 100) * 180;
  const endAngle = startAngle - percentageAngle;
  const endAngleRad = (endAngle * Math.PI) / 180;
  const endX = centerX + radius * Math.cos(endAngleRad);
  const endY = centerY + radius * Math.sin(endAngleRad);
  const pathData = `M ${startX} ${startY} A ${radius} ${radius} 0 0 1 ${endX} ${endY}`;

  return (
    <PageWrapper>
      <div className="space-y-6 p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Budget Details - Top Left */}
          <Card className="border border-gray-200 shadow-sm bg-gradient-to-br from-blue-50 to-blue-100">
            <CardHeader className="pb-3 pt-4 px-4">
              {/* Header with back arrow, title, and date - Centered */}
              <div className="flex items-center justify-center gap-3 mb-4 relative">
                <ArrowLeft className="w-5 h-5 text-gray-700 cursor-pointer absolute left-0" />
                <CardTitle className="text-lg font-bold text-gray-900 uppercase text-center">
                  Budget Details
                </CardTitle>
              </div>
              
              {/* Date with calendar icon - Centered */}
              <div className="flex items-center justify-center gap-2 mb-4">
                <Calendar className="w-4 h-4 text-gray-600" />
                <span className="text-sm font-medium text-gray-700">
                  {currentDate}
                </span>
              </div>
              
              {/* Time Period Selector */}
              <div className="flex items-center gap-2">
                <div className="flex gap-1 flex-1">
                  {['day', 'week', 'month', 'year', 'all'].map((period) => (
                    <button
                      key={period}
                      onClick={() => setTimePeriod(period)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all capitalize ${
                        timePeriod === period
                          ? 'bg-white text-blue-600 shadow-sm'
                          : 'bg-transparent text-gray-600 hover:bg-white/50'
                      }`}
                    >
                      {period}
                    </button>
                  ))}
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="pt-1 pb-4 px-4">
              <div className="flex items-center gap-4 mt-2">
                {/* Pie Chart - Left Side (compact) */}
                {pieChartData.length > 0 && (() => {
                  const BASE_RADIUS = 20;
                  const SIZE_INCREMENT = 8;
                  const sortedData = [...pieChartData].filter(d => d.visitors > 0).sort((a, b) => a.visitors - b.visitors);
                  const total = sortedData.reduce((sum, d) => sum + d.visitors, 0);

                  if (total === 0 || sortedData.length === 0) {
                    return (
                      <div className="flex-shrink-0 flex items-center justify-center" style={{ width: '120px', height: '80px' }}>
                        <div className="text-center">
                          <div className="text-lg font-bold text-white">
                            {formatCurrency(periodSpending)} spent
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div className="flex-shrink-0">
                      <PieChartContainer
                        config={pieChartConfig}
                        className="aspect-square w-[120px] [&_.recharts-text]:fill-white [&_.recharts-label]:fill-white"
                      >
                        <PieChart>
                          <PieChartTooltip
                            content={<PieChartTooltipContent nameKey="visitors" hideLabel />}
                          />
                          {sortedData.map((entry, index) => {
                            const startAngle = total > 0 
                              ? (sortedData.slice(0, index).reduce((sum, d) => sum + d.visitors, 0) / total) * 360
                              : 0;
                            const endAngle = total > 0
                              ? (sortedData.slice(0, index + 1).reduce((sum, d) => sum + d.visitors, 0) / total) * 360
                              : 0;

                            return (
                              <Pie
                                key={`pie-${entry.category}-${index}`}
                                data={[entry]}
                                innerRadius={BASE_RADIUS}
                                outerRadius={BASE_RADIUS + index * SIZE_INCREMENT}
                                dataKey="visitors"
                                cornerRadius={4}
                                startAngle={startAngle}
                                endAngle={endAngle}
                              >
                                <Cell key={`cell-${index}`} fill={entry.fill} />
                                <LabelList
                                  dataKey="visitors"
                                  stroke="none"
                                  fontSize={10}
                                  fontWeight={600}
                                  fill="white"
                                  formatter={(value) => {
                                    if (value > 0) {
                                      return value.toString();
                                    }
                                    return '';
                                  }}
                                />
                              </Pie>
                            );
                          })}
                        </PieChart>
                      </PieChartContainer>
                    </div>
                  );
                })()}

                {/* Budget Summary - Right Side */}
                <div className="flex-1 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-700">Recommended budget</span>
                    <div className="flex items-center gap-1">
                      <span className="text-sm font-semibold text-gray-900">
                        {formatCurrency(totalBudget)}
                      </span>
                      <Edit 
                        className="w-3 h-3 text-gray-500 cursor-pointer hover:text-gray-700 transition-colors" 
                        onClick={() => setShowBudgetModal(true)}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-700">Spent</span>
                    <span className="text-sm font-semibold text-gray-900">
                      {formatCurrency(periodSpending)} ({percentage.toFixed(0)}%)
                    </span>
                  </div>
                </div>
              </div>

              {/* Category Cards Grid */}
              <div className="mt-6">
                <div className="grid grid-cols-2 gap-3">
                  {topCategoryCards.map((category, index) => {
                    const categoryPercentage = category.budget > 0 
                      ? Math.min((category.spent / category.budget) * 100, 100) 
                      : 0;
                    const isOverBudget = category.spent > category.budget;
                    // Show over 100% if over budget
                    const displayPercentage = isOverBudget 
                      ? Math.min((category.spent / category.budget) * 100, 120) 
                      : categoryPercentage;
                    const progressBarColor = isOverBudget 
                      ? (index === 1 ? '#F97316' : '#3B82F6') // Orange for coffee if over, blue for others
                      : '#3B82F6'; // Blue for normal
                    
                    return (
                      <div
                        key={index}
                        className="bg-white rounded-lg p-3 border border-white/50 shadow-sm relative"
                      >
                        {/* Percentage - Top Right (Spending percentage for time period) */}
                        <div className="flex items-center justify-end mb-2">
                          <span className="text-xs font-semibold text-gray-900">
                            {category.budget > 0 ? category.percentage.toFixed(0) : 0}%
                          </span>
                        </div>
                        
                        {/* Category Name - Centered */}
                        <div className="text-xs font-semibold text-gray-700 mb-1 text-center">
                          {category.name}
                        </div>
                        
                        {/* Spending Amount */}
                        <div className="text-xs text-gray-600 mb-2 text-center">
                          <span className="text-sm font-bold text-gray-900">
                            {formatCurrency(category.spent)}
                          </span>
                          {' '}of {formatCurrency(category.budget)}
                        </div>
                        
                        {/* Progress Bar */}
                        <div className="w-full h-1 bg-gray-200 rounded-full overflow-hidden mt-1 relative">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.min(displayPercentage, 100)}%`,
                              backgroundColor: progressBarColor
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Line Graph - Top Right */}
          <Card className="border border-gray-200 shadow-sm">
            <CardHeader className="pb-3 pt-4 px-4">
              <CardTitle className="text-lg font-semibold text-gray-900">
                Spending Over {timePeriod === 'day' ? 'Day' : timePeriod === 'week' ? 'Week' : timePeriod === 'month' ? 'Month' : timePeriod === 'year' ? 'Year' : 'All Time'}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-2 pb-4 px-4">
              <ChartContainer
                config={{
                  spending: {
                    label: "Spending",
                    color: "#3B82F6",
                  },
                }}
                className="h-[300px] w-full [&_.recharts-cartesian-axis]:overflow-visible [&_.recharts-wrapper]:overflow-visible"
              >
                <LineChart
                  accessibilityLayer
                  data={lineGraphData}
                  margin={{
                    left: 4,
                    right: 4,
                    top: 4,
                    bottom: 4,
                  }}
                >
                  <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis
                    dataKey="day"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    stroke="#6B7280"
                    style={{ fontSize: '12px' }}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    domain={yAxisDomain}
                    ticks={yAxisTicks}
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    stroke="#6B7280"
                    style={{ fontSize: '12px' }}
                    tickFormatter={(value) => `$${value}`}
                    allowDecimals={false}
                    width={50}
                  />
                  <ChartTooltip
                    cursor={false}
                    content={<ChartTooltipContent hideLabel formatter={(value) => formatCurrency(value)} />}
                  />
                  <Line
                    dataKey="spending"
                    type="bump"
                    stroke="var(--color-spending, #3B82F6)"
                    dot={false}
                    strokeWidth={2}
                    filter="url(#spending-line-glow)"
                  />
                  <defs>
                    <filter
                      id="spending-line-glow"
                      x="-20%"
                      y="-20%"
                      width="140%"
                      height="140%"
                    >
                      <feGaussianBlur stdDeviation="10" result="blur" />
                      <feComposite in="SourceGraphic" in2="blur" operator="over" />
                    </filter>
                  </defs>
                </LineChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Spending Distribution - Bottom Left */}
          <Card className="border border-gray-200 shadow-sm">
            <CardHeader className="pb-3 pt-4 px-4">
              <CardTitle className="text-lg font-semibold text-gray-900">
                Spending Distribution
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-2 pb-4 px-4">
              <div className="flex items-center justify-center">
                <DonutChart
                  data={donutChartData}
                  size={250}
                  strokeWidth={30}
                  centerContent={
                    <div className="text-center">
                      <div className="text-2xl font-bold text-gray-900">
                        {formatCurrency(totalDonutValue)}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        Budget Spent
                      </div>
                    </div>
                  }
                />
              </div>
            </CardContent>
          </Card>

          {/* Latest Expenses - Bottom Right */}
          <Card className="border border-gray-200 shadow-sm">
            <CardHeader className="pb-3 pt-4 px-4">
              <CardTitle className="text-lg font-semibold text-gray-900">
                Latest Expenses
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-2 pb-4 px-4">
              <div className="overflow-x-auto">
                <div 
                  className="overflow-y-auto max-h-[300px] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-gray-100 [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-gray-400"
                  style={{
                    scrollbarWidth: 'thin',
                    scrollbarColor: '#CBD5E1 #F1F5F9'
                  }}
                >
                  <table className="w-full">
                    <thead className="sticky top-0 bg-white z-10">
                      <tr className="border-b border-gray-200">
                        <th className="text-left text-xs font-semibold text-gray-600 py-2 px-2">Date</th>
                        <th className="text-left text-xs font-semibold text-gray-600 py-2 px-2">Budget</th>
                        <th className="text-left text-xs font-semibold text-gray-600 py-2 px-2">Description</th>
                        <th className="text-right text-xs font-semibold text-gray-600 py-2 px-2">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {latestExpenses.length > 0 ? (
                        latestExpenses.map((expense, index) => (
                          <tr key={index} className="border-b border-gray-100 last:border-0">
                            <td className="text-xs text-gray-600 py-2 px-2">{expense.date}</td>
                            <td className="text-xs text-gray-600 py-2 px-2">{expense.category}</td>
                            <td className="text-sm text-gray-900 py-2 px-2">{expense.description}</td>
                            <td className="text-sm font-semibold text-gray-900 py-2 px-2 text-right">
                              {formatCurrency(expense.amount)}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="4" className="text-center text-gray-500 py-8">
                            No expenses found
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Budget Adjustment Modal */}
      <BudgetAdjustmentModal
        isOpen={showBudgetModal}
        onClose={() => setShowBudgetModal(false)}
        currentBudget={totalBudget}
        onSaveBudget={handleSaveBudget}
        onDeleteBudget={handleDeleteBudget}
        budgetId={budget?.id || null}
      />
    </PageWrapper>
  );
}

