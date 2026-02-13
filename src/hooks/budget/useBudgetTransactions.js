import { useMemo } from 'react';
import { format } from 'date-fns';
import {
  getTransactionAmountAbs,
  isDebitTransaction,
  isTransferTransaction,
  isCreditTransaction
} from '../../utils/transactionClassification';

export const useBudgetTransactions = ({
  isAuthenticated,
  contextTransactions,
  hookTransactions,
  receipts,
  bills,
  categories,
  selectedMonth,
  timePeriod,
  aiRecommendations,
  categorySpendingData,
  budget
}) => {
  // Combine all transaction sources
  const allTransactions = useMemo(() => {
    const combined = [
      ...(Array.isArray(contextTransactions) ? contextTransactions : []),
      ...(Array.isArray(hookTransactions) ? hookTransactions : []),
      ...(Array.isArray(receipts) ? receipts.map(receipt => ({
        id: `receipt_${receipt.id || receipt._id || Date.now()}`,
        amount: -(Math.abs(typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0))),
        date: receipt.date || receipt.uploadDate || receipt.createdAt || new Date().toISOString(),
        description: receipt.vendorName || receipt.merchant || receipt.description || 'Receipt',
        merchant: receipt.vendorName || receipt.merchant || 'Receipt',
        category: receipt.category || 'Other',
        type: 'expense',
        transaction_type: 'debit',
        source: 'receipt',
        receipt_id: receipt.id || receipt._id,
        account_name: 'Receipt',
        isReceipt: true
      })) : []),
      // Include "proper" paid bills that match budget categories
      ...(Array.isArray(bills) ? bills.filter(bill => {
        if (bill.status !== 'paid') return false;
        const billCategory = (bill.category || '').toLowerCase();
        const billName = (bill.name || bill.vendor || '').toLowerCase();
        const budgetCategoryNames = (categories || []).map(cat =>
          (cat.name || cat.category || 'Uncategorized').toLowerCase().trim()
        );
        return budgetCategoryNames.some(budgetCat => {
          if (!budgetCat || budgetCat === 'uncategorized') return false;
          if (billCategory === budgetCat ||
            billCategory.includes(budgetCat) ||
            budgetCat.includes(billCategory) ||
            billName.includes(budgetCat)) return true;

          const commonMatches = {
            'food': ['dining', 'restaurant', 'groceries', 'supermarket', 'eats', 'grubhub', 'doordash', 'uber eats'],
            'drinks': ['starbucks', 'coffee', 'cafe', 'bar', 'pub', 'dunkin'],
            'clothes': ['clothing', 'apparel', 'fashion', 'zara', 'h&m', 'nike', 'adidas', 'shopping'],
            'subscription': ['subscrip', 'netflix', 'spotify', 'icloud', 'prime', 'apple', 'google', 'subscription'],
            'transport': ['uber', 'lyft', 'taxi', 'metro', 'train', 'bus', 'fuel', 'gas'],
            'housing': ['rent', 'mortgage', 'airbnb', 'hotel'],
            'tech': ['laptop', 'computer', 'software', 'digital', 'electronics', 'best buy', 'apple']
          };

          for (const [key, values] of Object.entries(commonMatches)) {
            if (budgetCat.includes(key)) {
              if (values.some(v => billCategory.includes(v) || billName.includes(v))) {
                return true;
              }
            }
          }
          return false;
        });
      }).map(bill => ({
        id: `bill_${bill.id || bill._id || Date.now()}`,
        amount: -(Math.abs(bill.amount || 0)),
        date: bill.lastPaidDate || bill.nextDueDate || bill.dueDate,
        description: bill.name || bill.vendor || 'Bill Payment',
        category: bill.category || 'Bills & Utilities',
        type: 'expense',
        transaction_type: 'debit',
        source: 'bill',
        isBill: true
      })) : [])
    ];

    const unique = combined.filter((tx, index, self) =>
      index === self.findIndex(t => t.id === tx.id)
    ).sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));

    return unique;
  }, [contextTransactions, hookTransactions, receipts, bills, categories]);

  const transactions = allTransactions;

  // Get budget category names for filtering
  const budgetCategoryNames = useMemo(() => {
    if (!categories || categories.length === 0) return [];
    return categories.map(cat =>
      (cat.name || cat.category || 'Uncategorized').toLowerCase()
    );
  }, [categories]);

  // Helper function to check if transaction matches budget category
  const matchesBudgetCategory = (tx) => {
    if (budgetCategoryNames.length === 0) return false;
    const txCategory = (tx.category || tx.merchantCategory || 'Uncategorized').toLowerCase().trim();
    if (!txCategory || txCategory === 'uncategorized') return false;

    return budgetCategoryNames.some(budgetCat => {
      const normalizedBudgetCat = budgetCat.toLowerCase().trim();
      if (txCategory === normalizedBudgetCat) return true;
      if (txCategory.includes(normalizedBudgetCat) || normalizedBudgetCat.includes(txCategory)) return true;
      
      const commonMatches = {
        'food': ['dining', 'restaurant', 'groceries', 'food'],
        'coffee': ['cafe', 'coffee', 'beverage'],
        'travel': ['travel', 'trip', 'hotel', 'flight'],
        'taxi': ['taxi', 'uber', 'lyft', 'transport', 'ride'],
      };

      for (const [key, values] of Object.entries(commonMatches)) {
        if (normalizedBudgetCat.includes(key) && values.some(v => txCategory.includes(v))) return true;
        if (txCategory.includes(key) && values.some(v => normalizedBudgetCat.includes(v))) return true;
      }
      return false;
    });
  };

  // Calculate date range based on time period
  const getDateRange = useMemo(() => {
    const referenceDate = new Date(selectedMonth);
    const now = new Date();
    referenceDate.setHours(23, 59, 59, 999);

    switch (timePeriod) {
      case 'day':
        const startOfDay = new Date(referenceDate);
        startOfDay.setHours(0, 0, 0, 0);
        return { start: startOfDay, end: referenceDate };
      case 'week':
        const startOfWeek = new Date(referenceDate);
        startOfWeek.setDate(startOfWeek.getDate() - 6);
        startOfWeek.setHours(0, 0, 0, 0);
        return { start: startOfWeek, end: referenceDate };
      case 'month':
        const startOfMonth = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), 1);
        startOfMonth.setHours(0, 0, 0, 0);
        const endOfMonth = new Date(referenceDate.getFullYear(), referenceDate.getMonth() + 1, 0);
        endOfMonth.setHours(23, 59, 59, 999);
        return { start: startOfMonth, end: endOfMonth };
      case 'year':
        const startOfYear = new Date(referenceDate.getFullYear(), 0, 1);
        startOfYear.setHours(0, 0, 0, 0);
        const endOfYear = new Date(referenceDate.getFullYear(), 11, 31, 23, 59, 59, 999);
        return { start: startOfYear, end: endOfYear };
      case 'all':
        return { start: new Date(0), end: now };
      default:
        const defStart = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), 1);
        defStart.setHours(0, 0, 0, 0);
        const defEnd = new Date(referenceDate.getFullYear(), referenceDate.getMonth() + 1, 0);
        defEnd.setHours(23, 59, 59, 999);
        return { start: defStart, end: defEnd };
    }
  }, [timePeriod, selectedMonth]);

  // Calculate spending for selected period
  const periodSpending = useMemo(() => {
    if (!transactions || transactions.length === 0) return 0;
    const filteredTransactions = transactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      return txDate >= getDateRange.start && txDate <= getDateRange.end;
    });

    return filteredTransactions.reduce((sum, tx) => {
      if (isTransferTransaction(tx)) return sum;
      if (!isDebitTransaction(tx)) return sum;
      const merchantName = String(tx.merchantName || tx.name || '').toLowerCase();
      const isReceipt = Boolean(tx.isReceipt) || merchantName.includes('receipt');
      const isExpense = isReceipt || isDebitTransaction(tx);
      const amountAbs = getTransactionAmountAbs(tx);
      return isExpense && amountAbs > 0 ? sum + amountAbs : sum;
    }, 0);
  }, [transactions, getDateRange]);

  // Line graph data
  const lineGraphData = useMemo(() => {
    if (!transactions || transactions.length === 0) return [];
    const { start, end } = getDateRange;

    const filteredTransactions = transactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      const inDateRange = txDate >= start && txDate <= end;
      if (!inDateRange) return false;
      if (isTransferTransaction(tx)) return false;
      if (!isDebitTransaction(tx)) return false;
      return matchesBudgetCategory(tx);
    });

    if (timePeriod === 'day') {
      const hours = Array.from({ length: 24 }, (_, i) => i);
      return hours.map((hour) => {
        const hourStart = new Date(start);
        hourStart.setHours(hour, 0, 0, 0);
        const hourEnd = new Date(hourStart);
        hourEnd.setHours(hour, 59, 59, 999);
        const spending = filteredTransactions.filter(tx => {
          const txDate = new Date(tx.date || tx.createdAt);
          return txDate >= hourStart && txDate <= hourEnd;
        }).reduce((sum, tx) => sum + getTransactionAmountAbs(tx), 0);
        return { day: `${hour}:00`, spending };
      });
    } else if (timePeriod === 'week') {
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const weekStart = new Date(start);
      // Adjust to Monday if needed, but the current logic seems to use last 7 days
      return days.map((dayName, index) => {
        const dayStart = new Date(weekStart);
        dayStart.setDate(dayStart.getDate() + index);
        const dayEnd = new Date(dayStart);
        dayEnd.setHours(23, 59, 59, 999);
        const spending = filteredTransactions.filter(tx => {
          const txDate = new Date(tx.date || tx.createdAt);
          return txDate >= dayStart && txDate <= dayEnd;
        }).reduce((sum, tx) => sum + getTransactionAmountAbs(tx), 0);
        return { day: dayName, spending };
      });
    } else if (timePeriod === 'month') {
      const weeks = [];
      let currentWeekStart = new Date(start);
      while (currentWeekStart <= end) {
        let weekEnd = new Date(currentWeekStart);
        weekEnd.setDate(weekEnd.getDate() + 6);
        weekEnd.setHours(23, 59, 59, 999);
        if (weekEnd > end) weekEnd = new Date(end);
        const spending = filteredTransactions.filter(tx => {
          const txDate = new Date(tx.date || tx.createdAt);
          return txDate >= currentWeekStart && txDate <= weekEnd;
        }).reduce((sum, tx) => sum + getTransactionAmountAbs(tx), 0);
        weeks.push({ day: `W${weeks.length + 1}`, spending });
        currentWeekStart = new Date(weekEnd);
        currentWeekStart.setDate(currentWeekStart.getDate() + 1);
        currentWeekStart.setHours(0, 0, 0, 0);
      }
      return weeks;
    } else if (timePeriod === 'year') {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return months.map((monthName, index) => {
        const monthStart = new Date(start.getFullYear(), index, 1);
        const monthEnd = new Date(start.getFullYear(), index + 1, 0);
        const spending = filteredTransactions.filter(tx => {
          const txDate = new Date(tx.date || tx.createdAt);
          return txDate >= monthStart && txDate <= monthEnd;
        }).reduce((sum, tx) => sum + getTransactionAmountAbs(tx), 0);
        return { day: monthName, spending };
      });
    } else {
      // all - yearly
      const years = [];
      let currentYear = start.getFullYear();
      while (currentYear <= end.getFullYear()) {
        const yearStart = new Date(currentYear, 0, 1);
        const yearEnd = new Date(currentYear, 11, 31, 23, 59, 59, 999);
        const spending = filteredTransactions.filter(tx => {
          const txDate = new Date(tx.date || tx.createdAt);
          return txDate >= yearStart && txDate <= yearEnd;
        }).reduce((sum, tx) => sum + getTransactionAmountAbs(tx), 0);
        years.push({ day: currentYear.toString(), spending });
        currentYear++;
      }
      return years;
    }
  }, [transactions, getDateRange, matchesBudgetCategory, timePeriod]);

  // Y-Axis Domain Logic
  const totalBudget = useMemo(() => {
    // Use the explicit budget amount from the backend if available
    const explicitAmount = parseFloat(
      budget?.amount || 
      budget?.totalAmount || 
      budget?.totalBudget || 
      budget?.budgetAmount || 
      0
    );

    if (explicitAmount > 0) return explicitAmount;

    // Fallback to summing categories if no top-level amount is set
    if (!categories || categories.length === 0) return 0;
    return categories.reduce((sum, cat) => sum + parseFloat(cat.budgetAmount || cat.budget || cat.allocated || 0), 0);
  }, [categories, budget]);

  const { yAxisDomain, yAxisTicks } = useMemo(() => {
    const maxValue = Math.max(...lineGraphData.map(d => d.spending || 0), totalBudget);
    let roundedMax;
    if (maxValue <= 10) roundedMax = Math.ceil(maxValue);
    else if (maxValue <= 50) roundedMax = Math.ceil(maxValue / 5) * 5;
    else if (maxValue <= 100) roundedMax = Math.ceil(maxValue / 10) * 10;
    else if (maxValue <= 500) roundedMax = Math.ceil(maxValue / 25) * 25;
    else roundedMax = Math.ceil(maxValue / 50) * 50;
    const domain = [0, Math.max(roundedMax, 50)];
    const ticks = Array.from({ length: 5 }, (_, i) => Math.round((domain[1] / 4) * i));
    return { yAxisDomain: domain, yAxisTicks: ticks };
  }, [lineGraphData, totalBudget]);

  // Donut chart data
  const donutChartData = useMemo(() => {
    if (!transactions || transactions.length === 0 || !categories || categories.length === 0) return [];
    const { start, end } = getDateRange;
    const filtered = transactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      return txDate >= start && txDate <= end && !isTransferTransaction(tx) && isDebitTransaction(tx) && matchesBudgetCategory(tx);
    });
    const map = new Map();
    filtered.forEach(tx => {
      const amt = getTransactionAmountAbs(tx);
      const cat = (tx.category || 'Other').toLowerCase();
      map.set(cat, (map.get(cat) || 0) + amt);
    });
    const colors = ['#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#6366F1'];
    return categories.map((cat, i) => {
      const name = (cat.name || cat.category || 'Other').toLowerCase();
      const spent = map.get(name) || 0;
      return { label: cat.name || cat.category || 'Other', value: spent, color: colors[i % colors.length] };
    }).filter(item => item.value > 0).sort((a, b) => b.value - a.value).slice(0, 6);
  }, [transactions, categories, getDateRange, matchesBudgetCategory]);

  // Latest Expenses
  const latestExpenses = useMemo(() => {
    if (!transactions || transactions.length === 0) return [];
    return transactions.filter(tx => !isTransferTransaction(tx) && isDebitTransaction(tx) && matchesBudgetCategory(tx))
      .sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt))
      .slice(0, 5)
      .map(tx => ({
        date: format(new Date(tx.date || tx.createdAt), 'MM/dd/yy'),
        description: tx.description || tx.merchantName || tx.name || 'Transaction',
        amount: getTransactionAmountAbs(tx),
        category: tx.category || 'Other'
      }));
  }, [transactions, matchesBudgetCategory]);

  // Budget Categories Data (merged with AI)
  const budgetCategoriesData = useMemo(() => {
    if (!categories || categories.length === 0) return { dashBudges: [], trakletCategories: [] };
    const { start, end } = getDateRange;
    const filtered = transactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      return txDate >= start && txDate <= end;
    });

    const allCategories = categories.map(cat => {
      const name = (cat.name || cat.category || 'Uncategorized').toLowerCase();
      const budget = parseFloat(cat.budgetAmount || cat.budget || cat.allocated || 0);
      const spent = filtered.reduce((total, tx) => {
        if (isTransferTransaction(tx)) return total;
        if (!isDebitTransaction(tx)) return total;
        const txCat = (tx.category || '').toLowerCase();
        if (txCat === name || txCat.includes(name) || name.includes(txCat)) return total + getTransactionAmountAbs(tx);
        return total;
      }, 0);
      return {
        name: cat.name || cat.category || 'Uncategorized',
        spent,
        budget,
        percentage: budget > 0 ? Math.round((spent / budget) * 100) : 0,
        categoryType: cat.categoryType || 'smart',
        originalCategory: cat
      };
    }).filter(cat => cat.budget > 0).sort((a, b) => b.spent - a.spent);

    let merged = [...allCategories];
    if (aiRecommendations?.categories) {
      const existing = new Set(allCategories.map(c => c.name.toLowerCase()));
      const aiCats = aiRecommendations.categories.filter(a => !existing.has(a.name.toLowerCase())).map(a => {
        const spent = categorySpendingData?.categories?.find(c => (c.category || '').toLowerCase() === a.name.toLowerCase())?.amount || 0;
        const budget = Math.abs(a.budgetAmount);
        return {
          name: a.name,
          spent,
          budget,
          percentage: budget > 0 ? Math.round((spent / budget) * 100) : 0,
          categoryType: 'ai-recommended',
          originalCategory: a
        };
      });
      merged = [...merged, ...aiCats];
    }

    const dashBudges = merged.filter((_, i) => i % 2 === 0);
    const trakletCategories = merged.filter((_, i) => i % 2 !== 0);

    return {
      dashBudges: dashBudges.slice(0, 3),
      trakletCategories: trakletCategories.slice(0, 3),
      allDashBudges: dashBudges,
      allTrakletCategories: trakletCategories,
      totalCategories: merged.length
    };
  }, [categories, transactions, getDateRange, aiRecommendations, categorySpendingData]);

  const monthlyOverviewDonutData = useMemo(() => {
    const all = [...(budgetCategoriesData.allDashBudges || []), ...(budgetCategoriesData.allTrakletCategories || [])];
    const colors = ['#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#6366F1', '#EF4444', '#14B8A6'];
    return all.map((c, i) => ({
      label: c.name,
      value: c.budget, // Use budget instead of spent
      color: colors[i % colors.length],
      categoryType: c.categoryType
    })).filter(item => item.value > 0).sort((a, b) => b.value - a.value); // Filter out zero budgets
  }, [budgetCategoriesData]);

  return {
    allTransactions,
    transactions,
    getDateRange,
    periodSpending,
    lineGraphData,
    yAxisDomain,
    yAxisTicks,
    donutChartData,
    budgetCategoryNames,
    matchesBudgetCategory,
    latestExpenses,
    monthlyOverviewDonutData,
    budgetCategoriesData,
    totalBudget
  };
};
