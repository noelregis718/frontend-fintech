import { useMemo } from 'react';
import {
  getTransactionAmountAbs,
  isDebitTransaction,
  isTransferTransaction,
  isCreditTransaction
} from '../../utils/transactionClassification';

export const useFinancialHealth = ({
  allTransactions,
  goals,
  totalBudget,
  periodSpending,
  categories
}) => {
  // Calculate days worked through the month
  const daysWorked = useMemo(() => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const daysPassed = Math.floor((now - startOfMonth) / (1000 * 60 * 60 * 24)) + 1;
    const totalDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return { days: daysPassed, total: totalDays, percentage: (daysPassed / totalDays) * 100 };
  }, []);

  // Calculate monthly expense ratio
  const monthlyExpenseRatio = useMemo(() => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    startOfMonth.setHours(0, 0, 0, 0);

    const currentMonthTransactions = (allTransactions || []).filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
      return txDate >= startOfMonth && txDate <= now;
    });

    const monthlyIncome = currentMonthTransactions.reduce((sum, tx) => {
      if (isTransferTransaction(tx)) return sum;
      if (isCreditTransaction(tx)) return sum + getTransactionAmountAbs(tx);
      return sum;
    }, 0);

    const monthlyExpenses = currentMonthTransactions.reduce((sum, tx) => {
      if (isTransferTransaction(tx)) return sum;
      const merchantName = String(tx.merchantName || tx.name || '').toLowerCase();
      const isReceipt = Boolean(tx.isReceipt) || merchantName.includes('receipt');
      if (isReceipt || isDebitTransaction(tx)) return sum + getTransactionAmountAbs(tx);
      return sum;
    }, 0);

    const expenseRatio = monthlyIncome > 0 ? Math.min((monthlyExpenses / monthlyIncome) * 100, 100) : 0;

    return {
      monthlyIncome,
      monthlyExpenses,
      expenseRatio: Math.round(expenseRatio),
      ratioPercentage: expenseRatio
    };
  }, [allTransactions]);

  // Calculate savings progress
  const savingsProgress = useMemo(() => {
    if (!goals || !Array.isArray(goals) || goals.length === 0) {
      return { totalSaved: 0, totalTarget: 0, progressPercentage: 0, hasGoals: false };
    }
    const activeGoals = goals.filter(goal => goal && !goal.isCompleted && goal.status !== 'completed' && goal.status !== 'deleted');
    if (activeGoals.length === 0) return { totalSaved: 0, totalTarget: 0, progressPercentage: 0, hasGoals: false };

    const totalSaved = activeGoals.reduce((sum, goal) => sum + parseFloat(goal.currentAmount || goal.amountSaved || goal.saved || 0), 0);
    const totalTarget = activeGoals.reduce((sum, goal) => sum + parseFloat(goal.targetAmount || goal.target || goal.goalAmount || 0), 0);
    const progressPercentage = totalTarget > 0 ? Math.min((totalSaved / totalTarget) * 100, 100) : 0;

    return { totalSaved, totalTarget, progressPercentage: Math.round(progressPercentage), hasGoals: true, activeGoalsCount: activeGoals.length };
  }, [goals]);

  // Financial Health Score
  const financialHealthScore = useMemo(() => {
    const expenseRatioPercentage = monthlyExpenseRatio.expenseRatio || 0;
    let expenseScore = 0;
    if (expenseRatioPercentage <= 50) expenseScore = 40;
    else if (expenseRatioPercentage <= 70) expenseScore = 40 - ((expenseRatioPercentage - 50) * 0.5);
    else if (expenseRatioPercentage <= 90) expenseScore = 30 - ((expenseRatioPercentage - 70) * 0.5);
    else if (expenseRatioPercentage <= 100) expenseScore = 20 - ((expenseRatioPercentage - 90) * 1);
    else expenseScore = Math.max(0, 10 - ((expenseRatioPercentage - 100) * 0.2));
    
    expenseScore = Math.round(Math.max(0, Math.min(40, expenseScore)));

    const monthlyIncome = monthlyExpenseRatio.monthlyIncome || 0;
    const monthlyExpenses = monthlyExpenseRatio.monthlyExpenses || 0;
    const savingsAmount = monthlyIncome - monthlyExpenses;
    const savingsRate = monthlyIncome > 0 ? (savingsAmount / monthlyIncome) * 100 : 0;

    let savingsScore = 0;
    if (savingsRate >= 20) savingsScore = 30;
    else if (savingsRate >= 15) savingsScore = 25;
    else if (savingsRate >= 10) savingsScore = 20;
    else if (savingsRate >= 5) savingsScore = 15;
    else if (savingsRate > 0) savingsScore = 10;
    else savingsScore = 0;

    let budgetScore = 10;
    if (totalBudget > 0 && periodSpending > 0) {
      const budgetUtilization = (periodSpending / totalBudget) * 100;
      if (budgetUtilization <= 80) budgetScore = 20;
      else if (budgetUtilization <= 90) budgetScore = 18;
      else if (budgetUtilization <= 100) budgetScore = 15;
      else if (budgetUtilization <= 110) budgetScore = 10;
      else if (budgetUtilization <= 120) budgetScore = 5;
      else budgetScore = 0;
    }

    let emergencyFundScore = 0;
    if (savingsProgress.hasGoals && savingsProgress.totalSaved > 0 && monthlyExpenses > 0) {
      const monthsCovered = savingsProgress.totalSaved / monthlyExpenses;
      if (monthsCovered >= 6) emergencyFundScore = 10;
      else if (monthsCovered >= 3) emergencyFundScore = 8;
      else if (monthsCovered >= 1) emergencyFundScore = 5;
      else emergencyFundScore = 2;
    }

    const totalScore = expenseScore + savingsScore + budgetScore + emergencyFundScore;
    const roundedScore = Math.round(Math.max(0, Math.min(100, totalScore)));

    let healthLevel = 'Poor';
    if (roundedScore >= 80) healthLevel = 'Excellent';
    else if (roundedScore >= 65) healthLevel = 'Good';
    else if (roundedScore >= 50) healthLevel = 'Fair';

    return { score: roundedScore, healthLevel, expenseScore, savingsScore, budgetScore, emergencyFundScore, hasData: monthlyIncome > 0 || totalBudget > 0 };
  }, [monthlyExpenseRatio, savingsProgress, totalBudget, periodSpending]);

  const budgetBurnRate = useMemo(() => {
    if (!daysWorked || daysWorked.days === 0) return { daily: 0, formatted: '$0/day', monthlyExpenses: 0, monthlyBudget: 0 };
    const monthlyExpenses = monthlyExpenseRatio?.monthlyExpenses || 0;
    const dailyBurnRate = monthlyExpenses / daysWorked.days;
    const dailyLimit = totalBudget / daysWorked.total;
    return {
      daily: dailyBurnRate,
      formatted: `$${Math.round(dailyBurnRate)}/day`,
      dailyLimit,
      formattedLimit: `$${Math.round(dailyLimit)}/day`,
      monthlyExpenses,
      monthlyBudget: totalBudget
    };
  }, [monthlyExpenseRatio, totalBudget, daysWorked]);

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

  const spendingVsIncomeData = useMemo(() => {
    if (!allTransactions || !Array.isArray(allTransactions)) {
      return [];
    }
    
    const months = [];
    const now = new Date();
    const allValues = [];
    for (let i = 2; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mTx = allTransactions.filter(tx => {
        const d = new Date(tx.date || tx.createdAt);
        return d.getMonth() === date.getMonth() && d.getFullYear() === date.getFullYear();
      });
      const inc = mTx.reduce((s, t) => isCreditTransaction(t) ? s + getTransactionAmountAbs(t) : s, 0);
      const spd = mTx.reduce((s, t) => isDebitTransaction(t) ? s + getTransactionAmountAbs(t) : s, 0);
      allValues.push(inc, spd);
    }
    const maxVal = Math.max(...allValues, 1);
    for (let i = 2; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mTx = allTransactions.filter(tx => {
        const d = new Date(tx.date || tx.createdAt);
        return d.getMonth() === date.getMonth() && d.getFullYear() === date.getFullYear();
      });
      const inc = mTx.reduce((s, t) => isCreditTransaction(t) ? s + getTransactionAmountAbs(t) : s, 0);
      const spd = mTx.reduce((s, t) => isDebitTransaction(t) ? s + getTransactionAmountAbs(t) : s, 0);
      months.push({
        name: new Intl.DateTimeFormat('en-US', { month: 'short' }).format(date),
        income: Math.round((inc / maxVal) * 50 * 10) / 10,
        spending: Math.round((spd / maxVal) * 50 * 10) / 10
      });
    }
    return months;
  }, [allTransactions]);

  return {
    daysWorked,
    monthlyExpenseRatio,
    savingsProgress,
    financialHealthScore,
    budgetBurnRate,
    last7DaysSpending,
    spendingVsIncomeData
  };
};
