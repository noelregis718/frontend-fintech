import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { DonutChart } from '../components/ui/donut-chart';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid, Legend, BarChart, Bar } from 'recharts';
import { CircularProgressbarWithChildren } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';
import { AnimatedCircularProgressBar } from '../components/ui/animated-circular-progress-bar';
import { PieChart, Pie, Cell, LabelList } from 'recharts';
import { Chart as PieChartContainer, ChartTooltip as PieChartTooltip, ChartTooltipContent as PieChartTooltipContent, ChartLegend, ChartLegendContent } from '../components/ui/pie-chart';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '../components/ui/line-chart';
import { useAuth } from '../services/auth/AuthContext';
import { useFinancialDataContext } from '../contexts/FinancialDataContext';
import { useBudget } from '../hooks/useBudget';
import { BudgetService } from '../services/api/budgetService';
import { BudgetAdjustmentModal } from '../components/budget/BudgetAdjustmentModal';
import BudgetTopRow from '../components/budget/BudgetTopRow';
import PageWrapper from '../components/layout/PageWrapper';
import BasicDatePicker from '../components/ui/calendar-1';
import { toast } from 'react-hot-toast';
import {
  getTransactionAmountAbs,
  isDebitTransaction,
  isTransferTransaction,
  isCreditTransaction
} from '../utils/transactionClassification';
import { format } from 'date-fns';
import { createPortal } from 'react-dom';
import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';
import { Badge } from '../components/ui/badge';
import { DatePicker, parseDate } from '@ark-ui/react/date-picker';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { useGoals } from '../hooks/useGoals';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import DatePickerComponent from '../components/ui/datePicker';
import { SavingsGoalService } from '../services/api/savingsGoalService';
import { AnimatePresence } from 'framer-motion';
import { CheckCircle, DollarSign, AlertTriangle, Plane, GraduationCap, Umbrella } from 'lucide-react';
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
  X,
  Plus,
  Lock,
  Home,
  ShoppingBag,
  Star,
  Ticket,
  Laptop,
  List,
  ArrowRight
} from 'lucide-react';

