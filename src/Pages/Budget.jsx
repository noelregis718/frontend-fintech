import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  AlertCircle,
  Loader2,
  Map as MapIcon,
  TrendingUp,
  X,
  Plus,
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
  ArrowRight,
  Sparkles,
  Diamond,
  Play,
  RotateCcw,
  Zap,
  Wallet,
  Shield,
  Check
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { useAuth } from '../services/auth/AuthContext';
import { useFinancialDataContext } from '../contexts/FinancialDataContext';
import { useGoals } from '../hooks/useGoals';
import { useBills } from '../hooks/useBills';
import { useBudget } from '../hooks/useBudget';
import FloatingChatButton from '../components/chat/FloatingChatButton';
import BudgetAdjustmentModal from '../components/budget/BudgetAdjustmentModal';
import { createPortal } from 'react-dom';
import { toast } from 'react-hot-toast';
import { InsightsService } from '../services/api/insightsService';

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
  const { transactions, transactionsLoading, receipts, receiptsLoading, plaidTotalBalance, plaidLoading } = useFinancialDataContext();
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

  // Budget adjustment modal state
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [currentBudget, setCurrentBudget] = useState(0);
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
        const savedAmount = parseFloat(result.data?.totalAmount || result.data?.amount || budgetData.amount);
        setCurrentBudget(savedAmount);
        console.log('Budget saved successfully!', result.data);
        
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
  
  // AI Financial Coach Insights
  const [aiInsights, setAiInsights] = useState([]);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const hasInitializedInsights = useRef(false);

  // Compare modal state
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [selectedPeriod1, setSelectedPeriod1] = useState('thisMonth');
  const [selectedPeriod2, setSelectedPeriod2] = useState('lastMonth');
  const [compareData, setCompareData] = useState(null);
  const [dropdown1Open, setDropdown1Open] = useState(false);
  const [dropdown2Open, setDropdown2Open] = useState(false);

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

  // Clear localStorage on mount to remove any stale categories
  useEffect(() => {
    // Remove any old localStorage data to prevent deleted categories from reappearing
    localStorage.removeItem('smartCategories');
  }, []);

  // Sync backend budget data with local state
  useEffect(() => {
    if (backendBudget) {
      console.log('📊 Syncing backend budget data:', { backendBudget, backendSummary });

      // Get budget amount - support both totalAmount and amount fields
      const budgetAmount = backendBudget.amount || parseFloat(backendBudget.totalAmount) || 0;

      // Get spending data from backend summary
      // Response structure: { hasBudget, totalBudget, totalSpent, remaining, percentageUsed, ... }
      const totalSpent = backendSummary?.totalSpent || backendSummary?.budget?.totalSpent || 0;
      const remaining = backendSummary?.remaining || backendSummary?.budget?.remaining || 0;
      // Calculate percentage directly to allow values > 100%
      const percentageUsed = budgetAmount > 0 ? (totalSpent / budgetAmount) * 100 : 0;

      // Update budget data from backend
      setBudgetData({
        currentSpending: totalSpent,
        totalBudget: budgetAmount,
        remainingBudget: remaining,
        percentage: percentageUsed // Can exceed 100%
      });

      // Update user budget settings
      setUserBudgetSettings({
        monthlyBudget: budgetAmount,
        flexSpendBudget: budgetAmount
      });

      // Calculate flex spend data from backend values
      // Lifestyle = amount spent, Savings = remaining budget
      const lifestyleSpending = totalSpent;
      const savingsAmount = remaining;
      // Calculate percentage: (spent / total budget) * 100
      const flexSpendPercentage = budgetAmount > 0 ? (lifestyleSpending / budgetAmount) * 100 : 0;

      setFlexSpendData({
        lifestyle: lifestyleSpending,
        savings: savingsAmount,
        totalBudget: budgetAmount,
        percentage: Math.min(flexSpendPercentage, 100) // Cap at 100%
      });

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
    } else {
      // Reset all data when no backend budget exists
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
    }
  }, [backendBudget, backendSummary, backendCategories, backendSpending, bills]);

  // Pre-fetch all budget data in parallel for instant modal loading
  useEffect(() => {
    if (isAuthenticated && user?.id && backendBudget && fetchCategories && fetchSummary && fetchSpending) {
      console.log('⚡ Pre-fetching all budget data (categories, summary, spending) in parallel...');
      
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
      try {
        const settings = {
          monthlyBudget: user?.monthly_budget || user?.monthlyBudget || null,
          flexSpendBudget: user?.flex_spend_budget || user?.flexSpendBudget || null
        };

        if (!settings.monthlyBudget && (user?.monthlyIncome ?? 0) > 0) {
          settings.monthlyBudget = user.monthlyIncome;
        }

        // Removed Plaid balance fallback - only use actual budget or user monthly income
        // Never use Plaid balance as a budget fallback

        if (!settings.flexSpendBudget && settings.monthlyBudget != null) {
          settings.flexSpendBudget = settings.monthlyBudget;
        }

        // Only set if we have actual values, not null/0
        if (settings.monthlyBudget != null && settings.monthlyBudget > 0) {
          setUserBudgetSettings(settings);
        } else {
          // Set to null/0 when no budget exists
          setUserBudgetSettings({
            monthlyBudget: 0,
            flexSpendBudget: 0
          });
        }
      } catch (e) {
        console.error('Error deriving budget settings:', e);
        // Set to 0 if error
        setUserBudgetSettings({
          monthlyBudget: 0,
          flexSpendBudget: 0
        });
      }
    }
  }, [isAuthenticated, user, backendBudget]);

  // Calculate all budget data reactively whenever dependencies change
  useEffect(() => {
    // Run calculation as soon as we have budget settings, regardless of loading states
    if (userBudgetSettings) {
      calculateBudgetData();
    }
  }, [transactions, receipts, bills, goals, userBudgetSettings, transactionsLoading, receiptsLoading, billsLoading, plaidTotalBalance, plaidLoading]);

  const calculateBudgetData = () => {
    try {
      setLoading(true);

      // Debug: Log Plaid balance
      console.log('🔍 Budget: calculateBudgetData called with plaidTotalBalance =', plaidTotalBalance);

      // Use default values if userBudgetSettings is not available
      const MONTHLY_BUDGET = userBudgetSettings?.monthlyBudget || 0;
      const FLEX_SPEND_BUDGET = userBudgetSettings?.flexSpendBudget || 0;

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
        const amount = parseFloat(tx.amount) || 0;
        // Count expenses (negative amounts or type === 'expense')
        if (tx.type === 'expense' || amount < 0) {
          return sum + Math.abs(amount);
        }
        return sum;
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

      console.log('💸 Total Spending Breakdown (ALL SOURCES - NO DUPLICATES):', {
        transactions: transactionSpending,
        receipts: receiptSpending,
        bills: billSpending,
        total: currentSpending,
        txCount: currentMonthTransactions.length,
        receiptCount: currentMonthReceipts.length,
        billCount: currentMonthBills.length,
        receiptsAlreadyInTransactions: receiptIdsInTransactions.size,
        note: 'Includes ALL expenses from transactions, receipts, and bills (deduplicated)',
        breakdown: {
          transactionsFromPlaid: transactionSpending,
          receiptsNotInTransactions: receiptSpending,
          activeBills: billSpending
        }
      });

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
          const amount = Math.abs(parseFloat(tx.amount) || 0);
          return tx.type === 'expense' || amount < 0 ? sum + amount : sum;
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

      console.log('📊 Spending Trends (ALL SOURCES - Transactions + Receipts + Bills):', {
        thisWeek: thisWeekSpending,
        lastWeek: lastWeekSpending,
        lastMonth: lastMonthSpending,
        totalTransactions: Array.isArray(transactions) ? transactions.length : 0,
        totalReceipts: Array.isArray(receipts) ? receipts.length : 0,
        totalBills: Array.isArray(bills) ? bills.length : 0
      });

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

      console.log('📈 Monthly Insights (ALL SOURCES - Transactions + Receipts + Bills):', {
        lastMonth: lastMonthSpending_compare,
        thisMonth: currentSpending,
        nextMonthProjection: nextMonthProjection,
        spendingChange: Math.round(spendingChange) + '%',
        changeDirection: spendingChange > 0 ? 'Increase' : spendingChange < 0 ? 'Decrease' : 'Same',
        thisMonthBreakdown: {
          transactions: transactionSpending,
          receipts: receiptSpending,
          bills: billSpending
        },
        counts: {
          transactions: currentMonthTransactions.length,
          receipts: currentMonthReceipts.length,
          bills: currentMonthBills.length
        }
      });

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
        const amount = parseFloat(tx.amount) || 0;
        // Count expenses (negative amounts or type === 'expense')
        if (tx.type === 'expense' || amount < 0) {
          const category = tx.category || tx.subcategory || 'Other';
          categoryMap[category] = (categoryMap[category] || 0) + Math.abs(amount);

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

      console.log('📊 Category Overview (DEDUPLICATED):', {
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
          message: `Payday coming up — here's a preview of how your updated budget will look after bills and savings.`,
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
      const amount = Math.abs(parseFloat(tx.amount) || 0);
      if (tx.type === 'expense' || amount < 0) {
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
      console.error('❌ User not authenticated');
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

    console.log('➕ Adding category via POST /api/budgets/{userId}/categories:', {
      userId: user.id,
      categoryData
    });

    try {
      const result = await addCategory(categoryData);

      if (result.success) {
        console.log('✅ Category added successfully:', result.data);
        // Show success message
        toast.success('Category added successfully!');
        // Refresh categories and summary to get updated data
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
        console.error('❌ Failed to add category:', result.error);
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
      console.warn('⚠️ Category already exists');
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
  const handleUpdateCategory = async (id, budget) => {
    if (!user?.id) {
      console.error('❌ User not authenticated');
      return;
    }

    // Ensure ID is a string (backend expects UUID string)
    const categoryId = String(id);
    
    console.log('🔄 Updating category:', { categoryId, budget, smartCategories });

    try {
      const result = await updateCategory(categoryId, {
        budget: parseFloat(budget) || 0
      });

      if (result.success) {
        console.log('✅ Category updated successfully:', result.data);
        // Refresh categories and summary to get updated data
        await fetchCategories();
        await fetchSummary();
        // Show success message
        toast.success('Category updated successfully!');
        return { success: true };
      } else {
        console.error('❌ Failed to update category:', result.error);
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
      console.error('❌ User not authenticated');
      toast.error('You must be logged in to delete a category.');
      return;
    }

    // Ensure ID is a string (backend expects UUID string)
    const categoryId = String(id);
    
    if (!categoryId || categoryId === 'undefined' || categoryId === 'null') {
      console.error('❌ Invalid category ID:', id);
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
        // Refresh categories and summary to get updated data
        await fetchCategories();
        await fetchSummary();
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
        console.error('❌ Failed to delete category:', result.error);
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

  // Calculate income allocation (Income → Expenses → Bills → Savings)
  useEffect(() => {
    if (!plaidLoading && !billsLoading && !transactionsLoading) {
      const monthlyIncome = (user?.monthlyIncome ?? plaidTotalBalance ?? 0) || 0;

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
        const amount = parseFloat(tx.amount) || 0;
        if (tx.type === 'expense' || amount < 0) {
          return sum + Math.abs(amount);
        }
        return sum;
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
        console.log('✅ Category added successfully:', result.data);
        // Refresh budget summary to get updated data
        await fetchSummary();
      } else {
        console.error('❌ Failed to add category:', result.error);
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
        console.log('✅ Category updated successfully:', result.data);
        await fetchSummary();
      } else {
        console.error('❌ Failed to update category:', result.error);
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

  // Calculate spending for a specific period
  const calculatePeriodData = (period) => {
    const { startDate, endDate } = getDateRangeForPeriod(period);

    // Filter transactions
    const periodTransactions = transactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      return txDate >= startDate && txDate <= endDate;
    });

    // Filter receipts
    const periodReceipts = Array.isArray(receipts) ? receipts.filter(receipt => {
      const receiptDate = new Date(receipt.uploadDate || receipt.createdAt || receipt.date);
      return receiptDate >= startDate && receiptDate <= endDate;
    }) : [];

    // Filter bills - count all active recurring bills
    const periodBills = Array.isArray(bills) ? bills.filter(bill => {
      const isActive = bill.status !== 'cancelled' && bill.is_recurring !== false;
      const frequency = bill.frequency || 'monthly';

      // For monthly bills, always include them
      if (frequency === 'monthly' && isActive) {
        return true;
      }

      // For other frequencies, check if they fall in period
      const billDate = new Date(bill.dueDate || bill.date || bill.createdAt);
      return billDate >= startDate && billDate <= endDate && isActive;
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

    // Calculate spending
    const txSpending = periodTransactions.reduce((sum, tx) => {
      const amount = parseFloat(tx.amount) || 0;
      // Count expenses (negative amounts or type === 'expense')
      if (tx.type === 'expense' || amount < 0) {
        return sum + Math.abs(amount);
      }
      return sum;
    }, 0);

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

    const totalSpending = txSpending + receiptSpending + billSpending;

    // Calculate category breakdown
    const categoryMap = {};
    const transactionCountMap = {};

    periodTransactions.forEach(tx => {
      const amount = parseFloat(tx.amount) || 0;
      // Count expenses (negative amounts or type === 'expense')
      if (tx.type === 'expense' || amount < 0) {
        const category = tx.category || tx.subcategory || 'Other';
        categoryMap[category] = (categoryMap[category] || 0) + Math.abs(amount);

        if (!transactionCountMap[category]) {
          transactionCountMap[category] = new Set();
        }
        transactionCountMap[category].add(tx.id || tx._id);
      }
    });

    periodReceipts.forEach(receipt => {
      const receiptId = receipt.id || receipt._id;
      if (!receiptIdsInTransactions.has(receiptId)) {
        const amount = Math.abs(parseFloat(receipt.amount) || 0);
        const category = receipt.category || receipt.vendorName || 'Receipts';
        categoryMap[category] = (categoryMap[category] || 0) + amount;

        if (!transactionCountMap[category]) {
          transactionCountMap[category] = new Set();
        }
        transactionCountMap[category].add(receiptId);
      }
    });

    periodBills.forEach(bill => {
      const amount = parseFloat(bill.amount) || 0;
      const category = bill.category || bill.name || bill.vendor || 'Bills';
      categoryMap[category] = (categoryMap[category] || 0) + Math.abs(amount);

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
      categories,
      breakdown: {
        transactions: txSpending,
        receipts: receiptSpending,
        bills: billSpending
      }
    };
  };

  // Handle comparison calculation
  const handleCompare = () => {
    if (!transactions || !userBudgetSettings) return;

    const data1 = calculatePeriodData(selectedPeriod1);
    const data2 = calculatePeriodData(selectedPeriod2);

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
    if (isCompareModalOpen && transactions && userBudgetSettings) {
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

  // Circular Progress Component
  const CircularProgress = ({ percentage, currentAmount, totalAmount, showTotal = false, showPercentage = false }) => {
    const radius = 70;
    const circumference = 2 * Math.PI * radius;
    // For the circle display, cap at 100% for visual representation, but show actual percentage in text
    const visualPercentage = Math.min(percentage, 100);
    const offset = circumference - (visualPercentage / 100) * circumference;

    // Determine what to display in center
    let displayText;
    let subtitleText;
    if (showPercentage) {
      displayText = `${Math.round(percentage)}%`;
      subtitleText = 'spent';
    } else if (showTotal) {
      displayText = formatCurrency(totalAmount);
      subtitleText = null;
    } else {
      displayText = formatCurrency(currentAmount);
      subtitleText = null;
    }

    // Dynamic colors based on percentage
    const progressColor = percentage >= 100 ? '#ef4444' : '#60a5fa'; // Red if over budget, blue otherwise
    const textColor = percentage >= 100 ? 'text-red-600' : 'text-gray-900';

    return (
      <div className="relative w-56 h-56 mx-auto">
        <svg className="transform -rotate-90 w-56 h-56">
          {/* Background circle */}
          <circle
            cx="112"
            cy="112"
            r={radius}
            stroke="#e5e7eb"
            strokeWidth="20"
            fill="none"
          />
          {/* Progress circle */}
          <circle
            cx="112"
            cy="112"
            r={radius}
            stroke={progressColor}
            strokeWidth="20"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-700 ease-out"
          />
        </svg>
        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className={`text-3xl font-bold ${textColor}`}>
            {displayText}
          </div>
          {subtitleText && (
            <div className="text-xs text-gray-500 mt-0.5">
              {subtitleText}
            </div>
          )}
        </div>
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

  // Remove full-page loader — render immediately like other pages

  return (
    <div className="min-h-screen p-6 bg-[#f2ebfa]">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-3">
                <MapIcon className="h-10 w-10 text-purple-600" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Budget</h1>
                <p className="text-gray-600">Track your spending against budget goals</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button
                onClick={() => setIsCompareModalOpen(true)}
                className="bg-white hover:bg-gray-50 text-gray-900 border border-gray-300 flex items-center gap-2 px-4 py-2 shadow-sm hover:shadow-md transition-all"
              >
                <TrendingUp className="h-4 w-4" />
                Compare
              </Button>
              <Button
                onClick={() => {
                  // Initialize simulator budgets with current smart categories
                  const initialBudgets = {};
                  smartCategories.forEach(cat => {
                    initialBudgets[cat.name] = cat.budget;
                  });
                  setSimulatorBudgets(initialBudgets);
                  setIsSimulatorModalOpen(true);
                }}
                className="bg-white hover:bg-gray-50 text-gray-900 border border-gray-300 flex items-center gap-2 px-4 py-2 shadow-sm hover:shadow-md transition-all"
              >
                <Zap className="h-4 w-4" />
                Open Simulator
              </Button>
            </div>
          </div>
        </motion.div>

        {/* Your Money Flow */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="mb-6"
        >
          <div className="bg-white border border-gray-200 shadow-sm rounded-xl p-6">
            {/* Header */}
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-1">Your Money Flow</h2>
              <p className="text-sm text-gray-600">Income → Priority → Available for Life</p>
            </div>

            {/* Flow Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
              {/* Monthly Income Card - Smaller */}
              <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-xl p-3 shadow-sm hover:shadow-md transition-all md:scale-75">
                <div className="flex items-start gap-2">
                  <div className="bg-green-500 rounded-full p-3 flex items-center justify-center">
                    <Wallet className="h-7 w-7 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-lg text-gray-700 font-medium mb-2">Monthly Income</div>
                    <div className="text-4xl font-bold text-green-700 mb-0">
                      {formatCurrency(plaidTotalBalance || 0)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Priority Spending Card - Bigger */}
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 border-2 border-purple-300 rounded-xl p-6 shadow-md hover:shadow-lg transition-all relative md:scale-105">
                {/* Arrow from left */}
                <div className="absolute left-0 top-1/2 transform -translate-x-full -translate-y-1/2 hidden md:block">
                  <ArrowRight className="h-6 w-6 text-purple-600" />
                </div>
                <div className="flex items-start gap-4">
                  <div className="bg-purple-600 rounded-full p-3.5 flex items-center justify-center">
                    <Shield className="h-7 w-7 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-base text-gray-700 font-medium mb-1">Priority Spending</div>
                    <div className="text-4xl font-bold text-purple-700 mb-1">
                      {formatCurrency(incomeAllocation?.totalBills || 0)}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <Check className="h-3 w-3 text-green-600" />
                      <span>Autopilot</span>
                    </div>
                  </div>
                </div>
                {/* Arrow to right */}
                <div className="absolute right-0 top-1/2 transform translate-x-full -translate-y-1/2 hidden md:block">
                  <ArrowRight className="h-6 w-6 text-purple-600" />
                </div>
              </div>

              {/* Available for Life Card - Smaller */}
              <div className="bg-gradient-to-br from-gray-50 to-gray-100 border border-gray-200 rounded-xl p-3 shadow-sm hover:shadow-md transition-all md:scale-75">
                <div className="flex items-start gap-2">
                  <div className="bg-purple-600 rounded-full p-3 flex items-center justify-center">
                    <Sparkles className="h-7 w-7 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-lg text-gray-700 font-medium mb-2">Available for Life</div>
                    <div className="text-4xl font-bold text-gray-900 mb-2">
                      {formatCurrency(Math.max(0, (plaidTotalBalance || 0) - (incomeAllocation?.totalBills || 0)))}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <span>Flexible budget</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Budget Overview Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.25 }}
            className="h-full"
          >
            <Card className="bg-white border border-gray-200 shadow-sm rounded-xl h-full flex flex-col">
              <CardContent className="p-6 flex-1 flex flex-col">
                {budgetLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
                  </div>
                ) : backendBudget ? (
                  <>
                    {/* Budget Health Header */}
                    <div className="flex items-start justify-between mb-6">
                      <div>
                        <h2 className="text-xl font-bold text-gray-900 mb-1">Budget Health</h2>
                        <p className="text-sm text-gray-600">
                          {(() => {
                            const now = new Date();
                            const monthName = now.toLocaleString('default', { month: 'long' });
                            const year = now.getFullYear();
                            const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
                            const currentDay = now.getDate();
                            const remainingDays = daysInMonth - currentDay;
                            return `${monthName} ${year} - ${remainingDays} days remaining`;
                          })()}
                        </p>
                      </div>
                      {/* Over Budget Badge */}
                      {budgetData.percentage >= 100 && (
                        <Badge className="px-3 py-1 bg-red-100 text-red-600 border-none rounded-md">
                          Over Budget
                        </Badge>
                      )}
                    </div>

                    {/* Main Budget Display */}
                    <div className="flex flex-col md:flex-row items-center md:items-start gap-8 flex-1">
                      {/* Circular Progress */}
                      <div className="flex-shrink-0">
                        <CircularProgress
                          percentage={budgetData.percentage}
                          currentAmount={budgetData.currentSpending}
                          totalAmount={parseFloat(backendBudget.totalAmount || backendBudget.amount || 0)}
                          showPercentage={true}
                        />
                      </div>

                      {/* Budget Details */}
                      <div className="flex-1 w-full md:w-auto space-y-4">
                        {/* Total Budget */}
                        <div className="bg-white border border-gray-200 rounded-lg p-4">
                          <div className="text-xs text-gray-600 mb-1">Total Budget</div>
                          <div className="text-2xl font-bold text-gray-900">
                            {formatCurrency(parseFloat(backendBudget.totalAmount || backendBudget.amount || 0))}
                          </div>
                        </div>

                        {/* Spent So Far */}
                        <div className="bg-white border border-gray-200 rounded-lg p-4">
                          <div className="text-xs text-gray-600 mb-1">Spent So Far</div>
                          <div className="text-2xl font-bold text-gray-900">
                            {formatCurrency(budgetData.currentSpending)}
                          </div>
                        </div>

                        {/* Remaining */}
                        <div className={`${budgetData.remainingBudget < 0 ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-200'} border rounded-lg p-4`}>
                          <div className="text-xs text-gray-600 mb-1">Remaining</div>
                          <div className={`text-2xl font-bold ${budgetData.remainingBudget < 0 ? 'text-red-600' : 'text-gray-900'}`}>
                            {formatCurrency(budgetData.remainingBudget)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="mt-6 pt-6 border-t border-gray-200 space-y-2">
                      <Button
                        className="w-full bg-purple-100 hover:bg-purple-200 text-purple-700 border-none"
                        variant="outline"
                        onClick={() => {
                          const budgetValue = parseFloat(backendBudget?.totalAmount || backendBudget?.amount || 0);
                          setCurrentBudget(budgetValue);
                          setShowBudgetModal(true);
                        }}
                      >
                        Adjust Budget
                      </Button>
                      {backendBudget && backendBudget.id && (
                        <Button
                          className="w-full bg-red-50 hover:bg-red-100 text-red-700 border-red-200"
                          variant="outline"
                          onClick={() => setShowDeleteModal(true)}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete Budget
                        </Button>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center py-8 space-y-4">
                    <AlertCircle className="h-12 w-12 text-gray-400" />
                    <p className="text-sm text-gray-500 text-center">No budget set</p>
                    <p className="text-xs text-gray-400 text-center">Set up your budget to start tracking</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* AI Financial Coach Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="h-full"
          >
            <Card className="bg-white border border-gray-200 shadow-sm rounded-xl h-full flex flex-col">
              <CardHeader className="pb-4 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg font-semibold text-gray-900">AI Financial Coach</CardTitle>
                    <p className="text-xs text-gray-500 mt-1">Real-time insights & optimization</p>
                  </div>
                  <Sparkles className="h-5 w-5 text-purple-600" />
                </div>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col overflow-y-auto p-4">
                {insightsLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
                  </div>
                ) : aiInsights && aiInsights.length > 0 ? (
                  <div className="space-y-4">
                    {aiInsights.map((insight, index) => (
                      <motion.div
                        key={insight.id || index}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow relative"
                      >
                        {/* New Badge */}
                        {insight.badge && (
                          <Badge className="absolute top-3 right-3 bg-blue-100 text-blue-700 text-xs font-medium border-none">
                            {insight.badge}
                          </Badge>
                        )}
                        
                        {/* Title */}
                        <h4 className="text-sm font-semibold text-gray-900 mb-2 pr-16">
                          {insight.title}
                        </h4>
                        
                        {/* Message */}
                        <p className="text-sm text-gray-600 mb-3 leading-relaxed">
                          {insight.message}
                        </p>
                        
                        {/* Impact */}
                        <div className="mb-3">
                          <p className="text-xs font-medium text-gray-700">
                            {insight.impact}
                          </p>
                        </div>
                        
                        {/* Action Buttons */}
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1.5 h-auto flex items-center gap-1"
                            onClick={() => {
                              if (insight.id === 'delivery-trend') {
                                toast.success('Budget rebalancing suggestion noted');
                              } else if (insight.id === 'grocery-savings') {
                                toast.success('Routing to investment portfolio');
                              } else if (insight.id === 'payday-preview') {
                                setIsSummaryModalOpen(true);
                              } else {
                                toast.info('Action applied');
                              }
                            }}
                          >
                            {insight.primaryAction}
                            <ArrowRight className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs px-3 py-1.5 h-auto border-gray-300 text-gray-700 hover:bg-gray-50"
                            onClick={() => {
                              if (insight.secondaryAction === 'Dismiss') {
                                setAiInsights(prev => prev.filter(i => i.id !== insight.id));
                                toast.success('Insight dismissed');
                              } else {
                                toast.info('Impact details shown');
                              }
                            }}
                          >
                            {insight.secondaryAction}
                          </Button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                    <Sparkles className="h-12 w-12 mb-4 opacity-50" />
                    <p className="text-sm">No insights available yet</p>
                    <p className="text-xs mt-1">Insights will appear as we analyze your spending patterns</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Budget Breakdown and Monthly Insights Row - removed per design */}
        {false && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Budget Breakdown Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="h-full"
          >
            <Card className="bg-white border border-gray-200 shadow-sm rounded-xl h-full flex flex-col">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-semibold text-gray-900">Budget</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 flex-1 flex flex-col">
                {/* Smart Budget Section - Show backend budget or 0 */}
                <div>
                  <div className="text-sm text-gray-600 mb-2">Smart Budget</div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-700">Monthly</span>
                    <span className="text-2xl font-bold text-gray-900">
                      {formatCurrency(
                        parseFloat(backendBudget?.totalAmount || backendBudget?.amount || 0) || 
                        userBudgetSettings?.monthlyBudget || 
                        0
                      )}
                    </span>
                  </div>
                </div>

                {/* Flex Spend Section - Only show when backend budget exists */}
                {backendBudget && (backendBudget.totalAmount || backendBudget.amount) && (
                  <div className="mt-auto">
                    <div className="text-sm text-gray-600 mb-3">Flex Spend</div>
                    
                    {/* Get values directly from backend - ensure they match */}
                    {(() => {
                      // Use direct fields from backendSummary (totalSpent, remaining) or nested (budget.totalSpent, budget.remaining)
                      const totalSpent = backendSummary?.totalSpent || backendSummary?.budget?.totalSpent || 0;
                      const budgetAmount = parseFloat(backendBudget.totalAmount || backendBudget.amount || 0);
                      const remaining = backendSummary?.remaining || backendSummary?.budget?.remaining || (budgetAmount - totalSpent);
                      const percentage = budgetAmount > 0 ? Math.min((totalSpent / budgetAmount) * 100, 100) : 0;
                      
                      return (
                        <>
                          {/* Progress bar */}
                          <div className="relative w-full h-8 bg-gray-100 rounded-lg overflow-hidden">
                            <div
                              className="absolute left-0 top-0 h-full bg-teal-400 transition-all duration-500"
                              style={{ width: `${percentage}%` }}
                            />
                            <div className="absolute inset-0 flex items-center justify-between px-3 text-xs font-medium text-gray-700">
                              <span>Lifestyle</span>
                              <span>Savings</span>
                            </div>
                          </div>
                          {/* Labels below progress bar - Show actual amounts from backend */}
                          <div className="flex items-center justify-between mt-2 text-xs text-gray-600">
                            <span className="font-medium">{formatCurrency(totalSpent)} Lifestyle</span>
                            <span className="font-medium">{formatCurrency(remaining)} Savings</span>
                          </div>
                          {/* Text below - Show same values as above */}
                          <div className="mt-3 text-sm text-gray-600">
                            You have spent {formatCurrency(totalSpent)} of your {formatCurrency(budgetAmount)} budget for this month
                            {backendSummary?.period && ` (${backendSummary.period})`}
                          </div>
                        </>
                      );
                    })()}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Monthly Insights Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="h-full"
          >
            <Card className="bg-white border border-gray-200 shadow-sm rounded-xl h-full flex flex-col">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-semibold text-gray-900">Monthly Insights</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col">
                {monthlyInsights && monthlyInsights.bars ? (
                  <>
                    <div className="h-48 flex items-end justify-between gap-6 px-4 flex-1">
                      {monthlyInsights.bars.map((entry, index) => {
                        const maxAmount = Math.max(...monthlyInsights.bars.map(e => e.amount));
                        const height = maxAmount > 0 ? (entry.amount / maxAmount) * 140 : 0;
                        return (
                          <div key={entry.name} className="flex flex-col items-center gap-3 flex-1 min-w-0">
                            {/* Amount label above bar */}
                            <div className="text-xs font-semibold text-gray-700 text-center whitespace-nowrap">
                              {formatCurrency(entry.amount)}
                            </div>
                            {/* Bar */}
                            <motion.div
                              className="w-full max-w-12 bg-gradient-to-t from-purple-600 to-purple-400 rounded-t-xl relative shadow-lg transition-all duration-300 ease-out hover:from-purple-700 hover:to-purple-500 hover:shadow-xl hover:scale-105 cursor-pointer"
                              initial={{ height: 0 }}
                              animate={{ height: height }}
                              transition={{ duration: 0.8, delay: index * 0.1 }}
                              style={{ height: `${height}px`, minHeight: '8px' }}
                              whileHover={{ scale: 1.05 }}
                            />
                            {/* Label below bar */}
                            <div className="text-xs text-gray-600 font-medium text-center whitespace-nowrap">
                              {entry.name}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-4 text-sm text-gray-600 pt-2">
                      {monthlyInsights.spendingChange > 0 ? (
                        <span>You spent <span className="font-semibold text-red-600">{Math.abs(monthlyInsights.spendingChange)}%</span> more than last month</span>
                      ) : monthlyInsights.spendingChange < 0 ? (
                        <span>You spent <span className="font-semibold text-green-600">{Math.abs(monthlyInsights.spendingChange)}%</span> less than last month</span>
                      ) : (
                        <span>Your spending is the same as last month</span>
                      )}
                    </div>
                  </>
                ) : (
                  // Fallback skeleton using default insights state
                  <div className="h-48 flex items-end justify-between gap-6 px-4 flex-1">
                    {monthlyInsights?.bars?.map((entry, index) => (
                      <div key={index} className="flex flex-col items-center gap-3 flex-1 min-w-0">
                        <div className="text-xs font-semibold text-gray-700 text-center whitespace-nowrap">
                          {formatCurrency(entry.amount || 0)}
                        </div>
                        <motion.div
                          className="w-full max-w-12 bg-gradient-to-t from-purple-200 to-purple-100 rounded-t-xl relative"
                          initial={{ height: 0 }}
                          animate={{ height: 8 }}
                          transition={{ duration: 0.5, delay: index * 0.05 }}
                          style={{ height: '8px' }}
                        />
                        <div className="text-xs text-gray-600 font-medium text-center whitespace-nowrap">
                          {entry.name}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>
        )}

        {/* Spending Categories Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
        >
          <Card className="bg-white border border-gray-200 shadow-sm rounded-xl">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold text-gray-900">Spending Categories</CardTitle>
                <div className="flex items-center gap-2">
                  <Badge className="bg-gray-100 hover:!bg-gray-100 text-gray-600 border-gray-200 text-xs px-2 py-1 flex items-center gap-1 hover:scale-105 transition-transform duration-200 cursor-default">
                    <Diamond className="h-3 w-3" />
                    Auto-categorized
                  </Badge>
                  <Button
                    onClick={() => setIsCategoryModalOpen(true)}
                    className="bg-purple-600 hover:bg-purple-700 text-white text-sm px-3 py-1 h-8"
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add Category
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {/* Category Breakdown Section */}
              {categoryBreakdown.length > 0 && (
                <div className="space-y-3 mb-6">
                  {categoryBreakdown.map((category, index) => {
                    const categoryColor = getCategoryColor(index);
                    // Determine status based on percentage
                    let statusLabel = 'healthy';
                    let statusColor = 'bg-blue-100 hover:!bg-blue-100 text-blue-700 border-blue-200';
                    if (category.percentage >= 90) {
                      statusLabel = 'warning';
                      statusColor = 'bg-orange-100 hover:!bg-orange-100 text-orange-700 border-orange-200';
                    }
                    return (
                      <motion.div
                        key={category.name}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow relative group"
                      >
                        <div className="flex items-center gap-4">
                          {/* Left: Icon */}
                          <div 
                            className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0"
                            style={{ backgroundColor: `${categoryColor}20` }}
                          >
                            <DollarSign 
                              className="h-6 w-6" 
                              style={{ color: categoryColor }}
                            />
                          </div>

                          {/* Middle: Category Details and Progress */}
                          <div className="flex-1 min-w-0">
                            {/* Category Name and Status Badge */}
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <h4 className="font-semibold text-gray-900 text-sm">
                                {formatCategoryName(category.name)}
                              </h4>
                              <Badge className={`text-xs px-2 py-0.5 border ${statusColor} capitalize hover:scale-105 transition-transform duration-200 cursor-default`}>
                                {statusLabel}
                              </Badge>
                            </div>

                            {/* Transaction Count Text */}
                            <p className="text-xs mb-2 text-gray-600">
                              {category.transactionCount} transaction{category.transactionCount !== 1 ? 's' : ''}
                            </p>

                            {/* Progress Bar */}
                            <div className="w-full">
                              <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                                <div
                                  className="h-2.5 rounded-full transition-all duration-500"
                                  style={{ 
                                    width: `${Math.min(category.percentage, 100)}%`,
                                    backgroundColor: categoryColor
                                  }}
                                />
                              </div>
                            </div>
                          </div>

                          {/* Right: Amounts and Percentage */}
                          <div className="text-right flex-shrink-0 min-w-[100px]">
                            <div className="text-sm font-bold text-gray-900 mb-1">
                              {formatCurrency(category.amount)}
                            </div>
                            <div className="text-xs text-gray-600">
                              {category.percentage.toFixed(1)}% of total
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                  {categoryBreakdown.length >= 10 && (
                    <div className="text-center pt-2">
                      <p className="text-xs text-gray-500">Showing top 10 spending categories</p>
                    </div>
                  )}
                </div>
              )}

              {/* Bills Section */}
              {(() => {
                // Calculate current month bills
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

                if (currentMonthBills.length > 0) {
                  // Calculate total bills amount
                  const totalBillsAmount = currentMonthBills.reduce((sum, bill) => {
                    const amount = parseFloat(bill.amount) || 0;
                    return sum + Math.abs(amount);
                  }, 0);

                  // Find index for bills color (use last category index + 1, or 0 if no categories)
                  const billsColorIndex = categoryBreakdown.length > 0 ? categoryBreakdown.length : 0;
                  const billsColor = getCategoryColor(billsColorIndex);
                  const billsPercentage = 100; // Bills are always 100% shown

                  return (
                    <div className={`${categoryBreakdown.length > 0 ? 'pt-4 border-t border-gray-200' : ''} mb-6`}>
                      <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.1 }}
                        className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow relative group"
                      >
                        <div className="flex items-center gap-4">
                          {/* Left: Icon */}
                          <div 
                            className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0"
                            style={{ backgroundColor: `${billsColor}20` }}
                          >
                            <CreditCard 
                              className="h-6 w-6" 
                              style={{ color: billsColor }}
                            />
                          </div>

                          {/* Middle: Category Details and Progress */}
                          <div className="flex-1 min-w-0">
                            {/* Category Name and Status Badge */}
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <h4 className="font-semibold text-gray-900 text-sm">
                                Bills
                              </h4>
                              <Badge className="bg-purple-100 hover:!bg-purple-100 text-purple-700 border-purple-200 text-xs px-2 py-0.5 capitalize hover:scale-105 transition-transform duration-200 cursor-default">
                                Active
                              </Badge>
                            </div>

                            {/* Bill Count Text */}
                            <p className="text-xs mb-2 text-gray-600">
                              {currentMonthBills.length} bill{currentMonthBills.length !== 1 ? 's' : ''}
                            </p>

                            {/* Progress Bar */}
                            <div className="w-full">
                              <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                                <div
                                  className="h-2.5 rounded-full transition-all duration-500"
                                  style={{ 
                                    width: '100%',
                                    backgroundColor: billsColor
                                  }}
                                />
                              </div>
                            </div>
                          </div>

                          {/* Right: Amounts and Percentage */}
                          <div className="text-right flex-shrink-0 min-w-[100px]">
                            <div className="text-sm font-bold text-gray-900 mb-1">
                              {formatCurrency(totalBillsAmount)}
                            </div>
                            <div className="text-xs text-gray-600">
                              {billsPercentage}% of total
                            </div>
                          </div>
                        </div>

                        {/* Bill details - shown below the main card */}
                        <div className="mt-3 pt-3 border-t border-gray-200">
                          <div className="space-y-2">
                            {currentMonthBills.map((bill, billIndex) => {
                              const dueDate = bill.dueDate || bill.date || bill.createdAt;
                              const formattedDate = dueDate ? new Date(dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'N/A';
                              const isPaid = bill.status === 'paid' || bill.is_paid || bill.isPaid;
                              return (
                                <div key={bill.id || billIndex} className="flex items-center justify-between text-xs pl-3">
                                  <div className="flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-gray-400" />
                                    <span className="text-gray-700">{bill.name || bill.vendor || 'Bill'}</span>
                                    {isPaid && (
                                      <span className="px-1.5 py-0.5 bg-green-100 text-green-700 rounded text-xs">Paid</span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-3">
                                    <div className="flex items-center gap-1 text-gray-500">
                                      <Calendar className="w-3 h-3" />
                                      <span>{formattedDate}</span>
                                    </div>
                                    <span className="font-medium text-gray-900">
                                      {formatCurrency(parseFloat(bill.amount) || 0)}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </motion.div>
                    </div>
                  );
                }
                return null;
              })()}

              {/* Budgeted Categories Section */}
              {smartCategories.length > 0 && (
                <div className={`space-y-3 ${categoryBreakdown.length > 0 || bills?.length > 0 ? 'pt-4 border-t border-gray-200' : ''}`}>
                  {smartCategories.map((category, index) => {
                    const tracking = trackCategorySpending(category.name);
                    const percentage = category.budget > 0 ? (tracking.spent / category.budget) * 100 : 0;
                    const status = getCategoryStatus(percentage, tracking.spent, category.budget);
                    const trend = getCategoryTrend(category.name, tracking.spent);
                    const IconComponent = category.icon || DollarSign;
                    const categoryColor = getCategoryColor(index);

                    return (
                      <motion.div
                        key={category.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow relative group"
                      >
                        <div className="flex items-center gap-4">
                          {/* Left: Icon */}
                          <div 
                            className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0"
                            style={{ backgroundColor: `${categoryColor}20` }}
                          >
                            <IconComponent 
                              className="h-6 w-6" 
                              style={{ color: categoryColor }}
                            />
                          </div>

                          {/* Middle: Category Details and Progress */}
                          <div className="flex-1 min-w-0">
                            {/* Category Name and Status Badge */}
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <h4 className="font-semibold text-gray-900 text-sm">
                                {category.name}
                              </h4>
                              <Badge className={`text-xs px-2 py-0.5 border ${status.color} capitalize hover:scale-105 transition-transform duration-200 cursor-default`}>
                                {status.label}
                              </Badge>
                            </div>

                            {/* Trend Text */}
                            <p className={`text-xs mb-2 ${
                              trend.change > 0 ? 'text-red-600' : 
                              trend.change < 0 ? 'text-green-600' : 
                              'text-gray-600'
                            }`}>
                              {trend.text}
                            </p>

                            {/* Progress Bar */}
                            <div className="w-full">
                              <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                                <div
                                  className="h-2.5 rounded-full transition-all duration-500"
                                  style={{ 
                                    width: `${Math.min(percentage, 100)}%`,
                                    backgroundColor: categoryColor
                                  }}
                                />
                              </div>
                            </div>
                          </div>

                          {/* Right: Amounts and Percentage */}
                          <div className="text-right flex-shrink-0 min-w-[100px]">
                            <div className="text-sm font-bold text-gray-900 mb-1">
                              {formatCurrency(tracking.spent)}/{formatCurrency(category.budget)}
                            </div>
                            <div className="text-xs text-gray-600">
                              {Math.round(percentage)}% used
                            </div>
                          </div>

                          {/* Hover Actions */}
                          <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                            <button
                              onClick={() => {
                                setEditingCategory(category);
                                setIsCategoryModalOpen(true);
                              }}
                              className="p-1.5 bg-white border border-gray-300 rounded hover:bg-gray-50 text-gray-600 hover:text-gray-900 transition-colors"
                              title="Edit Category"
                            >
                              <Edit className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                const categoryId = category._backendData?.id || category.id;
                                if (!categoryId || categoryId === 'undefined' || categoryId === 'null') {
                                  toast.error('Category ID is missing. Cannot delete category.');
                                  return;
                                }
                                setCategoryToDelete(categoryId);
                                setCategoryToDeleteType('smart');
                                setIsDeleteModalOpen(true);
                              }}
                              className="p-1.5 bg-white border border-gray-300 rounded hover:bg-red-50 text-gray-600 hover:text-red-600 transition-colors"
                              title="Delete Category"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              {/* Empty state - only show if no data at all */}
              {categoryBreakdown.length === 0 && smartCategories.length === 0 && (!bills || bills.length === 0) && (
                <div className="text-center py-8">
                  <div className="bg-purple-100 rounded-full p-4 w-16 h-16 mx-auto mb-3 flex items-center justify-center">
                    <DollarSign className="h-8 w-8 text-purple-600" />
                  </div>
                  <p className="text-gray-600 mb-2">No spending categories set up yet</p>
                  <p className="text-sm text-gray-500 mb-4">
                    We'll analyze your transactions and suggest budgets for your most frequent purchases
                  </p>
                  <Button
                    onClick={() => setIsCategoryModalOpen(true)}
                    className="bg-purple-600 hover:bg-purple-700 text-white"
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add Your First Category
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Envelope Budgeting Section - Income → Expenses → Bills → Savings */}
        {incomeAllocation && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55 }}
          >
            <Card className="bg-white border border-gray-200 shadow-sm rounded-xl">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold text-gray-900">Envelope Budgeting</CardTitle>
                  <Button
                    onClick={() => setIsDiscretionaryModalOpen(true)}
                    className="bg-purple-600 hover:bg-purple-700 text-white text-sm px-3 py-1 h-8"
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add Envelope
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {/* Discretionary Envelopes */}
                {discretionaryCategories.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {discretionaryCategories.map((category) => {
                      const tracking = trackDiscretionarySpending(category.name);
                      const IconComponent = category.icon || DollarSign;
                      const alertType = (tracking.percentage || 0) >= 100 ? 'error' : (tracking.percentage || 0) >= 80 ? 'warning' : 'info';

                      return (
                        <motion.div
                          key={category.id}
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="relative"
                        >
                          <Card className={`border-2 transition-all ${alertType === 'error' ? 'border-red-400 bg-red-50' :
                              alertType === 'warning' ? 'border-yellow-400 bg-yellow-50' :
                                'border-gray-200 hover:border-purple-300'
                            }`}>
                            <CardContent className="p-4">
                              {/* Header */}
                              <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                  <div className={`p-2 rounded-lg ${alertType === 'error' ? 'bg-red-100' :
                                      alertType === 'warning' ? 'bg-yellow-100' :
                                        'bg-purple-100'
                                    }`}>
                                    <IconComponent className={`h-5 w-5 ${alertType === 'error' ? 'text-red-600' :
                                        alertType === 'warning' ? 'text-yellow-600' :
                                          'text-purple-600'
                                      }`} />
                                  </div>
                                  <div>
                                    <div className="font-semibold text-gray-900 text-sm">
                                      {category.name}
                                    </div>
                                    <div className="text-xs text-gray-500">
                                      {tracking.count} transactions
                                    </div>
                                  </div>
                                </div>
                                <button
                                  onClick={() => handleDeleteDiscretionaryCategory(category.id)}
                                  className="text-gray-400 hover:text-red-500 transition-colors"
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              </div>

                              {/* Alert Badge */}
                              {(tracking.percentage || 0) >= 80 && (
                                <div className={`mb-3 px-2 py-1 rounded text-xs font-medium ${alertType === 'error' ? 'bg-red-100 text-red-700' :
                                    'bg-yellow-100 text-yellow-700'
                                  }`}>
                                  {(tracking.percentage || 0) >= 100 ? 'Budget exceeded!' : 'Budget getting low'}
                                </div>
                              )}

                              {/* Budget Info */}
                              <div className="space-y-2">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="text-gray-600">Spent</span>
                                  <span className="font-semibold text-gray-900">
                                    {formatCurrency(tracking.spent)}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between text-xs">
                                  <span className="text-gray-600">Budget</span>
                                  <span className="font-semibold text-gray-900">
                                    {formatCurrency(category.budget)}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between text-xs">
                                  <span className="text-gray-600">Remaining</span>
                                  <span className={`font-semibold ${tracking.remaining <= 0 ? 'text-red-600' : 'text-green-600'
                                    }`}>
                                    {formatCurrency(tracking.remaining)}
                                  </span>
                                </div>
                              </div>

                              {/* Progress Bar */}
                              <div className="mt-3">
                                <div className="w-full bg-gray-100 rounded-full h-2">
                                  <div
                                    className={`h-2 rounded-full transition-all duration-500 ${(tracking.percentage || 0) >= 100 ? 'bg-red-500' :
                                        (tracking.percentage || 0) >= 80 ? 'bg-yellow-500' :
                                          'bg-purple-500'
                                      }`}
                                    style={{ width: `${Math.min(tracking.percentage || 0, 100)}%` }}
                                  />
                                </div>
                                <div className="text-xs text-gray-500 mt-1 text-center">
                                  {(tracking.percentage || 0).toFixed(0)}% used
                                </div>
                              </div>

                              {/* Edit Budget Button */}
                              <Button
                                onClick={() => {
                                  setEditingDiscretionary(category);
                                  setIsDiscretionaryModalOpen(true);
                                }}
                                className="w-full mt-3 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs py-1 h-7"
                                variant="outline"
                              >
                                <Edit className="h-3 w-3 mr-1" />
                                Edit Budget
                              </Button>
                            </CardContent>
                          </Card>
                        </motion.div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="bg-purple-100 rounded-full p-4 w-16 h-16 mx-auto mb-3 flex items-center justify-center">
                      <DollarSign className="h-8 w-8 text-purple-600" />
                    </div>
                    <p className="text-gray-600 mb-2">No discretionary categories set up yet</p>
                    <p className="text-sm text-gray-500 mb-4">
                      Break down your discretionary budget into spending categories
                    </p>
                    <Button
                      onClick={() => setIsDiscretionaryModalOpen(true)}
                      className="bg-purple-600 hover:bg-purple-700 text-white"
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add Your First Envelope
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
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
                          <div className="grid grid-cols-3 gap-2 text-xs">
                            <div>
                              <div className="text-gray-500">Transactions</div>
                              <div className="font-semibold text-gray-900">{compareData.period1.transactionCount}</div>
                            </div>
                            <div>
                              <div className="text-gray-500">Receipts</div>
                              <div className="font-semibold text-gray-900">{compareData.period1.receiptCount}</div>
                            </div>
                            <div>
                              <div className="text-gray-500">Bills</div>
                              <div className="font-semibold text-gray-900">{compareData.period1.billCount}</div>
                            </div>
                          </div>
                          <div className="pt-2 border-t border-gray-200">
                            <div className="text-xs text-gray-500 mb-2">Breakdown</div>
                            <div className="space-y-1 text-xs">
                              <div className="flex justify-between">
                                <span className="text-gray-600">Transactions</span>
                                <span className="font-medium">{formatCurrency(compareData.period1.breakdown.transactions)}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Receipts</span>
                                <span className="font-medium">{formatCurrency(compareData.period1.breakdown.receipts)}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Bills</span>
                                <span className="font-medium">{formatCurrency(compareData.period1.breakdown.bills)}</span>
                              </div>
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
                          <div className="grid grid-cols-3 gap-2 text-xs">
                            <div>
                              <div className="text-gray-500">Transactions</div>
                              <div className="font-semibold text-gray-900">{compareData.period2.transactionCount}</div>
                            </div>
                            <div>
                              <div className="text-gray-500">Receipts</div>
                              <div className="font-semibold text-gray-900">{compareData.period2.receiptCount}</div>
                            </div>
                            <div>
                              <div className="text-gray-500">Bills</div>
                              <div className="font-semibold text-gray-900">{compareData.period2.billCount}</div>
                            </div>
                          </div>
                          <div className="pt-2 border-t border-gray-200">
                            <div className="text-xs text-gray-500 mb-2">Breakdown</div>
                            <div className="space-y-1 text-xs">
                              <div className="flex justify-between">
                                <span className="text-gray-600">Transactions</span>
                                <span className="font-medium">{formatCurrency(compareData.period2.breakdown.transactions)}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Receipts</span>
                                <span className="font-medium">{formatCurrency(compareData.period2.breakdown.receipts)}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Bills</span>
                                <span className="font-medium">{formatCurrency(compareData.period2.breakdown.bills)}</span>
                              </div>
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
            className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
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
                        value={editingCategory.budget}
                        onChange={(e) => setEditingCategory({ ...editingCategory, budget: parseFloat(e.target.value) || 0 })}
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
                      console.log('💾 Saving category update:', { editingCategory, categoryId });
                      
                      if (!categoryId) {
                        toast.error('Category ID is missing. Cannot update category.');
                        return;
                      }
                      
                      const result = await handleUpdateCategory(categoryId, editingCategory.budget);
                      if (result?.success) {
                        setIsCategoryModalOpen(false);
                        setEditingCategory(null);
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

                    {/* Budget Period Dates */}
                    {(backendSummary.startDate || backendSummary.endDate) && (
                      <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                        <div className="text-sm font-medium text-gray-700 mb-2">Budget Period</div>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <div className="text-gray-600">Start Date</div>
                            <div className="font-semibold text-gray-900">
                              {backendSummary.startDate
                                ? new Date(backendSummary.startDate).toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric'
                                  })
                                : 'N/A'}
                            </div>
                          </div>
                          <div>
                            <div className="text-gray-600">End Date</div>
                            <div className="font-semibold text-gray-900">
                              {backendSummary.endDate
                                ? new Date(backendSummary.endDate).toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric'
                                  })
                                : 'N/A'}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Spending by Category - from GET /api/budgets/{userId}/spending-by-category */}
                    {backendSpending?.categories && backendSpending.categories.length > 0 ? (
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">Spending by Category</h3>
                        {backendSpending.totalSpent !== undefined && (
                          <div className="mb-4 p-3 bg-purple-50 rounded-lg border border-purple-200">
                            <div className="text-sm text-gray-600 mb-1">Total Spent This Period</div>
                            <div className="text-2xl font-bold text-purple-700">
                              {formatCurrency(parseFloat(backendSpending.totalSpent || 0))}
                            </div>
                          </div>
                        )}
                        <div className="space-y-3">
                          {backendSpending.categories.map((category, index) => {
                            const spent = parseFloat(category.spentAmount || category.spent || 0);
                            const budget = parseFloat(category.budgetAmount || category.budget || 0);
                            const remaining = budget - spent;
                            const percentageUsed = budget > 0 ? (spent / budget) * 100 : 0;
                            
                            return (
                              <div key={category.id || category.categoryId || index} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                                <div className="flex items-center justify-between mb-2">
                                  <span className="font-semibold text-gray-900">{category.name || category.categoryName || `Category ${index + 1}`}</span>
                                  <span className="text-sm font-medium text-gray-700">
                                    {percentageUsed.toFixed(1)}% used
                                  </span>
                                </div>
                                <div className="grid grid-cols-3 gap-4 text-sm mb-2">
                                  <div>
                                    <div className="text-gray-600">Budget</div>
                                    <div className="font-semibold text-gray-900">
                                      {formatCurrency(budget)}
                                    </div>
                                  </div>
                                  <div>
                                    <div className="text-gray-600">Spent</div>
                                    <div className="font-semibold text-gray-900">
                                      {formatCurrency(spent)}
                                    </div>
                                  </div>
                                  <div>
                                    <div className="text-gray-600">Remaining</div>
                                    <div className={`font-semibold ${
                                      remaining < 0 ? 'text-red-600' : 'text-green-600'
                                    }`}>
                                      {formatCurrency(remaining)}
                                    </div>
                                  </div>
                                </div>
                                {category.transactionCount !== undefined && (
                                  <div className="text-xs text-gray-500 mb-2">
                                    {category.transactionCount} {category.transactionCount === 1 ? 'transaction' : 'transactions'}
                                  </div>
                                )}
                                <div className="w-full bg-gray-200 rounded-full h-2">
                                  <div
                                    className={`h-2 rounded-full transition-all ${
                                      percentageUsed >= 100
                                        ? 'bg-red-500'
                                        : percentageUsed >= 80
                                        ? 'bg-yellow-500'
                                        : 'bg-purple-500'
                                    }`}
                                    style={{ width: `${Math.min(percentageUsed, 100)}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : backendSummary?.categories && backendSummary.categories.length > 0 ? (
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">Category Breakdown</h3>
                        <div className="space-y-3">
                          {backendSummary.categories.map((category, index) => (
                            <div key={index} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-semibold text-gray-900">{category.name || `Category ${index + 1}`}</span>
                                <span className="text-sm font-medium text-gray-700">
                                  {category.percentageUsed?.toFixed(1) || 0}% used
                                </span>
                              </div>
                              <div className="grid grid-cols-3 gap-4 text-sm mb-2">
                                <div>
                                  <div className="text-gray-600">Budget</div>
                                  <div className="font-semibold text-gray-900">
                                    {formatCurrency(parseFloat(category.budgetAmount || category.budget || 0))}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-gray-600">Spent</div>
                                  <div className="font-semibold text-gray-900">
                                    {formatCurrency(parseFloat(category.spent || category.spentAmount || 0))}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-gray-600">Remaining</div>
                                  <div className={`font-semibold ${
                                    (parseFloat(category.remaining || 0)) < 0 ? 'text-red-600' : 'text-green-600'
                                  }`}>
                                    {formatCurrency(parseFloat(category.remaining || 0))}
                                  </div>
                                </div>
                              </div>
                              <div className="w-full bg-gray-200 rounded-full h-2">
                                <div
                                  className={`h-2 rounded-full transition-all ${
                                    (category.percentageUsed || 0) >= 100
                                      ? 'bg-red-500'
                                      : (category.percentageUsed || 0) >= 80
                                      ? 'bg-yellow-500'
                                      : 'bg-purple-500'
                                  }`}
                                  style={{ width: `${Math.min(category.percentageUsed || 0, 100)}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-8 bg-gray-50 rounded-lg border border-gray-200">
                        <DollarSign className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                        <p className="text-sm text-gray-600">No spending data available</p>
                        <p className="text-xs text-gray-500 mt-1">Add categories to track spending by category</p>
                      </div>
                    )}
                    
                    {/* Spending Period Dates from spending-by-category endpoint */}
                    {backendSpending?.periodStart || backendSpending?.periodEnd ? (
                      <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                        <div className="text-sm font-medium text-gray-700 mb-2">Spending Period</div>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <div className="text-gray-600">Period Start</div>
                            <div className="font-semibold text-gray-900">
                              {backendSpending.periodStart
                                ? new Date(backendSpending.periodStart).toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric'
                                  })
                                : 'N/A'}
                            </div>
                          </div>
                          <div>
                            <div className="text-gray-600">Period End</div>
                            <div className="font-semibold text-gray-900">
                              {backendSpending.periodEnd
                                ? new Date(backendSpending.periodEnd).toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric'
                                  })
                                : 'N/A'}
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : null}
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

        {/* Floating Chat Button */}
        <FloatingChatButton />
      </div>
    </div>
  );
}