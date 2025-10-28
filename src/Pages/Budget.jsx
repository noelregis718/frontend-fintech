import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  ArrowLeft,
  AlertCircle,
  Loader2,
  Map,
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
  ChevronDown
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { useAuth } from '../services/auth/AuthContext';
import { useFinancialDataContext } from '../contexts/FinancialDataContext';
import { useGoals } from '../hooks/useGoals';
import { useBills } from '../hooks/useBills';
import FloatingChatButton from '../components/chat/FloatingChatButton';
import BudgetAdjustmentModal from '../components/budget/BudgetAdjustmentModal';
import { createPortal } from 'react-dom';

// Helper function for currency formatting
const formatCurrencyHelper = (amount) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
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
  const { transactions, transactionsLoading, receipts, receiptsLoading, plaidData, plaidLoading } = useFinancialDataContext();
  const { goals } = useGoals({}, isAuthenticated);
  const { bills, loading: billsLoading } = useBills({}, isAuthenticated);

  // Budget adjustment modal state
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [currentBudget, setCurrentBudget] = useState(0);

  // Handle budget save
  const handleSaveBudget = async (budgetData) => {
    try {
      console.log('Saving budget:', budgetData);
      // Here you would typically make an API call to save the budget
      // For now, we'll just update the local state
      setCurrentBudget(budgetData.amount);
      
      // You could also update the budgetData state here
      // setBudgetData(prev => ({ ...prev, totalBudget: budgetData.amount }));
      
      // Show success message
      console.log('Budget saved successfully!');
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
  
  // Compare modal state
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [selectedPeriod1, setSelectedPeriod1] = useState('thisMonth');
  const [selectedPeriod2, setSelectedPeriod2] = useState('lastMonth');
  const [compareData, setCompareData] = useState(null);
  const [dropdown1Open, setDropdown1Open] = useState(false);
  const [dropdown2Open, setDropdown2Open] = useState(false);
  
  // Smart Category Budgets state
  const [smartCategories, setSmartCategories] = useState([]);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [suggestedCategories, setSuggestedCategories] = useState([]);
  // Inline add-more controls for Smart Category modal
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryBudget, setNewCategoryBudget] = useState('');
  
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

  // Fetch user budget settings from backend/user profile
  useEffect(() => {
    // Reactively derive budget settings from available sources
    if (!isAuthenticated) return;

    try {
      const settings = {
        monthlyBudget: user?.monthly_budget || user?.monthlyBudget || null,
        flexSpendBudget: user?.flex_spend_budget || user?.flexSpendBudget || null
      };

      if (!settings.monthlyBudget && (user?.monthlyIncome ?? 0) > 0) {
        settings.monthlyBudget = user.monthlyIncome;
      }

      if (!settings.monthlyBudget && (plaidData?.totalBalance ?? 0) > 0) {
        settings.monthlyBudget = plaidData.totalBalance;
      }

      if (!settings.flexSpendBudget && settings.monthlyBudget != null) {
        settings.flexSpendBudget = settings.monthlyBudget;
      }

      if (settings.monthlyBudget != null || settings.flexSpendBudget != null) {
        setUserBudgetSettings(settings);
      }
    } catch (e) {
      console.error('Error deriving budget settings:', e);
    }
  }, [isAuthenticated, user, plaidData]);

  // Calculate all budget data reactively whenever dependencies change
  useEffect(() => {
    // Run calculation as soon as we have budget settings, regardless of loading states
    if (userBudgetSettings) {
      calculateBudgetData();
    }
  }, [transactions, receipts, bills, goals, userBudgetSettings, transactionsLoading, receiptsLoading, billsLoading]);

  const calculateBudgetData = () => {
    try {
      setLoading(true);
      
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
      const percentage = (currentSpending / MONTHLY_BUDGET) * 100;

      setBudgetData({
        currentSpending,
        totalBudget: MONTHLY_BUDGET,
        remainingBudget,
        percentage: Math.min(percentage, 100)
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

      // Calculate flex spend data
      const lifestyleSpending = currentSpending;
      const savingsAmount = MONTHLY_BUDGET - currentSpending;
      const flexSpendPercentage = (lifestyleSpending / FLEX_SPEND_BUDGET) * 100;

      setFlexSpendData({
        lifestyle: lifestyleSpending,
        savings: savingsAmount,
        totalBudget: FLEX_SPEND_BUDGET,
        percentage: flexSpendPercentage
      });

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

  // Initialize smart categories with suggested ones
  useEffect(() => {
    if (!transactionsLoading && transactions && transactions.length > 0) {
      const suggestions = detectSmartCategories();
      setSuggestedCategories(suggestions);
      
      // Load saved categories from localStorage or use suggestions
      const savedCategories = localStorage.getItem('smartCategories');
      if (savedCategories) {
        try {
          const parsed = JSON.parse(savedCategories);
          // Restore icon components based on category name
          const categoriesWithIcons = parsed.map(cat => ({
            ...cat,
            icon: getCategoryIcon(cat.name)
          }));
          setSmartCategories(categoriesWithIcons);
        } catch (e) {
          console.error('Error loading saved categories:', e);
        }
      }
    }
  }, [transactions, transactionsLoading]);

  // Save categories to localStorage when they change
  useEffect(() => {
    if (smartCategories.length > 0) {
      // Don't save icon components to localStorage, only save the data
      const categoriesToSave = smartCategories.map(cat => ({
        id: cat.id,
        name: cat.name,
        budget: cat.budget
      }));
      localStorage.setItem('smartCategories', JSON.stringify(categoriesToSave));
    }
  }, [smartCategories]);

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

  // Add new category
  const handleAddCategory = (category) => {
    const newCategory = {
      id: Date.now(),
      name: category.name,
      budget: category.suggestedBudget || 100,
      icon: getCategoryIcon(category.name)
    };
    setSmartCategories([...smartCategories, newCategory]);
  };

  const handleAddCustomCategory = () => {
    const name = (newCategoryName || '').trim();
    const parsedBudget = parseFloat(newCategoryBudget);
    if (!name) return;
    if (smartCategories.some(c => c.name.toLowerCase() === name.toLowerCase())) return;
    const category = { name, suggestedBudget: isNaN(parsedBudget) ? 100 : parsedBudget };
    handleAddCategory(category);
    setNewCategoryName('');
    setNewCategoryBudget('');
  };

  // Update category budget
  const handleUpdateCategory = (id, budget) => {
    setSmartCategories(smartCategories.map(cat => 
      cat.id === id ? { ...cat, budget } : cat
    ));
  };

  // Delete category
  const handleDeleteCategory = (id) => {
    setSmartCategories(smartCategories.filter(cat => cat.id !== id));
  };

  // Get icon for category
  const getCategoryIcon = (name) => {
    const lowerName = name.toLowerCase();
    if (lowerName.includes('starbucks') || lowerName.includes('coffee')) return Coffee;
    if (lowerName.includes('uber') || lowerName.includes('lyft') || lowerName.includes('taxi')) return Car;
    if (lowerName.includes('internet') || lowerName.includes('wifi') || lowerName.includes('verizon') || lowerName.includes('at&t')) return Wifi;
    if (lowerName.includes('amazon') || lowerName.includes('shopping')) return ShoppingBag;
    if (lowerName.includes('restaurant') || lowerName.includes('food')) return Utensils;
    return DollarSign;
  };

  // Calculate income allocation (Income → Expenses → Bills → Savings)
  useEffect(() => {
    if (!plaidLoading && !billsLoading && !transactionsLoading) {
      const monthlyIncome = (user?.monthlyIncome ?? plaidData?.totalBalance ?? 0) || 0;
      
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
  }, [plaidLoading, billsLoading, transactionsLoading, user, plaidData, transactions, receipts]);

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

  // Handle add discretionary category
  const handleAddDiscretionaryCategory = (name, budget) => {
    const newCategory = {
      id: Date.now(),
      name,
      budget: parseFloat(budget) || 0,
      icon: getCategoryIcon(name)
    };
    setDiscretionaryCategories([...discretionaryCategories, newCategory]);
  };

  // Handle update discretionary category
  const handleUpdateDiscretionaryCategory = (id, budget) => {
    setDiscretionaryCategories(discretionaryCategories.map(cat => 
      cat.id === id ? { ...cat, budget: parseFloat(budget) || 0 } : cat
    ));
  };

  // Handle delete discretionary category
  const handleDeleteDiscretionaryCategory = (id) => {
    setDiscretionaryCategories(discretionaryCategories.filter(cat => cat.id !== id));
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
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
  const CircularProgress = ({ percentage, currentAmount, totalAmount }) => {
    const radius = 70;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percentage / 100) * circumference;

    return (
      <div className="relative w-56 h-56 mx-auto">
        <svg className="transform -rotate-90 w-56 h-56">
          {/* Background circle - lighter desaturated blue */}
          <circle
            cx="112"
            cy="112"
            r={radius}
            stroke="#e0e7ff"
            strokeWidth="14"
            fill="none"
          />
          {/* Progress circle - vibrant light blue */}
          <circle
            cx="112"
            cy="112"
            r={radius}
            stroke="#60a5fa"
            strokeWidth="14"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-700 ease-out"
          />
        </svg>
        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="text-4xl font-bold text-gray-900">
            {formatCurrency(currentAmount)}
            </div>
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
                  <Map className="h-10 w-10 text-purple-600" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">Budget</h1>
                  <p className="text-gray-600">Track your spending against budget goals</p>
                </div>
              </div>
              <Button
                onClick={() => setIsCompareModalOpen(true)}
                className="bg-purple-600 hover:bg-purple-700 text-white border-none flex items-center gap-2 px-4 py-2 shadow-md hover:shadow-lg transition-all"
              >
                <TrendingUp className="h-4 w-4" />
                Compare
              </Button>
            </div>
        </motion.div>

        {/* Summary Cards Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Total Saved Card */}
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          whileHover={{ scale: 1.02 }}
          className="cursor-pointer"
          >
            <Card className="bg-white border border-gray-200 shadow-sm rounded-xl transition-all duration-300 hover:shadow-lg hover:border-purple-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm text-gray-600">Total Saved</div>
                  <div className="text-xs text-gray-500">
                    {summaryCards?.activeGoalsCount || 0} active goal{summaryCards?.activeGoalsCount !== 1 ? 's' : ''}
                  </div>
                </div>
                <div className="text-3xl font-bold text-gray-900 mb-1">
                  {formatCurrency(summaryCards.totalSaved)}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Total Target Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.15 }}
            whileHover={{ scale: 1.02 }}
            className="cursor-pointer"
          >
            <Card className="bg-white border border-gray-200 shadow-sm rounded-xl transition-all duration-300 hover:shadow-lg hover:border-purple-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm text-gray-600">Total Target</div>
                  <div className="text-xs text-gray-500">
                    {summaryCards.completionPercentage.toFixed(1)}% complete
                  </div>
                </div>
                <div className="text-3xl font-bold text-gray-900 mb-1">
                  {formatCurrency(summaryCards.totalTarget)}
                </div>
              </CardContent>
            </Card>
          </motion.div>
            
          {/* Monthly Auto-Save Card - always render with defaults */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            whileHover={{ scale: 1.02 }}
            className="cursor-pointer"
          >
            <Card className="bg-white border border-gray-200 shadow-sm rounded-xl transition-all duration-300 hover:shadow-lg hover:border-purple-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm text-gray-600">Monthly Auto-Save</div>
                  <div className="text-xs text-purple-600 font-medium">AI optimized</div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-3xl font-bold text-gray-900">
                    {formatCurrency(summaryCards?.monthlyAutoSave || 0)}
                  </div>
                  {/* Progress bar extending to end */}
                  <div className="flex-1">
                    <div className="w-full bg-gray-100 rounded-full h-2">
                      <div
                        className="h-2 rounded-full bg-gradient-to-r from-blue-400 to-green-400 transition-all duration-500"
                        style={{ width: `${Math.min(((summaryCards?.monthlyAutoSave || 0)) / 1000 * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                          </div>
              </CardContent>
            </Card>
          </motion.div>
                        </div>
                        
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
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-semibold text-gray-900">Budget</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 flex-1 flex flex-col">
                {/* Circular Progress - Show with default values */}
                <CircularProgress
                  percentage={budgetData.percentage}
                  currentAmount={budgetData.currentSpending}
                  totalAmount={budgetData.totalBudget}
                />
                
                {/* Loading state only when actively loading */}
                {loading && (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
                  </div>
                )}

                {/* Status Indicators - Always show */}
                <div className="flex items-center justify-center gap-3">
                  <Badge variant="outline" className="px-3 py-1 bg-gray-50 text-gray-700 border-gray-200">
                    <ArrowLeft className="h-3 w-3 mr-1 text-blue-500" />
                    Free
                  </Badge>
                  <Badge variant="outline" className="px-3 py-1 bg-gray-50 text-gray-700 border-gray-200">
                    {formatCurrency(budgetData.remainingBudget)}
                  </Badge>
                </div>
                        
                {/* Adjust Budget Button */}
                <div className="mt-auto">
                  <Button 
                    className="w-full bg-purple-100 hover:bg-purple-200 text-purple-700 border-none"
                    variant="outline"
                    onClick={() => setShowBudgetModal(true)}
                  >
                    Adjust Budget
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Spending Trends Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="h-full"
          >
            <Card className="bg-white border border-gray-200 shadow-sm rounded-xl h-full flex flex-col">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-semibold text-gray-900">Spending Trends</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col">
                {spendingTrends && spendingTrends.length > 0 ? (
                  <div className="h-64 flex items-end justify-between gap-6 px-4 flex-1">
                    {spendingTrends.map((entry, index) => {
                      const maxAmount = Math.max(...spendingTrends.map(e => e.amount));
                      const height = maxAmount > 0 ? (entry.amount / maxAmount) * 200 : 0;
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
                ) : (
                  <div className="flex items-center justify-center h-64 text-gray-500">
                    <div className="text-center">
                      <AlertCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>No spending trend data available</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Budget Breakdown and Monthly Insights Row */}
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
                {/* Smart Budget Section - Always render with defaults */}
                <div>
                  <div className="text-sm text-gray-600 mb-2">Smart Budget</div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-700">Monthly</span>
                    <span className="text-2xl font-bold text-gray-900">
                      {formatCurrency(userBudgetSettings?.monthlyBudget || 0)}
                    </span>
                  </div>
                </div>

                {/* Flex Spend Section */}
                {flexSpendData && (
                  <div className="mt-auto">
                    <div className="text-sm text-gray-600 mb-3">Flex Spend</div>
                    {/* Progress bar */}
                    <div className="relative w-full h-8 bg-gray-100 rounded-lg overflow-hidden">
                      <div 
                        className="absolute left-0 top-0 h-full bg-teal-400 transition-all duration-500"
                        style={{ width: `${flexSpendData.percentage}%` }}
                      />
                      <div className="absolute inset-0 flex items-center justify-between px-3 text-xs font-medium text-gray-700">
                        <span>Lifestyle</span>
                        <span>Savings</span>
                      </div>
                    </div>
                    {/* Labels below progress bar */}
                    <div className="flex items-center justify-between mt-2 text-xs text-gray-600">
                      <span>Lifestyle</span>
                      <span>Savings</span>
                    </div>
                    {/* Text below */}
                    <div className="mt-3 text-sm text-gray-600">
                      You have spent {formatCurrency(flexSpendData.lifestyle)} of your {formatCurrency(flexSpendData.totalBudget)} budget for this month
                    </div>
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

        {/* Category Overview Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
        >
          <Card className="bg-white border border-gray-200 shadow-sm rounded-xl">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold text-gray-900">Category Overview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {categoryBreakdown.length > 0 ? (
                <>
                  {categoryBreakdown.map((category, index) => (
                    <div key={category.name} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: getCategoryColor(index) }}
                          />
                          <span className="text-sm font-medium text-gray-900">{formatCategoryName(category.name)}</span>
                        </div>
                        <span className="text-sm font-semibold text-gray-900">
                          {formatCurrency(category.amount)}
                        </span>
                        </div>
                      <div className="flex items-center justify-between text-xs text-gray-600 px-1">
                        <span>{category.transactionCount} transaction{category.transactionCount !== 1 ? 's' : ''}</span>
                        <span>{category.percentage.toFixed(1)}% of total</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-2">
                        <div
                          className="h-2 rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.min(category.percentage, 100)}%`,
                            backgroundColor: getCategoryColor(index)
                          }}
                        />
                      </div>
                    </div>
                  ))}
                  {categoryBreakdown.length >= 10 && (
                    <div className="text-center pt-2">
                      <p className="text-xs text-gray-500">Showing top 10 spending categories</p>
                  </div>
                  )}
                </>
              ) : (
                // Render an empty overview with placeholders (so tile still appears)
                <div className="space-y-2">
                  {[0,1,2,3,4].map((i) => (
                    <div key={i} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full bg-gray-200" />
                          <span className="text-sm font-medium text-gray-400">Category</span>
                        </div>
                        <span className="text-sm font-semibold text-gray-400">$0</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-2">
                        <div className="h-2 rounded-full bg-gray-200" style={{ width: '0%' }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Smart Category Budgets Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card className="bg-white border border-gray-200 shadow-sm rounded-xl">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold text-gray-900">Smart Category Budgets</CardTitle>
                <Button
                  onClick={() => setIsCategoryModalOpen(true)}
                  className="bg-purple-600 hover:bg-purple-700 text-white text-sm px-3 py-1 h-8"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Category
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {smartCategories.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {smartCategories.map((category) => {
                    const tracking = trackCategorySpending(category.name);
                    const percentage = category.budget > 0 ? (tracking.spent / category.budget) * 100 : 0;
                    const alert = getCategoryAlert(category);
                    const IconComponent = category.icon || DollarSign;

                    return (
                      <motion.div
                        key={category.id}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="relative"
                      >
                        <Card className={`border-2 transition-all ${
                          alert?.type === 'error' ? 'border-red-400 bg-red-50' :
                          alert?.type === 'warning' ? 'border-yellow-400 bg-yellow-50' :
                          'border-gray-200 hover:border-purple-300'
                        }`}>
                          <CardContent className="p-4">
                            {/* Header */}
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-2">
                                <div className={`p-2 rounded-lg ${
                                  alert?.type === 'error' ? 'bg-red-100' :
                                  alert?.type === 'warning' ? 'bg-yellow-100' :
                                  'bg-purple-100'
                                }`}>
                                  <IconComponent className={`h-5 w-5 ${
                                    alert?.type === 'error' ? 'text-red-600' :
                                    alert?.type === 'warning' ? 'text-yellow-600' :
                                    'text-purple-600'
                                  }`} />
                                </div>
                                <div>
                                  <div className="font-semibold text-gray-900 text-sm">
                                    {category.name}
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    {tracking.count} purchases
                                  </div>
                                </div>
                              </div>
                              <button
                                onClick={() => handleDeleteCategory(category.id)}
                                className="text-gray-400 hover:text-red-500 transition-colors"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>

                            {/* Alert Badge */}
                            {alert && (
                              <div className={`mb-3 px-2 py-1 rounded text-xs font-medium ${
                                alert.type === 'error' ? 'bg-red-100 text-red-700' :
                                alert.type === 'warning' ? 'bg-yellow-100 text-yellow-700' :
                                'bg-blue-100 text-blue-700'
                              }`}>
                                {alert.message}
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
                                <span className={`font-semibold ${
                                  tracking.remaining <= 0 ? 'text-red-600' : 'text-green-600'
                                }`}>
                                  {formatCurrency(tracking.remaining)}
                                </span>
                              </div>
                            </div>

                            {/* Progress Bar */}
                            <div className="mt-3">
                              <div className="w-full bg-gray-100 rounded-full h-2">
                                <div
                                  className={`h-2 rounded-full transition-all duration-500 ${
                                    percentage >= 100 ? 'bg-red-500' :
                                    percentage >= 80 ? 'bg-yellow-500' :
                                    'bg-purple-500'
                                  }`}
                                  style={{ width: `${Math.min(percentage, 100)}%` }}
                                />
                              </div>
                              <div className="text-xs text-gray-500 mt-1 text-center">
                                {percentage.toFixed(0)}% used
                              </div>
                            </div>

                            {/* Edit Budget Button */}
                            <Button
                              onClick={() => {
                                setEditingCategory(category);
                                setIsCategoryModalOpen(true);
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
                  <p className="text-gray-600 mb-2">No smart categories set up yet</p>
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
                {/* Income Flow Visualization */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                  {/* Monthly Income */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.1 }}
                  >
                    <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200 transition-transform duration-200 transform hover:-translate-y-1 hover:shadow-xl hover:shadow-green-200/60 hover:border-green-300 cursor-pointer">
                      <CardContent className="p-4">
                        <div className="text-xs text-gray-600 mb-1">Monthly Income</div>
                        <div className="text-2xl font-bold text-green-900">
                          {formatCurrency(incomeAllocation.monthlyIncome)}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>

                  {/* Total Expenses */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.15 }}
                  >
                    <Card className="bg-gradient-to-br from-red-50 to-red-100 border-red-200 transition-transform duration-200 transform hover:-translate-y-1 hover:shadow-xl hover:shadow-red-200/60 hover:border-red-300 cursor-pointer">
                      <CardContent className="p-4">
                        <div className="text-xs text-gray-600 mb-1">Total Expenses</div>
                        <div className="text-2xl font-bold text-red-900">
                          {formatCurrency(incomeAllocation.totalExpenses)}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>

                  {/* Total Bills */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.2 }}
                  >
                    <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200 transition-transform duration-200 transform hover:-translate-y-1 hover:shadow-xl hover:shadow-orange-200/60 hover:border-orange-300 cursor-pointer">
                      <CardContent className="p-4">
                        <div className="text-xs text-gray-600 mb-1">Bills</div>
                        <div className="text-2xl font-bold text-orange-900">
                          {formatCurrency(incomeAllocation.totalBills)}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>

                  {/* Savings */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.25 }}
                  >
                    <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200 transition-transform duration-200 transform hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-200/60 hover:border-blue-300 cursor-pointer">
                      <CardContent className="p-4">
                        <div className="text-xs text-gray-600 mb-1">Savings</div>
                        <div className="text-2xl font-bold text-blue-900">
                          {formatCurrency(incomeAllocation.savings)}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                </div>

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
                          <Card className={`border-2 transition-all ${
                            alertType === 'error' ? 'border-red-400 bg-red-50' :
                            alertType === 'warning' ? 'border-yellow-400 bg-yellow-50' :
                            'border-gray-200 hover:border-purple-300'
                          }`}>
                            <CardContent className="p-4">
                              {/* Header */}
                              <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                  <div className={`p-2 rounded-lg ${
                                    alertType === 'error' ? 'bg-red-100' :
                                    alertType === 'warning' ? 'bg-yellow-100' :
                                    'bg-purple-100'
                                  }`}>
                                    <IconComponent className={`h-5 w-5 ${
                                      alertType === 'error' ? 'text-red-600' :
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
                                <div className={`mb-3 px-2 py-1 rounded text-xs font-medium ${
                                  alertType === 'error' ? 'bg-red-100 text-red-700' :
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
                                  <span className={`font-semibold ${
                                    tracking.remaining <= 0 ? 'text-red-600' : 'text-green-600'
                                  }`}>
                                    {formatCurrency(tracking.remaining)}
                                  </span>
                                </div>
                              </div>

                              {/* Progress Bar */}
                              <div className="mt-3">
                                <div className="w-full bg-gray-100 rounded-full h-2">
                                  <div
                                    className={`h-2 rounded-full transition-all duration-500 ${
                                      (tracking.percentage || 0) >= 100 ? 'bg-red-500' :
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

        {/* Category Management Modal */}
        {isCategoryModalOpen && createPortal(
          <div 
            className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60" 
            onClick={() => {
              setIsCategoryModalOpen(false);
              setEditingCategory(null);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={(e) => e.stopPropagation()}
              className="w-[95vw] max-w-2xl bg-white border border-gray-200 rounded-xl shadow-2xl max-h-[90vh] flex flex-col"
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
                  }}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="h-5 w-5 text-gray-500" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="flex-1 overflow-y-auto p-6">
                {!editingCategory && (
                  <>
                    {suggestedCategories.length > 0 ? (
                      <div className="mb-6">
                        <h3 className="text-sm font-semibold text-gray-700 mb-3">Suggestions from your spending:</h3>
                        <div className="grid grid-cols-1 gap-2">
                          {suggestedCategories.map((suggestion) => {
                            const IconComp = getCategoryIcon(suggestion.name);
                            const isAdded = smartCategories.some(c => c.name.toLowerCase() === suggestion.name.toLowerCase());
                            
                            return (
                              <div
                                key={suggestion.name}
                                className={`flex items-center justify-between p-3 rounded-lg border-2 transition-all ${
                                  isAdded ? 'border-gray-200 bg-gray-50' : 'border-purple-200 hover:border-purple-400 cursor-pointer'
                                }`}
                                onClick={() => !isAdded && handleAddCategory(suggestion)}
                              >
                                <div className="flex items-center gap-3">
                                  <div className="p-2 bg-purple-100 rounded-lg">
                                    <IconComp className="h-5 w-5 text-purple-600" />
                                  </div>
                                  <div>
                                    <div className="font-semibold text-gray-900">{suggestion.name}</div>
                                    <div className="text-xs text-gray-500">
                                      {suggestion.count} purchases • {formatCurrency(suggestion.amount)} spent
                                    </div>
                                  </div>
                                </div>
                                {isAdded ? (
                                  <Badge className="bg-green-100 text-green-700">Added</Badge>
                                ) : (
                                  <Button size="sm" className="bg-purple-600 hover:bg-purple-700 text-white">
                                    <Plus className="h-4 w-4 mr-1" />
                                    Add
                                  </Button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <div className="bg-purple-100 rounded-full p-4 w-16 h-16 mx-auto mb-3 flex items-center justify-center">
                          <ShoppingBag className="h-8 w-8 text-purple-600" />
                        </div>
                        <p className="text-gray-600 mb-2 font-medium">No spending patterns detected yet</p>
                        <p className="text-sm text-gray-500 mb-4">
                          Connect your bank account or add transactions to get smart category suggestions based on your spending habits.
                        </p>
                      </div>
                    )}
                  </>
                )}

                {editingCategory && (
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
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer - add more categories inline */}
              <div className="border-t border-gray-200 p-4 flex flex-col gap-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="New category name"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                  <input
                    type="number"
                    value={newCategoryBudget}
                    onChange={(e) => setNewCategoryBudget(e.target.value)}
                    placeholder="Monthly budget"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                  <Button onClick={handleAddCustomCategory} className="bg-purple-600 hover:bg-purple-700 text-white">
                    Add Another
                  </Button>
                </div>
                <div className="flex justify-end gap-3">
                <Button
                  onClick={() => {
                    setIsCategoryModalOpen(false);
                    setEditingCategory(null);
                  }}
                  variant="outline"
                >
                  Cancel
                </Button>
                {editingCategory && (
                  <Button
                    onClick={() => {
                      handleUpdateCategory(editingCategory.id, editingCategory.budget);
                      setIsCategoryModalOpen(false);
                      setEditingCategory(null);
                    }}
                    className="bg-purple-600 hover:bg-purple-700 text-white"
                  >
                    Save Changes
                  </Button>
                )}
                </div>
              </div>
            </motion.div>
          </div>,
          document.body
        )}

        {/* Compare Modal */}
        {isCompareModalOpen && createPortal(
          <div 
            className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60" 
            onClick={() => {
              setIsCompareModalOpen(false);
              setDropdown1Open(false);
              setDropdown2Open(false);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={(e) => e.stopPropagation()}
              className="w-[95vw] max-w-6xl bg-white border border-gray-200 rounded-xl shadow-2xl max-h-[90vh] flex flex-col"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <div className="flex items-center gap-3">
                  <TrendingUp className="h-6 w-6 text-purple-600" />
                  <h2 className="text-2xl font-bold text-gray-900">Compare Spending Periods</h2>
                </div>
                <button
                  onClick={() => {
                    setIsCompareModalOpen(false);
                    setDropdown1Open(false);
                    setDropdown2Open(false);
                  }}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="h-5 w-5 text-gray-500" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="flex-1 overflow-y-auto p-6">
                {/* Period Selectors */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 }}
                    className="relative"
                  >
                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                      Compare Period 1
                    </label>
                    <div className="relative">
                      <button
                        onClick={() => {
                          setDropdown1Open(!dropdown1Open);
                          setDropdown2Open(false);
                        }}
                        className="w-full px-4 py-3 pl-12 pr-12 border-2 border-purple-200 rounded-xl bg-gradient-to-r from-purple-50 to-white text-gray-900 font-medium shadow-sm hover:border-purple-400 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all cursor-pointer flex items-center justify-between"
                      >
                        <span>{getPeriodName(selectedPeriod1)}</span>
                        <ChevronDown className={`h-5 w-5 text-purple-600 transition-transform ${dropdown1Open ? 'rotate-180' : ''}`} />
                      </button>
                      <TrendingUp className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-purple-600 pointer-events-none" />
                      
                      {/* Dropdown Options */}
                      {dropdown1Open && (
                        <motion.div
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="absolute top-full left-0 right-0 mt-2 bg-white border-2 border-purple-200 rounded-xl shadow-lg z-50 overflow-hidden"
                        >
                          {[
                            { value: 'thisWeek', label: 'This Week' },
                            { value: 'lastWeek', label: 'Last Week' },
                            { value: 'thisMonth', label: 'This Month' },
                            { value: 'lastMonth', label: 'Last Month' },
                            { value: 'last3Months', label: 'Last 3 Months' },
                            { value: 'last6Months', label: 'Last 6 Months' },
                            { value: 'thisYear', label: 'This Year' },
                            { value: 'lastYear', label: 'Last Year' }
                          ].map((option) => (
                            <button
                              key={option.value}
                              onClick={() => {
                                setSelectedPeriod1(option.value);
                                setDropdown1Open(false);
                              }}
                              className={`w-full px-3 py-2 text-left hover:bg-purple-50 transition-colors ${
                                selectedPeriod1 === option.value ? 'bg-purple-100 font-semibold text-purple-900' : 'text-gray-700'
                              }`}
                            >
                              {option.label}
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </div>
                  </motion.div>
                  
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15 }}
                    className="relative"
                  >
                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                      Compare Period 2
                    </label>
                    <div className="relative">
                      <button
                        onClick={() => {
                          setDropdown2Open(!dropdown2Open);
                          setDropdown1Open(false);
                        }}
                        className="w-full px-4 py-3 pl-12 pr-12 border-2 border-blue-200 rounded-xl bg-gradient-to-r from-blue-50 to-white text-gray-900 font-medium shadow-sm hover:border-blue-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all cursor-pointer flex items-center justify-between"
                      >
                        <span>{getPeriodName(selectedPeriod2)}</span>
                        <ChevronDown className={`h-5 w-5 text-blue-600 transition-transform ${dropdown2Open ? 'rotate-180' : ''}`} />
                      </button>
                      <TrendingUp className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-blue-600 pointer-events-none" />
                      
                      {/* Dropdown Options */}
                      {dropdown2Open && (
                        <motion.div
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="absolute top-full left-0 right-0 mt-2 bg-white border-2 border-blue-200 rounded-xl shadow-lg z-50 overflow-hidden"
                        >
                          {[
                            { value: 'thisWeek', label: 'This Week' },
                            { value: 'lastWeek', label: 'Last Week' },
                            { value: 'thisMonth', label: 'This Month' },
                            { value: 'lastMonth', label: 'Last Month' },
                            { value: 'last3Months', label: 'Last 3 Months' },
                            { value: 'last6Months', label: 'Last 6 Months' },
                            { value: 'thisYear', label: 'This Year' },
                            { value: 'lastYear', label: 'Last Year' }
                          ].map((option) => (
                            <button
                              key={option.value}
                              onClick={() => {
                                setSelectedPeriod2(option.value);
                                setDropdown2Open(false);
                              }}
                              className={`w-full px-3 py-2 text-left hover:bg-blue-50 transition-colors ${
                                selectedPeriod2 === option.value ? 'bg-blue-100 font-semibold text-blue-900' : 'text-gray-700'
                              }`}
                            >
                              {option.label}
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </div>
                  </motion.div>
                </div>

                {/* Comparison Results */}
                {compareData && (
                  <div className="space-y-6">
                    {/* Summary Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Period 1 Card */}
                      <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
                        <CardHeader>
                          <CardTitle className="text-lg text-purple-900">{compareData.period1.name}</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div>
                            <div className="text-sm text-gray-600">Total Spending</div>
                            <div className="text-3xl font-bold text-purple-900">
                              {formatCurrency(compareData.period1.totalSpending)}
                            </div>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-xs">
                            <div className="bg-white rounded p-2">
                              <div className="text-gray-500">Transactions</div>
                              <div className="font-semibold text-gray-900">{compareData.period1.transactionCount}</div>
                            </div>
                            <div className="bg-white rounded p-2">
                              <div className="text-gray-500">Receipts</div>
                              <div className="font-semibold text-gray-900">{compareData.period1.receiptCount}</div>
                            </div>
                            <div className="bg-white rounded p-2">
                              <div className="text-gray-500">Bills</div>
                              <div className="font-semibold text-gray-900">{compareData.period1.billCount}</div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Period 2 Card */}
                      <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
                        <CardHeader>
                          <CardTitle className="text-lg text-blue-900">{compareData.period2.name}</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div>
                            <div className="text-sm text-gray-600">Total Spending</div>
                            <div className="text-3xl font-bold text-blue-900">
                              {formatCurrency(compareData.period2.totalSpending)}
                            </div>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-xs">
                            <div className="bg-white rounded p-2">
                              <div className="text-gray-500">Transactions</div>
                              <div className="font-semibold text-gray-900">{compareData.period2.transactionCount}</div>
                            </div>
                            <div className="bg-white rounded p-2">
                              <div className="text-gray-500">Receipts</div>
                              <div className="font-semibold text-gray-900">{compareData.period2.receiptCount}</div>
                            </div>
                            <div className="bg-white rounded p-2">
                              <div className="text-gray-500">Bills</div>
                              <div className="font-semibold text-gray-900">{compareData.period2.billCount}</div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Change Indicator */}
                    <Card className="bg-gray-50 border-gray-200">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="text-sm text-gray-600">Spending Change</div>
                          <div className={`text-xl font-bold ${compareData.spendingChange > 0 ? 'text-red-600' : compareData.spendingChange < 0 ? 'text-green-600' : 'text-gray-600'}`}>
                            {compareData.spendingChange > 0 ? '+' : ''}{compareData.spendingChange.toFixed(1)}%
                          </div>
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          {compareData.spendingChange > 0 ? 'Increase' : compareData.spendingChange < 0 ? 'Decrease' : 'No change'} compared to {compareData.period2.name}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Breakdown Comparison */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Period 1 Breakdown */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-sm font-semibold">{compareData.period1.name} Breakdown</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <div className="flex justify-between text-xs text-gray-600">
                            <span>Transactions</span>
                            <span className="font-semibold">{formatCurrency(compareData.period1.breakdown.transactions)}</span>
                          </div>
                          <div className="flex justify-between text-xs text-gray-600">
                            <span>Receipts</span>
                            <span className="font-semibold">{formatCurrency(compareData.period1.breakdown.receipts)}</span>
                          </div>
                          <div className="flex justify-between text-xs text-gray-600">
                            <span>Bills</span>
                            <span className="font-semibold">{formatCurrency(compareData.period1.breakdown.bills)}</span>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Period 2 Breakdown */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-sm font-semibold">{compareData.period2.name} Breakdown</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <div className="flex justify-between text-xs text-gray-600">
                            <span>Transactions</span>
                            <span className="font-semibold">{formatCurrency(compareData.period2.breakdown.transactions)}</span>
                          </div>
                          <div className="flex justify-between text-xs text-gray-600">
                            <span>Receipts</span>
                            <span className="font-semibold">{formatCurrency(compareData.period2.breakdown.receipts)}</span>
                          </div>
                          <div className="flex justify-between text-xs text-gray-600">
                            <span>Bills</span>
                            <span className="font-semibold">{formatCurrency(compareData.period2.breakdown.bills)}</span>
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Top Categories Comparison */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Period 1 Categories */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-sm font-semibold">Top Categories - {compareData.period1.name}</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          {compareData.period1.categories.length > 0 ? (
                            compareData.period1.categories.slice(0, 5).map((category, index) => (
                              <div key={category.name} className="space-y-1">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <div 
                                      className="w-2 h-2 rounded-full"
                                      style={{ backgroundColor: getCategoryColor(index) }}
                                    />
                                    <span className="text-xs font-medium text-gray-900">{formatCategoryName(category.name)}</span>
                                  </div>
                                  <span className="text-xs font-semibold text-gray-900">
                                    {formatCurrency(category.amount)}
                                  </span>
                                </div>
                                <div className="w-full bg-gray-100 rounded-full h-1.5">
                                  <div
                                    className="h-1.5 rounded-full transition-all duration-500"
                                    style={{
                                      width: `${Math.min(category.percentage, 100)}%`,
                                      backgroundColor: getCategoryColor(index)
                                    }}
                                  />
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="text-xs text-gray-500 text-center py-4">No category data</div>
                          )}
                        </CardContent>
                      </Card>

                      {/* Period 2 Categories */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-sm font-semibold">Top Categories - {compareData.period2.name}</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          {compareData.period2.categories.length > 0 ? (
                            compareData.period2.categories.slice(0, 5).map((category, index) => (
                              <div key={category.name} className="space-y-1">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <div 
                                      className="w-2 h-2 rounded-full"
                                      style={{ backgroundColor: getCategoryColor(index) }}
                                    />
                                    <span className="text-xs font-medium text-gray-900">{formatCategoryName(category.name)}</span>
                                  </div>
                                  <span className="text-xs font-semibold text-gray-900">
                                    {formatCurrency(category.amount)}
                                  </span>
                                </div>
                                <div className="w-full bg-gray-100 rounded-full h-1.5">
                                  <div
                                    className="h-1.5 rounded-full transition-all duration-500"
                                    style={{
                                      width: `${Math.min(category.percentage, 100)}%`,
                                      backgroundColor: getCategoryColor(index)
                                    }}
                                  />
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="text-xs text-gray-500 text-center py-4">No category data</div>
                          )}
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="border-t border-gray-200 p-4 flex justify-end">
                <Button
                  onClick={() => {
                    setIsCompareModalOpen(false);
                    setDropdown1Open(false);
                    setDropdown2Open(false);
                  }}
                  className="bg-purple-600 hover:bg-purple-700 text-white"
                >
                  Close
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
        />

        {/* Floating Chat Button */}
        <FloatingChatButton />
      </div>
    </div>
  );
}
