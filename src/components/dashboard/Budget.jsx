import React, { useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { useBudget } from '../../hooks/useBudget';
import { useAuth } from '../../services/auth/AuthContext';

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
      const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
      return txDate >= startOfMonth && txDate <= endOfMonth;
    });

    // Calculate total spending (expenses only)
    const totalSpending = currentMonthTransactions.reduce((sum, tx) => {
      const amount = Math.abs(Number(tx.amount || 0));
      const type = (tx.type || tx.transaction_type || '').toLowerCase();
      
      // Only count expenses (debits)
      const isExpense = 
        amount < 0 ||
        type.includes('debit') ||
        type.includes('payment') ||
        type.includes('purchase') ||
        type.includes('withdrawal') ||
        (!type.includes('credit') && !type.includes('deposit') && !type.includes('income'));

      if (isExpense && amount > 0) {
        return sum + amount;
      }
      return sum;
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

  // Semi-circle SVG path calculation
  // Semi-circle goes from left to right on top
  const radius = 80;
  const centerX = 100;
  const centerY = 100;
  const strokeWidth = 14;
  
  // Start point (left side)
  const startX = 20;
  const startY = 100;
  
  // Calculate end point based on percentage
  // Arc angle goes from 180° (left) to 0° (right)
  const startAngle = 180;
  const percentageAngle = (percentage / 100) * 180;
  const endAngle = startAngle - percentageAngle;
  
  // Convert to radians
  const endAngleRad = (endAngle * Math.PI) / 180;
  
  // Calculate end point
  const endX = centerX + radius * Math.cos(endAngleRad);
  const endY = centerY + radius * Math.sin(endAngleRad);
  
  // For semi-circle arc, large arc flag is 0 (since it's less than 180°)
  // Sweep flag: 1 for clockwise (from 180° to smaller angles going up)
  const pathData = `M ${startX} ${startY} A ${radius} ${radius} 0 0 1 ${endX} ${endY}`;

  // Loading state
  if (budgetLoading) {
    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4 }}
        className="h-full"
      >
        <Card className="border border-gray-200 shadow-sm h-full flex flex-col">
          <CardHeader className="pb-3 pt-4 px-4 flex-shrink-0">
            <CardTitle className="text-lg font-semibold text-gray-900">
              Budget
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-2 pb-4 px-4 flex-1 flex items-center justify-center">
            <p className="text-gray-500 text-sm">Loading budget...</p>
          </CardContent>
        </Card>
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
        <Card className="border border-gray-200 shadow-sm h-full flex flex-col">
          <CardHeader className="pb-3 pt-4 px-4 flex-shrink-0">
            <CardTitle className="text-lg font-semibold text-gray-900">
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

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4 }}
      className="h-full"
    >
      <Card className="border border-gray-200 shadow-sm h-full flex flex-col">
        <CardHeader className="pb-3 pt-4 px-4 flex-shrink-0">
          <CardTitle className="text-lg font-semibold text-gray-900">
            Budget
          </CardTitle>
        </CardHeader>
        
        <CardContent className="pt-2 pb-4 px-4 flex-1 flex flex-col items-center justify-center gap-3">
          {/* Semi-circle Progress */}
          <div className="flex-shrink-0 flex items-center justify-center">
            <div className="relative" style={{ width: '200px', height: '120px' }}>
              <svg
                width="200"
                height="120"
                viewBox="0 0 200 120"
                style={{ transform: 'translateY(-35px)' }}
              >
                {/* Background semi-circle (full arc from left to right) */}
                <path
                  d="M 20 100 A 80 80 0 0 1 180 100"
                  fill="none"
                  stroke="#E5E7EB"
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                />
                {/* Progress semi-circle */}
                {percentage > 0 && (
                  <motion.path
                    d={pathData}
                    fill="none"
                    stroke={progressColor}
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 1, ease: "easeOut" }}
                  />
                )}
              </svg>
              {/* Center text in the middle of semi-circle (centered vertically in the arc) */}
              <div className="absolute inset-0 flex items-center justify-center" style={{ transform: 'translateY(-15px)' }}>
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
              <span className="text-sm font-bold" style={{ color: progressColor }}>
                {formatCurrency(spent)}
                {overBudget && (
                  <span className="text-xs text-red-600 ml-1">
                    (Over by {formatCurrency(spent - totalBudget)})
                  </span>
                )}
              </span>
            </div>

            {/* Left to Spend */}
            <div className="flex items-center justify-between pt-2 border-t border-gray-200">
              <span className="text-xs font-medium text-gray-600">Left to Spend</span>
              <span className="text-sm font-bold text-gray-900">
                {formatCurrency(remaining)}
              </span>
            </div>

            {/* Budget Review */}
            <div className="pt-3 mt-2 border-t border-gray-200">
              <div className="mb-2">
                <span className="text-xs font-semibold text-gray-700 uppercase">Monthly Budget Review</span>
              </div>
              <div className="text-xs leading-relaxed">
                {overBudget ? (
                  <p className="text-red-600 font-medium">
                    ⚠️ You've exceeded your monthly budget by {formatCurrency(spent - totalBudget)}. 
                    Review your spending and consider adjusting categories or reducing expenses to get back on track.
                  </p>
                ) : percentage >= 90 ? (
                  <p className="text-amber-600 font-medium">
                    ⚡ You've used {percentage.toFixed(0)}% of your monthly budget. Be mindful of your spending 
                    for the rest of the month to stay within your limit.
                  </p>
                ) : percentage >= 80 ? (
                  <p className="text-amber-600 font-medium">
                    💡 You've spent {percentage.toFixed(0)}% of your monthly budget. You still have 
                    {formatCurrency(remaining)} remaining. Monitor your expenses carefully.
                  </p>
                ) : percentage >= 50 ? (
                  <p className="text-green-600 font-medium">
                    ✓ Good progress! You've used {percentage.toFixed(0)}% of your monthly budget with 
                    {formatCurrency(remaining)} left to spend. Keep tracking your expenses.
                  </p>
                ) : (
                  <p className="text-green-600 font-medium">
                    ✅ Great job! You're only {percentage.toFixed(0)}% through your monthly budget. 
                    You have {formatCurrency(remaining)} remaining to spend this month.
                  </p>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

