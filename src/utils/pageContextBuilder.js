/**
 * Page Context Builder for Page-Aware Chatbot
 * 
 * Builds comprehensive page context including:
 * - Current page identifier
 * - Page-specific visible data
 * - User financial data
 * - All standard context (bills, goals, transactions, etc.)
 */

/**
 * Build comprehensive page context for AI chatbot
 * 
 * @param {Object} params - Context building parameters
 * @param {string} params.pathname - Current page path from useLocation()
 * @param {Object} params.user - User profile data
 * @param {Array} params.bills - Bills data from useBills()
 * @param {Array} params.goals - Goals data from useGoals()
 * @param {Array} params.transactions - Transactions data
 * @param {Array} params.receipts - Receipts data
 * @param {Object} params.plaidData - Plaid accounts data
 * @param {Object} params.cashFlowData - Cash flow forecast data (if on /cash-flow page)
 * @param {Object} params.pageSpecificData - Any additional page-specific data
 * @returns {Object} Complete page context snapshot
 */
export const buildPageContext = ({
  pathname = '/',
  user = {},
  bills = [],
  goals = [],
  transactions = [],
  receipts = [],
  plaidData = {},
  cashFlowData = null,
  pageSpecificData = {}
}) => {
  // Helper functions for transaction classification
  const isDebitTransaction = (tx) => {
    if (!tx) return false;
    return tx.amount < 0 || tx.type === 'debit' || tx.type === 'expense';
  };

  const isCreditTransaction = (tx) => {
    if (!tx) return false;
    return tx.amount > 0 || tx.type === 'credit' || tx.type === 'income';
  };

  const getTransactionAmountAbs = (tx) => {
    return Math.abs(tx.amount || 0);
  };

  // Process bills
  const now = new Date();
  const upcomingBills = bills.filter(b => new Date(b.dueDate || b.due) > now && !b.isPaid);
  const overdueBills = bills.filter(b => new Date(b.dueDate || b.due) < now && !b.isPaid);
  const dueSoonBills = upcomingBills.filter(b => {
    const daysUntil = Math.ceil((new Date(b.dueDate || b.due) - now) / (1000 * 60 * 60 * 24));
    return daysUntil <= 7;
  });

  const next30Days = new Date();
  next30Days.setDate(next30Days.getDate() + 30);
  const upcomingBillsNext30 = upcomingBills.filter(b => new Date(b.dueDate || b.due) <= next30Days);

  const next90Days = new Date();
  next90Days.setDate(next90Days.getDate() + 90);
  const upcomingBillsNext90 = upcomingBills.filter(b => new Date(b.dueDate || b.due) <= next90Days);

  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const thisMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const thisMonthBills = bills.filter(b => {
    const due = new Date(b.dueDate || b.due);
    return due >= thisMonthStart && due <= thisMonthEnd;
  });

  // Process goals
  const goalsSnapshot = goals.map(g => ({
    id: g.id,
    name: g.name,
    target_amount: g.targetAmount || g.target_amount,
    current_amount: g.currentAmount || g.current_amount || 0,
    deadline: g.deadline,
    priority: g.priority,
    status: g.status,
    monthly_contribution: g.monthlyContribution || g.monthly_contribution || 0
  }));

  // Process transactions (recent = last 7 days)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const recentTx = transactions.filter(t => new Date(t.date) >= sevenDaysAgo);

  // Process receipts
  const recentReceipts = receipts.slice(0, 10);
  const receiptsSummary = {
    total: receipts.length,
    totalAmount: receipts.reduce((sum, r) => sum + (r.amount || 0), 0)
  };

  // Process Plaid accounts
  const plaidAccounts = plaidData.accounts || [];
  const plaidTotalBalance = plaidAccounts.reduce((sum, acc) => sum + (acc.currentBalance || acc.balance || 0), 0);
  const plaidAccountsSummary = plaidAccounts.map(acc => ({
    institution: acc.institutionName || acc.institution || 'Unknown',
    name: acc.name || acc.accountName || 'Account',
    type: acc.type || 'unknown',
    currentBalance: acc.currentBalance || acc.balance || 0
  }));

  // Build page-specific context
  let pageSpecificContext = {};
  
  if (pathname === '/cash-flow' && cashFlowData) {
    pageSpecificContext = {
      monthlyIncome: user.monthlyIncome || 0,
      billsThisMonth: thisMonthBills.reduce((sum, b) => sum + (b.amount || 0), 0),
      goalsMonthly: goalsSnapshot.reduce((sum, g) => sum + (g.monthly_contribution || 0), 0),
      transactionsRecent: recentTx.length,
      forecast: cashFlowData.forecast || null,
      runway: cashFlowData.runway || null,
      safeToSpend: cashFlowData.safeToSpend || null
    };
  } else if (pathname === '/bills') {
    pageSpecificContext = {
      dueSoon: dueSoonBills.length,
      overdue: overdueBills.length,
      thisMonth: thisMonthBills.length,
      next30: upcomingBillsNext30.length
    };
  } else if (pathname === '/goals') {
    pageSpecificContext = {
      totalGoals: goals.length,
      activeGoals: goals.filter(g => g.status === 'active').length,
      totalTargetAmount: goalsSnapshot.reduce((sum, g) => sum + (g.target_amount || 0), 0),
      totalCurrentAmount: goalsSnapshot.reduce((sum, g) => sum + (g.current_amount || 0), 0)
    };
  } else if (pathname === '/transactions') {
    pageSpecificContext = {
      totalCount: transactions.length,
      recentCount: recentTx.length,
      weeklySpent: recentTx.filter(isDebitTransaction).reduce((sum, t) => sum + getTransactionAmountAbs(t), 0),
      weeklyIncome: recentTx.filter(isCreditTransaction).reduce((sum, t) => sum + getTransactionAmountAbs(t), 0)
    };
  } else if (pathname === '/app' || pathname === '/dashboard') {
    pageSpecificContext = {
      accountCount: plaidAccounts.length,
      totalBalance: plaidTotalBalance,
      connectedInstitutions: [...new Set(plaidAccounts.map(a => a.institutionName || a.institution))].length
    };
  }

  // Build complete context snapshot
  const contextSnapshot = {
    timestamp: new Date().toISOString(),
    currentPage: pathname,
    user: {
      id: user.id,
      name: user.fullName || user.name,
      monthlyIncome: user.monthlyIncome,
      payFrequency: user.payFrequency,
      paydayDates: user.paydayDates
    },
    pages: {
      cashFlowPage: pathname === '/cash-flow' ? pageSpecificContext : null,
      billsPage: pathname === '/bills' ? pageSpecificContext : null,
      goalsPage: pathname === '/goals' ? pageSpecificContext : null,
      transactionsPage: pathname === '/transactions' ? pageSpecificContext : null,
      dashboardPage: (pathname === '/app' || pathname === '/dashboard') ? pageSpecificContext : null
    },
    plaidAccounts: {
      accounts: plaidAccountsSummary,
      totalBalance: plaidTotalBalance,
      accountCount: plaidAccounts.length,
      summary: plaidAccounts.length > 0
        ? `${plaidAccounts.length} connected account(s) with total balance of $${plaidTotalBalance.toFixed(2)}`
        : 'No Plaid accounts connected'
    },
    bills: {
      upcoming: upcomingBills.map(b => ({
        id: b.id,
        name: b.name,
        amount: b.amount,
        dueDate: (b.dueDate || b.due),
        vendor: b.vendor
      })),
      all: bills.map(b => ({
        id: b.id,
        name: b.name,
        amount: b.amount,
        dueDate: (b.dueDate || b.due),
        status: b.status,
        isPaid: b.isPaid
      })),
      dueSoon7: {
        list: dueSoonBills.map(b => ({
          id: b.id,
          name: b.name,
          amount: b.amount,
          dueDate: (b.dueDate || b.due)
        })),
        totalAmount: dueSoonBills.reduce((sum, b) => sum + (b.amount || 0), 0)
      },
      overdue: {
        list: overdueBills.map(b => ({
          id: b.id,
          name: b.name,
          amount: b.amount,
          dueDate: (b.dueDate || b.due)
        })),
        totalAmount: overdueBills.reduce((sum, b) => sum + (b.amount || 0), 0)
      },
      next30: {
        list: upcomingBillsNext30.map(b => ({
          id: b.id,
          name: b.name,
          amount: b.amount,
          dueDate: (b.dueDate || b.due)
        })),
        totalAmount: upcomingBillsNext30.reduce((sum, b) => sum + (b.amount || 0), 0)
      },
      next90: {
        list: upcomingBillsNext90.map(b => ({
          id: b.id,
          name: b.name,
          amount: b.amount,
          dueDate: (b.dueDate || b.due)
        })),
        totalAmount: upcomingBillsNext90.reduce((sum, b) => sum + (b.amount || 0), 0)
      },
      thisMonth: {
        list: thisMonthBills.map(b => ({
          id: b.id,
          name: b.name,
          amount: b.amount,
          dueDate: (b.dueDate || b.due)
        })),
        totalAmount: thisMonthBills.reduce((sum, b) => sum + (b.amount || 0), 0)
      },
      total: bills.length
    },
    goals: {
      list: goalsSnapshot,
      total: goals.length,
      monthlyContributions: goalsSnapshot.reduce((sum, g) => sum + (g.monthly_contribution || 0), 0)
    },
    transactions: {
      recent: recentTx.map(t => ({
        id: t.id,
        amount: t.amount,
        date: t.date,
        merchant: t.merchantName || t.name,
        category: t.category
      })),
      weeklyTotal: recentTx.length,
      weeklySpent: recentTx.filter(isDebitTransaction).reduce((sum, t) => sum + getTransactionAmountAbs(t), 0),
      weeklyIncome: recentTx.filter(isCreditTransaction).reduce((sum, t) => sum + getTransactionAmountAbs(t), 0),
      allTransactionsCount: transactions.length
    },
    receipts: {
      recent: recentReceipts.map(r => ({
        id: r.id,
        vendor: r.vendor,
        amount: r.amount,
        date: r.date
      })),
      summary: receiptsSummary,
      weeklyReceiptSpend: receiptsSummary.totalAmount
    },
    ...pageSpecificData
  };

  return contextSnapshot;
};

/**
 * Build minimal context for quick queries (lighter payload)
 */
export const buildMinimalContext = ({
  pathname = '/',
  user = {},
  pageSpecificData = {}
}) => {
  return {
    timestamp: new Date().toISOString(),
    currentPage: pathname,
    user: {
      id: user.id,
      name: user.fullName || user.name,
      monthlyIncome: user.monthlyIncome
    },
    ...pageSpecificData
  };
};
