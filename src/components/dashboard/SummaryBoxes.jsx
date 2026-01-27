import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Plus, ArrowRight, MoreVertical } from 'lucide-react';
import { TrendingUp, TrendingDown, ArrowUpDown } from 'lucide-react';
import {
  getTransactionAmountAbs,
  isCreditTransaction,
  isDebitTransaction,
  isTransferTransaction
} from '../../utils/transactionClassification';
import {
  getDateRangeForPeriod,
  getPreviousPeriodRange,
  getComparisonLabel
} from '../../utils/dateRanges';

export default function SummaryBoxes({
  plaidTotalBalance = 0,
  transactions = [],
  plaidDerivedData = null,
  timePeriod = 'month',
  onTimePeriodChange
}) {
  // Calculate totals based on time period
  const financialData = useMemo(() => {
    const now = new Date();

    // Use shared date range utilities for consistent date handling
    // week = current week (Sunday to today)
    // month = current calendar month (1st to today)  
    // year = rolling 365 days from today
    const { startDate, endDate } = getDateRangeForPeriod(timePeriod, now);

    const filteredTransactions = (transactions || []).filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      return txDate >= startDate && txDate <= endDate;
    });

    // Calculate Income: Sum all credited amounts
    const income = filteredTransactions.reduce((sum, tx) => {
      if (isTransferTransaction(tx)) return sum;
      const isCredit = isCreditTransaction(tx);
      if (isCredit) {
        console.log('💰 INCOME Transaction:', {
          description: tx.description || tx.name,
          amount: getTransactionAmountAbs(tx),
          type: tx.type || tx.transaction_type,
          date: tx.date
        });
      }
      return isCredit ? sum + getTransactionAmountAbs(tx) : sum;
    }, 0);

    // Calculate Expenses: Sum all debited amounts
    const expenses = filteredTransactions.reduce((sum, tx) => {
      if (isTransferTransaction(tx)) return sum;
      const merchantName = (tx.merchantName || tx.name || '').toLowerCase();
      const isReceipt = Boolean(tx.isReceipt) || merchantName.includes('receipt');
      const isDebit = isReceipt || isDebitTransaction(tx);
      if (isDebit) {
        console.log('💸 EXPENSE Transaction:', {
          description: tx.description || tx.name,
          amount: getTransactionAmountAbs(tx),
          type: tx.type || tx.transaction_type,
          date: tx.date,
          isReceipt
        });
      }
      return isDebit ? sum + getTransactionAmountAbs(tx) : sum;
    }, 0);

    const savings = income - expenses;
    const savingsRate = income > 0 ? ((savings / income) * 100) : 0;

    console.log('📊 Summary Calculations:', {
      timePeriod,
      totalTransactions: filteredTransactions.length,
      income: income.toFixed(2),
      expenses: expenses.toFixed(2),
      savings: savings.toFixed(2),
      savingsRate: savingsRate.toFixed(2) + '%'
    });

    // Calculate balance change based on Plaid account balance and transactions
    // Use available balance (excludes pending transactions) as the primary balance
    const currentBalance = plaidDerivedData?.totalAvailableBalance || plaidTotalBalance || 0;

    // Calculate net change in current period (income - expenses)
    const currentNetChange = income - expenses;

    // Balance at the start of current period = current balance - net change in current period
    const balanceAtStartOfCurrentPeriod = currentBalance - currentNetChange;

    // Get previous period dates using shared utility
    const { startDate: prevStartDate, endDate: prevEndDate } = getPreviousPeriodRange(timePeriod, now);

    // Calculate previous period transactions
    const prevFilteredTransactions = (transactions || []).filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      return txDate >= prevStartDate && txDate <= prevEndDate;
    });

    const prevIncome = prevFilteredTransactions.reduce((sum, tx) => {
      if (isTransferTransaction(tx)) return sum;
      return isCreditTransaction(tx) ? sum + getTransactionAmountAbs(tx) : sum;
    }, 0);

    const prevExpenses = prevFilteredTransactions.reduce((sum, tx) => {
      if (isTransferTransaction(tx)) return sum;
      const merchantName = (tx.merchantName || tx.name || '').toLowerCase();
      const isReceipt = Boolean(tx.isReceipt) || merchantName.includes('receipt');
      const isDebit = isReceipt || isDebitTransaction(tx);
      return isDebit ? sum + getTransactionAmountAbs(tx) : sum;
    }, 0);

    const prevNetChange = prevIncome - prevExpenses;

    // Balance at the start of previous period = balance at start of current period - net change in previous period
    const balanceAtStartOfPreviousPeriod = balanceAtStartOfCurrentPeriod - prevNetChange;

    // Calculate percentage change: ((current period start balance - previous period start balance) / previous period start balance) * 100
    let balanceChange = 0;

    if (balanceAtStartOfPreviousPeriod !== 0 && Math.abs(balanceAtStartOfPreviousPeriod) > 0.01) {
      balanceChange = ((balanceAtStartOfCurrentPeriod - balanceAtStartOfPreviousPeriod) / Math.abs(balanceAtStartOfPreviousPeriod)) * 100;
    } else if (balanceAtStartOfCurrentPeriod !== 0) {
      balanceChange = balanceAtStartOfCurrentPeriod > 0 ? 100 : -100;
    }

    // Use shared utility for comparison label
    const balanceChangeLabel = getComparisonLabel(timePeriod);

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

    // Determine status message regarding the score
    let statusMessage = "You need to improve.";
    if (financeScore >= 90) statusMessage = "You're doing excellent!";
    else if (financeScore >= 75) statusMessage = "You're on track.";
    else if (financeScore >= 50) statusMessage = "You're doing okay.";
    else if (financeScore >= 30) statusMessage = "Needs some attention.";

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
      totalBalance: plaidDerivedData?.totalAvailableBalance || plaidTotalBalance || 0,
      income,
      expenses,
      savings: savings, // Net cash flow (can be negative)
      incomeChange,
      expenseChange,
      savingsChange,
      financeScore,
      qualityLabel,
      statusMessage,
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
          whileHover={{ y: -5 }}
          transition={{ duration: 0.3 }}
          className="relative rounded-2xl overflow-hidden border border-slate-100 shadow-xl bg-white flex flex-col h-full hover:shadow-2xl transition-all duration-300"
        >
          {/* Vibrant Backdrop */}


          {/* Content */}
          <div className="relative z-10 p-4 flex flex-col h-full">
            <h3 className="text-slate-900 text-[18.5px] font-black tracking-tight mb-4">Total Balance</h3>
            <div className="mt-4 flex items-baseline gap-2 mb-3">
              <span className="text-[27px] font-black text-slate-900">
                {formatCurrency(financialData.totalBalance)}
              </span>
              <span className="text-slate-800 text-[10px] font-bold">USD</span>
            </div>
            <div className="flex-1"></div>
            {(financialData.balanceChange !== 0 || financialData.balanceChangeLabel) && (
              <div className="flex items-center gap-2 mt-auto">
                <span className={`text-[16.5px] font-black ${financialData.balanceChange > 0 ? 'text-emerald-600' : financialData.balanceChange < 0 ? 'text-rose-600' : 'text-slate-800'
                  }`}>
                  {financialData.balanceChange > 0 ? '+' : ''}{financialData.balanceChange.toFixed(2)}%
                </span>
                {financialData.balanceChangeLabel && (
                  <span className="text-slate-800 text-[10px] font-bold">
                    {financialData.balanceChangeLabel ? financialData.balanceChangeLabel.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : ''}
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
          whileHover={{ y: -5 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="md:col-span-3 relative rounded-2xl overflow-hidden border border-slate-100 shadow-xl bg-white flex flex-col h-full hover:shadow-2xl transition-all duration-300"
        >
          {/* Vibrant Backdrop */}


          {/* Content */}
          <div className="relative z-10 p-4 flex flex-col h-full">
            {/* Summary Header */}
            <div className="mb-4 flex-shrink-0 flex items-start justify-between">
              <h3 className="text-slate-900 text-[18.5px] font-black tracking-tight mt-[3px]">Summary</h3>

              {/* Time Period Selector inside Summary Box */}
              <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200 shadow-sm">
                {['week', 'month', 'year'].map((period) => (
                  <button
                    key={period}
                    onClick={() => onTimePeriodChange && onTimePeriodChange(period)}
                    className={`px-3 py-1 rounded-md text-[10px] font-black transition-all duration-300 ${timePeriod === period
                      ? 'bg-slate-200 text-slate-900 shadow-none'
                      : 'text-slate-600 hover:text-slate-900'
                      }`}
                  >
                    {period.charAt(0).toUpperCase() + period.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Three boxes in a row */}
            <div className="grid grid-cols-3 gap-3 flex-1">
              {/* Income Card */}
              <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-sm flex flex-col group transition-all duration-300 hover:shadow-md hover:-translate-y-0.5">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                  <p className="text-slate-900 text-sm font-black tracking-tight">Income</p>
                </div>

                <div className="flex-1 flex flex-col justify-end">
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <p className="text-[16.5px] font-black text-slate-900">
                      {formatCurrency(financialData.income)}
                    </p>
                    <span className={`px-1.5 py-0.5 rounded text-[8px] font-black ${financialData.incomeChange >= 0 ? 'bg-emerald-100/50 text-emerald-700' : 'bg-rose-100/50 text-rose-700'
                      }`}>
                      {financialData.incomeChange >= 0 ? '+' : '-'}{Math.abs(financialData.incomeChange).toFixed(0)}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Expense Card */}
              <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-sm flex flex-col group transition-all duration-300 hover:shadow-md hover:-translate-y-0.5">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingDown className="w-4 h-4 text-rose-600" />
                  <p className="text-slate-900 text-sm font-black tracking-tight">Expense</p>
                </div>

                <div className="flex-1 flex flex-col justify-end">
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <p className="text-[16.5px] font-black text-slate-900">
                      {formatCurrency(financialData.expenses)}
                    </p>
                    <span className={`px-1.5 py-0.5 rounded text-[8px] font-black ${financialData.expenseChange <= 0 ? 'bg-emerald-100/50 text-emerald-700' : 'bg-rose-100/50 text-rose-700'
                      }`}>
                      {financialData.expenseChange >= 0 ? '+' : ''}{financialData.expenseChange.toFixed(0)}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Cash Flow Card */}
              <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-sm flex flex-col group transition-all duration-300 hover:shadow-md hover:-translate-y-0.5">
                <div className="flex items-center gap-2 mb-2">
                  <ArrowUpDown className="w-4 h-4 text-slate-600" />
                  <p className="text-slate-900 text-sm font-black tracking-tight">Cash flow</p>
                </div>

                <div className="flex-1 flex flex-col justify-end">
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <p className="text-[16.5px] font-black text-slate-900">
                      {formatCurrency(financialData.savings)}
                    </p>
                    <span className={`px-1.5 py-0.5 rounded text-[8px] font-black ${financialData.savingsChange >= 0 ? 'bg-emerald-100/50 text-emerald-700' : 'bg-rose-100/50 text-rose-700'
                      }`}>
                      {financialData.savingsChange >= 0 ? '+' : '-'}{Math.abs(financialData.savingsChange).toFixed(0)}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Finance Score Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ y: -5 }}
          transition={{ duration: 0.3, delay: 0.2 }}
          className="relative rounded-2xl overflow-hidden shadow-lg flex flex-col h-full hover:shadow-2xl transition-all duration-300 group"
        >
          {/* Purple Gradient Background & bubbles */}
          <div className="absolute inset-0 bg-gradient-to-br from-[#c084fc] to-[#7c3aed]" />

          {/* Animated Shine effect */}
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: '100%' }}
            transition={{
              repeat: Infinity,
              repeatType: "loop",
              duration: 2,
              ease: "linear",
              repeatDelay: 3
            }}
            className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/10 to-transparent z-0 pointer-events-none"
          />

          {/* Top-right bubble */}
          <div className="absolute top-0 right-0 w-24 h-24 bg-white/20 rounded-full blur-xl transform translate-x-6 -translate-y-6" />

          {/* Bottom-right/middle bubble */}
          <div className="absolute bottom-12 right-6 w-16 h-16 bg-white/20 rounded-full blur-md" />

          {/* Bottom-left bubble */}
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/30 rounded-full blur-2xl transform -translate-x-6 translate-y-6" />

          {/* Content */}
          <div className="relative z-10 p-4 flex flex-col h-full text-white">
            {/* Header */}
            <div className="mb-4">
              <h3 className="text-white text-[18.5px] font-black tracking-tight">Financial Health</h3>
            </div>

            {/* Status & Score */}
            <div className="mt-2 flex-1">
              <div className="flex items-baseline justify-between mb-1">
                <p className="text-[27px] font-black">{financialData.qualityLabel}</p>
                <span className="text-[16.5px] font-black text-white tracking-tighter">{financialData.financeScore.toFixed(0)}%</span>
              </div>
            </div>

            {/* Progress Bar & Footer */}
            <div className="mt-4">
              <div className="relative w-full h-2 bg-white/30 rounded-full overflow-hidden mb-2">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${financialData.financeScore}%` }}
                  transition={{ duration: 1, delay: 0.5, ease: "easeOut" }}
                  className="absolute top-0 left-0 h-full bg-white rounded-full"
                />
              </div>
              <p className="text-[10px] font-bold text-white/80 tracking-tight">{financialData.statusMessage}</p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
