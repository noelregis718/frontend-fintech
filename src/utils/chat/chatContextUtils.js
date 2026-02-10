import {
  getTransactionAmountAbs,
  isCreditTransaction,
  isDebitTransaction
} from '../transactionClassification';

export const buildChatContextSnapshot = ({
  authUser,
  userProfile,
  liveSummary,
  chatPlaidAccounts,
  chatPlaidTotalBalance,
  billsRaw,
  liveTransactions,
  liveGoals,
  allReceipts,
  localBuckets
}) => {
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - 7);

  const allBills = (() => {
    const combined = [];
    if (Array.isArray(billsRaw)) combined.push(...billsRaw);
    else if (Array.isArray(billsRaw?.bills)) combined.push(...billsRaw.bills);
    else if (Array.isArray(billsRaw?.data)) combined.push(...billsRaw.data);
    else if (Array.isArray(billsRaw?.results)) combined.push(...billsRaw.results);
    return combined.filter((b, i, self) => i === self.findIndex(x => x.id === b.id));
  })();

  const today = new Date();
  const inDays = (n) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + n);
  const next7 = inDays(7);
  const next30 = inDays(30);
  const next90 = inDays(90);

  const normalizedBills = allBills
    .map(b => ({
      id: b.id,
      name: b.name || b.vendor || 'Bill',
      amount: typeof b.amount === 'string' ? parseFloat(b.amount) : (b.amount || 0),
      dueDate: b.dueDate || b.nextDueDate,
      status: b.status || b.payment_status || null,
      isPaid: b.is_paid ?? b.paid ?? false,
      frequency: b.frequency || b.recurring_interval || null,
      category: b.category || b.type || null,
      vendor: b.vendor || b.merchant || b.payee || null,
      notes: b.notes || b.description || null,
      autopay: b.autopay || b.auto_pay || false
    }))
    .filter(b => b.dueDate)
    .map(b => ({ ...b, due: new Date(b.dueDate) }))
    .filter(b => !Number.isNaN(b.due.getTime()))
    .sort((a, b) => a.due - b.due);

  const upcomingBills = normalizedBills.filter(b => b.due >= today).slice(0, 8);
  const dueSoonBills = normalizedBills.filter(b => b.due >= today && b.due <= next7);
  const overdueBills = normalizedBills.filter(b => b.due < today && !b.isPaid);
  const upcomingBillsNext30 = normalizedBills.filter(b => b.due >= today && b.due <= next30);
  const upcomingBillsNext90 = normalizedBills.filter(b => b.due >= today && b.due <= next90);

  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  const thisMonthBills = normalizedBills.filter(b => b.due >= monthStart && b.due <= monthEnd);

  const recentTx = (Array.isArray(liveTransactions) ? liveTransactions : [])
    .filter(t => new Date(t.date || t.createdAt) >= startOfWeek)
    .sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt))
    .slice(0, 15)
    .map(t => ({ id: t.id, amount: Number(t.amount || 0), category: t.category || t.subcategory || 'Other', date: t.date || t.createdAt, name: t.merchant || t.name || t.description || 'Transaction' }));

  const goalsSnapshot = (Array.isArray(liveGoals) ? liveGoals : []).slice(0, 8).map(g => ({
    id: g.id,
    title: g.title || g.name,
    category: g.category || 'general',
    monthly_contribution: g.monthly_contribution || g.monthlyContribution || 0,
    target_amount: g.target_amount || g.targetAmount || 0,
    current_amount: g.current_amount || g.currentAmount || 0,
    target_date: g.target_date || g.targetDate || null
  }));

  const recentReceipts = (Array.isArray(allReceipts) ? allReceipts : [])
    .filter(r => {
      const d = new Date(r.date || r.uploadDate || r.createdAt);
      return !Number.isNaN(d.getTime()) && d >= startOfWeek;
    })
    .sort((a, b) => new Date(b.date || b.uploadDate || b.createdAt) - new Date(a.date || a.uploadDate || a.createdAt))
    .slice(0, 15)
    .map(r => ({ id: r.id, amount: Number(r.amount || 0), vendor: r.vendorName || r.vendor || 'Receipt', date: r.date || r.uploadDate || r.createdAt }));

  const receiptsSummary = {
    count: recentReceipts.length,
    totalAmount: recentReceipts.reduce((s, r) => s + (Number.isFinite(r.amount) ? r.amount : 0), 0)
  };

  const plaidAccountsSummary = (Array.isArray(chatPlaidAccounts) ? chatPlaidAccounts : []).map(acc => ({
    name: acc.accountName || acc.name || 'Account',
    institution: acc.institutionName || acc.institution || 'Bank',
    type: acc.type || acc.subtype || 'account',
    currentBalance: acc.current_balance || acc.balance || 0,
    availableBalance: acc.available_balance || acc.balance || 0,
    accountId: acc.account_id || acc.id
  }));

  const contextSnapshot = {
    timestamp: now.toISOString(),
    user: {
      id: authUser?.id || '',
      name: authUser?.firstName || authUser?.fullName || '',
      monthlyIncome: userProfile?.monthlyIncome || 0,
      payFrequency: userProfile?.payFrequency || 'bi-weekly',
      paydayDates: userProfile?.paydayDates || [1, 15]
    },
    financialSummary: liveSummary || {},
    dashboard: {
      plaid: {
        accountCount: plaidAccountsSummary.length,
        totalBalance: chatPlaidTotalBalance || 0,
        accounts: plaidAccountsSummary
      }
    },
    pages: {
      userPage: {
        monthlyIncome: userProfile?.monthlyIncome || 0,
        payFrequency: userProfile?.payFrequency || 'bi-weekly',
        paydayDates: userProfile?.paydayDates || [1, 15]
      },
      dashboardPage: {
        hero: {
          totalBalance: chatPlaidTotalBalance || 0,
          accounts: plaidAccountsSummary
        }
      },
      billsPage: {
        allBills: normalizedBills.map(b => ({ id: b.id, name: b.name, amount: b.amount, dueDate: b.due.toISOString(), status: b.status, isPaid: b.isPaid, frequency: b.frequency, category: b.category, vendor: b.vendor, autopay: b.autopay })),
        counts: {
          total: allBills.length,
          overdue: overdueBills.length,
          next7: dueSoonBills.length,
          next30: upcomingBillsNext30.length,
          next90: upcomingBillsNext90.length
        }
      },
      goalsPage: {
        allGoals: (Array.isArray(liveGoals) ? liveGoals : []),
        summary: {
          total: (Array.isArray(liveGoals) ? liveGoals.length : 0),
          monthlyContributions: (Array.isArray(liveGoals) ? liveGoals.reduce((s, g) => s + (Number(g.monthly_contribution || g.monthlyContribution || 0)), 0) : 0)
        }
      },
      transactionsPage: {
        all: (Array.isArray(liveTransactions) ? liveTransactions : []),
        recent: recentTx
      },
      receiptsPage: {
        all: (Array.isArray(allReceipts) ? allReceipts : []),
        recent: recentReceipts
      },
      cashFlowPage: {
        monthlyIncome: userProfile?.monthlyIncome || liveSummary?.totalIncome || 0,
        billsThisMonth: thisMonthBills.reduce((s, b) => s + (b.amount || 0), 0),
        goalsMonthly: (Array.isArray(liveGoals) ? liveGoals.reduce((s, g) => s + (Number(g.monthly_contribution || g.monthlyContribution || 0)), 0) : 0),
        transactionsRecent: recentTx
      },
      bucketsPage: {
        list: localBuckets,
        totals: {
          target: Array.isArray(localBuckets) ? localBuckets.reduce((s, b) => s + (Number(b.targetAmount) || 0), 0) : 0,
          saved: Array.isArray(localBuckets) ? localBuckets.reduce((s, b) => s + (Number(b.currentBalance) || 0), 0) : 0
        }
      }
    },
    plaidAccounts: {
      accounts: plaidAccountsSummary,
      totalBalance: chatPlaidTotalBalance || 0,
      accountCount: plaidAccountsSummary.length,
      summary: plaidAccountsSummary.length > 0
        ? `${plaidAccountsSummary.length} connected account(s) with total balance of $${(chatPlaidTotalBalance || 0).toFixed(2)}`
        : 'No Plaid accounts connected',
      breakdown: plaidAccountsSummary.map(acc =>
        `${acc.institution} ${acc.name}: $${acc.currentBalance.toFixed(2)}`
      ).join(', ')
    },
    bills: {
      upcoming: upcomingBills.map(b => ({ id: b.id, name: b.name, amount: b.amount, dueDate: b.due.toISOString(), vendor: b.vendor })),
      all: normalizedBills.map(b => ({ id: b.id, name: b.name, amount: b.amount, dueDate: b.due.toISOString(), status: b.status, isPaid: b.isPaid, frequency: b.frequency, category: b.category, vendor: b.vendor, notes: b.notes, autopay: b.autopay })),
      dueSoon7: {
        list: dueSoonBills.map(b => ({ id: b.id, name: b.name, amount: b.amount, dueDate: b.due.toISOString(), vendor: b.vendor })),
        totalAmount: dueSoonBills.reduce((s, b) => s + (b.amount || 0), 0)
      },
      overdue: {
        list: overdueBills.map(b => ({ id: b.id, name: b.name, amount: b.amount, dueDate: b.due.toISOString(), vendor: b.vendor })),
        totalAmount: overdueBills.reduce((s, b) => s + (b.amount || 0), 0)
      },
      next30: {
        list: upcomingBillsNext30.map(b => ({ id: b.id, name: b.name, amount: b.amount, dueDate: b.due.toISOString() })),
        totalAmount: upcomingBillsNext30.reduce((s, b) => s + (b.amount || 0), 0)
      },
      next90: {
        list: upcomingBillsNext90.map(b => ({ id: b.id, name: b.name, amount: b.amount, dueDate: b.due.toISOString() })),
        totalAmount: upcomingBillsNext90.reduce((s, b) => s + (b.amount || 0), 0)
      },
      thisMonth: {
        list: thisMonthBills.map(b => ({ id: b.id, name: b.name, amount: b.amount, dueDate: b.due.toISOString(), vendor: b.vendor })),
        totalAmount: thisMonthBills.reduce((s, b) => s + (b.amount || 0), 0)
      },
      total: allBills.length,
      summary: `${upcomingBills.length} upcoming bills worth $${upcomingBills.reduce((s, b) => s + b.amount, 0).toFixed(2)} (7-day: $${dueSoonBills.reduce((s, b) => s + (b.amount || 0), 0).toFixed(2)}, 30-day: $${upcomingBillsNext30.reduce((s, b) => s + (b.amount || 0), 0).toFixed(2)}, 90-day: $${upcomingBillsNext90.reduce((s, b) => s + (b.amount || 0), 0).toFixed(2)}, overdue: $${overdueBills.reduce((s, b) => s + (b.amount || 0), 0).toFixed(2)})`
    },
    goals: {
      list: goalsSnapshot,
      total: liveGoals.length,
      monthlyContributions: goalsSnapshot.reduce((s, g) => s + (g.monthly_contribution || 0), 0)
    },
    buckets: {
      list: localBuckets,
      total: Array.isArray(localBuckets) ? localBuckets.length : 0,
      totalTarget: Array.isArray(localBuckets) ? localBuckets.reduce((s, b) => s + (Number(b.targetAmount) || 0), 0) : 0,
      totalSaved: Array.isArray(localBuckets) ? localBuckets.reduce((s, b) => s + (Number(b.currentBalance) || 0), 0) : 0
    },
    transactions: {
      recent: recentTx,
      weeklyTotal: recentTx.length,
      weeklySpent: recentTx.filter(isDebitTransaction).reduce((s, t) => s + getTransactionAmountAbs(t), 0),
      weeklyIncome: recentTx.filter(isCreditTransaction).reduce((s, t) => s + getTransactionAmountAbs(t), 0),
      allTransactionsCount: liveTransactions.length
    },
    receipts: {
      recent: recentReceipts,
      summary: receiptsSummary,
      weeklyReceiptSpend: receiptsSummary.totalAmount
    },
    plaidAccountsSummary // For logging/debug in the caller
  };

  return contextSnapshot;
};
