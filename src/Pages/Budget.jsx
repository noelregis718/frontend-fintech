import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  AlertCircle,
  Loader2,
  Map as MapIcon,
  TrendingUp,
  X,
  Plus,
  Download,
  Edit,
  Coffee,
  Car,
  Wifi,
  ShoppingBag,
  Utensils,
  DollarSign,
  ChevronDown,
  Trash2,
  CreditCard,
  Calendar,
  Sparkles,
  Diamond,
  Play,
  RotateCcw,
  Zap,
  Wallet,
  Shield,
  Check,
  Bell,
  User,
  Bot,
  Send,
  Mail,
  TrendingDown,
  BarChart3,
  Database,
  Building2
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { DonutChart } from '../components/ui/donut-chart';
import { AnimatePresence } from 'framer-motion';
import { CircularProgressbarWithChildren } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { format } from 'date-fns';
import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';
import { Badge } from '../components/ui/badge';
import { useAuth } from '../services/auth/AuthContext';
import { useFinancialDataContext } from '../contexts/FinancialDataContext';
import { useGoals } from '../hooks/useGoals';
import { useBills } from '../hooks/useBills';
import { useBudget } from '../hooks/useBudget';
import { useDataRefresh } from '../hooks/useDataRefresh';
import PageWrapper from '../components/layout/PageWrapper';
import AIScenarioPlanningBox from '../components/ai/AIScenarioPlanningBox';
import BudgetAdjustmentModal from '../components/budget/BudgetAdjustmentModal';
import BudgetTopRow from '../components/budget/BudgetTopRow';
import { createPortal } from 'react-dom';
import { toast } from 'react-hot-toast';
import { InsightsService } from '../services/api/insightsService';
import { TransactionService } from '../services/api/transactionService';
import { BudgetService } from '../services/api/budgetService';
import {
  getTransactionAmountAbs,
  isCreditTransaction,
  isDebitTransaction,
  isTransferTransaction
} from '../utils/transactionClassification';

