import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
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

import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';
import { Badge } from '../components/ui/badge';
import { DatePicker, parseDate } from '@ark-ui/react/date-picker';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { useGoals } from '../hooks/useGoals';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import DatePickerComponent from '../components/ui/datePicker';
import ModernDropdown from '../components/ui/modernDropdown';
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
  Sparkles,
  Lock,
  Home,
  ShoppingBag,
  Star,
  Ticket,
  Laptop,
  List,
  ArrowRight,
  Store,
  PieChart as PieChartIcon,
  ChevronDown,
  CheckSquare,
  Square,
  Trash2
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../components/ui/dialog';
import { TransactionService } from '../services/api/transactionService';
import { useBills } from '../hooks/useBills';
import { useReceipts } from '../hooks/useReceipts';
import { useTransactions } from '../hooks/useTransactions';

export default function BudgetDashboard() {
  const { user, isAuthenticated } = useAuth();
  const { transactions: contextTransactions } = useFinancialDataContext();
  const { budget, categories, loading: budgetLoading, fetchBudget, saveBudget, updateBudget } = useBudget({ autoFetch: true });
  const { goals } = useGoals({}, true);

  // Additional hooks for comprehensive data
  const { bills } = useBills({}, isAuthenticated);
  const { receipts } = useReceipts({}, isAuthenticated);
  const { transactions: hookTransactions } = useTransactions({ limit: 500 }, isAuthenticated);

  // Combine all transaction sources
  const allTransactions = useMemo(() => {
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

    const unique = combined.filter((tx, index, self) =>
      index === self.findIndex(t => t.id === tx.id)
    ).sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));

    return unique;
  }, [contextTransactions, hookTransactions, receipts]);

  const transactions = allTransactions;

  const [timePeriod, setTimePeriod] = useState('day');
  const [categorySpending, setCategorySpending] = useState([]);
  const [calendarWeekOffset, setCalendarWeekOffset] = useState(0);
  const [categorySpendingData, setCategorySpendingData] = useState(null);
  const [loadingSpending, setLoadingSpending] = useState(false);
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [showGraphModal, setShowGraphModal] = useState(false);
  const [showTopSpendingModal, setShowTopSpendingModal] = useState(false);
  const [showCategoryBreakdownModal, setShowCategoryBreakdownModal] = useState(false);
  const [showBudgetStatusModal, setShowBudgetStatusModal] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState(new Set());
  const [categoryHover, setCategoryHover] = useState(null);
  const [hoveredCategory, setHoveredCategory] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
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
  const [showAgendaModal, setShowAgendaModal] = useState(false);

  const [goalFormError, setGoalFormError] = useState('');
  const [isAIGenerating, setIsAIGenerating] = useState(false);
  const [aiRecommendations, setAiRecommendations] = useState(null);
  const [showAIModal, setShowAIModal] = useState(false);
  const [aiConfig, setAiConfig] = useState({
    method: 'ai-powered',
    lookbackDays: 90,
    autoCreate: false
  });
  const [agendaItems, setAgendaItems] = useState([
    { id: 1, text: "Review weekly budget", completed: false, date: new Date(), category: "Finance", amount: 0 },
    { id: 2, text: "Categorize new transactions", completed: false, date: new Date(), category: "Admin", amount: 0 }
  ]);
  const [newTodo, setNewTodo] = useState('');
  const [agendaForm, setAgendaForm] = useState({
    text: '',
    amount: '',
    category: 'General',
    date: format(new Date(), 'yyyy-MM-dd')
  });

  const toggleTodo = (id) => {
    setAgendaItems(items => items.map(item =>
      item.id === id ? { ...item, completed: !item.completed } : item
    ));
  };

  const deleteTodo = (id) => {
    setAgendaItems(items => items.filter(item => item.id !== id));
  };

  const addTodo = (e) => {
    if (e.key === 'Enter' && newTodo.trim()) {
      setAgendaItems([...agendaItems, {
        id: Date.now(),
        text: newTodo.trim(),
        completed: false,
        date: new Date(),
        category: "General",
        amount: 0
      }]);
      setNewTodo('');
    }
  };

  const addRichAgendaItem = () => {
    if (!agendaForm.text.trim()) return;
    const newItem = {
      id: Date.now(),
      text: agendaForm.text,
      amount: parseFloat(agendaForm.amount) || 0,
      category: agendaForm.category || 'General',
      date: new Date(agendaForm.date),
      completed: false
    };
    setAgendaItems(prev => [...prev, newItem]);
    setAgendaForm({
      text: '',
      amount: '',
      category: 'General',
      date: format(new Date(), 'yyyy-MM-dd')
    });
  };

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

  // Grouped Agenda Items for the Modal
  const groupedAgendaByDate = useMemo(() => {
    const startOfMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth(), 1);
    const endOfMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 0);
    startOfMonth.setHours(0, 0, 0, 0);
    endOfMonth.setHours(23, 59, 59, 999);

    // Filter by selected month
    const filtered = agendaItems.filter(item => {
      const itemDate = new Date(item.date);
      return itemDate >= startOfMonth && itemDate <= endOfMonth;
    });

    const grouped = {};
    filtered.forEach(item => {
      // Handle potential invalid dates safely
      let dateKey;
      try {
        dateKey = format(new Date(item.date), 'yyyy-MM-dd');
      } catch (e) {
        dateKey = format(new Date(), 'yyyy-MM-dd');
      }

      if (!grouped[dateKey]) grouped[dateKey] = [];
      grouped[dateKey].push(item);
    });

    return Object.keys(grouped).sort((a, b) => new Date(b) - new Date(a)).map(dateKey => ({
      date: dateKey,
      formattedDate: format(new Date(dateKey), 'MM/dd/yy'),
      items: grouped[dateKey]
    }));
  }, [agendaItems, selectedMonth]);

  // Grouped transactions reuse logic can be removed or kept if needed for other views, 
  // but for the modal we are switching to agenda. 
  // keeping it just in case:
  const groupedTransactionsByDate = useMemo(() => {
    const startOfMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth(), 1);
    const endOfMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 0);
    startOfMonth.setHours(0, 0, 0, 0);
    endOfMonth.setHours(23, 59, 59, 999);

    const filtered = (transactions || []).filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      return txDate >= startOfMonth && txDate <= endOfMonth && !isTransferTransaction(tx) && isDebitTransaction(tx);
    });

    const grouped = {};
    filtered.forEach(tx => {
      const dateKey = format(new Date(tx.date || tx.createdAt), 'yyyy-MM-dd');
      if (!grouped[dateKey]) grouped[dateKey] = [];
      grouped[dateKey].push({
        ...tx,
        amountAbs: getTransactionAmountAbs(tx)
      });
    });

    return Object.keys(grouped).sort((a, b) => new Date(b) - new Date(a)).map(dateKey => ({
      date: dateKey,
      formattedDate: format(new Date(dateKey), 'MM/dd/yy'),
      items: grouped[dateKey]
    }));
  }, [transactions, selectedMonth]);

  // Fetch budget on mount
  useEffect(() => {
    if (user?.id && fetchBudget) {
      fetchBudget();
    }
  }, [user?.id, fetchBudget]);

  const handleGenerateAIBudget = async () => {
    if (!user?.id) return;

    setIsAIGenerating(true);
    try {
      const response = await BudgetService.generateAIBudget(user.id, aiConfig);
      if (response.success) {
        setAiRecommendations(response.data);
        setShowAIModal(true);
        toast.success("AI budget recommendations generated!");
      } else {
        toast.error(response.error || "Failed to generate AI budget");
      }
    } catch (error) {
      console.error("Error generating AI budget:", error);
      toast.error("An error occurred while generating AI budget");
    } finally {
      setIsAIGenerating(false);
    }
  };

  // Get current date formatted
  const currentDate = useMemo(() => {
    return format(new Date(), 'MMM dd, yyyy');
  }, []);

  // Calculate date range based on time period
  const getDateRange = useMemo(() => {
    const referenceDate = new Date(selectedMonth);
    const now = new Date();

    // Set reference to end of day
    referenceDate.setHours(23, 59, 59, 999);

    switch (timePeriod) {
      case 'day':
        const startOfDay = new Date(referenceDate);
        startOfDay.setHours(0, 0, 0, 0);
        return { start: startOfDay, end: referenceDate };
      case 'week':
        const startOfWeek = new Date(referenceDate);
        startOfWeek.setDate(startOfWeek.getDate() - 6);
        startOfWeek.setHours(0, 0, 0, 0);
        return { start: startOfWeek, end: referenceDate };
      case 'month':
        const startOfMonth = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), 1);
        startOfMonth.setHours(0, 0, 0, 0);
        const endOfMonth = new Date(referenceDate.getFullYear(), referenceDate.getMonth() + 1, 0);
        endOfMonth.setHours(23, 59, 59, 999);
        return { start: startOfMonth, end: endOfMonth };
      case 'year':
        const startOfYear = new Date(referenceDate.getFullYear(), 0, 1);
        startOfYear.setHours(0, 0, 0, 0);
        const endOfYear = new Date(referenceDate.getFullYear(), 11, 31, 23, 59, 59, 999);
        return { start: startOfYear, end: endOfYear };
      case 'all':
        return { start: new Date(0), end: now };
      default:
        const defStart = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), 1);
        defStart.setHours(0, 0, 0, 0);
        const defEnd = new Date(referenceDate.getFullYear(), referenceDate.getMonth() + 1, 0);
        defEnd.setHours(23, 59, 59, 999);
        return { start: defStart, end: defEnd };
    }
  }, [timePeriod, selectedMonth]);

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

  // Calculate comprehensive category spending for modals (similar to NewAnalytics)
  useEffect(() => {
    const calculateCategorySpending = async () => {
      try {
        const now = new Date();
        now.setHours(23, 59, 59, 999); // End of today
        const timeframe = 30; // 30 days
        const daysAgo = new Date(now.getTime() - timeframe * 24 * 60 * 60 * 1000);
        daysAgo.setHours(0, 0, 0, 0); // Start of day 30 days ago
        const startDate = daysAgo.toISOString().split('T')[0];
        const endDate = now.toISOString().split('T')[0];

        // Try backend endpoint first
        try {
          const response = await TransactionService.getSpendingByCategory({
            period: 'month',
            startDate,
            endDate
          });

          let spendingData = response;
          if (response && response.success && response.data) {
            spendingData = response.data;
          } else if (response && response.data) {
            spendingData = response.data;
          }

          const totalSpending = spendingData?.totalSpending || 0;
          const categoriesArray = Array.isArray(spendingData?.categories)
            ? spendingData.categories
            : (spendingData?.categories && typeof spendingData.categories === 'object'
              ? Object.entries(spendingData.categories).map(([category, amount]) => ({
                category,
                amount: typeof amount === 'number' ? amount : parseFloat(amount) || 0
              }))
              : []);

          const categories = categoriesArray
            .map(cat => ({
              category: cat.category || cat.name || 'Other',
              amount: typeof cat.amount === 'number' ? cat.amount : parseFloat(cat.amount) || 0,
              percentage: totalSpending > 0 ? (cat.amount / totalSpending) * 100 : 0
            }))
            .filter(cat => cat.amount > 0)
            .sort((a, b) => b.amount - a.amount);

          setCategorySpendingData({ totalSpending, categories, summary: { topCategory: categories[0]?.category || null } });
          return;
        } catch (endpointError) {
          console.warn('⚠️ Backend endpoint failed, falling back to local computation:', endpointError);
        }

        // Fallback: Compute locally
        const byCategory = new Map();
        let totalSpending = 0;
        let itemCount = 0;

        const recentTransactions = (allTransactions || []).filter(tx => {
          const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
          return txDate >= daysAgo && txDate <= now;
        });

        recentTransactions.forEach(tx => {
          const rawAmount = Number(tx.amount || 0) || 0;
          const type = String(tx.type || tx.transaction_type || tx.tx_type || '').toLowerCase();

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

        (receipts || []).forEach(receipt => {
          const receiptDate = new Date(receipt.date || receipt.uploadDate || receipt.createdAt);
          if (receiptDate >= daysAgo && receiptDate <= now) {
            const amount = typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0);
            if (amount > 0) {
              const category = receipt.category || 'Receipt Expenses';
              byCategory.set(category, (byCategory.get(category) || 0) + amount);
              totalSpending += amount;
              itemCount += 1;
            }
          }
        });

        const categories = Array.from(byCategory.entries())
          .map(([category, amount]) => ({
            category,
            amount,
            percentage: totalSpending > 0 ? (amount / totalSpending) * 100 : 0
          }))
          .sort((a, b) => b.amount - a.amount);

        setCategorySpendingData({ totalSpending, categories, summary: { topCategory: categories[0]?.category || null } });
      } catch (err) {
        console.error('❌ Error calculating category spending:', err);
        setCategorySpendingData(null);
      }
    };

    if (isAuthenticated) {
      calculateCategorySpending();
    }
  }, [allTransactions, bills, receipts, isAuthenticated]);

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

  // Calculate 15-day calendar data with daily transactions (spread out in grid)
  // Shows 1-15 and 16-end of month for each month
  const monthlyCalendarData = useMemo(() => {
    const now = new Date();
    // Calculate which month and period (0 = first half, 1 = second half)
    const totalOffset = calendarWeekOffset;
    const monthOffset = Math.floor(totalOffset / 2);
    const periodOffset = totalOffset % 2;

    const targetDate = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
    const currentMonth = targetDate.getMonth();
    const currentYear = targetDate.getFullYear();

    // Get last day of the month
    const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

    // Determine start and end dates based on period
    let startDate, endDate;
    if (periodOffset === 0) {
      // First half: 1-15
      startDate = new Date(currentYear, currentMonth, 1);
      endDate = new Date(currentYear, currentMonth, Math.min(15, lastDayOfMonth));
    } else {
      // Second half: 16-end of month
      startDate = new Date(currentYear, currentMonth, 16);
      endDate = new Date(currentYear, currentMonth, lastDayOfMonth);
    }

    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(23, 59, 59, 999);

    const days = [];
    const emptyCells = [];

    // Get the day of week for the start date (0 = Sunday)
    const startDayOfWeek = startDate.getDay();

    // Add empty cells before the first day to align with the grid
    for (let i = 0; i < startDayOfWeek; i++) {
      emptyCells.push({ isEmpty: true });
    }

    // Calculate number of days to show
    const daysToShow = Math.floor((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;

    // Add days
    for (let i = 0; i < daysToShow; i++) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);

      const dayStart = new Date(date);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(date);
      dayEnd.setHours(23, 59, 59, 999);

      const dayTransactions = (allTransactions || []).filter(tx => {
        const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
        return txDate >= dayStart && txDate <= dayEnd;
      });

      const income = dayTransactions.reduce((sum, tx) => {
        if (isTransferTransaction(tx)) return sum;
        if (isCreditTransaction(tx)) {
          return sum + getTransactionAmountAbs(tx);
        }
        return sum;
      }, 0);

      const expenses = dayTransactions.reduce((sum, tx) => {
        if (isTransferTransaction(tx)) return sum;
        if (isDebitTransaction(tx)) {
          return sum + getTransactionAmountAbs(tx);
        }
        return sum;
      }, 0);

      days.push({
        date,
        dayNumber: date.getDate(),
        dayOfWeek: date.getDay(),
        income,
        expenses,
        netAmount: income - expenses,
        hasTransactions: dayTransactions.length > 0,
        isCurrentMonth: true
      });
    }

    // Calculate how many empty cells needed at the end to fill the last row
    const totalCells = emptyCells.length + days.length;
    const rows = Math.ceil(totalCells / 7);
    const cellsNeeded = rows * 7;
    const emptyCellsEnd = cellsNeeded - totalCells;

    const emptyCellsEndArray = [];
    for (let i = 0; i < emptyCellsEnd; i++) {
      emptyCellsEndArray.push({ isEmpty: true });
    }

    return {
      startDate,
      endDate,
      days: [...emptyCells, ...days, ...emptyCellsEndArray],
      month: currentMonth,
      year: currentYear
    };
  }, [allTransactions, calendarWeekOffset]);

  // Calculate monthly expense ratio for Financial Habits
  const monthlyExpenseRatio = useMemo(() => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    startOfMonth.setHours(0, 0, 0, 0);

    const currentMonthTransactions = (allTransactions || []).filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
      return txDate >= startOfMonth && txDate <= now;
    });

    // Calculate monthly income (credits)
    const monthlyIncome = currentMonthTransactions.reduce((sum, tx) => {
      if (isTransferTransaction(tx)) return sum;
      if (isCreditTransaction(tx)) {
        return sum + getTransactionAmountAbs(tx);
      }
      return sum;
    }, 0);

    // Calculate monthly expenses (debits)
    const monthlyExpenses = currentMonthTransactions.reduce((sum, tx) => {
      if (isTransferTransaction(tx)) return sum;
      const merchantName = String(tx.merchantName || tx.name || '').toLowerCase();
      const isReceipt = Boolean(tx.isReceipt) || merchantName.includes('receipt');
      const isDebit = isReceipt || isDebitTransaction(tx);
      if (isDebit) {
        return sum + getTransactionAmountAbs(tx);
      }
      return sum;
    }, 0);

    // Calculate expense ratio percentage
    const expenseRatio = monthlyIncome > 0 ? Math.min((monthlyExpenses / monthlyIncome) * 100, 100) : 0;

    return {
      monthlyIncome,
      monthlyExpenses,
      expenseRatio: Math.round(expenseRatio),
      ratioPercentage: expenseRatio
    };
  }, [allTransactions]);

  // Calculate savings progress for Financial Habits
  const savingsProgress = useMemo(() => {
    if (!goals || !Array.isArray(goals) || goals.length === 0) {
      return {
        totalSaved: 0,
        totalTarget: 0,
        progressPercentage: 0,
        hasGoals: false
      };
    }

    const activeGoals = goals.filter(goal => {
      // Filter active goals (not completed, not deleted)
      return goal && !goal.isCompleted && goal.status !== 'completed' && goal.status !== 'deleted';
    });

    if (activeGoals.length === 0) {
      return {
        totalSaved: 0,
        totalTarget: 0,
        progressPercentage: 0,
        hasGoals: false
      };
    }

    const totalSaved = activeGoals.reduce((sum, goal) => {
      const saved = parseFloat(goal.currentAmount || goal.amountSaved || goal.saved || 0);
      return sum + saved;
    }, 0);

    const totalTarget = activeGoals.reduce((sum, goal) => {
      const target = parseFloat(goal.targetAmount || goal.target || goal.goalAmount || 0);
      return sum + target;
    }, 0);

    const progressPercentage = totalTarget > 0
      ? Math.min((totalSaved / totalTarget) * 100, 100)
      : 0;

    return {
      totalSaved,
      totalTarget,
      progressPercentage: Math.round(progressPercentage),
      hasGoals: true,
      activeGoalsCount: activeGoals.length
    };
  }, [goals]);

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

  // Calculate Financial Health Score
  const financialHealthScore = useMemo(() => {
    // Safety check for monthlyExpenseRatio
    if (!monthlyExpenseRatio || typeof monthlyExpenseRatio !== 'object') {
      return {
        score: 0,
        healthLevel: 'Poor',
        expenseScore: 0,
        savingsScore: 0,
        budgetScore: 0,
        emergencyFundScore: 0,
        hasData: false
      };
    }

    // Component 1: Expense Ratio (0-40 points) - Lower expense ratio is better
    // 0-50% expenses = 40 points, 50-70% = 30 points, 70-90% = 20 points, 90-100% = 10 points, >100% = 0 points
    const expenseRatioPercentage = monthlyExpenseRatio.expenseRatio || 0;
    let expenseScore = 0;
    if (expenseRatioPercentage <= 50) {
      expenseScore = 40;
    } else if (expenseRatioPercentage <= 70) {
      expenseScore = 40 - ((expenseRatioPercentage - 50) * 0.5); // 30-40 points
    } else if (expenseRatioPercentage <= 90) {
      expenseScore = 30 - ((expenseRatioPercentage - 70) * 0.5); // 20-30 points
    } else if (expenseRatioPercentage <= 100) {
      expenseScore = 20 - ((expenseRatioPercentage - 90) * 1); // 10-20 points
    } else {
      expenseScore = Math.max(0, 10 - ((expenseRatioPercentage - 100) * 0.2)); // 0-10 points for >100%
    }
    expenseScore = Math.round(Math.max(0, Math.min(40, expenseScore)));

    // Component 2: Savings Rate (0-30 points) - Higher savings rate is better
    // Based on (Income - Expenses) / Income
    const monthlyIncome = monthlyExpenseRatio.monthlyIncome || 0;
    const monthlyExpenses = monthlyExpenseRatio.monthlyExpenses || 0;
    const savingsAmount = monthlyIncome - monthlyExpenses;
    const savingsRate = monthlyIncome > 0 ? (savingsAmount / monthlyIncome) * 100 : 0;

    let savingsScore = 0;
    if (savingsRate >= 20) {
      savingsScore = 30; // 20%+ savings rate = perfect
    } else if (savingsRate >= 15) {
      savingsScore = 25; // 15-20% = excellent
    } else if (savingsRate >= 10) {
      savingsScore = 20; // 10-15% = good
    } else if (savingsRate >= 5) {
      savingsScore = 15; // 5-10% = fair
    } else if (savingsRate > 0) {
      savingsScore = 10; // 0-5% = poor but positive
    } else {
      savingsScore = 0; // Negative savings = 0 points
    }

    // Component 3: Budget Adherence (0-20 points) - Staying within budget is better
    let budgetScore = 10; // Default middle score
    const safeTotalBudget = totalBudget || 0;
    const safePeriodSpending = periodSpending || 0;
    if (safeTotalBudget > 0 && safePeriodSpending > 0) {
      const budgetUtilization = (safePeriodSpending / safeTotalBudget) * 100;
      if (budgetUtilization <= 80) {
        budgetScore = 20; // Under 80% = perfect
      } else if (budgetUtilization <= 90) {
        budgetScore = 18; // 80-90% = excellent
      } else if (budgetUtilization <= 100) {
        budgetScore = 15; // 90-100% = good
      } else if (budgetUtilization <= 110) {
        budgetScore = 10; // 100-110% = fair
      } else if (budgetUtilization <= 120) {
        budgetScore = 5; // 110-120% = poor
      } else {
        budgetScore = 0; // >120% = very poor
      }
    }

    // Component 4: Emergency Fund Coverage (0-10 points) - Months of expenses covered
    let emergencyFundScore = 0;
    const safeSavingsProgress = savingsProgress || { hasGoals: false, totalSaved: 0 };
    if (safeSavingsProgress.hasGoals && safeSavingsProgress.totalSaved > 0 && monthlyExpenses > 0) {
      const monthsCovered = safeSavingsProgress.totalSaved / monthlyExpenses;
      if (monthsCovered >= 6) {
        emergencyFundScore = 10; // 6+ months = perfect
      } else if (monthsCovered >= 3) {
        emergencyFundScore = 8; // 3-6 months = excellent
      } else if (monthsCovered >= 1) {
        emergencyFundScore = 5; // 1-3 months = good
      } else {
        emergencyFundScore = 2; // <1 month = poor but something
      }
    }

    // Calculate total score (out of 100)
    const totalScore = expenseScore + savingsScore + budgetScore + emergencyFundScore;
    const roundedScore = Math.round(Math.max(0, Math.min(100, totalScore)));

    // Determine health level
    let healthLevel = 'Poor';
    if (roundedScore >= 80) {
      healthLevel = 'Excellent';
    } else if (roundedScore >= 65) {
      healthLevel = 'Good';
    } else if (roundedScore >= 50) {
      healthLevel = 'Fair';
    }

    return {
      score: roundedScore,
      healthLevel,
      expenseScore,
      savingsScore,
      budgetScore,
      emergencyFundScore,
      hasData: monthlyIncome > 0 || safeTotalBudget > 0
    };
  }, [monthlyExpenseRatio, savingsProgress, totalBudget, periodSpending]);

  // Calculate percentage
  const percentage = totalBudget > 0 ? Math.min((periodSpending / totalBudget) * 100, 100) : 0;

  // Calculate monthly budget percentage (monthly expenses vs monthly budget)
  const monthlyBudgetPercentage = useMemo(() => {
    const monthlyExpenses = monthlyExpenseRatio?.monthlyExpenses || 0;
    const monthlyBudget = totalBudget || 0;
    return monthlyBudget > 0 ? Math.min((monthlyExpenses / monthlyBudget) * 100, 100) : 0;
  }, [monthlyExpenseRatio, totalBudget]);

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

  // Monthly Overview Donut Chart Data - Current Month Only
  const monthlyOverviewDonutData = useMemo(() => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    startOfMonth.setHours(0, 0, 0, 0);

    // Filter transactions for current month
    const monthlyTransactions = (allTransactions || []).filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
      return txDate >= startOfMonth && txDate <= now;
    });

    // Calculate spending per category
    const categorySpendingMap = new Map();

    monthlyTransactions.forEach(tx => {
      if (isTransferTransaction(tx)) return;
      const merchantName = String(tx.merchantName || tx.name || '').toLowerCase();
      const isReceipt = Boolean(tx.isReceipt) || merchantName.includes('receipt');
      const isDebit = isReceipt || isDebitTransaction(tx);

      if (isDebit) {
        const amountAbs = getTransactionAmountAbs(tx);
        if (amountAbs > 0) {
          const txCategory = (tx.category || 'Other').toLowerCase();
          const currentSpent = categorySpendingMap.get(txCategory) || 0;
          categorySpendingMap.set(txCategory, currentSpent + amountAbs);
        }
      }
    });

    // Create donut chart data with colors
    const colorPalette = [
      '#3B82F6', // Blue
      '#8B5CF6', // Purple
      '#EC4899', // Pink
      '#F59E0B', // Orange
      '#10B981', // Green
      '#6366F1', // Indigo
      '#EF4444', // Red
      '#14B8A6'  // Teal
    ];

    const donutData = Array.from(categorySpendingMap.entries())
      .map(([category, amount], index) => ({
        label: category.charAt(0).toUpperCase() + category.slice(1),
        value: amount,
        color: colorPalette[index % colorPalette.length]
      }))
      .sort((a, b) => b.value - a.value)
      .filter(item => item.value > 0)
      .slice(0, 8); // Limit to top 8 categories

    return donutData;
  }, [allTransactions]);

  const monthlyTotalSpending = monthlyOverviewDonutData.reduce((sum, item) => sum + item.value, 0);

  // Calculate days worked through the month
  const daysWorked = useMemo(() => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const daysPassed = Math.floor((now - startOfMonth) / (1000 * 60 * 60 * 24)) + 1;
    const totalDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return { days: daysPassed, total: totalDays, percentage: (daysPassed / totalDays) * 100 };
  }, []);

  // Calculate Budget Burn Rate (daily spending rate based on monthly expenses vs monthly budget)
  const budgetBurnRate = useMemo(() => {
    if (!daysWorked || daysWorked.days === 0) {
      return { daily: 0, formatted: '$0/day', monthlyExpenses: 0, monthlyBudget: 0 };
    }

    // Get monthly expenses (total expenses this month)
    const monthlyExpenses = monthlyExpenseRatio?.monthlyExpenses || 0;

    // Get monthly budget allocated
    const monthlyBudget = totalBudget || 0;

    // Calculate daily burn rate: total expenses this month / days passed
    const dailyBurnRate = monthlyExpenses / daysWorked.days;

    const formatted = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(dailyBurnRate);

    const dailyLimit = monthlyBudget / daysWorked.total;
    const formattedLimit = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(dailyLimit);

    return {
      daily: dailyBurnRate,
      formatted: `${formatted}/day`,
      dailyLimit,
      formattedLimit: `${formattedLimit}/day`,
      monthlyExpenses,
      monthlyBudget
    };
  }, [monthlyExpenseRatio, totalBudget, daysWorked]);

  // Calculate spending vs income data for chart - Last 3 months including current
  const spendingVsIncomeData = useMemo(() => {
    const months = [];
    const now = new Date();
    const allValues = [];

    // First pass: collect all income and spending values for last 3 months
    for (let i = 2; i >= 0; i--) {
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
    for (let i = 2; i >= 0; i--) {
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
        name: format(date, 'MMM'),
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
        const categoryName = (cat.name || cat.category || 'Uncategorized').toLowerCase().trim();
        const budgetAmount = parseFloat(cat.budgetAmount || cat.budget || cat.allocated || 0);

        // Calculate spent amount using same robust matching logic as the modal
        const spentAmount = filteredTransactions.reduce((total, tx) => {
          if (isTransferTransaction(tx)) return total;
          if (!isDebitTransaction(tx)) return total;

          const txCategory = (tx.category || tx.merchantCategory || 'Uncategorized').toLowerCase().trim();
          const txDescription = (tx.description || tx.merchant || tx.name || '').toLowerCase();

          // Robust matching
          let isMatch = false;
          if (txCategory === categoryName || txCategory.includes(categoryName) || categoryName.includes(txCategory)) {
            isMatch = true;
          } else if (txDescription.includes(categoryName)) {
            isMatch = true;
          } else {
            const commonMatches = {
              'food': ['dining', 'restaurant', 'groceries', 'supermarket', 'eats', 'grubhub', 'doordash', 'uber eats'],
              'drinks': ['starbucks', 'coffee', 'cafe', 'bar', 'pub', 'dunkin'],
              'clothes': ['clothing', 'apparel', 'fashion', 'zara', 'h&m', 'nike', 'adidas', 'shopping'],
              'subscription': ['subscrip', 'netflix', 'spotify', 'icloud', 'prime', 'apple', 'google'],
              'transport': ['uber', 'lyft', 'taxi', 'metro', 'train', 'bus', 'fuel', 'gas'],
              'housing': ['rent', 'mortgage', 'airbnb', 'hotel'],
              'tech': ['laptop', 'computer', 'software', 'digital', 'electronics', 'best buy', 'apple']
            };

            for (const [key, values] of Object.entries(commonMatches)) {
              if (categoryName.includes(key)) {
                if (values.some(v => txCategory.includes(v) || txDescription.includes(v))) {
                  isMatch = true;
                  break;
                }
              }
            }
          }

          return isMatch ? total + getTransactionAmountAbs(tx) : total;
        }, 0);

        const percentage = budgetAmount > 0 ? (spentAmount / budgetAmount) * 100 : 0;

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

  // Calculate Budget Status Summary
  const budgetStatusSummary = useMemo(() => {
    if (!budgetCategoriesData || !budgetCategoriesData.allDashBudges || !budgetCategoriesData.allTrakletCategories) {
      return {
        overBudget: 0,
        underBudget: 0,
        onTrack: 0,
        total: 0,
        status: 'No Budget'
      };
    }

    const allCategories = [...(budgetCategoriesData.allDashBudges || []), ...(budgetCategoriesData.allTrakletCategories || [])];

    let overBudget = 0;
    let underBudget = 0;
    let onTrack = 0;

    allCategories.forEach(cat => {
      if (cat.budget > 0) {
        const percentage = cat.percentage || 0;
        if (percentage >= 100) {
          overBudget++;
        } else if (percentage >= 80) {
          onTrack++;
        } else {
          underBudget++;
        }
      }
    });

    const total = allCategories.filter(cat => cat.budget > 0).length;

    let status = 'On Track';
    if (overBudget > 0) {
      status = `${overBudget} Over Budget`;
    } else if (total === 0) {
      status = 'No Budget Set';
    } else if (onTrack > 0 && overBudget === 0) {
      status = 'All On Track';
    }

    return {
      overBudget,
      underBudget,
      onTrack,
      total,
      status
    };
  }, [budgetCategoriesData]);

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
      contentClassName="space-y-6 w-full max-w-[1800px]"
    >
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-0"
      >
        <div>
          <h1 className="text-lg font-bold text-gray-900 mb-1">
            Budget
          </h1>
          <p className="text-gray-600 text-sm mb-0">
            Manage your spending limits and track expenses across categories.
          </p>
        </div>
      </motion.div>

      {/* Budget Page Content Container */}
      <div
        className="rounded-[24px] border border-gray-200 p-6 shadow-sm"
        style={{
          backgroundColor: 'rgba(107, 114, 128, 0.05)' // Grey with 5% opacity
        }}
      >
        {/* Header Section - Single Row */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-6"
        >
          <div
            className="relative flex flex-row items-center justify-between gap-6 px-6 py-5 rounded-[24px] overflow-hidden"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.5)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
            }}
          >
            {/* Shiny effect overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

            {/* Left Section - Budget Details & Daily Spending Limit */}
            <div className="flex items-center gap-24">
              <div>
                <h1 className="text-sm font-medium text-gray-700 tracking-tight">BUDGET DETAILS</h1>
                <p className="text-sm text-gray-500 mt-1">{format(selectedMonth, 'MMMM yyyy').toUpperCase()}</p>
              </div>

              <div className="flex flex-col">
                <div className="text-sm font-medium text-gray-500">Daily Spending Limit</div>
                <div className="text-sm font-medium text-gray-700">{budgetBurnRate.formattedLimit}</div>
              </div>
            </div>

            {/* Middle Section - Date Selector */}
            <div
              className="relative flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 overflow-hidden"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 1)',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15), 0 2px 4px rgba(0, 0, 0, 0.1)'
              }}
            >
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

            {/* Right Section - User Greeting Card */}
            <div
              className="relative rounded-xl border border-gray-200 overflow-hidden"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 1)',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15), 0 2px 4px rgba(0, 0, 0, 0.1)'
              }}
            >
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
                  <div className="text-sm font-semibold text-gray-500 uppercase">YOU ARE AN INSIGHTFUL SAVER</div>
                </div>

                {/* User Avatar */}
                <div className="w-10 h-10 rounded-full bg-gray-400 border border-gray-300 flex items-center justify-center text-white font-bold text-sm flex-shrink-0 overflow-hidden">
                  {user?.profilePhoto || user?.profilePicture || user?.avatar || user?.photo ? (
                    <img
                      src={user?.profilePhoto || user?.profilePicture || user?.avatar || user?.photo}
                      alt={user?.firstName || user?.name || 'User'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{(user?.firstName || user?.name || 'K')[0].toUpperCase()}</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Top Row Cards */}
        <div className="grid grid-cols-1 md:grid-cols-10 gap-x-8 gap-y-0 mb-0" style={{ gridAutoRows: 'min-content', alignItems: 'start', gridTemplateRows: 'min-content min-content' }}>
          {/* Merged Available Budget and Progress/Trend Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="relative rounded-[24px] overflow-hidden md:col-span-5 mb-0"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.5)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
            }}
          >
            {/* Shiny effect overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

            <Card className="relative z-10 bg-transparent border-0 shadow-none h-auto">
              <CardContent className="px-4 pt-4 pb-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2 items-start">
                  {/* SVAILABLE Section */}
                  <div
                    className="rounded-lg p-2"
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.5)',
                      border: '1px solid rgba(255, 255, 255, 0.3)',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                    }}
                  >
                    <div className="text-sm font-medium text-gray-500 uppercase mb-0.5">Savings Available</div>
                    <div className="flex items-baseline gap-1.5 mb-0.5">
                      <div className="text-sm font-bold text-gray-900">
                        {formatCurrency(totalBudget || 4500)}
                      </div>
                      <div className="text-sm font-medium text-gray-500 uppercase">PLANNED</div>
                    </div>
                  </div>

                  {/* YOU ARE Section */}
                  <div className="ml-8">
                    <div className="text-sm font-medium text-gray-700 uppercase mb-0.5">
                      YOU ARE <span className="text-sm font-bold text-purple-700">{Math.round(daysWorked.percentage)}%</span>
                    </div>
                    <div className="text-sm text-gray-700">
                      days completed through this month
                    </div>
                  </div>

                  {/* TREND ON TRACK Section */}
                  <div className="flex flex-col items-end">
                    <div className="text-sm font-medium text-gray-700 uppercase mb-0.5">TREND: ON TRACK</div>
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
            className="relative rounded-[24px] overflow-hidden md:col-span-5 md:col-start-6 md:row-start-1 md:self-start"
            style={{
              minHeight: '360px',
              height: '360px',
              maxHeight: '360px',
              backgroundColor: 'rgba(255, 255, 255, 0.5)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
            }}
          >
            {/* Shiny effect overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

            <Card className="relative z-10 bg-transparent border-0 shadow-none h-full">
              <CardContent className="px-6 pt-6 pb-0 flex flex-col h-full" style={{ height: '100%' }}>
                {/* Header */}
                <div className="flex items-center justify-between mb-4 flex-shrink-0">
                  <div className="text-sm font-medium text-gray-700 tracking-tight">Budget Categories</div>
                </div>

                {/* Buttons Section - Top Spending Categories and Category Breakdown */}
                <div className="flex gap-3 mb-3 flex-shrink-0">
                  <button
                    onClick={() => setShowTopSpendingModal(true)}
                    className="relative px-3 py-2 rounded-lg text-sm font-medium text-gray-700 flex items-center gap-2 flex-1 justify-center transition-colors border border-gray-200 overflow-hidden"
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 1)',
                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15), 0 2px 4px rgba(0, 0, 0, 0.1)'
                    }}
                  >
                    {/* Shiny effect overlay - matching January 2026 box */}
                    <div className="absolute inset-0 bg-gradient-to-b from-white/30 via-transparent to-transparent rounded-lg pointer-events-none" />
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent rounded-lg pointer-events-none" />
                    <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/50 to-transparent pointer-events-none" />

                    <Store className="w-4 h-4 relative z-10" />
                    <span className="relative z-10">Top Spending Categories</span>

                  </button>
                  <button
                    onClick={() => setShowCategoryBreakdownModal(true)}
                    className="relative px-3 py-2 rounded-lg text-sm font-medium text-gray-700 flex items-center gap-2 flex-1 justify-center transition-colors border border-gray-200 overflow-hidden"
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 1)',
                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15), 0 2px 4px rgba(0, 0, 0, 0.1)'
                    }}
                  >
                    {/* Shiny effect overlay - matching January 2026 box */}
                    <div className="absolute inset-0 bg-gradient-to-b from-white/30 via-transparent to-transparent rounded-lg pointer-events-none" />
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent rounded-lg pointer-events-none" />
                    <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/50 to-transparent pointer-events-none" />

                    <PieChartIcon className="w-4 h-4 relative z-10" />
                    <span className="relative z-10">Category Breakdown</span>

                  </button>
                </div>

                {/* Budget Categories List - Two Column Grid with Scrollable */}
                <style dangerouslySetInnerHTML={{
                  __html: `
                .budget-categories-scroll::-webkit-scrollbar {
                  width: 10px;
                  height: 10px;
                }
                .budget-categories-scroll::-webkit-scrollbar-track {
                  background: transparent;
                  border-radius: 9999px;
                  border: none;
                }
                .budget-categories-scroll::-webkit-scrollbar-thumb {
                  background: linear-gradient(180deg, #9ca3af 0%, #6b7280 100%);
                  border-radius: 9999px;
                  border: 2px solid #ffffff;
                  transition: all 0.3s ease;
                }
                .budget-categories-scroll::-webkit-scrollbar-thumb:hover {
                  background: linear-gradient(180deg, #6b7280 0%, #4b5563 100%);
                  border: 2px solid #e5e7eb;
                  box-shadow: 0 2px 4px rgba(107, 114, 128, 0.3);
                }
                .budget-categories-scroll::-webkit-scrollbar-thumb:active {
                  background: linear-gradient(180deg, #4b5563 0%, #374151 100%);
                }
                .budget-categories-scroll::-webkit-scrollbar-corner {
                  background: #f9fafb;
                }
              `}} />
                <div
                  className={`grid grid-cols-2 gap-4 budget-categories-scroll overflow-x-hidden ${budgetCategoriesData.totalCategories > 4 ? 'overflow-y-auto' : 'overflow-y-visible'}`}
                  style={{
                    minHeight: '200px',
                    maxHeight: budgetCategoriesData.totalCategories > 4 ? '200px' : '200px',
                    height: '200px',
                    scrollbarWidth: 'thin',
                    scrollbarColor: '#9ca3af transparent',
                    marginRight: budgetCategoriesData.totalCategories > 4 ? '-12px' : '0',
                    paddingRight: budgetCategoriesData.totalCategories > 4 ? '12px' : '0'
                  }}
                >
                  {/* Left Column - Dash Budges */}
                  <div className="space-y-3">
                    {budgetCategoriesData.allDashBudges && budgetCategoriesData.allDashBudges.length > 0 ? (
                      budgetCategoriesData.allDashBudges.map((cat, index) => {
                        const Icon = cat.icon;
                        const spentFormatted = formatCurrency(cat.spent);
                        const budgetFormatted = cat.budget > 0 ? formatCurrency(cat.budget) : '$0';
                        const percentageText = cat.budget > 0 ? Math.round((cat.spent / cat.budget) * 100) : 0;
                        const isDiscretionary = cat.categoryType === 'discretionary';

                        return (
                          <div key={index} className="bg-white/50 rounded-lg p-2 border border-gray-200">
                            <div className="flex items-center justify-between mb-1">
                              <div className="flex items-center gap-1.5">
                                <Icon className="w-3 h-3 text-blue-400" />
                                <span className="text-xs font-medium text-gray-700">{cat.name}</span>
                                {isDiscretionary ? (
                                  <span className="text-xs px-1 py-0.5 bg-purple-100 text-purple-700 rounded">Discretionary</span>
                                ) : (
                                  <span className="text-xs px-1 py-0.5 bg-blue-100 text-blue-700 rounded">Smart</span>
                                )}
                              </div>
                              <span className="text-xs font-semibold text-gray-900">{cat.percentage}%</span>
                            </div>
                            <div className="text-xs font-semibold text-gray-900 mb-1">
                              {spentFormatted} / {budgetFormatted} ({percentageText}%)
                            </div>
                            <Progress value={cat.percentage} className="h-1" />
                          </div>
                        );
                      })
                    ) : null}
                  </div>

                  {/* Right Column - Tralket Categories */}
                  <div className="space-y-3">
                    {budgetCategoriesData.allTrakletCategories && budgetCategoriesData.allTrakletCategories.length > 0 ? (
                      budgetCategoriesData.allTrakletCategories.map((cat, index) => {
                        const Icon = cat.icon;
                        const spentFormatted = formatCurrency(cat.spent);
                        const budgetFormatted = cat.budget > 0 ? formatCurrency(cat.budget) : '$0';
                        const percentageText = cat.budget > 0 ? Math.round((cat.spent / cat.budget) * 100) : 0;
                        const isDiscretionary = cat.categoryType === 'discretionary';
                        const isLaptop = cat.name.toLowerCase().includes('laptop') || cat.name.toLowerCase().includes('computer');

                        return (
                          <div key={index} className="bg-white/50 rounded-lg p-2 border border-gray-200">
                            <div className="flex items-center justify-between mb-1">
                              <div className="flex items-center gap-1.5">
                                {isLaptop ? (
                                  <>
                                    <Laptop className="w-3 h-3 text-purple-600" />
                                    <div className="flex flex-col">
                                      <span className="text-xs font-medium text-gray-700">{cat.name}</span>
                                      <span className="text-xs text-gray-500">Sed Lapito</span>
                                    </div>
                                  </>
                                ) : (
                                  <>
                                    <Icon className="w-3 h-3 text-purple-600" />
                                    <span className="text-xs font-medium text-gray-700">{cat.name}</span>
                                    {isDiscretionary ? (
                                      <span className="text-xs px-1 py-0.5 bg-purple-100 text-purple-700 rounded">Discretionary</span>
                                    ) : (
                                      <span className="text-xs px-1 py-0.5 bg-blue-100 text-blue-700 rounded">Smart</span>
                                    )}
                                  </>
                                )}
                              </div>
                              <span className="text-xs font-semibold text-gray-900">{cat.percentage}%</span>
                            </div>
                            {isLaptop ? (
                              <>
                                <div className="flex items-center justify-between mb-1">
                                  <Button
                                    size="sm"
                                    className="bg-purple-600 hover:bg-purple-700 text-white text-xs px-1.5 py-0.5 h-auto"
                                    onClick={() => setShowGoalForm(true)}
                                  >
                                    + Set Goal
                                  </Button>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Progress value={cat.percentage} className="h-1 flex-1" />
                                  <div className="flex items-center gap-1">
                                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                                    <span className="text-xs text-gray-600">Viet</span>
                                    <ArrowRight className="w-2.5 h-2.5 text-gray-600" />
                                  </div>
                                </div>
                              </>
                            ) : (
                              <>
                                <div className="text-xs font-semibold text-gray-900 mb-1">
                                  {spentFormatted} / {budgetFormatted} ({percentageText}%)
                                </div>
                                <div className="flex items-center justify-between">
                                  <Progress value={cat.percentage} className="h-1 flex-1" />
                                </div>
                              </>
                            )}
                          </div>
                        );
                      })
                    ) : null}
                  </div>
                  {/* No categories message */}
                  {(!budgetCategoriesData.allDashBudges || budgetCategoriesData.allDashBudges.length === 0) && (!budgetCategoriesData.allTrakletCategories || budgetCategoriesData.allTrakletCategories.length === 0) && (
                    <div className="text-sm text-gray-500 p-3 text-center col-span-2">No budget categories</div>
                  )}
                </div>

                {/* Create a New Budget Button */}
                <div className="flex justify-end -mt-6 gap-2">
                  <Button
                    variant="outline"
                    className="border-indigo-200 text-indigo-700 hover:bg-indigo-50 flex items-center gap-2"
                    onClick={() => {
                      setAiRecommendations(null);
                      setShowAIModal(true);
                    }}
                  >
                    <Sparkles className="w-4 h-4" />
                    AI Assistant
                  </Button>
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
            className="relative rounded-[24px] overflow-hidden md:col-span-7 md:col-start-4 md:row-start-2 md:self-start"
            style={{
              marginTop: '1.5rem',
              position: 'relative',
              top: 0,
              transform: 'translateY(0)',
              minHeight: '310px',
              height: '310px',
              maxHeight: '310px',
              backgroundColor: 'rgba(255, 255, 255, 0.5)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
            }}
          >
            {/* Shiny effect overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

            <Card className="relative z-10 bg-transparent border-0 shadow-none h-auto">
              <CardHeader className="flex flex-row items-baseline gap-11 pb-0">
                <CardTitle className="text-sm font-medium text-gray-700 tracking-tight">Agenda</CardTitle>
                <button
                  onClick={() => setShowAgendaModal(true)}
                  className="text-xs font-semibold text-purple-600 hover:text-purple-700 transition-colors"
                >
                  View All
                </button>
              </CardHeader>
              <CardContent className="space-y-1 pt-4" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                <div className="flex items-start gap-1">
                  {/* Agenda Section */}
                  <div className="w-48 flex-shrink-0 space-y-3">
                    <div className="space-y-2">
                      {agendaItems.map((item) => (
                        <div key={item.id} className="flex items-center justify-between group">
                          <div className="flex items-center gap-2 cursor-pointer flex-1" onClick={() => toggleTodo(item.id)}>
                            <div className="flex-shrink-0">
                              {item.completed ? (
                                <CheckSquare className="w-4 h-4 text-blue-600" />
                              ) : (
                                <Square className="w-4 h-4 text-gray-400 group-hover:text-blue-400" />
                              )}
                            </div>
                            <span className={`text-sm text-gray-700 select-none ${item.completed ? 'line-through text-gray-400' : ''}`}>
                              {item.text}
                            </span>
                          </div>
                          <button
                            onClick={(e) => { e.stopPropagation(); deleteTodo(item.id); }}
                            className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-500 transition-all rounded-md hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 pt-1 border-t border-gray-100">
                      <Square className="w-4 h-4 text-gray-300" />
                      <input
                        type="text"
                        placeholder="Add a new to-do"
                        className="text-sm text-gray-400 bg-transparent border-none outline-none focus:ring-0 placeholder:text-gray-300 w-full"
                        value={newTodo}
                        onChange={(e) => setNewTodo(e.target.value)}
                        onKeyDown={addTodo}
                      />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-0 mb-0.5">
                      <div className="flex-1">
                        <div className="text-sm text-gray-600 mb-1.5">Budget Status Summary</div>
                        {budgetStatusSummary.total > 0 ? (
                          <>
                            <div className="flex flex-col gap-1.5 mb-1.5">
                              {budgetStatusSummary.overBudget > 0 && (
                                <div className="text-xs font-medium text-red-600">
                                  {budgetStatusSummary.overBudget} {budgetStatusSummary.overBudget === 1 ? 'category' : 'categories'} over budget
                                </div>
                              )}
                              {budgetStatusSummary.onTrack > 0 && (
                                <div className="text-xs font-medium text-amber-600">
                                  {budgetStatusSummary.onTrack} {budgetStatusSummary.onTrack === 1 ? 'category' : 'categories'} approaching limit
                                </div>
                              )}
                              {budgetStatusSummary.underBudget > 0 && (
                                <div className="text-xs font-medium text-green-600">
                                  {budgetStatusSummary.underBudget} {budgetStatusSummary.underBudget === 1 ? 'category' : 'categories'} under budget
                                </div>
                              )}
                            </div>
                            <Button
                              className="bg-purple-600 hover:bg-purple-700 text-white text-sm px-2 py-0.5 h-auto whitespace-nowrap mt-2"
                              onClick={() => setShowBudgetStatusModal(true)}
                            >
                              View Budget Details
                            </Button>
                          </>
                        ) : (
                          <Button
                            className="bg-purple-600 hover:bg-purple-700 text-white text-sm px-2 py-0.5 h-auto whitespace-nowrap mt-2"
                            onClick={() => setShowBudgetModal(true)}
                          >
                            Create Budget
                          </Button>
                        )}
                      </div>
                      {/* Calendar - Monthly View with Amounts */}
                      <div className="flex-shrink-0 -mt-4 -ml-16">
                        <div className="bg-transparent rounded-[20px] pt-1.5 pr-1.5 pb-1.5 pl-0 w-auto -ml-10">
                          {/* Header with navigation */}
                          <div className="flex items-center justify-between mb-2">
                            <button
                              onClick={() => setCalendarWeekOffset(calendarWeekOffset - 1)}
                              className="p-0.5 hover:bg-purple-50 rounded-md transition-colors text-slate-700"
                            >
                              <ChevronLeftIcon className="w-3 h-3" />
                            </button>
                            <div className="text-xs font-medium text-slate-800 px-2">
                              {format(monthlyCalendarData.startDate, 'MMM d')} - {format(monthlyCalendarData.endDate, 'MMM d')}
                            </div>
                            <button
                              onClick={() => setCalendarWeekOffset(calendarWeekOffset + 1)}
                              className="p-0.5 hover:bg-purple-50 rounded-md transition-colors text-slate-700"
                            >
                              <ChevronRightIcon className="w-3 h-3" />
                            </button>
                          </div>

                          {/* Days of week header */}
                          <div className="grid grid-cols-7 gap-0.5 mb-1">
                            {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((day, idx) => (
                              <div key={idx} className="text-[10px] font-medium text-slate-600 text-center py-0.5">
                                {day}
                              </div>
                            ))}
                          </div>

                          {/* Calendar grid */}
                          <div className="grid grid-cols-7 gap-0.5">
                            {monthlyCalendarData.days.map((day, idx) => {
                              if (day.isEmpty) {
                                return (
                                  <div
                                    key={idx}
                                    className="rounded-md p-1 min-h-[48px] flex flex-col items-center justify-center"
                                  />
                                );
                              }

                              const isToday = format(day.date, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
                              let amount = '$0';
                              if (day.income > 0) {
                                const incomeStr = formatCurrency(day.income);
                                amount = `+${incomeStr.replace('$', '')}`;
                              } else if (day.expenses > 0) {
                                const expenseStr = formatCurrency(day.expenses);
                                amount = `-${expenseStr.replace('$', '')}`;
                              }

                              return (
                                <div
                                  key={idx}
                                  className={`bg-white rounded-md p-1 min-h-[48px] flex flex-col items-center justify-center border ${isToday ? 'border-purple-300 border-2' : 'border-gray-100'
                                    }`}
                                >
                                  <div className={`text-xs font-medium ${isToday ? 'text-purple-700' : 'text-black'
                                    }`}>
                                    {day.dayNumber}
                                  </div>
                                  <div className={`text-[9px] font-medium mt-0.5 ${day.income > 0 ? 'text-green-600' : day.expenses > 0 ? 'text-red-600' : 'text-gray-400'
                                    }`}>
                                    {amount}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Monthly Budget Overview - Upper Box: Pie Chart and Budget Progress */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="relative md:col-span-5 md:col-start-1 md:row-start-2 md:self-start"
            style={{
              marginTop: '-15rem',
              position: 'relative',
              top: 0,
              transform: 'translateY(0)'
            }}
          >
            <div
              className="relative rounded-[24px] overflow-hidden"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.5)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
              }}
            >
              {/* Shiny effect overlay - matching Budget Details style */}
              <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
              <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

              <Card className="relative z-20 bg-transparent border-0 shadow-none h-full" style={{ isolation: 'isolate' }}>
                <CardHeader className="pb-0">
                  <CardTitle className="text-sm font-medium text-gray-700 tracking-tight mb-2">MONTHLY BUDGET OVERVIEW</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 pt-2" style={{ position: 'relative', zIndex: 20 }}>
                  <div className="grid grid-cols-[1fr_160px] gap-0" style={{ position: 'relative', zIndex: 20 }}>
                    {/* Left: Pie Chart with Categories */}
                    <div className="flex items-start gap-2">
                      {/* Pie Chart */}
                      <div className="flex-shrink-0 relative -ml-2 -mt-2">
                        {monthlyOverviewDonutData.length > 0 ? (
                          <div className="relative w-[160px] h-[160px] flex items-center justify-center">
                            {(() => {
                              const categories = monthlyOverviewDonutData;
                              const total = monthlyTotalSpending;
                              if (!total || categories.length === 0) {
                                return <div className="text-gray-500 text-xs">No data</div>;
                              }

                              const outerRadius = 60;
                              const innerRadius = 36; // Increased inner radius to make rings thinner
                              const cx = 80;
                              const cy = 80;
                              let startAngle = 0;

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

                              const categoryColorMap = new Map();
                              categories.forEach((cat, idx) => {
                                if (!categoryColorMap.has(cat.label)) {
                                  const colorIndex = categoryColorMap.size % colorPalette.length;
                                  categoryColorMap.set(cat.label, cat.color || colorPalette[colorIndex]);
                                }
                              });

                              const arcData = categories.map((cat, idx) => {
                                const value = cat.value || 0;
                                const slice = value / total;
                                const angle = slice * Math.PI * 2;
                                const endAngle = startAngle + angle;

                                const midAngle = startAngle + angle / 2;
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
                                  percentage
                                };
                              });

                              const arcs = arcData.map((arc) => {
                                const startAngle = arc.midAngle - arc.angle / 2;
                                const endAngle = arc.midAngle + arc.angle / 2;

                                // Inner radius points
                                const innerX1 = cx + innerRadius * Math.cos(startAngle);
                                const innerY1 = cy + innerRadius * Math.sin(startAngle);
                                const innerX2 = cx + innerRadius * Math.cos(endAngle);
                                const innerY2 = cy + innerRadius * Math.sin(endAngle);

                                // Outer radius points
                                const outerX1 = cx + outerRadius * Math.cos(startAngle);
                                const outerY1 = cy + outerRadius * Math.sin(startAngle);
                                const outerX2 = cx + outerRadius * Math.cos(endAngle);
                                const outerY2 = cy + outerRadius * Math.sin(endAngle);

                                const largeArc = arc.angle > Math.PI ? 1 : 0;

                                // Create donut path: start at inner, line to outer, arc outer, line to inner, arc inner, close
                                const path = `M ${innerX1} ${innerY1} L ${outerX1} ${outerY1} A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${outerX2} ${outerY2} L ${innerX2} ${innerY2} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${innerX1} ${innerY1} Z`;

                                const color = categoryColorMap.get(arc.cat.label) || colorPalette[arc.idx % colorPalette.length];

                                return {
                                  path,
                                  color,
                                  category: arc.cat.label,
                                  amount: arc.value,
                                  percentage: arc.percentage
                                };
                              });

                              return (
                                <>
                                  <svg
                                    width="160"
                                    height="160"
                                    viewBox="0 0 160 160"
                                    className="drop-shadow-sm"
                                    onMouseLeave={() => setHoveredCategory(null)}
                                  >
                                    {arcs.map((a, i) => (
                                      <motion.g key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }}>
                                        <path
                                          d={a.path}
                                          fill={a.color}
                                          stroke="#ffffff"
                                          strokeWidth="2"
                                          className="transition-opacity cursor-pointer hover:opacity-80"
                                          onMouseEnter={(e) => {
                                            setHoveredCategory({ name: a.category, value: a.amount, color: a.color });
                                            setTooltipPos({ x: e.clientX, y: e.clientY });
                                          }}
                                          onMouseMove={(e) => {
                                            setTooltipPos({ x: e.clientX, y: e.clientY });
                                          }}
                                          onMouseLeave={() => setHoveredCategory(null)}
                                        />
                                      </motion.g>
                                    ))}

                                    {/* Center circle - Always show Total */}
                                    <circle cx={cx} cy={cy} r="36" fill="#ffffff" stroke="#e5e7eb" strokeWidth="1.5" />
                                    <text x={cx} y={cy - 4} fontSize="9" fontWeight="bold" textAnchor="middle" fill="#374151">
                                      Total
                                    </text>
                                    <text x={cx} y={cy + 10} fontSize="11" fontWeight="bold" textAnchor="middle" fill="#1f2937">
                                      {formatCurrency(monthlyTotalSpending).replace('$', '')}
                                    </text>
                                  </svg>

                                  {/* Floating Black Tooltip Portal */}
                                  {hoveredCategory && createPortal(
                                    <div
                                      className="fixed z-[9999] pointer-events-none bg-black/90 text-white px-3 py-2 rounded-lg shadow-xl backdrop-blur-sm border border-white/20"
                                      style={{
                                        left: tooltipPos.x + 15,
                                        top: tooltipPos.y - 15,
                                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.2)'
                                      }}
                                    >
                                      <div className="flex items-center gap-2 mb-1">
                                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: hoveredCategory.color }}></div>
                                        <span className="text-xs font-bold uppercase tracking-wide">{hoveredCategory.name}</span>
                                      </div>
                                      <div className="text-sm font-black pl-4">
                                        {formatCurrency(hoveredCategory.value)}
                                      </div>
                                    </div>,
                                    document.body
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        ) : (
                          <div className="w-[160px] h-[160px] flex items-center justify-center text-gray-500 text-xs">
                            No data
                          </div>
                        )}
                      </div>

                      {/* Category names beside the chart */}
                      <div className="flex-1 space-y-1 pt-4 mt-4 ml-5">
                        {monthlyOverviewDonutData.map((item, index) => {
                          return (
                            <div
                              key={item.label}
                              className="flex items-center gap-2"
                            >
                              {/* Colored square/dot matching the chart segment */}
                              <div
                                className="w-3 h-3 rounded-sm flex-shrink-0"
                                style={{
                                  backgroundColor: item.color,
                                }}
                              />
                              {/* Category name */}
                              <span className="text-xs font-medium text-gray-700">
                                {item.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Right: Budget Progress */}
                    <div className="flex-shrink-0 -mr-1 -ml-4">
                      <div
                        className="relative space-y-2 p-2 rounded-lg border border-gray-200 overflow-hidden"
                        style={{
                          backgroundColor: 'rgba(255, 255, 255, 1)',
                          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15), 0 2px 4px rgba(0, 0, 0, 0.1)'
                        }}
                      >
                        {/* Shiny effect overlay - matching January 2026 box */}
                        <div className="absolute inset-0 bg-gradient-to-b from-white/30 via-transparent to-transparent rounded-lg pointer-events-none" />
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent rounded-lg pointer-events-none" />
                        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/50 to-transparent pointer-events-none" />

                        <div className="relative z-10 text-[10px] font-medium text-gray-700 tracking-tight">Budget Progress</div>
                        <div className="relative z-10 space-y-3">
                          <div className="relative">
                            <Progress
                              value={Math.round(monthlyBudgetPercentage)}
                              className="h-4 bg-gray-200 border border-gray-300"
                            />
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                              <span className="text-[10px] font-bold text-gray-900">{Math.round(monthlyBudgetPercentage)}%</span>
                            </div>
                          </div>
                          <div className="flex items-center justify-between text-[9px] text-gray-600">
                            <span>Spent: {formatCurrency(monthlyExpenseRatio?.monthlyExpenses || 0)}</span>
                            <span>Budget: {formatCurrency(totalBudget || 0)}</span>
                          </div>
                        </div>
                        <Button
                          className="relative z-10 w-full bg-gray-100 hover:bg-gray-200 text-gray-700 text-[9px] py-1 h-auto mt-1"
                          onClick={() => setShowGoalForm(true)}
                        >
                          Set Goal
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </motion.div>

          {/* Monthly Budget Overview - Lower Box: Spending vs Income Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="relative rounded-[24px] overflow-hidden md:col-span-3 md:col-start-1 md:row-start-2 md:self-start"
            style={{
              marginTop: '1.5rem',
              position: 'relative',
              top: 0,
              transform: 'translateY(0)',
              minHeight: '310px',
              height: '310px',
              maxHeight: '310px',
              backgroundColor: 'rgba(255, 255, 255, 0.5)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
            }}
          >
            {/* Shiny effect overlay - matching Budget Details style */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

            <Card className="relative z-20 bg-transparent border-0 shadow-none h-full" style={{ isolation: 'isolate' }}>
              <CardContent className="px-5 pt-6 pb-6" style={{ position: 'relative', zIndex: 20, height: '100%', display: 'flex', flexDirection: 'column' }}>
                <div className="text-base font-bold text-gray-800 tracking-tight mb-2">Forecast & Pressure Panel</div>

                {/* Forecast Section */}
                <div className="mb-7">
                  <div className="text-xs text-gray-500 mb-2">Left to spend right now:</div>
                  <div className={`text-xl font-bold ${budgetBurnRate.monthlyBudget - budgetBurnRate.monthlyExpenses >= 0 ? 'text-gray-900' : 'text-red-800'} tracking-tight`}>
                    {(() => {
                      const actualRemaining = budgetBurnRate.monthlyBudget - budgetBurnRate.monthlyExpenses;
                      return `${actualRemaining >= 0 ? '+' : ''}${formatCurrency(actualRemaining)} left in budget`;
                    })()}
                  </div>
                </div>

                {/* Visual Timeline - Dots */}
                <div className="mb-2 pl-1">
                  <div className="flex items-center gap-6 mb-3">
                    <div className="w-[3px] h-14 bg-indigo-400 rounded-full" />
                    <div className="flex gap-4">
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((dot, i) => (
                        <div
                          key={i}
                          className={`w-4 h-4 rounded-full ${i === 0 || i === 4 ? 'bg-indigo-400' : 'bg-gray-200'} border-2 border-white shadow-sm`}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-10">
                    Spending Radar / Days
                  </div>
                </div>

                {/* Pressure Section */}
                <div className="mt-auto space-y-1">
                  <div className="text-xs font-bold text-gray-900">Upcoming Spending Pressure (Next 7-10 Days)</div>
                  <div className="text-[12px] text-gray-500">
                    {(() => {
                      const avgDaily = budgetBurnRate.monthlyExpenses / Math.max(1, daysWorked.days);
                      const next7 = avgDaily * 7;
                      const remaining = Math.max(1, budgetBurnRate.monthlyBudget - budgetBurnRate.monthlyExpenses);
                      const pressure = Math.round((next7 / remaining) * 100);
                      return `Next 7 days will use ${pressure}% of remaining budget`;
                    })()}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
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
                <h2 className="text-sm font-semibold">Add New Goal</h2>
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
                      {['low', 'medium', 'high'].map((p) => (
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
                    <h2 className="text-sm font-bold text-gray-900">Budget Changes Over Time</h2>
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
                            style={{ fontSize: '18px' }}
                          />
                          <YAxis
                            stroke="#6B7280"
                            style={{ fontSize: '18px' }}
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
                        <div className="text-sm font-bold text-gray-900">
                          {formatCurrency(periodSpending)}
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="bg-white border border-gray-200 shadow-sm">
                      <CardContent className="pt-4 pb-4 px-4">
                        <div className="text-sm text-gray-600 mb-1">Budget</div>
                        <div className="text-sm font-bold text-blue-600">
                          {formatCurrency(totalBudget)}
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="bg-white border border-gray-200 shadow-sm">
                      <CardContent className="pt-4 pb-4 px-4">
                        <div className="text-sm text-gray-600 mb-1">Remaining</div>
                        <div className={`text-sm font-bold ${(totalBudget - periodSpending) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {formatCurrency(totalBudget - periodSpending)}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12">
                  <Activity className="w-16 h-16 text-gray-300 mb-4" />
                  <p className="text-gray-500 text-sm font-medium">No data available</p>
                  <p className="text-gray-400 text-sm mt-2">No spending data for the selected time period</p>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>,
        document.body
      )}

      {/* Top Spending Categories Modal */}
      <Dialog open={showTopSpendingModal} onOpenChange={setShowTopSpendingModal}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-gray-900">Top Spending Categories</DialogTitle>
            <DialogDescription className="text-sm text-gray-600">
              Your top 5 categories where you're spending the most money - Last 30 days
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 space-y-3">
            {categorySpendingData && categorySpendingData.categories && categorySpendingData.categories.length > 0 ? (
              categorySpendingData.categories.slice(0, 5).map((cat, idx) => {
                const percentage = categorySpendingData.totalSpending > 0
                  ? Math.round((cat.amount / categorySpendingData.totalSpending) * 100)
                  : 0;

                return (
                  <motion.div
                    key={idx}
                    className="flex items-center justify-between p-4 rounded-lg border border-gray-200 bg-gray-50 hover:bg-indigo-50 hover:border-indigo-200 transition-all"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                        <Store className="w-5 h-5 text-indigo-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-gray-900 truncate">{cat.category || 'Other'}</div>
                        <div className="text-xs text-gray-600">
                          {percentage}% of total spending
                        </div>
                      </div>
                    </div>
                    <div className="text-right ml-4">
                      <div className="text-lg font-bold text-gray-900">${cat.amount.toFixed(2)}</div>
                      <div className="text-xs text-gray-600">Rank #{idx + 1}</div>
                    </div>
                  </motion.div>
                );
              })
            ) : (
              <div className="text-sm text-gray-500 text-center py-8">No spending data available</div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Category Breakdown Details Modal */}
      <Dialog open={showCategoryBreakdownModal} onOpenChange={setShowCategoryBreakdownModal}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-gray-900">Category Breakdown Details</DialogTitle>
            <DialogDescription className="text-sm text-gray-600">
              Visual breakdown of spending categories - Last 30 days
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4">
            <div className="flex flex-col items-center">
              {/* Chart Section */}
              <div className="relative h-80 flex items-center justify-center mb-6 w-full">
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
                  const allCategories = categorySpendingData?.categories || [];
                  const total = allCategories.reduce((sum, c) => sum + (c.amount || 0), 0);
                  if (!total || allCategories.length === 0) {
                    return <div className="text-gray-500">No category data available</div>;
                  }

                  const categories = allCategories.slice(0, 10);
                  const radius = 100;
                  const cx = 150;
                  const cy = 150;
                  let startAngle = 0;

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

                  const categoryColorMap = new Map();
                  categories.forEach((cat, idx) => {
                    if (!categoryColorMap.has(cat.category)) {
                      const colorIndex = categoryColorMap.size % colorPalette.length;
                      categoryColorMap.set(cat.category, colorPalette[colorIndex]);
                    }
                  });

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

                  const adjustedArcs = arcData.map((arc, idx) => {
                    let { labelY, labelX, percentage } = arc;

                    if (percentage <= 1 && labelX > cx) {
                      const labelsAbove = arcData.filter((a, i) =>
                        i < idx &&
                        a.percentage <= 1 &&
                        Math.abs(a.labelX - labelX) < 20 &&
                        a.labelY < labelY &&
                        a.labelX > cx
                      );
                      if (labelsAbove.length > 0) {
                        labelY += 8;
                      }
                    }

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
                  const categories = categorySpendingData?.categories || [];
                  const total = categories.reduce((sum, c) => sum + (c.amount || 0), 0) || 1;
                  if (categories.length === 0) return null;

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
                          className={`flex items-center justify-between p-2.5 rounded-lg border transition-all ${hoveredCategory === cat.category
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
          </div>
        </DialogContent>
      </Dialog>

      {/* Budget Status Summary Modal */}
      <Dialog open={showBudgetStatusModal} onOpenChange={setShowBudgetStatusModal}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-gray-900">Budget Status Summary</DialogTitle>
            <DialogDescription className="text-sm text-gray-600">
              Overview of all your budget categories and their current status
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4">
            {/* Summary Stats */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-red-600">{budgetStatusSummary.overBudget}</div>
                <div className="text-xs text-red-700 font-medium">Over Budget</div>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-amber-600">{budgetStatusSummary.onTrack}</div>
                <div className="text-xs text-amber-700 font-medium">Approaching Limit</div>
              </div>
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-green-600">{budgetStatusSummary.underBudget}</div>
                <div className="text-xs text-green-700 font-medium">Under Budget</div>
              </div>
            </div>

            {/* Budget Categories List */}
            <div className="space-y-3">
              {budgetCategoriesData && (budgetCategoriesData.allDashBudges || budgetCategoriesData.allTrakletCategories) &&
                [...(budgetCategoriesData.allDashBudges || []), ...(budgetCategoriesData.allTrakletCategories || [])].length > 0 ? (
                [...(budgetCategoriesData.allDashBudges || []), ...(budgetCategoriesData.allTrakletCategories || [])]
                  .sort((a, b) => {
                    // Sort by status: over budget first, then approaching, then under
                    const aStatus = a.percentage >= 100 ? 0 : a.percentage >= 80 ? 1 : 2;
                    const bStatus = b.percentage >= 100 ? 0 : b.percentage >= 80 ? 1 : 2;
                    if (aStatus !== bStatus) return aStatus - bStatus;
                    return b.percentage - a.percentage;
                  })
                  .map((cat, idx) => {
                    const Icon = cat.icon;
                    const spentFormatted = formatCurrency(cat.spent);
                    const budgetFormatted = formatCurrency(cat.budget);
                    const percentage = cat.percentage || 0;

                    // Get selected month date range
                    const startOfMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth(), 1);
                    const endOfMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 0);
                    startOfMonth.setHours(0, 0, 0, 0);
                    endOfMonth.setHours(23, 59, 59, 999);

                    // Get category name and transactionCategory for matching
                    const categoryName = cat.name || 'Uncategorized';
                    const categoryNameLower = categoryName.toLowerCase().trim();

                    // Filter transactions for this category in selected month
                    const categoryTransactions = (transactions || []).filter(tx => {
                      // Filter by date (selected month)
                      const txDate = new Date(tx.date || tx.createdAt);
                      if (txDate < startOfMonth || txDate > endOfMonth) return false;

                      // Filter out transfers and non-debit transactions
                      if (isTransferTransaction(tx)) return false;
                      if (!isDebitTransaction(tx)) return false;

                      // Match transaction to category
                      const txCategory = (tx.category || tx.merchantCategory || 'Uncategorized').toLowerCase().trim();
                      const txDescription = (tx.description || tx.merchant || tx.name || '').toLowerCase();

                      // Robust matching logic
                      // 1. Exact or partial category match
                      if (txCategory === categoryNameLower || txCategory.includes(categoryNameLower) || categoryNameLower.includes(txCategory)) return true;

                      // 2. Description/Merchant contains category name
                      if (txDescription.includes(categoryNameLower)) return true;

                      // 3. Common variations and synonyms
                      const commonMatches = {
                        'food': ['dining', 'restaurant', 'groceries', 'supermarket', 'eats', 'grubhub', 'doordash', 'uber eats'],
                        'drinks': ['starbucks', 'coffee', 'cafe', 'bar', 'pub', 'dunkin'],
                        'clothes': ['clothing', 'apparel', 'fashion', 'zara', 'h&m', 'nike', 'adidas', 'shopping'],
                        'subscription': ['subscrip', 'netflix', 'spotify', 'icloud', 'prime', 'apple', 'google'],
                        'transport': ['uber', 'lyft', 'taxi', 'metro', 'train', 'bus', 'fuel', 'gas'],
                        'housing': ['rent', 'mortgage', 'airbnb', 'hotel'],
                        'tech': ['laptop', 'computer', 'software', 'digital', 'electronics', 'best buy', 'apple']
                      };

                      for (const [key, values] of Object.entries(commonMatches)) {
                        if (categoryNameLower.includes(key)) {
                          if (values.some(v => txCategory.includes(v) || txDescription.includes(v))) return true;
                        }
                      }

                      return false;
                    }).map(tx => ({
                      name: tx.description || tx.merchant || tx.name || 'Transaction',
                      amount: getTransactionAmountAbs(tx),
                      date: tx.date || tx.createdAt,
                      id: tx.id || tx._id || `tx_${idx}_${Date.now()}`
                    })).sort((a, b) => new Date(b.date) - new Date(a.date));

                    const transactionCount = categoryTransactions.length;
                    const categoryId = cat.name || `cat_${idx}`;
                    const isExpanded = expandedCategories.has(categoryId);

                    // Determine status color
                    let statusBg = 'bg-green-50';
                    let statusBorder = 'border-green-200';
                    let statusText = 'Under Budget';
                    let iconBg = 'bg-green-100';
                    let iconColor = 'text-green-600';
                    let statusTextColor = 'text-green-700';
                    let percentageColor = 'text-green-600';

                    if (percentage >= 100) {
                      statusBg = 'bg-red-50';
                      statusBorder = 'border-red-200';
                      statusText = 'Over Budget';
                      iconBg = 'bg-red-100';
                      iconColor = 'text-red-600';
                      statusTextColor = 'text-red-700';
                      percentageColor = 'text-red-600';
                    } else if (percentage >= 80) {
                      statusBg = 'bg-amber-50';
                      statusBorder = 'border-amber-200';
                      statusText = 'Approaching Limit';
                      iconBg = 'bg-amber-100';
                      iconColor = 'text-amber-600';
                      statusTextColor = 'text-amber-700';
                      percentageColor = 'text-amber-600';
                    }

                    return (
                      <div key={idx} className="space-y-0">
                        <motion.div
                          className={`rounded-lg border ${statusBorder} ${statusBg} hover:opacity-90 transition-all ${isExpanded ? 'rounded-b-none' : ''}`}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.05 }}
                        >
                          <div className="flex items-center justify-between p-4">
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                              <div className={`w-10 h-10 rounded-full ${iconBg} flex items-center justify-center flex-shrink-0`}>
                                <Icon className={`w-5 h-5 ${iconColor}`} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <div className="font-semibold text-gray-900 truncate">{cat.name}</div>
                                  <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                                    {transactionCount} {transactionCount === 1 ? 'transaction' : 'transactions'}
                                  </span>
                                </div>
                                <div className="text-xs text-gray-600">
                                  {spentFormatted} / {budgetFormatted} ({percentage}%)
                                </div>
                                <div className={`text-xs font-medium ${statusTextColor} mt-0.5`}>
                                  {statusText}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 ml-4">
                              <div className="text-right">
                                <div className={`text-lg font-bold ${percentageColor}`}>{percentage}%</div>
                                <div className="text-xs text-gray-600">Used</div>
                              </div>
                              <button
                                onClick={() => {
                                  setExpandedCategories(prev => {
                                    const newSet = new Set(prev);
                                    if (newSet.has(categoryId)) {
                                      newSet.delete(categoryId);
                                    } else {
                                      newSet.add(categoryId);
                                    }
                                    return newSet;
                                  });
                                }}
                                className="p-1.5 hover:bg-gray-200 rounded-lg transition-colors text-gray-500 hover:text-gray-700 flex-shrink-0"
                                title={isExpanded ? "Collapse transactions" : "Expand transactions"}
                              >
                                <ChevronDown className={`w-5 h-5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                              </button>
                            </div>
                          </div>
                        </motion.div>

                        {/* Expanded Transactions List */}
                        {isExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className={`rounded-b-lg border ${statusBorder} ${statusBg} border-t-0`}
                          >
                            <div className="px-4 py-3 space-y-2 max-h-[300px] overflow-y-auto" style={{
                              scrollbarWidth: 'thin',
                              scrollbarColor: '#d1d5db #f3f4f6'
                            }}>
                              {transactionCount > 0 ? (
                                categoryTransactions.map((tx, txIdx) => (
                                  <div key={tx.id || txIdx} className="flex items-center justify-between text-sm py-2 border-b border-gray-200 last:border-b-0">
                                    <div className="flex-1 min-w-0">
                                      <div className="font-medium text-gray-900 truncate">{tx.name}</div>
                                      <div className="text-xs text-gray-500">
                                        {format(new Date(tx.date), 'MMM d, yyyy')}
                                      </div>
                                    </div>
                                    <div className="ml-4 text-right flex-shrink-0">
                                      <div className="font-semibold text-gray-900">
                                        ${formatCurrency(tx.amount)}
                                      </div>
                                    </div>
                                  </div>
                                ))
                              ) : (
                                <div className="text-sm text-gray-500 text-center py-4">
                                  No transactions found for this category this month
                                </div>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </div>
                    );
                  })
              ) : (
                <div className="text-sm text-gray-500 text-center py-8">
                  No budget categories found. Create a budget to get started.
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* AI Budget Recommendations Dialog */}
      <Dialog open={showAIModal} onOpenChange={setShowAIModal}>
        <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              AI Budget Assistant
            </DialogTitle>
            <DialogDescription>
              {aiRecommendations
                ? `Based on your ${aiConfig.method === 'ai-powered' ? 'spending patterns' : 'financial goals'}, we recommend the following monthly allocations.`
                : "Configure how you want AI to generate your budget recommendations."}
            </DialogDescription>
          </DialogHeader>

          {!aiRecommendations ? (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium">Generation Method</Label>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    { id: 'ai-powered', label: 'AI-Powered', desc: 'Intelligent optimization based on your deep spending patterns' },
                    { id: '50/30/20', label: '50/30/20 Rule', desc: 'The gold standard of budgeting: 50% Needs, 30% Wants, 20% Savings' },
                    { id: 'zero-based', label: 'Zero-Based', desc: 'Every dollar has a job: meticulous allocation based on historical trends' }
                  ].map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setAiConfig({ ...aiConfig, method: m.id })}
                      className={`text-left p-3 rounded-lg border transition-all ${aiConfig.method === m.id
                        ? 'border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600'
                        : 'border-gray-200 hover:border-indigo-300 hover:bg-gray-50'
                        }`}
                    >
                      <div className="font-semibold text-sm text-gray-900">{m.label}</div>
                      <div className="text-xs text-gray-500">{m.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">Lookback Period (Days)</Label>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min="30"
                    max="180"
                    step="30"
                    value={aiConfig.lookbackDays}
                    onChange={(e) => setAiConfig({ ...aiConfig, lookbackDays: parseInt(e.target.value) })}
                    className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                  <span className="text-sm font-bold text-indigo-600 w-12 text-right">{aiConfig.lookbackDays}d</span>
                </div>
              </div>

              <Button
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white mt-4 flex items-center justify-center gap-2 h-11"
                onClick={handleGenerateAIBudget}
                disabled={isAIGenerating}
              >
                {isAIGenerating ? (
                  <>
                    <Sparkles className="w-4 h-4 animate-spin" />
                    Analyzing Patterns...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Generate AI Budget
                  </>
                )}
              </Button>
            </div>
          ) : (
            <div className="space-y-6 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-indigo-50 rounded-lg border border-indigo-100">
                  <div className="text-xs text-indigo-600 font-medium uppercase">Generation Method</div>
                  <div className="text-sm font-bold text-indigo-900">
                    {(aiRecommendations.method?.replace(/-/g, ' ') || 'AI Powered').toUpperCase()}
                  </div>
                </div>
                <div className="p-3 bg-green-50 rounded-lg border border-green-100">
                  <div className="text-xs text-green-600 font-medium uppercase">Total Recommended</div>
                  <div className="text-sm font-bold text-green-900">
                    {formatCurrency(Math.abs(aiRecommendations.totalBudget))}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between border-b pb-1">
                  <h3 className="text-sm font-semibold text-gray-700">Category Recommendations</h3>
                  <button
                    onClick={() => setAiRecommendations(null)}
                    className="text-xs text-indigo-600 hover:underline"
                  >
                    Adjust Settings
                  </button>
                </div>
                <div className="space-y-2">
                  {aiRecommendations.categories?.map((cat, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-md transition-colors border border-transparent hover:border-gray-200">
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-gray-900">{cat.name}</span>
                        <span className="text-xs text-gray-500 italic">{cat.description}</span>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold text-gray-900">{formatCurrency(Math.abs(cat.budgetAmount))}</div>
                        {cat.confidenceScore && (
                          <div className="text-[10px] text-gray-400">confidence: {Math.round(cat.confidenceScore * 100)}%</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button variant="outline" onClick={() => setShowAIModal(false)}>
                  Close
                </Button>
                <Button
                  className="bg-indigo-600 hover:bg-indigo-700 text-white"
                  onClick={() => {
                    // Update budget with recommendations
                    if (aiRecommendations.categories) {
                      const updatedCategories = aiRecommendations.categories.map(c => ({
                        name: c.name,
                        budget: Math.abs(c.budgetAmount),
                        categoryType: 'discretionary'
                      }));
                      saveBudget({
                        amount: Math.abs(aiRecommendations.totalBudget),
                        categories: updatedCategories,
                        generationMethod: aiRecommendations.method
                      });
                      setShowAIModal(false);
                      toast.success("Budget updated with AI recommendations!");
                    }
                  }}
                >
                  Apply Recommendations
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Detailed Agenda Modal */}
      <Dialog open={showAgendaModal} onOpenChange={setShowAgendaModal}>
        <DialogContent className="sm:max-w-4xl max-h-[85vh] overflow-hidden flex flex-col p-6 rounded-[32px] border-white/40 shadow-2xl" style={{ backgroundColor: 'rgba(255, 255, 255, 0.95)', backdropFilter: 'blur(20px)' }}>
          <DialogHeader className="pb-4 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">
                  Agenda Details
                </DialogTitle>
                <DialogDescription className="text-gray-500 font-medium">
                  {format(selectedMonth, 'MMMM yyyy')} • {agendaItems.length} Items
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* Add New Item Form */}
          <div className="bg-white/80 p-6 rounded-[32px] border border-gray-100/50 mt-4 shadow-xl backdrop-blur-md relative z-20">
            <div className="grid grid-cols-12 gap-5 items-end">
              <div className="col-span-3">
                <label className="text-[11px] font-bold text-gray-400 mb-2.5 block uppercase tracking-[0.1em] pl-1">DATE</label>
                <DatePickerComponent
                  value={agendaForm.date}
                  onChange={date => setAgendaForm({ ...agendaForm, date: format(date, 'yyyy-MM-dd') })}
                  triggerClassName="w-full h-12 text-sm font-semibold text-gray-700 bg-white border-gray-200/60 rounded-2xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all shadow-sm"
                />
              </div>
              <div className="col-span-3">
                <label className="text-[11px] font-bold text-gray-400 mb-2.5 block uppercase tracking-[0.1em] pl-1">BUDGET</label>
                <ModernDropdown
                  options={categories.map(cat => ({
                    value: cat.name || cat.category || 'Uncategorized',
                    label: cat.name || cat.category || 'Uncategorized'
                  }))}
                  value={agendaForm.category}
                  onChange={val => setAgendaForm({ ...agendaForm, category: val })}
                  placeholder="Select Category"
                  triggerClassName="w-full h-12 rounded-2xl border-gray-200/60 bg-white shadow-sm"
                />
              </div>
              <div className="col-span-4">
                <label className="text-[11px] font-bold text-gray-400 mb-2.5 block uppercase tracking-[0.1em] pl-1">DESCRIPTION</label>
                <input
                  type="text"
                  placeholder="Task"
                  value={agendaForm.text}
                  onChange={e => setAgendaForm({ ...agendaForm, text: e.target.value })}
                  className="w-full h-12 text-sm font-semibold text-gray-700 bg-white border-gray-200/60 rounded-2xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all placeholder:text-gray-300 px-5 shadow-sm"
                />
              </div>
              <div className="col-span-1">
                <label className="text-[11px] font-bold text-gray-400 mb-2.5 block uppercase tracking-[0.1em] pl-1">AMOUNT</label>
                <input
                  type="number"
                  placeholder="0"
                  value={agendaForm.amount}
                  onChange={e => setAgendaForm({ ...agendaForm, amount: e.target.value })}
                  className="w-full h-12 text-sm font-bold text-gray-700 bg-white border-gray-200/60 rounded-2xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all placeholder:text-gray-300 text-center shadow-sm"
                />
              </div>
              <div className="col-span-1">
                <Button
                  onClick={addRichAgendaItem}
                  className="h-12 w-full rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white shadow-lg shadow-purple-200/50 flex items-center justify-center transition-all hover:scale-[1.05] active:scale-[0.95]"
                >
                  <Plus className="w-6 h-6 stroke-[3]" />
                </Button>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto mt-4 pr-2 custom-scrollbar">
            <div className="space-y-6">
              <table className="w-full border-separate border-spacing-y-2">
                <thead>
                  <tr className="text-left text-xs font-semibold text-gray-400 uppercase tracking-widest">
                    <th className="px-6 py-3">DATE</th>
                    <th className="px-4 py-3">BUDGET</th>
                    <th className="px-4 py-3">TRANSACTION</th>
                    <th className="px-6 py-3 text-right">AMOUNT</th>
                  </tr>
                </thead>
                <tbody className="space-y-4">
                  {groupedAgendaByDate.length > 0 ? (
                    groupedAgendaByDate.map((group, groupIdx) => (
                      <React.Fragment key={group.date}>
                        {/* Group Items */}
                        {group.items.map((item, itemIdx) => (
                          <motion.tr
                            key={item.id || itemIdx}
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: itemIdx * 0.02 + groupIdx * 0.05 }}
                            className="group transition-all"
                          >
                            {itemIdx === 0 ? (
                              <>
                                <td className="px-6 py-4 text-white font-bold text-[13px] bg-gradient-to-r from-blue-600/90 to-cyan-500/90 rounded-l-2xl shadow-sm relative z-10 backdrop-blur-md">
                                  {group.formattedDate}
                                </td>
                                <td className="px-4 py-4 text-white font-bold text-[13px] bg-cyan-500/90 relative z-10 backdrop-blur-md">
                                  {item.category?.toUpperCase() || 'GENERAL'}
                                </td>
                                <td className="px-4 py-4 text-white font-medium text-[13px] bg-gradient-to-r from-cyan-500/90 to-cyan-400/90 relative z-10 backdrop-blur-md">
                                  {item.text}
                                </td>
                                <td className="px-6 py-4 text-white font-bold text-[13px] text-right bg-gradient-to-r from-cyan-400/90 to-cyan-300/10 rounded-r-2xl shadow-sm relative z-10 backdrop-blur-md">
                                  ${parseFloat(item.amount || 0).toFixed(2)}
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="px-6 py-3"></td>
                                <td className="px-4 py-3 text-gray-500 text-[13px] font-bold uppercase tracking-wider">
                                  {item.category || 'General'}
                                </td>
                                <td className="px-4 py-3 text-gray-700 text-[13px] font-medium">
                                  {item.text}
                                </td>
                                <td className="px-6 py-3 text-gray-900 font-bold text-[13px] text-right">
                                  ${parseFloat(item.amount || 0).toFixed(2)}
                                </td>
                              </>
                            )}
                          </motion.tr>
                        ))}
                      </React.Fragment>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" className="text-center py-12 text-gray-300 font-medium">
                        No agenda items found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-gray-100 flex justify-end">
            <Button
              variant="outline"
              onClick={() => setShowAgendaModal(false)}
              className="rounded-2xl px-10 hover:bg-gray-50 border-gray-200 font-bold text-gray-700 h-11"
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </PageWrapper>
  );
}

