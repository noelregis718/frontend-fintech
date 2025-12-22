import React, { useMemo, useEffect } from 'react';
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

  // Fetch budget on mount
  useEffect(() => {
    if (user?.id && fetchBudget) {
      fetchBudget();
    }
  }, [user?.id, fetchBudget]);

  // Calculate current month spending from transactions
  const currentMonthSpending = useMemo(() => {
    if (!transactions || transactions.length === 0) return 0;

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    // Filter current month transactions
    const currentMonthTransactions = transactions.filter(tx => {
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

  // Calculate spending per budget category and get top 3
  const topCategories = useMemo(() => {
    if (!categories || categories.length === 0 || !transactions || transactions.length === 0) {
      return [];
    }

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    // Filter current month transactions
    const currentMonthTransactions = transactions.filter(tx => {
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

  // Semi-circle SVG path (fixed path so progress always follows the same arc)
  const strokeWidth = 14;
  const backgroundPath = 'M 20 100 A 80 80 0 0 1 180 100';

  // Loading state
  if (budgetLoading) {
    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4 }}
        className="h-full"
      >
        <div className="rounded-xl relative overflow-hidden h-full flex flex-col">
          {/* Fading purple gradient background - fades from purple to white */}
          <div className="absolute inset-0 bg-gradient-to-b from-purple-300/80 via-purple-200/50 to-white/90 rounded-xl"></div>
          
          {/* Additional purple fade from top */}
          <div className="absolute inset-0 bg-gradient-to-b from-purple-400/60 via-transparent to-transparent rounded-xl pointer-events-none"></div>
          
          {/* White box overlay with backdrop blur */}
          <div className="absolute inset-0 bg-white/85 backdrop-blur-md rounded-xl border border-purple-200/40"></div>
          
          {/* Subtle highlight layer */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/30 via-transparent to-transparent rounded-xl pointer-events-none"></div>
          
          {/* Content */}
          <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col">
            <CardHeader className="pb-3 pt-4 px-4 flex-shrink-0">
              <CardTitle className="text-xl font-medium text-gray-600">
                Budget
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-2 pb-4 px-4 flex-1 flex items-center justify-center">
              <p className="text-gray-500 text-sm">Loading budget...</p>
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
        <div className="rounded-xl relative overflow-hidden h-full flex flex-col">
          {/* Fading purple gradient background - fades from purple to white */}
          <div className="absolute inset-0 bg-gradient-to-b from-purple-300/80 via-purple-200/50 to-white/90 rounded-xl"></div>
          
          {/* Additional purple fade from top */}
          <div className="absolute inset-0 bg-gradient-to-b from-purple-400/60 via-transparent to-transparent rounded-xl pointer-events-none"></div>
          
          {/* White box overlay with backdrop blur */}
          <div className="absolute inset-0 bg-white/85 backdrop-blur-md rounded-xl border border-purple-200/40"></div>
          
          {/* Subtle highlight layer */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/30 via-transparent to-transparent rounded-xl pointer-events-none"></div>
          
          {/* Content */}
          <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col">
            <CardHeader className="pb-3 pt-4 px-4 flex-shrink-0">
              <CardTitle className="text-xl font-medium text-gray-600">
                Budget
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-2 pb-4 px-4 flex-1 flex items-center justify-center">
              <div className="text-center px-4">
                <p className="text-gray-500 text-sm">No budget created yet</p>
                <p className="text-gray-400 text-xs mt-1">Create a budget to see your spending overview</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </motion.div>
    );
  }

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  // Get current month and year
  const getCurrentMonthYear = () => {
    const now = new Date();
    const month = now.toLocaleString('en-US', { month: 'long' });
    const year = now.getFullYear();
    return `${month} ${year}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4 }}
      className="h-full"
    >
      <div className="rounded-xl relative overflow-hidden h-full flex flex-col">
        {/* Enhanced glossy / frosted glass effect - matches AI chat and Total Balance */}
        {/* Base vertical purple fade */}
        <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-xl pointer-events-none" />
        {/* Stronger top glow */}
        <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-xl pointer-events-none" />
        {/* Stronger bottom glow */}
        <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-xl pointer-events-none" />
        {/* Glass overlay */}
        <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-xl border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
        {/* Highlight sheen */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-xl pointer-events-none" />
        
        {/* Content */}
        <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col">
          <CardHeader className="pb-3 pt-4 px-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <CardTitle className="text-xl font-medium text-gray-600">
              Budget
            </CardTitle>
            <span className="text-xs font-medium text-gray-500">
              {getCurrentMonthYear()}
            </span>
          </div>
        </CardHeader>
        
        <CardContent className="pt-2 pb-4 px-4 flex-1 flex flex-col items-center justify-center gap-3">
          {/* Semi-circle Progress */}
          <div className="flex-shrink-0 flex items-center justify-center">
            <div className="relative" style={{ width: '200px', height: '120px' }}>
              <svg
                width="200"
                height="120"
                viewBox="0 0 200 120"
              >
                {/* Background semi-circle (full arc from left to right) */}
                <path
                  d={backgroundPath}
                  fill="none"
                  stroke="#E5E7EB"
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                />
                {/* Progress semi-circle - same path, revealed by stroke dash */}
                {percentage > 0 && (
                  <motion.path
                    d={backgroundPath}
                    fill="none"
                    stroke={progressColor}
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    pathLength="100"
                    strokeDasharray="100"
                    strokeDashoffset={100 - percentage}
                  />
                )}
                {/* Start value (left end) */}
                <text
                  x="20"
                  y="118"
                  textAnchor="middle"
                  className="text-xs font-medium fill-gray-500"
                  style={{ fontSize: '10px' }}
                >
                  0
                </text>
                {/* End value (right end) */}
                <text
                  x="180"
                  y="118"
                  textAnchor="middle"
                  className="text-xs font-medium fill-gray-500"
                  style={{ fontSize: '10px' }}
                >
                  100
                </text>
              </svg>
              {/* Center text in the middle of semi-circle */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <div className="text-2xl font-bold" style={{ color: progressColor }}>
                    {percentage.toFixed(0)}%
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Budget Details */}
          <div className="flex-shrink-0 w-full space-y-3 px-2">
            {/* Budget */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-600">Budget</span>
              <span className="text-sm font-bold text-gray-900">
                {formatCurrency(totalBudget)}
              </span>
            </div>

            {/* Spent */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-600">Spent</span>
              <div className="flex items-center gap-1">
                <span className="text-sm font-bold" style={{ color: progressColor }}>
                  {formatCurrency(spent)}
                </span>
                {overBudget && (
                  <span className="text-xs font-medium" style={{ color: '#EF4444' }}>
                    (Over by {formatCurrency(spent - totalBudget)})
                  </span>
                )}
              </div>
            </div>

            {/* Left to Spend */}
            <div className="flex items-center justify-between pt-2 border-t border-gray-200">
              <span className="text-xs font-medium text-gray-600">Left to Spend</span>
              <span className="text-sm font-bold text-gray-900">
                {formatCurrency(remaining)}
              </span>
            </div>

            {/* Top 3 Budget Categories */}
            {topCategories.length > 0 && (
              <div className="pt-2.5 mt-2 border-t border-gray-200 space-y-2">
                {topCategories.map((category, index) => {
                  const categoryPercentage = category.budget > 0 
                    ? Math.min((category.spent / category.budget) * 100, 100) 
                    : 0;
                  const categoryColor = categoryPercentage >= 100 
                    ? '#EF4444' 
                    : categoryPercentage >= 80 
                    ? '#F59E0B' 
                    : '#6B7280';

                  return (
                    <div key={index} className="flex items-center justify-between">
                      <span className="text-xs font-medium text-gray-600">{category.name}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-500">
                          {formatCurrency(category.budget)}
                        </span>
                        <span className="text-xs font-semibold" style={{ color: categoryColor }}>
                          {formatCurrency(category.spent)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}

