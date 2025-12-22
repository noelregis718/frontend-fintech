import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { DonutChart } from '../components/ui/donut-chart';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid, Legend } from 'recharts';
import { CircularProgressbarWithChildren } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';
import { AnimatedCircularProgressBar } from '../components/ui/animated-circular-progress-bar';
import { PieChart, Pie, Cell, LabelList } from 'recharts';
import { ChartContainer as PieChartContainer, ChartTooltip as PieChartTooltip, ChartTooltipContent as PieChartTooltipContent } from '../components/ui/pie-chart';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '../components/ui/line-chart';
import { useAuth } from '../services/auth/AuthContext';
import { useFinancialDataContext } from '../contexts/FinancialDataContext';
import { useBudget } from '../hooks/useBudget';
import { BudgetService } from '../services/api/budgetService';
import { BudgetAdjustmentModal } from '../components/budget/BudgetAdjustmentModal';
import BudgetTopRow from '../components/budget/BudgetTopRow';
import PageWrapper from '../components/layout/PageWrapper';
import { toast } from 'react-hot-toast';
import {
  getTransactionAmountAbs,
  isDebitTransaction,
  isTransferTransaction
} from '../utils/transactionClassification';
import { format } from 'date-fns';
import { createPortal } from 'react-dom';
import { 
  ArrowLeft, 
  Calendar, 
  Utensils, 
  Coffee, 
  Globe, 
  Car, 
  TrendingUp,
  Edit,
  MoreVertical,
  Activity,
  X
} from 'lucide-react';

