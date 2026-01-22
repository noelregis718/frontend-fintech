import React, { useMemo, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { useBudget } from '../../hooks/useBudget';
import { useAuth } from '../../services/auth/AuthContext';
import {
  getTransactionAmountAbs,
  isDebitTransaction,
  isTransferTransaction
} from '../../utils/transactionClassification';

export default function Budget({ transactions = [] }) {
  const { user } = useAuth();
  const { budget, categories, loading: budgetLoading, fetchBudget } = useBudget({ autoFetch: true });
  const [activeTab, setActiveTab] = useState('summary'); // 'summary' | 'expenses'

  // Format currency helper
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  // Get current month and year + average daily spend helpers
  const now = new Date();
  const getCurrentMonthYear = () => {
    const month = now.toLocaleString('en-US', { month: 'long' });
    const year = now.getFullYear();
    return `${month} ${year}`;
  };

  // Fetch budget on mount
  useEffect(() => {
    if (user?.id && fetchBudget) {
      fetchBudget();
    }
  }, [user?.id, fetchBudget]);

  // Calculate current month spending from transactions
  const currentMonthSpending = useMemo(() => {
    const txs = Array.isArray(transactions) ? transactions : [];
    if (txs.length === 0) return 0;

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    // Filter current month transactions
    const currentMonthTransactions = txs.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      return txDate >= startOfMonth && txDate <= endOfMonth;
    });

    // Calculate total spending (expenses only)
    const totalSpending = currentMonthTransactions.reduce((sum, tx) => {
      if (isTransferTransaction(tx)) return sum;
      const merchantName = String(tx.merchantName || tx.name || '').toLowerCase();
      const isReceipt = Boolean(tx.isReceipt) || merchantName.includes('receipt');
      const isExpense = isReceipt || isDebitTransaction(tx);
      const amountAbs = getTransactionAmountAbs(tx);
      return isExpense && amountAbs > 0 ? sum + amountAbs : sum;
    }, 0);

    return totalSpending;
  }, [transactions]);

  // Get total budget amount
  const totalBudget = useMemo(() => {
    if (!budget) return 0;

    // Try to get totalAmount from budget object
    if (budget.totalAmount) return parseFloat(budget.totalAmount);
    if (budget.amount) return parseFloat(budget.amount);
    if (budget.totalBudget) return parseFloat(budget.totalBudget);

    // Otherwise sum up categories
    if (categories && categories.length > 0) {
      return categories.reduce((sum, cat) => {
        const budgetAmount = parseFloat(cat.budgetAmount || cat.budget || cat.allocated || 0);
        return sum + budgetAmount;
      }, 0);
    }

    return 0;
  }, [budget, categories]);

  const spent = currentMonthSpending;
  const remaining = Math.max(0, totalBudget - spent);
  const percentage = totalBudget > 0 ? Math.min((spent / totalBudget) * 100, 100) : 0;
  const overBudget = spent > totalBudget;

  // Get color based on percentage
  const getProgressColor = () => {
    if (percentage >= 100) return '#EF4444'; // Red
    if (percentage >= 80) return '#F59E0B'; // Amber
    return '#10B981'; // Green
  };

  const progressColor = getProgressColor();

  // Map overall budget position into an alert category + message
  let budgetAlertTone = 'ok'; // 'ok' | 'warn' | 'bad'
  let budgetAlertMessage = '';

  if (!totalBudget || totalBudget <= 0) {
    // Message 1: No budget configured
    budgetAlertTone = 'ok';
    budgetAlertMessage =
      'No monthly budget has been set yet — add one to turn this into a live tracker.';
  } else if (overBudget && percentage >= 130) {
    // Message 2: Heavy overspend
    budgetAlertTone = 'bad';
    budgetAlertMessage = `You are more than 30% over budget (${percentage.toFixed(
      0
    )}%). Plan to slow spending or adjust next month’s budget.`;
  } else if (overBudget) {
    // Message 3: Just crossed over budget
    budgetAlertTone = 'bad';
    budgetAlertMessage = `You have crossed this month’s budget by ${formatCurrency(
      spent - totalBudget
    )}. New spending will add to the overspend.`;
  } else {
    // For users still under budget, compare daily pace vs an "ideal" pace
    const today = new Date();
    const daysInMonth = new Date(
      today.getFullYear(),
      today.getMonth() + 1,
      0
    ).getDate();
    const dayOfMonthForPace = Math.max(1, today.getDate());
    const idealDaily = totalBudget / Math.max(1, daysInMonth);
    const actualDaily = spent / dayOfMonthForPace;
    const paceRatio = idealDaily > 0 ? actualDaily / idealDaily : 1;

    if (spent === 0) {
      // Message 4: No spending recorded yet
      budgetAlertTone = 'ok';
      budgetAlertMessage =
        'No spending has been recorded yet this month — your full budget is still available.';
    } else if (percentage < 15) {
      // Message 5: Very light spend early in month
      budgetAlertTone = 'ok';
      budgetAlertMessage = `Only ${percentage.toFixed(
        0
      )}% of the budget is used so far — you are starting the month conservatively.`;
    } else if (paceRatio <= 0.5) {
      // Message 6: Far ahead of plan
      budgetAlertTone = 'ok';
      budgetAlertMessage =
        'You are spending much less than the monthly pace — plenty of slack in this budget.';
    } else if (paceRatio <= 0.9) {
      // Message 7: Slightly ahead (good)
      budgetAlertTone = 'ok';
      budgetAlertMessage =
        'You are slightly ahead of the plan — your current pace gives you extra room later in the month.';
    } else if (paceRatio <= 1.1) {
      // Message 8: On track
      budgetAlertTone = 'ok';
      budgetAlertMessage =
        'Spending is right on track with this budget — keep your average day roughly where it is now.';
    } else if (paceRatio <= 1.25) {
      // Message 9: Warming up
      budgetAlertTone = 'warn';
      budgetAlertMessage = `Daily spending is running a bit hot — aim for around ${formatCurrency(
        idealDaily
      )} per day to finish inside budget.`;
    } else {
      // Message 10: Fast pace but still under budget
      budgetAlertTone = 'warn';
      budgetAlertMessage = `Your current pace is well above plan — if it continues, you’ll run out of budget before month‑end.`;
    }
  }

  // Calculate spending per budget category and get top 3
  const topCategories = useMemo(() => {
    const txs = Array.isArray(transactions) ? transactions : [];
    if (!categories || categories.length === 0 || txs.length === 0) {
      return [];
    }

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    // Filter current month transactions
    const currentMonthTransactions = txs.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      return txDate >= startOfMonth && txDate <= endOfMonth;
    });

    // Calculate spending per category
    const categorySpending = categories.map(cat => {
      const categoryName = cat.name || cat.category || '';
      const budgetAmount = parseFloat(cat.budgetAmount || cat.budget || cat.allocated || 0);
      const transactionCategory = cat.transactionCategory || categoryName;

      // Match transactions to this category
      let spentAmount = 0;
      currentMonthTransactions.forEach(tx => {
        if (isTransferTransaction(tx)) return;
        if (!isDebitTransaction(tx)) return;

        const txCategory = (tx.category || tx.subcategory || tx.merchant_category || '').toLowerCase();
        const txDescription = (tx.description || tx.name || '').toLowerCase();
        const matchCategory = transactionCategory.toLowerCase();

        // Check if transaction matches this budget category
        const matches =
          txCategory.includes(matchCategory) ||
          matchCategory.includes(txCategory) ||
          txDescription.includes(matchCategory) ||
          (cat.name && txCategory === cat.name.toLowerCase());

        if (matches) {
          const amountAbs = getTransactionAmountAbs(tx);
          spentAmount += amountAbs;
        }
      });

      return {
        name: categoryName,
        budget: budgetAmount,
        spent: spentAmount
      };
    });

    // Sort by budget amount (descending) and get top 3
    return categorySpending
      .filter(cat => cat.budget > 0) // Only include categories with budget
      .sort((a, b) => b.budget - a.budget)
      .slice(0, 3);
  }, [categories, transactions]);

  // Loading state
  if (budgetLoading) {
    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4 }}
        className="h-full"
      >
        <div
          className="relative rounded-[32px] h-full overflow-hidden border border-white/20 shadow-2xl bg-white/10 backdrop-blur-2xl"
        >
          {/* 1. Vibrant Backdrop (Gradient Blobs) */}
          <div className="absolute top-[-20%] left-[-20%] w-[80%] h-[80%] rounded-full bg-purple-500/30 blur-[80px]" />
          <div className="absolute bottom-[-20%] right-[-20%] w-[80%] h-[80%] rounded-full bg-blue-500/30 blur-[80px]" />
          <div className="absolute top-[20%] right-[10%] w-[40%] h-[40%] rounded-full bg-pink-500/30 blur-[60px]" />

          {/* 2. Frosted Glass Texture (Noise/Sheen) */}
          <div className="absolute inset-0 bg-white/5" />
          <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent pointer-events-none" />

          {/* Content */}
          <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col">
            <CardHeader className="pb-3 pt-6 px-6 flex-shrink-0">
              <CardTitle className="text-slate-900 text-sm font-black uppercase tracking-tight">
                Budget
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-2 pb-6 px-6 flex-1 flex items-center justify-center">
              <p className="text-slate-800 text-sm font-bold uppercase tracking-tight">Loading budget...</p>
            </CardContent>
          </Card>
        </div>
      </motion.div>
    );
  }

  // No budget state
  if (!budget || totalBudget === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4 }}
        className="h-full"
      >
        <div
          className="relative rounded-[32px] h-full overflow-hidden border border-white/20 shadow-2xl bg-white/10 backdrop-blur-2xl"
        >
          {/* 1. Vibrant Backdrop (Gradient Blobs) */}
          <div className="absolute top-[-20%] left-[-20%] w-[80%] h-[80%] rounded-full bg-purple-500/30 blur-[80px]" />
          <div className="absolute bottom-[-20%] right-[-20%] w-[80%] h-[80%] rounded-full bg-blue-500/30 blur-[80px]" />
          <div className="absolute top-[20%] right-[10%] w-[40%] h-[40%] rounded-full bg-pink-500/30 blur-[60px]" />

          {/* 2. Frosted Glass Texture (Noise/Sheen) */}
          <div className="absolute inset-0 bg-white/5" />
          <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent pointer-events-none" />

          {/* Content */}
          <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col">
            <CardHeader className="pb-3 pt-6 px-6 flex-shrink-0">
              <CardTitle className="text-slate-900 text-sm font-black uppercase tracking-tight">
                Budget
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-2 pb-6 px-6 flex-1 flex items-center justify-center">
              <div className="text-center px-4">
                <p className="text-slate-900 text-sm font-bold uppercase tracking-tight">No budget created yet</p>
                <p className="text-slate-800 text-[10px] font-bold uppercase tracking-tighter mt-1 opacity-60">Create a budget to see your spending overview</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </motion.div>
    );
  }


  const dayOfMonth = now.getDate();
  const avgDailySpend = dayOfMonth > 0 ? spent / dayOfMonth : 0;

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4 }}
      className="h-full"
    >
      <div
        className="relative rounded-[32px] h-full overflow-hidden border border-white/20 shadow-2xl bg-white/10 backdrop-blur-2xl"
      >
        {/* 1. Vibrant Backdrop (Gradient Blobs) */}
        <div className="absolute top-[-20%] left-[-20%] w-[80%] h-[80%] rounded-full bg-purple-500/30 blur-[80px]" />
        <div className="absolute bottom-[-20%] right-[-20%] w-[80%] h-[80%] rounded-full bg-blue-500/30 blur-[80px]" />
        <div className="absolute top-[20%] right-[10%] w-[40%] h-[40%] rounded-full bg-pink-500/30 blur-[60px]" />

        {/* 2. Frosted Glass Texture (Noise/Sheen) */}
        <div className="absolute inset-0 bg-white/5" />
        <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent pointer-events-none" />

        {/* Content */}
        <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col">
          <CardHeader className="pb-3 pt-4 px-4 flex-shrink-0">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-slate-900 text-[14px] font-black uppercase tracking-tight mb-0">
                  Budget
                </CardTitle>
                <p className="text-[9px] font-bold text-slate-800 uppercase tracking-tighter mt-0 opacity-60">Monthly spending limit</p>
              </div>
              <span className="text-[9px] font-black text-slate-800 uppercase tracking-tight opacity-40">
                {getCurrentMonthYear()}
              </span>
            </div>
          </CardHeader>

          <CardContent className="pt-1 pb-4 px-4 flex-1 flex flex-col gap-3">
            {/* Top green summary banner - Now a white frosted box */}
            <div className="w-full rounded-2xl bg-white/80 border border-white shadow-sm px-4 py-3 transition-all duration-300">
              <div className="text-[9px] font-black uppercase tracking-widest text-emerald-600">
                Left to budget
              </div>
              <div className="mt-0.5 flex items-baseline justify-between">
                <span className="text-xl font-black text-slate-900">
                  {formatCurrency(remaining)}
                </span>
                <span className="text-[10px] font-bold text-slate-800 opacity-60">
                  of {formatCurrency(totalBudget)}
                </span>
              </div>
            </div>

            {/* Tabs: Summary | Expenses - Matching the Trends switcher style */}
            <div className="relative inline-flex items-center bg-slate-100/50 rounded-lg p-0.5 gap-0.5 border border-white/20 shadow-inner w-fit">
              <button
                type="button"
                onClick={() => setActiveTab('summary')}
                className={`px-3 py-1 text-[10px] font-black uppercase rounded-md transition-all duration-300 ${activeTab === 'summary'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-400 hover:text-slate-600'
                  }`}
              >
                Summary
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('expenses')}
                className={`px-3 py-1 text-[10px] font-black uppercase rounded-md transition-all duration-300 ${activeTab === 'expenses'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-400 hover:text-slate-600'
                  }`}
              >
                Expenses
              </button>
            </div>

            {/* Tab content */}
            {activeTab === 'summary' ? (
              <div className="flex-1 w-full space-y-3">
                <div className="px-4 py-3 rounded-2xl bg-white/60 border border-white/50 shadow-sm space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-black text-slate-800 uppercase tracking-tighter opacity-60">Budget</span>
                    <span className="text-xs font-black text-slate-900">
                      {formatCurrency(totalBudget)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-black text-slate-800 uppercase tracking-tighter opacity-60">Spent so far</span>
                    <span className="text-xs font-black" style={{ color: progressColor }}>
                      {formatCurrency(spent)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/30">
                    <span className="text-[9px] font-black text-slate-800 uppercase tracking-tighter opacity-60">Left to spend</span>
                    <span className="text-xs font-black text-slate-900">
                      {formatCurrency(remaining)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-dashed border-slate-200/30">
                    <span className="text-[9px] font-black text-slate-800 uppercase tracking-tighter opacity-60">Budget used</span>
                    <span className="text-xs font-black text-slate-900">
                      {percentage.toFixed(0)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[9px]">
                    <span className="font-black text-slate-800 uppercase tracking-tighter opacity-40">Avg daily spend</span>
                    <span className="font-black text-slate-900 uppercase">
                      {formatCurrency(avgDailySpend)} / day
                    </span>
                  </div>
                </div>

                <div
                  className={`rounded-xl border p-2.5 text-[9px] font-bold uppercase tracking-tight leading-snug ${budgetAlertTone === 'bad'
                    ? 'bg-rose-500/10 border-rose-500/20 text-rose-700'
                    : budgetAlertTone === 'warn'
                      ? 'bg-amber-500/10 border-amber-500/20 text-amber-700'
                      : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700'
                    }`}
                >
                  {budgetAlertMessage}
                </div>
              </div>
            ) : (
              <div className="flex-1 w-full space-y-2.5">
                {(topCategories || []).slice(0, 2).map((category, index) => {
                  const categoryPercentage = category.budget > 0
                    ? Math.min((category.spent / category.budget) * 100, 100)
                    : 0;
                  const remainingCategory = Math.max(0, category.budget - category.spent);

                  return (
                    <div key={index} className="px-4 py-3 rounded-2xl bg-white/80 border border-white shadow-sm transition-all duration-300 hover:bg-white space-y-1.5 group">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-slate-900 uppercase tracking-tight">{category.name}</span>
                        <span className="text-[9px] font-bold text-slate-800 opacity-40 uppercase">
                          {formatCurrency(category.budget)} budget
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100/50 overflow-hidden border border-white/20">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                          style={{ width: `${categoryPercentage}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[9px] font-black uppercase tracking-tighter">
                        <span className="text-slate-800 opacity-60">
                          {formatCurrency(category.spent)} spent
                        </span>
                        <span className="text-emerald-600">
                          {formatCurrency(remainingCategory)} left
                        </span>
                      </div>
                    </div>
                  );
                })}

                {(!topCategories || topCategories.length === 0) && (
                  <div className="p-8 rounded-2xl bg-white/40 border border-dashed border-white/60 text-center">
                    <p className="text-[10px] font-black text-slate-800 uppercase tracking-tighter opacity-40">
                      No category breakdown available yet.
                    </p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </motion.div >
  );
}

