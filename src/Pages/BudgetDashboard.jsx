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
import BudgetSummaryModal from '../components/budget/BudgetSummaryModal';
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
  Trash2,
  LayoutGrid,
  FileText
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../components/ui/dialog';
import { TransactionService } from '../services/api/transactionService';
import { useBills } from '../hooks/useBills';
import { useReceipts } from '../hooks/useReceipts';
import { useTransactions } from '../hooks/useTransactions';

// Helper to format category names for display (from "food_and_drink" to "Food & Drink")
const formatCategoryName = (name) => {
  if (!name) return 'Other';
  return name
    .split(/[_ ]+/)
    .map(word => {
      const lowerWord = word.toLowerCase();
      if (lowerWord === 'and') return '&';
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
};

export default function BudgetDashboard() {
  const { user, isAuthenticated } = useAuth();
  const { transactions: contextTransactions } = useFinancialDataContext();
  const { budget, categories, loading: budgetLoading, fetchBudget, saveBudget, updateBudget } = useBudget({ autoFetch: true });
  const { goals } = useGoals({}, true);

  // Recommendation Editing State
  const [editingRecommendation, setEditingRecommendation] = useState(null);
  const [isEditRecModalOpen, setIsEditRecModalOpen] = useState(false);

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
      })) : []),
      // Include "proper" paid bills that match budget categories
      ...(Array.isArray(bills) ? bills.filter(bill => {
        if (bill.status !== 'paid') return false;

        const billCategory = (bill.category || '').toLowerCase();
        const billName = (bill.name || bill.vendor || '').toLowerCase();

        // Filter for "proper" bills that match existing budget categories
        const budgetCategoryNames = (categories || []).map(cat =>
          (cat.name || cat.category || 'Uncategorized').toLowerCase().trim()
        );

        return budgetCategoryNames.some(budgetCat => {
          if (!budgetCat || budgetCat === 'uncategorized') return false;

          // Basic matching
          if (billCategory === budgetCat ||
            billCategory.includes(budgetCat) ||
            budgetCat.includes(billCategory) ||
            billName.includes(budgetCat)) return true;

          // Robust matching with synonyms
          const commonMatches = {
            'food': ['dining', 'restaurant', 'groceries', 'supermarket', 'eats', 'grubhub', 'doordash', 'uber eats'],
            'drinks': ['starbucks', 'coffee', 'cafe', 'bar', 'pub', 'dunkin'],
            'clothes': ['clothing', 'apparel', 'fashion', 'zara', 'h&m', 'nike', 'adidas', 'shopping'],
            'subscription': ['subscrip', 'netflix', 'spotify', 'icloud', 'prime', 'apple', 'google', 'subscription'],
            'transport': ['uber', 'lyft', 'taxi', 'metro', 'train', 'bus', 'fuel', 'gas'],
            'housing': ['rent', 'mortgage', 'airbnb', 'hotel'],
            'tech': ['laptop', 'computer', 'software', 'digital', 'electronics', 'best buy', 'apple']
          };

          for (const [key, values] of Object.entries(commonMatches)) {
            if (budgetCat.includes(key)) {
              if (values.some(v => billCategory.includes(v) || billName.includes(v))) {
                return true;
              }
            }
          }

          return false;
        });
      }).map(bill => ({
        id: `bill_${bill.id || bill._id || Date.now()}`,
        amount: -(Math.abs(bill.amount || 0)),
        date: bill.lastPaidDate || bill.nextDueDate || bill.dueDate,
        description: bill.name || bill.vendor || 'Bill Payment',
        category: bill.category || 'Bills & Utilities',
        type: 'expense',
        transaction_type: 'debit',
        source: 'bill',
        isBill: true
      })) : [])
    ];

    const unique = combined.filter((tx, index, self) =>
      index === self.findIndex(t => t.id === tx.id)
    ).sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));

    return unique;
  }, [contextTransactions, hookTransactions, receipts, bills, categories]);

  const transactions = allTransactions;

  const [timePeriod, setTimePeriod] = useState('month');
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
  const [showSummaryModal, setShowSummaryModal] = useState(false);

  const [goalFormError, setGoalFormError] = useState('');
  const [isAIGenerating, setIsAIGenerating] = useState(false);
  const [aiRecommendations, setAiRecommendations] = useState(() => {
    try {
      const saved = localStorage.getItem('budget_ai_recommendations');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      console.error("Error loading AI recommendations from localStorage:", e);
      return null;
    }
  });
  const [showAIModal, setShowAIModal] = useState(false);
  const [aiConfig, setAiConfig] = useState({
    method: 'ai-powered',
    lookbackDays: 90,
    autoCreate: false
  });
  const [showAIConfig, setShowAIConfig] = useState(false);
  const [agendaItems, setAgendaItems] = useState([]);
  const [newTodo, setNewTodo] = useState('');
  const [agendaForm, setAgendaForm] = useState({
    text: '',
    amount: '',
    category: 'General',
    date: format(new Date(), 'yyyy-MM-dd')
  });
  const [editingItemId, setEditingItemId] = useState(null);

  const resetAgendaForm = () => {
    setAgendaForm({
      text: '',
      amount: '',
      category: 'General',
      date: format(new Date(), 'yyyy-MM-dd')
    });
    setEditingItemId(null);
  };

  const handleEditClick = (item) => {
    setAgendaForm({
      text: item.text,
      amount: item.amount || '',
      category: item.category || 'General',
      date: format(new Date(item.date || item.dueDate), 'yyyy-MM-dd')
    });
    setEditingItemId(item.id);
  };

  const toggleTodo = async (id) => {
    // Find the item to toggle
    const itemToToggle = agendaItems.find(item => item.id === id);
    if (!itemToToggle) return;

    // Optimistic update
    const previousItems = [...agendaItems];
    const updatedItems = agendaItems.map(item =>
      item.id === id ? { ...item, completed: !item.completed } : item
    );
    setAgendaItems(updatedItems);

    try {
      const response = await BudgetService.updateAgendaItem(id, {
        completed: !itemToToggle.completed
      });

      if (!response.success) {
        // Revert on failure
        setAgendaItems(previousItems);
        toast.error('Failed to update item status');
      }
    } catch (error) {
      console.error('Error toggling agenda item:', error);
      // Revert on error
      setAgendaItems(previousItems);
      toast.error('An error occurred');
    }
  };

  const deleteTodo = async (id) => {
    // Optimistic delete
    const previousItems = [...agendaItems];
    setAgendaItems(items => items.filter(item => item.id !== id));

    try {
      const response = await BudgetService.deleteAgendaItem(id);
      if (response.success) {
        toast.success('Agenda item deleted');
      } else {
        // Revert
        setAgendaItems(previousItems);
        toast.error(response.error || 'Failed to delete item');
      }
    } catch (error) {
      console.error('Error deleting item:', error);
      setAgendaItems(previousItems);
      toast.error('An error occurred');
    }
  };

  const addTodo = async (e) => {
    if ((e.key === 'Enter' || e.type === 'click') && newTodo.trim() && user?.id) {
      const agendaData = {
        text: newTodo,
        completed: false,
        dueDate: new Date().toISOString(), // Default to today
        priority: 'medium', // Default priority
        category: 'general' // Default category
      };

      try {
        const response = await BudgetService.createAgendaItem(user.id, agendaData);
        if (response.success) {
          setAgendaItems([...agendaItems, response.data]);
          setNewTodo('');
          toast.success('Agenda item added');
        } else {
          toast.error(response.error || 'Failed to add item');
        }
      } catch (error) {
        console.error('Error adding agenda item:', error);
        toast.error('An error occurred');
      }
    }
  };

  const addRichAgendaItem = async () => {
    if (!agendaForm.text.trim()) return;

    if (editingItemId) {
      // Update existing item
      const updates = {
        text: agendaForm.text,
        amount: parseFloat(agendaForm.amount) || 0,
        category: agendaForm.category || 'General',
        dueDate: new Date(agendaForm.date).toISOString()
      };

      try {
        const response = await BudgetService.updateAgendaItem(editingItemId, updates);
        if (response.success) {
          setAgendaItems(prev => prev.map(item => item.id === editingItemId ? response.data : item));
          toast.success('Agenda item updated');
          resetAgendaForm();
        } else {
          toast.error(response.error || 'Failed to update item');
        }
      } catch (error) {
        console.error('Error updating agenda item:', error);
        toast.error('An error occurred');
      }
    } else {
      // Create new item
      const newItem = {
        text: agendaForm.text,
        amount: parseFloat(agendaForm.amount) || 0,
        category: agendaForm.category || 'General',
        dueDate: new Date(agendaForm.date).toISOString(),
        priority: 'medium',
        completed: false
      };

      try {
        const response = await BudgetService.createAgendaItem(user.id, newItem);
        if (response.success) {
          setAgendaItems(prev => [...prev, response.data]);
          toast.success('Agenda item added');
          resetAgendaForm();
        } else {
          toast.error(response.error || 'Failed to add item');
        }
      } catch (error) {
        console.error('Error creating agenda item:', error);
        toast.error('An error occurred');
      }
    }
  };

  const handleSaveRecommendation = async () => {
    if (!editingRecommendation) return;

    // 1. Update local state
    const currentCategories = [...(aiRecommendations.categories || [])];
    const index = editingRecommendation.originalIndex;

    if (index >= 0 && index < currentCategories.length) {
      currentCategories[index] = {
        ...currentCategories[index],
        name: editingRecommendation.name,
        budgetAmount: parseFloat(editingRecommendation.budgetAmount),
        description: editingRecommendation.description
      };

      setAiRecommendations({
        ...aiRecommendations,
        categories: currentCategories
      });

      // 2. Call API
      try {
        await BudgetService.updateBudgetRecommendations({
          recommendations: currentCategories,
          metadata: {
            version: "2.0",
            lastUpdated: new Date().toISOString()
          }
        });
        toast.success("Recommendation updated");
        setIsEditRecModalOpen(false);
      } catch (error) {
        console.error("Failed to update recommendation:", error);
        toast.error("Failed to save changes");
      }
    }
  };
  const goalCategories = [
    { value: "emergency", label: "Emergency Fund", icon: AlertTriangle, iconColor: "text-red-500" },
    { value: "general", label: "General Savings", icon: DollarSign, iconColor: "text-yellow-600" },
    { value: "vacation", label: "Vacation", icon: Plane, iconColor: "text-blue-500" },
    { value: "house", label: "Home Down Payment", icon: Home, iconColor: "text-green-600" },
    { value: "car", label: "Car Purchase", icon: Car, iconColor: "text-orange-500" },
    { value: "education", label: "Education", icon: GraduationCap, iconColor: "text-purple-500" },
    { value: "retirement", label: "Retirement", icon: Umbrella, iconColor: "text-pink-500" },
    { value: "other", label: "Other", icon: LayoutGrid, iconColor: "text-gray-500" }
  ];

  // Grouped Agenda Items for the Modal
  const groupedAgendaByDate = useMemo(() => {
    const startOfMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth(), 1);
    const endOfMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 0);
    startOfMonth.setHours(0, 0, 0, 0);
    endOfMonth.setHours(23, 59, 59, 999);

    // Filter by selected month
    const filtered = agendaItems.filter(item => {
      const dateStr = item.date || item.dueDate;
      if (!dateStr) return false;
      const itemDate = new Date(dateStr);
      return itemDate >= startOfMonth && itemDate <= endOfMonth;
    });

    const grouped = {};
    filtered.forEach(item => {
      // Handle potential invalid dates safely
      let dateKey;
      try {
        const dateStr = item.date || item.dueDate;
        dateKey = format(new Date(dateStr), 'yyyy-MM-dd');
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

  // Fetch agenda items on mount using the new API endpoint
  useEffect(() => {
    const fetchAgenda = async () => {
      if (user?.id) {
        try {
          const response = await BudgetService.getBudgetAgenda(user.id);
          if (response.success) {
            setAgendaItems(response.data);
          }
        } catch (error) {
          console.error('Failed to fetch agenda items:', error);
          // Fallback to empty array or keep default state if needed
          setAgendaItems([]);
        }
      }
    };

    fetchAgenda();
  }, [user?.id]);

  // Initial Data Fetch
  useEffect(() => {
    if (user?.id && fetchBudget) {
      fetchBudget();
    }
  }, [user?.id, fetchBudget]);

  // Persist AI recommendations to localStorage
  useEffect(() => {
    if (aiRecommendations) {
      localStorage.setItem('budget_ai_recommendations', JSON.stringify(aiRecommendations));
    }
  }, [aiRecommendations]);

  const handleGenerateAIBudget = async () => {
    if (!user?.id) return;

    setIsAIGenerating(true);
    try {
      const response = await BudgetService.generateAIBudget(user.id, aiConfig);
      if (response.success) {
        setAiRecommendations(response.data);
        setShowAIConfig(false);
        setShowAIModal(true);
        toast.success("Budget recommendations generated!");
      } else {
        toast.error(response.error || "Failed to generate budget");
      }
    } catch (error) {
      console.error("Error generating AI budget:", error);
      toast.error("An error occurred while generating budget");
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

        // Use Current Month (1st to Now) for Budget alignment
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        startOfMonth.setHours(0, 0, 0, 0);

        const daysAgo = startOfMonth; // For compatibility with existing var name
        const startDate = startOfMonth.toISOString().split('T')[0];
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
          const rawAmount = getTransactionAmountAbs(tx);
          const category = tx.category || 'Transaction Expenses';
          byCategory.set(category, (byCategory.get(category) || 0) + rawAmount);
          totalSpending += rawAmount;
          itemCount += 1;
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
        toast.success('Budget updated successfully');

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
        toast.success('Goal created successfully');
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
        toast.success('Budget deleted successfully');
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

      return categories.slice(0, 5).map(cat => {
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
      .slice(0, 5);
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


  // Calculate days worked through the month
  const daysWorked = useMemo(() => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const daysPassed = Math.floor((now - startOfMonth) / (1000 * 60 * 60 * 24)) + 1;
    const totalDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return { days: daysPassed, total: totalDays, percentage: (daysPassed / totalDays) * 100 };
  }, []);

  // Calculate actual spending in last 7 days for realistic projections
  const last7DaysSpending = useMemo(() => {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000));
    return (allTransactions || [])
      .filter(tx => {
        const d = new Date(tx.date || tx.createdAt);
        return d >= sevenDaysAgo && isDebitTransaction(tx) && !isTransferTransaction(tx);
      })
      .reduce((sum, tx) => sum + getTransactionAmountAbs(tx), 0);
  }, [allTransactions]);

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
      if (name.includes('tech')) return Laptop;
      return LayoutGrid;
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

    // Merge AI Recommendations if available
    let mergedCategories = [...allCategories];

    if (aiRecommendations && aiRecommendations.categories) {
      const existingNames = new Set(allCategories.map(c => (c.name || '').toLowerCase().trim()));

      const aiCats = aiRecommendations.categories.filter(aiCat => {
        return !existingNames.has((aiCat.name || '').toLowerCase().trim());
      }).map(aiCat => {
        // Calculate actual spending for this recommendation
        const spendingCat = categorySpendingData?.categories?.find(
          c => (c.category || '').toLowerCase() === (aiCat.name || '').toLowerCase()
        );
        const spentAmount = spendingCat ? spendingCat.amount : 0;
        const budgetAmount = Math.abs(aiCat.budgetAmount);
        const percentage = budgetAmount > 0 ? (spentAmount / budgetAmount) * 100 : 0;

        return {
          name: aiCat.name,
          spent: spentAmount,
          budget: budgetAmount,
          percentage: Math.round(percentage),
          icon: getCategoryIcon(aiCat.name),
          categoryType: 'ai-recommended',
          originalCategory: aiCat
        };
      });

      mergedCategories = [...mergedCategories, ...aiCats];
    }

    // Distribute categories evenly between left and right, alternating
    // Show only first 6 categories initially (3 on left, 3 on right) to include AI ones
    const dashBudges = [];
    const trakletCategories = [];

    mergedCategories.forEach((cat, index) => {
      if (index % 2 === 0) {
        // Even indices go to left (Dash Budges)
        dashBudges.push(cat);
      } else {
        // Odd indices go to right (Traklet Categories)
        trakletCategories.push(cat);
      }
    });

    const totalCategories = dashBudges.length + trakletCategories.length;

    // Limit display to first 6 categories (3 on each side)
    const displayDashBudges = dashBudges.slice(0, 3);
    const displayTrakletCategories = trakletCategories.slice(0, 3);

    return {
      dashBudges: displayDashBudges,
      trakletCategories: displayTrakletCategories,
      totalCategories,
      allDashBudges: dashBudges,
      allTrakletCategories: trakletCategories
    };
  }, [categories, transactions, getDateRange, aiRecommendations, categorySpendingData]);

  // Monthly Overview Donut Chart Data - Derived from the same logic as Budget Categories
  const monthlyOverviewDonutData = useMemo(() => {
    if (!budgetCategoriesData) return [];

    // Combine both left and right columns to get the full list shown in Budget Categories
    const allCategories = [
      ...(budgetCategoriesData.allDashBudges || []),
      ...(budgetCategoriesData.allTrakletCategories || [])
    ];

    const colorPalette = [
      '#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#6366F1', '#EF4444', '#14B8A6',
      '#ef4444', '#f97316', '#eab308', '#84cc16', '#22c55e', '#10b981', '#14b8a6', '#06b6d4',
      '#7c3aed', '#6d28d9', '#5b21b6', '#4c1d95', '#3730a3'
    ];

    // Map to donut chart format and assign colors immediately
    return allCategories.map((cat, index) => ({
      label: cat.name,
      value: cat.spent,
      color: colorPalette[index % colorPalette.length],
      categoryType: cat.categoryType
    }));
  }, [budgetCategoriesData]);

  const monthlyTotalSpending = monthlyOverviewDonutData.reduce((sum, item) => sum + item.value, 0);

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
      wrapperClassName="overflow-auto bg-[#F5F5FA] pb-5"
      contentClassName="space-y-6 w-full max-w-[1800px]"
    >
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="-mb-3 pb-3 border-b border-gray-300 -mx-6 px-6 -mt-3 flex items-center justify-between"
      >
        <div>
          <h1 className="text-lg font-bold text-slate-900">
            Budget
          </h1>
          <p className="text-gray-600 mt-1 text-[13.5px] font-medium">
            Manage your spending limits and track expenses across categories.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-sm"
            onClick={() => setShowSummaryModal(true)}
          >
            <FileText className="w-4 h-4 mr-2" />
            Summary
          </Button>
        </div>
      </motion.div>

      <div
        className="rounded-[24px] pt-0 pb-5"
      >
        {/* Header Section - Single Row */}
        <motion.div
          whileHover={{ y: -5 }}
          transition={{ duration: 0.3 }}
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-5 relative rounded-2xl bg-white border border-slate-100 px-6 py-3 overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-300"
        >

          <div className="relative z-10 flex flex-row items-center justify-between gap-12">
            {/* Left Section - Budget Details & Daily Spending Limit */}
            <div className="flex items-center gap-6">


              <div className="flex flex-col">
                <div className="text-slate-900 text-[18.5px] font-black tracking-tight mb-2 leading-none">Daily Spending Limit</div>
                <div className="text-[27px] font-black text-indigo-600 tracking-tight leading-none mt-1">{budgetBurnRate.formattedLimit}</div>
              </div>

              <div className="w-px h-10 bg-slate-100" />

              <div className="flex flex-col">
                <div className="text-slate-900 text-[18.5px] font-black tracking-tight mb-2 leading-none">Total Budget Progress</div>
                <div className="text-[27px] font-black text-indigo-600 tracking-tight leading-none mt-1">{Math.round(monthlyBudgetPercentage)}%</div>
              </div>
            </div>


          </div>
        </motion.div>

        {/* Top Row Cards */}
        <div className="grid grid-cols-1 md:grid-cols-10 gap-x-8 gap-y-0 mb-0" style={{ gridAutoRows: 'min-content', alignItems: 'start', gridTemplateRows: 'auto 1fr' }}>
          {/* Merged Available Budget and Progress/Trend Card */}
          <motion.div
            whileHover={{ y: -5 }}
            transition={{ duration: 0.3 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative rounded-2xl overflow-hidden md:col-span-5 mb-0 bg-white border border-slate-100 shadow-xl h-auto hover:shadow-2xl transition-all duration-300"
          >

            <Card className="relative z-10 bg-transparent border-0 shadow-none">
              <CardContent className="px-6 py-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                  {/* SAVINGS AVAILABLE Section */}
                  <div className="bg-white/80 px-4 py-2 rounded-xl border border-slate-200 shadow-sm">
                    <div className="text-sm font-black text-slate-500 tracking-tighter mb-1">Total Budget</div>
                    <div className="flex items-baseline gap-2">
                      <div className="text-2xl font-black text-slate-900">
                        {formatCurrency(totalBudget || 4500)}
                      </div>

                    </div>
                  </div>

                  {/* Spacer to maintain original width of the first box */}
                  <div />

                  <div className="flex flex-col items-end pr-4">
                    <div className="text-[24px] font-black text-indigo-600 tracking-tight leading-none">
                      {formatCurrency(monthlyTotalSpending).replace('$', '')} / {formatCurrency(totalBudget || 4500).replace('$', '')}
                    </div>
                    <div className="text-[13.5px] font-black text-slate-400 mt-1">
                      Budget utilized
                    </div>
                  </div>

                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Budget Categories Section */}
          <motion.div
            whileHover={{ y: -5 }}
            transition={{ duration: 0.3 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative rounded-2xl overflow-hidden md:col-span-5 md:col-start-6 md:row-start-1 md:row-span-2 md:self-stretch bg-white border border-slate-100 shadow-xl hover:shadow-2xl transition-all duration-300"
            style={{
              minHeight: '450px',
            }}
          >

            <Card className="relative z-10 bg-transparent border-0 shadow-none h-full">
              <CardContent className="px-6 pt-4 pb-5 flex flex-col h-full">
                {/* Header */}
                <div className="flex items-center justify-between mb-6 flex-shrink-0">
                  <div className="text-slate-900 text-[18.5px] font-black tracking-tight">Budget Categories</div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="relative bg-slate-50 border-slate-200 text-slate-900 hover:bg-slate-100 hover:border-slate-300 transition-all rounded-md px-3 py-1.5 text-xs font-black tracking-tighter shadow-none flex items-center gap-2 group overflow-hidden"
                      onClick={() => {
                        setShowAIConfig(true);
                        setShowAIModal(true);
                      }}>
                      <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                      <span className="relative z-10">Create Budget</span>
                    </Button>
                    <Button
                      className="bg-slate-50 hover:bg-slate-100 text-slate-900 border border-slate-200 rounded-md px-3 py-1.5 text-xs font-black tracking-tighter shadow-none transition-all active:scale-95 flex items-center gap-2"
                      onClick={() => setShowBudgetModal(true)}
                    >
                      <span>Edit Budget</span>
                    </Button>
                  </div>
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
                {/* Scrollable category list */}
                <div
                  className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 overflow-y-auto pr-2 budget-categories-scroll flex-grow"
                  style={{
                    maxHeight: '420px',
                    scrollbarWidth: 'thin',
                    scrollbarColor: '#CBD5E1 transparent',
                  }}
                >
                  {/* Left Column - Dash Budges */}
                  <div className="space-y-4">
                    {budgetCategoriesData.allDashBudges && budgetCategoriesData.allDashBudges.length > 0 ? (
                      budgetCategoriesData.allDashBudges.map((cat, index) => {
                        const Icon = cat.icon;
                        const spentFormatted = formatCurrency(cat.spent);
                        const budgetFormatted = cat.budget > 0 ? formatCurrency(cat.budget) : '$0';
                        const percentageText = cat.budget > 0 ? Math.round((cat.spent / cat.budget) * 100) : 0;
                        const isDiscretionary = cat.categoryType === 'discretionary';
                        const colors = ['bg-indigo-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500', 'bg-sky-500', 'bg-purple-500'];
                        const colorClass = colors[index % colors.length];

                        return (
                          <div key={index} className="relative bg-white pl-5 pr-4 py-4 rounded-xl border border-slate-200 shadow-sm transition-all hover:scale-[1.01] overflow-hidden">
                            <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${colorClass}`} />
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <span className="text-[15px] font-black text-slate-900 tracking-tight">{formatCategoryName(cat.name)}</span>

                                {isDiscretionary && (
                                  <span className="text-[10px] px-2 py-0.5 bg-purple-500/10 text-purple-700 rounded-full font-black tracking-tighter">Discretionary</span>
                                )}
                              </div>
                              <span className="text-[15px] font-black text-slate-900">{cat.percentage}%</span>
                            </div>
                            <div className="text-sm font-black text-slate-500 mb-2">
                              {spentFormatted} <span className="text-slate-300">/</span> {budgetFormatted} <span className="text-slate-400 font-medium opacity-60 ml-1">({percentageText}%)</span>
                            </div>
                            <Progress
                              value={cat.percentage}
                              className="h-1.5 bg-slate-100"
                              indicatorClassName={cat.percentage >= 100 ? 'bg-rose-500' : (cat.percentage > 90 ? 'bg-amber-500' : 'bg-indigo-600')}
                            />
                          </div>
                        );
                      })
                    ) : null}
                  </div>

                  {/* Right Column - Tralket Categories */}
                  <div className="space-y-4">
                    {budgetCategoriesData.allTrakletCategories && budgetCategoriesData.allTrakletCategories.length > 0 ? (
                      budgetCategoriesData.allTrakletCategories.map((cat, index) => {
                        const Icon = cat.icon;
                        const spentFormatted = formatCurrency(cat.spent);
                        const budgetFormatted = cat.budget > 0 ? formatCurrency(cat.budget) : '$0';
                        const percentageText = cat.budget > 0 ? Math.round((cat.spent / cat.budget) * 100) : 0;
                        const isDiscretionary = cat.categoryType === 'discretionary';
                        const isLaptop = cat.name.toLowerCase().includes('laptop') || cat.name.toLowerCase().includes('computer');
                        const colors = ['bg-indigo-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500', 'bg-sky-500', 'bg-purple-500'];
                        const colorClass = colors[(index + (budgetCategoriesData.allDashBudges?.length || 0)) % colors.length];

                        return (
                          <div key={index} className="relative bg-white pl-5 pr-4 py-4 rounded-xl border border-slate-200 shadow-sm transition-all hover:scale-[1.01] overflow-hidden">
                            <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${colorClass}`} />
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                {isLaptop ? (
                                  <>
                                    <Laptop className="w-4 h-4 text-pink-500" />
                                    <div className="flex flex-col">
                                      <span className="text-[15px] font-black text-slate-900 tracking-tight">{formatCategoryName(cat.name)}</span>
                                      <span className="text-sm font-black text-slate-400 tracking-widest">Laptop Fund</span>
                                    </div>
                                  </>
                                ) : (
                                  <>
                                    <span className="text-[15px] font-black text-slate-900 tracking-tight">{formatCategoryName(cat.name)}</span>

                                    {isDiscretionary && (
                                      <span className="text-[10px] px-2 py-0.5 bg-purple-500/10 text-purple-700 rounded-full font-black tracking-tighter">Discretionary</span>
                                    )}
                                  </>
                                )}
                              </div>
                              <span className="text-[15px] font-black text-slate-900">{cat.percentage}%</span>
                            </div>
                            {isLaptop ? (
                              <>
                                <div className="flex items-center justify-between mb-2">
                                  <Button
                                    size="sm"
                                    className="bg-white hover:bg-slate-50 text-slate-900 border border-slate-200 text-sm font-black px-3 py-1 h-auto rounded-lg tracking-wider transition-all shadow-sm"
                                    onClick={() => setShowGoalForm(true)}
                                  >
                                    + Set Goal
                                  </Button>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Progress
                                    value={cat.percentage}
                                    className="h-1.5 bg-slate-100 flex-1"
                                    indicatorClassName={cat.percentage >= 100 ? 'bg-rose-500' : (cat.percentage > 90 ? 'bg-amber-500' : 'bg-indigo-600')}
                                  />
                                  <div className="flex items-center gap-1 opacity-60">
                                    <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                                    <span className="text-sm font-black text-slate-600">Details</span>
                                    <ArrowRight className="w-3 h-3 text-slate-600" />
                                  </div>
                                </div>
                              </>
                            ) : (
                              <>
                                <div className="text-sm font-black text-slate-500 mb-2">
                                  {spentFormatted} <span className="text-slate-300">/</span> {budgetFormatted} <span className="text-slate-400 font-medium opacity-60 ml-1">({percentageText}%)</span>
                                </div>
                                <Progress
                                  value={cat.percentage}
                                  className="h-1.5 bg-slate-100"
                                  indicatorClassName={cat.percentage >= 100 ? 'bg-rose-500' : (cat.percentage > 90 ? 'bg-amber-500' : 'bg-indigo-600')}
                                />
                              </>
                            )}
                          </div>
                        );
                      })
                    ) : null}
                  </div>
                  {/* No categories message */}
                  {(!budgetCategoriesData.allDashBudges || budgetCategoriesData.allDashBudges.length === 0) && (!budgetCategoriesData.allTrakletCategories || budgetCategoriesData.allTrakletCategories.length === 0) && (
                    <div className="text-sm font-black text-slate-400 p-8 text-center col-span-2 tracking-widest">No budget categories found</div>
                  )}
                </div>

              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            whileHover={{ y: -5 }}
            transition={{ duration: 0.3 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative rounded-2xl overflow-hidden md:col-span-7 md:col-start-4 md:row-start-3 md:self-start bg-white border border-slate-100 shadow-xl hover:shadow-2xl transition-all duration-300"
            style={{
              marginTop: '1.5rem',
              minHeight: '390px',
              height: '390px',
              maxHeight: '390px',
            }}
          >

            <Card className="relative z-10 bg-transparent border-0 shadow-none h-auto">
              <CardHeader className="flex flex-row items-baseline justify-between pb-0">
                <CardTitle className="text-slate-900 text-[18.5px] font-black tracking-tight">Agenda</CardTitle>
                <button
                  onClick={() => setShowAgendaModal(true)}
                  className="px-3 py-1 bg-slate-50 rounded-md border border-slate-200 shadow-none text-sm font-black text-slate-500 hover:text-slate-700 hover:bg-slate-100 hover:border-slate-300 transition-all tracking-tight"
                >
                  View all details
                </button>
              </CardHeader>
              <CardContent className="space-y-1 pt-6" style={{ maxHeight: '390px', overflowY: 'auto' }}>
                <div className="flex items-start gap-1">
                  {/* Agenda Section */}
                  <div className="w-52 flex-shrink-0 space-y-4">
                    <div className="space-y-3">
                      {agendaItems.map((item) => (
                        <div key={item.id} className="flex items-center justify-between group">
                          <div className="flex items-center gap-3 cursor-pointer flex-1" onClick={() => toggleTodo(item.id)}>
                            <div className="flex-shrink-0">
                              {item.completed ? (
                                <CheckSquare className="w-5 h-5 text-indigo-600" />
                              ) : (
                                <Square className="w-5 h-5 text-slate-300 group-hover:text-indigo-400" />
                              )}
                            </div>
                            <span className={`text-sm font-black text-slate-800 select-none ${item.completed ? 'line-through text-slate-400' : ''}`}>
                              {item.text}
                            </span>
                          </div>
                          <button
                            onClick={(e) => { e.stopPropagation(); deleteTodo(item.id); }}
                            className="opacity-0 group-hover:opacity-100 p-1.5 text-slate-400 hover:text-red-500 transition-all rounded-lg hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                      <Plus className="w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        placeholder="ADD TASK..."
                        className="text-sm font-black text-slate-500 bg-transparent border-none outline-none focus:ring-0 placeholder:text-slate-300 w-full tracking-widest"
                        value={newTodo}
                        onChange={(e) => setNewTodo(e.target.value)}
                        onKeyDown={addTodo}
                      />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0 pl-4 border-l border-slate-100">
                    <div className="flex items-start gap-0 mb-0.5">
                      <div className="flex-1">
                        <div className="text-sm font-black text-slate-500 tracking-tighter mb-4">Status Summary</div>
                        {budgetStatusSummary.total > 0 ? (
                          <>
                            <div className="space-y-2 mb-4">
                              {budgetStatusSummary.overBudget > 0 && (
                                <div className="px-3 py-1.5 bg-red-500/10 border border-red-500/20 rounded-lg">
                                  <div className="text-sm font-black text-red-700 tracking-tight">
                                    {budgetStatusSummary.overBudget} Over Budget
                                  </div>
                                </div>
                              )}
                              {budgetStatusSummary.onTrack > 0 && (
                                <div className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                                  <div className="text-sm font-black text-amber-700 tracking-tight">
                                    {budgetStatusSummary.onTrack} Approaching Limit
                                  </div>
                                </div>
                              )}
                              {budgetStatusSummary.underBudget > 0 && (
                                <div className="px-3 py-1.5 bg-green-500/10 border border-green-500/20 rounded-lg">
                                  <div className="text-sm font-black text-green-700 tracking-tight">
                                    {budgetStatusSummary.underBudget} Under Budget
                                  </div>
                                </div>
                              )}
                            </div>
                            <Button
                              className="bg-white hover:bg-slate-50 text-slate-500 border border-slate-200 text-[10px] font-black px-4 py-2 h-auto tracking-tighter rounded-lg shadow-lg transition-all"
                              onClick={() => setShowBudgetStatusModal(true)}
                            >
                              Details
                            </Button>
                          </>
                        ) : (
                          <Button
                            className="bg-white hover:bg-slate-50 text-slate-500 border border-slate-200 text-[10px] font-black px-4 py-2 h-auto tracking-tighter rounded-lg shadow-lg"
                            onClick={() => setShowBudgetModal(true)}
                          >
                            Set Budget
                          </Button>
                        )}
                      </div>
                      {/* Calendar - Monthly View with Amounts */}
                      <div className="flex-shrink-0 -mt-2">
                        <div className="bg-white/40 backdrop-blur-md rounded-xl p-3 border border-white/50 w-auto ml-2 shadow-sm">
                          {/* Header with navigation */}
                          <div className="flex items-center justify-between mb-3 px-1">
                            <button
                              onClick={() => setCalendarWeekOffset(calendarWeekOffset - 1)}
                              className="w-8 h-8 flex items-center justify-center bg-white rounded-full shadow-sm hover:bg-slate-50 transition-all text-slate-800 border border-slate-100"
                            >
                              <ChevronLeftIcon className="w-4 h-4 stroke-[3]" />
                            </button>
                            <div className="text-sm font-black text-slate-900 tracking-widest px-3">
                              {format(monthlyCalendarData.startDate, 'MMMM d')} - {format(monthlyCalendarData.endDate, 'MMMM d')}
                            </div>
                            <button
                              onClick={() => setCalendarWeekOffset(calendarWeekOffset + 1)}
                              className="w-8 h-8 flex items-center justify-center bg-white rounded-full shadow-sm hover:bg-slate-50 transition-all text-slate-800 border border-slate-100"
                            >
                              <ChevronRightIcon className="w-4 h-4 stroke-[3]" />
                            </button>
                          </div>

                          {/* Days of week header */}
                          <div className="grid grid-cols-7 gap-2 mb-3">
                            {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((day, idx) => (
                              <div key={idx} className="text-sm font-black text-slate-400 text-center tracking-widest">
                                {day}
                              </div>
                            ))}
                          </div>

                          {/* Calendar grid */}
                          <div className="grid grid-cols-7 gap-2">
                            {monthlyCalendarData.days.map((day, idx) => {
                              if (day.isEmpty) {
                                return <div key={idx} className="w-12 h-14" />;
                              }

                              const isToday = format(day.date, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
                              let amount = '';
                              let amountColor = 'text-slate-400';
                              if (day.income > 0) {
                                const incomeStr = formatCurrency(day.income);
                                amount = `+${incomeStr.replace('$', '')}`;
                                amountColor = 'text-green-600';
                              } else if (day.expenses > 0) {
                                const expenseStr = formatCurrency(day.expenses);
                                amount = `-${expenseStr.replace('$', '')}`;
                                amountColor = 'text-red-500';
                              }

                              return (
                                <div
                                  key={idx}
                                  className={`bg-white rounded-xl p-1.5 w-12 h-14 flex flex-col items-center justify-center transition-all border ${isToday ? 'border-indigo-600 ring-4 ring-indigo-500/10' : 'border-slate-100'
                                    } hover:shadow-md hover:scale-105 cursor-pointer`}
                                >
                                  <div className={`text-[14px] font-black ${isToday ? 'text-indigo-600' : 'text-slate-900'
                                    }`}>
                                    {day.dayNumber}
                                  </div>
                                  {amount && (
                                    <div className={`text-sm font-black mt-1 leading-none ${amountColor} bg-slate-50 px-1 py-0.5 rounded-[4px]`}>
                                      {amount}
                                    </div>
                                  )}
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

          <motion.div
            whileHover={{ y: -5 }}
            transition={{ duration: 0.3 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative md:col-span-5 md:col-start-1 md:row-start-2 md:self-stretch bg-white border border-slate-100 shadow-xl rounded-2xl overflow-hidden hover:shadow-2xl transition-all duration-300"
            style={{
              marginTop: '1.0rem',
              height: 'calc(100% - 1.0rem)',
            }}
          >

            <Card className="relative z-20 bg-transparent border-0 shadow-none h-full" style={{ isolation: 'isolate' }}>
              <CardHeader className="pb-0">
                <CardTitle className="text-slate-900 text-[18.5px] font-black tracking-tight mb-1">Monthly Budget Overview</CardTitle>
                <style>{`
                  .no-scrollbar::-webkit-scrollbar {
                    display: none;
                  }
                `}</style>
              </CardHeader>
              <CardContent className="space-y-2 pt-1 pb-0" style={{ position: 'relative', zIndex: 20 }}>
                <div className="grid grid-cols-3 gap-8 h-full" style={{ position: 'relative', zIndex: 20 }}>
                  {/* Left: Pie Chart with Categories */}
                  <div className="col-span-2 flex flex-col items-start gap-2 pl-4">
                    {/* Pie Chart */}
                    <div className="flex-shrink-0 relative mt-4">
                      {monthlyOverviewDonutData.length > 0 ? (
                        <div className="relative w-[280px] h-[280px] flex items-center justify-center">
                          {(() => {
                            const categories = monthlyOverviewDonutData;
                            const total = monthlyTotalSpending;
                            if (total === 0 || categories.length === 0) {
                              return <div className="text-gray-500 text-sm font-black text-center">No monthly spending<br /><span className="text-sm font-black opacity-60">Try adding transactions</span></div>;
                            }

                            const outerRadius = 120;
                            const innerRadius = 85;
                            const cx = 140;
                            const cy = 140;
                            let startAngle = 0;

                            const categoryColorMap = new Map();
                            categories.forEach((cat, idx) => {
                              if (!categoryColorMap.has(cat.label)) {
                                categoryColorMap.set(cat.label, cat.color);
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

                              const color = categoryColorMap.get(arc.cat.label);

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
                                  width="280"
                                  height="280"
                                  viewBox="0 0 280 280"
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
                                  <circle cx={cx} cy={cy} r="85" fill="#ffffff" stroke="#e5e7eb" strokeWidth="1.5" />
                                  <text x={cx} y={cy - 14} fontSize="18" fontWeight="900" textAnchor="middle" fill="#374151">
                                    Total
                                  </text>
                                  <text x={cx} y={cy + 16} fontSize="24" fontWeight="900" textAnchor="middle" fill="#1f2937">
                                    {formatCurrency(total).replace('$', '')}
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
                                      <span className="text-sm font-black tracking-wide">{formatCategoryName(hoveredCategory.name)}</span>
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
                        <div className="w-[220px] h-[220px] flex items-center justify-center text-gray-500 text-xs">
                          No data
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Legend Panel */}
                  <div className="h-full flex flex-col pb-0 w-full -ml-8 mt-3">
                    <div className="relative flex flex-col h-full overflow-hidden">
                      <div
                        className="space-y-2 overflow-y-auto pr-1 flex-1 no-scrollbar pb-2"
                        style={{
                          scrollbarWidth: 'none',
                          msOverflowStyle: 'none'
                        }}
                      >
                        {monthlyOverviewDonutData.map((item, index) => (
                          <div key={item.label} className="flex items-center group py-0.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <div
                                className="w-2 h-2 rounded-full flex-shrink-0 shadow-sm"
                                style={{ backgroundColor: item.color }}
                              />
                              <span className="text-[13.5px] font-black text-slate-700 group-hover:text-slate-900 transition-colors truncate tracking-tight">
                                {formatCategoryName(item.label)}
                              </span>
                            </div>
                          </div>
                        ))}

                        {monthlyOverviewDonutData.length === 0 && (
                          <div className="flex flex-col items-center justify-center h-24 text-center">
                            <div className="text-[11px] font-black text-slate-300">No data</div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Monthly Budget Overview - Lower Box: Spending vs Income Chart */}
          <motion.div
            whileHover={{ y: -5 }}
            transition={{ duration: 0.3 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative rounded-2xl overflow-hidden md:col-span-3 md:col-start-1 md:row-start-3 md:self-start bg-white border border-slate-100 shadow-xl hover:shadow-2xl transition-all duration-300"
            style={{
              marginTop: '1.5rem',
              minHeight: '390px',
              height: '390px',
              maxHeight: '390px',
            }}
          >

            <Card className="relative z-20 bg-transparent border-0 shadow-none h-full" style={{ isolation: 'isolate' }}>
              <CardContent className="px-5 pt-4 pb-4 h-full flex flex-col">
                <div className="text-slate-900 text-[18.5px] font-black tracking-tight mb-3">Forecast & Pressure</div>

                {/* Forecast Section */}
                <div className="mb-8 bg-slate-50 p-2 rounded-xl border border-slate-200 shadow-none">
                  <div className="text-sm font-black text-slate-500 mb-0.5">Left to Spend</div>
                  <div className={`text-[20px] font-black ${budgetBurnRate.monthlyBudget - budgetBurnRate.monthlyExpenses >= 0 ? 'text-slate-900' : 'text-red-600'} tracking-tight`}>
                    {(() => {
                      const actualRemaining = budgetBurnRate.monthlyBudget - budgetBurnRate.monthlyExpenses;
                      return `${actualRemaining >= 0 ? '+' : ''}${formatCurrency(actualRemaining).replace('$', '$ ')}`;
                    })()}
                  </div>
                </div>

                {/* Visual Timeline - Dynamic Forecast */}
                <div className="mb-3 pl-1 -mt-4">
                  <div className="flex items-center gap-3 mb-4">
                    {/* Today Indicator */}
                    <div className="w-1 h-12 bg-indigo-500 rounded-full shadow-[0_0_10px_rgba(99,102,241,0.5)]" title="Today" />

                    <div className="flex gap-2.5">
                      {(() => {
                        const days = [];
                        const today = new Date();
                        today.setHours(0, 0, 0, 0);

                        // Generate next 10 days
                        const next10Days = Array.from({ length: 10 }, (_, i) => {
                          const d = new Date(today);
                          d.setDate(today.getDate() + i + 1); // Start from tomorrow
                          return {
                            date: d,
                            dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
                            total: 0,
                            items: []
                          };
                        });

                        // Map bills to days
                        if (Array.isArray(bills)) {
                          next10Days.forEach(day => {
                            bills.forEach(bill => {
                              const targetDate = day.date;
                              let isDue = false;

                              // Check explicit Next Due Date
                              if (bill.nextDueDate) {
                                const nextDue = new Date(bill.nextDueDate);
                                nextDue.setHours(0, 0, 0, 0);
                                if (nextDue.getTime() === targetDate.getTime()) isDue = true;
                              } else if (bill.dueDate) {
                                const manualDue = new Date(bill.dueDate);
                                manualDue.setHours(0, 0, 0, 0);
                                if (manualDue.getTime() === targetDate.getTime()) isDue = true;
                              }

                              // Check Monthly Recurrence (catch-all for recurring bills)
                              // Matches if the day-of-month is the same
                              if (!isDue && (bill.frequency === 'monthly' || bill.recurrence === 'monthly')) {
                                const anchor = new Date(bill.dueDate || bill.date || bill.nextDueDate);
                                if (!isNaN(anchor.getTime()) && anchor.getDate() === targetDate.getDate()) {
                                  isDue = true;
                                }
                              }

                              if (isDue) {
                                const amount = Number(bill.amount || 0);
                                day.total += amount;
                                day.items.push(`${bill.name || bill.vendor}: $${amount}`);
                              }
                            });
                          });
                        }

                        return next10Days.map((day, i) => {
                          const hasSpending = day.total > 0;
                          const isHigh = day.total > 100; // Threshold for "High" spending

                          let bgClass = 'bg-slate-200';
                          if (hasSpending) bgClass = isHigh ? 'bg-orange-500 shadow-md' : 'bg-indigo-500 shadow-md';

                          return (
                            <div
                              key={i}
                              className={`w-4 h-4 rounded-full ${bgClass} border-2 border-white cursor-pointer transition-all duration-300 hover:scale-125`}
                              title={`${day.dayName}: ${hasSpending ? '$' + day.total.toFixed(0) : 'No planned spend'}${day.items.length > 0 ? '\n' + day.items.join('\n') : ''}`}
                            />
                          );
                        });
                      })()}
                    </div>
                  </div>
                  <div className="flex flex-col pl-5">
                    <div className="text-sm font-black text-slate-500 tracking-tighter mb-1.5">
                      Spending Radar / 10 Days
                    </div>
                    {/* Radar Legend */}
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full bg-slate-200" />
                        <span className="text-sm font-medium text-slate-500">Steady</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full bg-indigo-500" />
                        <span className="text-sm font-medium text-slate-500">Planned</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full bg-orange-500" />
                        <span className="text-sm font-medium text-slate-500">High</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Pressure Section */}
                <div className="mt-auto bg-slate-50 p-3 rounded-xl border border-slate-200 shadow-none">
                  <div className="text-sm font-black text-slate-500 mb-1">Upcoming Pressure</div>
                  <div className="text-sm font-black text-slate-900 leading-relaxed">
                    {(() => {
                      const projectedNext7 = last7DaysSpending;
                      const totalBudgetVal = budgetBurnRate.monthlyBudget || 1;
                      const scaleFactor = 7 / 30; // Approximation for a month
                      const pressure = totalBudgetVal > 0 ? Math.round((projectedNext7 / (totalBudgetVal * scaleFactor)) * 100) : 0;

                      return `Next 7 days will utilize ${pressure}% of week's budget`;
                    })()}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>

      {/* Budget Adjustment Modal */}
      < BudgetAdjustmentModal
        isOpen={showBudgetModal}
        onClose={() => setShowBudgetModal(false)
        }
        currentBudget={totalBudget}
        onSaveBudget={handleSaveBudget}
        onDeleteBudget={handleDeleteBudget}
        budgetId={budget?.id || null}
        onAddCategory={handleCategoryAdded}
        onDeleteCategory={handleCategoryDeleted}
      />

      {/* Goal Creation Form Modal */}
      {
        showGoalForm && typeof document !== 'undefined' && createPortal(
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
        )
      }

      {/* Budget Graph Modal */}
      {
        showGraphModal && typeof document !== 'undefined' && createPortal(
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
        )
      }

      {/* Budget vs Actual Modal */}
      <Dialog open={showTopSpendingModal} onOpenChange={setShowTopSpendingModal}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-gray-900">Budget vs Actual</DialogTitle>
            <DialogDescription className="text-sm text-gray-600">
              Track your spending against your planned budget limits - Current Month
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 space-y-3">
            {categories && categories.length > 0 ? (
              categories.map((budgetCat, idx) => {
                // Find actual spending for this budget category
                // Use robust matching similar to bill matching
                const actualCat = categorySpendingData?.categories?.find(c =>
                  (c.category || '').toLowerCase() === (budgetCat.name || '').toLowerCase() ||
                  (c.category || '').toLowerCase().includes((budgetCat.name || '').toLowerCase())
                );

                const actualAmount = actualCat ? actualCat.amount : 0;
                const limitAmount = budgetCat.limit || 0;
                const variance = limitAmount - actualAmount;
                const percentUsed = limitAmount > 0 ? (actualAmount / limitAmount) * 100 : 0;
                const isOverBudget = variance < 0;

                return (
                  <motion.div
                    key={idx}
                    className={`flex items-center justify-between p-4 rounded-md border ${isOverBudget ? 'border-red-200 bg-red-50' : 'border-gray-200 bg-white'} hover:bg-slate-50 transition-all`}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <div className="flex-1 min-w-0 mr-4">
                      <div className="flex items-center justify-between mb-1">
                        <div className="font-bold text-slate-900 truncate">{budgetCat.name || 'Uncategorized'}</div>
                        <div className={`text-xs font-bold ${isOverBudget ? 'text-red-700' : 'text-slate-500'}`}>
                          {isOverBudget ? 'OVER BUDGET' : `${percentUsed.toFixed(0)}% Used`}
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${isOverBudget ? 'bg-red-500' : 'bg-indigo-500'}`}
                          style={{ width: `${Math.min(percentUsed, 100)}%` }}
                        />
                      </div>

                      <div className="flex justify-between mt-1 text-xs">
                        <span className="text-slate-500">Spent: <span className="font-semibold text-slate-900">${actualAmount.toFixed(0)}</span></span>
                        <span className="text-slate-500">Plan: <span className="font-semibold text-slate-900">${limitAmount.toFixed(0)}</span></span>
                      </div>
                    </div>

                    <div className="text-right min-w-[80px]">
                      <div className={`text-lg font-black ${isOverBudget ? 'text-red-600' : 'text-indigo-600'}`}>
                        {variance >= 0 ? '+' : ''}{variance.toFixed(0)}
                      </div>
                      <div className="text-[10px] uppercase font-bold text-slate-400">
                        {isOverBudget ? 'Over' : 'Remaining'}
                      </div>
                    </div>
                  </motion.div>
                );
              })
            ) : (
              <div className="text-sm text-gray-500 text-center py-8">No budget categories defined. Set up your budget to see comparisons.</div>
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
                    className="absolute -mt-24 bg-white text-gray-900 text-sm px-3 py-2 rounded-md border border-gray-200 shadow-md z-10"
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
                          className={`flex items-center justify-between p-2.5 rounded-md border transition-all ${hoveredCategory === cat.category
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
                            <span className="text-sm font-black text-gray-900 truncate">
                              {cat.category || 'Other'}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 ml-4">
                            <span className="text-sm font-black text-gray-900">
                              ${Number(cat.amount || 0).toFixed(2)}
                            </span>
                            <span className="text-sm font-black text-gray-600 w-12 text-right">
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
            <DialogTitle className="text-3xl font-black bg-gradient-to-r from-gray-900 to-gray-500 bg-clip-text text-transparent tracking-tight">Budget Status Summary</DialogTitle>
            <DialogDescription className="text-sm font-black text-gray-600">
              Overview of all your budget categories and their current status
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4">
            {/* Summary Stats */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-white border border-slate-200 rounded-lg p-3 text-center shadow-sm">
                <div className="text-2xl font-black text-slate-900">{budgetStatusSummary.overBudget}</div>
                <div className="text-sm text-slate-500 font-black tracking-tight mt-1">Over budget</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3 text-center shadow-sm">
                <div className="text-2xl font-black text-slate-900">{budgetStatusSummary.onTrack}</div>
                <div className="text-sm text-slate-500 font-black tracking-tight mt-1">Approaching limit</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3 text-center shadow-sm">
                <div className="text-2xl font-black text-slate-900">{budgetStatusSummary.underBudget}</div>
                <div className="text-sm text-slate-500 font-black tracking-tight mt-1">Under budget</div>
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

                    // Determine status text
                    let statusText = 'Under budget';
                    if (percentage >= 100) {
                      statusText = 'Over budget';
                    } else if (percentage >= 80) {
                      statusText = 'Approaching limit';
                    }

                    return (
                      <div key={idx} className="space-y-0">
                        <motion.div
                          className={`rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-all ${isExpanded ? 'rounded-b-none' : ''}`}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.05 }}
                        >
                          <div className="flex items-center justify-between p-4">
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <div className="font-black text-slate-900 truncate text-sm">{formatCategoryName(cat.name)}</div>
                                  <span className="text-sm text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full font-black">
                                    {transactionCount} {transactionCount === 1 ? 'transaction' : 'transactions'}
                                  </span>
                                </div>
                                <div className="text-sm text-slate-500 mt-1 font-black">
                                  {spentFormatted} / {budgetFormatted} ({percentage}%)
                                </div>
                                <div className="text-sm font-black text-slate-500 tracking-tight mt-1">
                                  {statusText}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 ml-4">
                              <div className="text-right">
                                <div className="text-lg font-black text-slate-900">{percentage}%</div>
                                <div className="text-sm text-slate-400 font-black tracking-tight">Used</div>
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
                            className="rounded-b-lg border border-slate-200 bg-white border-t-0"
                          >
                            <div className="px-4 py-3 space-y-2 max-h-[300px] overflow-y-auto" style={{
                              scrollbarWidth: 'thin',
                              scrollbarColor: '#d1d5db #f3f4f6'
                            }}>
                              {transactionCount > 0 ? (
                                categoryTransactions.map((tx, txIdx) => (
                                  <div key={tx.id || txIdx} className="flex items-center justify-between text-sm py-2 border-b border-gray-200 last:border-b-0">
                                    <div className="flex-1 min-w-0">
                                      <div className="font-black text-gray-900 truncate">{tx.name}</div>
                                      <div className="text-sm text-gray-500 font-black">
                                        {format(new Date(tx.date), 'MMM d, yyyy')}
                                      </div>
                                    </div>
                                    <div className="ml-4 text-right flex-shrink-0">
                                      <div className="font-semibold text-gray-900">
                                        {formatCurrency(tx.amount)}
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
              Budget Assistant
            </DialogTitle>
            <DialogDescription className="text-sm font-black text-slate-500">
              {aiRecommendations && !showAIConfig
                ? `Based on your ${aiConfig.method === 'ai-powered' ? 'spending patterns' : 'financial goals'}, we recommend the following monthly allocations.`
                : "Configure how you want the system to generate your budget recommendations."}
            </DialogDescription>
          </DialogHeader>

          {showAIConfig || !aiRecommendations ? (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label className="text-sm font-black">Generation Method</Label>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    { id: 'ai-powered', label: 'Smart Analysis', desc: 'Intelligent optimization based on your deep spending patterns' },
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
                      <div className="font-black text-sm text-gray-900">{m.label}</div>
                      <div className="text-sm font-black text-gray-500">{m.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-black">Lookback Period (Days)</Label>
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
                  <span className="text-sm font-black text-indigo-600 w-12 text-right">{aiConfig.lookbackDays}d</span>
                </div>
              </div>

              <Button
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white mt-4 flex items-center justify-center gap-2 h-11"
                onClick={handleGenerateAIBudget}
                disabled={isAIGenerating}
              >
                {isAIGenerating ? (
                  <>
                    Analyzing Patterns...
                  </>
                ) : (
                  <>
                    Generate Budget
                  </>
                )}
              </Button>
            </div>
          ) : (
            <div className="space-y-6 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-indigo-50 rounded-lg border border-indigo-100">
                  <div className="text-sm font-black text-indigo-600 font-black uppercase">Generation Method</div>
                  <div className="text-sm font-black text-indigo-900">
                    {(aiRecommendations.method === 'ai-powered' ? 'Smart Analysis' : aiRecommendations.method?.replace(/-/g, ' ') || 'Smart Analysis').toUpperCase()}
                  </div>
                </div>
                <div className="p-3 bg-green-50 rounded-lg border border-green-100">
                  <div className="text-sm font-black text-green-600 font-black uppercase">Total Recommended</div>
                  <div className="text-sm font-black text-green-900">
                    {formatCurrency(Math.abs(aiRecommendations.totalBudget))}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between border-b pb-1">
                  <h3 className="text-sm font-semibold text-gray-700">Category Recommendations</h3>
                  <button
                    onClick={() => setShowAIConfig(true)}
                    className="text-sm font-black text-indigo-600 hover:underline"
                  >
                    Adjust Settings
                  </button>
                </div>
                <div className="space-y-2">
                  {aiRecommendations.categories?.map((cat, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-md transition-colors border border-transparent hover:border-gray-200 cursor-pointer"
                      onClick={() => {
                        setEditingRecommendation({ ...cat, originalIndex: idx });
                        setIsEditRecModalOpen(true);
                      }}
                    >
                      <div className="flex flex-col">
                        <span className="text-sm font-black text-gray-900">{cat.name}</span>
                        {cat.description && <span className="text-sm font-black text-gray-500 italic">{cat.description}</span>}
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-black text-gray-900">{formatCurrency(Math.abs(cat.budgetAmount))}</div>
                        {cat.confidenceScore && (
                          <div className="text-sm font-black text-gray-400">confidence: {Math.round(cat.confidenceScore * 100)}%</div>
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
                      toast.success("Budget updated with recommendations");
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
        <DialogContent className="sm:max-w-4xl max-h-[85vh] overflow-hidden flex flex-col p-8 rounded-[28px] border-white/40 shadow-3xl" style={{ backgroundColor: 'rgba(255, 255, 255, 0.98)', backdropFilter: 'blur(30px)' }}>
          <DialogHeader className="pb-1 border-b border-gray-100 flex-row items-center justify-between space-y-0">
            <div>
              <DialogTitle className="text-3xl font-black bg-gradient-to-r from-gray-900 to-gray-500 bg-clip-text text-transparent tracking-tight">
                Agenda details
              </DialogTitle>
              <DialogDescription className="text-gray-400 font-black text-sm tracking-wide mt-0.5">
                {format(selectedMonth, 'MMMM yyyy')} • {agendaItems.length} agenda items
              </DialogDescription>
            </div>
          </DialogHeader>

          {/* Premium Add New Item Form */}
          <div className="bg-slate-50/80 p-6 rounded-[24px] border border-gray-100 mt-0 shadow-sm relative z-20">
            <div className="grid grid-cols-12 gap-3 items-end">
              <div className="col-span-3">
                <label className="text-sm font-black text-slate-500 mb-2 block px-1">Scheduled date</label>
                <div className="relative group">
                  <DatePickerComponent
                    value={agendaForm.date}
                    onChange={date => setAgendaForm({ ...agendaForm, date: format(date, 'yyyy-MM-dd') })}
                    triggerClassName="w-full h-11 text-sm font-black text-slate-700 bg-white border-slate-200 rounded-lg pl-4 pr-4 focus:ring-4 focus:ring-purple-500/10 focus:border-purple-500 transition-all shadow-sm"
                  />
                </div>
              </div>
              <div className="col-span-3">
                <label className="text-sm font-black text-slate-500 mb-2 block px-1">Budget group</label>
                <div className="relative group">
                  <ModernDropdown
                    options={(() => {
                      // Get AI recommended categories safely
                      const aiCats = aiRecommendations?.categories?.map(c => c.name) || [];


                      // existing user categories
                      const existingOptions = categories.map(cat => ({
                        value: cat.name || cat.category || 'Uncategorized',
                        label: cat.name || cat.category || 'Uncategorized'
                      }));

                      // Filter out duplicates (case insensitive)
                      const existingValues = new Set(existingOptions.map(o => o.value.toLowerCase()));

                      const recommendedOptions = aiCats
                        .filter(cat => !existingValues.has(cat.toLowerCase()))
                        .map(cat => ({
                          value: cat,
                          label: cat
                        }));

                      return [...existingOptions, ...recommendedOptions];
                    })()}
                    value={agendaForm.category}
                    onChange={val => setAgendaForm({ ...agendaForm, category: val })}
                    placeholder="Category"
                    triggerClassName="w-full h-11 rounded-lg border-slate-200 bg-white pl-4 text-sm font-black text-slate-700 shadow-sm"
                  />
                </div>
              </div>
              <div className="col-span-4">
                <label className="text-sm font-black text-slate-500 mb-2 block px-1">Transaction description</label>
                <div className="relative group">
                  <input
                    type="text"
                    placeholder="Enter description..."
                    value={agendaForm.text}
                    onChange={e => setAgendaForm({ ...agendaForm, text: e.target.value })}
                    className="w-full h-11 text-sm font-black text-slate-700 bg-white border-slate-200 rounded-lg pl-4 pr-5 focus:ring-4 focus:ring-purple-500/10 focus:border-purple-500 transition-all placeholder:text-slate-300 shadow-sm"
                  />
                </div>
              </div>
              <div className="col-span-2 flex gap-2 items-end">
                <div className="flex-1">
                  <label className="text-sm font-black text-slate-500 mb-2 block px-1">Amount</label>
                  <div className="relative group">
                    <input
                      type="number"
                      placeholder="Amount"
                      value={agendaForm.amount}
                      onChange={e => setAgendaForm({ ...agendaForm, amount: e.target.value })}
                      className="w-full h-11 text-sm font-black text-slate-700 bg-white border-slate-200 rounded-lg px-4 focus:ring-4 focus:ring-purple-500/10 focus:border-purple-500 transition-all placeholder:text-slate-300 shadow-sm"
                    />
                  </div>
                </div>
                <Button
                  onClick={addRichAgendaItem}
                  className="h-12 w-12 shrink-0 rounded-xl bg-white hover:bg-slate-50 text-slate-900 border-2 border-slate-200 shadow-sm active:scale-95 transition-all flex items-center justify-center"
                >
                  <Plus className={`w-6 h-6 text-black ${editingItemId ? 'rotate-45' : ''} transition-transform duration-300 hidden`} />
                  {editingItemId ? <CheckCircle className="w-6 h-6 text-green-600" /> : <Plus className="w-6 h-6 text-black" />}
                </Button>
                {editingItemId && (
                  <Button
                    onClick={resetAgendaForm}
                    variant="ghost"
                    className="h-11 px-3 shrink-0 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 active:scale-95 transition-all flex items-center justify-center"
                  >
                    <X className="w-5 h-5" />
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto mt-8 pr-2 custom-scrollbar">
            <div className="space-y-3">
              {groupedAgendaByDate.length > 0 ? (
                groupedAgendaByDate.map((group) => (
                  <div key={group.date} className="space-y-3">
                    <div className="flex items-center gap-4 px-2 mb-2">
                      <span className="text-sm font-black text-slate-400 tracking-tight">{group.formattedDate}</span>
                      <div className="h-px flex-1 bg-slate-100" />
                    </div>
                    {group.items.map((item, itemIdx) => (
                      <motion.div
                        key={item.id || itemIdx}
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="group flex items-center justify-between p-4 bg-white hover:bg-slate-50/50 rounded-xl border border-slate-100 transition-all duration-200 hover:shadow-sm hover:border-indigo-100"
                      >
                        <div className="flex items-center gap-5">

                          <div className="flex flex-col gap-0.5">
                            <span className="text-sm font-black text-slate-900 leading-tight">{item.text}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-black text-indigo-500 tracking-tight bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100/50">{formatCategoryName(item.category)}</span>
                              <span className="text-sm text-slate-400 font-black">{format(new Date(item.date || item.dueDate), 'hh:mm a')}</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right flex items-center gap-6">
                          <div className="flex flex-col items-end">
                            <span className="text-[16px] font-black text-slate-900 tracking-tight">{formatCurrency(Math.abs(Number(item.amount) || 0))}</span>
                            <span className="text-sm font-black text-slate-400 tracking-tight">Scheduled</span>
                          </div>
                          <button
                            onClick={() => handleEditClick(item)}
                            className="p-2.5 text-slate-300 hover:text-indigo-500 hover:bg-indigo-50 rounded-lg opacity-0 group-hover:opacity-100 transition-all transform translate-x-2 group-hover:translate-x-0"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => deleteTodo(item.id)}
                            className="p-2.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition-all transform translate-x-2 group-hover:translate-x-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center h-[300px] text-center">
                  <div className="w-20 h-20 bg-slate-50 rounded-2xl flex items-center justify-center mb-6">
                    <Calendar className="w-8 h-8 text-slate-300" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">No items found</h3>
                  <p className="text-sm text-slate-500 max-w-[240px]">Plan your financial agenda for this month by adding tasks above.</p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-100 flex justify-end">
            <Button
              onClick={() => setShowAgendaModal(false)}
              className="px-8 h-12 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-900 font-black border border-slate-300 shadow-none active:scale-95 transition-all text-base"
            >
              Close details
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <BudgetSummaryModal
        isOpen={showSummaryModal}
        onClose={() => setShowSummaryModal(false)}
        userId={user?.id}
      />
      {/* Recommendation Edit Modal */}
      <Dialog open={isEditRecModalOpen} onOpenChange={setIsEditRecModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Recommendation</DialogTitle>
            <DialogDescription>
              Adjust the AI-suggested category details.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">
                Category
              </Label>
              <Input
                id="name"
                value={editingRecommendation?.name || ''}
                onChange={(e) => setEditingRecommendation({ ...editingRecommendation, name: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="amount" className="text-right">
                Budget
              </Label>
              <Input
                id="amount"
                type="number"
                value={editingRecommendation?.budgetAmount || ''}
                onChange={(e) => setEditingRecommendation({ ...editingRecommendation, budgetAmount: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="description" className="text-right">
                Description
              </Label>
              <Input
                id="description"
                value={editingRecommendation?.description || ''}
                onChange={(e) => setEditingRecommendation({ ...editingRecommendation, description: e.target.value })}
                className="col-span-3"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setIsEditRecModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveRecommendation}>Save Changes</Button>
          </div>
        </DialogContent>
      </Dialog>
    </PageWrapper>
  );
}