// Helper function for currency formatting (without dollar sign)
const formatCurrencyHelper = (amount) => {
  return new Intl.NumberFormat('en-US', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
};

// Envelope Form Component
const EnvelopeForm = ({ onAdd, discretionaryBudget }) => {
  const [name, setName] = useState('');
  const [budget, setBudget] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (name && budget) {
      onAdd(name, parseFloat(budget));
      setName('');
      setBudget('');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Category Name
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          placeholder="e.g., Coffee, Uber, Shopping"
          required
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Monthly Budget
        </label>
        <input
          type="number"
          value={budget}
          onChange={(e) => setBudget(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          placeholder="Enter budget amount"
          min="0"
          max={discretionaryBudget}
          required
        />
        <p className="text-xs text-gray-500 mt-1">
          Available discretionary budget: {formatCurrencyHelper(discretionaryBudget)}
        </p>
      </div>
      <Button
        type="submit"
        className="w-full bg-purple-600 hover:bg-purple-700 text-white"
      >
        Add Envelope
      </Button>
    </form>
  );
};

export default function Budget() {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const { transactions, transactionsLoading, receipts, receiptsLoading, plaidTotalBalance, plaidLoading, plaidAccounts } = useFinancialDataContext();
  const { goals } = useGoals({}, isAuthenticated);
  const { bills, loading: billsLoading } = useBills({}, isAuthenticated);

  // Budget hook - connects to backend
  const {
    budget: backendBudget,
    categories: backendCategories,
    summary: backendSummary,
    spending: backendSpending,
    loading: budgetLoading,
    saveBudget,
    updateBudget,
    deleteBudget,
    addCategory,
    updateCategory,
    deleteCategory,
    fetchSummary,
    fetchBudget,
    fetchCategories,
    fetchSpending
  } = useBudget();

  // Subscribe to automatic data refresh (every 15 minutes or on token refresh)
  useDataRefresh(() => {
    if (isAuthenticated && user?.id) {
      console.log('🔄 Budget: Auto-refreshing budget data...');
      Promise.all([
        fetchBudget && fetchBudget(),
        fetchCategories && fetchCategories(),
        fetchSummary && fetchSummary(),
        fetchSpending && fetchSpending({
          startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
          endDate: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().split('T')[0]
        })
      ]).catch(error => {
        console.error('❌ Budget: Error during auto-refresh:', error);
      });
    }
  }, [isAuthenticated, user?.id, fetchBudget, fetchCategories, fetchSummary, fetchSpending]);

  // Budget adjustment modal state
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [currentBudget, setCurrentBudget] = useState(0);
  const [isOpeningBudgetModal, setIsOpeningBudgetModal] = useState(false);
  
  // State for budget from endpoint (for Budget Allocated display)
  const [budgetFromEndpoint, setBudgetFromEndpoint] = useState(null);
  const [isLoadingBudgetFromEndpoint, setIsLoadingBudgetFromEndpoint] = useState(false);
  
  // Sync currentBudget with backend budget data from GET /api/budgets/{userId} endpoint
  useEffect(() => {
    if (backendBudget) {
      // Get budget amount from the backend response (from GET /api/budgets/{userId})
      const budgetAmount = parseFloat(
        backendBudget.totalAmount || 
        backendBudget.amount || 
        backendBudget.totalBudget || 
        backendBudget.budgetAmount || 
        0
      );
      if (Number.isFinite(budgetAmount) && budgetAmount >= 0) {
        console.log('💰 Budget - Setting currentBudget from backendBudget:', budgetAmount);
        setCurrentBudget(budgetAmount);
      }
    } else if (backendSummary?.totalBudget) {
      const summaryBudget = parseFloat(backendSummary.totalBudget);
      if (Number.isFinite(summaryBudget) && summaryBudget >= 0) {
        console.log('💰 Budget - Setting currentBudget from backendSummary:', summaryBudget);
        setCurrentBudget(summaryBudget);
      }
    }
  }, [backendBudget, backendSummary]);

  // Fetch budget from GET /api/budgets/{userId} endpoint when modal opens
  useEffect(() => {
    if (showBudgetModal && user?.id && fetchBudget) {
      console.log('🔄 Budget Modal - Fetching budget from GET /api/budgets/{userId} for user:', user.id);
      fetchBudget();
    }
  }, [showBudgetModal, user?.id, fetchBudget]);

  // Fetch budget from GET /api/budgets/{userId} endpoint for Budget Allocated display
  useEffect(() => {
    if (user?.id && isAuthenticated) {
      setIsLoadingBudgetFromEndpoint(true);
      console.log('🔄 Budget Page - Fetching budget from GET /api/budgets/{userId} for Budget Allocated, user:', user.id);
      
      BudgetService.getBudget(user.id)
        .then((result) => {
          if (result.success && result.data) {
            const budgetData = result.data;
            const budgetAmount = parseFloat(
              budgetData.totalAmount || 
              budgetData.amount || 
              budgetData.totalBudget || 
              budgetData.budgetAmount || 
              0
            );
            
            if (Number.isFinite(budgetAmount) && budgetAmount >= 0) {
              console.log('✅ Budget Page - Fetched budget from endpoint for Budget Allocated:', budgetAmount);
              setBudgetFromEndpoint(budgetAmount);
            } else {
              console.log('⚠️ Budget Page - Invalid budget amount from endpoint');
              setBudgetFromEndpoint(0);
            }
          } else {
            console.log('⚠️ Budget Page - Failed to fetch budget from endpoint');
            setBudgetFromEndpoint(0);
          }
        })
        .catch((error) => {
          console.error('❌ Budget Page - Error fetching budget from endpoint:', error);
          setBudgetFromEndpoint(0);
        })
        .finally(() => {
          setIsLoadingBudgetFromEndpoint(false);
        });
    }
  }, [user?.id, isAuthenticated]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Handle budget delete
  const handleDeleteBudget = async () => {
    if (!backendBudget || !backendBudget.id) {
      console.error('No budget ID available for deletion');
      return;
    }

    setIsDeleting(true);
    try {
      console.log('Deleting budget:', backendBudget.id);
      const result = await deleteBudget(backendBudget.id);

      if (result.success) {
        console.log('Budget deleted successfully!', result.message);
        toast.success(result.message || 'Budget deleted successfully');
        
        // Refresh budget data after deletion
        if (fetchBudget) {
          await fetchBudget();
        }
        // Refresh summary after deletion
        await fetchSummary();
        // Refresh categories after deletion
        if (fetchCategories) {
          await fetchCategories();
        }
        
        setShowDeleteModal(false);
      } else {
        throw new Error(result.error || 'Failed to delete budget');
      }
    } catch (error) {
      console.error('Failed to delete budget:', error);
      throw error;
    } finally {
      setIsDeleting(false);
    }
  };

  // Create a budget if none exists, using POST /api/budgets
  const handleGetOrCreateBudget = async () => {
    try {
      const today = new Date();
      const payload = {
        amount: 40,
        period: 'monthly',
        startDate: today,
        endDate: today,
        autoRollover: true,
        notes: 'string'
      };
      const result = await saveBudget(payload);
      if (result?.success) {
        await fetchBudget();
        toast.success('Budget created successfully');
      } else {
        toast.error(result?.error || 'Failed to create budget');
      }
    } catch (e) {
      toast.error('Failed to create budget');
    }
  };

  // Handle budget save - now connects to backend
  const handleSaveBudget = async (budgetData) => {
    try {
      console.log('Saving budget:', budgetData);
      
      let result;

      // Check if we have an existing budget ID - use PUT for update, POST for create
      if (backendBudget && backendBudget.id) {
        // Update existing budget using PUT endpoint
        console.log('Updating existing budget:', backendBudget.id);
        result = await updateBudget(backendBudget.id, {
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

      if (result.success) {
        console.log('Budget saved successfully!', result.data);
        // Update currentBudget with the saved amount
        const savedAmount = parseFloat(budgetData.amount || 0);
        if (Number.isFinite(savedAmount) && savedAmount > 0) {
          setCurrentBudget(savedAmount);
        }
        
        // Refresh budget data after saving
        if (fetchBudget) {
          await fetchBudget();
        }
        // Refresh summary after saving
        await fetchSummary();
        // Refresh categories after saving
        if (fetchCategories) {
          await fetchCategories();
        }
      } else {
        throw new Error(result.error || 'Failed to save budget');
      }
    } catch (error) {
      console.error('Failed to save budget:', error);
      throw error;
    }
  };

  const [budgetData, setBudgetData] = useState({
    currentSpending: 0,
    totalBudget: 0,
    remainingBudget: 0,
    percentage: 0
  });
  const [spendingTrends, setSpendingTrends] = useState([
    { name: 'This Week', amount: 0 },
    { name: 'Last Week', amount: 0 },
    { name: 'Last Month', amount: 0 }
  ]);
  const [categoryBreakdown, setCategoryBreakdown] = useState([]);
  const [summaryCards, setSummaryCards] = useState({
    totalSaved: 0,
    totalTarget: 0,
    completionPercentage: 0,
    monthlyAutoSave: 0,
    activeGoalsCount: 0
  });
  const [flexSpendData, setFlexSpendData] = useState({
    lifestyle: 0,
    savings: 0,
    totalBudget: 0,
    percentage: 0
  });
  const [monthlyInsights, setMonthlyInsights] = useState({
    bars: [
      { name: 'Last Month', amount: 0 },
      { name: 'This Month', amount: 0 },
      { name: 'Next Month', amount: 0 }
    ],
    spendingChange: 0
  });
  const [loading, setLoading] = useState(false);
  const [userBudgetSettings, setUserBudgetSettings] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  
  // AI Financial Coach Insights
  const [aiInsights, setAiInsights] = useState([]);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const hasInitializedInsights = useRef(false);

  // Compare modal state
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [selectedPeriod1, setSelectedPeriod1] = useState('thisWeek');
  const [selectedPeriod2, setSelectedPeriod2] = useState('lastWeek');
  const [compareData, setCompareData] = useState(null);
  const [compareLoading, setCompareLoading] = useState(false);
  const [dropdown1Open, setDropdown1Open] = useState(false);
  const [dropdown2Open, setDropdown2Open] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState(new Set());

  // What-if Simulator state
  const [isSimulatorModalOpen, setIsSimulatorModalOpen] = useState(false);
  const [simulatorBudgets, setSimulatorBudgets] = useState({});
  const [selectedCategory, setSelectedCategory] = useState(null);

  // Smart Category Budgets state
  const [smartCategories, setSmartCategories] = useState([]);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [suggestedCategories, setSuggestedCategories] = useState([]);
  // Inline add-more controls for Smart Category modal
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryBudget, setNewCategoryBudget] = useState('');
  // Delete confirmation modal state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [categoryToDeleteType, setCategoryToDeleteType] = useState(null); // 'smart' or 'discretionary'
  const [isDeletingCategory, setIsDeletingCategory] = useState(false);

  // Envelope Budgeting state
  const [incomeAllocation, setIncomeAllocation] = useState({
    monthlyIncome: 0,
    totalExpenses: 0,
    totalBills: 0,
    savings: 0,
    discretionary: 0
  });
  const [discretionaryCategories, setDiscretionaryCategories] = useState([]);
  const [isDiscretionaryModalOpen, setIsDiscretionaryModalOpen] = useState(false);
  const [editingDiscretionary, setEditingDiscretionary] = useState(null);
  
  // Budget Summary Modal state
  const [isSummaryModalOpen, setIsSummaryModalOpen] = useState(false);
  const [summaryApiData, setSummaryApiData] = useState(null);
  const [isLoadingSummaryApi, setIsLoadingSummaryApi] = useState(false);
  const [spendingByCategoryData, setSpendingByCategoryData] = useState(null);
  const [isLoadingSpendingByCategory, setIsLoadingSpendingByCategory] = useState(false);
  
  // New UI state for image-based design
  const [selectedAccountId, setSelectedAccountId] = useState(null);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [showTransactionPopup, setShowTransactionPopup] = useState(false);
  const [showAICoachModal, setShowAICoachModal] = useState(false);
  const [showEnvelopeModal, setShowEnvelopeModal] = useState(false);
  const [expenseTooltip, setExpenseTooltip] = useState({ visible: false, label: '', amount: 0, income: 0, categories: [], position: { x: 0, y: 0 } });
  const [accountsData, setAccountsData] = useState([]);
  const [monthlyIncome, setMonthlyIncome] = useState(0);
  const [monthlySpending, setMonthlySpending] = useState(0);

  // Remove full-page loader — render immediately like other pages

  // Calculate available money to spend after all expenses from Plaid accounts
  const { available: availableMoney, totalExpenses: calculatedCurrentSpending } = useMemo(() => {
    if (!plaidTotalBalance || plaidTotalBalance === 0) {
      return { available: 0, totalExpenses: 0 };
    }

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Calculate current month expenses from transactions
    const currentMonthTransactions = Array.isArray(transactions) ? transactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      return txDate >= startOfMonth && txDate <= now;
    }) : [];

    const transactionExpenses = currentMonthTransactions.reduce((sum, tx) => {
      if (isTransferTransaction(tx)) return sum;
      if (!isDebitTransaction(tx)) return sum;
      return sum + getTransactionAmountAbs(tx);
    }, 0);

    // Calculate current month expenses from receipts (not already in transactions)
    const currentMonthReceipts = Array.isArray(receipts) ? receipts.filter(receipt => {
      const receiptDate = new Date(receipt.uploadDate || receipt.createdAt || receipt.date);
      return receiptDate >= startOfMonth && receiptDate <= now;
    }) : [];

    const receiptIdsInTransactions = new Set();
    currentMonthTransactions.forEach(tx => {
      if (tx.receipt_id || tx.isReceipt) {
        receiptIdsInTransactions.add(tx.receipt_id || tx.id);
      }
    });

    const receiptExpenses = currentMonthReceipts.reduce((sum, receipt) => {
      const receiptId = receipt.id || receipt._id;
      if (!receiptIdsInTransactions.has(receiptId)) {
        const amount = Math.abs(parseFloat(receipt.amount) || 0);
        return sum + amount;
      }
      return sum;
    }, 0);

    // Calculate current month bills
    const currentMonthBills = Array.isArray(bills) ? bills.filter(bill => {
      const isActive = bill.status !== 'cancelled' && bill.is_recurring !== false;
      const frequency = bill.frequency || 'monthly';
      if (frequency === 'monthly' && isActive) {
        return true;
      }
      const billDate = new Date(bill.dueDate || bill.date || bill.createdAt);
      return billDate >= startOfMonth && billDate <= now && isActive;
    }) : [];

    const totalBills = currentMonthBills.reduce((sum, bill) => {
      return sum + (parseFloat(bill.amount) || 0);
    }, 0);

    // Total expenses = transactions + receipts + bills
    const totalExpenses = transactionExpenses + receiptExpenses + totalBills;

    // Available money = Plaid Balance - Total Expenses
    const available = Math.max(0, plaidTotalBalance - totalExpenses);

    return { available, totalExpenses };
  }, [plaidTotalBalance, transactions, receipts, bills]);

  const savingsAmount = goals.reduce((sum, goal) => sum + (parseFloat(goal.current_balance || goal.currentBalance || 0)), 0);

  // Clear localStorage on mount to remove any stale categories
  useEffect(() => {
    // Remove any old localStorage data to prevent deleted categories from reappearing
    localStorage.removeItem('smartCategories');
  }, []);

  // Sync backend budget data with local state
  useEffect(() => {
    if (!backendBudget && !backendSummary) {
      setBudgetData({
        currentSpending: 0,
        totalBudget: 0,
        remainingBudget: 0,
        percentage: 0
      });
      setFlexSpendData({
        lifestyle: 0,
        savings: 0,
        totalBudget: 0,
        percentage: 0
      });
      setCategoryBreakdown([]);
      return;
    }

    console.log('ðŸ" Syncing backend budget data:', { backendBudget, backendSummary });

    const backendBudgetRaw = backendBudget?.amount ?? backendBudget?.totalAmount ?? backendBudget?.totalBudget ?? backendBudget?.budgetAmount;
    const backendBudgetAmount = parseFloat(backendBudgetRaw);

    // Only use budget amount if it's valid AND we have a backend budget record (user has created a budget)
    // Also check if budget has categories - if no categories exist, treat as "no budget" (likely a default/fallback value)
    const hasCategories = backendCategories && Array.isArray(backendCategories) && backendCategories.length > 0;
    const isRealBudget = backendBudget?.id && 
                        Number.isFinite(backendBudgetAmount) && 
                        backendBudgetAmount > 0 && 
                        hasCategories; // Only consider it a real budget if it has categories
    
    const budgetAmount = isRealBudget ? backendBudgetAmount : 0;

    const totalSpentRaw = backendSummary?.totalSpent ?? backendSummary?.budget?.totalSpent ?? backendSummary?.spent;
    const backendTotalSpent = parseFloat(totalSpentRaw) || 0;
    const effectiveCurrentSpending = backendTotalSpent > 0 ? backendTotalSpent : calculatedCurrentSpending;

    const remainingRaw = backendSummary?.remaining ??
      backendSummary?.budget?.remaining ??
      backendSummary?.remainingBudget ??
      backendSummary?.budget?.remainingBudget ??
      backendSummary?.budget?.remainingAmount;
    const remainingFromSummary = parseFloat(remainingRaw);
    const remaining = Number.isFinite(remainingFromSummary) && !Number.isNaN(remainingFromSummary)
      ? remainingFromSummary
      : Math.max(budgetAmount - effectiveCurrentSpending, 0);

    const percentageUsed = budgetAmount > 0 ? (effectiveCurrentSpending / budgetAmount) * 100 : 0;

    setCurrentBudget(budgetAmount);
    setBudgetData({
      currentSpending: effectiveCurrentSpending,
      totalBudget: budgetAmount ?? 0,
      remainingBudget: remaining,
      percentage: percentageUsed // Can exceed 100%
    });

    setUserBudgetSettings(prev => ({
      ...(prev || {}),
      monthlyBudget: budgetAmount,
      flexSpendBudget: budgetAmount
    }));

    const lifestyleSpending = effectiveCurrentSpending;
    const savingsAmount = remaining;
    const flexSpendPercentage = budgetAmount > 0 ? (lifestyleSpending / budgetAmount) * 100 : 0;

    setFlexSpendData(prev => ({
      ...(prev || {}),
      lifestyle: lifestyleSpending,
      savings: Math.max(savingsAmount, 0),
      totalBudget: budgetAmount,
      percentage: Math.min(flexSpendPercentage, 100)
    }));

      // Update category breakdown from backend data
      // Priority: backendSpending.categories > backendSummary.categories > backendCategories > backendBudget.categories
      const categoriesToUse = backendSpending?.categories || 
                              backendSummary?.categories || 
                              backendCategories || 
                              backendBudget?.categories || [];
      
      // Calculate bills for current month
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const currentMonthBills = Array.isArray(bills) ? bills.filter(bill => {
        const isActive = bill.status !== 'cancelled' && bill.is_recurring !== false;
        const frequency = bill.frequency || 'monthly';
        if (frequency === 'monthly' && isActive) {
          return true;
        }
        const billDate = new Date(bill.dueDate || bill.date || bill.createdAt);
        return billDate >= startOfMonth && billDate <= now && isActive;
      }) : [];

      // Create a map to aggregate bills by category
      const billsCategoryMap = new Map();
      currentMonthBills.forEach(bill => {
        const category = bill.category || bill.name || bill.vendor || 'Bills';
        const amount = parseFloat(bill.amount) || 0;
        const existing = billsCategoryMap.get(category) || { amount: 0, count: 0 };
        billsCategoryMap.set(category, {
          amount: existing.amount + Math.abs(amount),
          count: existing.count + 1
        });
      });

      if (categoriesToUse && categoriesToUse.length > 0) {
        const totalSpent = backendSpending?.totalSpent || backendSummary?.totalSpent || 0;
        
        // Map backend categories and merge with bills
        const categoryMap = new Map();
        
        categoriesToUse.forEach(cat => {
          const name = cat.name || cat.category || 'Uncategorized';
          const amount = parseFloat(cat.spent || cat.amount || 0);
          const existing = categoryMap.get(name) || { amount: 0, transactionCount: 0 };
          categoryMap.set(name, {
            amount: existing.amount + amount,
            transactionCount: existing.transactionCount + (cat.transactionCount || 0)
          });
        });

        // Add bills to category map (merge with existing categories if they match)
        billsCategoryMap.forEach((billData, category) => {
          const existing = categoryMap.get(category) || { amount: 0, transactionCount: 0 };
          categoryMap.set(category, {
            amount: existing.amount + billData.amount,
            transactionCount: existing.transactionCount + billData.count
          });
        });

        // Calculate new total including bills
        const totalWithBills = Array.from(categoryMap.values()).reduce((sum, cat) => sum + cat.amount, 0);
        
        // Convert to array and calculate percentages
        const categoryData = Array.from(categoryMap.entries())
          .map(([name, data]) => {
            // Find original category data for color/icon if available
            const originalCat = categoriesToUse.find(cat => 
              (cat.name || cat.category) === name
            );
            return {
              name,
              amount: data.amount,
              percentage: totalWithBills > 0 ? (data.amount / totalWithBills) * 100 : 0,
              budget: originalCat ? parseFloat(originalCat.budgetAmount || originalCat.budget || 0) : 0,
              color: originalCat?.color || '#8B5CF6',
              icon: originalCat?.icon,
              transactionCount: data.transactionCount
            };
          })
          .sort((a, b) => b.amount - a.amount)
          .slice(0, 10); // Top 10 categories

        setCategoryBreakdown(categoryData);
      } else {
        // If no backend categories, show bills only
        if (billsCategoryMap.size > 0) {
          const totalBills = Array.from(billsCategoryMap.values()).reduce((sum, bill) => sum + bill.amount, 0);
          const billsData = Array.from(billsCategoryMap.entries())
            .map(([name, data]) => ({
              name,
              amount: data.amount,
              percentage: totalBills > 0 ? (data.amount / totalBills) * 100 : 0,
              budget: 0,
              color: '#8B5CF6',
              icon: null,
              transactionCount: data.count
            }))
            .sort((a, b) => b.amount - a.amount)
            .slice(0, 10);
          setCategoryBreakdown(billsData);
        } else {
          setCategoryBreakdown([]);
        }
      }
  }, [backendBudget, backendSummary, backendCategories, backendSpending, bills, calculatedCurrentSpending]);

  // Pre-fetch all budget data in parallel for instant modal loading
  useEffect(() => {
    if (isAuthenticated && user?.id && backendBudget && fetchCategories && fetchSummary && fetchSpending) {
      console.log('âš¡ Pre-fetching all budget data (categories, summary, spending) in parallel...');
      
      // Fetch all data in parallel for maximum speed
      Promise.all([
        fetchCategories(),
        fetchSummary(),
        (async () => {
          // Calculate date range based on budget period for spending
          const now = new Date();
          let startDate, endDate;
          
          const period = backendBudget.period || 'monthly';
          if (period === 'monthly') {
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          } else if (period === 'weekly') {
            const dayOfWeek = now.getDay();
            startDate = new Date(now);
            startDate.setDate(now.getDate() - dayOfWeek);
            endDate = new Date(startDate);
            endDate.setDate(startDate.getDate() + 6);
          } else {
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          }
          
          await fetchSpending({
            startDate: startDate.toISOString().split('T')[0],
            endDate: endDate.toISOString().split('T')[0]
          });
        })()
      ]).catch(error => {
        console.error('Error pre-fetching budget data:', error);
      });
    }
  }, [isAuthenticated, user?.id, backendBudget, fetchCategories, fetchSummary, fetchSpending]);

  // Sync backend categories to smartCategories for display
  // ONLY use backend categories - no fallbacks, no localStorage
  useEffect(() => {
    // Clear any existing categories first to prevent stale data
    if (!backendCategories || backendCategories.length === 0) {
      setSmartCategories([]);
      return;
    }

    // Filter only smart categories (categoryType === 'smart')
    const smartBackendCategories = backendCategories.filter(cat => cat.categoryType === 'smart');
    
    if (smartBackendCategories.length > 0) {
      // Map backend categories to smartCategories format with icons
      // IMPORTANT: Preserve the backend ID (UUID string) for API calls
      const mappedCategories = smartBackendCategories.map(cat => ({
        id: cat.id || String(Date.now()), // Ensure ID is a string (UUID from backend)
        name: cat.name,
        budget: parseFloat(cat.budgetAmount || cat.budget || 0),
        budgetAmount: cat.budgetAmount, // Preserve original field name
        icon: cat.icon ? (() => {
          // If icon is a string, try to match it to an icon component
          const iconName = cat.icon.toLowerCase();
          if (iconName.includes('coffee')) return Coffee;
          if (iconName.includes('car') || iconName.includes('transport')) return Car;
          if (iconName.includes('wifi') || iconName.includes('internet')) return Wifi;
          if (iconName.includes('shopping') || iconName.includes('bag')) return ShoppingBag;
          if (iconName.includes('food') || iconName.includes('utensil')) return Utensils;
          return DollarSign;
        })() : getCategoryIcon(cat.name),
        // Preserve all backend fields for reference
        _backendData: cat
      }));
      
      setSmartCategories(mappedCategories);
    } else {
      // If no smart categories from backend, clear local state
      setSmartCategories([]);
    }
  }, [backendCategories]);

  // Fetch user budget settings from backend/user profile
  useEffect(() => {
    // Only set budget settings from backend budget, not from Plaid fallback
    // If backendBudget exists, it will set userBudgetSettings via the sync effect above
    // This effect should not set fallback values from Plaid
    
    if (!isAuthenticated) return;

    // Only use user profile budget if no backend budget exists
    // Don't use Plaid balance as fallback
    if (!backendBudget) {
      // Set to 0 when no budget exists - no fallbacks
      setUserBudgetSettings({
        monthlyBudget: 0,
        flexSpendBudget: 0
      });
    }
  }, [isAuthenticated, user, backendBudget]);

  // Calculate all budget data reactively whenever dependencies change
  useEffect(() => {
    // Run calculation as soon as we have budget settings, regardless of loading states
    if (userBudgetSettings) {
      calculateBudgetData();
    }
  }, [transactions, receipts, bills, goals, userBudgetSettings, transactionsLoading, receiptsLoading, billsLoading, plaidTotalBalance, plaidLoading]);

  // Calculate monthly income and spending for the new UI
  useEffect(() => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const currentMonthTransactions = Array.isArray(transactions) ? transactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      return txDate >= startOfMonth && txDate <= now;
    }) : [];

    const income = currentMonthTransactions.reduce((sum, tx) => {
      if (isTransferTransaction(tx)) return sum;
      if (!isCreditTransaction(tx)) return sum;
      return sum + getTransactionAmountAbs(tx);
    }, 0);

    const spending = currentMonthTransactions.reduce((sum, tx) => {
      if (isTransferTransaction(tx)) return sum;
      if (!isDebitTransaction(tx)) return sum;
      return sum + getTransactionAmountAbs(tx);
    }, 0);

    setMonthlyIncome(income);
    setMonthlySpending(spending);
  }, [transactions]);

  // Process account data for account cards
  useEffect(() => {
    if (plaidAccounts && Array.isArray(plaidAccounts)) {
      const processedAccounts = plaidAccounts.map((account, index) => {
        // Get transactions for this account
        const accountTransactions = transactions.filter(tx => 
          tx.account_id === account.accountId || tx.accountId === account.accountId
        );
        
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const currentMonthTx = accountTransactions.filter(tx => {
          const txDate = new Date(tx.date || tx.createdAt);
          return txDate >= startOfMonth && txDate <= now;
        });

        const received = currentMonthTx.reduce((sum, tx) => {
          if (isTransferTransaction(tx)) return sum;
          if (!isCreditTransaction(tx)) return sum;
          return sum + getTransactionAmountAbs(tx);
        }, 0);

        const spent = currentMonthTx.reduce((sum, tx) => {
          if (isTransferTransaction(tx)) return sum;
          if (!isDebitTransaction(tx)) return sum;
          return sum + getTransactionAmountAbs(tx);
        }, 0);

        // Get last 4 digits of account
        const mask = account.mask || account.accountId?.slice(-4) || '0000';
        
        return {
          id: account.accountId || account.id || `account_${index}`,
          name: account.name || account.officialName || 'Account',
          mask: mask,
          institution: account.institutionName || account.institution?.name || 'Bank',
          balance: account.balances?.current || account.balance || 0,
          received,
          spent,
          transactions: accountTransactions
        };
      });
      
      setAccountsData(processedAccounts);
    } else {
      setAccountsData([]);
    }
  }, [plaidAccounts, transactions]);

  const calculateBudgetData = () => {
    try {
      setLoading(true);

      // Debug: Log Plaid balance
      console.log('ðŸ" Budget: calculateBudgetData called with plaidTotalBalance =', plaidTotalBalance);

      // Only use actual backend budget values - no fallbacks
      const MONTHLY_BUDGET = (userBudgetSettings?.monthlyBudget && backendBudget?.id) ? userBudgetSettings.monthlyBudget : 0;
      const FLEX_SPEND_BUDGET = (userBudgetSettings?.flexSpendBudget && backendBudget?.id) ? userBudgetSettings.flexSpendBudget : 0;

      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const startOfLastWeek = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
      const endOfLastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
      const startOfMonthBefore = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      const endOfMonthBefore = new Date(now.getFullYear(), now.getMonth() - 1, 0);

      // Calculate current month spending from ALL sources (DEDUPLICATED)
      // Note: FinancialDataContext already merges receipts into transactions
      const currentMonthTransactions = Array.isArray(transactions) ? transactions.filter(tx => {
        const txDate = new Date(tx.date || tx.createdAt);
        return txDate >= startOfMonth && txDate <= now;
      }) : [];

      // Get raw receipts for deduplication checking
      const currentMonthReceipts = Array.isArray(receipts) ? receipts.filter(receipt => {
        const receiptDate = new Date(receipt.uploadDate || receipt.createdAt || receipt.date);
        return receiptDate >= startOfMonth && receiptDate <= now;
      }) : [];

      // Include bills in spending calculation - count all active recurring bills for the month
      const currentMonthBills = Array.isArray(bills) ? bills.filter(bill => {
        // Include active/recurring bills regardless of due date
        const isActive = bill.status !== 'cancelled' && bill.is_recurring !== false;
        const frequency = bill.frequency || 'monthly';

        // For monthly bills, always include them
        if (frequency === 'monthly' && isActive) {
          return true;
        }

        // For other frequencies, check if they fall in current month
        const billDate = new Date(bill.dueDate || bill.date || bill.createdAt);
        return billDate >= startOfMonth && billDate <= now && isActive;
      }) : [];

      // Calculate spending from transactions (already includes receipts from FinancialDataContext)
      const transactionSpending = currentMonthTransactions.reduce((sum, tx) => {
        if (isTransferTransaction(tx)) return sum;
        if (!isDebitTransaction(tx)) return sum;
        return sum + getTransactionAmountAbs(tx);
      }, 0);

      // Track receipts that are NOT in transactions (for accurate counting)
      const receiptIdsInTransactions = new Set();
      currentMonthTransactions.forEach(tx => {
        if (tx.receipt_id || tx.isReceipt) {
          receiptIdsInTransactions.add(tx.receipt_id || tx.id);
        }
        // Also check if transaction description matches receipt amount/merchant
        if (tx.description) {
          currentMonthReceipts.forEach(receipt => {
            const txAmount = Math.abs(parseFloat(tx.amount) || 0);
            const receiptAmount = Math.abs(parseFloat(receipt.amount) || 0);
            // If amounts match and dates are close, likely same transaction
            if (Math.abs(txAmount - receiptAmount) < 0.01) {
              receiptIdsInTransactions.add(receipt.id || receipt._id);
            }
          });
        }
      });

      // Only count receipts NOT already in transactions
      const receiptSpending = currentMonthReceipts.reduce((sum, receipt) => {
        const receiptId = receipt.id || receipt._id;
        if (!receiptIdsInTransactions.has(receiptId)) {
          const amount = Math.abs(parseFloat(receipt.amount) || 0);
          return sum + amount;
        }
        return sum;
      }, 0);

      const billSpending = currentMonthBills.reduce((sum, bill) => {
        const amount = Math.abs(parseFloat(bill.amount) || 0);
        return sum + amount;
      }, 0);

      const currentSpending = transactionSpending + receiptSpending + billSpending;

      const remainingBudget = MONTHLY_BUDGET - currentSpending;
      const percentage = MONTHLY_BUDGET > 0 ? (currentSpending / MONTHLY_BUDGET) * 100 : 0;

      setBudgetData({
        currentSpending,
        totalBudget: MONTHLY_BUDGET,
        remainingBudget,
        percentage: percentage // Allow percentage to exceed 100%
      });

      // Calculate summary cards data from goals
      const activeGoals = Array.isArray(goals) ? goals.filter(g => g.is_active !== false) : [];
      const totalSaved = activeGoals.reduce((sum, goal) => {
        return sum + (parseFloat(goal.current_amount || goal.currentAmount || 0));
      }, 0);

      const totalTarget = activeGoals.reduce((sum, goal) => {
        return sum + (parseFloat(goal.target_amount || goal.targetAmount || 0));
      }, 0);

      const completionPercentage = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;

      const monthlyAutoSave = activeGoals.reduce((sum, goal) => {
        return sum + (parseFloat(goal.monthly_contribution || goal.monthlyContribution || 0));
      }, 0);

      setSummaryCards({
        totalSaved,
        totalTarget,
        completionPercentage,
        monthlyAutoSave,
        activeGoalsCount: activeGoals.length
      });

      // DO NOT set flexSpendData here - it's managed by the sync effect when backendBudget exists
      // Only use backend values from backendSummary, never calculated fallbacks
      // flexSpendData is set in the useEffect that syncs backendBudget and backendSummary

      // Removed Plaid balance overlay - only show actual budget data
      // Budget tiles should only show actual budget data from backend, not Plaid balance fallback
      
      // Only overlay Plaid balance on summary cards if budget exists (for "Total Saved")
      const plaidTotal = Number(plaidTotalBalance || 0);
      if (plaidTotal > 0 && MONTHLY_BUDGET > 0) {
        // 1) Total Saved card -> show Plaid total balance (only when budget exists)
        setSummaryCards(prev => ({
          ...prev,
          totalSaved: plaidTotal
        }));
      }

      // Removed: Don't overlay Plaid balance on budget tiles or flexSpendData
      // flexSpendData should only use actual FLEX_SPEND_BUDGET from userBudgetSettings
      // If no budget exists, flexSpendData.totalBudget will be 0 (already set above)

      // Calculate spending trends from ALL sources (DEDUPLICATED)
      const calculatePeriodSpending = (startDate, endDate) => {
        const periodTransactions = Array.isArray(transactions) ? transactions.filter(tx => {
          const txDate = new Date(tx.date || tx.createdAt);
          return txDate >= startDate && txDate <= endDate;
        }) : [];

        const periodReceipts = Array.isArray(receipts) ? receipts.filter(receipt => {
          const receiptDate = new Date(receipt.uploadDate || receipt.createdAt || receipt.date);
          return receiptDate >= startDate && receiptDate <= endDate;
        }) : [];

        const periodBills = Array.isArray(bills) ? bills.filter(bill => {
          const billDate = new Date(bill.dueDate || bill.date || bill.createdAt);
          return billDate >= startDate && billDate <= endDate;
        }) : [];

        // Track receipts already in transactions
        const receiptIdsInTransactions = new Set();
        periodTransactions.forEach(tx => {
          if (tx.receipt_id || tx.isReceipt) {
            receiptIdsInTransactions.add(tx.receipt_id || tx.id);
          }
        });

        const txSpending = periodTransactions.reduce((sum, tx) => {
          if (isTransferTransaction(tx)) return sum;
          if (!isDebitTransaction(tx)) return sum;
          return sum + getTransactionAmountAbs(tx);
        }, 0);

        // Only count receipts NOT already in transactions
        const receiptSpending = periodReceipts.reduce((sum, receipt) => {
          const receiptId = receipt.id || receipt._id;
          if (!receiptIdsInTransactions.has(receiptId)) {
            const amount = Math.abs(parseFloat(receipt.amount) || 0);
            return sum + amount;
          }
          return sum;
        }, 0);

        const billSpending = periodBills.reduce((sum, bill) => {
          const amount = Math.abs(parseFloat(bill.amount) || 0);
          return sum + amount;
        }, 0);

        return txSpending + receiptSpending + billSpending;
      };

      const thisWeekSpending = calculatePeriodSpending(startOfWeek, now);
      const lastWeekSpending = calculatePeriodSpending(startOfLastWeek, endOfLastWeek);
      const lastMonthSpending = calculatePeriodSpending(startOfLastMonth, endOfLastMonth);

      setSpendingTrends([
        { name: 'This Week', amount: thisWeekSpending },
        { name: 'Last Week', amount: lastWeekSpending },
        { name: 'Last Month', amount: lastMonthSpending }
      ]);

      // Calculate monthly insights - compare with previous month (ALL SOURCES)
      const lastMonthReceipts = Array.isArray(receipts) ? receipts.filter(receipt => {
        const receiptDate = new Date(receipt.uploadDate || receipt.createdAt || receipt.date);
        return receiptDate >= startOfLastMonth && receiptDate <= endOfLastMonth;
      }) : [];

      const lastMonthBills_filtered = Array.isArray(bills) ? bills.filter(bill => {
        const billDate = new Date(bill.dueDate || bill.date || bill.createdAt);
        return billDate >= startOfLastMonth && billDate <= endOfLastMonth;
      }) : [];

      const lastMonthSpending_compare = calculatePeriodSpending(startOfLastMonth, endOfLastMonth);

      const spendingChange = lastMonthSpending_compare > 0
        ? ((currentSpending - lastMonthSpending_compare) / lastMonthSpending_compare) * 100
        : (currentSpending > 0 ? 100 : null); // If no last month data but we have this month, show 100% increase

      // Project next month based on current trend
      const nextMonthProjection = Math.max(0, currentSpending + (currentSpending - lastMonthSpending_compare));

      setMonthlyInsights({
        bars: [
          { name: 'Last Month', amount: lastMonthSpending_compare },
          { name: 'This Month', amount: currentSpending },
          { name: 'Next Month', amount: nextMonthProjection }
        ],
        spendingChange: Math.round(spendingChange)
      });

      // Calculate category breakdown from ALL sources (DEDUPLICATED)
      const categoryMap = {};
      const transactionCountMap = {};

      // Use the same receiptIdsInTransactions Set that was created earlier
      // No need to recreate it since it's already available in the scope

      // Add transactions to category map (includes receipts that were merged)
      currentMonthTransactions.forEach(tx => {
        if (isTransferTransaction(tx)) return;
        if (isDebitTransaction(tx)) {
          const absAmount = getTransactionAmountAbs(tx);
          const category = tx.category || tx.subcategory || 'Other';
          categoryMap[category] = (categoryMap[category] || 0) + absAmount;

          // Count unique transactions per category
          if (!transactionCountMap[category]) {
            transactionCountMap[category] = new Set();
          }
          transactionCountMap[category].add(tx.id || tx._id);
        }
      });

      // Add receipts that are NOT already in transactions (deduplication)
      currentMonthReceipts.forEach(receipt => {
        const receiptId = receipt.id || receipt._id;
        // Only add if this receipt is NOT already counted in transactions
        if (!receiptIdsInTransactions.has(receiptId)) {
          const amount = Math.abs(parseFloat(receipt.amount) || 0);
          const category = receipt.category || receipt.vendorName || 'Receipts';
          categoryMap[category] = (categoryMap[category] || 0) + amount;

          // Count unique receipts per category
          if (!transactionCountMap[category]) {
            transactionCountMap[category] = new Set();
          }
          transactionCountMap[category].add(receiptId);
        }
      });

      // Add bills to category map
      currentMonthBills.forEach(bill => {
        const amount = parseFloat(bill.amount) || 0;
        const category = bill.category || bill.name || bill.vendor || 'Bills';
        categoryMap[category] = (categoryMap[category] || 0) + Math.abs(amount);

        // Count unique bills per category
        if (!transactionCountMap[category]) {
          transactionCountMap[category] = new Set();
        }
        transactionCountMap[category].add(bill.id || bill._id);
      });

      const categories = Object.entries(categoryMap)
        .map(([name, amount]) => ({
          name,
          amount,
          percentage: (amount / currentSpending) * 100,
          transactionCount: transactionCountMap[name] ? transactionCountMap[name].size : 0
        }))
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 10); // Top 10 categories

      console.log('ðŸ" Category Overview (DEDUPLICATED):', {
        totalReceiptsInTransactions: receiptIdsInTransactions.size,
        totalReceiptsRaw: currentMonthReceipts.length,
        categories: categories.map(c => ({
          name: c.name,
          amount: c.amount,
          transactionCount: c.transactionCount
        })),
        deduplicationApplied: true
      });

      setCategoryBreakdown(categories);

      setLoading(false);
    } catch (error) {
      console.error('Error calculating budget data:', error);
      setLoading(false);
    }
  };

  // Calculate AI Financial Coach Insights
  const calculateAIInsights = useCallback(() => {
    try {
      const insights = [];
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      // Get current month transactions
      const currentMonthTransactions = Array.isArray(transactions) ? transactions.filter(tx => {
        const txDate = new Date(tx.date || tx.createdAt);
        return txDate >= startOfMonth && txDate <= now;
      }) : [];

      // Get last month transactions
      const lastMonthTransactions = Array.isArray(transactions) ? transactions.filter(tx => {
        const txDate = new Date(tx.date || tx.createdAt);
        return txDate >= startOfLastMonth && txDate <= endOfLastMonth;
      }) : [];

      // Calculate delivery/grocery spending trends
      const deliveryKeywords = ['delivery', 'doordash', 'ubereats', 'grubhub', 'postmates', 'instacart', 'deliveroo'];
      const groceryKeywords = ['grocery', 'supermarket', 'whole foods', 'kroger', 'walmart', 'target', 'safeway'];
      
      const currentDelivery = currentMonthTransactions
        .filter(tx => {
          const desc = (tx.description || tx.merchant || tx.name || '').toLowerCase();
          const category = (tx.category || '').toLowerCase();
          return deliveryKeywords.some(keyword => desc.includes(keyword) || category.includes(keyword));
        })
        .reduce((sum, tx) => sum + Math.abs(parseFloat(tx.amount) || 0), 0);

      const lastMonthDelivery = lastMonthTransactions
        .filter(tx => {
          const desc = (tx.description || tx.merchant || tx.name || '').toLowerCase();
          const category = (tx.category || '').toLowerCase();
          return deliveryKeywords.some(keyword => desc.includes(keyword) || category.includes(keyword));
        })
        .reduce((sum, tx) => sum + Math.abs(parseFloat(tx.amount) || 0), 0);

      const currentGrocery = currentMonthTransactions
        .filter(tx => {
          const desc = (tx.description || tx.merchant || tx.name || '').toLowerCase();
          const category = (tx.category || '').toLowerCase();
          return groceryKeywords.some(keyword => desc.includes(keyword) || category.includes(keyword));
        })
        .reduce((sum, tx) => sum + Math.abs(parseFloat(tx.amount) || 0), 0);

      const lastMonthGrocery = lastMonthTransactions
        .filter(tx => {
          const desc = (tx.description || tx.merchant || tx.name || '').toLowerCase();
          const category = (tx.category || '').toLowerCase();
          return groceryKeywords.some(keyword => desc.includes(keyword) || category.includes(keyword));
        })
        .reduce((sum, tx) => sum + Math.abs(parseFloat(tx.amount) || 0), 0);

      // Insight 1: Trending Higher on Delivery
      if (currentDelivery > 0 && lastMonthDelivery > 0) {
        const deliveryIncrease = ((currentDelivery - lastMonthDelivery) / lastMonthDelivery) * 100;
        if (deliveryIncrease > 15) {
          const monthlyImpact = currentDelivery - lastMonthDelivery;
          insights.push({
            id: 'delivery-trend',
            type: 'trending',
            title: 'Trending Higher on Delivery',
            message: `You're +${Math.round(deliveryIncrease)}% higher than usual on delivery apps. Want me to rebalance next month's grocery budget to cover it?`,
            impact: `$${Math.round(monthlyImpact)} monthly impact`,
            impactValue: monthlyImpact,
            primaryAction: 'Apply Change',
            secondaryAction: 'Show Impact',
            badge: 'New'
          });
        }
      }

      // Insight 2: Excellent Progress (Grocery Savings)
      if (currentGrocery > 0 && lastMonthGrocery > 0) {
        const grocerySavings = lastMonthGrocery - currentGrocery;
        if (grocerySavings > 50) {
          insights.push({
            id: 'grocery-savings',
            type: 'success',
            title: 'Excellent Progress!',
            message: `You saved $${Math.round(grocerySavings)} this month by optimizing grocery spending. Should I route that to your investment portfolio?`,
            impact: `+$${Math.round(grocerySavings)} available`,
            impactValue: grocerySavings,
            primaryAction: 'Invest Now',
            secondaryAction: 'Save Instead',
            badge: 'New'
          });
        }
      }

      // Insight 3: Payday Incoming
      const budgetAmount = parseFloat(backendBudget?.totalAmount || backendBudget?.amount || 0);
      const totalSpent = backendSummary?.totalSpent || backendSummary?.budget?.totalSpent || budgetData.currentSpending || 0;
      const upcomingBills = Array.isArray(bills) ? bills
        .filter(bill => {
          const dueDate = new Date(bill.dueDate || bill.date || bill.createdAt);
          const nextPayday = new Date(now);
          nextPayday.setDate(now.getDate() + (14 - now.getDate() % 14)); // Rough estimate for next payday (every 2 weeks)
          return dueDate >= now && dueDate <= nextPayday && bill.status !== 'paid';
        })
        .reduce((sum, bill) => sum + (parseFloat(bill.amount) || 0), 0) : 0;

      const totalGoalsMonthly = Array.isArray(goals) ? goals
        .filter(g => g.is_active !== false)
        .reduce((sum, g) => sum + (parseFloat(g.monthly_contribution || g.monthlyContribution || 0)), 0) : 0;

      const notAvailable = totalSpent + upcomingBills + totalGoalsMonthly;
      if (notAvailable > 0) {
        insights.push({
          id: 'payday-preview',
          type: 'info',
          title: 'Payday Incoming',
          message: `Payday coming up â€" here's a preview of how your updated budget will look after bills and savings.`,
          impact: `$${Math.round(notAvailable)} not available`,
          impactValue: notAvailable,
          primaryAction: 'View Breakdown',
          secondaryAction: 'Dismiss',
          badge: null
        });
      }

      // If no insights, add a default one
      if (insights.length === 0 && currentMonthTransactions.length > 0) {
        insights.push({
          id: 'default-insight',
          type: 'info',
          title: 'Budget On Track',
          message: `Your spending looks healthy this month. Keep monitoring your budget to maintain financial wellness.`,
          impact: `${Math.round(budgetData.percentage)}% spent`,
          impactValue: budgetData.percentage,
          primaryAction: 'View Details',
          secondaryAction: 'Dismiss',
          badge: null
        });
      }

      setAiInsights(insights.slice(0, 3)); // Max 3 insights
    } catch (error) {
      console.error('Error calculating AI insights:', error);
      setAiInsights([]);
    }
  }, [transactions, backendBudget, backendSummary, budgetData, bills, goals]);

  // Fetch or calculate AI insights - run only on initial auth
  useEffect(() => {
    if (!isAuthenticated || !user?.id || hasInitializedInsights.current) return;

    let isMounted = true;

    const fetchInsights = async () => {
      setInsightsLoading(true);
      try {
        // Try to fetch from backend first
        const response = await InsightsService.getInsights({ limit: 3 });
        if (isMounted && response?.data?.success && response.data.data?.length > 0) {
          // Transform backend insights to our format
          const transformed = response.data.data.slice(0, 3).map(insight => ({
            id: insight.id || `insight-${Date.now()}`,
            type: insight.type || 'info',
            title: insight.title || insight.message?.split(':')[0] || 'Insight',
            message: insight.message || insight.description || '',
            impact: insight.impact || insight.impactAmount ? `$${Math.round(insight.impactAmount)} impact` : '',
            impactValue: insight.impactAmount || 0,
            primaryAction: insight.primaryAction || 'View Details',
            secondaryAction: insight.secondaryAction || 'Dismiss',
            badge: insight.isNew ? 'New' : null
          }));
          setAiInsights(transformed);
        } else if (isMounted) {
          // Fallback to calculated insights
          calculateAIInsights();
        }
        hasInitializedInsights.current = true;
      } catch (error) {
        console.error('Error fetching insights from backend, using calculated:', error);
        if (isMounted) {
          // Fallback to calculated insights
          calculateAIInsights();
        }
        hasInitializedInsights.current = true;
      } finally {
        if (isMounted) {
          setInsightsLoading(false);
        }
      }
    };

    fetchInsights();

    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user?.id]);

  // Update insights when data changes (if already initialized)
  useEffect(() => {
    // Only update if we've already loaded insights to prevent flickering
    if (!hasInitializedInsights.current || insightsLoading) return;
    // Only update calculated insights, not backend ones
    if (aiInsights.length > 0 && aiInsights[0]?.id && !aiInsights[0].id.startsWith('insight-')) return;
    calculateAIInsights();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transactions, backendBudget, backendSummary, budgetData, bills, goals, insightsLoading]);

  // Auto-detect smart categories from transaction history
  const detectSmartCategories = () => {
    if (!transactions || transactions.length === 0) return [];

    // Use ALL transactions from the last 3 months, not just current month
    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth() - 3, 1);

    // Filter recent transactions
    const recentTransactions = transactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      return txDate >= startDate && txDate <= now;
    });

    // Group by merchant/vendor
    const merchantMap = {};
    recentTransactions.forEach(tx => {
      if (isTransferTransaction(tx)) return;
      if (isDebitTransaction(tx)) {
        const amount = getTransactionAmountAbs(tx);
        const merchant = tx.merchant || tx.description || 'Other';
        const merchantKey = merchant.toLowerCase();

        if (!merchantMap[merchantKey]) {
          merchantMap[merchantKey] = {
            name: merchant,
            amount: 0,
            count: 0,
            avgAmount: 0
          };
        }

        merchantMap[merchantKey].amount += amount;
        merchantMap[merchantKey].count += 1;
      }
    });

    // Calculate averages and suggest budgets
    const suggestions = Object.values(merchantMap)
      .map(merchant => ({
        ...merchant,
        avgAmount: merchant.amount / merchant.count,
        suggestedBudget: Math.ceil((merchant.amount / 3) * 1.2) // Monthly estimate with 20% buffer
      }))
      .filter(m => m.count >= 1) // Suggest if visited 1+ times (lower threshold)
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 8); // Top 8 merchants

    return suggestions;
  };

  // Initialize suggested categories from transactions (for suggestions only, not for display)
  useEffect(() => {
    if (!transactionsLoading && transactions && transactions.length > 0) {
      const suggestions = detectSmartCategories();
      setSuggestedCategories(suggestions);
    }
  }, [transactions, transactionsLoading]);

  // REMOVED: localStorage saving/loading for smart categories
  // Categories should ONLY come from backend API, not from localStorage
  // This prevents deleted categories from reappearing

  // Track spending for each smart category
  const trackCategorySpending = (categoryName) => {
    if (!transactions || transactions.length === 0) return { spent: 0, count: 0, remaining: 0 };

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const categoryTransactions = transactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      const merchant = (tx.merchant || tx.description || '').toLowerCase();
      return txDate >= startOfMonth && txDate <= now && merchant.includes(categoryName.toLowerCase());
    });

    const spent = categoryTransactions.reduce((sum, tx) => {
      const amount = Math.abs(parseFloat(tx.amount) || 0);
      return sum + amount;
    }, 0);

    const category = smartCategories.find(c => c.name.toLowerCase() === categoryName.toLowerCase());
    const budget = category?.budget || 0;
    const remaining = Math.max(0, budget - spent);

    return {
      spent,
      count: categoryTransactions.length,
      remaining,
      avgAmount: categoryTransactions.length > 0 ? spent / categoryTransactions.length : 0
    };
  };

  // Get last month spending for a category to calculate trends
  const getCategoryLastMonthSpending = (categoryName) => {
    if (!transactions || transactions.length === 0) return 0;

    const now = new Date();
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    const lastMonthTransactions = transactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      const merchant = (tx.merchant || tx.description || '').toLowerCase();
      return txDate >= startOfLastMonth && txDate <= endOfLastMonth && merchant.includes(categoryName.toLowerCase());
    });

    return lastMonthTransactions.reduce((sum, tx) => {
      const amount = Math.abs(parseFloat(tx.amount) || 0);
      return sum + amount;
    }, 0);
  };

  // Get category trend vs last month
  const getCategoryTrend = (categoryName, currentSpent) => {
    const lastMonthSpent = getCategoryLastMonthSpending(categoryName);
    if (lastMonthSpent === 0) return { text: 'Stable spending', change: 0 };
    
    const change = ((currentSpent - lastMonthSpent) / lastMonthSpent) * 100;
    if (Math.abs(change) < 5) {
      return { text: 'Stable spending', change: 0 };
    }
    const sign = change > 0 ? '+' : '';
    return { text: `${sign}${Math.round(change)}% vs last month`, change };
  };

  // Get status badge for category (excellent/warning/healthy)
  const getCategoryStatus = (percentage, spent, budget) => {
    if (percentage >= 100) {
      return { label: 'warning', color: 'bg-orange-100 hover:!bg-orange-100 text-orange-700 border-orange-200' };
    } else if (percentage >= 90) {
      return { label: 'warning', color: 'bg-orange-100 hover:!bg-orange-100 text-orange-700 border-orange-200' };
    } else if (percentage < 80 && spent > 0) {
      return { label: 'excellent', color: 'bg-green-100 hover:!bg-green-100 text-green-700 border-green-200' };
    }
    return { label: 'healthy', color: 'bg-blue-100 hover:!bg-blue-100 text-blue-700 border-blue-200' };
  };

  // Get alert for category
  const getCategoryAlert = (category) => {
    const tracking = trackCategorySpending(category.name);
    const percentage = category.budget > 0 ? (tracking.spent / category.budget) * 100 : 0;

    if (percentage >= 100) {
      return { type: 'error', message: 'Budget exceeded!' };
    } else if (percentage >= 95) {
      return { type: 'warning', message: 'Almost out of budget' };
    } else if (percentage >= 80) {
      return { type: 'info', message: 'Budget getting low' };
    }

    // Calculate remaining purchases
    if (tracking.avgAmount > 0) {
      const remainingPurchases = Math.floor(tracking.remaining / tracking.avgAmount);
      if (remainingPurchases <= 1 && remainingPurchases > 0) {
        return { type: 'info', message: `~1 more purchase left` };
      } else if (remainingPurchases <= 3 && remainingPurchases > 0) {
        return { type: 'info', message: `~${remainingPurchases} more purchases left` };
      }
    }

    return null;
  };

  // Add new category - connects to POST /api/budgets/{userId}/categories
  const handleAddCategory = async (category) => {
    if (!user?.id) {
      console.error('âŒ User not authenticated');
      toast.error('You must be logged in to add a category.');
      return { success: false, error: 'User not authenticated' };
    }

    if (!category.name || !category.name.trim()) {
      toast.error('Category name is required');
      return { success: false, error: 'Category name is required' };
    }

    // Ensure budget is a valid number (default to 0 if invalid)
    const budgetAmount = parseFloat(category.suggestedBudget || category.budget || 0);
    const validBudget = isNaN(budgetAmount) ? 0 : budgetAmount;
    
    // Get icon name as string for backend
    const iconName = getCategoryIconName(category.name);
    const colorValue = getCategoryColorByName(category.name);
    const categoryName = category.name.trim();
    
    const categoryData = {
      name: categoryName,
      budget: validBudget,
      categoryType: 'smart',
      icon: iconName,
      color: colorValue,
      transactionCategory: categoryName
    };

    console.log('âž• Adding category via POST /api/budgets/{userId}/categories:', {
      userId: user.id,
      categoryData
    });

    try {
      const result = await addCategory(categoryData);

      if (result.success) {
        console.log('âœ… Category added successfully:', result.data);
        // Show success message
        toast.success('Category added successfully!');
        // Refresh all budget-related data to update Spending Overview
        if (fetchBudget) {
          await fetchBudget();
        }
        await fetchCategories();
        await fetchSummary();
        // Also refresh spending breakdown
        if (fetchSpending && backendBudget) {
          const now = new Date();
          const period = backendBudget.period || 'monthly';
          let startDate, endDate;
          
          if (period === 'monthly') {
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          } else if (period === 'weekly') {
            const dayOfWeek = now.getDay();
            startDate = new Date(now);
            startDate.setDate(now.getDate() - dayOfWeek);
            endDate = new Date(startDate);
            endDate.setDate(startDate.getDate() + 6);
          } else {
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          }
          
          await fetchSpending({
            startDate: startDate.toISOString().split('T')[0],
            endDate: endDate.toISOString().split('T')[0]
          });
        }
        return { success: true };
      } else {
        console.error('âŒ Failed to add category:', result.error);
        toast.error(result.error || 'Failed to add category. Please try again.');
        // NO FALLBACK - categories should only come from backend
        return { success: false, error: result.error };
      }
    } catch (error) {
      console.error('Error adding category:', error);
      toast.error(error.message || 'An error occurred while adding the category. Please try again.');
      // NO FALLBACK - categories should only come from backend
      return { success: false, error: error.message };
    }
  };

  const handleAddCustomCategory = async () => {
    const name = (newCategoryName || '').trim();
    const parsedBudget = parseFloat(newCategoryBudget || 0);
    if (!name) {
      toast.error('Please enter a category name');
      return { success: false, error: 'Category name is required' };
    }
    
    // Check if category already exists (check both local and backend categories)
    const categoryExists = smartCategories.some(c => c.name.toLowerCase() === name.toLowerCase()) ||
      (backendCategories && backendCategories.some(c => c.name?.toLowerCase() === name.toLowerCase()));
    
    if (categoryExists) {
      console.warn('âš ï¸ Category already exists');
      toast.error('This category already exists');
      return { success: false, error: 'Category already exists' };
    }

    const category = { name, suggestedBudget: isNaN(parsedBudget) ? 100 : parsedBudget };
    const result = await handleAddCategory(category);
    if (result?.success) {
      setNewCategoryName('');
      setNewCategoryBudget('');
    }
    return result;
  };

  // Update category budget - now connects to backend
  const handleUpdateCategory = async (id, updates) => {
    if (!user?.id) {
      console.error('âŒ User not authenticated');
      return;
    }

    // Ensure ID is a string (backend expects UUID string)
    const categoryId = String(id);
    
    // Handle both old format (id, budget) and new format (id, updates object)
    const updateData = typeof updates === 'number' || typeof updates === 'string'
      ? { budget: parseFloat(updates) || 0 }
      : {
          ...(updates.name !== undefined && { name: updates.name }),
          ...(updates.budget !== undefined && { budget: parseFloat(updates.budget) || 0 }),
          ...(updates.icon !== undefined && { icon: updates.icon }),
          ...(updates.color !== undefined && { color: updates.color }),
          ...(updates.transactionCategory !== undefined && { transactionCategory: updates.transactionCategory }),
          ...(updates.isActive !== undefined && { isActive: updates.isActive }),
          ...(updates.order !== undefined && { order: updates.order })
        };
    
    console.log('🔄 Updating category:', { categoryId, updateData, smartCategories });

    try {
      const result = await updateCategory(categoryId, updateData);

      if (result.success) {
        console.log('✅ Category updated successfully:', result.data);
        // Refresh all budget-related data to update Spending Overview
        if (fetchBudget) {
          await fetchBudget();
        }
        await fetchCategories();
        await fetchSummary();
        // Also refresh spending breakdown
        if (fetchSpending && backendBudget) {
          const now = new Date();
          const period = backendBudget.period || 'monthly';
          let startDate, endDate;
          
          if (period === 'monthly') {
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          } else if (period === 'weekly') {
            const dayOfWeek = now.getDay();
            startDate = new Date(now);
            startDate.setDate(now.getDate() - dayOfWeek);
            endDate = new Date(startDate);
            endDate.setDate(startDate.getDate() + 6);
          } else {
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          }
          
          await fetchSpending({
            startDate: startDate.toISOString().split('T')[0],
            endDate: endDate.toISOString().split('T')[0]
          });
        }
        // Show success message
        toast.success('Category updated successfully!');
        return { success: true };
      } else {
        console.error('âŒ Failed to update category:', result.error);
        // Show error message
        toast.error(result.error || 'Failed to update category. Please try again.');
        // NO FALLBACK - refresh from backend instead
        await fetchCategories();
        return { success: false, error: result.error };
      }
    } catch (error) {
      console.error('Error updating category:', error);
      // Show error message
      toast.error(error.message || 'An error occurred while updating the category. Please try again.');
      // NO FALLBACK - refresh from backend instead
      await fetchCategories();
      return { success: false, error: error.message };
    }
  };

  // Open delete confirmation modal
  const openDeleteModal = (id, type = 'smart') => {
    if (!user?.id) {
      console.error('âŒ User not authenticated');
      toast.error('You must be logged in to delete a category.');
      return;
    }

    // Ensure ID is a string (backend expects UUID string)
    const categoryId = String(id);
    
    if (!categoryId || categoryId === 'undefined' || categoryId === 'null') {
      console.error('âŒ Invalid category ID:', id);
      toast.error('Invalid category ID. Cannot delete category.');
      return;
    }

    setCategoryToDelete(categoryId);
    setCategoryToDeleteType(type);
    setIsDeleteModalOpen(true);
  };

  // Confirm and execute category deletion
  const confirmDeleteCategory = async () => {
    if (!categoryToDelete || !user?.id) {
      return;
    }

    setIsDeletingCategory(true);

    try {
      const result = await deleteCategory(categoryToDelete);

      if (result.success) {
        console.log('✅ Category deleted successfully');
        // Refresh all budget-related data to update Spending Overview
        if (fetchBudget) {
          await fetchBudget();
        }
        await fetchCategories();
        await fetchSummary();
        // Also refresh spending breakdown
        if (fetchSpending && backendBudget) {
          const now = new Date();
          const period = backendBudget.period || 'monthly';
          let startDate, endDate;
          
          if (period === 'monthly') {
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          } else if (period === 'weekly') {
            const dayOfWeek = now.getDay();
            startDate = new Date(now);
            startDate.setDate(now.getDate() - dayOfWeek);
            endDate = new Date(startDate);
            endDate.setDate(startDate.getDate() + 6);
          } else {
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          }
          
          await fetchSpending({
            startDate: startDate.toISOString().split('T')[0],
            endDate: endDate.toISOString().split('T')[0]
          });
        }
        
        // Show success message
        toast.success(result.message || 'Category deleted successfully!');
        
        // Update local state based on category type
        if (categoryToDeleteType === 'smart') {
          setSmartCategories(smartCategories.filter(cat => {
            const catId = String(cat.id || '');
            const backendId = String(cat._backendData?.id || '');
            return catId !== categoryToDelete && backendId !== categoryToDelete;
          }));
        } else {
          setDiscretionaryCategories(discretionaryCategories.filter(cat => cat.id !== categoryToDelete));
        }

        // Close modal and reset state
        setIsDeleteModalOpen(false);
        setCategoryToDelete(null);
        setCategoryToDeleteType(null);
      } else {
        console.error('âŒ Failed to delete category:', result.error);
        toast.error(result.error || 'Failed to delete category. Please try again.');
      }
    } catch (error) {
      console.error('Error deleting category:', error);
      toast.error(error.message || 'An error occurred while deleting the category. Please try again.');
    } finally {
      setIsDeletingCategory(false);
    }
  };

  // Legacy function for backward compatibility - now opens modal
  const handleDeleteCategory = (id) => {
    openDeleteModal(id, 'smart');
  };

  // Get icon for category (returns React component for UI)
  const getCategoryIcon = (name) => {
    const lowerName = name.toLowerCase();
    if (lowerName.includes('starbucks') || lowerName.includes('coffee')) return Coffee;
    if (lowerName.includes('uber') || lowerName.includes('lyft') || lowerName.includes('taxi')) return Car;
    if (lowerName.includes('internet') || lowerName.includes('wifi') || lowerName.includes('verizon') || lowerName.includes('at&t')) return Wifi;
    if (lowerName.includes('amazon') || lowerName.includes('shopping')) return ShoppingBag;
    if (lowerName.includes('restaurant') || lowerName.includes('food')) return Utensils;
    return DollarSign;
  };

  // Get icon name as string for backend API
  const getCategoryIconName = (name) => {
    const lowerName = name.toLowerCase();
    if (lowerName.includes('starbucks') || lowerName.includes('coffee')) return 'coffee';
    if (lowerName.includes('uber') || lowerName.includes('lyft') || lowerName.includes('taxi') || lowerName.includes('transport')) return 'car';
    if (lowerName.includes('internet') || lowerName.includes('wifi') || lowerName.includes('verizon') || lowerName.includes('at&t')) return 'wifi';
    if (lowerName.includes('amazon') || lowerName.includes('shopping')) return 'shopping-bag';
    if (lowerName.includes('restaurant') || lowerName.includes('food') || lowerName.includes('dining')) return 'utensils';
    return 'dollar-sign';
  };

  // Calculate income allocation (Income â†' Expenses â†' Bills â†' Savings)
  useEffect(() => {
    if (!plaidLoading && !billsLoading && !transactionsLoading) {
      // Only use actual user income - no Plaid balance fallback
      const monthlyIncome = user?.monthlyIncome || 0;

      // Calculate total expenses from transactions and receipts (current month)
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      const currentMonthTransactions = transactions.filter(tx => {
        const txDate = new Date(tx.date || tx.createdAt);
        return txDate >= startOfMonth && txDate <= now;
      });

      const currentMonthReceipts = Array.isArray(receipts) ? receipts.filter(receipt => {
        const receiptDate = new Date(receipt.uploadDate || receipt.createdAt || receipt.date);
        return receiptDate >= startOfMonth && receiptDate <= now;
      }) : [];

      // Track receipts already in transactions
      const receiptIdsInTransactions = new Set();
      currentMonthTransactions.forEach(tx => {
        if (tx.receipt_id || tx.isReceipt) {
          receiptIdsInTransactions.add(tx.receipt_id || tx.id);
        }
        if (tx.description) {
          currentMonthReceipts.forEach(receipt => {
            const txAmount = Math.abs(parseFloat(tx.amount) || 0);
            const receiptAmount = Math.abs(parseFloat(receipt.amount) || 0);
            if (Math.abs(txAmount - receiptAmount) < 0.01) {
              receiptIdsInTransactions.add(receipt.id || receipt._id);
            }
          });
        }
      });

      // Calculate transaction spending
      const transactionSpending = currentMonthTransactions.reduce((sum, tx) => {
        if (isTransferTransaction(tx)) return sum;
        if (!isDebitTransaction(tx)) return sum;
        return sum + getTransactionAmountAbs(tx);
      }, 0);

      // Calculate receipt spending (not already in transactions)
      const receiptSpending = currentMonthReceipts.reduce((sum, receipt) => {
        const receiptId = receipt.id || receipt._id;
        if (!receiptIdsInTransactions.has(receiptId)) {
          const amount = Math.abs(parseFloat(receipt.amount) || 0);
          return sum + amount;
        }
        return sum;
      }, 0);

      const totalExpenses = transactionSpending + receiptSpending;

      // Calculate total bills
      const currentMonthBills = Array.isArray(bills) ? bills.filter(bill => {
        const isActive = bill.status !== 'cancelled' && bill.is_recurring !== false;
        const frequency = bill.frequency || 'monthly';
        if (frequency === 'monthly' && isActive) {
          return true;
        }
        const billDate = new Date(bill.dueDate || bill.date || bill.createdAt);
        return billDate >= startOfMonth && billDate <= now && isActive;
      }) : [];

      const totalBills = currentMonthBills.reduce((sum, bill) => {
        return sum + (parseFloat(bill.amount) || 0);
      }, 0);

      // Calculate savings (Income - Expenses - Bills)
      const savings = Math.max(0, monthlyIncome - totalExpenses - totalBills);

      // Discretionary is what remains after bills for planned spending
      const discretionary = Math.max(0, monthlyIncome - totalBills);

      setIncomeAllocation({
        monthlyIncome,
        totalExpenses,
        totalBills,
        savings,
        discretionary
      });
    }
  }, [plaidLoading, billsLoading, transactionsLoading, user, plaidTotalBalance, transactions, receipts]);

  // Load discretionary categories from localStorage
  useEffect(() => {
    const savedDiscretionary = localStorage.getItem('discretionaryCategories');
    if (savedDiscretionary) {
      try {
        const parsed = JSON.parse(savedDiscretionary);
        const categoriesWithIcons = parsed.map(cat => ({
          ...cat,
          icon: getCategoryIcon(cat.name)
        }));
        setDiscretionaryCategories(categoriesWithIcons);
      } catch (e) {
        console.error('Error loading discretionary categories:', e);
      }
    }
  }, []);

  // Save discretionary categories to localStorage
  useEffect(() => {
    if (discretionaryCategories.length > 0) {
      const categoriesToSave = discretionaryCategories.map(cat => ({
        id: cat.id,
        name: cat.name,
        budget: cat.budget
      }));
      localStorage.setItem('discretionaryCategories', JSON.stringify(categoriesToSave));
    }
  }, [discretionaryCategories]);

  // Track discretionary spending for a category
  const trackDiscretionarySpending = (categoryName) => {
    if (!transactions || transactions.length === 0) return { spent: 0, count: 0, remaining: 0, percentage: 0 };

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const categoryTransactions = transactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      const merchant = (tx.merchant || tx.description || '').toLowerCase();
      return txDate >= startOfMonth && txDate <= now && merchant.includes(categoryName.toLowerCase());
    });

    const spent = categoryTransactions.reduce((sum, tx) => {
      const amount = Math.abs(parseFloat(tx.amount) || 0);
      return sum + amount;
    }, 0);

    const category = discretionaryCategories.find(c => c.name.toLowerCase() === categoryName.toLowerCase());
    const budget = category?.budget || 0;
    const remaining = Math.max(0, budget - spent);

    return {
      spent,
      count: categoryTransactions.length,
      remaining,
      percentage: budget > 0 ? (spent / budget) * 100 : 0
    };
  };

  // Handle add discretionary category - now connects to backend
  const handleAddDiscretionaryCategory = async (name, budgetAmount) => {
    if (!user?.id) return;

    try {
      const result = await addCategory({
        name,
        budget: parseFloat(budgetAmount) || 0,
        categoryType: 'discretionary',
        icon: getCategoryIcon(name),
        color: getCategoryColorByName(name),
        transactionCategory: name
      });

      if (result.success) {
        console.log('âœ… Category added successfully:', result.data);
        // Refresh budget summary to get updated data
        await fetchSummary();
      } else {
        console.error('âŒ Failed to add category:', result.error);
        // Fallback to local state if backend fails
        const newCategory = {
          id: Date.now(),
          name,
          budget: parseFloat(budgetAmount) || 0,
          icon: getCategoryIcon(name)
        };
        setDiscretionaryCategories([...discretionaryCategories, newCategory]);
      }
    } catch (error) {
      console.error('Error adding category:', error);
      // Fallback to local state
      const newCategory = {
        id: Date.now(),
        name,
        budget: parseFloat(budgetAmount) || 0,
        icon: getCategoryIcon(name)
      };
      setDiscretionaryCategories([...discretionaryCategories, newCategory]);
    }
  };

  // Handle update discretionary category - now connects to backend
  const handleUpdateDiscretionaryCategory = async (id, budgetAmount) => {
    try {
      const result = await updateCategory(id, {
        budget: parseFloat(budgetAmount) || 0
      });

      if (result.success) {
        console.log('âœ… Category updated successfully:', result.data);
        await fetchSummary();
      } else {
        console.error('âŒ Failed to update category:', result.error);
        // Fallback to local state
        setDiscretionaryCategories(discretionaryCategories.map(cat =>
          cat.id === id ? { ...cat, budget: parseFloat(budgetAmount) || 0 } : cat
        ));
      }
    } catch (error) {
      console.error('Error updating category:', error);
      // Fallback to local state
      setDiscretionaryCategories(discretionaryCategories.map(cat =>
        cat.id === id ? { ...cat, budget: parseFloat(budgetAmount) || 0 } : cat
      ));
    }
  };

  // Handle delete discretionary category - now opens modal
  const handleDeleteDiscretionaryCategory = (id) => {
    openDeleteModal(id, 'discretionary');
  };

  // Helper function to get category color by name
  const getCategoryColorByName = (name) => {
    const lowerName = name.toLowerCase();
    const colorMap = {
      'coffee': '#8B4513',
      'food': '#FF6B6B',
      'transport': '#4ECDC4',
      'shopping': '#95E1D3',
      'entertainment': '#F38181',
      'groceries': '#AA96DA',
      'dining': '#FCBAD3',
      'gas': '#FFFFD2'
    };

    for (const [key, color] of Object.entries(colorMap)) {
      if (lowerName.includes(key)) return color;
    }

    return '#8B5CF6'; // Default purple
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'decimal',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
  };

  const BudgetRadialProgress = ({ value, maxValue, size = 40, strokeWidth = 4, strokeColor, isDataReady = true }) => {
    const [displayValue, setDisplayValue] = useState(0);
    const hasStarted = useRef(false);

    // Don't render anything until data is ready
    if (!isDataReady) {
      return null;
    }

    // Simple one-time animation - only start once
    useEffect(() => {
      if (hasStarted.current) return;
      
      const numericValue = Number(value) || 0;
      const numericMax = Number(maxValue) || 0;
      const target = Math.max(0, numericMax > 0 ? Math.min(numericValue, numericMax) : numericValue);
      
      hasStarted.current = true;
      
      // Simple animation: set to target with CSS transition
      setDisplayValue(target);
    }, [isDataReady, value, maxValue]);

    const numericValue = Number(value) || 0;
    const numericMax = Number(maxValue) || 0;
    const safeMax = Math.max(numericMax, numericValue, 1);
    const radius = Math.max((size - strokeWidth) / 2, 0);
    const circumference = 2 * Math.PI * radius;
    const fillPercentage = Math.min(displayValue / safeMax, 1);
    const strokeDashoffset = circumference * (1 - fillPercentage);

    const resolvedStrokeColor = strokeColor
      ? strokeColor
      : fillPercentage < 0.7
      ? '#10B981'
      : fillPercentage < 0.9
      ? '#F59E0B'
      : '#EF4444';

    return (
      <div style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#E5E7EB"
            strokeWidth={strokeWidth}
            fill="none"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={resolvedStrokeColor}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            style={{ transition: 'stroke-dashoffset 0.7s ease-out' }}
          />
        </svg>
      </div>
    );
  };

  // Get date range for a period
  const getDateRangeForPeriod = (period) => {
    const now = new Date();
    let startDate, endDate;

    switch (period) {
      case 'thisWeek':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        endDate = now;
        break;
      case 'lastWeek':
        endDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        startDate = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
        break;
      case 'thisMonth':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        endDate = now;
        break;
      case 'lastMonth':
        startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        endDate = new Date(now.getFullYear(), now.getMonth(), 0);
        break;
      case 'last3Months':
        startDate = new Date(now.getFullYear(), now.getMonth() - 3, 1);
        endDate = now;
        break;
      case 'last6Months':
        startDate = new Date(now.getFullYear(), now.getMonth() - 6, 1);
        endDate = now;
        break;
      case 'thisYear':
        startDate = new Date(now.getFullYear(), 0, 1);
        endDate = now;
        break;
      case 'lastYear':
        startDate = new Date(now.getFullYear() - 1, 0, 1);
        endDate = new Date(now.getFullYear() - 1, 11, 31);
        break;
      default:
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        endDate = now;
    }

    return { startDate, endDate };
  };

  // Fetch period data from API
  const fetchPeriodDataFromAPI = async (period) => {
    const { startDate, endDate } = getDateRangeForPeriod(period);
    const startDateStr = startDate.toISOString().split('T')[0];
    const endDateStr = endDate.toISOString().split('T')[0];

    try {
      // Use Plaid transactions from FinancialDataContext (already loaded)
      const transactionsList = Array.isArray(transactions) ? transactions : [];

      // Filter transactions by date range for the selected period
      const periodTransactions = transactionsList.filter(tx => {
        const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
        return txDate >= startDate && txDate <= endDate;
      });

      // Filter receipts (still use local data as receipts API may be separate)
      const periodReceipts = Array.isArray(receipts) ? receipts.filter(receipt => {
        const receiptDate = new Date(receipt.uploadDate || receipt.createdAt || receipt.date);
        return receiptDate >= startDate && receiptDate <= endDate;
      }) : [];

      // Filter bills - include paid bills for the period
      const periodBills = Array.isArray(bills) ? bills.filter(bill => {
        // Try multiple possible date field names
        const dueDateRaw = bill.dueDate || bill.due_date || bill.nextDueDate || bill.next_due_date || bill.date;
        const paidDateRaw = bill.paidDate || bill.paid_date || bill.last_paid_date || bill.lastPaidDate;
        const billDate = dueDateRaw ? new Date(dueDateRaw) : (bill.createdAt ? new Date(bill.createdAt) : null);
        const billStatus = bill.status || 'pending';
        
        if (!billDate || isNaN(billDate.getTime())) {
          return false;
        }
        
        // Include bills that were paid during this period
        if (billStatus === 'paid' && paidDateRaw) {
          const paidDate = new Date(paidDateRaw);
          if (!isNaN(paidDate.getTime())) {
          return paidDate >= startDate && paidDate <= endDate;
          }
        }
        
        // Include bills that are due during this period (for unpaid bills)
        if (billStatus !== 'paid' && billStatus !== 'cancelled') {
          return billDate >= startDate && billDate <= endDate;
        }
        
        return false;
      }) : [];

      // Track receipts already in transactions
      const receiptIdsInTransactions = new Set();
      periodTransactions.forEach(tx => {
        if (tx.receipt_id || tx.isReceipt) {
          receiptIdsInTransactions.add(tx.receipt_id || tx.id);
        }
        // Also check if transaction description matches receipt amount/merchant
        if (tx.description) {
          periodReceipts.forEach(receipt => {
            const txAmount = Math.abs(parseFloat(tx.amount) || 0);
            const receiptAmount = Math.abs(parseFloat(receipt.amount) || 0);
            // If amounts match and dates are close, likely same transaction
            if (Math.abs(txAmount - receiptAmount) < 0.01) {
              receiptIdsInTransactions.add(receipt.id || receipt._id);
            }
          });
        }
      });

      // Calculate spending from Plaid transactions (using improved expense detection)
      const txSpending = periodTransactions.reduce((sum, tx) => {
        const rawAmount = Number(tx.amount) || 0;
        const type = String(tx.type || '').toLowerCase();
        const description = String(tx.description || tx.merchant || tx.name || '').toLowerCase();
        
        // Determine if this is an expense
        let isExpense = false;
        
        // Check transaction type for expense indicators
        if (type === 'debit' || type === 'payment' || type === 'purchase' || type === 'withdrawal') {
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

      // Calculate receipt spending - count all receipts in the period (they're already filtered)
      const receiptSpending = periodReceipts.reduce((sum, receipt) => {
        const receiptId = receipt.id || receipt._id;
        // Only exclude if this receipt is already counted in transactions
        if (!receiptIdsInTransactions.has(receiptId)) {
          // Try multiple possible amount field names
          let amount = 0;
          if (receipt.amount !== null && receipt.amount !== undefined) {
            if (typeof receipt.amount === 'number') {
              amount = Math.abs(receipt.amount);
            } else if (typeof receipt.amount === 'string' && receipt.amount.trim() !== '') {
              amount = Math.abs(parseFloat(receipt.amount) || 0);
            }
          }
          if (amount === 0 && receipt.totalAmount !== null && receipt.totalAmount !== undefined) {
            if (typeof receipt.totalAmount === 'number') {
              amount = Math.abs(receipt.totalAmount);
            } else if (typeof receipt.totalAmount === 'string' && receipt.totalAmount.trim() !== '') {
              amount = Math.abs(parseFloat(receipt.totalAmount) || 0);
            }
          }
          if (amount === 0 && receipt.total !== null && receipt.total !== undefined) {
            if (typeof receipt.total === 'number') {
              amount = Math.abs(receipt.total);
            } else if (typeof receipt.total === 'string' && receipt.total.trim() !== '') {
              amount = Math.abs(parseFloat(receipt.total) || 0);
            }
          }
          return sum + amount;
        }
        return sum;
      }, 0);

      // Calculate bill spending - count all bills in periodBills (they're already filtered by date/status)
      const billSpending = periodBills.reduce((sum, bill) => {
        // Try multiple possible amount field names
        let amount = 0;
        if (bill.amount !== null && bill.amount !== undefined) {
          if (typeof bill.amount === 'number') {
            amount = Math.abs(bill.amount);
          } else if (typeof bill.amount === 'string' && bill.amount.trim() !== '') {
            amount = Math.abs(parseFloat(bill.amount) || 0);
          }
        }
        if (amount === 0 && bill.totalAmount !== null && bill.totalAmount !== undefined) {
          if (typeof bill.totalAmount === 'number') {
            amount = Math.abs(bill.totalAmount);
          } else if (typeof bill.totalAmount === 'string' && bill.totalAmount.trim() !== '') {
            amount = Math.abs(parseFloat(bill.totalAmount) || 0);
          }
        }
        if (amount === 0 && bill.total !== null && bill.total !== undefined) {
          if (typeof bill.total === 'number') {
            amount = Math.abs(bill.total);
          } else if (typeof bill.total === 'string' && bill.total.trim() !== '') {
            amount = Math.abs(parseFloat(bill.total) || 0);
          }
        }
          return sum + amount;
      }, 0);

      const totalSpending = txSpending + receiptSpending + billSpending;

      // Calculate category breakdown
      const categoryMap = {};
      const transactionCountMap = {};

      periodTransactions.forEach(tx => {
        const rawAmount = Number(tx.amount) || 0;
        const type = String(tx.type || '').toLowerCase();
        const description = String(tx.description || tx.merchant || tx.name || '').toLowerCase();
        
        // Determine if this is an expense (same logic as above)
        let isExpense = false;
        
        if (type === 'debit' || type === 'payment' || type === 'purchase' || type === 'withdrawal') {
          isExpense = true;
        }
        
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
            isExpense = false;
          }
        }
        
        if (!isExpense && type === '') {
          if (rawAmount > 0) {
            isExpense = true;
          }
        }
        
        if (isExpense) {
          // Get category name (handle array format)
          let categoryName = 'Other';
          if (tx.category) {
            if (Array.isArray(tx.category)) {
              categoryName = tx.category[0] || 'Other';
            } else if (typeof tx.category === 'string') {
              categoryName = tx.category;
            }
          } else if (tx.subcategory) {
            categoryName = tx.subcategory;
          }
          
          categoryMap[categoryName] = (categoryMap[categoryName] || 0) + Math.abs(rawAmount);

          if (!transactionCountMap[categoryName]) {
            transactionCountMap[categoryName] = new Set();
          }
          transactionCountMap[categoryName].add(tx.id || tx._id || tx.transaction_id);
        }
      });

      periodReceipts.forEach(receipt => {
        const receiptId = receipt.id || receipt._id;
        if (!receiptIdsInTransactions.has(receiptId)) {
          // Try multiple possible amount field names
          let amount = 0;
          if (typeof receipt.amount === 'number') {
            amount = Math.abs(receipt.amount);
          } else if (typeof receipt.amount === 'string') {
            amount = Math.abs(parseFloat(receipt.amount) || 0);
          } else if (receipt.totalAmount) {
            amount = Math.abs(parseFloat(receipt.totalAmount) || 0);
          } else if (receipt.total) {
            amount = Math.abs(parseFloat(receipt.total) || 0);
          }
          const category = receipt.category || receipt.vendorName || 'Receipts';
          categoryMap[category] = (categoryMap[category] || 0) + amount;

          if (!transactionCountMap[category]) {
            transactionCountMap[category] = new Set();
          }
          transactionCountMap[category].add(receiptId);
        }
      });

      periodBills.forEach(bill => {
        // Try multiple possible amount field names
        let amount = 0;
        if (typeof bill.amount === 'number') {
          amount = Math.abs(bill.amount);
        } else if (typeof bill.amount === 'string') {
          amount = Math.abs(parseFloat(bill.amount) || 0);
        } else if (bill.totalAmount) {
          amount = Math.abs(parseFloat(bill.totalAmount) || 0);
        } else if (bill.total) {
          amount = Math.abs(parseFloat(bill.total) || 0);
        }
        const category = bill.category || bill.name || bill.vendor || 'Bills';
        categoryMap[category] = (categoryMap[category] || 0) + amount;

        if (!transactionCountMap[category]) {
          transactionCountMap[category] = new Set();
        }
        transactionCountMap[category].add(bill.id || bill._id);
      });

      const categories = Object.entries(categoryMap)
        .map(([name, amount]) => ({
          name,
          amount,
          percentage: totalSpending > 0 ? (amount / totalSpending) * 100 : 0,
          transactionCount: transactionCountMap[name] ? transactionCountMap[name].size : 0
        }))
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 10);

      return {
        totalSpending,
        transactionCount: periodTransactions.length,
        receiptCount: periodReceipts.length,
        billCount: periodBills.length,
        categories
      };
    } catch (error) {
      console.error(`❌ Error fetching period data for ${period}:`, error);
      // Fall back to local calculation if API fails
      return calculatePeriodDataLocal(period);
    }
  };

  // Calculate spending for a specific period (local fallback)
  const calculatePeriodDataLocal = (period) => {
    const { startDate, endDate } = getDateRangeForPeriod(period);
    const transactionsList = Array.isArray(transactions) ? transactions : [];

    // Filter transactions
    const periodTransactions = transactionsList.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      return txDate >= startDate && txDate <= endDate;
    });

    // Filter receipts
    const periodReceipts = Array.isArray(receipts) ? receipts.filter(receipt => {
      const receiptDate = new Date(receipt.uploadDate || receipt.createdAt || receipt.date);
      return receiptDate >= startDate && receiptDate <= endDate;
    }) : [];

    // Filter bills - include paid bills for the period
    const periodBills = Array.isArray(bills) ? bills.filter(bill => {
      // Try multiple possible date field names
      const dueDateRaw = bill.dueDate || bill.due_date || bill.nextDueDate || bill.next_due_date || bill.date;
      const paidDateRaw = bill.paidDate || bill.paid_date || bill.last_paid_date || bill.lastPaidDate;
      const billDate = dueDateRaw ? new Date(dueDateRaw) : (bill.createdAt ? new Date(bill.createdAt) : null);
      const billStatus = bill.status || 'pending';
      
      if (!billDate || isNaN(billDate.getTime())) {
        return false;
      }
      
      // Include bills that were paid during this period
      if (billStatus === 'paid' && paidDateRaw) {
        const paidDate = new Date(paidDateRaw);
        if (!isNaN(paidDate.getTime())) {
        return paidDate >= startDate && paidDate <= endDate;
        }
      }
      
      // Include bills that are due during this period (for unpaid bills)
      if (billStatus !== 'paid' && billStatus !== 'cancelled') {
        return billDate >= startDate && billDate <= endDate;
      }
      
      return false;
    }) : [];

    // Track receipts already in transactions
    const receiptIdsInTransactions = new Set();
    periodTransactions.forEach(tx => {
      if (tx.receipt_id || tx.isReceipt) {
        receiptIdsInTransactions.add(tx.receipt_id || tx.id);
      }
      // Also check if transaction description matches receipt amount/merchant
      if (tx.description) {
        periodReceipts.forEach(receipt => {
          const txAmount = Math.abs(parseFloat(tx.amount) || 0);
          const receiptAmount = Math.abs(parseFloat(receipt.amount) || 0);
          // If amounts match and dates are close, likely same transaction
          if (Math.abs(txAmount - receiptAmount) < 0.01) {
            receiptIdsInTransactions.add(receipt.id || receipt._id);
          }
        });
      }
    });

    // Calculate spending from Plaid transactions (using improved expense detection)
    const txSpending = periodTransactions.reduce((sum, tx) => {
      const rawAmount = Number(tx.amount) || 0;
      const type = String(tx.type || '').toLowerCase();
      const description = String(tx.description || tx.merchant || tx.name || '').toLowerCase();
      
      // Determine if this is an expense
      let isExpense = false;
      
      // Check transaction type for expense indicators
      if (type === 'debit' || type === 'payment' || type === 'purchase' || type === 'withdrawal') {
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

    // Calculate receipt spending - count all receipts in the period (they're already filtered)
    const receiptSpending = periodReceipts.reduce((sum, receipt) => {
      const receiptId = receipt.id || receipt._id;
      // Only exclude if this receipt is already counted in transactions
      if (!receiptIdsInTransactions.has(receiptId)) {
        // Try multiple possible amount field names
        let amount = 0;
        if (receipt.amount !== null && receipt.amount !== undefined) {
          if (typeof receipt.amount === 'number') {
            amount = Math.abs(receipt.amount);
          } else if (typeof receipt.amount === 'string' && receipt.amount.trim() !== '') {
            amount = Math.abs(parseFloat(receipt.amount) || 0);
          }
        }
        if (amount === 0 && receipt.totalAmount !== null && receipt.totalAmount !== undefined) {
          if (typeof receipt.totalAmount === 'number') {
            amount = Math.abs(receipt.totalAmount);
          } else if (typeof receipt.totalAmount === 'string' && receipt.totalAmount.trim() !== '') {
            amount = Math.abs(parseFloat(receipt.totalAmount) || 0);
          }
        }
        if (amount === 0 && receipt.total !== null && receipt.total !== undefined) {
          if (typeof receipt.total === 'number') {
            amount = Math.abs(receipt.total);
          } else if (typeof receipt.total === 'string' && receipt.total.trim() !== '') {
            amount = Math.abs(parseFloat(receipt.total) || 0);
          }
        }
        return sum + amount;
      }
      return sum;
    }, 0);

    // Calculate bill spending - count all bills in periodBills (they're already filtered by date/status)
    const billSpending = periodBills.reduce((sum, bill) => {
      // Try multiple possible amount field names
      let amount = 0;
      if (bill.amount !== null && bill.amount !== undefined) {
        if (typeof bill.amount === 'number') {
          amount = Math.abs(bill.amount);
        } else if (typeof bill.amount === 'string' && bill.amount.trim() !== '') {
          amount = Math.abs(parseFloat(bill.amount) || 0);
        }
      }
      if (amount === 0 && bill.totalAmount !== null && bill.totalAmount !== undefined) {
        if (typeof bill.totalAmount === 'number') {
          amount = Math.abs(bill.totalAmount);
        } else if (typeof bill.totalAmount === 'string' && bill.totalAmount.trim() !== '') {
          amount = Math.abs(parseFloat(bill.totalAmount) || 0);
        }
      }
      if (amount === 0 && bill.total !== null && bill.total !== undefined) {
        if (typeof bill.total === 'number') {
          amount = Math.abs(bill.total);
        } else if (typeof bill.total === 'string' && bill.total.trim() !== '') {
          amount = Math.abs(parseFloat(bill.total) || 0);
        }
      }
        return sum + amount;
    }, 0);

    const totalSpending = txSpending + receiptSpending + billSpending;

    // Calculate category breakdown
    const categoryMap = {};
    const transactionCountMap = {};

    periodTransactions.forEach(tx => {
      const rawAmount = Number(tx.amount) || 0;
      const type = String(tx.type || '').toLowerCase();
      const description = String(tx.description || tx.merchant || tx.name || '').toLowerCase();
      
      // Determine if this is an expense (same logic as above)
      let isExpense = false;
      
      if (type === 'debit' || type === 'payment' || type === 'purchase' || type === 'withdrawal') {
        isExpense = true;
      }
      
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
          isExpense = false;
        }
      }
      
      if (!isExpense && type === '') {
        if (rawAmount > 0) {
          isExpense = true;
        }
      }
      
      if (isExpense) {
        // Get category name (handle array format)
        let categoryName = 'Other';
        if (tx.category) {
          if (Array.isArray(tx.category)) {
            categoryName = tx.category[0] || 'Other';
          } else if (typeof tx.category === 'string') {
            categoryName = tx.category;
          }
        } else if (tx.subcategory) {
          categoryName = tx.subcategory;
        }
        
        categoryMap[categoryName] = (categoryMap[categoryName] || 0) + Math.abs(rawAmount);

        if (!transactionCountMap[categoryName]) {
          transactionCountMap[categoryName] = new Set();
        }
        transactionCountMap[categoryName].add(tx.id || tx._id || tx.transaction_id);
      }
    });

    periodReceipts.forEach(receipt => {
      const receiptId = receipt.id || receipt._id;
      if (!receiptIdsInTransactions.has(receiptId)) {
        // Try multiple possible amount field names
        let amount = 0;
        if (typeof receipt.amount === 'number') {
          amount = Math.abs(receipt.amount);
        } else if (typeof receipt.amount === 'string') {
          amount = Math.abs(parseFloat(receipt.amount) || 0);
        } else if (receipt.totalAmount) {
          amount = Math.abs(parseFloat(receipt.totalAmount) || 0);
        } else if (receipt.total) {
          amount = Math.abs(parseFloat(receipt.total) || 0);
        }
        const category = receipt.category || receipt.vendorName || 'Receipts';
        categoryMap[category] = (categoryMap[category] || 0) + amount;

        if (!transactionCountMap[category]) {
          transactionCountMap[category] = new Set();
        }
        transactionCountMap[category].add(receiptId);
      }
    });

    periodBills.forEach(bill => {
      // Try multiple possible amount field names
      let amount = 0;
      if (typeof bill.amount === 'number') {
        amount = Math.abs(bill.amount);
      } else if (typeof bill.amount === 'string') {
        amount = Math.abs(parseFloat(bill.amount) || 0);
      } else if (bill.totalAmount) {
        amount = Math.abs(parseFloat(bill.totalAmount) || 0);
      } else if (bill.total) {
        amount = Math.abs(parseFloat(bill.total) || 0);
      }
      const category = bill.category || bill.name || bill.vendor || 'Bills';
      categoryMap[category] = (categoryMap[category] || 0) + amount;

      if (!transactionCountMap[category]) {
        transactionCountMap[category] = new Set();
      }
      transactionCountMap[category].add(bill.id || bill._id);
    });

    const categories = Object.entries(categoryMap)
      .map(([name, amount]) => ({
        name,
        amount,
        percentage: totalSpending > 0 ? (amount / totalSpending) * 100 : 0,
        transactionCount: transactionCountMap[name] ? transactionCountMap[name].size : 0
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 10);

    return {
      totalSpending,
      transactionCount: periodTransactions.length,
      receiptCount: periodReceipts.length,
      billCount: periodBills.length,
      categories
    };
  };

  // Handle comparison calculation with live API data
  const handleCompare = async () => {
    if (!userBudgetSettings) {
      toast.error('Budget settings not loaded. Please try again.');
      return;
    }

    setCompareLoading(true);
    try {
      // Fetch data for both periods in parallel
      const [data1, data2] = await Promise.all([
        fetchPeriodDataFromAPI(selectedPeriod1),
        fetchPeriodDataFromAPI(selectedPeriod2)
      ]);

      const spendingChange = data2.totalSpending > 0
        ? ((data1.totalSpending - data2.totalSpending) / data2.totalSpending) * 100
        : (data1.totalSpending > 0 ? 100 : null);

      setCompareData({
        period1: {
          name: getPeriodName(selectedPeriod1),
          ...data1
        },
        period2: {
          name: getPeriodName(selectedPeriod2),
          ...data2
        },
        spendingChange
      });
    } catch (error) {
      console.error('❌ Error comparing periods:', error);
      toast.error('Failed to fetch comparison data. Please try again.');
    } finally {
      setCompareLoading(false);
    }
  };

  // Get period display name
  const getPeriodName = (period) => {
    const names = {
      thisWeek: 'This Week',
      lastWeek: 'Last Week',
      thisMonth: 'This Month',
      lastMonth: 'Last Month',
      last3Months: 'Last 3 Months',
      last6Months: 'Last 6 Months',
      thisYear: 'This Year',
      lastYear: 'Last Year'
    };
    return names[period] || period;
  };

  // Recalculate comparison when selections change
  useEffect(() => {
    if (isCompareModalOpen && userBudgetSettings) {
      handleCompare();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPeriod1, selectedPeriod2, isCompareModalOpen]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdown1Open || dropdown2Open) {
        const target = event.target;
        if (!target.closest('.relative')) {
          setDropdown1Open(false);
          setDropdown2Open(false);
        }
      }
    };

    if (isCompareModalOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [dropdown1Open, dropdown2Open, isCompareModalOpen]);

  // Circular Progress Component - Using react-circular-progressbar
  const CircularProgress = ({ percentage, currentAmount, totalAmount, showTotal = false, showPercentage = false, showBudgetText = false, isDataReady = true }) => {
    const visualPercentage = Math.min(percentage, 100);
    
    // Don't render anything until data is ready
    if (!isDataReady) {
      return null;
    }

    // Determine stroke color based on percentage
    const getStrokeColor = () => {
      if (visualPercentage < 70) return '#10B981'; // Green
      if (visualPercentage < 90) return '#F59E0B'; // Orange
      return '#EF4444'; // Red
    };

    return (
      <div className="relative w-28 h-28 mx-auto flex flex-col items-center justify-center">
        <CircularProgressbarWithChildren
          value={visualPercentage}
          styles={{
            root: {},
            path: {
              stroke: getStrokeColor(),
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
          {/* Center text - BUDGET above, percentage below */}
          {showBudgetText ? (
            <div className="flex flex-col items-center justify-center text-center px-2">
              <div className="text-[10px] font-semibold text-gray-600 uppercase mb-1 tracking-wide">Budget Used</div>
              <div className="text-xl font-bold text-red-600">{Math.round(visualPercentage)}%</div>
              <div className="text-[11px] text-gray-500 font-medium mt-1 leading-tight">
                <span>{formatCurrency(currentAmount)}</span>
                <span className="text-gray-400"> / </span>
                <span>{formatCurrency(totalAmount)}</span>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center">
              {showPercentage && (
                <div className="text-2xl font-bold text-red-600">
                  {Math.round(visualPercentage)}%
                </div>
              )}
              {showTotal && (
                <div className="text-lg font-bold text-gray-900">
                  {formatCurrency(totalAmount)}
                </div>
              )}
              {!showPercentage && !showTotal && (
                <div className="text-lg font-bold text-gray-900">
                  {formatCurrency(currentAmount)}
                </div>
              )}
            </div>
          )}
        </CircularProgressbarWithChildren>
      </div>
    );
  };

  const getCategoryColor = (index) => {
    const colors = ['#60a5fa', '#818cf8', '#a78bfa', '#c084fc', '#d946ef'];
    return colors[index % colors.length];
  };

  const formatCategoryName = (name) => {
    if (!name) return 'Other';
    // Convert snake_case or camelCase to Title Case
    return name
      .replace(/_/g, ' ')
      .replace(/([A-Z])/g, ' $1')
      .trim()
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  };

  // Calculate monthly expenses for last 6 months (JUL, AUG, SEP, OCT, NOV, DEC)
  const [monthlyExpensesData, setMonthlyExpensesData] = useState([]);
  
  useEffect(() => {
    const now = new Date();
    const months = [];
    
    // Get last 6 months
    for (let i = 5; i >= 0; i--) {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const nextMonth = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1);
      const monthName = monthDate.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
      
      // Filter transactions for this month
      const monthTransactions = Array.isArray(transactions) ? transactions.filter(tx => {
        const txDate = new Date(tx.date || tx.createdAt);
        return txDate >= monthDate && txDate < nextMonth;
      }) : [];
      
      // Calculate expenses for this month
      let monthExpenses = 0;
      let monthIncome = 0;
      const categoryTotals = {};

      monthTransactions.forEach(tx => {
        if (isTransferTransaction(tx)) return;
        const absAmount = getTransactionAmountAbs(tx);
        // Handle category - can be array or string
        let categoryKey = 'Other';
        if (tx.category) {
          if (Array.isArray(tx.category)) {
            categoryKey = tx.category[0] || 'Other';
          } else {
            categoryKey = tx.category;
          }
        } else if (tx.categoryName) {
          categoryKey = tx.categoryName;
        } else if (tx.merchant_category) {
          categoryKey = tx.merchant_category;
        }

        if (isDebitTransaction(tx)) {
          monthExpenses += absAmount;
          categoryTotals[categoryKey] = (categoryTotals[categoryKey] || 0) + absAmount;
        } else if (isCreditTransaction(tx)) {
          monthIncome += absAmount;
        }
      });

      const formattedCategories = Object.entries(categoryTotals)
        .map(([key, value]) => ({
          name: formatCategoryName(key),
          amount: value
        }))
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 5);
      
      months.push({
        name: monthName,
        amount: monthExpenses,
        income: monthIncome,
        categories: formattedCategories,
        date: monthDate
      });
    }
    
    setMonthlyExpensesData(months);
  }, [transactions]);
  
  const currentMonthSpending = useMemo(() => {
    // Use last calendar month as the active budget cycle
    return calculatePeriodDataLocal('lastMonth');
  }, [transactions, receipts, bills]);

  const { incomeTotal: computedIncomeTotal, expenseTotal: computedExpenseTotal } = useMemo(() => {
    // Compute income/expenses for the last calendar month only
    const { startDate, endDate } = getDateRangeForPeriod('lastMonth');
    const transactionsList = Array.isArray(transactions) ? transactions : [];
    let incomeTotal = 0;
    let expenseTotal = 0;

    transactionsList.forEach((tx) => {
      const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
      if (Number.isNaN(txDate.getTime())) {
        return;
      }
      if (txDate >= startDate && txDate <= endDate) {
        if (isTransferTransaction(tx)) return;

        const absAmount = getTransactionAmountAbs(tx);
        if (isCreditTransaction(tx)) {
          incomeTotal += absAmount;
        } else if (isDebitTransaction(tx)) {
          expenseTotal += absAmount;
        }
      }
    });

    return {
      incomeTotal,
      expenseTotal
    };
  }, [transactions]);

  // Use computed income from Plaid deposits for current month, fallback to user's monthly income if no transactions
  const incomeForOverview = computedIncomeTotal > 0 ? computedIncomeTotal : (monthlyIncome || 0);

  // Use computed expenses from Plaid accounts for current month
  const expenseFromTransactions = computedExpenseTotal || 0;

  // No fallback values - only use actual backend budget data

  const categoriesForOverview = useMemo(() => {
    const palette = ['#3B82F6', '#22C55E', '#8B5CF6', '#F97316', '#EC4899', '#F59E0B'];
    const normalizedName = (rawName, index = 0) =>
      formatCategoryName(rawName || `Category ${index + 1}`);
    const resolveColor = (rawColor, index) => {
      if (typeof rawColor === 'string') {
        const value = rawColor.trim();
        if (
          value.startsWith('#') ||
          value.startsWith('rgb') ||
          value.startsWith('hsl') ||
          value.startsWith('oklch')
        ) {
          return value;
        }
        const hexMatch = value.match(/#[0-9A-Fa-f]{3,8}/);
        if (hexMatch) {
          return hexMatch[0];
        }
      }
      return palette[index % palette.length];
    };

    const map = new Map();

    const spendingSource =
      categoryBreakdown.length > 0
        ? categoryBreakdown
        : currentMonthSpending?.categories || [];

    spendingSource.forEach((category, index) => {
      const name = normalizedName(category.name || category.category, index);
      const spentValue = Math.abs(
        Number(
          category.amount ??
            category.spent ??
            category.spentAmount ??
            category.value ??
            0
        )
      ) || 0;
      const allocatedValue = Number(
        category.budget ??
          category.budgetAmount ??
          category.allocated ??
          category.target ??
          0
      ) || 0;

      map.set(name, {
        id: `${name}-spending-${index}`,
        name,
        spent: spentValue,
        allocated: allocatedValue,
        color: category.color,
      });
    });

    const allocations = Array.isArray(backendCategories) ? backendCategories : [];

    allocations.forEach((backendCategory, index) => {
      const allocatedValue = Number(
        backendCategory.budgetAmount ??
          backendCategory.budget ??
          backendCategory.amount ??
          backendCategory.allocation ??
          0
      ) || 0;

      if (!allocatedValue) {
        return;
      }

      const name = normalizedName(
        backendCategory.name ||
          backendCategory.category ||
          backendCategory.categoryName,
        index
      );

      const existing = map.get(name);
      const spentValue = (existing?.spent ?? Math.abs(Number(
        backendCategory.spentAmount ?? backendCategory.spent ?? 0
      ))) || 0;

      map.set(name, {
        id: backendCategory.id || existing?.id || `${name}-allocation-${index}`,
        name,
        allocated: allocatedValue,
        spent: spentValue,
        color: backendCategory.color || existing?.color,
      });
    });

    // Calculate last month's bills paid and expenses from Plaid transactions and receipts
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
    
    const currentMonthTransactions = Array.isArray(transactions) ? transactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
      return txDate >= startOfMonth && txDate <= endOfMonth;
    }) : [];
    
    // Get current month receipts (receipt capture bills)
    const currentMonthReceipts = Array.isArray(receipts) ? receipts.filter(receipt => {
      const receiptDate = new Date(receipt.uploadDate || receipt.createdAt || receipt.date);
      return receiptDate >= startOfMonth && receiptDate <= endOfMonth;
    }) : [];
    
    // Get current month bills from bills array
    const currentMonthBills = Array.isArray(bills) ? bills.filter(bill => {
      const billDate = new Date(bill.dueDate || bill.date || bill.createdAt || bill.paidDate);
      return billDate >= startOfMonth && billDate <= endOfMonth;
    }) : [];
    
    // Track receipts already in transactions to avoid duplicates
    const receiptIdsInTransactions = new Set();
    currentMonthTransactions.forEach(tx => {
      if (tx.receipt_id || tx.isReceipt) {
        receiptIdsInTransactions.add(tx.receipt_id || tx.id);
      }
      // Also check if transaction description matches receipt amount/merchant
      if (tx.description || tx.merchant || tx.name) {
        currentMonthReceipts.forEach(receipt => {
          const txAmount = Math.abs(parseFloat(tx.amount) || 0);
          const receiptAmount = Math.abs(parseFloat(receipt.amount) || 0);
          // If amounts match and dates are close, likely same transaction
          if (Math.abs(txAmount - receiptAmount) < 0.01) {
            receiptIdsInTransactions.add(receipt.id || receipt._id);
          }
        });
      }
    });
    
    // Calculate bills paid from Plaid transactions (bill-like transactions)
    const billsPaidFromTransactions = currentMonthTransactions
      .filter(tx => {
        // Handle category - can be string, array, or object
        let cat = '';
        if (tx.category) {
          if (Array.isArray(tx.category)) {
            cat = tx.category.map(c => (typeof c === 'string' ? c.toLowerCase() : String(c))).join(' ');
          } else if (typeof tx.category === 'string') {
            cat = tx.category.toLowerCase();
          } else if (tx.category_name) {
            cat = String(tx.category_name).toLowerCase();
          }
        } else if (tx.categories) {
          if (Array.isArray(tx.categories)) {
            cat = tx.categories.map(c => (typeof c === 'string' ? c.toLowerCase() : String(c))).join(' ');
          } else if (typeof tx.categories === 'string') {
            cat = tx.categories.toLowerCase();
          }
        } else if (tx.category_name) {
          cat = String(tx.category_name).toLowerCase();
        }
        
        const isBill = /utilities|telecom|internet|phone|water|electric|rent|mortgage|insurance|subscription|streaming|loan|credit card|bill/.test(cat);
        const isRecurring = !!tx.isRecurring || !!tx.recurring || (tx.recurringPattern && tx.recurringPattern !== 'none');
        return isBill || isRecurring;
      })
      .reduce((sum, tx) => {
        const amount = Math.abs(typeof tx.amount === 'string' ? parseFloat(tx.amount) : (tx.amount || 0));
        return sum + amount;
      }, 0);
    
    // Calculate bills paid from receipt capture (not already in transactions)
    const billsPaidFromReceipts = currentMonthReceipts
      .filter(receipt => {
        const receiptId = receipt.id || receipt._id;
        return !receiptIdsInTransactions.has(receiptId);
      })
      .reduce((sum, receipt) => {
        const amount = Math.abs(parseFloat(receipt.amount) || 0);
        return sum + amount;
      }, 0);
    
    // Calculate bills paid from bills array (paid bills for current month)
    const billsPaidFromBillsArray = currentMonthBills
      .filter(bill => {
        const billStatus = bill.status || 'pending';
        // Only count paid bills or bills that have been paid this month
        return billStatus === 'paid' || (bill.paidDate && new Date(bill.paidDate) >= startOfMonth && new Date(bill.paidDate) <= endOfMonth);
      })
      .reduce((sum, bill) => {
        const amount = Math.abs(parseFloat(bill.amount) || 0);
        return sum + amount;
      }, 0);
    
    // Total bills paid (from Plaid transactions, receipt capture, and bills array)
    const billsPaid = billsPaidFromTransactions + billsPaidFromReceipts + billsPaidFromBillsArray;
    
    // Group all expenses by category/merchant for detailed display
    const expenseCategories = new Map();
    
    // Add expenses from Plaid transactions
    currentMonthTransactions.forEach(tx => {
      if (isTransferTransaction(tx)) return;
      if (!isDebitTransaction(tx)) return;

      const absAmount = getTransactionAmountAbs(tx);
      if (absAmount !== 0) {
        
        // Get category name - same logic as compare modal
        let categoryName = 'Other';
        if (tx.category) {
          if (Array.isArray(tx.category)) {
            categoryName = tx.category[0] || 'Other';
          } else {
            categoryName = tx.category;
          }
        } else if (tx.categoryName) {
          categoryName = tx.categoryName;
        } else if (tx.merchant_category) {
          categoryName = tx.merchant_category;
        }
        
        const merchant = tx.merchant || tx.name || tx.description || 'Transaction';
        
        // Normalize category name
        categoryName = formatCategoryName(categoryName);
        
        if (!expenseCategories.has(categoryName)) {
          expenseCategories.set(categoryName, {
            name: categoryName,
            spent: 0,
            transactions: []
          });
        }
        
        const category = expenseCategories.get(categoryName);
        category.spent += absAmount;
        category.transactions.push({
          name: merchant,
          amount: absAmount,
          date: tx.date || tx.createdAt || tx.transaction_date,
          source: 'plaid'
        });
      }
    });
    
    // Add expenses from receipts (not already in transactions)
    currentMonthReceipts.forEach(receipt => {
      const receiptId = receipt.id || receipt._id;
      if (!receiptIdsInTransactions.has(receiptId)) {
        const absAmount = Math.abs(parseFloat(receipt.amount) || 0);
        if (absAmount > 0) {
          const merchant = receipt.merchant || receipt.vendor || receipt.description || receipt.storeName || 'Receipt';
          let categoryName = receipt.category || receipt.categoryName || merchant;
          categoryName = formatCategoryName(categoryName);
          
          if (!expenseCategories.has(categoryName)) {
            expenseCategories.set(categoryName, {
              name: categoryName,
              spent: 0,
              transactions: []
            });
          }
          
          const category = expenseCategories.get(categoryName);
          category.spent += absAmount;
          category.transactions.push({
            name: merchant,
            amount: absAmount,
            date: receipt.uploadDate || receipt.createdAt || receipt.date,
            source: 'receipt'
          });
        }
      }
    });
    
    // Add bills from bills array (paid bills for current month)
    currentMonthBills.forEach(bill => {
      const billStatus = bill.status || 'pending';
      // Only count paid bills or bills that have been paid this month
      if (billStatus === 'paid' || (bill.paidDate && new Date(bill.paidDate) >= startOfMonth && new Date(bill.paidDate) <= endOfMonth)) {
        const absAmount = Math.abs(parseFloat(bill.amount) || 0);
        if (absAmount > 0) {
          const billName = bill.name || bill.vendor || bill.description || 'Bill';
          let categoryName = bill.category || 'Bills';
          categoryName = formatCategoryName(categoryName);
          
          if (!expenseCategories.has(categoryName)) {
            expenseCategories.set(categoryName, {
              name: categoryName,
              spent: 0,
              transactions: []
            });
          }
          
          const category = expenseCategories.get(categoryName);
          category.spent += absAmount;
          category.transactions.push({
            name: billName,
            amount: absAmount,
            date: bill.paidDate || bill.dueDate || bill.date || bill.createdAt,
            source: 'bill'
          });
        }
      }
    });
    
    // Add all expense categories to the map
    expenseCategories.forEach((category, index) => {
      const existing = map.get(category.name);
      if (existing) {
        // Merge with existing category
        existing.spent = (existing.spent || 0) + category.spent;
        existing.transactions = [...(existing.transactions || []), ...category.transactions];
      } else {
        map.set(category.name, {
          id: `expense-${category.name}-${index}`,
          name: category.name,
          spent: category.spent,
          allocated: category.spent, // Use spent as allocated for display
          color: '#3B82F6', // Blue color for expenses
          transactions: category.transactions
        });
      }
    });
    
    // Add Bills Paid category with transaction details (from both Plaid and receipts)
    if (billsPaid > 0) {
      // Get bill transactions from Plaid
      const billTransactionsFromPlaid = currentMonthTransactions
        .filter(tx => {
          let cat = '';
          if (tx.category) {
            if (Array.isArray(tx.category)) {
              cat = tx.category.map(c => (typeof c === 'string' ? c.toLowerCase() : String(c))).join(' ');
            } else if (typeof tx.category === 'string') {
              cat = tx.category.toLowerCase();
            } else if (tx.category_name) {
              cat = String(tx.category_name).toLowerCase();
            }
          } else if (tx.categories) {
            if (Array.isArray(tx.categories)) {
              cat = tx.categories.map(c => (typeof c === 'string' ? c.toLowerCase() : String(c))).join(' ');
            } else if (typeof tx.categories === 'string') {
              cat = tx.categories.toLowerCase();
            }
          } else if (tx.category_name) {
            cat = String(tx.category_name).toLowerCase();
          }
          
          const isBill = /utilities|telecom|internet|phone|water|electric|rent|mortgage|insurance|subscription|streaming|loan|credit card|bill/.test(cat);
          const isRecurring = !!tx.isRecurring || !!tx.recurring || (tx.recurringPattern && tx.recurringPattern !== 'none');
          return isBill || isRecurring;
        })
        .map(tx => ({
          name: tx.merchant || tx.name || tx.description || 'Bill',
          amount: Math.abs(typeof tx.amount === 'string' ? parseFloat(tx.amount) : (tx.amount || 0)),
          date: tx.date || tx.createdAt || tx.transaction_date,
          source: 'plaid'
        }));
      
      // Get bill transactions from receipt capture (not already in transactions)
      const billTransactionsFromReceipts = currentMonthReceipts
        .filter(receipt => {
          const receiptId = receipt.id || receipt._id;
          return !receiptIdsInTransactions.has(receiptId);
        })
        .map(receipt => ({
          name: receipt.merchant || receipt.vendor || receipt.description || receipt.storeName || 'Receipt Bill',
          amount: Math.abs(parseFloat(receipt.amount) || 0),
          date: receipt.uploadDate || receipt.createdAt || receipt.date,
          source: 'receipt'
        }));
      
      // Get bill transactions from bills array (paid bills for current month)
      const billTransactionsFromBillsArray = currentMonthBills
        .filter(bill => {
          const billStatus = bill.status || 'pending';
          return billStatus === 'paid' || (bill.paidDate && new Date(bill.paidDate) >= startOfMonth && new Date(bill.paidDate) <= endOfMonth);
        })
        .map(bill => ({
          name: bill.name || bill.vendor || bill.description || 'Bill',
          amount: Math.abs(parseFloat(bill.amount) || 0),
          date: bill.paidDate || bill.dueDate || bill.date || bill.createdAt,
          source: 'bill'
        }));
      
      // Combine all bill transactions
      const allBillTransactions = [...billTransactionsFromPlaid, ...billTransactionsFromReceipts, ...billTransactionsFromBillsArray];
      
      map.set('Bills Paid', {
        id: 'bills-paid-plaid',
        name: 'Bills Paid',
        spent: billsPaid,
        allocated: billsPaid,
        color: '#EF4444',
        transactions: allBillTransactions
      });
    }

    const values = Array.from(map.values())
      .filter((category) => category.allocated > 0 || category.spent > 0)
      .map((category, index) => {
        const safeAllocated = category.allocated > 0 ? category.allocated : category.spent || 0;
        const percentage = safeAllocated > 0 ? (category.spent / safeAllocated) * 100 : 0;

        return {
          ...category,
          allocated: safeAllocated,
          color: resolveColor(category.color, index),
          percentage,
        };
      })
      .sort((a, b) => {
        const allocatedDelta = (b.allocated || 0) - (a.allocated || 0);
        if (allocatedDelta !== 0) return allocatedDelta;
        return (b.spent || 0) - (a.spent || 0);
      });

    return values;
  }, [categoryBreakdown, backendCategories, currentMonthSpending, transactions, receipts, bills]);

  // Calculate totals from categories for Spending Overview
  const totalAllocatedFromCategories = useMemo(() => {
    if (categoriesForOverview.length === 0) {
      // No fallback - only use actual budget if backend budget exists
      return (budgetData.totalBudget && budgetData.totalBudget > 0 && backendBudget?.id)
        ? budgetData.totalBudget
        : 0;
    }
    // Sum of all category budgets
    return categoriesForOverview.reduce((sum, category) => {
      return sum + (category.allocated || 0);
    }, 0);
  }, [categoriesForOverview, budgetData.totalBudget, backendBudget?.id]);

  const totalSpentFromCategories = useMemo(() => {
    if (categoriesForOverview.length === 0) {
      // No fallback - only use actual spending data
      return (currentMonthSpending?.totalSpending || 0) > 0
        ? currentMonthSpending.totalSpending
        : (budgetData.currentSpending || expenseFromTransactions || 0);
    }
    // Sum of all category spent amounts
    return categoriesForOverview.reduce((sum, category) => {
      return sum + (category.spent || 0);
    }, 0);
  }, [categoriesForOverview, currentMonthSpending, budgetData.currentSpending, expenseFromTransactions]);

  // Use budget from endpoint (GET /api/budgets/{userId}) for Budget Allocated, with fallbacks
  const totalAllocated = (() => {
    // First priority: Use budget from endpoint
    if (budgetFromEndpoint !== null && budgetFromEndpoint > 0) {
      return budgetFromEndpoint;
    }
    // Second priority: Check if there are category budgets
    if (totalAllocatedFromCategories > 0) {
      return totalAllocatedFromCategories;
    }
    // Third priority: Check if budgetData has a valid budget (only if backend budget exists)
    if (budgetData.totalBudget && budgetData.totalBudget > 0 && backendBudget?.id) {
      return budgetData.totalBudget;
    }
    // Fallback: Use backendBudget if available
    if (backendBudget) {
      const backendAmount = parseFloat(
        backendBudget.totalAmount || 
        backendBudget.amount || 
        backendBudget.totalBudget || 
        backendBudget.budgetAmount || 
        0
      );
      if (Number.isFinite(backendAmount) && backendAmount > 0) {
        return backendAmount;
      }
    }
    // No fallback - return 0 if no budget exists
    return 0;
  })();

  // Use total expenses from Plaid accounts for current month, fallback to category spending
  const totalExpensesForOverview = expenseFromTransactions > 0 ? expenseFromTransactions : totalSpentFromCategories;

  // Calculate remaining as difference between expenses and budget allocated
  const remainingForOverview = totalAllocated - totalExpensesForOverview;

  const budgetUsagePercent =
    totalAllocated > 0 ? (totalExpensesForOverview / totalAllocated) * 100 : 0;

  const budgetGaugeMax =
    totalAllocated > 0 ? totalAllocated : Math.max(totalExpensesForOverview, 1);
  
  // Budget health summary (show when > 78%)
  const showBudgetSummary = budgetData.percentage >= 78;

  const handleBudgetButtonClick = useCallback(async () => {
    if (isOpeningBudgetModal) return;

    setIsOpeningBudgetModal(true);

    try {
      // Always fetch the latest budget from the endpoint when opening the modal
      if (fetchBudget && user?.id) {
        await fetchBudget();
      }

      // Also fetch summary and categories
      await fetchSummary();
      if (fetchCategories) {
        await fetchCategories();
      }

      // Wait a bit for state to update after fetch
      await new Promise(resolve => setTimeout(resolve, 100));

      // Get the latest budget amount from backendBudget (fetched from GET /api/budgets/{userId})
      const latestBudgetAmount = parseFloat(
        backendBudget?.totalAmount ?? 
        backendBudget?.amount ?? 
        backendBudget?.totalBudget ?? 
        backendBudget?.budgetAmount ??
        backendSummary?.totalBudget ??
        budgetData.totalBudget ??
        0
      ) || 0;

      console.log('📊 Budget Modal - Setting currentBudget:', latestBudgetAmount, 'from backendBudget:', backendBudget);
      setCurrentBudget(latestBudgetAmount);
      setShowBudgetModal(true);
    } catch (error) {
      console.error('Failed to open budget modal:', error);
      toast.error('Unable to open budget settings');
    } finally {
      setIsOpeningBudgetModal(false);
    }
  }, [
    isOpeningBudgetModal,
    backendBudget,
    backendSummary,
    fetchBudget,
    fetchSummary,
    fetchCategories,
    handleGetOrCreateBudget,
    budgetData.totalBudget,
    user?.id
  ]);

  // Calculate days worked through the month
  const daysWorked = useMemo(() => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const daysPassed = Math.floor((now - startOfMonth) / (1000 * 60 * 60 * 24)) + 1;
    const totalDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return { days: daysPassed, total: totalDays, percentage: (daysPassed / totalDays) * 100 };
  }, []);

  // Calculate available budget
  const availableBudget = useMemo(() => {
    const total = budgetData.totalBudget || 0;
    const spent = budgetData.currentSpending || 0;
    return Math.max(0, total - spent);
  }, [budgetData]);

  // Calculate spending vs income data for chart
  const spendingVsIncomeData = useMemo(() => {
    const months = [];
                  const now = new Date();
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
      
      months.push({
        name: format(date, 'MMM d'),
        income: income / 1000, // Convert to thousands
        spending: spending / 1000
      });
    }
    return months;
  }, [transactions]);

  // Calculate donut chart data for monthly budget overview
  const donutChartData = useMemo(() => {
    if (!categoryBreakdown || categoryBreakdown.length === 0) {
      return [
        { name: 'Housing', value: 0, color: '#3b82f6' },
        { name: 'Saving', value: 0, color: '#8b5cf6' },
        { name: 'Other', value: 0, color: '#6366f1' }
      ];
    }
    
    const colors = ['#3b82f6', '#8b5cf6', '#6366f1', '#ec4899', '#f59e0b', '#10b981', '#06b6d4'];
    return categoryBreakdown.slice(0, 7).map((cat, idx) => ({
      name: cat.name,
      value: cat.amount,
      color: colors[idx % colors.length]
    }));
  }, [categoryBreakdown]);

  return (
    <PageWrapper
      wrapperClassName="overflow-auto bg-gradient-to-br from-purple-50 via-white to-indigo-50"
      contentClassName="space-y-6 w-full max-w-[1800px] px-4 py-6"
    >
      {/* Header Section with Translucent Overlay */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative rounded-[24px] overflow-hidden mb-6"
      >
        {/* Translucent Background Layers */}
        <div className="absolute inset-0 bg-gradient-to-b from-purple-600/40 via-purple-500/30 to-indigo-500/35 rounded-[24px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-purple-700/35 via-transparent to-transparent rounded-[24px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-purple-400/30 via-transparent to-transparent rounded-[24px] pointer-events-none" />
        <div className="absolute inset-0 bg-purple-900/20 backdrop-blur-xl rounded-[24px] border border-white/20 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-purple-500/20 rounded-[24px] pointer-events-none" />
        
        {/* Content */}
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 px-6 py-5">
          <div>
            <h1 className="text-4xl font-bold text-gray-600 tracking-tight">BUDGET DETAILS</h1>
            <p className="text-lg text-gray-500 mt-1">{format(selectedMonth, 'MMMM yyyy').toUpperCase()}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-sm text-gray-500">
              {daysWorked.days} Days {daysWorked.total} DAYS {Math.round(daysWorked.percentage * 10)}
            </div>
            <div className="flex items-center gap-2">
              <select
                value={format(selectedMonth, 'yyyy-MM')}
                onChange={(e) => {
                  const [year, month] = e.target.value.split('-');
                  setSelectedMonth(new Date(parseInt(year), parseInt(month) - 1, 1));
                }}
                className="px-4 py-2 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-300"
              >
                {Array.from({ length: 12 }, (_, i) => {
                  const date = new Date(new Date().getFullYear(), i, 1);
                  return (
                    <option key={i} value={format(date, 'yyyy-MM')} className="bg-white text-gray-700">
                      {format(date, 'MMMM yyyy').toUpperCase()}
                    </option>
                  );
                })}
              </select>
                <Button
                size="sm"
                className="bg-gray-500 hover:bg-gray-600 text-white border border-gray-400 rounded-lg"
                onClick={() => setShowBudgetModal(true)}
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-sm font-semibold text-gray-600">Hi {user?.firstName || user?.name || 'User'}!</div>
                <div className="text-xs text-gray-500">YOU ARE AN INSIGHTFUL SAVER</div>
              </div>
              <div className="w-10 h-10 rounded-full bg-gray-400 border border-gray-300 flex items-center justify-center text-white font-bold text-lg">
                {(user?.firstName || user?.name || 'U')[0].toUpperCase()}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
      {/* Top Row Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        {/* Available Budget Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="relative rounded-[24px] overflow-hidden"
        >
          {/* Glass effect */}
          <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-[24px] border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-[24px] pointer-events-none" />
          
          <Card className="relative z-10 bg-transparent border-0 shadow-none h-full">
            <CardContent className="p-6">
              <div className="text-sm font-semibold text-gray-600 mb-2">AVAILABLE</div>
              <div className="text-4xl font-bold text-gray-900 mb-1">
                ${formatCurrency(budgetData.totalBudget || 0)} PLANNED
                    </div>
              <div className="text-sm text-gray-500">AVAILABLE</div>
            </CardContent>
          </Card>
                  </motion.div>

        {/* Progress/Trend Card */}
                  <motion.div
          initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="relative rounded-[24px] overflow-hidden"
        >
          {/* Glass effect */}
          <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-[24px] border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-[24px] pointer-events-none" />
          
          <Card className="relative z-10 bg-transparent border-0 shadow-none h-full">
            <CardContent className="p-6">
              <div className="text-sm font-semibold text-gray-600 mb-2">YOU ARE</div>
              <div className="text-5xl font-bold text-purple-700 mb-2">{Math.round(daysWorked.percentage)}%</div>
              <div className="text-xs text-gray-500 mb-4">
                days (WORKED) through this month
              </div>
              <div className="mt-4">
                <div className="text-xs font-semibold text-gray-600 mb-2">TREND: ON TRACK</div>
                <div className="flex gap-2">
                  <Badge className="bg-purple-600 text-white">$150</Badge>
                  <Badge className="bg-purple-600 text-white">+500</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Budget Categories Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="relative rounded-[24px] overflow-hidden"
        >
          {/* Glass effect */}
          <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-[24px] border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-[24px] pointer-events-none" />
          
          <Card className="relative z-10 bg-transparent border-0 shadow-none h-full">
            <CardContent className="p-6 flex flex-col justify-between h-full">
              <div className="text-lg font-bold text-gray-900">Budget Categories</div>
              <div className="text-right">
                <div className="text-2xl font-bold text-purple-700">SO +500</div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Middle Row Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Monthly Budget Overview - Donut Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="lg:col-span-2 relative rounded-[24px] overflow-hidden"
        >
          {/* Glass effect */}
          <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-[24px] border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-[24px] pointer-events-none" />
          
          <Card className="relative z-10 bg-transparent border-0 shadow-none h-full">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-gray-900">Monthly Budget Overview</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-8">
              <DonutChart
                data={donutChartData.map(d => ({ label: d.name, value: d.value, color: d.color }))}
                size={200}
                strokeWidth={30}
                centerContent={
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-900">
                      ${formatCurrency(donutChartData.reduce((sum, d) => sum + d.value, 0))}
                    </div>
                    <div className="text-xs text-gray-500">Total</div>
                  </div>
                }
              />
              <div className="flex-1 space-y-2">
                {donutChartData.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full" style={{ backgroundColor: item.color }} />
                    <div className="flex-1 text-sm font-medium text-gray-700">{item.name}</div>
                    <div className="text-sm font-bold text-gray-900">${formatCurrency(item.value)}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          </motion.div>

        {/* Goal Setting Card */}
          <motion.div
          initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="relative rounded-[24px] overflow-hidden"
        >
          {/* Glass effect */}
          <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-[24px] border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-[24px] pointer-events-none" />
          
          <Card className="relative z-10 bg-transparent border-0 shadow-none h-full">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-gray-900">Todailo Cartegerited</CardTitle>
              </CardHeader>
            <CardContent className="space-y-4">
              <Progress value={65} className="h-3" />
              <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white">
                Set Goal
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Budget Categories List Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.6 }}
        className="relative rounded-[24px] overflow-hidden mb-6"
      >
        {/* Glass effect */}
        <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-[24px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-[24px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-[24px] pointer-events-none" />
        <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-[24px] border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-[24px] pointer-events-none" />
        
        <Card className="relative z-10 bg-transparent border-0 shadow-none">
          <CardHeader>
            <CardTitle className="text-xl font-bold text-gray-900">Budget Categories</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <div className="text-sm font-semibold text-gray-600 mb-3">Dasht Budges</div>
              <div className="space-y-3">
                {categoryBreakdown.slice(0, 3).map((cat, idx) => {
                  const progress = cat.budget > 0 ? (cat.amount / cat.budget) * 100 : 0;
                    return (
                    <div key={idx} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Utensils className="w-4 h-4 text-gray-600" />
                          <span className="text-sm font-medium text-gray-700">{cat.name}</span>
                        </div>
                        <div className="text-sm font-semibold text-gray-900">
                          ${formatCurrency(cat.amount)} / ${formatCurrency(cat.budget)} ({Math.round(progress)}%)
                        </div>
                      </div>
                      <Progress value={Math.min(progress, 100)} className="h-2" />
                    </div>
                  );
                })}
              </div>
            </div>
            <div>
              <div className="text-sm font-semibold text-gray-600 mb-3">Tralket Categries</div>
              <div className="space-y-3">
                {goals.slice(0, 2).map((goal, idx) => {
                  const progress = goal.target_amount > 0 ? (goal.current_balance / goal.target_amount) * 100 : 0;
                  return (
                    <div key={idx} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-gray-600" />
                          <span className="text-sm font-medium text-gray-700">{goal.name || 'Goal'}</span>
                        </div>
                        <div className="text-sm font-semibold text-gray-900">
                          ${formatCurrency(goal.current_balance || 0)}
                        </div>
                      </div>
                      <Progress value={Math.min(progress, 100)} className="h-2" />
                    </div>
                  );
                })}
              </div>
            </div>
            <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white">
              + Set a Goal
            </Button>
          </CardContent>
        </Card>
      </motion.div>

      {/* Bottom Row Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Spending vs Income Chart */}
                          <motion.div
          initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.7 }}
          className="relative rounded-[24px] overflow-hidden"
        >
          {/* Glass effect */}
          <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-[24px] border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-[24px] pointer-events-none" />
          
          <Card className="relative z-10 bg-transparent border-0 shadow-none h-full">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-gray-900">Spending vs. Income</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={spendingVsIncomeData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `${v}k`} />
                  <Tooltip />
                  <Bar dataKey="income" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="spending" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        {/* Financial Habits Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.8 }}
          className="relative rounded-[24px] overflow-hidden"
        >
          {/* Glass effect */}
          <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-[24px] border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-[24px] pointer-events-none" />
          
          <Card className="relative z-10 bg-transparent border-0 shadow-none h-full">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-xl font-bold text-gray-900">Financial Habits</CardTitle>
              <Button size="sm" variant="outline" className="text-xs">
                + Create New Category
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-sm font-semibold text-gray-600">Current</div>
              <div className="flex items-center gap-6">
                <div className="w-24 h-24">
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
                      <div className="text-xs text-gray-600 mt-1">Toewe 22</div>
                    </div>
                  </CircularProgressbarWithChildren>
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-gray-900 mb-1">LATE NIGHTS &gt; DELIVERY &gt; $11.2MO</div>
                  <div className="text-xs text-gray-600 mb-3">Cashflow Insights &amp; Actions</div>
                  <Button className="bg-purple-600 hover:bg-purple-700 text-white text-xs">
                    AI Suggestion #: Reduce by 20%
                  </Button>
                </div>
              </div>
              <div className="mt-4">
                <div className="text-sm font-semibold text-gray-600 mb-2">BEST ACTION</div>
                <div className="text-sm font-medium text-gray-900">Investing Goal</div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Modals */}
                          <div className="flex items-center gap-3">
                            <span
                              className="inline-flex w-3 h-3 rounded-full flex-shrink-0"
                              style={{ backgroundColor: category.color }}
                            />
                            <span className="font-medium text-foreground">{category.name}</span>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="text-sm text-muted-foreground whitespace-nowrap">
                              ${formatCurrency(Math.max(category.spent, 0))} / ${formatCurrency(Math.max(displayAllocated, 0))}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => {
                                  // Find the full category data from backendCategories
                                  const fullCategory = backendCategories?.find(
                                    cat => cat.id === category.id || 
                                    cat.name === category.name
                                  ) || category;
                                  setEditingCategory({
                                    id: fullCategory.id || category.id,
                                    name: fullCategory.name || category.name,
                                    budget: displayAllocated,
                                    icon: fullCategory.icon,
                                    color: fullCategory.color || category.color,
                                    transactionCategory: fullCategory.transactionCategory || fullCategory.name,
                                    _backendData: fullCategory
                                  });
                                  setIsCategoryModalOpen(true);
                                }}
                                className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors text-gray-500 hover:text-purple-600"
                                title="Edit category"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => {
                                  // Find the full category data from backendCategories
                                  const fullCategory = backendCategories?.find(
                                    cat => cat.id === category.id || 
                                    cat.name === category.name
                                  ) || category;
                                  const categoryId = fullCategory.id || category.id;
                                  if (categoryId) {
                                    openDeleteModal(categoryId, 'smart');
                                  }
                                }}
                                className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors text-gray-500 hover:text-red-600"
                                title="Delete category"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                            <button
                              onClick={() => {
                                const categoryId = category.id || category.name;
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
                              className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors text-gray-500 hover:text-gray-700"
                              title={expandedCategories.has(category.id || category.name) ? "Collapse category" : "Expand category"}
                            >
                              <ChevronDown className={`w-4 h-4 transition-transform ${expandedCategories.has(category.id || category.name) ? 'rotate-180' : ''}`} />
                            </button>
                        </div>
                        </div>
                        <Progress value={Math.min(progressValue, 100)} className="h-2" />
                        
                        {/* Show transaction/bill names for this category - only when expanded */}
                        {expandedCategories.has(category.id || category.name) && category.transactions && category.transactions.length > 0 && (
                          <div className="ml-6 mt-2 space-y-1 max-h-[200px] overflow-y-auto pr-1" style={{
                            scrollbarWidth: 'thin',
                            scrollbarColor: '#d1d5db #f3f4f6'
                          }}>
                            {category.transactions.map((tx, txIndex) => (
                              <div key={txIndex} className="flex items-center justify-between text-xs text-muted-foreground py-0.5">
                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                  <span className="truncate flex-1">{tx.name}</span>
                                  {tx.source && tx.source !== 'plaid' && (
                                    <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                                      tx.source === 'receipt' 
                                        ? 'bg-blue-100 text-blue-700' 
                                        : 'bg-purple-100 text-purple-700'
                                    }`}>
                                      {tx.source === 'receipt' ? 'Receipt' : 'Bill'}
                                    </span>
                                  )}
                                </div>
                                <span className="ml-2 whitespace-nowrap font-medium">${formatCurrency(tx.amount)}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </motion.div>
                    );
                  })
                ) : (
                  <div className="text-sm text-muted-foreground">
                    No categorized spending found for this budget period yet.
                  </div>
                )}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-xl font-semibold text-foreground">
                  Spending Overview
                </CardTitle>
                <CardDescription>
                  {(() => {
                    // Check if data is ready
                    const allDataLoaded = !budgetLoading && !transactionsLoading && !receiptsLoading && !billsLoading && !plaidLoading && !isLoadingSummaryApi && !isLoadingSpendingByCategory;
                    const totalBudget = summaryApiData?.totalBudget || 
                                      summaryApiData?.budget?.totalBudget ||
                                      parseFloat(backendSummary?.totalBudget || backendBudget?.totalAmount || backendBudget?.amount || 0);
                    const totalSpent = summaryApiData?.totalSpent || 
                                     summaryApiData?.budget?.totalSpent ||
                                     parseFloat(backendSummary?.totalSpent || 0);
                    const hasRequiredData = (!!summaryApiData || !!backendSummary || !!backendBudget) && (totalBudget > 0 || totalSpent > 0);
                    const isDataReady = allDataLoaded && hasRequiredData;
                    
                    if (!isDataReady) {
                      return 'Loading budget data...';
                    }
                    
                    // Get percentage from backend - same logic as the 4 boxes
                    const percentageUsed = summaryApiData?.percentageUsed || 
                                          summaryApiData?.budget?.percentageUsed ||
                                          (totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0);
                    return Number.isFinite(percentageUsed) ? `${percentageUsed.toFixed(1)}% of your allocated budget is used this month.` : '0.0% of your allocated budget is used this month.';
                  })()}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {(() => {
                  // Get values from backend - same logic as the 4 boxes
                  const totalBudget = summaryApiData?.totalBudget || 
                                    summaryApiData?.budget?.totalBudget ||
                                    parseFloat(backendSummary?.totalBudget || backendBudget?.totalAmount || backendBudget?.amount || 0);
                  
                  const totalSpent = summaryApiData?.totalSpent || 
                                   summaryApiData?.budget?.totalSpent ||
                                   parseFloat(backendSummary?.totalSpent || 0);
                  
                  const remaining = summaryApiData?.remaining || 
                                   summaryApiData?.budget?.remaining ||
                                   parseFloat(backendSummary?.remaining || (totalBudget - totalSpent));
                  
                  // Calculate percentage used - can exceed 100% if over budget
                  const percentageUsed = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;
                  
                  // For the pie chart, we want to show the visual fill percentage (capped at 100% for display)
                  // But we'll show the actual percentage in the center if it exceeds 100%
                  const visualPercentage = Math.min(percentageUsed, 100);
                  
                  // For the gauge, use totalBudget as maxValue to show proper percentage
                  const budgetGaugeMax = totalBudget > 0 ? totalBudget : Math.max(totalSpent, 1);
                  
                  // Calculate the value to show in the chart (for visual, cap at 100% of budget)
                  const chartValue = totalBudget > 0 ? Math.min(totalSpent, totalBudget) : totalSpent;

                  // Wait for ALL data to be ready at once - check that loading is complete AND we have actual data
                  const allDataLoaded = !budgetLoading && !transactionsLoading && !receiptsLoading && !billsLoading && !plaidLoading && !isLoadingSummaryApi && !isLoadingSpendingByCategory;
                  // Ensure we have either summary data or budget data, and actual values
                  const hasSummaryData = !!summaryApiData || !!backendSummary;
                  const hasBudgetData = !!backendBudget || (totalBudget > 0);
                  const hasSpendingData = totalSpent > 0 || !!backendSummary || !!summaryApiData;
                  const hasRequiredData = (hasSummaryData || hasBudgetData) && hasSpendingData;
                  const isDataReady = allDataLoaded && hasRequiredData;
                  
                  return (
                    <>
                      <div className="flex items-center justify-center pt-4">
                          {isDataReady ? (
                          <div className="flex items-center justify-center">
                            <DonutChart
                              data={[
                                {
                                  value: chartValue,
                                  color: percentageUsed >= 100 
                                    ? 'hsl(0 84.2% 60.2%)' // Red for over budget
                                    : percentageUsed >= 90
                                    ? 'hsl(47.9 95.8% 53.1%)' // Yellow for near budget
                                    : 'hsl(142.1 76.2% 36.3%)', // Green for under budget
                                  label: 'Budget Used'
                                },
                                ...(percentageUsed < 100 ? [{
                                  value: Math.max(0, totalBudget - chartValue),
                                  color: 'hsl(0 0% 90%)', // Light gray for remaining
                                  label: 'Remaining'
                                }] : [])
                              ]}
                              totalValue={budgetGaugeMax}
                              size={250}
                              strokeWidth={22}
                              animationDuration={1.2}
                              animationDelayPerSegment={0.05}
                              highlightOnHover={true}
                              centerContent={
                                <AnimatePresence mode="wait">
                                  <motion.div
                                    key={`${percentageUsed}-budget-used`}
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.9 }}
                                    transition={{ duration: 0.2, ease: "circOut" }}
                                    className="flex flex-col items-center justify-center text-center"
                                  >
                                    <p className="text-muted-foreground text-sm font-medium truncate max-w-[150px]">
                                      Budget Used
                                    </p>
                                    <p className={`text-4xl font-bold ${percentageUsed > 100 ? 'text-red-600' : 'text-foreground'}`}>
                                  {Number.isFinite(percentageUsed)
                                    ? Math.round(percentageUsed)
                                    : 0}
                                    </p>
                                    <p className="text-lg font-medium text-muted-foreground">
                                      %
                                    </p>
                                  </motion.div>
                                </AnimatePresence>
                              }
                            />
                              </div>
                          ) : (
                          <div className="flex items-center justify-center" style={{ width: '250px', height: '250px' }}>
                              <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
                            </div>
                          )}
                      </div>
                      <div className="space-y-2">
                        {isDataReady ? (
                          <>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">Total Budget</span>
                              <span className="font-semibold text-foreground">
                                ${formatCurrency(Math.abs(totalBudget))}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">Spent</span>
                              <span className="font-semibold text-foreground">
                                ${formatCurrency(Math.abs(totalSpent))}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">Remaining</span>
                              <span className={`font-semibold ${remaining < 0 ? 'text-red-600' : 'text-foreground'}`}>
                                ${formatCurrency(Math.abs(remaining))}
                              </span>
                            </div>
                          </>
                        ) : (
                          <div className="flex items-center justify-center py-4">
                            <p className="text-gray-500 text-sm">Loading spending data...</p>
                          </div>
                        )}
                      </div>
                    </>
                  );
                })()}
              </CardContent>
            </Card>
      {/* Transaction Popup Modal */}
      {showTransactionPopup && selectedTransaction && createPortal(
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
          onClick={() => setShowTransactionPopup(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-lg shadow-xl max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Transaction Details</h3>
                            <button
                onClick={() => setShowTransactionPopup(false)}
                className="p-2 hover:bg-gray-100 rounded-full"
                            >
                <X className="w-5 h-5 text-gray-600" />
                            </button>
                          </div>
            <div className="space-y-4">
              {selectedTransaction.merchant?.logo || selectedTransaction.merchantLogoUrl ? (
                <img
                  src={selectedTransaction.merchant.logo || selectedTransaction.merchantLogoUrl}
                  alt={selectedTransaction.merchant?.name || selectedTransaction.description}
                  className="w-16 h-16 rounded mx-auto"
                />
              ) : null}
              <div>
                <div className="text-sm text-gray-600">Description</div>
                <div className="font-semibold text-gray-900">
                  {selectedTransaction.description || selectedTransaction.merchant?.name || 'Transaction'}
                        </div>
                </div>
              <div>
                <div className="text-sm text-gray-600">Amount</div>
                <div className={`text-lg font-bold ${selectedTransaction.type === 'credit' ? 'text-green-600' : 'text-red-600'}`}>
                  {selectedTransaction.type === 'credit' ? '+' : '-'}${formatCurrency(Math.abs(selectedTransaction.amount || 0))}
                  </div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Date</div>
                <div className="font-medium text-gray-900">
                  {new Date(selectedTransaction.date || selectedTransaction.createdAt).toLocaleDateString()}
                </div>
              </div>
              {selectedTransaction.category && (
                <div>
                  <div className="text-sm text-gray-600">Category</div>
                  <Badge>{formatCategoryName(selectedTransaction.category)}</Badge>
                </div>
              )}
              {(selectedTransaction.institution_name || selectedTransaction.account_name) && (
                <div>
                  <div className="text-sm text-gray-600">Bank Account</div>
                  <div className="flex items-center gap-2 mt-1">
                    <Building2 className="w-4 h-4 text-gray-500" />
                    <div className="flex flex-col">
                      {selectedTransaction.institution_name && (
                        <span className="font-medium text-gray-900">{selectedTransaction.institution_name}</span>
                      )}
                      {selectedTransaction.account_name && (
                        <span className="text-xs text-gray-500">{selectedTransaction.account_name}</span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
        </motion.div>
        </motion.div>,
        document.body
      )}

      {/* Envelope Budgeting Modal */}
      {showEnvelopeModal && createPortal(
          <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
          onClick={() => setShowEnvelopeModal(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-lg shadow-xl max-w-2xl w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-gray-900">Envelope Budgeting</h3>
              <button
                onClick={() => setShowEnvelopeModal(false)}
                className="p-2 hover:bg-gray-100 rounded-full"
                  >
                <X className="w-5 h-5 text-gray-600" />
              </button>
                </div>
            <EnvelopeForm
              onAdd={(name, budget) => {
                const newCategory = {
                  id: Date.now().toString(),
                  name,
                  budget,
                  spent: 0
                };
                setDiscretionaryCategories([...discretionaryCategories, newCategory]);
                setShowEnvelopeModal(false);
                toast.success('Envelope category added!');
              }}
              discretionaryBudget={incomeAllocation.discretionary}
            />
          </motion.div>
        </motion.div>,
        document.body
      )}

      {/* AI Financial Coach Modal */}
      {showAICoachModal && createPortal(
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
          onClick={() => setShowAICoachModal(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Bot className="w-6 h-6 text-purple-600" />
                <h3 className="text-xl font-semibold text-gray-900">AI Financial Coach</h3>
              </div>
              <button
                onClick={() => setShowAICoachModal(false)}
                className="p-2 hover:bg-gray-100 rounded-full"
              >
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {insightsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-6 h-6 animate-spin text-purple-600 mr-2" />
                  <p className="text-gray-600">Generating insights...</p>
                </div>
              ) : aiInsights.length > 0 ? (
                <div className="space-y-4">
                  {aiInsights.map((insight, index) => (
                    <motion.div
                      key={insight.id || index}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg p-5 hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${
                            insight.type === 'success' ? 'bg-green-500' :
                            insight.type === 'trending' ? 'bg-orange-500' :
                            'bg-blue-500'
                          }`}></div>
                          <h4 className="text-lg font-semibold text-gray-900">{insight.title}</h4>
                          {insight.badge && (
                            <span className="px-2 py-0.5 bg-purple-100 text-purple-700 text-xs font-medium rounded">
                              {insight.badge}
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-gray-700 mb-3">{insight.message}</p>
                      {insight.impact && (
                        <div className="flex items-center gap-2 mb-3">
                          <TrendingUp className="w-4 h-4 text-purple-600" />
                          <span className="text-sm font-semibold text-purple-700">{insight.impact}</span>
                        </div>
                      )}
                      <div className="flex gap-2">
                        {insight.primaryAction && (
                          <Button
                            onClick={async () => {
                              if (insight.id === 'delivery-trend' || insight.id === 'grocery-savings') {
                                setCurrentBudget(budgetData.totalBudget || 0);
                                setShowBudgetModal(true);
                                setShowAICoachModal(false);
                              } else if (insight.id === 'payday-preview') {
                                // Refresh summary data before opening modal
                                if (fetchSummary) {
                                  await fetchSummary();
                                }
                                if (fetchSpending && backendBudget) {
                                  const now = new Date();
                                  const period = backendBudget.period || 'monthly';
                                  let startDate, endDate;
                                  
                                  if (period === 'monthly') {
                                    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                                    endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                                  } else if (period === 'weekly') {
                                    const dayOfWeek = now.getDay();
                                    startDate = new Date(now);
                                    startDate.setDate(now.getDate() - dayOfWeek);
                                    endDate = new Date(startDate);
                                    endDate.setDate(startDate.getDate() + 6);
                                  } else {
                                    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                                    endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                                  }
                                  
                                  await fetchSpending({
                                    startDate: startDate.toISOString().split('T')[0],
                                    endDate: endDate.toISOString().split('T')[0]
                                  });
                                }
                                setIsSummaryModalOpen(true);
                                setShowAICoachModal(false);
                              }
                            }}
                            className="bg-purple-600 hover:bg-purple-700 text-white text-xs px-3 py-1.5"
                          >
                            {insight.primaryAction}
                          </Button>
                        )}
                        {insight.secondaryAction && (
                          <Button
                            onClick={() => {
                              // Handle secondary action
                              if (insight.secondaryAction === 'Show Impact') {
                                toast.success(`Impact: ${insight.impact}`);
                              }
                            }}
                            variant="outline"
                            className="text-xs px-3 py-1.5 border-gray-300"
                          >
                            {insight.secondaryAction}
                          </Button>
                        )}
                      </div>
                    </motion.div>
                  ))}

                  {/* Data Payload Section */}
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="mt-6 bg-gray-50 border border-gray-200 rounded-lg p-4"
                  >
                    <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                      <Database className="w-4 h-4" />
                      Insights Data Payload
                    </h4>
                    <div className="space-y-2 text-xs font-mono">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Budget Amount:</span>
                        <span className="text-gray-900">${formatCurrency(backendBudget?.totalAmount || backendBudget?.amount || 0)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Current Spending:</span>
                        <span className="text-gray-900">${formatCurrency(budgetData.currentSpending || 0)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Budget Percentage:</span>
                        <span className="text-gray-900">{Math.round(budgetData.percentage)}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total Transactions:</span>
                        <span className="text-gray-900">{transactions?.length || 0}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Active Bills:</span>
                        <span className="text-gray-900">{bills?.filter(b => b.status !== 'cancelled').length || 0}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Active Goals:</span>
                        <span className="text-gray-900">{goals?.filter(g => g.is_active !== false).length || 0}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Plaid Balance:</span>
                        <span className="text-gray-900">${formatCurrency(plaidTotalBalance || 0)}</span>
                      </div>
                    </div>
                  </motion.div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <Bot className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-600 mb-4">No insights available at the moment.</p>
                  <Button
                    onClick={() => {
                      calculateAIInsights();
                    }}
                    className="bg-purple-600 hover:bg-purple-700 text-white"
                  >
                    Generate Insights
                  </Button>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => setShowAICoachModal(false)}
                className="text-gray-600"
              >
                Close
              </Button>
              <Button
                onClick={() => {
                  setShowAICoachModal(false);
                  const chatButton = document.querySelector('[aria-label="Open AI Chat"]');
                  if (chatButton) {
                    chatButton.click();
                  }
                }}
                className="bg-purple-600 hover:bg-purple-700 text-white"
              >
                <Bot className="w-4 h-4 mr-2" />
                Start Chat
              </Button>
            </div>
          </motion.div>
        </motion.div>,
        document.body
      )}

        {/* Discretionary Category Modal */}
        {isDiscretionaryModalOpen && createPortal(
          <div
            className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
            onClick={() => {
              setIsDiscretionaryModalOpen(false);
              setEditingDiscretionary(null);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={(e) => e.stopPropagation()}
              className="w-[95vw] max-w-md bg-white border border-gray-200 rounded-xl shadow-2xl flex flex-col"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h2 className="text-2xl font-bold text-gray-900">
                  {editingDiscretionary ? 'Edit Envelope Budget' : 'Add Envelope Category'}
                </h2>
                <button
                  onClick={() => {
                    setIsDiscretionaryModalOpen(false);
                    setEditingDiscretionary(null);
                  }}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="h-5 w-5 text-gray-500" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="flex-1 overflow-y-auto p-6">
                {editingDiscretionary ? (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Category Name
                      </label>
                      <input
                        type="text"
                        value={editingDiscretionary.name}
                        readOnly
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Monthly Budget
                      </label>
                      <input
                        type="number"
                        value={editingDiscretionary.budget}
                        onChange={(e) => setEditingDiscretionary({ ...editingDiscretionary, budget: parseFloat(e.target.value) || 0 })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        placeholder="Enter budget amount"
                      />
                    </div>
                  </div>
                ) : (
                  <EnvelopeForm
                    onAdd={(name, budget) => {
                      handleAddDiscretionaryCategory(name, budget);
                      setIsDiscretionaryModalOpen(false);
                    }}
                    discretionaryBudget={incomeAllocation?.discretionary || 0}
                  />
                )}
              </div>

              {/* Modal Footer */}
              <div className="border-t border-gray-200 p-4 flex justify-end gap-3">
                <Button
                  onClick={() => {
                    setIsDiscretionaryModalOpen(false);
                    setEditingDiscretionary(null);
                  }}
                  variant="outline"
                >
                  Cancel
                </Button>
                {editingDiscretionary && (
                  <Button
                    onClick={() => {
                      handleUpdateDiscretionaryCategory(editingDiscretionary.id, editingDiscretionary.budget);
                      setIsDiscretionaryModalOpen(false);
                      setEditingDiscretionary(null);
                    }}
                    className="bg-purple-600 hover:bg-purple-700 text-white"
                  >
                    Save Changes
                  </Button>
                )}
              </div>
            </motion.div>
          </div>,
          document.body
        )}

        {/* Compare Modal */}
        {isCompareModalOpen && createPortal(
          <div
            className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
            onClick={() => setIsCompareModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={(e) => e.stopPropagation()}
              className="w-[95vw] max-w-4xl bg-white border border-gray-200 rounded-xl shadow-2xl flex flex-col max-h-[90vh]"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h2 className="text-2xl font-bold text-gray-900">Compare Periods</h2>
                <button
                  onClick={() => setIsCompareModalOpen(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="h-5 w-5 text-gray-500" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="flex-1 overflow-y-auto p-6">
                {compareLoading ? (
                  <div className="flex flex-col items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin text-purple-600 mb-4" />
                    <p className="text-gray-600">Loading comparison data from your bank accounts...</p>
                  </div>
                ) : (
                  <>
                {/* Period Selection */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                  {/* Period 1 Dropdown */}
                  <div className="relative">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Period 1
                    </label>
                    <div className="relative">
                      <button
                        onClick={() => setDropdown1Open(!dropdown1Open)}
                        className="w-full px-4 py-2 text-left bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent flex items-center justify-between"
                      >
                        <span>{getPeriodName(selectedPeriod1)}</span>
                        <ChevronDown className={`h-4 w-4 transition-transform ${dropdown1Open ? 'rotate-180' : ''}`} />
                      </button>
                      {dropdown1Open && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg">
                          {['thisWeek', 'lastWeek', 'thisMonth', 'lastMonth', 'last3Months', 'last6Months', 'thisYear', 'lastYear'].map((period) => (
                            <button
                              key={period}
                              onClick={() => {
                                setSelectedPeriod1(period);
                                setDropdown1Open(false);
                              }}
                              className={`w-full px-4 py-2 text-left hover:bg-purple-50 ${selectedPeriod1 === period ? 'bg-purple-100 text-purple-700' : 'text-gray-700'}`}
                            >
                              {getPeriodName(period)}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Period 2 Dropdown */}
                  <div className="relative">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Period 2
                    </label>
                    <div className="relative">
                      <button
                        onClick={() => setDropdown2Open(!dropdown2Open)}
                        className="w-full px-4 py-2 text-left bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent flex items-center justify-between"
                      >
                        <span>{getPeriodName(selectedPeriod2)}</span>
                        <ChevronDown className={`h-4 w-4 transition-transform ${dropdown2Open ? 'rotate-180' : ''}`} />
                      </button>
                      {dropdown2Open && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg">
                          {['thisWeek', 'lastWeek', 'thisMonth', 'lastMonth', 'last3Months', 'last6Months', 'thisYear', 'lastYear'].map((period) => (
                            <button
                              key={period}
                              onClick={() => {
                                setSelectedPeriod2(period);
                                setDropdown2Open(false);
                              }}
                              className={`w-full px-4 py-2 text-left hover:bg-purple-50 ${selectedPeriod2 === period ? 'bg-purple-100 text-purple-700' : 'text-gray-700'}`}
                            >
                              {getPeriodName(period)}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Comparison Data */}
                {compareData ? (
                  <div className="space-y-6">
                    {/* Spending Change Summary */}
                    {compareData.spendingChange !== null && (
                      <div className="bg-gradient-to-r from-purple-50 to-purple-100 rounded-lg p-4 border border-purple-200">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-700">Spending Change</span>
                          <span className={`text-2xl font-bold ${compareData.spendingChange > 0 ? 'text-red-600' : compareData.spendingChange < 0 ? 'text-green-600' : 'text-gray-600'}`}>
                            {compareData.spendingChange > 0 ? '+' : ''}{compareData.spendingChange.toFixed(1)}%
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 mt-1">
                          {compareData.spendingChange > 0
                            ? `Spent ${Math.abs(compareData.spendingChange).toFixed(1)}% more in ${compareData.period1.name}`
                            : compareData.spendingChange < 0
                              ? `Spent ${Math.abs(compareData.spendingChange).toFixed(1)}% less in ${compareData.period1.name}`
                              : 'Spending remained the same'}
                        </p>
                      </div>
                    )}

                    {/* Comparison Cards */}
                    <div className="grid grid-cols-2 gap-4">
                      {/* Period 1 Card */}
                      <Card className="border-2 border-purple-200">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-lg font-semibold text-gray-900">
                            {compareData.period1.name}
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div>
                            <div className="text-sm text-gray-600 mb-1">Total Spending</div>
                            <div className="text-2xl font-bold text-gray-900">
                              {formatCurrency(compareData.period1.totalSpending)}
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Period 2 Card */}
                      <Card className="border-2 border-blue-200">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-lg font-semibold text-gray-900">
                            {compareData.period2.name}
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div>
                            <div className="text-sm text-gray-600 mb-1">Total Spending</div>
                            <div className="text-2xl font-bold text-gray-900">
                              {formatCurrency(compareData.period2.totalSpending)}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Category Comparison */}
                    {(compareData.period1.categories?.length > 0 || compareData.period2.categories?.length > 0) && (
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Categories</h3>
                        <div className="grid grid-cols-2 gap-4">
                          {/* Period 1 Categories */}
                          <div>
                            <div className="text-sm font-medium text-gray-700 mb-2">{compareData.period1.name}</div>
                            <div className="space-y-2">
                              {compareData.period1.categories.slice(0, 5).map((cat, idx) => (
                                <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                                  <span className="text-sm text-gray-700">{cat.name}</span>
                                  <span className="text-sm font-semibold text-gray-900">{formatCurrency(cat.amount)}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                          {/* Period 2 Categories */}
                          <div>
                            <div className="text-sm font-medium text-gray-700 mb-2">{compareData.period2.name}</div>
                            <div className="space-y-2">
                              {compareData.period2.categories.slice(0, 5).map((cat, idx) => (
                                <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                                  <span className="text-sm text-gray-700">{cat.name}</span>
                                  <span className="text-sm font-semibold text-gray-900">{formatCurrency(cat.amount)}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
                  </div>
                )}
                  </>
                )}
              </div>

              {/* Modal Footer */}
              <div className="border-t border-gray-200 p-4 flex justify-end">
                <Button
                  onClick={() => setIsCompareModalOpen(false)}
                  className="bg-purple-600 hover:bg-purple-700 text-white"
                >
                  Close
                </Button>
              </div>
            </motion.div>
          </div>,
          document.body
        )}

        {/* What-if Simulator Modal */}
        {isSimulatorModalOpen && createPortal(
          <div
            className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
            onClick={() => setIsSimulatorModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={(e) => e.stopPropagation()}
              className="w-[95vw] max-w-6xl bg-white border border-gray-200 rounded-xl shadow-2xl flex flex-col max-h-[90vh]"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">What-if Playground</h2>
                  <p className="text-sm text-gray-600 mt-1">Experiment with budget adjustments and see instant impact</p>
                </div>
                <div className="flex items-center gap-3">
                  <Button
                    onClick={() => {
                      // Reset to original budgets
                      const resetBudgets = {};
                      smartCategories.forEach(cat => {
                        resetBudgets[cat.name] = cat.budget;
                      });
                      setSimulatorBudgets(resetBudgets);
                    }}
                    variant="outline"
                    className="flex items-center gap-2"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Reset
                  </Button>
                  <button
                    onClick={() => setIsSimulatorModalOpen(false)}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <X className="h-5 w-5 text-gray-500" />
                  </button>
                </div>
              </div>

              {/* Modal Content */}
              <div className="flex-1 overflow-y-auto p-6">
                {smartCategories.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="bg-purple-100 rounded-full p-4 w-16 h-16 mx-auto mb-3 flex items-center justify-center">
                      <Zap className="h-8 w-8 text-purple-600" />
                    </div>
                    <p className="text-gray-600 mb-2">No budget categories set up yet</p>
                    <p className="text-sm text-gray-500 mb-4">
                      Add budget categories to start experimenting with different scenarios
                    </p>
                    <Button
                      onClick={() => {
                        setIsSimulatorModalOpen(false);
                        setIsCategoryModalOpen(true);
                      }}
                      className="bg-purple-600 hover:bg-purple-700 text-white"
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add Category
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left Side - Budget Categories */}
                    <div className="lg:col-span-2 space-y-4">
                      {smartCategories.map((category, index) => {
                      const IconComponent = category.icon || DollarSign;
                      const tracking = trackCategorySpending(category.name);
                      const currentBudget = simulatorBudgets[category.name] || category.budget;
                      const percentage = currentBudget > 0 ? (tracking.spent / currentBudget) * 100 : 0;
                      
                      const isSelected = selectedCategory === category.name;
                      
                      return (
                        <div 
                          key={category.id} 
                          className={`bg-white border-2 rounded-lg p-4 cursor-pointer transition-all ${
                            isSelected ? 'border-purple-500 shadow-lg' : 'border-gray-200 hover:border-gray-300'
                          }`}
                          onClick={() => setSelectedCategory(category.name)}
                        >
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-3">
                              <div 
                                className="w-10 h-10 rounded-full flex items-center justify-center"
                                style={{ backgroundColor: `${getCategoryColor(index)}20` }}
                              >
                                <IconComponent 
                                  className="h-5 w-5" 
                                  style={{ color: getCategoryColor(index) }}
                                />
                              </div>
                              <div>
                                <h4 className="font-semibold text-gray-900">{category.name}</h4>
                                <p className="text-xs text-gray-500">Current: {formatCurrency(tracking.spent)}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="text-lg font-bold text-gray-900">
                                {formatCurrency(currentBudget)}
                              </span>
                            </div>
                          </div>
                          
                          {/* Slider */}
                          <input
                            type="range"
                            min="0"
                            max={category.budget * 2}
                            step="1"
                            value={currentBudget}
                            onChange={(e) => {
                              setSimulatorBudgets({
                                ...simulatorBudgets,
                                [category.name]: parseFloat(e.target.value)
                              });
                            }}
                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
                            style={{
                              background: `linear-gradient(to right, 
                                ${getCategoryColor(index)} 0%, 
                                ${getCategoryColor(index)} ${(currentBudget / (category.budget * 2)) * 100}%, 
                                #e5e7eb ${(currentBudget / (category.budget * 2)) * 100}%, 
                                #e5e7eb 100%)`
                            }}
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* Right Side - Predicted Impact */}
                  <div className="lg:col-span-1 space-y-4">
                    <Card className="bg-purple-50 border-purple-200">
                      <CardContent className="pt-6">
                        <div className="flex items-center gap-2 mb-4">
                          <Sparkles className="h-5 w-5 text-purple-600" />
                          <h3 className="text-lg font-semibold text-gray-900">Predicted Impact</h3>
                        </div>
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-700">New Monthly Budget</span>
                            <span className="text-2xl font-bold text-gray-900">
                              {formatCurrency(
                                (() => {
                                  let total = 0;
                                  smartCategories.forEach(cat => {
                                    total += simulatorBudgets[cat.name] || cat.budget;
                                  });
                                  return total;
                                })()
                              )}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-700">Difference</span>
                            <span className={`text-xl font-bold ${
                              (() => {
                                let total = 0;
                                smartCategories.forEach(cat => {
                                  total += simulatorBudgets[cat.name] || cat.budget;
                                });
                                return total - smartCategories.reduce((sum, cat) => sum + cat.budget, 0);
                              })() < 0
                                ? 'text-green-600' 
                                : 'text-gray-600'
                            }`}>
                              {(() => {
                                const originalTotal = smartCategories.reduce((sum, cat) => sum + cat.budget, 0);
                                let newTotal = 0;
                                smartCategories.forEach(cat => {
                                  newTotal += simulatorBudgets[cat.name] || cat.budget;
                                });
                                const diff = newTotal - originalTotal;
                                if (diff === 0) return '0';
                                return diff > 0 ? `+${formatCurrency(diff)}` : formatCurrency(diff);
                              })()}
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Quick Scenarios */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-3">Quick Scenarios</h3>
                      <div className="space-y-2">
                        <Button
                          variant="outline"
                          className="w-full justify-start text-left"
                          onClick={() => {
                            if (!selectedCategory) {
                              toast.error('Please select a category first');
                              return;
                            }
                            
                            const newBudgets = { ...simulatorBudgets };
                            const originalBudget = smartCategories.find(cat => cat.name === selectedCategory)?.budget || 0;
                            if (originalBudget > 0) {
                              newBudgets[selectedCategory] = originalBudget * 0.8;
                              setSimulatorBudgets(newBudgets);
                              toast.success(`${selectedCategory} reduced by 20%`);
                            } else {
                              toast.error('Could not reduce selected category');
                            }
                          }}
                        >
                          Cut Delivery 20%
                        </Button>
                        <Button
                          variant="outline"
                          className="w-full justify-start text-left"
                          onClick={() => {
                            if (!selectedCategory) {
                              toast.error('Please select a category first');
                              return;
                            }
                            
                            const newBudgets = { ...simulatorBudgets };
                            const originalBudget = smartCategories.find(cat => cat.name === selectedCategory)?.budget || 0;
                            if (originalBudget > 0) {
                              newBudgets[selectedCategory] = originalBudget * 0.75;
                              setSimulatorBudgets(newBudgets);
                              toast.success(`${selectedCategory} reduced by 25%`);
                            } else {
                              toast.error('Could not reduce selected category');
                            }
                          }}
                        >
                          Reduce Shopping
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="border-t border-gray-200 p-4 flex justify-end">
                <Button
                  onClick={() => setIsSimulatorModalOpen(false)}
                  variant="outline"
                  className="mr-2"
                >
                  Cancel
                </Button>
                <Button
                  onClick={async () => {
                    // Apply changes to backend
                    if (Object.keys(simulatorBudgets).length === 0) {
                      toast.error('No changes to apply');
                      return;
                    }

                    try {
                      let updateCount = 0;
                      let errorCount = 0;

                      // Update each changed category
                      for (const [categoryName, newBudget] of Object.entries(simulatorBudgets)) {
                        const category = smartCategories.find(cat => cat.name === categoryName);
                        if (category && category.budget !== newBudget) {
                          const categoryId = category.id || category._backendData?.id;
                          if (categoryId) {
                            const result = await updateCategory(categoryId, {
                              budget: parseFloat(newBudget) || 0
                            });
                            if (result.success) {
                              updateCount++;
                            } else {
                              errorCount++;
                            }
                          }
                        }
                      }

                      // Refresh data
                      await fetchCategories();
                      await fetchSummary();

                      if (errorCount === 0) {
                        toast.success(`${updateCount} budget${updateCount !== 1 ? 's' : ''} updated successfully!`);
                        setIsSimulatorModalOpen(false);
                      } else {
                        toast.error(`${errorCount} budget${errorCount !== 1 ? 's' : ''} failed to update`);
                      }
                    } catch (error) {
                      console.error('Error applying simulator changes:', error);
                      toast.error('Failed to apply changes. Please try again.');
                    }
                  }}
                  className="bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-2"
                >
                  <Play className="h-4 w-4" />
                  Apply Changes
                </Button>
              </div>
            </motion.div>
          </div>,
          document.body
        )}

        {/* Budget Adjustment Modal */}
        <BudgetAdjustmentModal
          isOpen={showBudgetModal}
          onClose={() => setShowBudgetModal(false)}
          currentBudget={currentBudget}
          onSaveBudget={handleSaveBudget}
          onDeleteBudget={handleDeleteBudget}
          budgetId={backendBudget?.id || null}
          onAddCategory={() => {
            setIsCategoryModalOpen(true);
          }}
        />

        {/* Delete Budget Confirmation Modal */}
        {showDeleteModal && createPortal(
          <div
            className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
            onClick={() => !isDeleting && setShowDeleteModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={(e) => e.stopPropagation()}
              className="w-[95vw] max-w-md bg-white border border-gray-200 rounded-xl shadow-2xl flex flex-col"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h2 className="text-2xl font-bold text-gray-900">Delete Budget</h2>
                <button
                  onClick={() => !isDeleting && setShowDeleteModal(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  disabled={isDeleting}
                >
                  <X className="h-5 w-5 text-gray-500" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="flex-1 overflow-y-auto p-6">
                <div className="flex flex-col items-center text-center space-y-4">
                  <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
                    <Trash2 className="h-8 w-8 text-red-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      Are you sure you want to delete this budget?
                    </h3>
                    <p className="text-sm text-gray-600">
                      This action cannot be undone. All budget data and categories will be permanently deleted.
                    </p>
                    {backendBudget && (
                      <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                        <p className="text-xs text-gray-500 mb-1">Budget Amount</p>
                        <p className="text-lg font-semibold text-gray-900">
                          {formatCurrency(parseFloat(backendBudget.totalAmount || backendBudget.amount || 0))}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          Period: {backendBudget.period || 'Monthly'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="border-t border-gray-200 p-4 flex justify-end gap-3">
                <Button
                  onClick={() => setShowDeleteModal(false)}
                  variant="outline"
                  disabled={isDeleting}
                  className="border-gray-300"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleDeleteBudget}
                  disabled={isDeleting}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete Budget
                    </>
                  )}
                </Button>
              </div>
            </motion.div>
          </div>,
          document.body
        )}

        {/* Smart Category Modal */}
        {isCategoryModalOpen && createPortal(
          <div
            className="fixed inset-0 flex items-center justify-center p-4 z-[10000] bg-black/60"
            onClick={() => {
              setIsCategoryModalOpen(false);
              setEditingCategory(null);
              setNewCategoryName('');
              setNewCategoryBudget('');
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={(e) => e.stopPropagation()}
              className="w-[95vw] max-w-2xl bg-white border border-gray-200 rounded-xl shadow-2xl flex flex-col max-h-[90vh]"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h2 className="text-2xl font-bold text-gray-900">
                  {editingCategory ? 'Edit Category Budget' : 'Add Smart Category'}
                </h2>
                <button
                  onClick={() => {
                    setIsCategoryModalOpen(false);
                    setEditingCategory(null);
                    setNewCategoryName('');
                    setNewCategoryBudget('');
                  }}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="h-5 w-5 text-gray-500" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="flex-1 overflow-y-auto p-6">
                {editingCategory ? (
                  // Edit Mode
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Category Name
                      </label>
                      <input
                        type="text"
                        value={editingCategory.name}
                        readOnly
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Monthly Budget
                      </label>
                      <input
                        type="number"
                        value={editingCategory.budget || ''}
                        onChange={(e) => {
                          const value = e.target.value;
                          // Allow empty string for better UX, but store as 0 if empty
                          setEditingCategory({ 
                            ...editingCategory, 
                            budget: value === '' ? 0 : parseFloat(value) || 0 
                          });
                        }}
                        onBlur={(e) => {
                          // Ensure we have a valid number on blur
                          const value = parseFloat(e.target.value) || 0;
                          setEditingCategory({ ...editingCategory, budget: value });
                        }}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        placeholder="Enter budget amount"
                        min="0"
                        step="0.01"
                      />
                    </div>
                  </div>
                ) : (
                  // Add Mode
                  <div className="space-y-6">
                    {/* Suggested Categories */}
                    {suggestedCategories && suggestedCategories.length > 0 && (
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">Suggested Categories</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {suggestedCategories.map((suggestion, index) => {
                            const IconComponent = getCategoryIcon(suggestion.name);
                            const isAlreadyAdded = smartCategories.some(c => c.name.toLowerCase() === suggestion.name.toLowerCase()) ||
                              (backendCategories && backendCategories.some(c => c.name?.toLowerCase() === suggestion.name.toLowerCase()));
                            
                            return (
                              <motion.button
                                key={index}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.05 }}
                                onClick={async () => {
                                  if (!isAlreadyAdded) {
                                    const result = await handleAddCategory(suggestion);
                                    if (result?.success) {
                                      toast.success('Category added successfully!');
                                      setIsCategoryModalOpen(false);
                                    }
                                    // If error, toast is already shown in handleAddCategory
                                  }
                                }}
                                disabled={isAlreadyAdded}
                                className={`p-4 border-2 rounded-lg text-left transition-all ${
                                  isAlreadyAdded
                                    ? 'border-gray-200 bg-gray-50 opacity-50 cursor-not-allowed'
                                    : 'border-gray-200 hover:border-purple-300 hover:bg-purple-50 cursor-pointer'
                                }`}
                              >
                                <div className="flex items-center gap-3">
                                  <div className="p-2 bg-purple-100 rounded-lg">
                                    <IconComponent className="h-5 w-5 text-purple-600" />
                                  </div>
                                  <div className="flex-1">
                                    <div className="font-semibold text-gray-900">{suggestion.name}</div>
                                    <div className="text-sm text-gray-500">
                                      Suggested: {formatCurrency(suggestion.suggestedBudget || 100)}
                                    </div>
                                  </div>
                                  {isAlreadyAdded && (
                                    <span className="text-xs text-gray-400">Added</span>
                                  )}
                                </div>
                              </motion.button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Custom Category Form */}
                    <div className="border-t border-gray-200 pt-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Add Custom Category</h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Category Name
                          </label>
                          <input
                            type="text"
                            value={newCategoryName}
                            onChange={(e) => setNewCategoryName(e.target.value)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            placeholder="e.g., Gym, Subscription, etc."
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                handleAddCustomCategory();
                              }
                            }}
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Monthly Budget
                          </label>
                          <input
                            type="number"
                            value={newCategoryBudget}
                            onChange={(e) => setNewCategoryBudget(e.target.value)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            placeholder="Enter budget amount"
                            min="0"
                            step="0.01"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                handleAddCustomCategory();
                              }
                            }}
                          />
                        </div>
                        <Button
                          onClick={async () => {
                            const result = await handleAddCustomCategory();
                            if (result?.success) {
                              toast.success('Category added successfully!');
                              setIsCategoryModalOpen(false);
                              setNewCategoryName('');
                              setNewCategoryBudget('');
                            }
                            // If error, toast is already shown in handleAddCustomCategory
                          }}
                          className="w-full bg-purple-600 hover:bg-purple-700 text-white"
                          disabled={!newCategoryName.trim()}
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Add Category
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="border-t border-gray-200 p-4 flex justify-end gap-3">
                <Button
                  onClick={() => {
                    setIsCategoryModalOpen(false);
                    setEditingCategory(null);
                    setNewCategoryName('');
                    setNewCategoryBudget('');
                  }}
                  variant="outline"
                >
                  Cancel
                </Button>
                {editingCategory && (
                  <Button
                    onClick={async () => {
                      // Ensure we use the correct category ID (string UUID from backend)
                      const categoryId = editingCategory.id || editingCategory._backendData?.id;
                      console.log('Saving category update:', { editingCategory, categoryId });
                      
                      if (!categoryId) {
                        toast.error('Category ID is missing. Cannot update category.');
                        return;
                      }

                      // Validate budget amount
                      const budgetAmount = parseFloat(editingCategory.budget) || 0;
                      if (budgetAmount < 0) {
                        toast.error('Budget amount cannot be negative.');
                        return;
                      }
                      
                      try {
                        const result = await handleUpdateCategory(categoryId, {
                          budget: budgetAmount,
                          name: editingCategory.name,
                          icon: editingCategory.icon,
                          color: editingCategory.color,
                          transactionCategory: editingCategory.transactionCategory
                        });
                        
                        if (result?.success) {
                          // Wait a moment for data to refresh, then close modal
                          setTimeout(() => {
                            setIsCategoryModalOpen(false);
                            setEditingCategory(null);
                            setNewCategoryName('');
                            setNewCategoryBudget('');
                          }, 300);
                        } else {
                          // Error is already shown in handleUpdateCategory
                          console.error('Failed to update category:', result?.error);
                        }
                      } catch (error) {
                        console.error('Error updating category:', error);
                        toast.error('An error occurred while updating the category. Please try again.');
                      }
                    }}
                    className="bg-purple-600 hover:bg-purple-700 text-white"
                  >
                    Save Changes
                  </Button>
                )}
              </div>
            </motion.div>
          </div>,
          document.body
        )}

        {/* Delete Category Confirmation Modal */}
        {isDeleteModalOpen && createPortal(
          <div
            className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
            onClick={() => {
              if (!isDeletingCategory) {
                setIsDeleteModalOpen(false);
                setCategoryToDelete(null);
                setCategoryToDeleteType(null);
              }
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white border border-gray-200 rounded-xl shadow-2xl max-w-md w-full mx-4"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h2 className="text-xl font-bold text-gray-900">Delete Category</h2>
                <button
                  onClick={() => {
                    if (!isDeletingCategory) {
                      setIsDeleteModalOpen(false);
                      setCategoryToDelete(null);
                      setCategoryToDeleteType(null);
                    }
                  }}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  disabled={isDeletingCategory}
                >
                  <X className="h-5 w-5 text-gray-500" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-6">
                <div className="flex flex-col items-center text-center space-y-4">
                  <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
                    <Trash2 className="h-8 w-8 text-red-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      Are you sure?
                    </h3>
                    <p className="text-sm text-gray-600">
                      This action cannot be undone. The category will be permanently deleted.
                    </p>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="border-t border-gray-200 p-6 flex justify-end gap-3">
                <Button
                  onClick={() => {
                    if (!isDeletingCategory) {
                      setIsDeleteModalOpen(false);
                      setCategoryToDelete(null);
                      setCategoryToDeleteType(null);
                    }
                  }}
                  variant="outline"
                  className="border-gray-300"
                  disabled={isDeletingCategory}
                >
                  Cancel
                </Button>
                <Button
                  onClick={confirmDeleteCategory}
                  disabled={isDeletingCategory}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  {isDeletingCategory ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete Category
                    </>
                  )}
                </Button>
              </div>
            </motion.div>
          </div>,
          document.body
        )}

        {/* Budget Summary Modal */}
        {isSummaryModalOpen && createPortal(
          <div
            className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
            onClick={() => setIsSummaryModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={(e) => e.stopPropagation()}
              className="w-[95vw] max-w-2xl bg-white border border-gray-200 rounded-xl shadow-2xl flex flex-col max-h-[90vh]"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h2 className="text-2xl font-bold text-gray-900">Budget Summary</h2>
                <button
                  onClick={() => setIsSummaryModalOpen(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="h-5 w-5 text-gray-500" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="flex-1 overflow-y-auto p-6">
                {/* Display API Summary Data */}
                {isLoadingSummaryApi ? (
                  <div className="flex items-center justify-center py-12 mb-6">
                    <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
                    <span className="ml-3 text-gray-600">Loading budget summary from API...</span>
                  </div>
                ) : summaryApiData ? (
                  <div className="space-y-6 mb-6">
                    {/* Display all summary data */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {Object.entries(summaryApiData).map(([key, value]) => {
                        // Skip nested objects/arrays for now, display them separately
                        if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                          return null;
                        }
                        if (Array.isArray(value)) {
                          return null;
                        }
                        
                        // Skip unwanted fields
                        const lowerKey = key.toLowerCase();
                        if (lowerKey === 'hasbudget' || lowerKey === 'has_budget' || 
                            lowerKey === 'budgetid' || lowerKey === 'budget_id' ||
                            lowerKey === 'isoverbudget' || lowerKey === 'is_over_budget') {
                          return null;
                        }
                        
                        const formattedKey = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).trim();
                        let formattedValue;
                        
                        // Format dates to show only date part (no time)
                        // Check if value is an ISO date string (contains 'T' and looks like a date)
                        if (typeof value === 'string' && (key.toLowerCase().includes('date') || key.toLowerCase().includes('start') || key.toLowerCase().includes('end') || value.includes('T') && value.match(/^\d{4}-\d{2}-\d{2}T/))) {
                          try {
                            // Handle ISO date strings like "2025-11-30T00:00:00.000Z"
                            if (value.includes('T')) {
                              formattedValue = value.split('T')[0];
                            } else {
                              const date = new Date(value);
                              if (!isNaN(date.getTime())) {
                                formattedValue = date.toISOString().split('T')[0];
                              } else {
                                formattedValue = value;
                              }
                            }
                          } catch {
                            formattedValue = value.split('T')[0] || value;
                          }
                        } else if (typeof value === 'number') {
                          formattedValue = (key.toLowerCase().includes('amount') || key.toLowerCase().includes('budget') || key.toLowerCase().includes('spent') || key.toLowerCase().includes('remaining') || key.toLowerCase().includes('total'))
                            ? `$${value.toFixed(2)}`
                            : value.toString();
                        } else {
                          formattedValue = String(value);
                        }
                        
                        return (
                          <div key={key} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                            <div className="text-xs font-medium text-gray-500 mb-1">{formattedKey}</div>
                            <div className="text-sm font-semibold text-gray-900">{formattedValue}</div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Display nested objects */}
                    {Object.entries(summaryApiData).map(([key, value]) => {
                      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                        const formattedKey = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).trim();
                        return (
                          <div key={key} className="border border-gray-200 rounded-lg p-4">
                            <h4 className="text-sm font-semibold text-gray-900 mb-3">{formattedKey}</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {Object.entries(value).map(([subKey, subValue]) => {
                                const formattedSubKey = subKey.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).trim();
                                const formattedSubValue = typeof subValue === 'number'
                                  ? (subKey.toLowerCase().includes('amount') || subKey.toLowerCase().includes('budget') || subKey.toLowerCase().includes('spent') || subKey.toLowerCase().includes('remaining') || subKey.toLowerCase().includes('total'))
                                    ? `$${subValue.toFixed(2)}`
                                    : subValue.toString()
                                  : String(subValue);
                                
                                return (
                                  <div key={subKey} className="p-2 bg-white rounded border border-gray-100">
                                    <div className="text-xs font-medium text-gray-500 mb-1">{formattedSubKey}</div>
                                    <div className="text-sm font-semibold text-gray-900">{formattedSubValue}</div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      }
                      return null;
                    })}

                    {/* Display arrays */}
                    {Object.entries(summaryApiData).map(([key, value]) => {
                      if (Array.isArray(value) && value.length > 0) {
                        const formattedKey = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).trim();
                        return (
                          <div key={key} className="border border-gray-200 rounded-lg p-4">
                            <h4 className="text-sm font-semibold text-gray-900 mb-3">{formattedKey}</h4>
                            <div className="space-y-2">
                              {value.map((item, index) => (
                                <div key={index} className="p-3 bg-white rounded border border-gray-100">
                                  {typeof item === 'object' && item !== null ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                      {Object.entries(item).map(([itemKey, itemValue]) => {
                                        // Skip unwanted fields in categories
                                        const lowerItemKey = itemKey.toLowerCase();
                                        if (lowerItemKey === 'id' || lowerItemKey === 'categoryid' || lowerItemKey === 'category_id' ||
                                            lowerItemKey === 'icon' || lowerItemKey === 'categorytype' || lowerItemKey === 'category_type' ||
                                            lowerItemKey === 'color') {
                                          return null;
                                        }
                                        
                                        const formattedItemKey = itemKey.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).trim();
                                        let formattedItemValue;
                                        
                                        // Format dates
                                        if (itemKey.toLowerCase().includes('date') && typeof itemValue === 'string') {
                                          try {
                                            const date = new Date(itemValue);
                                            if (!isNaN(date.getTime())) {
                                              formattedItemValue = date.toISOString().split('T')[0];
                                            } else {
                                              formattedItemValue = itemValue.split('T')[0] || itemValue;
                                            }
                                          } catch {
                                            formattedItemValue = itemValue.split('T')[0] || itemValue;
                                          }
                                        } else if (typeof itemValue === 'number') {
                                          formattedItemValue = (itemKey.toLowerCase().includes('amount') || itemKey.toLowerCase().includes('budget') || itemKey.toLowerCase().includes('spent') || itemKey.toLowerCase().includes('remaining') || itemKey.toLowerCase().includes('total'))
                                            ? `$${itemValue.toFixed(2)}`
                                            : itemValue.toString();
                                        } else {
                                          formattedItemValue = String(itemValue);
                                        }
                                        
                                        return (
                                          <div key={itemKey} className="text-xs">
                                            <span className="font-medium text-gray-500">{formattedItemKey}:</span>{' '}
                                            <span className="font-semibold text-gray-900">{formattedItemValue}</span>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  ) : (
                                    <div className="text-sm text-gray-900">{String(item)}</div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      }
                      return null;
                    })}
                  </div>
                ) : null}
                
                {/* Display Spending By Category Data */}
                {isLoadingSpendingByCategory ? (
                  <div className="flex items-center justify-center py-12 mb-6">
                    <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
                    <span className="ml-3 text-gray-600">Loading spending by category...</span>
                  </div>
                ) : spendingByCategoryData ? (
                  <div className="space-y-6 mb-6">
                    <h3 className="text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2 flex items-center gap-2">
                      <ShoppingBag className="w-5 h-5 text-purple-600" />
                      Spending Breakdown by Category
                    </h3>
                    
                    {/* Display spending by category data */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {Object.entries(spendingByCategoryData).map(([key, value]) => {
                        // Skip nested objects/arrays for now, display them separately
                        if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                          return null;
                        }
                        if (Array.isArray(value)) {
                          return null;
                        }
                        
                        const formattedKey = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).trim();
                        let formattedValue;
                        
                        // Format dates to show only date part (no time)
                        // Check if value is an ISO date string (contains 'T' and looks like a date)
                        if (typeof value === 'string' && (key.toLowerCase().includes('date') || key.toLowerCase().includes('start') || key.toLowerCase().includes('end') || (value.includes('T') && value.match(/^\d{4}-\d{2}-\d{2}T/)))) {
                          try {
                            // Handle ISO date strings like "2025-11-30T00:00:00.000Z"
                            if (value.includes('T')) {
                              formattedValue = value.split('T')[0];
                            } else {
                              const date = new Date(value);
                              if (!isNaN(date.getTime())) {
                                formattedValue = date.toISOString().split('T')[0];
                              } else {
                                formattedValue = value;
                              }
                            }
                          } catch {
                            formattedValue = value.split('T')[0] || value;
                          }
                        } else if (typeof value === 'number') {
                          // Format percentages to 2 decimal places
                          if (key.toLowerCase().includes('percentage') || key.toLowerCase().includes('percent')) {
                            formattedValue = `${value.toFixed(2)}%`;
                          } else if (key.toLowerCase().includes('amount') || key.toLowerCase().includes('budget') || key.toLowerCase().includes('spent') || key.toLowerCase().includes('remaining') || key.toLowerCase().includes('total')) {
                            formattedValue = `$${value.toFixed(2)}`;
                          } else {
                            formattedValue = value.toString();
                          }
                        } else {
                          formattedValue = String(value);
                        }
                        
                        return (
                          <div key={key} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                            <div className="text-xs font-medium text-gray-500 mb-1">{formattedKey}</div>
                            <div className="text-sm font-semibold text-gray-900">{formattedValue}</div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Display nested objects */}
                    {Object.entries(spendingByCategoryData).map(([key, value]) => {
                      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                        const formattedKey = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).trim();
                        return (
                          <div key={key} className="border border-gray-200 rounded-lg p-4">
                            <h4 className="text-sm font-semibold text-gray-900 mb-3">{formattedKey}</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {Object.entries(value).map(([subKey, subValue]) => {
                                // Skip sub category fields
                                const lowerSubKey = subKey.toLowerCase();
                                if (lowerSubKey === 'subcategory' || lowerSubKey === 'sub_category' || lowerSubKey.includes('subcategory')) {
                                  return null;
                                }
                                
                                const formattedSubKey = subKey.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).trim();
                                let formattedSubValue;
                                
                                // Format dates
                                if (subKey.toLowerCase().includes('date') && typeof subValue === 'string') {
                                  try {
                                    // Handle ISO date strings like "2025-11-30T00:00:00.000Z"
                                    if (subValue.includes('T')) {
                                      formattedSubValue = subValue.split('T')[0];
                                    } else {
                                      const date = new Date(subValue);
                                      if (!isNaN(date.getTime())) {
                                        formattedSubValue = date.toISOString().split('T')[0];
                                      } else {
                                        formattedSubValue = subValue;
                                      }
                                    }
                                  } catch {
                                    formattedSubValue = subValue.split('T')[0] || subValue;
                                  }
                                } else if (typeof subValue === 'number') {
                                  // Format percentages to 2 decimal places
                                  if (subKey.toLowerCase().includes('percentage') || subKey.toLowerCase().includes('percent')) {
                                    formattedSubValue = `${subValue.toFixed(2)}%`;
                                  } else if (subKey.toLowerCase().includes('amount') || subKey.toLowerCase().includes('budget') || subKey.toLowerCase().includes('spent') || subKey.toLowerCase().includes('remaining') || subKey.toLowerCase().includes('total')) {
                                    formattedSubValue = `$${subValue.toFixed(2)}`;
                                  } else {
                                    formattedSubValue = subValue.toString();
                                  }
                                } else if (typeof subValue === 'object' && subValue !== null) {
                                  // Skip objects (like subcategories) to avoid showing [object Object]
                                  return null;
                                } else {
                                  formattedSubValue = String(subValue);
                                }
                                
                                return (
                                  <div key={subKey} className="p-2 bg-white rounded border border-gray-100">
                                    <div className="text-xs font-medium text-gray-500 mb-1">{formattedSubKey}</div>
                                    <div className="text-sm font-semibold text-gray-900">{formattedSubValue}</div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      }
                      return null;
                    })}

                    {/* Display categories array */}
                    {spendingByCategoryData.categories && Array.isArray(spendingByCategoryData.categories) && spendingByCategoryData.categories.length > 0 && (
                      <div className="border border-gray-200 rounded-lg p-4">
                        <h4 className="text-sm font-semibold text-gray-900 mb-3">Categories</h4>
                        <div className="space-y-2">
                          {spendingByCategoryData.categories.map((category, index) => (
                            <div key={index} className="p-3 bg-white rounded border border-gray-100">
                              {typeof category === 'object' && category !== null ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                  {Object.entries(category).map(([itemKey, itemValue]) => {
                                    // Skip sub category fields and subcategories object
                                    const lowerItemKey = itemKey.toLowerCase();
                                    if (lowerItemKey === 'subcategory' || lowerItemKey === 'sub_category' || lowerItemKey.includes('subcategory') || lowerItemKey === 'subcategories') {
                                      return null;
                                    }
                                    // Skip if value is an object (like subcategories array/object)
                                    if (typeof itemValue === 'object' && itemValue !== null && !Array.isArray(itemValue)) {
                                      return null;
                                    }
                                    
                                    const formattedItemKey = itemKey.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).trim();
                                    let formattedItemValue;
                                    
                                    // Format dates
                                    if (itemKey.toLowerCase().includes('date') && typeof itemValue === 'string') {
                                      try {
                                        // Handle ISO date strings like "2025-11-30T00:00:00.000Z"
                                        if (itemValue.includes('T')) {
                                          formattedItemValue = itemValue.split('T')[0];
                                        } else {
                                          const date = new Date(itemValue);
                                          if (!isNaN(date.getTime())) {
                                            formattedItemValue = date.toISOString().split('T')[0];
                                          } else {
                                            formattedItemValue = itemValue;
                                          }
                                        }
                                      } catch {
                                        formattedItemValue = itemValue.split('T')[0] || itemValue;
                                      }
                                    } else if (typeof itemValue === 'number') {
                                      // Format percentages to 2 decimal places
                                      if (itemKey.toLowerCase().includes('percentage') || itemKey.toLowerCase().includes('percent')) {
                                        formattedItemValue = `${itemValue.toFixed(2)}%`;
                                      } else if (itemKey.toLowerCase().includes('amount') || itemKey.toLowerCase().includes('budget') || itemKey.toLowerCase().includes('spent') || itemKey.toLowerCase().includes('remaining') || itemKey.toLowerCase().includes('total')) {
                                        formattedItemValue = `$${itemValue.toFixed(2)}`;
                                      } else {
                                        formattedItemValue = itemValue.toString();
                                      }
                                    } else if (typeof itemValue === 'object' && itemValue !== null) {
                                      // Skip objects (like subcategories) to avoid showing [object Object]
                                      return null;
                                    } else {
                                      formattedItemValue = String(itemValue);
                                    }
                                    
                                    return (
                                      <div key={itemKey} className="text-xs">
                                        <span className="font-medium text-gray-500">{formattedItemKey}:</span>{' '}
                                        <span className="font-semibold text-gray-900">{formattedItemValue}</span>
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <div className="text-sm text-gray-900">{String(category)}</div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : null}
                
                {/* Original Summary Content */}
                {backendSummary ? (
                  <div className="space-y-6">
                    {/* Budget Overview */}
                    <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-6 border border-purple-200">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Budget Overview</h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                          <div className="text-xs text-gray-600 mb-1">Period</div>
                          <div className="text-lg font-bold text-gray-900 capitalize">
                            {backendSummary.period || backendBudget?.period || 'Monthly'}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-600 mb-1">Total Budget</div>
                          <div className="text-lg font-bold text-gray-900">
                            {formatCurrency(backendSummary.totalBudget || parseFloat(backendBudget?.totalAmount || backendBudget?.amount || 0))}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-600 mb-1">Total Spent</div>
                          <div className="text-lg font-bold text-gray-900">
                            {formatCurrency(backendSummary.totalSpent || 0)}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-600 mb-1">Remaining</div>
                          <div className={`text-lg font-bold ${(backendSummary.remaining || 0) < 0 ? 'text-red-600' : 'text-green-600'}`}>
                            {formatCurrency(backendSummary.remaining || 0)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-gray-700">Budget Usage</span>
                        <span className="text-sm font-semibold text-gray-900">
                          {backendSummary.percentageUsed?.toFixed(1) || 0}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-4">
                        <div
                          className={`h-4 rounded-full transition-all duration-500 ${
                            (backendSummary.percentageUsed || 0) >= 100
                              ? 'bg-red-500'
                              : (backendSummary.percentageUsed || 0) >= 80
                              ? 'bg-yellow-500'
                              : 'bg-purple-500'
                          }`}
                          style={{ width: `${Math.min(backendSummary.percentageUsed || 0, 100)}%` }}
                        />
                      </div>
                    </div>

                    {/* Budget Status */}
                    {backendSummary.isOverBudget !== undefined && (
                      <div className={`p-4 rounded-lg border-2 ${
                        backendSummary.isOverBudget
                          ? 'bg-red-50 border-red-200'
                          : 'bg-green-50 border-green-200'
                      }`}>
                        <div className="flex items-center gap-2">
                          {backendSummary.isOverBudget ? (
                            <>
                              <AlertCircle className="h-5 w-5 text-red-600" />
                              <span className="font-semibold text-red-700">Over Budget</span>
                            </>
                          ) : (
                            <>
                              <TrendingUp className="h-5 w-5 text-green-600" />
                              <span className="font-semibold text-green-700">Within Budget</span>
                            </>
                          )}
                        </div>
                      </div>
                    )}


                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-purple-600 mb-4" />
                    <p className="text-gray-600">Loading budget summary...</p>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="border-t border-gray-200 p-4 flex justify-end">
                <Button
                  onClick={() => setIsSummaryModalOpen(false)}
                  className="bg-purple-600 hover:bg-purple-700 text-white"
                >
                  Close
                </Button>
              </div>
            </motion.div>
          </div>,
          document.body
        )}

    </PageWrapper>
  );
}
