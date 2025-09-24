import React from 'react';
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
  TrendingUp
} from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "../../services/auth/AuthContext";
import { useBills } from "../../hooks/useBills";
import { useGoals } from "../../hooks/useGoals";
import { CashFlowService } from "../../services/api/cashFlowService";
import CalendarPopup from "./CalendarPopup";
import GoalAchievementRoadmap from "./GoalAchievementRoadmap";

export default function AIInsights({ transactions = [], analytics = {} }) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { goals } = useGoals({}, isAuthenticated);
  const { data: billsDataRaw } = useBills({}, isAuthenticated);
  const [forecast, setForecast] = React.useState(null);
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = React.useState(false);
  const [isRoadmapOpen, setIsRoadmapOpen] = React.useState(false);
  const [currentBalance, setCurrentBalance] = React.useState(0);

  // Normalize bills array from hook response variants
  const bills = React.useMemo(() => {
    if (!billsDataRaw) return [];
    if (Array.isArray(billsDataRaw)) return billsDataRaw;
    if (Array.isArray(billsDataRaw?.data)) return billsDataRaw.data;
    if (Array.isArray(billsDataRaw?.results)) return billsDataRaw.results;
    return [];
  }, [billsDataRaw]);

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

  // Utility: infer recurring obligations from transactions when a bill is missing
  const inferRecurringObligations = React.useCallback(() => {
    const obligations = {};
    const tx = Array.isArray(transactions) ? transactions : [];
    tx.forEach((t) => {
      const name = (t.merchant || t.name || '').toLowerCase();
      const amount = Math.abs(Number(t.amount || t.value || 0));
      if (!amount || !name) return;
      const isMonthly = (t.recurringFrequency || t.frequency || '').includes('month');
      if (isMonthly) {
        const key = name.includes('rent') ? 'Rent' : name.includes('phone') ? 'Phone Bill' : null;
        if (key) obligations[key] = obligations[key] ? Math.max(obligations[key], amount) : amount;
      }
    });
    return obligations;
  }, [transactions]);

  // Build obligations view from bills and inferences
  const obligations = React.useMemo(() => {
    const map = {};
    bills.forEach((b) => {
      const label = (b.name || b.vendor || 'Bill').toString();
      const amt = typeof b.amount === 'string' ? parseFloat(b.amount) : (b.amount || 0);
      if (amt > 0) map[label] = (map[label] || 0) + amt;
    });
    const inferred = inferRecurringObligations();
    Object.entries(inferred).forEach(([k, v]) => { if (!map[k]) map[k] = v; });
    return map;
  }, [bills, inferRecurringObligations]);

  // Baseline category spends (very light: derive from transactions by category)
  const baselines = React.useMemo(() => {
    const totals = {};
    const tx = Array.isArray(transactions) ? transactions : [];
    tx.forEach((t) => {
      const cat = (t.category || t.category_name || 'Other').toString();
      const amt = Math.abs(Number(t.amount || t.value || 0));
      if (!amt) return;
      totals[cat] = (totals[cat] || 0) + amt;
    });
    // crude monthlyization if tx are ~90d
    Object.keys(totals).forEach((k) => { totals[k] = Math.round((totals[k] / 3) * 100) / 100; });
    return totals;
  }, [transactions]);

  // Compute proposed split using simple priority: obligations -> goal minimums -> discretionary
  const proposedSplit = React.useMemo(() => {
    const income = analytics?.monthlyIncome || analytics?.income || 0;
    let remaining = Number(income) || 0;
    const allocations = [];

    // 1) Obligations
    Object.entries(obligations).forEach(([name, amt]) => {
      const amount = Math.min(remaining, Number(amt || 0));
      if (amount > 0) allocations.push({ type: 'bill', name, amount });
      remaining -= amount;
    });

    // 2) Goals minimums
    const today = new Date();
    goals.forEach((g) => {
      const remainingGoal = Math.max(0, (g.target_amount || 0) - (g.current_amount || 0));
      const monthsLeft = Math.max(1, Math.ceil(((new Date(g.target_date || today)).getTime() - today.getTime()) / (1000*60*60*24*30)));
      const minMonthly = Math.min(remaining, Math.ceil(remainingGoal / monthsLeft) || 0);
      if (minMonthly > 0) allocations.push({ type: 'goal', name: g.title || 'Goal', amount: minMonthly });
      remaining -= minMonthly;
    });

    // 3) Discretionary baseline suggestion (cap to remaining)
    const discretionaryApprox = Math.min(remaining, Math.round((Object.values(baselines).reduce((a,b)=>a+b,0) * 0.4) || 0));
    if (discretionaryApprox > 0) allocations.push({ type: 'discretionary', name: 'Discretionary', amount: discretionaryApprox });
    remaining -= discretionaryApprox;

    // 4) Any surplus to Savings
    if (remaining > 0) allocations.push({ type: 'savings', name: 'Surplus Savings', amount: remaining });

    return allocations;
  }, [analytics, obligations, goals, baselines]);

  // Recommendations based on simple rules and forecast (if available)
  const recommendations = React.useMemo(() => {
    const recs = [];
    // Bill increases are not tracked historically here; provide generic checks
    const totalObligations = Object.values(obligations).reduce((a,b)=>a+Number(b||0),0);
    if ((analytics?.monthlyIncome || 0) && totalObligations > (analytics.monthlyIncome * 0.6)) {
      recs.push('Essentials exceed 60% of income. Consider reducing discretionary by 10-15%.');
    }
    if (goals.some(g => ((g.target_amount||0)-(g.current_amount||0)) > 0 && g.priority === 'high')) {
      recs.push('High-priority goals need catch-up. Allocate a fixed weekly amount until target date.');
    }
    if (forecast?.weeks?.some(w => (w.net || 0) < 0)) {
      recs.push('Cash-flow risk detected in a week. Temporarily lower Entertainment and Rideshare caps.');
    }
    if (recs.length === 0) recs.push('All good. Maintain current plan and review mid-month for adjustments.');
    return recs;
  }, [analytics, obligations, goals, forecast]);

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
    <Card className="border-0 shadow-sm bg-white">
      <CardHeader>
        <CardTitle className="flex items-center gap-3">
          <Brain className="w-6 h-6 text-indigo-600" />
            <span className="text-lg font-semibold text-gray-800">AI Financial Insights</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
          {insights.map((insight, index) => (
          <motion.div
            key={insight.title}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: index * 0.1 }}
              className={`group p-3 rounded-lg border ${insight.color}`}
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <insight.icon className={`w-5 h-5 ${insight.color.split(' ')[0]} flex-shrink-0`} />
                <div className="flex items-center justify-between flex-1">
                  <h4 className="font-semibold text-gray-900">
                    {insight.title}
                  </h4>
                  {insight.impact && (
                    <p className={`font-semibold text-sm ${insight.color.split(' ')[0]}`}>
                      {insight.impact}
                    </p>
                  )}
                </div>
              </div>
              <div className="ml-7">
                <p className="text-gray-600 text-sm leading-relaxed">
                  {insight.description}
                </p>
                <Button 
                  variant="link" 
                  size="sm" 
                  className="p-0 h-auto text-indigo-600"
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
                  Learn More
                  <ArrowRight className="w-3 h-3 ml-1" />
                </Button>
              </div>
            </div>
          </motion.div>
        ))}

        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl mx-4 max-h-[90vh] flex flex-col">
              <div className="p-5 border-b flex items-center justify-between flex-shrink-0">
                <div className="flex items-center gap-2">
                  <Split className="w-5 h-5 text-indigo-600" />
                  <h3 className="font-semibold text-gray-900">Split Engine</h3>
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setIsModalOpen(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </Button>
              </div>
              <div className="p-5 space-y-4 flex-1 overflow-y-auto">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="bg-gray-50 rounded-xl p-4 border transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-indigo-50/40 cursor-default">
                    <h4 className="font-semibold text-gray-900 mb-2">Obligations</h4>
                    {Object.keys(obligations).length === 0 ? (
                      <p className="text-sm text-gray-500">No obligations detected.</p>
                    ) : (
                      <ul className="text-sm text-gray-700 space-y-1">
                        {Object.entries(obligations).map(([name, amt]) => (
                          <li key={name} className="flex justify-between"><span>{name}</span><span>${Number(amt).toFixed(0)}</span></li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="bg-gray-50 rounded-xl p-4 border transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-indigo-50/40 cursor-default">
                    <h4 className="font-semibold text-gray-900 mb-2">Goals</h4>
                    {goals.length === 0 ? (
                      <p className="text-sm text-gray-500">No goals found.</p>
                    ) : (
                      <ul className="text-sm text-gray-700 space-y-1">
                        {goals.map((g) => (
                          <li key={g.id || g.title} className="flex justify-between"><span>{g.title}</span><span>${Number(g.monthly_contribution || 0).toFixed(0)}</span></li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="bg-white rounded-xl p-4 border">
                  <h4 className="font-semibold text-gray-900 mb-2">Proposed Split</h4>
                  {proposedSplit.length === 0 ? (
                    <p className="text-sm text-gray-500">Not enough data to compute a split.</p>
                  ) : (
                    <ul className="text-sm text-gray-700 divide-y">
                      {proposedSplit.map((a, idx) => (
                        <li key={idx} className="py-2 flex justify-between">
                          <span>{a.name}</span>
                          <span>${Number(a.amount).toFixed(0)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="bg-white rounded-xl p-4 border">
                  <h4 className="font-semibold text-gray-900 mb-2">Recommendations</h4>
                  <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
                    {recommendations.map((r, i) => (<li key={i}>{r}</li>))}
                  </ul>
                </div>
              </div>
              <div className="p-5 border-t flex justify-end gap-2 flex-shrink-0 bg-white">
                <Button variant="outline" onClick={() => setIsModalOpen(false)}>Close</Button>
              </div>
            </div>
          </div>
        )}

        {/* Calendar Popup */}
        <CalendarPopup 
          isOpen={isCalendarOpen}
          onClose={() => setIsCalendarOpen(false)}
          currentBalance={currentBalance}
        />

        {/* Goal Achievement Roadmap Popup */}
        <GoalAchievementRoadmap 
          isOpen={isRoadmapOpen}
          onClose={() => setIsRoadmapOpen(false)}
        />
      </CardContent>
    </Card>
  );
}
