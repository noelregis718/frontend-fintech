import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Plus, ArrowRight, MoreVertical } from 'lucide-react';
import { DollarSign, TrendingUp, Wallet } from 'lucide-react';

export default function SummaryBoxes({ 
  plaidTotalBalance = 0, 
  transactions = [], 
  plaidDerivedData = null,
  timePeriod = 'month' 
}) {
  // Calculate totals based on time period
  const financialData = useMemo(() => {
    const now = new Date();
    let startDate, endDate;
    
    if (timePeriod === 'week') {
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - now.getDay());
      weekStart.setHours(0, 0, 0, 0);
      startDate = weekStart;
      endDate = new Date(now);
      endDate.setHours(23, 59, 59, 999);
    } else if (timePeriod === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date(now);
      endDate.setHours(23, 59, 59, 999);
    } else if (timePeriod === 'year') {
      const twelveMonthsAgo = new Date(now);
      twelveMonthsAgo.setMonth(now.getMonth() - 11);
      twelveMonthsAgo.setDate(1);
      twelveMonthsAgo.setHours(0, 0, 0, 0);
      startDate = twelveMonthsAgo;
      endDate = new Date(now);
      endDate.setHours(23, 59, 59, 999);
    } else {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date(now);
      endDate.setHours(23, 59, 59, 999);
    }

    const filteredTransactions = (transactions || []).filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
      return txDate >= startDate && txDate <= endDate;
    });

    // Calculate Income: Sum all credited amounts
    const income = filteredTransactions.reduce((sum, tx) => {
      const amount = Number(tx.amount || 0);
      const type = (tx.type || tx.transaction_type || tx.tx_type || '').toLowerCase();
      const category = (tx.category?.[0] || tx.personal_finance_category?.primary || '').toLowerCase();
      
      const isCredit = 
        amount > 0 || 
        type.includes('credit') || 
        type.includes('deposit') ||
        type.includes('income') ||
        category.includes('income') ||
        category.includes('transfer_in');
      
      return isCredit ? sum + Math.abs(amount) : sum;
    }, 0);

    // Calculate Expenses: Sum all debited amounts
    const expenses = filteredTransactions.reduce((sum, tx) => {
      const amount = Number(tx.amount || 0);
      const type = (tx.type || tx.transaction_type || tx.tx_type || '').toLowerCase();
      const category = (tx.category?.[0] || tx.personal_finance_category?.primary || '').toLowerCase();
      const merchantName = (tx.merchant_name || tx.name || '').toLowerCase();
      
      const isDebit = 
        amount < 0 ||
        type.includes('debit') ||
        type.includes('payment') ||
        type.includes('purchase') ||
        type.includes('withdrawal') ||
        category.includes('expense') ||
        category.includes('payment') ||
        category.includes('purchase') ||
        merchantName.includes('receipt') ||
        (!type.includes('credit') && 
         !type.includes('deposit') && 
         !type.includes('income') &&
         !category.includes('income') &&
         !category.includes('transfer_in'));
      
      return isDebit ? sum + Math.abs(amount) : sum;
    }, 0);

    const savings = income - expenses;
    const savingsRate = income > 0 ? ((savings / income) * 100) : 0;

    // Calculate balance change based on Plaid account balance and transactions
    // Current balance from Plaid accounts
    const currentBalance = plaidTotalBalance || 0;
    
    // Calculate net change in current period (income - expenses)
    const currentNetChange = income - expenses;
    
    // Balance at the start of current period = current balance - net change in current period
    const balanceAtStartOfCurrentPeriod = currentBalance - currentNetChange;
    
    // Calculate previous period dates based on timeframe - same date range from previous period
    let prevStartDate, prevEndDate;
    if (timePeriod === 'week') {
      // Previous week - same days of week from last week
      const currentWeekStart = new Date(now);
      currentWeekStart.setDate(now.getDate() - now.getDay()); // Sunday = 0, Monday = 1, etc.
      currentWeekStart.setHours(0, 0, 0, 0);
      
      // Previous week start (7 days before current week start)
      prevStartDate = new Date(currentWeekStart);
      prevStartDate.setDate(currentWeekStart.getDate() - 7);
      prevStartDate.setHours(0, 0, 0, 0);
      
      // Previous week end (6 days after previous week start)
      prevEndDate = new Date(prevStartDate);
      prevEndDate.setDate(prevStartDate.getDate() + 6);
      prevEndDate.setHours(23, 59, 59, 999);
    } else if (timePeriod === 'month') {
      // Previous month - compare same date range (1st to today's day in previous month)
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();
      const currentDay = now.getDate(); // Day of month (e.g., 15th)
      
      // Calculate previous month
      const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
      const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
      
      // Get last day of previous month
      const lastDayOfPrevMonth = new Date(prevYear, prevMonth + 1, 0).getDate();
      
      // Use same day of month in previous month, capped at last day of that month
      // For example: if today is Jan 15, compare with Dec 1-15
      // If today is Jan 31 and previous month has 30 days, compare with Dec 1-30
      const prevDay = Math.min(currentDay, lastDayOfPrevMonth);
      
      prevStartDate = new Date(prevYear, prevMonth, 1);
      prevStartDate.setHours(0, 0, 0, 0);
      
      // End date: same day of month in previous month (e.g., 15th of previous month)
      prevEndDate = new Date(prevYear, prevMonth, prevDay);
      prevEndDate.setHours(23, 59, 59, 999);
    } else if (timePeriod === 'year') {
      // Previous year - compare same date range (Jan 1 to today's date in previous year)
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();
      const currentDay = now.getDate();
      
      const prevYear = currentYear - 1;
      
      // Handle leap year edge case (Feb 29)
      let prevDay = currentDay;
      if (currentMonth === 1 && currentDay === 29) {
        // Check if previous year was a leap year
        const isPrevYearLeap = new Date(prevYear, 1, 29).getDate() === 29;
        prevDay = isPrevYearLeap ? 29 : 28;
      } else if (currentMonth === 1 && currentDay === 28) {
        // Check if previous year was a leap year and current year is not
        const isPrevYearLeap = new Date(prevYear, 1, 29).getDate() === 29;
        const isCurrentYearLeap = new Date(currentYear, 1, 29).getDate() === 29;
        if (!isCurrentYearLeap && isPrevYearLeap) {
          prevDay = 29; // Previous year had Feb 29, use it
        }
      }
      
      prevStartDate = new Date(prevYear, 0, 1);
      prevStartDate.setHours(0, 0, 0, 0);
      
      // End date: same month and day from previous year (e.g., if today is Jan 15, 2024, compare with Jan 1-15, 2023)
      prevEndDate = new Date(prevYear, currentMonth, prevDay);
      prevEndDate.setHours(23, 59, 59, 999);
    } else {
      // Default to previous month
      prevStartDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      prevStartDate.setHours(0, 0, 0, 0);
      prevEndDate = new Date(now.getFullYear(), now.getMonth(), 0);
      prevEndDate.setHours(23, 59, 59, 999);
    }

    // Calculate previous period transactions
    const prevFilteredTransactions = (transactions || []).filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
      return txDate >= prevStartDate && txDate <= prevEndDate;
    });

    const prevIncome = prevFilteredTransactions.reduce((sum, tx) => {
      const amount = Number(tx.amount || 0);
      const type = (tx.type || tx.transaction_type || tx.tx_type || '').toLowerCase();
      const category = (tx.category?.[0] || tx.personal_finance_category?.primary || '').toLowerCase();
      const isCredit = 
        amount > 0 || 
        type.includes('credit') || 
        type.includes('deposit') ||
        type.includes('income') ||
        category.includes('income') ||
        category.includes('transfer_in');
      return isCredit ? sum + Math.abs(amount) : sum;
    }, 0);

    const prevExpenses = prevFilteredTransactions.reduce((sum, tx) => {
      const amount = Number(tx.amount || 0);
      const type = (tx.type || tx.transaction_type || tx.tx_type || '').toLowerCase();
      const category = (tx.category?.[0] || tx.personal_finance_category?.primary || '').toLowerCase();
      const merchantName = (tx.merchant_name || tx.name || '').toLowerCase();
      const isDebit = 
        amount < 0 ||
        type.includes('debit') ||
        type.includes('payment') ||
        type.includes('purchase') ||
        type.includes('withdrawal') ||
        category.includes('expense') ||
        category.includes('payment') ||
        category.includes('purchase') ||
        merchantName.includes('receipt') ||
        (!type.includes('credit') && 
         !type.includes('deposit') && 
         !type.includes('income') &&
         !category.includes('income') &&
         !category.includes('transfer_in'));
      return isDebit ? sum + Math.abs(amount) : sum;
    }, 0);

    const prevNetChange = prevIncome - prevExpenses;
    
    // Balance at the start of previous period = balance at start of current period - net change in previous period
    const balanceAtStartOfPreviousPeriod = balanceAtStartOfCurrentPeriod - prevNetChange;
    
    // Calculate percentage change: ((current period start balance - previous period start balance) / previous period start balance) * 100
    let balanceChange = 0;
    let balanceChangeLabel = '';
    
    if (balanceAtStartOfPreviousPeriod !== 0 && Math.abs(balanceAtStartOfPreviousPeriod) > 0.01) {
      balanceChange = ((balanceAtStartOfCurrentPeriod - balanceAtStartOfPreviousPeriod) / Math.abs(balanceAtStartOfPreviousPeriod)) * 100;
    } else if (balanceAtStartOfCurrentPeriod !== 0) {
      balanceChange = balanceAtStartOfCurrentPeriod > 0 ? 100 : -100;
    }
    
    // Set timeframe label
    if (timePeriod === 'week') {
      balanceChangeLabel = 'vs last 7 days';
    } else if (timePeriod === 'month') {
      balanceChangeLabel = 'vs last 30 days';
    } else if (timePeriod === 'year') {
      balanceChangeLabel = 'vs last year';
    } else {
      balanceChangeLabel = 'vs last period';
    }

    // Calculate Finance Score (0-100)
    let financeScore = 50; // Base score
    
    // Savings rate contribution (0-30 points)
    if (savingsRate > 20) financeScore += 30;
    else if (savingsRate > 15) financeScore += 25;
    else if (savingsRate > 10) financeScore += 20;
    else if (savingsRate > 5) financeScore += 15;
    else if (savingsRate > 0) financeScore += 10;
    else financeScore -= 10;
    
    // Balance contribution (0-20 points)
    if (plaidTotalBalance > 10000) financeScore += 20;
    else if (plaidTotalBalance > 5000) financeScore += 15;
    else if (plaidTotalBalance > 1000) financeScore += 10;
    else if (plaidTotalBalance > 0) financeScore += 5;
    
    financeScore = Math.max(0, Math.min(100, financeScore));
    
    // Determine quality label (short 4-5 letter words)
    let qualityLabel = 'Low';
    if (financeScore >= 90) qualityLabel = 'Great';
    else if (financeScore >= 75) qualityLabel = 'Good';
    else if (financeScore >= 60) qualityLabel = 'Fair';
    else if (financeScore >= 40) qualityLabel = 'Poor';

    // Calculate previous period savings
    const prevSavings = prevIncome - prevExpenses;

    // Calculate percentage changes based on previous period
    let incomeChange = 0;
    if (prevIncome !== 0 && Math.abs(prevIncome) > 0.01) {
      incomeChange = ((income - prevIncome) / Math.abs(prevIncome)) * 100;
    } else if (income !== 0) {
      incomeChange = income > 0 ? 100 : -100;
    }

    let expenseChange = 0;
    if (prevExpenses !== 0 && Math.abs(prevExpenses) > 0.01) {
      expenseChange = ((expenses - prevExpenses) / Math.abs(prevExpenses)) * 100;
    } else if (expenses !== 0) {
      expenseChange = expenses > 0 ? 100 : -100;
    }

    let savingsChange = 0;
    if (prevSavings !== 0 && Math.abs(prevSavings) > 0.01) {
      savingsChange = ((savings - prevSavings) / Math.abs(prevSavings)) * 100;
    } else if (savings !== 0) {
      savingsChange = savings > 0 ? 100 : -100;
    }

    return {
      totalBalance: plaidTotalBalance || 0,
      income,
      expenses,
      savings: savings > 0 ? savings : 0,
      incomeChange,
      expenseChange,
      savingsChange,
      financeScore,
      qualityLabel,
      balanceChange,
      balanceChangeLabel
    };
  }, [transactions, plaidTotalBalance, plaidDerivedData, timePeriod]);

  const formatCurrency = (amount) => {
    return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <div>
      {/* All boxes in one row */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-stretch">
        {/* Total Balance Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="rounded-xl p-4 relative overflow-hidden bg-gradient-to-br from-purple-600 via-purple-500 to-indigo-600 flex flex-col h-full"
        >
        {/* Wavy pattern overlay */}
        <div className="absolute inset-0 opacity-10">
          <svg className="w-full h-full" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
            <path d="M0,100 Q50,50 100,100 T200,100" stroke="white" fill="none" strokeWidth="2" />
            <path d="M0,120 Q50,70 100,120 T200,120" stroke="white" fill="none" strokeWidth="2" />
            <path d="M0,80 Q50,30 100,80 T200,80" stroke="white" fill="none" strokeWidth="2" />
          </svg>
        </div>

        {/* Content */}
        <div className="relative z-10">
          <h3 className="text-white/90 text-sm font-medium mb-3">Total Balance</h3>
          <div className="flex items-baseline gap-2 mb-3">
            <span className="text-4xl font-bold text-white">
              {formatCurrency(financialData.totalBalance)}
            </span>
            <span className="text-white/70 text-sm font-normal">USD</span>
          </div>
          {(financialData.balanceChange !== 0 || financialData.balanceChangeLabel) && (
            <div className="flex items-center gap-2">
              <span className={`text-sm font-semibold ${
                financialData.balanceChange > 0 ? 'text-green-200' : financialData.balanceChange < 0 ? 'text-red-200' : 'text-white/70'
              }`}>
                {financialData.balanceChange > 0 ? '+' : ''}{financialData.balanceChange.toFixed(2)}%
              </span>
              {financialData.balanceChangeLabel && (
                <span className="text-white/70 text-xs">
                  {financialData.balanceChangeLabel}
                </span>
              )}
            </div>
          )}
        </div>
      </motion.div>

      {/* Summary Section - Contains Income, Expense, Savings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="md:col-span-3 bg-white rounded-xl p-4 shadow-sm border border-gray-200 flex flex-col h-full"
      >
        {/* Summary Header */}
        <div className="mb-3 flex-shrink-0">
          <h3 className="text-base font-bold text-gray-900">Summary</h3>
        </div>

        {/* Three boxes in a row */}
        <div className="grid grid-cols-3 gap-3 flex-1">
          {/* Income Card */}
          <div className="bg-white rounded-lg p-3 border border-gray-200 flex flex-col">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center">
                <DollarSign className="w-4 h-4 text-purple-600" />
              </div>
              <p className="text-gray-600 text-xs font-medium">Income</p>
            </div>
            
            <div className="flex-1 flex flex-col justify-end">
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <p className="text-base font-bold text-gray-900">
                  {formatCurrency(financialData.income)}
                </p>
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                  financialData.incomeChange >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                }`}>
                  {financialData.incomeChange >= 0 ? '+' : '-'}{Math.abs(financialData.incomeChange).toFixed(2)}%
                </span>
              </div>
            </div>
          </div>

          {/* Expense Card */}
          <div className="bg-white rounded-lg p-3 border border-gray-200 flex flex-col">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-purple-600" />
              </div>
              <p className="text-gray-600 text-xs font-medium">Expense</p>
            </div>
            
            <div className="flex-1 flex flex-col justify-end">
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <p className="text-base font-bold text-gray-900">
                  {formatCurrency(financialData.expenses)}
                </p>
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                  financialData.expenseChange >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                }`}>
                  {financialData.expenseChange >= 0 ? '+' : '-'}{Math.abs(financialData.expenseChange).toFixed(2)}%
                </span>
              </div>
            </div>
          </div>

          {/* Savings Card */}
          <div className="bg-white rounded-lg p-3 border border-gray-200 flex flex-col">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center">
                <Wallet className="w-4 h-4 text-purple-600" />
              </div>
              <p className="text-gray-600 text-xs font-medium">Savings</p>
            </div>
            
            <div className="flex-1 flex flex-col justify-end">
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <p className="text-base font-bold text-gray-900">
                  {formatCurrency(financialData.savings)}
                </p>
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                  financialData.savingsChange >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                }`}>
                  {financialData.savingsChange >= 0 ? '+' : '-'}{Math.abs(financialData.savingsChange).toFixed(2)}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Finance Score Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.2 }}
        className="bg-white rounded-xl p-4 shadow-sm border border-gray-200 flex flex-col h-full"
      >
        {/* Header */}
        <div className="mb-4">
          <h3 className="text-base font-bold text-gray-900">Finance Score</h3>
        </div>

        {/* Finance Quality */}
        <div className="mb-3">
          <p className="text-xs text-gray-600 mb-1.5">Finance Quality</p>
          <div className="flex items-baseline justify-between mb-1">
            <p className="text-2xl font-bold text-gray-900">{financialData.qualityLabel}</p>
            <span className="text-xl font-bold text-gray-700">{financialData.financeScore}%</span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="relative w-full h-2 bg-purple-200 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${financialData.financeScore}%` }}
            transition={{ duration: 1, delay: 0.5, ease: "easeOut" }}
            className="absolute top-0 left-0 h-full bg-purple-600 rounded-full"
          />
        </div>
      </motion.div>
      </div>
    </div>
  );
}