export default function BudgetDashboard() {
  const { user } = useAuth();
  const { transactions } = useFinancialDataContext();
  const { budget, categories, loading: budgetLoading, fetchBudget, saveBudget, updateBudget } = useBudget({ autoFetch: true });
  
  const [timePeriod, setTimePeriod] = useState('day');
  const [categorySpending, setCategorySpending] = useState([]);
  const [loadingSpending, setLoadingSpending] = useState(false);
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [showGraphModal, setShowGraphModal] = useState(false);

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

  // Category progress bars data for monthly budget - small circles
  const categoryProgressBars = useMemo(() => {
    if (!categories || categories.length === 0) return [];

    const { start, end } = getDateRange;
    
    // Calculate spending per category (even if no transactions, show 0%)
    const categorySpendingMap = new Map();
    
    if (transactions && transactions.length > 0) {
      // Filter transactions by date range and budget categories
      const filteredTransactions = transactions.filter(tx => {
        const txDate = new Date(tx.date || tx.createdAt);
        const inDateRange = txDate >= start && txDate <= end;
        
        if (!inDateRange) return false;
        if (isTransferTransaction(tx)) return false;
        if (!isDebitTransaction(tx)) return false;
        
        // Check if transaction matches budget category
        if (budgetCategoryNames.length === 0) return false;
        const txCategory = (tx.category || tx.merchantCategory || 'Uncategorized').toLowerCase().trim();
        if (!txCategory || txCategory === 'uncategorized') return false;
        
        return budgetCategoryNames.some(budgetCat => {
          const normalizedBudgetCat = budgetCat.toLowerCase().trim();
          if (txCategory === normalizedBudgetCat) return true;
          if (txCategory.includes(normalizedBudgetCat) || normalizedBudgetCat.includes(txCategory)) return true;
          return false;
        });
      });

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
    }

    // Map categories to progress bar data
    const categoryColors = {
      'housing': '#F59E0B', // Yellow
      'health': '#EF4444', // Red
      'groceries': '#3B82F6', // Blue
      'entertainment': '#1F2937', // Dark grey
      'other': '#06B6D4', // Cyan
      'food': '#3B82F6',
      'dining': '#3B82F6',
      'coffee': '#8B5CF6',
      'travel': '#10B981',
      'taxi': '#3B82F6',
      'transport': '#3B82F6',
    };

    const progressData = [];
    
    categories.forEach((cat) => {
      const categoryName = (cat.name || cat.category || 'Uncategorized').toLowerCase();
      const budgetAmount = parseFloat(cat.budgetAmount || cat.budget || cat.allocated || 0);
      
      if (budgetAmount > 0) {
        const spentAmount = categorySpendingMap.get(categoryName) || 0;
        const percentage = budgetAmount > 0 ? Math.min((spentAmount / budgetAmount) * 100, 100) : 0;
        
        // Get color based on category name
        let color = '#6366F1'; // Default purple
        for (const [key, value] of Object.entries(categoryColors)) {
          if (categoryName.includes(key)) {
            color = value;
            break;
          }
        }
        
        progressData.push({
          name: cat.name || cat.category || 'Uncategorized',
          percentage: Math.round(percentage),
          spent: spentAmount,
          budget: budgetAmount,
          color: color
        });
      }
    });

    // Sort by budget amount (or spending if available) and take top 5
    return progressData
      .sort((a, b) => (b.budget || 0) - (a.budget || 0))
      .slice(0, 5);
  }, [transactions, categories, getDateRange, budgetCategoryNames]);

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

  return (
    <PageWrapper>
      <div className="space-y-6 p-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Budget Details - Top Left (2 columns) */}
          <div className="lg:col-span-2 h-full">
            <div className="relative rounded-2xl overflow-hidden h-full">
              {/* Enhanced glossy / frosted glass effect */}
              <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-2xl pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
              <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />

              <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col">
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
                          ? 'bg-gray-300 text-gray-900 shadow-sm'
                          : 'bg-transparent text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      {period}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setShowGraphModal(true)}
                  className="p-1.5 rounded-md text-gray-600 hover:bg-white/50 hover:text-blue-600 transition-all"
                  title="View Budget Graph"
                >
                  <Activity className="w-4 h-4" />
                </button>
              </div>
            </CardHeader>
            
            <CardContent className="pt-4 pb-4 px-4 flex-grow flex flex-col">
              <div className="flex items-center gap-8 mb-6">
                {/* Left Side: Circular Progress - Always Display */}
                <div className="flex-shrink-0 flex items-center justify-center" style={{ width: '180px', height: '180px' }}>
                  <CircularProgressbarWithChildren
                    value={percentage}
                    styles={{
                      root: {},
                      path: {
                        stroke: `#3B82F6`,
                        strokeLinecap: 'round',
                        transition: 'stroke-dashoffset 0.5s ease 0s',
                      },
                      trail: {
                        stroke: '#E5E7EB',
                      },
                      text: {
                        display: 'none',
                      },
                    }}
                  >
                    {/* Center Content */}
                    <div className="flex flex-col items-center justify-center">
                      <div className="text-2xl font-bold text-blue-600">
                        {formatCurrency(periodSpending)}
                      </div>
                      <div className="text-xs text-gray-600">spent</div>
                    </div>
                  </CircularProgressbarWithChildren>
                </div>

                {/* Right Side: Budget Summary */}
                <div className="flex-1 space-y-6">
                  {/* Recommended Budget - Value on top, label below */}
                  <div className="flex items-center justify-between">
                    <div className="text-center flex-1">
                      <div className="text-3xl font-bold text-blue-600">
                        {formatCurrency(totalBudget)}
                      </div>
                      <div className="text-xs text-gray-600 mt-1">Recommended budget</div>
                    </div>
                    <Edit 
                      className="w-4 h-4 text-gray-500 cursor-pointer hover:text-gray-700 transition-colors ml-2" 
                      onClick={() => setShowBudgetModal(true)}
                    />
                  </div>

                  {/* Spent - Value on top, label below */}
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-900">
                      {formatCurrency(periodSpending)} <span className="text-sm text-gray-500">({percentage.toFixed(0)}%)</span>
                    </div>
                    <div className="text-xs text-gray-600 mt-1">Spent</div>
                  </div>
                </div>
              </div>

              {/* Category Progress Bars */}
              <div className="mt-4 pt-4 border-t border-gray-200">
                {categoryProgressBars.length > 0 ? (
                  <div className="grid grid-cols-5 gap-1.5">
                    {categoryProgressBars.map((category, index) => (
                      <div key={index} className="flex flex-col items-center">
                        <div className="relative" style={{ width: '48px', height: '48px' }}>
                          <AnimatedCircularProgressBar
                            max={100}
                            min={0}
                            value={category.percentage}
                            gaugePrimaryColor={category.color}
                            gaugeSecondaryColor="#E5E7EB"
                            className="!w-12 !h-12 !text-[10px]"
                          />
                        </div>
                        <p className="text-[9px] font-medium text-gray-700 mt-1 text-center leading-tight max-w-[48px]">
                          {category.name}
                        </p>
                        <p className="text-[8px] text-gray-500 mt-0.5">{category.percentage}%</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-2">
                    <p className="text-xs text-gray-500">No budget categories configured</p>
                  </div>
                )}
              </div>
            </CardContent>
            </Card>
            </div>
          </div>

          {/* Budget Top Row - Top Right (2 columns) */}
          <div className="lg:col-span-2">
            <BudgetTopRow 
              userProfile={null}
              backendBudget={budget}
              backendSummary={null}
              summaryApiData={null}
              transactions={transactions}
              bills={null}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Habit Loop Cards - Bottom Left */}
          <div className="relative rounded-2xl overflow-hidden lg:col-span-1">
            {/* Enhanced glossy / frosted glass effect */}
            <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />

            <Card className="relative z-10 bg-transparent border-0 shadow-none lg:col-span-1">
            <CardHeader className="pb-3 pt-4 px-4">
              <CardTitle className="text-lg font-semibold text-gray-900">
                Habit Loop Cards
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-2 pb-4 px-4 space-y-4">
              {/* Habit Card 1 */}
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-2">
                  Late Nights &gt; Delivery &gt; $51.2mo
                </h3>
                <p className="text-xs text-gray-600">Impact: ~7 Days to Exit</p>
              </div>

              {/* Behavior Stability Scores */}
              <div className="border-t border-gray-200 pt-4">
                <h3 className="text-sm font-semibold text-gray-900 mb-3">Behavior Stability Scores</h3>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-600">Income Reliability</span>
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                      <span className="text-xs text-gray-900">Stable</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-600">Spend Volatility</span>
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-orange-500"></div>
                      <span className="text-xs text-gray-900">High</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          </div>

          {/* All Budgets - Bottom Right */}
          <div className="relative rounded-2xl overflow-hidden lg:col-span-2">
            {/* Enhanced glossy / frosted glass effect */}
            <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />

            <Card className="relative z-10 bg-transparent border-0 shadow-none lg:col-span-2">
            <CardHeader className="pb-3 pt-4 px-4 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-lg font-semibold text-gray-900">
                All Budgets
              </CardTitle>
              <button className="flex items-center gap-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium px-3 py-1.5 rounded-md transition-colors">
                <span>+</span> create budget
              </button>
            </CardHeader>
            <div className="px-4 pb-2">
              <p className="text-sm text-gray-600 font-medium">Current</p>
            </div>
            <CardContent className="pt-2 pb-4 px-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {/* Budget Item 1 */}
                <div className="relative rounded-xl overflow-hidden p-[1px] flex flex-col">
                  {/* Enhanced glossy frame for small budget cards */}
                  <div className="absolute inset-0 bg-gradient-to-b from-purple-300/80 via-purple-200/60 to-white/95 rounded-xl pointer-events-none" />
                  <div className="absolute inset-0 bg-white/80 backdrop-blur-md rounded-xl border border-purple-200/60 shadow-sm pointer-events-none" />
                  <div className="relative z-10 bg-white rounded-[11px] p-4 flex flex-col">
                  <button className="absolute top-3 right-3 text-gray-400 hover:text-gray-600">
                    <MoreVertical className="w-4 h-4" />
                  </button>
                  <p className="text-sm font-semibold text-gray-900 mb-4 text-left pr-6">Workshop 1</p>
                  <div className="relative w-20 h-20 mx-auto mb-3 flex-shrink-0">
                    <svg className="w-full h-full" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="45" fill="none" stroke="#E5E7EB" strokeWidth="8" />
                      <circle cx="50" cy="50" r="45" fill="none" stroke="#06B6D4" strokeWidth="8" strokeDasharray="259.2 282.7" transform="rotate(-90 50 50)" strokeLinecap="round" />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-sm font-bold text-blue-600">$51.89</span>
                      <span className="text-[10px] text-gray-500">of $60.00</span>
                    </div>
                  </div>
                  <p className="text-[10px] text-gray-500 text-center mt-auto">Event | JUNE 22</p>
                  </div>
                </div>

                {/* Budget Item 2 */}
                <div className="relative rounded-xl overflow-hidden p-[1px] flex flex-col">
                  <div className="absolute inset-0 bg-gradient-to-b from-purple-300/80 via-purple-200/60 to-white/95 rounded-xl pointer-events-none" />
                  <div className="absolute inset-0 bg-white/80 backdrop-blur-md rounded-xl border border-purple-200/60 shadow-sm pointer-events-none" />
                  <div className="relative z-10 bg-white rounded-[11px] p-4 flex flex-col">
                  <button className="absolute top-3 right-3 text-gray-400 hover:text-gray-600">
                    <MoreVertical className="w-4 h-4" />
                  </button>
                  <p className="text-sm font-semibold text-gray-900 mb-4 text-left pr-6">Alumni Banquet</p>
                  <div className="relative w-20 h-20 mx-auto mb-3 flex-shrink-0">
                    <svg className="w-full h-full" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="45" fill="none" stroke="#E5E7EB" strokeWidth="8" />
                      <circle cx="50" cy="50" r="45" fill="none" stroke="#06B6D4" strokeWidth="8" strokeDasharray="199.8 282.7" transform="rotate(-90 50 50)" strokeLinecap="round" />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-sm font-bold text-blue-600">$190.72</span>
                      <span className="text-[10px] text-gray-500">of $300.00</span>
                    </div>
                  </div>
                  <p className="text-[10px] text-gray-500 text-center mt-auto">Event | JUNE 22</p>
                  </div>
                </div>

                {/* Budget Item 3 */}
                <div className="relative rounded-xl overflow-hidden p-[1px] flex flex-col">
                  <div className="absolute inset-0 bg-gradient-to-b from-purple-300/80 via-purple-200/60 to-white/95 rounded-xl pointer-events-none" />
                  <div className="absolute inset-0 bg-white/80 backdrop-blur-md rounded-xl border border-purple-200/60 shadow-sm pointer-events-none" />
                  <div className="relative z-10 bg-white rounded-[11px] p-4 flex flex-col">
                  <button className="absolute top-3 right-3 text-gray-400 hover:text-gray-600">
                    <MoreVertical className="w-4 h-4" />
                  </button>
                  <p className="text-sm font-semibold text-gray-900 mb-4 text-left pr-6">Moes S.Night</p>
                  <div className="relative w-20 h-20 mx-auto mb-3 flex-shrink-0">
                    <svg className="w-full h-full" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="45" fill="none" stroke="#E5E7EB" strokeWidth="8" />
                      <circle cx="50" cy="50" r="45" fill="none" stroke="#06B6D4" strokeWidth="8" strokeDasharray="43.4 282.7" transform="rotate(-90 50 50)" strokeLinecap="round" />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-sm font-bold text-blue-600">$5.52</span>
                      <span className="text-[10px] text-gray-500">of $40.00</span>
                    </div>
                  </div>
                  <p className="text-[10px] text-gray-500 text-center mt-auto">Event | JUNE 22</p>
                  </div>
                </div>

                {/* Budget Item 4 */}
                <div className="relative rounded-xl overflow-hidden p-[1px] flex flex-col">
                  <div className="absolute inset-0 bg-gradient-to-b from-purple-300/80 via-purple-200/60 to-white/95 rounded-xl pointer-events-none" />
                  <div className="absolute inset-0 bg-white/80 backdrop-blur-md rounded-xl border border-purple-200/60 shadow-sm pointer-events-none" />
                  <div className="relative z-10 bg-white rounded-[11px] p-4 flex flex-col">
                  <button className="absolute top-3 right-3 text-gray-400 hover:text-gray-600">
                    <MoreVertical className="w-4 h-4" />
                  </button>
                  <p className="text-sm font-semibold text-gray-900 mb-4 text-left pr-6">Meeting 7/31</p>
                  <div className="relative w-20 h-20 mx-auto mb-3 flex-shrink-0">
                    <svg className="w-full h-full" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="45" fill="none" stroke="#E5E7EB" strokeWidth="8" />
                      <circle cx="50" cy="50" r="45" fill="none" stroke="#06B6D4" strokeWidth="8" strokeDasharray="110.9 282.7" transform="rotate(-90 50 50)" strokeLinecap="round" />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-sm font-bold text-blue-600">$8.72</span>
                      <span className="text-[10px] text-gray-500">of $25.00</span>
                    </div>
                  </div>
                  <p className="text-[10px] text-gray-500 text-center mt-auto">Event | JUNE 22</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          </div>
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

      {/* Budget Graph Modal */}
      {showGraphModal && typeof document !== 'undefined' && createPortal(
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
          onClick={() => setShowGraphModal(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-gray-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-white border-b border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                    <Activity className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">Budget Changes Over Time</h2>
                    <p className="text-sm text-gray-500 capitalize">
                      {timePeriod === 'day' ? 'Hourly' : timePeriod === 'week' ? 'Daily' : timePeriod === 'month' ? 'Weekly' : timePeriod === 'year' ? 'Monthly' : 'Yearly'} View
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowGraphModal(false)}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6 flex-1 overflow-y-auto bg-gray-50">
              {lineGraphData && lineGraphData.length > 0 ? (
                <div className="space-y-4">
                  {/* Graph */}
                  <Card className="bg-white border border-gray-200 shadow-sm">
                    <CardContent className="pt-6">
                      <ResponsiveContainer width="100%" height={400}>
                        <LineChart data={lineGraphData.map(d => ({ ...d, budget: totalBudget }))} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                          <XAxis 
                            dataKey="day" 
                            stroke="#6B7280"
                            style={{ fontSize: '12px' }}
                          />
                          <YAxis 
                            stroke="#6B7280"
                            style={{ fontSize: '12px' }}
                            domain={yAxisDomain}
                            ticks={yAxisTicks}
                            tickFormatter={(value) => `$${value}`}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'white',
                              border: '1px solid #E5E7EB',
                              borderRadius: '8px',
                              padding: '8px 12px'
                            }}
                            formatter={(value, name) => {
                              if (name === 'budget') {
                                return [`$${value.toFixed(2)}`, 'Budget'];
                              }
                              return [`$${value.toFixed(2)}`, 'Spending'];
                            }}
                            labelStyle={{ color: '#374151', fontWeight: '600' }}
                          />
                          <Legend 
                            wrapperStyle={{ paddingTop: '20px' }}
                            iconType="line"
                          />
                          <Line
                            type="monotone"
                            dataKey="spending"
                            stroke="#3B82F6"
                            strokeWidth={3}
                            dot={{ fill: '#3B82F6', r: 4 }}
                            activeDot={{ r: 6 }}
                            name="Spending"
                          />
                          {/* Budget Reference Line */}
                          {totalBudget > 0 && (
                            <Line
                              type="monotone"
                              dataKey="budget"
                              stroke="#EF4444"
                              strokeWidth={2}
                              strokeDasharray="5 5"
                              dot={false}
                              name="Budget"
                            />
                          )}
                        </LineChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>

                  {/* Summary Stats */}
                  <div className="grid grid-cols-3 gap-4">
                    <Card className="bg-white border border-gray-200 shadow-sm">
                      <CardContent className="pt-4 pb-4 px-4">
                        <div className="text-sm text-gray-600 mb-1">Total Spending</div>
                        <div className="text-2xl font-bold text-gray-900">
                          {formatCurrency(periodSpending)}
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="bg-white border border-gray-200 shadow-sm">
                      <CardContent className="pt-4 pb-4 px-4">
                        <div className="text-sm text-gray-600 mb-1">Budget</div>
                        <div className="text-2xl font-bold text-blue-600">
                          {formatCurrency(totalBudget)}
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="bg-white border border-gray-200 shadow-sm">
                      <CardContent className="pt-4 pb-4 px-4">
                        <div className="text-sm text-gray-600 mb-1">Remaining</div>
                        <div className={`text-2xl font-bold ${(totalBudget - periodSpending) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {formatCurrency(totalBudget - periodSpending)}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12">
                  <Activity className="w-16 h-16 text-gray-300 mb-4" />
                  <p className="text-gray-500 text-lg font-medium">No data available</p>
                  <p className="text-gray-400 text-sm mt-2">No spending data for the selected time period</p>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>,
        document.body
      )}
    </PageWrapper>
  );
}

