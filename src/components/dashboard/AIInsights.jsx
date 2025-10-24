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
  Target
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
  const [showRecommendations, setShowRecommendations] = React.useState(false);

  // Combine and normalize all data sources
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

  // Enhanced proposed split using comprehensive real data
  const proposedSplit = React.useMemo(() => {
    // Get income from multiple sources
    const income = allAnalytics?.monthlyIncome || 
                  allAnalytics?.income || 
                  financialSummary?.totalIncome || 
                  dashboardSummary?.monthlyIncome || 
                  allAnalytics?.monthlyIncome || 0;
    
    let remaining = Number(income) || 0;
    const allocations = [];

    // 1) Obligations (bills and recurring payments)
    obligations.forEach((obligation) => {
      const amount = Math.min(remaining, Number(obligation.amount || 0));
      if (amount > 0) {
        allocations.push({ 
          type: 'bill', 
          name: obligation.name, 
          amount,
          priority: 'high',
          description: `${obligation.frequency || 'Monthly'} ${obligation.category || 'payment'} - ${obligation.vendor || 'bill'}`,
          source: obligation.source,
          dueDate: obligation.dueDate
        });
      remaining -= amount;
      }
    });

    // 2) Goals with enhanced calculations
    const today = new Date();
    allGoals.forEach((g) => {
      const targetAmount = g.target_amount || g.targetAmount || 0;
      const currentAmount = g.current_amount || g.currentAmount || 0;
      const remainingGoal = Math.max(0, targetAmount - currentAmount);
      const targetDate = new Date(g.target_date || g.targetDate || today);
      const monthsLeft = Math.max(1, Math.ceil((targetDate.getTime() - today.getTime()) / (1000*60*60*24*30)));
      
      // Calculate required monthly contribution
      const requiredMonthly = Math.ceil(remainingGoal / monthsLeft);
      const minMonthly = Math.min(remaining, requiredMonthly);
      
      if (minMonthly > 0) {
        const priority = g.priority === 'high' ? 'high' : 
                       g.priority === 'medium' ? 'medium' : 'low';
        allocations.push({ 
          type: 'goal', 
          name: g.title || g.name || 'Goal', 
          amount: minMonthly,
          priority,
          description: `Target: $${targetAmount.toLocaleString()} by ${targetDate.toLocaleDateString()}`
        });
      remaining -= minMonthly;
      }
    });

    // 3) Emergency fund (if not already a goal)
    const hasEmergencyFund = allGoals.some(g => 
      (g.title || g.name || '').toLowerCase().includes('emergency')
    );
    if (!hasEmergencyFund && remaining > 0) {
      const emergencyAmount = Math.min(remaining, 500); // $500/month emergency fund
      if (emergencyAmount > 0) {
        allocations.push({ 
          type: 'emergency', 
          name: 'Emergency Fund', 
          amount: emergencyAmount,
          priority: 'high',
          description: 'Build emergency savings buffer'
        });
        remaining -= emergencyAmount;
      }
    }

    // 4) Discretionary spending (based on historical patterns)
    const totalBaseline = Object.values(baselines).reduce((a,b) => a + b, 0);
    const discretionaryCap = Math.min(remaining, Math.round(totalBaseline * 0.3)); // 30% of historical spending
    if (discretionaryCap > 0) {
      allocations.push({ 
        type: 'discretionary', 
        name: 'Discretionary Spending', 
        amount: discretionaryCap,
        priority: 'medium',
        description: 'Flexible spending for entertainment, dining, etc.'
      });
      remaining -= discretionaryCap;
    }

    // 5) Any surplus to general savings
    if (remaining > 0) {
      allocations.push({ 
        type: 'savings', 
        name: 'General Savings', 
        amount: remaining,
        priority: 'low',
        description: 'Additional savings beyond goals'
      });
    }

    return allocations;
  }, [allAnalytics, financialSummary, dashboardSummary, obligations, allGoals, baselines]);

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
    
    // 3) Emergency Fund Analysis
    const hasEmergencyFund = allGoals.some(g => 
      (g.title || g.name || '').toLowerCase().includes('emergency')
    );
    if (!hasEmergencyFund) {
      recs.push('🛡️ No emergency fund detected. Consider setting aside $500-1000 monthly for unexpected expenses.');
    }
    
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
      .filter(a => a.type === 'goal' || a.type === 'emergency' || a.type === 'savings')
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
              <div className="ml-6">
                <p className="text-gray-600 text-sm leading-relaxed">
                  {insight.description}
                </p>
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
          </motion.div>
        ))}
      </CardContent>

      {isModalOpen && createPortal(
          <div className="fixed top-0 left-0 right-0 bottom-0 w-full h-full z-[9999] bg-black/80 backdrop-blur-sm" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }} onClick={() => setIsModalOpen(false)}>
            <div className="absolute inset-0 flex items-center justify-center p-4" onClick={(e)=>e.stopPropagation()}>
              <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200/50 w-full max-w-4xl max-h-[80vh] flex flex-col overflow-hidden z-10">
              {/* Header */}
              <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                    <Split className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">Split Engine</h3>
                    <p className="text-indigo-100 text-xs">AI-powered financial allocation across your goals</p>
                  </div>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setIsModalOpen(false)}
                  className="text-white hover:bg-white/20 rounded-xl p-2"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
              
              {/* Content */}
              <div className="p-4 space-y-4 flex-1 overflow-hidden bg-gray-50/30">
                <div className="grid lg:grid-cols-2 gap-4">
                  <div className="bg-white rounded-xl p-3 border border-gray-200/60 shadow-sm transition-all duration-200 hover:shadow-md hover:border-indigo-300 cursor-default">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-6 h-6 bg-red-100 rounded-md flex items-center justify-center">
                        <CreditCard className="w-3 h-3 text-red-600" />
                      </div>
                      <h4 className="font-bold text-gray-900 text-sm">Obligations</h4>
                    </div>
                    {(() => {
                      console.log('🔍 AIInsights: Rendering obligations, obligations.length:', obligations.length, 'obligations:', obligations);
                      return obligations.length === 0 ? (
                        <div className="text-center py-4">
                          <p className="text-sm text-gray-500">No bills or obligations found.</p>
                          <p className="text-xs text-gray-400 mt-1">Bills will appear here once added to your account</p>
                        </div>
                      ) : (
                      <div className="space-y-2">
                        {obligations.map((obligation) => {
                          const amount = obligation.amount || 0;
                          const dueDate = obligation.dueDate;
                          const isPaid = obligation.isPaid || obligation.status === 'paid';
                          const frequency = obligation.frequency || 'monthly';
                          const isBackendBill = obligation.source === 'backend';
                          
                          return (
                            <div key={obligation.id} className={`p-2 bg-gray-50 rounded-lg border transition-all duration-200 hover:shadow-sm hover:bg-white ${
                              isBackendBill ? 'border-blue-200 bg-blue-50/30' : 'border-gray-200'
                            }`}>
                              <div className="flex justify-between items-start">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2">
                                    <span className="font-medium text-gray-900">
                                      {obligation.name}
                                    </span>
                                    {isPaid && (
                                      <span className="px-2 py-1 text-xs bg-green-100 text-green-600 rounded-full">
                                        Paid
                                      </span>
                                    )}
                                    {isBackendBill && (
                                      <span className="px-2 py-1 text-xs bg-blue-100 text-blue-600 rounded-full">
                                        Active Bill
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-xs text-gray-500 mt-1">
                                    {frequency} • {dueDate ? `Due ${new Date(dueDate).toLocaleDateString()}` : 'No due date'}
                                  </div>
                                  {obligation.category && (
                                    <span className="inline-block px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded-full mt-1">
                                      {obligation.category}
                                    </span>
                                  )}
                                  {obligation.vendor && (
                                    <div className="text-xs text-gray-400 mt-1">
                                      Vendor: {obligation.vendor}
                                    </div>
                                  )}
                                </div>
                                <div className="text-right">
                                  <div className="text-lg font-semibold text-gray-900">
                                    ${amount.toLocaleString()}
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    {frequency} payment
                                  </div>
                                  {obligation.autopay_enabled && (
                                    <div className="text-xs text-green-600 font-medium">
                                      Autopay ON
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                        
                        {/* Show total obligations */}
                        {obligations.length > 0 && (
                          <div className="mt-3 p-2 bg-indigo-50 rounded-lg border border-indigo-200">
                            <div className="flex justify-between items-center">
                              <span className="text-sm font-medium text-indigo-900">Total Monthly Obligations:</span>
                              <span className="text-lg font-bold text-indigo-600">
                                ${obligations.reduce((sum, obligation) => sum + (obligation.amount || 0), 0).toLocaleString()}
                              </span>
                            </div>
                            <div className="text-xs text-indigo-600 mt-1">
                              {obligations.filter(o => o.source === 'backend').length} active bills • {obligations.filter(o => o.source !== 'backend').length} estimated
                            </div>
                          </div>
                        )}
                      </div>
                    );
                    })()}
                  </div>
                  <div className="bg-white rounded-xl p-3 border border-gray-200/60 shadow-sm transition-all duration-200 hover:shadow-md hover:border-blue-300 cursor-default">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-6 h-6 bg-blue-100 rounded-md flex items-center justify-center">
                        <Target className="w-3 h-3 text-blue-600" />
                      </div>
                      <h4 className="font-bold text-gray-900 text-sm">Goals</h4>
                    </div>
                    {allGoals.length === 0 ? (
                      <p className="text-sm text-gray-500">No goals found.</p>
                    ) : (
                      <ul className="text-sm text-gray-700 space-y-1">
                        {allGoals.map((g) => {
                          const targetAmount = g.target_amount || g.targetAmount || 0;
                          const currentAmount = g.current_amount || g.currentAmount || 0;
                          const progress = targetAmount > 0 ? (currentAmount / targetAmount) * 100 : 0;
                          const monthlyContribution = g.monthly_contribution || g.monthlyContribution || 0;
                          
                          return (
                            <li key={g.id || g.title} className="flex justify-between items-center">
                              <div className="flex-1">
                                <div className="flex justify-between">
                                  <span className="font-medium">{g.title || g.name}</span>
                                  <span className="text-indigo-600">${Number(monthlyContribution).toFixed(0)}/mo</span>
                                </div>
                                <div className="text-xs text-gray-500 mt-1">
                                  ${currentAmount.toLocaleString()} / ${targetAmount.toLocaleString()} 
                                  ({Math.round(progress)}% complete)
                                </div>
                                {g.priority && (
                                  <span className={`inline-block px-2 py-1 text-xs rounded-full mt-1 ${
                                    g.priority === 'high' ? 'bg-red-100 text-red-600' :
                                    g.priority === 'medium' ? 'bg-yellow-100 text-yellow-600' :
                                    'bg-green-100 text-green-600'
                                  }`}>
                                    {g.priority} priority
                                  </span>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="bg-white rounded-xl p-3 border border-gray-200/60 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-6 h-6 bg-green-100 rounded-md flex items-center justify-center">
                      <TrendingUp className="w-3 h-3 text-green-600" />
                    </div>
                    <h4 className="font-bold text-gray-900 text-sm">Proposed Split</h4>
                  </div>
                  {proposedSplit.length === 0 ? (
                    <p className="text-sm text-gray-500">Not enough data to compute a split.</p>
                  ) : (
                    <div className="space-y-2">
                      {proposedSplit.map((a, idx) => {
                        const priorityColor = a.priority === 'high' ? 'text-red-600' :
                                            a.priority === 'medium' ? 'text-yellow-600' :
                                            'text-green-600';
                        const typeColor = a.type === 'bill' ? 'bg-red-50 border-red-200' :
                                        a.type === 'goal' ? 'bg-blue-50 border-blue-200' :
                                        a.type === 'emergency' ? 'bg-orange-50 border-orange-200' :
                                        a.type === 'discretionary' ? 'bg-purple-50 border-purple-200' :
                                        'bg-green-50 border-green-200';
                        
                        return (
                          <div key={idx} className={`p-3 rounded-lg border ${typeColor} transition-all duration-200 hover:shadow-md`}>
                            <div className="flex justify-between items-start">
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium text-gray-900">{a.name}</span>
                                  <span className={`text-xs px-2 py-1 rounded-full ${priorityColor} bg-white`}>
                                    {a.priority} priority
                                  </span>
                                </div>
                                {a.description && (
                                  <p className="text-xs text-gray-600 mt-1">{a.description}</p>
                                )}
                              </div>
                              <div className="text-right">
                                <div className="text-lg font-semibold text-gray-900">
                                  ${Number(a.amount).toLocaleString()}
                                </div>
                                <div className="text-xs text-gray-500 capitalize">
                                  {a.type} allocation
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      
                      {/* Summary */}
                      <div className="mt-4 p-3 bg-gray-50 rounded-lg border">
                        <div className="flex justify-between items-center">
                          <span className="font-semibold text-gray-900">Total Allocated:</span>
                          <span className="text-lg font-bold text-indigo-600">
                            ${proposedSplit.reduce((sum, a) => sum + a.amount, 0).toLocaleString()}
                          </span>
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          Based on real financial data and spending patterns
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-xl p-3 border border-gray-200/60 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-6 h-6 bg-purple-100 rounded-md flex items-center justify-center">
                      <Brain className="w-3 h-3 text-purple-600" />
                    </div>
                    <h4 className="font-bold text-gray-900 text-sm">AI Recommendations</h4>
                  </div>
                  <div className="space-y-2">
                    {recommendations.length > 0 ? (
                      recommendations.map((r, i) => (
                        <div key={i} className="p-2 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
                          <div className="flex items-start gap-2">
                            <div className="flex-shrink-0 w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center">
                            <span className="text-blue-600 text-xs font-bold">{i + 1}</span>
                          </div>
                            <p className="text-xs text-gray-700 leading-relaxed">{r}</p>
                        </div>
                      </div>
                      ))
                    ) : (
                      <div className="p-2 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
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
              
              {/* AI Recommendations Line */}
              <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border-t border-purple-200/60 p-3 flex-shrink-0">
                <button 
                  onClick={() => setShowRecommendations(!showRecommendations)}
                  className="w-full flex items-center justify-between p-2 hover:bg-white/50 rounded-lg transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Brain className="w-4 h-4 text-purple-600" />
                    <span className="text-sm font-medium text-purple-800">
                      AI Recommendations ({recommendations.length})
                    </span>
              </div>
                  <ArrowRight className={`w-4 h-4 text-purple-600 transition-transform ${showRecommendations ? 'rotate-90' : ''}`} />
                </button>
                
                {showRecommendations && (
                  <div className="mt-3 space-y-2">
                    {recommendations.length > 0 ? (
                      recommendations.map((r, i) => (
                        <div key={i} className="p-2 bg-white/70 rounded-lg border border-purple-200/50">
                          <p className="text-xs text-gray-700 leading-relaxed">{r}</p>
            </div>
                      ))
                    ) : (
                      <div className="p-2 bg-white/70 rounded-lg border border-purple-200/50">
                        <p className="text-xs text-gray-700 leading-relaxed">✅ Financial health looks good! Continue current strategy and review monthly.</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
              
              {/* Footer */}
              <div className="bg-white border-t border-gray-200/60 p-4 flex justify-end items-center flex-shrink-0">
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm">
                    Close
                  </Button>
                  <Button className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white px-4 py-2 text-sm">
                    Apply Split
                  </Button>
                </div>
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
