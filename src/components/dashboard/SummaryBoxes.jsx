import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Plus, ArrowRight, MoreVertical, Eye, EyeOff } from 'lucide-react';
import { TrendingUp, TrendingDown, ArrowUpDown, Activity, ArrowUpRight } from 'lucide-react';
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
  onTimePeriodChange,
  plaidAccounts = [],
  user,
  onIncomeClick,
  healthScoreData = null
}) {
  const [showCardDetails, setShowCardDetails] = useState(false);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const navigate = useNavigate();

  // Filter for valid accounts to display as cards
  // If no accounts, use a default placeholder
  const cards = useMemo(() => {
    // Explicit cards based on user image
    // Filter for valid credit accounts to display as cards
    const creditAccounts = (plaidAccounts || []).filter(acc =>
      acc.type === 'credit' || acc.subtype === 'credit card'
    );

    if (creditAccounts.length > 0) {
      return creditAccounts.map(acc => {
        // Deduce brand from name or institution
        let brand = 'CREDIT CARD';
        const nameUpper = (acc.name || '').toUpperCase();
        const instUpper = (acc.institutionName || '').toUpperCase();

        if (nameUpper.includes('VISA') || instUpper.includes('VISA')) brand = 'VISA';
        else if (nameUpper.includes('AMEX') || nameUpper.includes('AMERICAN EXPRESS') || instUpper.includes('AMEX')) brand = 'AMEX';
        else if (nameUpper.includes('MASTERCARD') || instUpper.includes('MASTERCARD')) brand = 'MASTERCARD';
        else if (nameUpper.includes('DISCOVER') || instUpper.includes('DISCOVER')) brand = 'DISCOVER';
        else if (acc.institutionName) brand = acc.institutionName.toUpperCase();

        // Construct display name with institution if not already present
        let displayName = acc.name || 'Credit Card';
        if (acc.institutionName && !displayName.toUpperCase().includes(acc.institutionName.toUpperCase())) {
          displayName = `${acc.institutionName} ${displayName}`;
        }

        // Use the requested sleek purple gradient theme - MORE PURPLE as requested
        return {
          id: acc.id,
          mask: acc.mask || '****',
          name: displayName,
          balance: acc.balances?.current || 0,
          available: acc.balances?.available || 0,
          type: acc.type,
          subtype: acc.subtype,
          brand: brand,
          bg: 'bg-gradient-to-br from-[#4c1d95] via-[#6d28d9] to-[#8b5cf6] shadow-xl border border-white/10', // Deep purple to violet
          text: 'text-white',
          accentBg: 'bg-white/10',
          eyeBg: 'bg-white/20',
          owners: acc.owners
        };
      });
    }

    // Default placeholder if no real accounts found, also styled with the theme
    return [
      {
        id: 'placeholder-card',
        mask: '0000',
        name: 'Connect Your Card',
        balance: 0.00,
        available: 0.00,
        type: 'credit',
        subtype: 'credit card',
        brand: 'ANKFIN',
        bg: 'bg-gradient-to-br from-[#4c1d95] via-[#6d28d9] to-[#8b5cf6] shadow-xl border border-white/10', // Deep purple to violet
        text: 'text-white',
        accentBg: 'bg-white/10',
        eyeBg: 'bg-white/20'
      }
    ];
  }, [plaidAccounts, plaidTotalBalance]);

  // Handle cyclic navigation
  const nextCard = (e) => {
    e.stopPropagation();
    setCurrentCardIndex((prev) => (prev + 1) % cards.length);
  };

  const prevCard = (e) => {
    e.stopPropagation();
    setCurrentCardIndex((prev) => (prev - 1 + cards.length) % cards.length);
  };

  const currentCard = cards[currentCardIndex] || cards[0];
  const cardMask = currentCard.mask || '****';
  const cardBalance = currentCard.balances?.current || currentCard.balance || plaidTotalBalance;

  // Format card number grouping
  const formattedMask = `**** **** **** ${cardMask}`;

  // Use owner name from card if available (Plaid data), otherwise user name
  const cardHolderName = (currentCard.owners && currentCard.owners.length > 0 && currentCard.owners[0].names && currentCard.owners[0].names.length > 0)
    ? currentCard.owners[0].names[0]
    : (user?.fullName || user?.full_name || '');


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
    // CUSTOM LOGIC: Filter Total Balance to ONLY include Bank Accounts (Depository)
    // Excludes Credit Cards (type 'credit') from the total.
    const bankOnlyBalance = (plaidAccounts || [])
      .filter(acc => (acc.type === 'depository' || acc.accountType === 'depository'))
      .reduce((sum, acc) => {
        const balance = acc.balances?.available ?? acc.balances?.current ?? acc.availableBalance ?? acc.currentBalance ?? 0;
        return sum + balance;
      }, 0);

    // Use the filtered bank balance if accounts data exists, otherwise fallback
    const currentBalance = (plaidAccounts && plaidAccounts.length > 0)
      ? bankOnlyBalance
      : (plaidDerivedData?.totalAvailableBalance || plaidTotalBalance || 0);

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
    if (currentBalance > 10000) financeScore += 20;
    else if (currentBalance > 5000) financeScore += 15;
    else if (currentBalance > 1000) financeScore += 10;
    else if (currentBalance > 0) financeScore += 5;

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
      totalBalance: currentBalance,
      income,
      expenses,
      savings: savings, // Net cash flow (can be negative)
      incomeChange,
      expenseChange,
      savingsChange,
      financeScore: healthScoreData?.score ?? financeScore,
      qualityLabel: healthScoreData?.level ?? qualityLabel,
      statusMessage: healthScoreData?.message ?? statusMessage,
      balanceChange,
      balanceChangeLabel
    };
  }, [transactions, plaidTotalBalance, plaidDerivedData, timePeriod, plaidAccounts, healthScoreData]);

  const formatCurrency = (amount) => {
    return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <div>
      {/* All boxes in one row */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        {/* Total Balance Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ y: -5 }}
          transition={{ duration: 0.3 }}
          className="md:col-span-2 relative rounded-2xl overflow-hidden border border-slate-100 shadow-xl bg-white flex flex-col h-full hover:shadow-2xl transition-all duration-300"
        >
          {/* Content */}
          <div className="relative z-10 p-4 flex flex-col h-full">
            <h3 className="text-slate-900 text-[17px] font-black tracking-tight mb-4">Total Balance</h3>
            <div className="mt-4 flex items-baseline gap-2 mb-3">
              <span className="text-[24px] font-black text-slate-900">
                {formatCurrency(financialData.totalBalance)}
              </span>
              <span className="text-slate-800 text-[9px] font-bold">USD</span>
            </div>
            <div className="flex-1"></div>
            {(financialData.balanceChange !== 0 || financialData.balanceChangeLabel) && (
              <div className="flex items-center gap-2 mt-auto">
                <span className={`text-[15px] font-black ${financialData.balanceChange > 0 ? 'text-emerald-600' : financialData.balanceChange < 0 ? 'text-rose-600' : 'text-slate-800'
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
          className="md:col-span-7 relative rounded-2xl overflow-hidden border border-slate-100 shadow-xl bg-white flex flex-col h-full hover:shadow-2xl transition-all duration-300"
        >
          {/* Content */}
          <div className="relative z-10 p-4 flex flex-col h-full">
            {/* Summary Header */}
            <div className="mb-4 flex-shrink-0 flex items-start justify-between">
              <h3 className="text-slate-900 text-[17px] font-black tracking-tight mt-[3px]">Summary</h3>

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

            {/* Four boxes in a row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 flex-1">
              {/* Income Card */}
              <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-sm flex flex-col group transition-all duration-300 hover:shadow-md hover:-translate-y-0.5">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-emerald-600" />
                    <p className="text-slate-900 text-[13px] font-black tracking-tight whitespace-nowrap">Income</p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onIncomeClick && onIncomeClick();
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 hover:bg-slate-100 rounded-md transition-all duration-300"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 hover:text-indigo-600" />
                  </button>
                </div>

                <div className="flex-1 flex flex-col justify-end">
                  <div className="flex items-baseline justify-between w-full">
                    <p className="relative top-[2px] text-[15.5px] font-black text-slate-900">
                      {formatCurrency(financialData.income)}
                    </p>
                    <span className={`relative -top-[1px] px-1.5 py-0.5 rounded text-[8px] font-black whitespace-nowrap ${financialData.incomeChange >= 0 ? 'bg-emerald-100/50 text-emerald-700' : 'bg-rose-100/50 text-rose-700'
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
                  <p className="text-slate-900 text-[13px] font-black tracking-tight whitespace-nowrap">Expense</p>
                </div>

                <div className="flex-1 flex flex-col justify-end">
                  <div className="flex items-baseline justify-between w-full">
                    <p className="relative top-[2px] text-[15.5px] font-black text-slate-900">
                      {formatCurrency(financialData.expenses)}
                    </p>
                    <span className={`relative -top-[1px] px-1.5 py-0.5 rounded text-[8px] font-black whitespace-nowrap ${financialData.expenseChange <= 0 ? 'bg-emerald-100/50 text-emerald-700' : 'bg-rose-100/50 text-rose-700'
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
                  <p className="text-slate-900 text-[13px] font-black tracking-tight whitespace-nowrap">Cash flow</p>
                </div>

                <div className="flex-1 flex flex-col justify-end">
                  <div className="flex items-baseline justify-between w-full">
                    <p className="relative top-[2px] text-[15.5px] font-black text-slate-900">
                      {formatCurrency(financialData.savings)}
                    </p>
                    <span className={`relative -top-[1px] px-1.5 py-0.5 rounded text-[8px] font-black whitespace-nowrap ${financialData.savingsChange >= 0 ? 'bg-emerald-100/50 text-emerald-700' : 'bg-rose-100/50 text-rose-700'
                      }`}>
                      {financialData.savingsChange >= 0 ? '+' : '-'}{Math.abs(financialData.savingsChange).toFixed(0)}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Financial Health Score (New 4th Box) */}
              <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-sm flex flex-col group transition-all duration-300 hover:shadow-md hover:-translate-y-0.5">
                <div className="flex items-center gap-2 mb-2">
                  <Activity className="w-4 h-4 text-purple-600" />
                  <p className="text-slate-900 text-[13px] font-black tracking-tight whitespace-nowrap">Score</p>
                </div>

                <div className="flex-1 flex flex-col justify-end">
                  <div className="flex items-baseline justify-between w-full">
                    <p className="relative top-[2px] text-[15.5px] font-black text-slate-900">
                      {financialData.financeScore}/100
                    </p>
                    <span className={`relative -top-[1px] px-1.5 py-0.5 rounded text-[8px] font-black whitespace-nowrap ${financialData.financeScore >= 80 ? 'bg-emerald-100/50 text-emerald-700' : financialData.financeScore >= 50 ? 'bg-amber-100/50 text-amber-700' : 'bg-rose-100/50 text-rose-700'
                      }`}>
                      {financialData.qualityLabel}
                    </span>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </motion.div>

        {/* Credit Card Hub - Visa Style or Add Card */}
        {cards.length > 0 ? (
          <motion.div
            key={currentCardIndex}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            whileHover={{ y: -5 }}
            transition={{ duration: 0.3 }}
            onClick={() => navigate('/card-details', { state: { card: currentCard, transactions } })}
            className={`md:col-span-3 relative rounded-2xl overflow-hidden shadow-xl flex flex-col h-full hover:shadow-2xl transition-all duration-300 group ${currentCard.bg || 'bg-[#CDEE66]'} cursor-pointer`}
          >
            {/* Card Content */}
            <div className={`relative z-10 p-3.5 flex flex-col justify-between h-full ${currentCard.text || 'text-[#1A237E]'}`}>

              {/* Top Row: Brand & Eye */}
              <div className="flex items-start justify-between mb-1">
                <div className="flex flex-col">
                  <h3 className={`text-base font-black italic tracking-tighter ${currentCard.text || 'text-[#1A237E]'}`}>
                    {currentCard.brand || 'VISA'}
                  </h3>
                  <span className="text-[8px] font-bold opacity-60 uppercase tracking-widest -mt-0.5">{currentCard.name}</span>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowCardDetails(!showCardDetails);
                  }}
                  className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors shadow-sm ${currentCard.eyeBg || 'bg-[#FFF176] hover:bg-[#FFF59D]'}`}
                >
                  {showCardDetails ? (
                    <EyeOff className={`w-3.5 h-3.5 ${currentCard.text || 'text-[#1A237E]'}`} />
                  ) : (
                    <Eye className={`w-3.5 h-3.5 ${currentCard.text || 'text-[#1A237E]'}`} />
                  )}
                </button>
              </div>

              {/* Middle: Card Number - Left Aligned */}
              <div className="flex-1 flex items-center justify-start my-1">
                <p className="font-mono text-sm font-bold tracking-[0.2em] opacity-90 whitespace-nowrap">
                  {formattedMask}
                </p>
              </div>

              {/* Bottom: Holder & Expiry */}
              <div className="flex justify-between items-end mt-auto">
                <div className="flex flex-col">
                  <span className="text-[8px] opacity-60 mb-0.5 font-bold uppercase tracking-wider">Card Holder</span>
                  <span className="text-[13px] font-bold leading-none">{cardHolderName}</span>
                </div>
                <div className="flex items-center gap-1.5 mb-0.5">
                  {cards.length > 1 && cards.map((_, i) => (
                    <div key={i} className={`w-1 h-1 rounded-full ${i === currentCardIndex ? 'bg-white' : 'bg-white/30'}`} />
                  ))}
                </div>
                <div className="flex flex-col items-end">
                  <span className="text-[8px] opacity-60 mb-0.5 font-bold uppercase tracking-wider">Expires</span>
                  <span className="text-[13px] font-bold font-mono leading-none">
                    <span>{showCardDetails ? "N/A" : "**/**"}</span>
                  </span>
                </div>
              </div>

              {/* Navigation Arrows */}
              {cards.length > 1 && (
                <div className="absolute top-1/2 -translate-y-1/2 left-0 right-0 flex justify-between px-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                  <button
                    onClick={(e) => { e.stopPropagation(); prevCard(e); }}
                    className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/40 transition-colors pointer-events-auto"
                  >
                    <ArrowRight className="w-4 h-4 text-white rotate-180" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); nextCard(e); }}
                    className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/40 transition-colors pointer-events-auto"
                  >
                    <ArrowRight className="w-4 h-4 text-white" />
                  </button>
                </div>
              )}

            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ y: -5, scale: 1.02 }}
            transition={{ duration: 0.3 }}
            onClick={() => navigate('/add-account')} // Hypothetical route or modal trigger
            className="md:col-span-3 relative rounded-2xl overflow-hidden shadow-sm border-2 border-dashed border-slate-300 flex flex-col h-full bg-slate-50 hover:bg-slate-100 items-center justify-center cursor-pointer transition-colors group"
          >
            <div className="p-6 text-center">
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm mx-auto mb-3 group-hover:scale-110 transition-transform">
                <Plus className="w-6 h-6 text-indigo-600" />
              </div>
              <h3 className="text-slate-900 text-sm font-bold mb-1">Add Credit Card</h3>
              <p className="text-[10px] text-slate-500 max-w-[140px] mx-auto leading-tight">
                Connect your card to track expenses and manage payments.
              </p>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
