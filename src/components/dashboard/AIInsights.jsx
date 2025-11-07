import React from 'react';
import { createPortal } from 'react-dom';
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { 
  Brain, 
  AlertTriangle, 
  CheckCircle, 
  Zap,
  ArrowRight,
  LogOut,
  Split,
  TrendingUp,
  X,
  CreditCard,
  Target,
  Info
} from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "../../services/auth/AuthContext";
import { useBills } from "../../hooks/useBills";
import { useGoals } from "../../hooks/useGoals";
import { useTransactions } from "../../hooks/useTransactions";
// Removed useFinancialData import - using centralized context instead
import { useDashboardData } from "../../hooks/useDashboardData";
import { CashFlowService } from "../../services/api/cashFlowService";
import CalendarPopup from "./CalendarPopup";
import { useFinancialDataContext } from "../../contexts/FinancialDataContext";
import GoalAchievementRoadmap from "./GoalAchievementRoadmap";
import toast from 'react-hot-toast';

export default function AIInsights({ transactions = [], analytics = {} }) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  
  // Real data hooks
  const { goals, loading: goalsLoading } = useGoals({}, isAuthenticated);
  const { data: billsDataRaw, loading: billsLoading } = useBills({}, isAuthenticated);
  const { transactions: realTransactions, loading: transactionsLoading } = useTransactions({ limit: 100 }, isAuthenticated);
  
  // Reuse the same Plaid data the dashboard tiles use and pass down
  const {
    plaidAccounts: insightsPlaidAccounts,
    plaidTotalBalance: insightsPlaidTotalBalance,
    plaidDerivedData: insightsPlaidDerivedData,
    plaidLoading: insightsPlaidLoading,
    plaidError: insightsPlaidError
  } = useFinancialDataContext();

  // Use centralized financial data instead of separate hook
  const financialSummary = insightsPlaidDerivedData;
  const derivedData = insightsPlaidDerivedData;
  const financialLoading = insightsPlaidLoading;
  
  // Use empty defaults for missing data
  const realAnalytics = {};
  const financialGoals = [];
  const financialBills = [];
  const realForecast = {};
  const { 
    financialSummary: dashboardSummary, 
    transactions: dashboardTransactions, 
    analytics: dashboardAnalytics,
    isLoading: dashboardLoading 
  } = useDashboardData();
  
  const [forecast, setForecast] = React.useState(null);
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = React.useState(false);
  const [isRoadmapOpen, setIsRoadmapOpen] = React.useState(false);
  const [currentBalance, setCurrentBalance] = React.useState(0);
  const [splitLoading, setSplitLoading] = React.useState(false);
  // Removed collapsible bottom recommendations; keep UI lean

  // Combine and normalize all data sources (include Plaid + backend + receipts)
  const allTransactions = React.useMemo(() => {
    const combined = [
      ...(Array.isArray(transactions) ? transactions : []),
      ...(Array.isArray(realTransactions) ? realTransactions : []),
      ...(Array.isArray(dashboardTransactions) ? dashboardTransactions : [])
    ];
    // Remove duplicates based on id
    const unique = combined.filter((tx, index, self) => 
      index === self.findIndex(t => t.id === tx.id)
    );
    return unique;
  }, [transactions, realTransactions, dashboardTransactions]);

  const allAnalytics = React.useMemo(() => {
    return {
      ...analytics,
      ...realAnalytics,
      ...dashboardAnalytics,
      ...derivedData
    };
  }, [analytics, realAnalytics, dashboardAnalytics, derivedData]);

  const allGoals = React.useMemo(() => {
    const combined = [
      ...(Array.isArray(goals) ? goals : []),
      ...(Array.isArray(financialGoals) ? financialGoals : [])
    ];
    // Remove duplicates based on id
    const unique = combined.filter((goal, index, self) => 
      index === self.findIndex(g => g.id === goal.id)
    );
    return unique;
  }, [goals, financialGoals]);

  // Direct bills fetch using useBills hook (same pattern as Bills.jsx)
  const { bills: directBills, loading: directBillsLoading } = useBills({}, isAuthenticated);
  
  // Combine and normalize all bills data sources
  const allBills = React.useMemo(() => {
    const combined = [];
    
    // Add bills from direct useBills hook (primary source)
    if (Array.isArray(directBills)) {
      console.log('🔍 AIInsights: directBills from useBills:', directBills);
      combined.push(...directBills);
    }
    
    // Add bills from useBills hook (secondary source)
    if (billsDataRaw) {
      console.log('🔍 AIInsights: billsDataRaw:', billsDataRaw);
      if (Array.isArray(billsDataRaw)) combined.push(...billsDataRaw);
      else if (Array.isArray(billsDataRaw?.bills)) combined.push(...billsDataRaw.bills);
      else if (Array.isArray(billsDataRaw?.data)) combined.push(...billsDataRaw.data);
      else if (Array.isArray(billsDataRaw?.results)) combined.push(...billsDataRaw.results);
    }
    
    // Add bills from financial data
    if (Array.isArray(financialBills)) {
      console.log('🔍 AIInsights: financialBills:', financialBills);
      combined.push(...financialBills);
    }
    
    // Remove duplicates based on id
    const unique = combined.filter((bill, index, self) => 
      index === self.findIndex(b => b.id === bill.id)
    );
    
    console.log('🔍 AIInsights: Final allBills array:', unique.length, 'bills:', unique);
    return unique;
  }, [directBills, billsDataRaw, financialBills]);

  // Fetch forecast only if authenticated and modal opens (lazy)
  React.useEffect(() => {
    let isMounted = true;
    const fetchForecast = async () => {
      if (!isAuthenticated || authLoading || !isModalOpen) return;
      try {
        const resp = await CashFlowService.getForecast({});
        const data = resp?.data ?? resp;
        if (isMounted) setForecast(data);
      } catch (e) {
        if (isMounted) setForecast(null);
      }
    };
    fetchForecast();
    return () => { isMounted = false; };
  }, [isAuthenticated, authLoading, isModalOpen]);

  // Fetch current balance for calendar
  React.useEffect(() => {
    const fetchCurrentBalance = async () => {
      if (!isAuthenticated || authLoading) return;
      try {
        console.log('🚀 AIInsights: Fetching current balance for calendar...');
        const resp = await CashFlowService.getForecast({
          forecastPeriod: 'daily',
          period: 'monthly',
          includeIncomePrediction: true,
          includeExpensePrediction: true
        });
        const data = resp?.data ?? resp;
        const balance = data?.currentBalance || data?.predictedBalance || data?.summary?.netCashFlow || 0;
        console.log('✅ AIInsights: Current balance for calendar:', balance);
        setCurrentBalance(balance);
      } catch (e) {
        console.warn('⚠️ AIInsights: Error fetching current balance, using fallback:', e);
        setCurrentBalance(0);
      }
    };
    fetchCurrentBalance();
  }, [isAuthenticated, authLoading]);

  // Enhanced utility: infer recurring obligations from all transaction sources
  const inferRecurringObligations = React.useCallback(() => {
    const obligations = {};
    const tx = allTransactions;
    
    // Group transactions by merchant/name and analyze patterns
    const merchantGroups = {};
    tx.forEach((t) => {
      const name = (t.merchant || t.name || '').toLowerCase();
      const amount = Math.abs(Number(t.amount || t.value || 0));
      if (!amount || !name) return;
      
      if (!merchantGroups[name]) {
        merchantGroups[name] = {
          amounts: [],
          dates: [],
          isRecurring: t.isRecurring || false,
          frequency: t.recurringFrequency || t.frequency || ''
        };
      }
      
      merchantGroups[name].amounts.push(amount);
      merchantGroups[name].dates.push(new Date(t.date || t.createdAt));
    });
    
    // Analyze each merchant group for recurring patterns
    Object.entries(merchantGroups).forEach(([name, data]) => {
      if (data.amounts.length < 2) return; // Need at least 2 transactions
      
      const avgAmount = data.amounts.reduce((a, b) => a + b, 0) / data.amounts.length;
      const isMonthly = data.frequency.includes('month') || data.isRecurring;
      
      // Check for regular intervals (simplified)
      const intervals = [];
      for (let i = 1; i < data.dates.length; i++) {
        const diff = Math.abs(data.dates[i] - data.dates[i-1]);
        intervals.push(diff / (1000 * 60 * 60 * 24)); // days
      }
      
      const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      const isRegular = avgInterval >= 25 && avgInterval <= 35; // Monthly-ish
      
      if (isMonthly || isRegular) {
        const key = name.includes('rent') ? 'Rent' : 
                   name.includes('phone') ? 'Phone Bill' :
                   name.includes('internet') ? 'Internet' :
                   name.includes('electric') ? 'Electricity' :
                   name.includes('water') ? 'Water' :
                   name.includes('gas') ? 'Gas' :
                   name.includes('insurance') ? 'Insurance' :
                   name.includes('loan') ? 'Loan Payment' :
                   name.charAt(0).toUpperCase() + name.slice(1);
        
        obligations[key] = Math.max(obligations[key] || 0, avgAmount);
      }
    });
    
    return obligations;
  }, [allTransactions]);

  // Enhanced obligations view from all data sources - return actual bill objects
  const obligations = React.useMemo(() => {
    console.log('🔍 AIInsights: Computing obligations with allBills:', allBills.length, 'bills');
    
    // Primary: Use real bills from backend (return actual bill objects)
    const billObligations = allBills.map(bill => {
      const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
      return {
        id: bill.id,
        name: bill.name || bill.vendor || 'Unnamed Bill',
        amount: amount,
        frequency: bill.frequency || bill.recurring_frequency || 'monthly',
        category: bill.category || 'utilities',
        dueDate: bill.due_date || bill.dueDate || bill.nextDueDate,
        isPaid: bill.is_paid || bill.isPaid || bill.status === 'paid',
        status: bill.status || 'pending',
        type: 'bill',
        source: 'backend',
        vendor: bill.vendor,
        autopay_enabled: bill.autopay_enabled
      };
    });
    
    // Secondary: Add inferred obligations from transactions (only if no bills found)
    let inferredObligations = [];
    if (billObligations.length === 0) {
    const inferred = inferRecurringObligations();
      inferredObligations = Object.entries(inferred).map(([name, data]) => ({
        id: `inferred-${name}`,
        name: name.charAt(0).toUpperCase() + name.slice(1),
        amount: typeof data === 'number' ? data : data.avgAmount || 0,
        frequency: 'monthly',
        category: 'other',
        type: 'inferred',
        source: 'transactions'
      }));
    }
    
    // Tertiary: Add recurring transactions that look like bills
    const recurringBills = [];
    if (billObligations.length === 0 && inferredObligations.length === 0) {
      allTransactions.forEach((t) => {
        if (t.isRecurring && t.category && 
            ['utilities', 'rent', 'insurance', 'loan'].includes(t.category.toLowerCase())) {
          const amt = Math.abs(Number(t.amount || 0));
          if (amt > 0) {
            recurringBills.push({
              id: `recurring-${t.id || Date.now()}`,
              name: t.category.charAt(0).toUpperCase() + t.category.slice(1),
              amount: amt,
              frequency: 'monthly',
              category: t.category.toLowerCase(),
              type: 'recurring_transaction',
              source: 'transactions'
            });
          }
        }
      });
    }
    
    // Combine all obligations
    const combined = [...billObligations, ...inferredObligations, ...recurringBills];
    
    console.log('🔍 AIInsights: Final obligations:', combined.length, 'obligations:', combined);
    return combined;
  }, [allBills, inferRecurringObligations, allTransactions]);

  // Enhanced baseline category spends from all transaction sources
  const baselines = React.useMemo(() => {
    const totals = {};
    const tx = allTransactions;
    
    tx.forEach((t) => {
      const cat = (t.category || t.category_name || t.subcategory || 'Other').toString();
      const amt = Math.abs(Number(t.amount || t.value || 0));
      if (!amt) return;
      totals[cat] = (totals[cat] || 0) + amt;
    });
    
    // Calculate monthly averages based on transaction date range
    const now = new Date();
    const threeMonthsAgo = new Date(now.getTime() - (90 * 24 * 60 * 60 * 1000));
    const recentTx = tx.filter(t => {
      const txDate = new Date(t.date || t.createdAt);
      return txDate >= threeMonthsAgo;
    });
    
    const daysDiff = Math.max(1, (now - threeMonthsAgo) / (1000 * 60 * 60 * 24));
    const monthlyFactor = 30 / daysDiff;
    
    Object.keys(totals).forEach((k) => { 
      totals[k] = Math.round((totals[k] * monthlyFactor) * 100) / 100; 
    });
    
    return totals;
  }, [allTransactions]);

  // Calculate income from transactions if not available from analytics
  const calculatedIncome = React.useMemo(() => {
    // First try analytics sources
    const income = allAnalytics?.monthlyIncome || 
                  allAnalytics?.income || 
                  financialSummary?.totalIncome || 
                  dashboardSummary?.monthlyIncome || 0;
    
    if (income > 0) return income;
    
    // Fallback: Calculate from recent transactions (last 3 months)
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
    
    const recentTransactions = allTransactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      return txDate >= threeMonthsAgo;
    });
    
    // Sum income transactions (positive amounts or type includes 'income'/'credit')
    const incomeTransactions = recentTransactions.filter(tx => {
      const amount = Number(tx.amount) || 0;
      const type = (tx.type || '').toLowerCase();
      return amount > 0 && (type.includes('income') || type.includes('credit') || type.includes('deposit'));
    });
    
    const totalIncome = incomeTransactions.reduce((sum, tx) => sum + Math.abs(Number(tx.amount) || 0), 0);
    const monthlyIncome = totalIncome / 3; // Average over 3 months
    
    return monthlyIncome > 0 ? monthlyIncome : 0;
  }, [allAnalytics, financialSummary, dashboardSummary, allTransactions]);

  // Calculate confidence score based on data quality
  const calculateConfidence = React.useMemo(() => {
    const hasIncome = calculatedIncome > 0;
    const hasObligations = obligations.length > 0;
    const hasGoals = allGoals.length > 0;
    const hasTransactions = allTransactions.length >= 10;
    
    let score = 0;
    let factors = [];
    
    if (hasIncome) {
      score += 30;
      factors.push('Income data available');
    }
    if (hasObligations) {
      score += 25;
      factors.push(`${obligations.length} obligations found`);
    }
    if (hasGoals) {
      score += 20;
      factors.push(`${allGoals.length} goals tracked`);
    }
    if (hasTransactions) {
      score += 15;
      factors.push(`${allTransactions.length} transactions analyzed`);
    }
    
    // Bonus for recent data
    const recentTxCount = allTransactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      return txDate >= thirtyDaysAgo;
    }).length;
    
    if (recentTxCount >= 10) {
      score += 10;
      factors.push('Recent transaction data available');
    }
    
    let confidence = 'low';
    if (score >= 70) confidence = 'high';
    else if (score >= 40) confidence = 'medium';
    
    return { score, confidence, factors };
  }, [calculatedIncome, obligations.length, allGoals.length, allTransactions.length, allTransactions]);

  // Enhanced proposed split using comprehensive real data with intelligent fallbacks
  const proposedSplit = React.useMemo(() => {
    let income = calculatedIncome;
    
    // If still no income, estimate from expenses + savings goals + obligations
    if (income === 0) {
      const totalObligations = obligations.reduce((sum, o) => sum + (Number(o.amount) || 0), 0);
      const totalGoalContributions = allGoals.reduce((sum, g) => {
        const target = g.target_amount || g.targetAmount || 0;
        const current = g.current_amount || g.currentAmount || 0;
        const remaining = Math.max(0, target - current);
        const monthsLeft = Math.max(1, Math.ceil((new Date(g.target_date || g.targetDate || Date.now()).getTime() - Date.now()) / (1000*60*60*24*30)));
        return sum + Math.ceil(remaining / monthsLeft);
      }, 0);
      
      // Estimate income as 1.5x of obligations + goals (assuming some discretionary spending)
      income = (totalObligations + totalGoalContributions) * 1.5;
      
      // Or from baselines
      if (income === 0) {
        const totalBaseline = Object.values(baselines).reduce((a,b) => a + b, 0);
        income = totalBaseline * 1.2; // 20% buffer for savings
      }
    }
    
    if (income === 0) return [];
    
    let remaining = Number(income);
    const allocations = [];

    // 1) Obligations (bills and recurring payments) - Priority 1 (live bills only)
    obligations.forEach((obligation) => {
      const amount = Math.min(remaining, Number(obligation.amount || 0));
      if (amount > 0) {
        const percent = (amount / income) * 100;
        allocations.push({ 
          type: 'bill', 
          name: obligation.name, 
          amount: Math.round(amount * 100) / 100,
          percent: Math.round(percent * 10) / 10,
          priority: 'high',
          description: `${obligation.frequency || 'Monthly'} ${obligation.category || 'payment'}`,
          source: obligation.source,
          dueDate: obligation.dueDate
        });
        remaining -= amount;
      }
    });

    // 2) Goals with enhanced calculations - Priority 2 (live goals only)
    const today = new Date();
    allGoals.forEach((g) => {
      const targetAmount = g.target_amount || g.targetAmount || 0;
      const currentAmount = g.current_amount || g.currentAmount || 0;
      const remainingGoal = Math.max(0, targetAmount - currentAmount);
      const targetDate = new Date(g.target_date || g.targetDate || today);
      const monthsLeft = Math.max(1, Math.ceil((targetDate.getTime() - today.getTime()) / (1000*60*60*24*30)));
      
      const requiredMonthly = Math.ceil(remainingGoal / monthsLeft);
      if (requiredMonthly > 0) {
        const priority = g.priority === 'high' ? 'high' : 
                         g.priority === 'medium' ? 'medium' : 'low';
        const percent = income > 0 ? (requiredMonthly / income) * 100 : 0;
        allocations.push({
          type: 'goal',
          name: g.title || g.name || 'Goal',
          amount: Math.round(requiredMonthly * 100) / 100,
          percent: Math.round(percent * 10) / 10,
          priority,
          description: `Target: $${targetAmount.toLocaleString()} by ${targetDate.toLocaleDateString()}`,
          goalId: g.id
        });
        // Do not decrement remaining; we want goals to always appear under bills
      }
    });

    // 3) Recent Transactions allocations - Priority 3 (live transactions only)
    {
      const thirtyDaysAgo = new Date(Date.now() - (30 * 24 * 60 * 60 * 1000));
      let totalSpent = 0;
      (allTransactions || []).forEach((t) => {
        const txDate = new Date(t.date || t.createdAt);
        if (txDate < thirtyDaysAgo) return;
        const amt = Number(t.amount) || 0;
        const typeStr = String(t.type || t.transaction_type || '').toLowerCase();
        const isDebitFlag = typeStr.includes('debit') || typeStr.includes('expense');
        const isIncomeFlag = typeStr.includes('income') || typeStr.includes('credit') || typeStr.includes('deposit');
        const isExpense = (amt < 0) || (isDebitFlag && !isIncomeFlag) || (!isIncomeFlag && amt > 0);
        if (!isExpense) return;
        totalSpent += Math.abs(amt);
      });

      if (totalSpent > 0) {
        const amount = Math.round(totalSpent * 100) / 100;
        const percent = income > 0 ? (amount / income) * 100 : 0;
        allocations.push({
          type: 'transaction',
          name: 'Transactions',
          amount,
          percent: Math.round(percent * 10) / 10,
          priority: 'medium',
          description: 'Last 30 days expenses'
        });
      }
    }

    // Note: No emergency/discretionary/savings synthetic allocations.
    // Only live bills and live goals are shown.

    return allocations;
  }, [calculatedIncome, obligations, allGoals, baselines]);

  // Handle Apply Split
  const handleApplySplit = React.useCallback(async () => {
    if (proposedSplit.length === 0) {
      toast.error('No split to apply');
      return;
    }
    
    setSplitLoading(true);
    try {
      // Save to localStorage (can be enhanced with API later)
      const splitData = {
        allocations: proposedSplit,
        totalIncome: calculatedIncome,
        confidence: calculateConfidence.confidence,
        appliedAt: new Date().toISOString(),
        version: '1.0'
      };
      
      localStorage.setItem('ankfin_split_engine', JSON.stringify(splitData));
      
      toast.success('Split allocation applied successfully!');
      
      // Optionally close modal or show success state
      setTimeout(() => {
        setIsModalOpen(false);
      }, 1500);
      
    } catch (error) {
      console.error('Error applying split:', error);
      toast.error('Failed to apply split. Please try again.');
    } finally {
      setSplitLoading(false);
    }
  }, [proposedSplit, calculatedIncome, calculateConfidence]);


  // Enhanced recommendations based on comprehensive real data analysis
  const recommendations = React.useMemo(() => {
    const recs = [];
    const income = allAnalytics?.monthlyIncome || 
                  financialSummary?.totalIncome || 
                  dashboardSummary?.monthlyIncome || 0;
    const totalObligations = Object.values(obligations).reduce((a,b)=>a+Number(b||0),0);
    
    // 1) Income vs Obligations Analysis
    if (income > 0) {
      const obligationRatio = totalObligations / income;
      if (obligationRatio > 0.6) {
        recs.push(`⚠️ High obligation ratio (${Math.round(obligationRatio * 100)}%). Consider reducing discretionary spending by 10-15%.`);
      } else if (obligationRatio > 0.5) {
        recs.push(`📊 Obligations at ${Math.round(obligationRatio * 100)}% of income. Monitor closely for any increases.`);
      }
    }
    
    // 2) Goals Analysis
    const highPriorityGoals = allGoals.filter(g => g.priority === 'high' && 
      ((g.target_amount || 0) - (g.current_amount || 0)) > 0);
    if (highPriorityGoals.length > 0) {
      recs.push(`🎯 ${highPriorityGoals.length} high-priority goal(s) need attention. Consider increasing monthly contributions.`);
    }
    
    // (Removed emergency fund suggestion to align with live-only allocations)
    
    // 4) Spending Pattern Analysis
    const totalSpending = Object.values(baselines).reduce((a,b) => a + b, 0);
    if (totalSpending > 0 && income > 0) {
      const spendingRatio = totalSpending / income;
      if (spendingRatio > 0.8) {
        recs.push('💸 High spending ratio detected. Review discretionary categories for potential savings.');
      }
    }
    
    // 5) Cash Flow Analysis
    const currentForecast = realForecast || forecast;
    if (currentForecast?.weeks?.some(w => (w.net || 0) < 0)) {
      recs.push('⚠️ Cash-flow risk detected in upcoming weeks. Consider reducing discretionary spending temporarily.');
    }
    
    // 6) Savings Rate Analysis
    const totalGoalContributions = proposedSplit
      .filter(a => a.type === 'goal')
      .reduce((sum, a) => sum + a.amount, 0);
    const savingsRate = income > 0 ? totalGoalContributions / income : 0;
    
    if (savingsRate < 0.1 && income > 0) {
      recs.push('💰 Low savings rate detected. Aim for at least 10% of income to savings.');
    } else if (savingsRate >= 0.2) {
      recs.push('✅ Excellent savings rate! You\'re building wealth effectively.');
    }
    
    // 7) Transaction Pattern Insights
    const recentTransactions = allTransactions.filter(t => {
      const txDate = new Date(t.date || t.createdAt);
      const thirtyDaysAgo = new Date(Date.now() - (30 * 24 * 60 * 60 * 1000));
      return txDate >= thirtyDaysAgo;
    });
    
    const avgTransactionAmount = recentTransactions.length > 0 ? 
      recentTransactions.reduce((sum, t) => sum + Math.abs(t.amount || 0), 0) / recentTransactions.length : 0;
    
    if (avgTransactionAmount > 200) {
      recs.push('💳 Large average transaction size detected. Consider breaking down large purchases.');
    }
    
    // 8) Default positive recommendation
    if (recs.length === 0) {
      recs.push('✅ Financial health looks good! Continue current strategy and review monthly.');
    }
    
    return recs;
  }, [allAnalytics, financialSummary, dashboardSummary, obligations, allGoals, baselines, realForecast, forecast, proposedSplit, allTransactions]);

  const insights = [
    {
      type: "optimization",
      icon: Split,
      title: "Split Engine",
      description: "AI allocation across bills, goals, and discretionary using your real data.",
      impact: "",
      color: "text-blue-600 bg-blue-100 border-gray-200",
    },
    {
      type: "warning",
      icon: TrendingUp,
      title: "Cash Flow Alert",
      description: "Track your daily balance fluctuations and plan ahead for upcoming expenses.",
      impact: "View monthly forecast",
      color: "text-orange-600 bg-orange-100 border-gray-200",
    },
    {
      type: "success",
      icon: CheckCircle,
      title: "Goal Achievement",
      description: goals && goals.length > 0 
        ? `Track your progress on ${goals.length} active goal${goals.length > 1 ? 's' : ''}. View your achievement roadmap.`
        : "Set up your financial goals to start tracking your progress and achievements.",
      impact: goals && goals.length > 0 ? `${goals.length} active goal${goals.length > 1 ? 's' : ''}` : "No goals set",
      color: "text-green-600 bg-green-100 border-gray-200",
    }
  ];

  return (
    <>
    <Card className="border-0 shadow-sm bg-white">
      <CardHeader className="py-3">
        <CardTitle className="flex items-center gap-2">
          <Brain className="w-5 h-5 text-indigo-600" />
            <span className="text-lg font-semibold text-gray-800">AI Financial Insights</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 p-4 pt-0 pb-0">
          {insights.map((insight, index) => (
          <motion.div
            key={insight.title}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: index * 0.1 }}
              className={`group p-2.5 rounded-lg border ${insight.color}`}
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <insight.icon className={`w-4 h-4 ${insight.color.split(' ')[0]} flex-shrink-0`} />
                <div className="flex items-center justify-between flex-1">
                  <h4 className="font-semibold text-gray-900 text-base">
                    {insight.title}
                  </h4>
                  {insight.impact && (
                    <p className={`font-semibold text-sm ${insight.color.split(' ')[0]}`}>
                      {insight.impact}
                    </p>
                  )}
                </div>
              </div>
              <div className="ml-6 space-y-2">
                <p className="text-gray-600 text-sm leading-relaxed">
                  {insight.description}
                </p>
                <div className="flex items-center justify-end">
                  <Button 
                    variant="link" 
                    size="sm" 
                    className="p-0 h-auto text-indigo-600 text-sm"
                    onClick={() => {
                      if (insight.title === "Split Engine") {
                        setIsModalOpen(true);
                      } else if (insight.title === "Cash Flow Alert") {
                        setIsCalendarOpen(true);
                      } else if (insight.title === "Goal Achievement") {
                        setIsRoadmapOpen(true);
                      }
                    }}
                  >
                    View
                    <ArrowRight className="w-3 h-3 ml-1" />
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </CardContent>

      {isModalOpen && createPortal(
          <div className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60" onClick={() => setIsModalOpen(false)}>
            <div className="relative bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-4xl max-h-[80vh] flex flex-col overflow-hidden" onClick={(e)=>e.stopPropagation()}>
              {/* Header */}
              <div className="bg-white border-b border-gray-200 p-6 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                    <Split className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">Split Engine</h3>
                    <p className="text-gray-500 text-sm">AI-powered financial allocation across your goals</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              {/* Content */}
              <div className="p-6 space-y-4 flex-1 overflow-y-auto bg-gray-50">
                {/* Removed top obligations grid to avoid duplication. */}

                {/* Split Engine - Enhanced Visual Design */}
                <div className="relative rounded-2xl p-5 border border-gray-200/70 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.25)] bg-white/90 backdrop-blur">
                  {proposedSplit.length > 0 && (
                    <div className="flex items-center justify-end mb-4">
                      <div className="flex items-center gap-2">
                        <div className={`px-3 py-1.5 rounded-lg text-xs font-semibold shadow-sm ${
                          calculateConfidence.confidence === 'high' ? 'bg-green-100 text-green-700 border border-green-200' :
                          calculateConfidence.confidence === 'medium' ? 'bg-yellow-100 text-yellow-700 border border-yellow-200' :
                          'bg-gray-100 text-gray-700 border border-gray-200'
                        }`}>
                          {calculateConfidence.confidence.charAt(0).toUpperCase() + calculateConfidence.confidence.slice(1)} Confidence
                        </div>
                        <div 
                          className="w-5 h-5 rounded-full flex items-center justify-center cursor-help hover:bg-gray-100 transition-colors"
                          title={calculateConfidence.factors.join(', ')}
                        >
                          <Info className="w-3.5 h-3.5 text-gray-500" />
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {proposedSplit.length === 0 ? (
                    <div className="text-center py-8">
                      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                        <TrendingUp className="w-8 h-8 text-gray-400" />
                      </div>
                      <p className="text-sm font-medium text-gray-600">Not enough data to compute a split.</p>
                      <p className="text-xs text-gray-400 mt-1">Add bills, goals, or transactions to generate a split</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {/* Income Summary Card */}
                      <div className="rounded-xl p-4 border border-indigo-200/60 bg-gradient-to-tr from-indigo-50 via-white to-blue-50 shadow-sm">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-[11px] text-indigo-600 font-semibold mb-1 tracking-wide uppercase">Monthly Income Base</div>
                            <div className="text-2xl font-extrabold text-indigo-900">
                              ${calculatedIncome.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-[11px] text-indigo-600 font-semibold mb-1 tracking-wide uppercase">Total Balance</div>
                            <div className="text-2xl font-extrabold text-indigo-900">
                              ${insightsPlaidTotalBalance ? insightsPlaidTotalBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '$0.00'}
                            </div>
                          </div>
                        </div>
                        {calculateConfidence.confidence === 'low' && (
                          <div className="mt-2 pt-2 border-t border-indigo-200/50 text-xs text-amber-700 bg-amber-50/50 rounded px-2 py-1">
                            💡 Tip: Adding more bills and goals will improve split accuracy
                          </div>
                        )}
                      </div>

                      {/* Split Allocations (Bills → Goals → Transactions) */}
                      <div className="space-y-5">
                        {(() => {
                          const billsAlloc = proposedSplit.filter(a => a.type === 'bill');
                          const goalsAlloc = proposedSplit.filter(a => a.type === 'goal');
                          const txAlloc = proposedSplit.filter(a => a.type === 'transaction');

                          const renderRow = (a, key) => {
                            const typeConfig = {
                            bill: { 
                              bg: 'bg-red-50', 
                              border: 'border-red-300', 
                              text: 'text-red-700',
                              progress: 'bg-red-500',
                              icon: '💳'
                            },
                            goal: { 
                              bg: 'bg-blue-50', 
                              border: 'border-blue-300', 
                              text: 'text-blue-700',
                              progress: 'bg-blue-500',
                              icon: '🎯'
                            },
                            transaction: {
                              bg: 'bg-teal-50',
                              border: 'border-teal-300',
                              text: 'text-teal-700',
                              progress: 'bg-teal-500',
                              icon: '📦'
                            },
                            emergency: { 
                              bg: 'bg-orange-50', 
                              border: 'border-orange-300', 
                              text: 'text-orange-700',
                              progress: 'bg-orange-500',
                              icon: '🛡️'
                            },
                            discretionary: { 
                              bg: 'bg-purple-50', 
                              border: 'border-purple-300', 
                              text: 'text-purple-700',
                              progress: 'bg-purple-500',
                              icon: '🎨'
                            },
                            savings: { 
                              bg: 'bg-green-50', 
                              border: 'border-green-300', 
                              text: 'text-green-700',
                              progress: 'bg-green-500',
                              icon: '💰'
                            }
                          };
                          
                            const config = typeConfig[a.type] || typeConfig.savings;
                            const priorityBadge = a.priority === 'high' ? 'bg-red-100 text-red-700 border-red-200' :
                                                a.priority === 'medium' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' :
                                                'bg-green-100 text-green-700 border-green-200';

                            return (
                            <div key={key} className={`${config.bg} ${config.border} rounded-xl border p-4 transition-all duration-200 hover:shadow-lg` }>
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                                    <span className="text-lg">{config.icon}</span>
                                    <span className="font-semibold text-gray-900 text-sm">{a.name}</span>
                                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium border ${priorityBadge}`}>
                                      {a.priority}
                                    </span>
                                    <span className={`text-[10px] px-2.5 py-1 rounded-full font-bold ${config.text} bg-white/90 border ${config.border}` }>
                                      {a.percent.toFixed(1)}%
                                    </span>
                                  </div>
                                  {a.description && (
                                    <p className="text-xs text-gray-600 mb-2">{a.description}</p>
                                  )}
                                  {/* Enhanced Progress Bar */}
                                  <div className="relative w-full bg-gray-200/70 rounded-full h-2.5 overflow-hidden ring-1 ring-gray-200/60">
                                    <div
                                      className={`h-2.5 rounded-full ${config.progress} shadow-sm transition-all duration-500`}
                                      style={{ width: `${Math.min(a.percent, 100)}%` }}
                                    >
                                      <div className="h-full w-full bg-gradient-to-r from-transparent via-white/30 to-transparent animate-pulse" />
                                    </div>
                                  </div>
                                </div>
                                <div className="text-right flex-shrink-0">
                                  <div className="text-2xl font-extrabold text-gray-900 tracking-tight drop-shadow-sm">
                                    ${Number(a.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </div>
                                  <div className="text-[10px] text-gray-500 uppercase font-semibold mt-0.5 tracking-wide">
                                    {a.type === 'transaction' ? 'TRANSACTION' : a.type.toUpperCase()}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                          };

                          return (
                            <>
                              {/* Bills */}
                              {billsAlloc.length > 0 && (
                                <div className="space-y-2.5">
                                  <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-0.5">Bills</div>
                                  {billsAlloc.map((a, i) => renderRow(a, `bill-${i}`))}
                                </div>
                              )}
                              {/* Goals */}
                              {goalsAlloc.length > 0 && (
                                <div className="space-y-2.5">
                                  <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-0.5">Goals</div>
                                  {goalsAlloc.map((a, i) => renderRow(a, `goal-${i}`))}
                                </div>
                              )}
                              {/* Transactions */}
                              {txAlloc.length > 0 && (
                                <div className="space-y-2.5">
                                  <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-0.5">Transactions</div>
                                  {txAlloc.map((a, i) => renderRow(a, `tx-${i}`))}
                                </div>
                              )}
                            </>
                          );
                        })()}
                      </div>
                      
                      {/* Recent Transactions (for context) */}
                      {(() => {
                        const thirtyDaysAgo = new Date(Date.now() - (30 * 24 * 60 * 60 * 1000));
                        const recent = allTransactions.filter(t => new Date(t.date || t.createdAt) >= thirtyDaysAgo);
                        if (recent.length === 0) return null;
                        return (
                          <div className="mt-4">
                            <div className="text-[11px] font-semibold text-gray-600 uppercase tracking-wide px-0.5 mb-2">Recent Transactions (last 30 days)</div>
                            <div className="space-y-2">
                              {recent.slice(0, 8).map((t) => {
                                const isCredit = Number(t.amount) >= 0;
                                const amountAbs = Math.abs(Number(t.amount) || 0);
                                const category = (t.category || t.category_name || t.subcategory || 'Other').toString();
                                const merchant = t.merchant || t.name || t.description || 'Transaction';
                                const dateStr = new Date(t.date || t.createdAt).toLocaleDateString();
                                return (
                                  <div key={t.id} className={`p-3 bg-white rounded-xl border transition-all duration-200 hover:shadow-md ${isCredit ? 'border-emerald-200' : 'border-gray-200'}`}>
                                    <div className="flex items-center justify-between gap-3">
                                      <div className="flex items-center gap-3 min-w-0">
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white ${isCredit ? 'bg-emerald-500' : 'bg-rose-500'}`}>{isCredit ? '+' : '-'}</div>
                                        <div className="min-w-0">
                                          <div className="flex items-center gap-2 min-w-0">
                                            <span className="font-medium text-gray-900 truncate">{merchant}</span>
                                            <span className="px-2 py-0.5 text-[10px] bg-gray-100 text-gray-600 rounded-full border border-gray-200">{category}</span>
                                          </div>
                                          <div className="text-[11px] text-gray-500 mt-0.5">{dateStr}</div>
                                        </div>
                                      </div>
                                      <div className={`text-right ${isCredit ? 'text-emerald-700' : 'text-rose-600'}`}>
                                        <div className="text-xl font-extrabold tracking-tight">
                                          {isCredit ? '+' : '-'}${amountAbs.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </div>
                                        <div className="text-[10px] text-gray-500 uppercase">{isCredit ? 'credit' : 'debit'}</div>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()}

                      {/* Summary Card */}
                      <div className="mt-6 p-5 bg-gradient-to-br from-gray-50 via-white to-gray-100 rounded-2xl border border-gray-200 shadow-sm">
                        <div className="flex justify-between items-center">
                          <span className="font-semibold text-gray-700 text-sm tracking-wide">Total Allocated</span>
                          <span className="text-3xl font-extrabold text-gray-900">
                            ${proposedSplit.reduce((sum, a) => sum + a.amount, 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-6 h-6 bg-blue-50 rounded-md flex items-center justify-center">
                      <Brain className="w-3 h-3 text-blue-600" />
                    </div>
                    <h4 className="font-bold text-gray-900 text-sm">AI Recommendations</h4>
                  </div>
                  <div className="space-y-2">
                    {recommendations.length > 0 ? (
                      recommendations.map((r, i) => (
                        <div key={i} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                          <div className="flex items-start gap-2">
                            <div className="flex-shrink-0 w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center">
                            <span className="text-blue-600 text-xs font-bold">{i + 1}</span>
                          </div>
                            <p className="text-xs text-gray-700 leading-relaxed">{r}</p>
                        </div>
                      </div>
                      ))
                    ) : (
                      <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <div className="flex items-start gap-2">
                          <div className="flex-shrink-0 w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center">
                            <span className="text-blue-600 text-xs font-bold">1</span>
                          </div>
                          <p className="text-xs text-gray-700 leading-relaxed">✅ Financial health looks good! Continue current strategy and review monthly.</p>
                        </div>
                      </div>
                    )}
                  </div>
                  
                </div>
              </div>
              
              {/* Removed duplicate bottom AI Recommendations block to avoid repetition */}
              
              {/* Footer */}
              <div className="bg-white border-t border-gray-200 p-6 flex justify-end items-center flex-shrink-0">
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setIsModalOpen(false)} className="px-6 py-2.5 text-sm font-medium border-gray-300 hover:bg-gray-50">
                    Close
                  </Button>
                  {proposedSplit.length > 0 && (
                    <Button 
                      onClick={handleApplySplit} 
                      className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-8 py-2.5 text-sm font-semibold shadow-lg hover:shadow-xl transition-all"
                      disabled={splitLoading}
                    >
                      {splitLoading ? 'Applying...' : 'Apply Split'}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
      )}
    </Card>
    {/* Calendar Popup */}
    <CalendarPopup 
      isOpen={isCalendarOpen}
      onClose={() => setIsCalendarOpen(false)}
      currentBalance={currentBalance}
      plaidAccounts={insightsPlaidAccounts}
      plaidTotalBalance={insightsPlaidTotalBalance}
      plaidDerivedData={insightsPlaidDerivedData}
      plaidLoading={insightsPlaidLoading}
      plaidError={insightsPlaidError}
    />

    {/* Goal Achievement Roadmap Popup */}
    <GoalAchievementRoadmap 
      isOpen={isRoadmapOpen}
      onClose={() => setIsRoadmapOpen(false)}
    />
    </>
  );
}