export default function BudgetDashboard() {
  const { user } = useAuth();
  const { transactions } = useFinancialDataContext();
  const { budget, categories, loading: budgetLoading, fetchBudget, saveBudget, updateBudget } = useBudget({ autoFetch: true });
  const { goals } = useGoals({}, true);
  
  const [timePeriod, setTimePeriod] = useState('day');
  const [categorySpending, setCategorySpending] = useState([]);
  const [loadingSpending, setLoadingSpending] = useState(false);
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [showGraphModal, setShowGraphModal] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showPriorityDropdown, setShowPriorityDropdown] = useState(false);
  const [goalFormData, setGoalFormData] = useState({
    title: "",
    description: "",
    target_amount: "",
    target_date: "",
    monthly_contribution: "",
    category: "other",
    priority: "medium"
  });
  const [goalFormError, setGoalFormError] = useState('');

  const goalCategories = [
    { value: "emergency", label: "Emergency Fund", icon: AlertTriangle, iconColor: "text-red-500" },
    { value: "general", label: "General Savings", icon: DollarSign, iconColor: "text-yellow-600" },
    { value: "vacation", label: "Vacation", icon: Plane, iconColor: "text-blue-500" },
    { value: "house", label: "Home Down Payment", icon: Home, iconColor: "text-green-600" },
    { value: "car", label: "Car Purchase", icon: Car, iconColor: "text-orange-500" },
    { value: "education", label: "Education", icon: GraduationCap, iconColor: "text-purple-500" },
    { value: "retirement", label: "Retirement", icon: Umbrella, iconColor: "text-pink-500" },
    { value: "other", label: "Other", icon: DollarSign, iconColor: "text-gray-500" }
  ];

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

  // Handle goal form submission
  const handleGoalSubmit = async (e) => {
    e.preventDefault();
    setGoalFormError('');
    
    if (!goalFormData.title || !goalFormData.target_amount || !goalFormData.monthly_contribution) {
      setGoalFormError('Please fill in all required fields');
      return;
    }

    try {
      const goalData = {
        title: goalFormData.title,
        description: goalFormData.description || '',
        target_amount: parseFloat(goalFormData.target_amount),
        target_date: goalFormData.target_date || null,
        monthly_contribution: parseFloat(goalFormData.monthly_contribution),
        category: goalFormData.category,
        priority: goalFormData.priority,
        is_active: true
      };

      const response = await SavingsGoalService.createGoal(goalData);
      
      if (response?.data?.success || response?.data) {
        toast.success('Goal created successfully!');
        setShowGoalForm(false);
        setGoalFormData({
          title: "",
          description: "",
          target_amount: "",
          target_date: "",
          monthly_contribution: "",
          category: "other",
          priority: "medium"
        });
        // Refresh goals if needed
        if (window.location.pathname.includes('/goals')) {
          window.location.reload();
        }
      } else {
        throw new Error('Failed to create goal');
      }
    } catch (error) {
      console.error('Error creating goal:', error);
      setGoalFormError(error?.response?.data?.message || 'Failed to create goal. Please try again.');
      toast.error('Failed to create goal. Please try again.');
    }
  };

  const resetGoalForm = () => {
    setGoalFormData({
      title: "",
      description: "",
      target_amount: "",
      target_date: "",
      monthly_contribution: "",
      category: "other",
      priority: "medium"
    });
    setGoalFormError('');
    setShowGoalForm(false);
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

  // Handle category added - refresh categories
  const handleCategoryAdded = async () => {
    try {
      // Refresh budget data which includes categories
      if (fetchBudget) {
        await fetchBudget();
      }
      // Refresh the entire page after adding category
      window.location.reload();
    } catch (error) {
      console.error('Failed to refresh categories:', error);
      // Still refresh the page even if there's an error
      window.location.reload();
    }
  };

  // Handle category deleted - refresh page
  const handleCategoryDeleted = async () => {
    try {
      // Refresh budget data which includes categories
      if (fetchBudget) {
        await fetchBudget();
      }
      // Refresh the entire page after deleting category
      window.location.reload();
    } catch (error) {
      console.error('Failed to refresh categories:', error);
      // Still refresh the page even if there's an error
      window.location.reload();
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

  // Pie chart data and config for Monthly Budget Overview
  const monthlyBudgetPieChartData = useMemo(() => {
    const colors = ['#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#6366F1', '#EF4444', '#14B8A6'];
    
    if (!donutChartData || donutChartData.length === 0) {
      // Return default data if no backend data
      return [
        { category: "Housing", amount: 1200, fill: colors[0], color: colors[0] },
        { category: "Saving", amount: 800, fill: colors[1], color: colors[1] },
        { category: "Other", amount: 600, fill: colors[2], color: colors[2] },
        { category: "Stealth", amount: 400, fill: colors[3], color: colors[3] },
        { category: "Nenisith", amount: 300, fill: colors[4], color: colors[4] },
      ];
    }
    
    // Convert donutChartData to pie chart format
    return donutChartData.map((item, index) => ({
      category: item.label,
      amount: item.value,
      fill: item.color || colors[index % colors.length],
      color: item.color || colors[index % colors.length]
    }));
  }, [donutChartData]);

  const monthlyBudgetPieChartConfig = useMemo(() => {
    const config = {
      amount: {
        label: "Amount",
      },
    };
    
    // Add config for each category
    monthlyBudgetPieChartData.forEach((item) => {
      const key = item.category.toLowerCase().replace(/\s+/g, '-');
      config[key] = {
        label: item.category,
        color: item.color,
      };
    });
    
    return config;
  }, [monthlyBudgetPieChartData]);

  // Calculate days worked through the month
  const daysWorked = useMemo(() => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const daysPassed = Math.floor((now - startOfMonth) / (1000 * 60 * 60 * 24)) + 1;
    const totalDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return { days: daysPassed, total: totalDays, percentage: (daysPassed / totalDays) * 100 };
  }, []);

  // Calculate spending vs income data for chart
  const spendingVsIncomeData = useMemo(() => {
    const months = [];
    const now = new Date();
    const allValues = [];
    
    // First pass: collect all income and spending values
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthTransactions = Array.isArray(transactions) ? transactions.filter(tx => {
        const txDate = new Date(tx.date || tx.createdAt);
        return txDate.getMonth() === date.getMonth() && txDate.getFullYear() === date.getFullYear();
      }) : [];
      
      const income = monthTransactions.reduce((sum, tx) => {
        if (isTransferTransaction(tx)) return sum;
        if (isCreditTransaction(tx)) return sum + getTransactionAmountAbs(tx);
        return sum;
      }, 0);
      
      const spending = monthTransactions.reduce((sum, tx) => {
        if (isTransferTransaction(tx)) return sum;
        if (isDebitTransaction(tx)) return sum + getTransactionAmountAbs(tx);
        return sum;
      }, 0);
      
      allValues.push(income, spending);
    }
    
    // Find the maximum value across all months
    const maxValue = allValues.length > 0 ? Math.max(...allValues) : 1;
    
    // Second pass: calculate percentages relative to max value (scaled to 50% max)
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthTransactions = Array.isArray(transactions) ? transactions.filter(tx => {
        const txDate = new Date(tx.date || tx.createdAt);
        return txDate.getMonth() === date.getMonth() && txDate.getFullYear() === date.getFullYear();
      }) : [];
      
      const income = monthTransactions.reduce((sum, tx) => {
        if (isTransferTransaction(tx)) return sum;
        if (isCreditTransaction(tx)) return sum + getTransactionAmountAbs(tx);
        return sum;
      }, 0);
      
      const spending = monthTransactions.reduce((sum, tx) => {
        if (isTransferTransaction(tx)) return sum;
        if (isDebitTransaction(tx)) return sum + getTransactionAmountAbs(tx);
        return sum;
      }, 0);
      
      // Calculate percentages (0-50% range)
      const incomePercent = maxValue > 0 ? (income / maxValue) * 50 : 0;
      const spendingPercent = maxValue > 0 ? (spending / maxValue) * 50 : 0;
      
      months.push({
        name: format(date, 'MMM d'),
        income: Math.round(incomePercent * 10) / 10, // Round to 1 decimal
        spending: Math.round(spendingPercent * 10) / 10
      });
    }
    return months;
  }, [transactions]);

  // Category breakdown for budget categories list
  const categoryBreakdown = useMemo(() => {
    if (!categories || categories.length === 0) return [];
    
    const { start, end } = getDateRange;
    const filteredTransactions = transactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      return txDate >= start && txDate <= end;
    });

    const categorySpendingMap = new Map();
    filteredTransactions.forEach(tx => {
      if (isTransferTransaction(tx)) return;
      if (!isDebitTransaction(tx)) return;
      const amountAbs = getTransactionAmountAbs(tx);
      const txCategory = (tx.category || 'Uncategorized').toLowerCase();
      const currentSpent = categorySpendingMap.get(txCategory) || 0;
      categorySpendingMap.set(txCategory, currentSpent + amountAbs);
    });

    return categories.map(cat => {
      const categoryName = (cat.name || cat.category || 'Uncategorized').toLowerCase();
      const budgetAmount = parseFloat(cat.budgetAmount || cat.budget || cat.allocated || 0);
      const spentAmount = categorySpendingMap.get(categoryName) || 0;
      return {
        name: cat.name || cat.category || 'Uncategorized',
        amount: spentAmount,
        budget: budgetAmount
      };
    }).filter(cat => cat.budget > 0);
  }, [categories, transactions, getDateRange]);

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

  // Budget Categories Data for the new section
  const budgetCategoriesData = useMemo(() => {
    if (!categories || categories.length === 0) return { dashBudges: [], trakletCategories: [] };
    
    const { start, end } = getDateRange;
    const filteredTransactions = transactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      return txDate >= start && txDate <= end;
    });

    const categorySpendingMap = new Map();
    filteredTransactions.forEach(tx => {
      if (isTransferTransaction(tx)) return;
      if (!isDebitTransaction(tx)) return;
      const amountAbs = getTransactionAmountAbs(tx);
      const txCategory = (tx.category || 'Uncategorized').toLowerCase();
      const currentSpent = categorySpendingMap.get(txCategory) || 0;
      categorySpendingMap.set(txCategory, currentSpent + amountAbs);
    });

    // Get icon based on category name
    const getCategoryIcon = (categoryName) => {
      const name = categoryName.toLowerCase();
      if (name.includes('food') || name.includes('grocer') || name.includes('dining')) return Home;
      if (name.includes('shopping') || name.includes('retail')) return ShoppingBag;
      if (name.includes('entertainment') || name.includes('entertain')) return Star;
      if (name.includes('laptop') || name.includes('computer') || name.includes('tech')) return Laptop;
      return Utensils;
    };

    const allCategories = categories
      .map(cat => {
        const categoryName = (cat.name || cat.category || 'Uncategorized').toLowerCase();
        const budgetAmount = parseFloat(cat.budgetAmount || cat.budget || cat.allocated || 0);
        const spentAmount = categorySpendingMap.get(categoryName) || 0;
        const percentage = budgetAmount > 0 ? Math.min((spentAmount / budgetAmount) * 100, 100) : 0;
        
        return {
          name: cat.name || cat.category || 'Uncategorized',
          spent: spentAmount,
          budget: budgetAmount,
          percentage: Math.round(percentage),
          icon: getCategoryIcon(categoryName),
          categoryType: cat.categoryType || 'smart',
          originalCategory: cat
        };
      })
      .filter(cat => cat.budget > 0)
      .sort((a, b) => b.spent - a.spent);

    // Distribute categories evenly between left and right, alternating
    // Show only first 4 categories initially (2 on left, 2 on right)
    const dashBudges = [];
    const trakletCategories = [];
    
    allCategories.forEach((cat, index) => {
      if (index % 2 === 0) {
        // Even indices go to left (Dash Budges)
        dashBudges.push(cat);
      } else {
        // Odd indices go to right (Traklet Categories)
        trakletCategories.push(cat);
      }
    });

    const totalCategories = dashBudges.length + trakletCategories.length;
    
    // Limit display to first 4 categories (2 on each side)
    const displayDashBudges = dashBudges.slice(0, 2);
    const displayTrakletCategories = trakletCategories.slice(0, 2);
    
    return { 
      dashBudges: displayDashBudges, 
      trakletCategories: displayTrakletCategories, 
      totalCategories,
      allDashBudges: dashBudges,
      allTrakletCategories: trakletCategories
    };
  }, [categories, transactions, getDateRange]);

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
    <PageWrapper
      wrapperClassName="overflow-auto"
      contentClassName="space-y-6 w-full max-w-[1800px] px-4"
    >
      {/* Header Section - Single Row */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-6"
      >
        <div className="relative flex flex-row items-center justify-between gap-6 px-6 py-5 border border-gray-300 rounded-[24px] overflow-hidden">
          {/* Shiny effect overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />
          
          {/* Left Section - Budget Details */}
          <div>
            <h1 className="text-2xl font-medium text-gray-700 tracking-tight">BUDGET DETAILS</h1>
            <p className="text-lg text-gray-500 mt-1">{format(selectedMonth, 'MMMM yyyy').toUpperCase()}</p>
              </div>
              
          {/* Middle Section - Sush Days and Date Selector */}
          <div className="flex items-center gap-4">
            <div className="flex flex-col">
              <div className="text-sm font-medium text-gray-500">Sush Days</div>
              <div className="text-lg font-medium text-gray-700">SUM DAYS {daysWorked.total}</div>
              </div>
              <div className="relative flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 bg-white overflow-hidden">
                {/* Shiny effect overlay */}
                <div className="absolute inset-0 bg-gradient-to-b from-white/30 via-transparent to-transparent rounded-lg pointer-events-none" />
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent rounded-lg pointer-events-none" />
                <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/50 to-transparent pointer-events-none" />
                
                <span className="relative z-10 text-sm font-medium text-gray-700">
                  {format(selectedMonth, 'MMMM yyyy').toUpperCase()}
                </span>
                <Button
                  size="sm"
                  className="relative z-10 w-8 h-8 p-0 bg-gray-500 hover:bg-gray-600 text-white rounded-lg"
                  onClick={() => setShowBudgetModal(true)}
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
          </div>

          {/* Right Section - User Greeting Card */}
          <div className="relative rounded-xl border border-gray-200 bg-white overflow-hidden">
            {/* Shiny effect overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/30 via-transparent to-transparent rounded-xl pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent rounded-xl pointer-events-none" />
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/50 to-transparent pointer-events-none" />
            
            <div className="relative z-10 flex items-center gap-3 px-4 py-3">
              {/* Padlock Icon */}
              <div className="w-9 h-9 rounded-full bg-gray-400 flex items-center justify-center flex-shrink-0">
                <Lock className="w-5 h-5 text-white" />
                </div>

              {/* User Greeting Text */}
              <div className="flex flex-col">
                <div className="text-sm font-semibold text-gray-600">Hi {user?.firstName || user?.name || 'Kerry'}!</div>
                <div className="text-xs font-semibold text-gray-500 uppercase">YOU ARE AN INSIGHTFUL SAVER</div>
                  </div>

              {/* User Avatar */}
              <div className="w-10 h-10 rounded-full bg-gray-400 border border-gray-300 flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                {(user?.firstName || user?.name || 'K')[0].toUpperCase()}
                    </div>
                  </div>
                </div>
        </div>
      </motion.div>

      {/* Top Row Cards */}
      <div className="grid grid-cols-1 md:grid-cols-10 gap-x-2 gap-y-0 mb-0" style={{ gridAutoRows: 'min-content', alignItems: 'start', gridTemplateRows: 'min-content min-content' }}>
        {/* Merged Available Budget and Progress/Trend Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="relative rounded-[24px] overflow-hidden border border-gray-300 md:col-span-5 mb-0"
        >
          {/* Shiny effect overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />
          
          <Card className="relative z-10 bg-transparent border-0 shadow-none h-auto">
            <CardContent className="px-4 pt-4 pb-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2 items-start">
                {/* SVAILABLE Section */}
                <div className="border border-gray-200 rounded-lg p-2 bg-white/50">
                  <div className="text-[10px] font-medium text-gray-500 uppercase mb-0.5">SVAILABLE</div>
                  <div className="flex items-baseline gap-1.5 mb-0.5">
                    <div className="text-xl font-bold text-gray-900">
                      {formatCurrency(totalBudget || 4500)}
                    </div>
                    <div className="text-[10px] font-medium text-gray-500 uppercase">PLANNED</div>
                  </div>
                  <div className="text-[10px] font-medium text-gray-500 uppercase">AVAILABLE</div>
                </div>

                {/* YOU ARE Section */}
                <div>
                  <div className="text-[10px] font-medium text-gray-700 uppercase mb-0.5">YOU ARE</div>
                  <div className="text-2xl font-bold text-purple-700 mb-0.5">{Math.round(daysWorked.percentage)}%</div>
                  <div className="text-[10px] text-gray-700">
                    days (WWFITED
                  </div>
                  <div className="text-[10px] text-gray-700">
                    through ths month
                  </div>
                </div>

                {/* TREND ON TRACK Section */}
                <div className="flex flex-col items-end">
                  <div className="text-[10px] font-medium text-gray-700 uppercase mb-0.5">TREND: ON TRACK</div>
                  <div className="flex items-center gap-0">
                    <div className="px-2 py-1 bg-purple-600 rounded-l-lg">
                      <span className="text-[10px] font-semibold text-white">$150</span>
                    </div>
                    <div className="px-2 py-1 bg-purple-600 rounded-r-lg">
                      <span className="text-[10px] font-semibold text-white">+500</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Budget Categories Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="relative rounded-[24px] overflow-hidden border border-gray-300 md:col-span-5 md:col-start-6 md:row-start-1 md:self-start"
          style={{ minHeight: 'auto', height: 'auto', maxHeight: 'none' }}
        >
          {/* Shiny effect overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />
          
          <Card className="relative z-10 bg-transparent border-0 shadow-none h-auto">
            <CardContent className="p-6 flex flex-col" style={{ height: '100%' }}>
              {/* Header */}
              <div className="flex items-center justify-between mb-6 flex-shrink-0">
                <div className="text-2xl font-medium text-gray-700 tracking-tight">Budget Categories</div>
                <div className="flex items-center gap-2">
                  <button className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-xs font-medium text-gray-700">
                    $0
                  </button>
                  <button className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-xs font-medium text-gray-700">
                    +500
                  </button>
                </div>
              </div>

              {/* Two Column Layout - Show max 4 categories (2 per column), rest accessible via scroll */}
              <div 
                className={`grid grid-cols-2 gap-4 budget-categories-scroll`}
                style={{
                  maxHeight: budgetCategoriesData.totalCategories > 4 ? '380px' : 'auto',
                  overflowY: budgetCategoriesData.totalCategories > 4 ? 'scroll' : 'visible',
                  overflowX: 'hidden',
                  scrollbarWidth: 'thin',
                  scrollbarColor: '#8B5CF6 #F3F4F6',
                  paddingRight: budgetCategoriesData.totalCategories > 4 ? '8px' : '0'
                }}
              >
                {/* Left Column - Dasht Budges */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 mb-4">
                    <button className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-xs font-medium text-gray-700 flex items-center gap-2">
                      Dasht Budges
                      <Calendar className="w-3 h-3" />
                    </button>
                  </div>
                  
                  {budgetCategoriesData.allDashBudges && budgetCategoriesData.allDashBudges.length > 0 ? (
                    budgetCategoriesData.allDashBudges.map((cat, index) => {
                      const Icon = cat.icon;
                      const spentFormatted = formatCurrency(cat.spent);
                      const budgetFormatted = cat.budget > 0 ? formatCurrency(cat.budget) : '$0';
                      const percentageText = cat.budget > 0 ? Math.round((cat.spent / cat.budget) * 100) : 0;
                      const isDiscretionary = cat.categoryType === 'discretionary';
                      const remaining = cat.budget - cat.spent;
                      
                      return (
                        <div key={index} className="bg-white/50 rounded-lg p-3 border border-gray-200">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <Icon className="w-4 h-4 text-blue-400" />
                              <span className="text-sm font-medium text-gray-700">{cat.name}</span>
                              {isDiscretionary ? (
                                <span className="text-[10px] px-1.5 py-0.5 bg-purple-100 text-purple-700 rounded">Discretionary</span>
                              ) : (
                                <span className="text-[10px] px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded">Smart</span>
                              )}
                            </div>
                            <span className="text-xs font-semibold text-gray-900">{cat.percentage}%</span>
                          </div>
                          <div className="text-xs font-semibold text-gray-900 mb-1">
                            {spentFormatted} / {budgetFormatted} ({percentageText}%)
                          </div>
                          <Progress value={cat.percentage} className="h-1.5" />
                        </div>
                      );
                    })
                  ) : (
                    (!budgetCategoriesData.allDashBudges || budgetCategoriesData.allDashBudges.length === 0) && (!budgetCategoriesData.allTrakletCategories || budgetCategoriesData.allTrakletCategories.length === 0) && (
                      <div className="text-xs text-gray-500 p-3">No budget categories</div>
                    )
                  )}
                </div>

                {/* Right Column - Tralket Categories */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 mb-4">
                    <List className="w-3 h-3 text-gray-600" />
                    <button className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-xs font-medium text-gray-700 flex items-center gap-2">
                      Tralket Categories
                      <Calendar className="w-3 h-3" />
                    </button>
                  </div>
                  
                  {budgetCategoriesData.allTrakletCategories && budgetCategoriesData.allTrakletCategories.length > 0 ? (
                    budgetCategoriesData.allTrakletCategories.map((cat, index) => {
                      const Icon = cat.icon;
                      const spentFormatted = formatCurrency(cat.spent);
                      const spentAmount = cat.spent.toFixed(2);
                      const budgetFormatted = cat.budget > 0 ? formatCurrency(cat.budget) : '$0';
                      const percentageText = cat.budget > 0 ? Math.round((cat.spent / cat.budget) * 100) : 0;
                      const isLaptop = cat.name.toLowerCase().includes('laptop') || cat.name.toLowerCase().includes('computer');
                      const isDiscretionary = cat.categoryType === 'discretionary';
                      const remaining = cat.budget - cat.spent;
                      
                      return (
                        <div key={index} className="bg-white/50 rounded-lg p-3 border border-gray-200">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              {isLaptop ? (
                                <>
                                  <Laptop className="w-4 h-4 text-purple-600" />
                                  <div className="flex flex-col">
                                    <span className="text-sm font-medium text-gray-700">{cat.name}</span>
                                    <span className="text-xs text-gray-500">Sed Lapito</span>
                                  </div>
                                </>
                              ) : (
                                <>
                                  <Icon className="w-4 h-4 text-purple-600" />
                                  <span className="text-sm font-medium text-gray-700">{cat.name}</span>
                                  {isDiscretionary ? (
                                    <span className="text-[10px] px-1.5 py-0.5 bg-purple-100 text-purple-700 rounded">Discretionary</span>
                                  ) : (
                                    <span className="text-[10px] px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded">Smart</span>
                                  )}
                                </>
                              )}
                            </div>
                            <span className="text-xs font-semibold text-gray-900">{cat.percentage}%</span>
                          </div>
                          {isLaptop ? (
                            <>
                              <div className="flex items-center justify-between mb-2">
                                <Button 
                                  size="sm" 
                                  className="bg-purple-600 hover:bg-purple-700 text-white text-xs px-2 py-1 h-auto"
                                  onClick={() => setShowGoalForm(true)}
                                >
                                  + Set Goal
                                </Button>
                              </div>
                              <div className="flex items-center gap-2">
                                <Progress value={cat.percentage} className="h-1.5 flex-1" />
                                <div className="flex items-center gap-1">
                                  <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                                  <span className="text-xs text-gray-600">Viet</span>
                                  <ArrowRight className="w-3 h-3 text-gray-600" />
                                </div>
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="text-xs font-semibold text-gray-900 mb-1">
                                {spentFormatted} / {budgetFormatted} ({percentageText}%)
                              </div>
                              <div className="flex items-center justify-between">
                                <Progress value={cat.percentage} className="h-1.5 flex-1" />
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })
                  ) : null}
                </div>
              </div>

              {/* Create a New Budget Button */}
              <div className="flex justify-end mt-6">
                <Button 
                  className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 flex items-center gap-2"
                  onClick={() => setShowBudgetModal(true)}
                >
                  <Plus className="w-4 h-4" />
                  Create a New Budget
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Financial Habits Card - Below Budget Categories */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.8 }}
          className="relative rounded-[24px] overflow-hidden border border-gray-300 md:col-span-5 md:col-start-6 md:row-start-2 md:self-start"
          style={{ 
            marginTop: '2.5rem', 
            marginLeft: '-11rem',
            position: 'relative',
            top: 0,
            transform: 'translateY(0)'
          }}
        >
          {/* Shiny effect overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />
          
          <Card className="relative z-10 bg-transparent border-0 shadow-none h-auto">
            <CardHeader className="flex flex-row items-center justify-between pb-1">
              <CardTitle className="text-2xl font-medium text-gray-700 tracking-tight">Financial Habits</CardTitle>
              <Button size="sm" variant="outline" className="text-xs">
                + Create New Category
              </Button>
            </CardHeader>
            <CardContent className="space-y-2 pt-2" style={{ maxHeight: '300px', overflowY: 'auto' }}>
              <div className="text-base font-semibold text-gray-600">Current</div>
              <div className="flex items-start gap-8">
                <div className="w-24 h-24 flex-shrink-0">
                  <CircularProgressbarWithChildren
                    value={65}
                    styles={{
                      path: { stroke: '#8b5cf6' },
                      trail: { stroke: '#e5e7eb' }
                    }}
                  >
                    <div className="text-center">
                      <div className="text-xs font-semibold text-gray-900">$14.60</div>
                      <div className="text-xs text-gray-500">of $901</div>
                      <div className="text-xs text-gray-600 mt-0.5">Toewe 22</div>
                    </div>
                  </CircularProgressbarWithChildren>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-gray-900 mb-0.5">LATE NIGHTS &gt; DELIVERY &gt; $11.2MO</div>
                  <div className="flex items-start gap-0 mb-0.5">
                    <div className="flex-1">
                      <div className="text-xs text-gray-600 mb-0.5">Cashflow Insights &amp; Actions</div>
                      <Button className="bg-purple-600 hover:bg-purple-700 text-white text-xs px-2 py-0.5 h-auto whitespace-nowrap mb-0.5">
                        AI Suggestion #: Reduce by 20%
                      </Button>
                      <div className="mt-0.5">
                        <div className="text-xs font-semibold text-gray-600 mb-0.5">BEST ACTION</div>
                        <div className="text-sm font-medium text-gray-900">Investing Goal</div>
                      </div>
                    </div>
                    {/* Calendar - Beside Cashflow section */}
                    <div className="flex-shrink-0 -mt-2 -ml-4">
                      <DatePicker.Root
                        inline
                        defaultValue={[parseDate(new Date())]}
                        timeZone={Intl.DateTimeFormat().resolvedOptions().timeZone}
                      >
                        <DatePicker.Content className="bg-transparent border-0 shadow-none rounded-[20px] pt-1.5 pr-1.5 pb-1.5 pl-0 w-auto -ml-4">
                          <DatePicker.View view="day">
                            <DatePicker.Context>
                              {(api) => (
                                <>
                                  <DatePicker.ViewControl className="flex items-center justify-between mb-1">
                                    <DatePicker.PrevTrigger className="p-0.5 hover:bg-purple-50 rounded-md transition-colors text-slate-700">
                                      <ChevronLeftIcon className="w-3 h-3" />
                                    </DatePicker.PrevTrigger>
                                    <DatePicker.ViewTrigger className="text-xs font-medium text-slate-800 hover:bg-purple-50 px-2 py-0.5 rounded-md transition-colors">
                                      <DatePicker.RangeText />
                                    </DatePicker.ViewTrigger>
                                    <DatePicker.NextTrigger className="p-0.5 hover:bg-purple-50 rounded-md transition-colors text-slate-700">
                                      <ChevronRightIcon className="w-3 h-3" />
                                    </DatePicker.NextTrigger>
                                  </DatePicker.ViewControl>
                                  <DatePicker.Table className="w-full border-separate border-spacing-y-0.5">
                                    <DatePicker.TableHead>
                                      <DatePicker.TableRow>
                                        {api.weekDays.map((weekDay, id) => (
                                          <DatePicker.TableHeader
                                            key={id}
                                            className="text-[10px] font-medium text-slate-600 h-5 text-center"
                                          >
                                            {weekDay.narrow}
                                          </DatePicker.TableHeader>
                                        ))}
                                      </DatePicker.TableRow>
                                    </DatePicker.TableHead>
                                    <DatePicker.TableBody>
                                      {api.weeks.map((week, id) => (
                                        <DatePicker.TableRow key={id}>
                                          {week.map((day, id) => {
                                            let isCurrentMonth = true;
                                            if (day) {
                                              if (day.outsideRange !== undefined) {
                                                isCurrentMonth = !day.outsideRange;
                                              } else if (day.value) {
                                                try {
                                                  let dayDate = null;
                                                  if (day.value instanceof Date) {
                                                    dayDate = day.value;
                                                  } else if (day.value.year !== undefined && day.value.month !== undefined && day.value.day !== undefined) {
                                                    dayDate = new Date(day.value.year, day.value.month - 1, day.value.day);
                                                  } else if (typeof day.value === 'string') {
                                                    dayDate = new Date(day.value);
                                                  }
                                                  const viewDate = api.focusedValue || api.visibleRange?.start || new Date();
                                                  let currentViewDate = null;
                                                  if (viewDate instanceof Date) {
                                                    currentViewDate = viewDate;
                                                  } else if (viewDate.year !== undefined && viewDate.month !== undefined) {
                                                    currentViewDate = new Date(viewDate.year, viewDate.month - 1, 1);
                                                  } else {
                                                    currentViewDate = new Date(viewDate);
                                                  }
                                                  if (dayDate && currentViewDate && !isNaN(dayDate.getTime()) && !isNaN(currentViewDate.getTime())) {
                                                    const dayMonth = dayDate.getMonth();
                                                    const dayYear = dayDate.getFullYear();
                                                    const viewMonth = currentViewDate.getMonth();
                                                    const viewYear = currentViewDate.getFullYear();
                                                    isCurrentMonth = dayMonth === viewMonth && dayYear === viewYear;
                                                  }
                                                } catch (e) {
                                                  isCurrentMonth = true;
                                                }
                                              }
                                            }
                                            return (
                                              <DatePicker.TableCell
                                                key={id}
                                                value={day}
                                                className="p-0"
                                              >
                                                {day && isCurrentMonth ? (
                                                  <DatePicker.TableCellTrigger
                                                    className="relative w-full h-6 text-[10px] text-slate-800 hover:bg-purple-50 transition-colors cursor-pointer data-selected:bg-purple-600 data-selected:text-white rounded-lg flex items-center justify-center font-medium data-today:after:content-[''] data-today:after:absolute data-today:after:bottom-0.5 data-today:after:w-1 data-today:after:h-1 data-today:after:bg-slate-800 data-today:after:rounded-full data-selected:data-today:after:bg-white"
                                                  >
                                                    {day.day}
                                                  </DatePicker.TableCellTrigger>
                                                ) : (
                                                  <div className="relative w-full h-6 flex items-center justify-center">
                                                  </div>
                                                )}
                                              </DatePicker.TableCell>
                                            );
                                          })}
                                        </DatePicker.TableRow>
                                      ))}
                                    </DatePicker.TableBody>
                                  </DatePicker.Table>
                                </>
                              )}
                            </DatePicker.Context>
                          </DatePicker.View>
                        </DatePicker.Content>
                      </DatePicker.Root>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Monthly Budget Overview - Below SVAILABLE, aligned with its position */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="relative md:col-span-5 md:col-start-1 md:row-start-2 md:self-start"
          style={{
            marginTop: '-16rem',
            position: 'relative',
            top: 0,
            transform: 'translateY(0)'
          }}
        >
          {/* SVG definitions for rounded L-shape clipPath */}
          <svg width="0" height="0" style={{ position: 'absolute' }}>
            <defs>
              <clipPath id="roundedLShape" clipPathUnits="objectBoundingBox">
                <path d="M 0.024,0 L 0.976,0 Q 1,0 1,0.024 L 1,0.426 Q 1,0.45 0.988,0.45 L 0.888,0.45 Q 0.88,0.45 0.88,0.462 L 0.88,0.976 Q 0.88,1 0.856,1 L 0.024,1 Q 0,1 0,0.976 L 0,0.024 Q 0,0 0.024,0 Z" />
              </clipPath>
            </defs>
          </svg>
          
          {/* L-shaped border segments with rounded outer corners */}
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gray-300 rounded-t-[24px]" />
          <div className="absolute top-0 bottom-0 left-0 w-[1px] bg-gray-300 rounded-l-[24px]" />
          <div className="absolute bottom-0 left-0 bg-gray-300 rounded-bl-[24px]" style={{ width: 'calc(100% - 200px)', height: '1px' }} />
          <div className="absolute top-0 right-0 bg-gray-300 rounded-tr-[24px]" style={{ width: '1px', height: '45%' }} />
          <div className="absolute bg-gray-300" style={{ top: '45%', right: '0', width: '200px', height: '1px' }} />
          <div className="absolute bg-gray-300" style={{ top: '45%', right: '200px', width: '1px', bottom: '0' }} />
          
          {/* Content container with rounded L-shape clipPath */}
          <div 
            className="relative rounded-[24px] overflow-hidden"
            style={{
              clipPath: 'url(#roundedLShape)'
            }}
          >
            {/* Shiny effect overlay - matching Budget Details style */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

          <Card className="relative z-10 bg-transparent border-0 shadow-none h-full">
            <CardHeader className="pb-3">
              <CardTitle className="text-2xl font-medium text-gray-700 tracking-tight">MONTHLY BUDGET OVERVIEW</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-0">
              {/* L-shaped layout: Top row with Pie Chart + Todailo, Bottom row with Spending vs Income only on left */}
              <div className="grid grid-cols-[1fr_200px] grid-rows-[auto_auto] gap-6">
                {/* Top Left: Pie Chart with Categories */}
                <div className="flex items-start gap-4">
                  {/* Pie Chart */}
                  <div className="flex-shrink-0">
                    <PieChartContainer 
                      config={monthlyBudgetPieChartConfig} 
                      className="aspect-square max-h-[180px] w-[180px]"
                    >
                      <PieChart>
                        <PieChartTooltip 
                          cursor={false} 
                          content={<PieChartTooltipContent hideLabel />} 
                        />
                        <Pie 
                          data={monthlyBudgetPieChartData} 
                          dataKey="amount" 
                          nameKey="category"
                          cx="50%"
                          cy="50%"
                          outerRadius={70}
                          label={false}
                        >
                          {monthlyBudgetPieChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                      </PieChart>
                    </PieChartContainer>
                  </div>
                  
                  {/* Category names beside the chart */}
                  <div className="flex-1 space-y-1.5 pt-2">
                    {monthlyBudgetPieChartData.map((item, index) => {
                      const categoryKey = item.category.toLowerCase().replace(/\s+/g, '-');
                      const itemConfig = monthlyBudgetPieChartConfig[categoryKey] || {};
                      
                      return (
                        <div
                          key={item.category}
                          className="flex items-center gap-2.5"
                        >
                          {/* Colored square/dot matching the chart segment */}
                          <div
                            className="w-3.5 h-3.5 rounded-sm flex-shrink-0"
                            style={{
                              backgroundColor: item.color,
                            }}
                          />
                          {/* Category name */}
                          <span className="text-lg font-medium text-gray-700">
                            {itemConfig.label || item.category}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                
                {/* Top Right: Todailo Cartegerited */}
                <div className="flex-shrink-0">
                  <div className="space-y-4">
                    <div className="text-2xl font-medium text-gray-700 tracking-tight">Todailo Cartegerited</div>
                    <Progress value={65} className="h-3" />
                    <Button 
                      className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm"
                      onClick={() => setShowGoalForm(true)}
                    >
                      Set Goal
                    </Button>
                  </div>
                </div>

                {/* Bottom Left: Spending vs Income Chart - Creates L-shape by only occupying left column */}
                <div className="col-span-1 mb-2">
                  <div className="text-2xl font-medium text-gray-700 tracking-tight mb-12">SPENDING VS. INCOME</div>
                  <div className="-mx-4 mt-2">
                    <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={spendingVsIncomeData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis 
                        dataKey="name" 
                        tick={{ fontSize: 10 }} 
                        stroke="#6b7280"
                      />
                      <YAxis 
                        tick={{ fontSize: 10 }} 
                        stroke="#6b7280"
                        tickFormatter={(v) => `${v}%`}
                        domain={[0, 50]}
                      />
                      <Tooltip 
                        contentStyle={{
                          backgroundColor: 'white',
                          border: '1px solid #e5e7eb',
                          borderRadius: '8px'
                        }}
                      />
                      <Bar dataKey="income" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="spending" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          </div>
        </motion.div>
      </div>

      {/* Budget Adjustment Modal */}
      <BudgetAdjustmentModal
        isOpen={showBudgetModal}
        onClose={() => setShowBudgetModal(false)}
        currentBudget={totalBudget}
        onSaveBudget={handleSaveBudget}
        onDeleteBudget={handleDeleteBudget}
        budgetId={budget?.id || null}
        onAddCategory={handleCategoryAdded}
        onDeleteCategory={handleCategoryDeleted}
      />

      {/* Goal Creation Form Modal */}
      {showGoalForm && typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
            onClick={resetGoalForm}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">Add New Goal</h2>
                <button
                  onClick={resetGoalForm}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              {goalFormError && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                  {goalFormError}
                </div>
              )}

              <form onSubmit={handleGoalSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <Label htmlFor="goal-title">Goal Title</Label>
                  <Input
                    id="goal-title"
                    value={goalFormData.title}
                    onChange={(e) => setGoalFormData({ ...goalFormData, title: e.target.value })}
                    placeholder="Emergency Fund"
                    required
                  />
                </div>
                <div className="relative">
                  <Label>Category</Label>
                  <button
                    type="button"
                    onClick={() => setShowCategoryDropdown(prev => !prev)}
                    className="w-full flex items-center justify-between h-10 px-3 py-2 text-sm bg-white border border-gray-200 rounded-md focus:outline-none focus:border-gray-400"
                  >
                    <span className="flex items-center gap-2">
                      {(() => {
                        const cat = goalCategories.find(c => c.value === goalFormData.category) || goalCategories[0];
                        const IconComp = cat.icon || DollarSign;
                        return <IconComp className={`w-4 h-4 ${cat.iconColor || 'text-gray-500'}`} />;
                      })()}
                      {goalCategories.find(c => c.value === goalFormData.category)?.label || 'Select category'}
                    </span>
                    <span className="text-gray-400">▼</span>
                  </button>
                  {showCategoryDropdown && (
                    <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg">
                      {goalCategories.map((cat) => (
                        <button
                          key={cat.value}
                          type="button"
                          onClick={() => { setGoalFormData({ ...goalFormData, category: cat.value }); setShowCategoryDropdown(false); }}
                          className={`w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-gray-50 ${goalFormData.category === cat.value ? 'bg-gray-50' : ''}`}
                        >
                          <span className="flex items-center gap-2">
                            {React.createElement(cat.icon || DollarSign, { className: `w-4 h-4 ${cat.iconColor || 'text-gray-500'}` })}
                            {cat.label}
                          </span>
                          {goalFormData.category === cat.value && (
                            <CheckCircle className="w-4 h-4 text-black" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <Label htmlFor="goal-target-amount">Target Amount</Label>
                  <Input
                    id="goal-target-amount"
                    type="number"
                    step="0.01"
                    value={goalFormData.target_amount}
                    onChange={(e) => setGoalFormData({ ...goalFormData, target_amount: e.target.value })}
                    placeholder="5000"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="goal-target-date">Target Date</Label>
                  <DatePickerComponent
                    value={goalFormData.target_date}
                    onChange={(val) => setGoalFormData({ ...goalFormData, target_date: val })}
                    placeholder="Select target date"
                    triggerClassName="w-full"
                  />
                </div>
                <div>
                  <Label htmlFor="goal-monthly-contribution">Monthly Contribution</Label>
                  <Input
                    id="goal-monthly-contribution"
                    type="number"
                    step="0.01"
                    value={goalFormData.monthly_contribution}
                    onChange={(e) => setGoalFormData({ ...goalFormData, monthly_contribution: e.target.value })}
                    placeholder="500"
                    required
                  />
                </div>
                <div className="relative">
                  <Label>Priority</Label>
                  <button
                    type="button"
                    onClick={() => setShowPriorityDropdown(prev => !prev)}
                    className="w-full flex items-center justify-between h-10 px-3 py-2 text-sm bg-white border border-gray-200 rounded-md focus:outline-none focus:border-gray-400"
                  >
                    <span className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${goalFormData.priority === 'high' ? 'bg-red-500' : goalFormData.priority === 'medium' ? 'bg-yellow-500' : 'bg-green-500'}`}></span>
                      {goalFormData.priority.charAt(0).toUpperCase() + goalFormData.priority.slice(1)}
                    </span>
                    <span className="text-gray-400">▼</span>
                  </button>
                  {showPriorityDropdown && (
                    <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg">
                      {['low','medium','high'].map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => { setGoalFormData({ ...goalFormData, priority: p }); setShowPriorityDropdown(false); }}
                          className={`w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-gray-50 ${goalFormData.priority === p ? 'bg-gray-50' : ''}`}
                        >
                          <span className="flex items-center gap-2">
                            <span className={`w-2.5 h-2.5 rounded-full ${p === 'high' ? 'bg-red-500' : p === 'medium' ? 'bg-yellow-500' : 'bg-green-500'}`}></span>
                            {p.charAt(0).toUpperCase() + p.slice(1)}
                          </span>
                          {goalFormData.priority === p && (
                            <CheckCircle className="w-4 h-4 text-black" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="goal-description">Description (Optional)</Label>
                  <textarea
                    id="goal-description"
                    value={goalFormData.description}
                    onChange={(e) => setGoalFormData({ ...goalFormData, description: e.target.value })}
                    placeholder="Add a description for your goal"
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:border-gray-400 resize-none"
                    rows={3}
                  />
                </div>
                <div className="md:col-span-2 flex gap-3 justify-end pt-4 border-t border-gray-200">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetGoalForm}
                    className="flex-1 md:flex-initial"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1 md:flex-initial bg-purple-600 hover:bg-purple-700 text-white"
                  >
                    Create Goal
                  </Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        </AnimatePresence>,
        document.body
      )}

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

