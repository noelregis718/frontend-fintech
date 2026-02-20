import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../components/ui/dialog";
import { useAuth } from "../services/auth/AuthContext";
import { useBills } from "../hooks/useBills";
import { useGoals } from "../hooks/useGoals";
import { useFinancialDataContext } from "../contexts/FinancialDataContext";
import PageWrapper from "../components/layout/PageWrapper";
import { AnalyticsService } from "../services/api/analyticsService";
import { motion } from "framer-motion";
import {
  AlertCircle,
  Loader2,
} from "lucide-react";
import { NotificationService, InsightsService } from "../services/api";
import NotificationsPanel from "../components/dashboard/NotificationsPanel";
import AnalysisDetailView from "../components/analytics/V2/AnalysisDetailView";
import InsightsOverviewDetailView from "../components/analytics/V2/InsightsOverviewDetailView";
import CreditHealthDetailView from "../components/analytics/V2/CreditHealthDetailView";
import NetWorthDetailView from "../components/analytics/V2/NetWorthDetailView";
import { SmartCashFlowForecast } from "../components/cashflow/forecast/SmartCashFlowForecast";


import { differenceInCalendarDays, parseISO, startOfDay, isValid, isAfter, isSameMonth } from 'date-fns';

// Modular Imports
import {
  formatCurrency,
} from "../components/analytics/V2/AnalyticsUtils";
import {
  FinancialHealthScoreHub,
  KPITile,
  SpendingPaceCard,
  SavingsRateCard,
  FocusCard,
  DebtCreditUtilizationCard,
  SavingsInvestmentCard
} from "../components/analytics/V2/AnalyticsKPIs";
import {
  CategoryPieChart,
  TimeTrendLineChart,
  CashFlowForecastCard,
  ScatterInsightsCard,
  AdvancedInsightsToggleCard
} from "../components/analytics/V2/AnalyticsCharts";
import {
  SpendingBreakdownDialog
} from "../components/analytics/V2/AnalyticsModals";
import {
  SpendingHabitsContainer
} from "../components/analytics/V2/AnalyticsLists";



export default function AnalyticsV2() {
  const [period, setPeriod] = useState("monthly");
  const [showSpendingModal, setShowSpendingModal] = useState(false);
  const [showTrends, setShowTrends] = useState(false);
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [showBreakdown, setShowBreakdown] = useState(false); // For SpendingPaceCard

  // Refactored to use shared context for instant loading
  const {
    spendingData: spending,
    forecastData: rawForecastData,
    plaidTotalBalance: currentBalance,
    isLoading: contextLoading,
    errorMessage: contextError,
    transactions: contextTransactions,
    receipts: contextReceipts,
    liabilities,
    liabilitiesLoading,
    plaidAccounts
  } = useFinancialDataContext();

  // --- Analytics Summary Data State ---
  const [analyticsSummary, setAnalyticsSummary] = useState(null);

  // --- Notification & Analysis State ---
  const [notifications, setNotifications] = useState([]);
  const [isNotificationModalOpen, setIsNotificationModalOpen] = useState(false);
  const [activeModalType, setActiveModalType] = useState('analysis'); // 'analysis' | 'insights' | 'creditHealth'
  const [generationResult, setGenerationResult] = useState(null);
  const [insightsSummary, setInsightsSummary] = useState(null);
  const [creditHealthResult, setCreditHealthResult] = useState(null);
  const [isCreditHealthLoading, setIsCreditHealthLoading] = useState(false);
  const [netWorthResult, setNetWorthResult] = useState(null);
  const [isNetWorthLoading, setIsNetWorthLoading] = useState(false);

  // --- Metric Detail States ---
  const [weeklyInsightsData, setWeeklyInsightsData] = useState(null);
  const [savingsRateData, setSavingsRateData] = useState(null);
  const [refundsData, setRefundsData] = useState(null);
  const [budgetTrendData, setBudgetTrendData] = useState(null);
  const [habitsData, setHabitsData] = useState(null);
  const [healthScoreData, setHealthScoreData] = useState(null);
  const [spendingPaceData, setSpendingPaceData] = useState(null);

  // --- UI Control States ---
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  // Consolidated Fetch Function - Staggered for Speed
  const fetchAllAnalyticsData = useCallback(async () => {
    if (!isAuthenticated) return;

    // Helper to handle and set state for a promise
    const handleSettle = async (promise, setter, transform = (d) => d) => {
      try {
        const res = await promise;
        if (res.data?.success) {
          setter(transform(res.data.data));
        }
      } catch (err) {
        console.error(`Fetch failed for:`, err);
      }
    };

    // 1. Prioritize Critical KPIs for first render
    const priorityPromises = [
      handleSettle(AnalyticsService.getHealthScore(), setHealthScoreData),
      handleSettle(AnalyticsService.getSpendingPace(), setSpendingPaceData),
      handleSettle(AnalyticsService.getAnalyticsSummary(), setAnalyticsSummary),
      handleSettle(AnalyticsService.getSavingsRate(), setSavingsRateData)
    ];

    // Mark initial loading as done once priority data starts arriving (or after a short timeout)
    Promise.allSettled(priorityPromises).finally(() => {
      setIsInitialLoading(false);
    });

    // 2. Fetch Secondary Data in the background
    const secondaryFetch = async () => {
      handleSettle(NotificationService.getNotifications({ limit: 50 }), (payload) => {
        setNotifications(Array.isArray(payload) ? payload : (payload?.notifications || []));
      });
      handleSettle(InsightsService.generateInsights({ categories: ['spending'], forceRefresh: false, priority: 'high' }), setGenerationResult);
      handleSettle(InsightsService.getInsightsSummary(), setInsightsSummary);
      handleSettle(AnalyticsService.getWeeklyInsights(), setWeeklyInsightsData);
      handleSettle(AnalyticsService.getBudgetTrendSummary(), setBudgetTrendData);
      handleSettle(AnalyticsService.getSpendingHabits(), (data) => setHabitsData(data?.habits));
      handleSettle(AnalyticsService.getRefundsSummary(), setRefundsData);
      handleSettle(AnalyticsService.getCreditHealth(), setCreditHealthResult);
    };

    secondaryFetch();
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchAllAnalyticsData();
    }
  }, [isAuthenticated, fetchAllAnalyticsData]);

  const handleMarkRead = async (id) => {
    try {
      await NotificationService.markAsRead(id);
      setNotifications(prev => prev.filter(n => n.id !== id));
      // Refresh summary
      InsightsService.getInsightsSummary().then(res => res.data?.success && setInsightsSummary(res.data.data));
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  };

  const handleDismiss = async (e, id) => {
    if (e && e.stopPropagation) e.stopPropagation();
    try {
      await NotificationService.dismissNotification(id);
      setNotifications(prev => prev.filter(n => n.id !== id));
      // Refresh summary
      InsightsService.getInsightsSummary().then(res => res.data?.success && setInsightsSummary(res.data.data));
    } catch (error) {
      console.error("Failed to dismiss notification:", error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await NotificationService.markAllAsRead();
      setNotifications([]);
      // Refresh summary
      InsightsService.getInsightsSummary().then(res => res.data?.success && setInsightsSummary(res.data.data));
    } catch (error) {
      console.error("Failed to mark all read:", error);
    }
  };

  // Bill Notifications Logic
  const { bills } = useBills({ limit: 100 }, isAuthenticated);

  const billNotifications = useMemo(() => {
    if (!bills || bills.length === 0) return [];

    const normalizedBills = bills.map(bill => ({
      ...bill,
      name: bill.name || bill.merchant,
      amount: typeof bill.amount === 'string' ? parseFloat(bill.amount) : bill.amount,
      dueDate: bill.dueDate || bill.due_date || bill.nextDueDate || bill.next_due_date,
    }));

    const today = startOfDay(new Date());

    return normalizedBills.filter(bill => {
      if (!bill.dueDate) return false;
      const dueDate = parseISO(bill.dueDate);
      if (!isValid(dueDate)) return false;
      if (bill.status === 'paid') return false;
      return isAfter(dueDate, today) && isSameMonth(dueDate, today);
    }).map(bill => {
      const dueDate = parseISO(bill.dueDate);
      const daysUntilDue = differenceInCalendarDays(dueDate, today);
      let message = '';
      let type = 'alert';
      let badgeText = '';

      if (daysUntilDue < 0) {
        message = `Overdue by ${Math.abs(daysUntilDue)} day${Math.abs(daysUntilDue) === 1 ? '' : 's'}`;
        type = 'critical';
      } else if (daysUntilDue === 0) {
        message = 'Due today';
        badgeText = 'Today';
      } else if (daysUntilDue === 1) {
        message = 'Due tomorrow';
        badgeText = '1 day';
        type = 'warning';
      } else {
        message = `Due in ${daysUntilDue} days`;
        badgeText = `${daysUntilDue} days`;
      }

      return {
        id: `bill-${bill.id || bill._id}`,
        type: type,
        title: bill.name,
        message: `${message} - $${bill.amount}`,
        dueDate: bill.dueDate,
        createdAt: new Date().toISOString(),
        isBill: true,
        data: bill,
        daysUntilDue: daysUntilDue,
        badgeText: badgeText
      };
    });
  }, [bills]);

  const allNotifications = useMemo(() => {
    const combined = [...billNotifications, ...notifications];
    return combined.sort((a, b) => {
      if (a.isBill && b.isBill) return a.daysUntilDue - b.daysUntilDue;
      if (a.isBill && a.daysUntilDue <= 1) return -1;
      if (b.isBill && b.daysUntilDue <= 1) return 1;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [billNotifications, notifications]);

  const unreadCount = notifications.length + billNotifications.length;

  // This part is inside the Layout in original file, I need to check where KPITile is rendered.
  // Let's modify the place where kpiData is defined or used to include the fetched data.

  const kpiData = useMemo(() => {
    // Process trends for sparklines
    const processTrend = (data) => data?.map(item => ({ value: item.value || 0 })) || [];

    // Use fetched data if available, otherwise fall back on calculated or summary
    const wealthTrend = analyticsSummary?.trends?.wealthVelocity || [];

    // Inject trends into wealth Velocity chart data
    const wealthChartData = processTrend(wealthTrend);
    if (wealthChartData.length > 0) {
      // @ts-ignore
      wealthChartData.refundTotal = refundsData?.totalRefunds || 0;
    }

    return {
      wealthVelocity: {
        value: analyticsSummary?.wealthVelocity ?? "0", // Fallback
        trend: analyticsSummary?.trends?.wealthVelocity?.[analyticsSummary.trends.wealthVelocity.length - 1]?.value || 0,
        chartData: wealthChartData
      },
      savingsRate: {
        // Use the specific API data if available
        value: savingsRateData?.current_rate !== undefined ? savingsRateData.current_rate : (analyticsSummary?.savingsRate ?? 0),
        benchmark: savingsRateData?.benchmark,
        chartData: processTrend(analyticsSummary?.trends?.savingsRate)
      },
      budgetUtilization: {
        value: budgetTrendData?.currentMonth?.budgetUsedPercentage !== undefined
          ? budgetTrendData.currentMonth.budgetUsedPercentage
          : (analyticsSummary?.budgetUtilization ?? 0),
        trend: budgetTrendData?.comparison?.spendingChange !== undefined
          ? parseFloat(budgetTrendData.comparison.spendingChange)
          : (analyticsSummary?.trends?.budgetStatus?.[analyticsSummary.trends.budgetStatus.length - 1]?.value || 0),
        daysRemaining: budgetTrendData?.currentMonth?.remainingBudget === 0 ? 0 : 7,
        chartData: processTrend(analyticsSummary?.trends?.budgetStatus),
        summary: budgetTrendData?.summary
      },
      totalRefunds: {
        value: refundsData?.totalRefunds !== undefined ? refundsData.totalRefunds : (analyticsSummary?.totalRefunds ?? 0),
        chartData: processTrend(analyticsSummary?.trends?.refunds)
      }
    };
  }, [analyticsSummary, savingsRateData, refundsData, budgetTrendData]);

  // Now, locate where SavingsRateCard is used and pass the correct data
  // It seems SavingsRateCard is used in the UI section, likely replacing a placeholder
  // Check lines around 4600+ in a real scenario, but based on view_file I need to find the render


  // --- End Analytics Summary Data State ---

  // --- End Spending Habits Data State ---


  // --- End Health Score Data State ---









  const { goals } = useGoals({}, isAuthenticated);

  const forecastData = rawForecastData;
  const loading = (contextLoading && !spending) || (authLoading && !isAuthenticated);
  const error = contextError;


  const transactionsForScatter = useMemo(() => {
    const fromReceipts = (contextReceipts || []).map((receipt) => ({
      id: `receipt_${receipt.id || receipt._id}`,
      amount: -(Math.abs(typeof receipt.amount === "string" ? parseFloat(receipt.amount) : receipt.amount || 0)),
      date: receipt.date || receipt.uploadDate || receipt.createdAt,
      category: receipt.category || "Other",
      merchant: receipt.vendorName || receipt.merchant || "Receipt",
    }));
    return [...(contextTransactions || []), ...fromReceipts];
  }, [contextTransactions, contextReceipts]);

  // Optimized: Filter once for the 30-day window and reuse
  const recentTransactions = useMemo(() => {
    if (!transactionsForScatter || transactionsForScatter.length === 0) return [];
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    return transactionsForScatter.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt || tx.posted_at);
      return txDate >= thirtyDaysAgo;
    });
  }, [transactionsForScatter]);

  // --- Category Spending Calculation (Shared) ---
  const categorySpendingData = useMemo(() => {
    if (recentTransactions.length === 0) return [];

    const categoryMap = new Map();
    recentTransactions.forEach((tx) => {
      const amount = Math.abs(Number(tx.amount || 0));
      if (amount <= 0) return;

      const category = tx.category || tx.personal_finance_category?.primary || "Other";
      const current = categoryMap.get(category) || 0;
      categoryMap.set(category, current + amount);
    });

    // Calculate total first for percentage filtering
    const allCategories = Array.from(categoryMap.entries()).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value: Math.round(value),
    }));

    const total = allCategories.reduce((sum, item) => sum + item.value, 0);

    const colors = [
      "#3B82F6", "#8B5CF6", "#EC4899", "#F59E0B", "#10B981", "#6366F1", "#EF4444", "#14B8A6",
      "#f97316", "#eab308", "#84cc16", "#22c55e", "#10b981", "#14b8a6", "#06b6d4"
    ];

    return allCategories
      .sort((a, b) => b.value - a.value)
      .map((item, index) => ({
        ...item,
        color: colors[index % colors.length],
        percentage: total > 0 ? Math.round((item.value / total) * 100) : 0
      }));
  }, [transactionsForScatter]);

  // Filtered version for the small pie chart (threshold of 5%)
  const pieChartData = useMemo(() => {
    if (!categorySpendingData || categorySpendingData.length === 0) return [];

    // Filter categories that are more than 5% of total for the small pie
    const filtered = categorySpendingData.filter((item) => item.percentage >= 5);

    // If we have data and everything was filtered (all small), show all anyway or top 5
    if (categorySpendingData.length > 0 && filtered.length === 0) {
      return categorySpendingData.slice(0, 5);
    }

    return filtered;
  }, [categorySpendingData]);

  // Simplified Metrics - Prioritize Backend Data
  const financialMetrics = useMemo(() => {
    const score = healthScoreData?.score ?? 50;
    const healthLevel = healthScoreData?.level ?? "Fair";
    const totalRefunds = refundsData?.totalRefunds ?? analyticsSummary?.totalRefunds ?? 0;
    const wealthVelocity = analyticsSummary?.wealthVelocity ?? "0.0";
    const savingsRate = savingsRateData?.current_rate ?? analyticsSummary?.savingsRate ?? 0;
    const budgetUtilization = budgetTrendData?.currentMonth?.budgetUsedPercentage ?? analyticsSummary?.budgetUtilization ?? 0;
    const netCashFlow = Number(analyticsSummary?.trends?.netCashFlow?.[analyticsSummary?.trends?.netCashFlow?.length - 1]?.value ?? 0);
    const runwayDays = Number(analyticsSummary?.runwayDays ?? 0);

    // --- Trend Data Generation (Keep for visualization if backend doesn't provide it smoothed) ---
    const generateTrendData = () => {
      // Use trends from analyticsSummary if available
      if (analyticsSummary?.trends) {
        return {
          netFlow: analyticsSummary.trends.netCashFlow?.map(v => ({ value: v.value })) || [],
          savingsRate: analyticsSummary.trends.savingsRate?.map(v => ({ value: v.value })) || [],
          budget: analyticsSummary.trends.budgetStatus?.map(v => ({ value: v.value })) || [],
          refunds: analyticsSummary.trends.refunds?.map(v => ({ value: v.value })) || [],
          wealthVelocity: analyticsSummary.trends.wealthVelocity?.map(v => ({ value: v.value })) || []
        };
      }
      return { netFlow: [], savingsRate: [], budget: [], refunds: [], wealthVelocity: [] };
    };

    return {
      netCashFlow,
      wealthVelocity,
      savingsRate,
      budgetUtilization,
      runwayDays,
      totalRefunds,
      score,
      healthLevel,
      trends: generateTrendData()
    };
  }, [analyticsSummary, healthScoreData, savingsRateData, budgetTrendData, refundsData]);

  if (!isAuthenticated && !authLoading) {
    return (
      <PageWrapper title="Analytics" wrapperClassName="bg-[#F5F5FA] px-6 pt-6 pb-12">
        <div className="flex h-64 items-center justify-center">
          <div className="text-center">
            <AlertCircle className="mx-auto mb-3 h-10 w-10 text-slate-300" />
            <h2 className="mb-1 text-lg font-semibold text-slate-800">
              Sign in to view analytics
            </h2>
            <p className="text-sm text-slate-500">
              Connect your accounts to unlock behavioral and cash-flow insights.
            </p>
          </div>
        </div>
      </PageWrapper>
    );
  }

  return (
    <>
      <PageWrapper title="Analytics" wrapperClassName="bg-[#F5F5FA] px-6 pt-6 pb-10" contentClassName="space-y-6 w-full">
        {/* Page Header */}
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 -mt-3 mb-2 pb-3 border-b border-gray-300 -mx-6 px-6">
          <div>
            <h1 className="text-lg font-bold text-gray-900 mb-1">Analytics</h1>
            <p className="text-[13.5px] text-gray-600 font-medium leading-tight">
              Deep dive into spending patterns, trends, and financial behavior
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              className="flex gap-2 text-gray-700 bg-white border-gray-200 hover:bg-gray-50 active:scale-95 transition-all"
              disabled={isCreditHealthLoading}
              onClick={async () => {
                setActiveModalType('creditHealth');
                setIsNotificationModalOpen(true);
                if (!creditHealthResult) {
                  setIsCreditHealthLoading(true);
                  try {
                    const res = await AnalyticsService.getCreditHealth();
                    if (res.data?.success) {
                      setCreditHealthResult(res.data.data);
                    }
                  } catch (err) {
                    console.error("Failed to fetch credit health:", err);
                  } finally {
                    setIsCreditHealthLoading(false);
                  }
                }
              }}
            >
              {isCreditHealthLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Credit Health Plan"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="flex gap-2 text-gray-700 bg-white border-gray-200 hover:bg-gray-50 active:scale-95 transition-all"
              disabled={isNetWorthLoading}
              onClick={async () => {
                setActiveModalType('netWorth');
                setIsNotificationModalOpen(true);
                if (!netWorthResult) {
                  setIsNetWorthLoading(true);
                  try {
                    const res = await AnalyticsService.getNetWorth({ includeHistory: true, months: 12 });
                    if (res.data?.success) {
                      setNetWorthResult(res.data.data);
                    }
                  } catch (err) {
                    console.error("Failed to fetch net worth:", err);
                  } finally {
                    setIsNetWorthLoading(false);
                  }
                }
              }}
            >
              {isNetWorthLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Net Worth Analysis"}
            </Button>
          </div>
        </div>

        <div className="">
          <div className="space-y-4">
            {error ? (
              <div className="flex h-72 items-center justify-center">
                <div className="flex items-center gap-3 rounded-lg border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  <AlertCircle className="h-4 w-4" />
                  <span>{error}</span>
                </div>
              </div>
            ) : (
              <>
                {/* --- Redesigned Analytics V2 Top Section --- */}
                <div className="mb-6 mt-2">
                  <div className="grid grid-cols-1 xl:grid-cols-[1fr_2.1fr] gap-6 items-stretch">
                    {/* Left Column: Financial Health Score Card */}
                    <div className="flex flex-col">
                      <FinancialHealthScoreHub
                        score={healthScoreData?.score}
                        healthLevel={healthScoreData?.level}
                        drivers={healthScoreData ? healthScoreData.drivers : []}
                        loading={isInitialLoading}
                      />
                    </div>

                    {/* Right Column: Insights Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Column 1: Primary Insights (Left) */}
                      <div className="space-y-6 flex flex-col">
                        <SpendingPaceCard
                          paceData={spendingPaceData}
                          loading={isInitialLoading}
                          onViewBreakdown={() => setShowSpendingModal(true)}
                        />
                        <FocusCard
                          type={1}
                          title="Strategic Focus"
                          data={weeklyInsightsData}
                        />
                      </div>

                      {/* Column 2: Secondary Insights (Right) */}
                      <div className="space-y-6 flex flex-col">
                        <SavingsRateCard
                          rate={financialMetrics.savingsRate}
                          benchmark={savingsRateData?.benchmark}
                          loading={isInitialLoading}
                        />
                        <div className="flex-1 space-y-6 flex flex-col">
                          <FocusCard
                            type={2}
                            title="Action Needed"
                            data={weeklyInsightsData}
                          />
                          <KPITile
                            title="Wealth Velocity"
                            value={
                              <span className="flex items-baseline">
                                {financialMetrics.wealthVelocity || "0.0"}
                              </span>
                            }
                            subValue="Income vs Expense Spikes"
                            color="#8b5cf6"
                            trend={Number(financialMetrics.trends?.wealthVelocity?.[financialMetrics.trends.wealthVelocity.length - 1]?.value || 0)}
                            chartData={financialMetrics.trends?.wealthVelocity}
                            chartColor="#8b5cf6"
                            className="min-h-[130px] p-6 pb-3"
                            loading={isInitialLoading}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Row 1: Category Pie Chart & Spending Habits Split */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
                  <motion.div
                    className="xl:col-span-3"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    whileHover={{ y: -5 }}
                  >
                    <CategoryPieChart data={pieChartData} onShowTrends={setShowTrends} loading={isInitialLoading} />
                  </motion.div>
                  <motion.div
                    className="xl:col-span-9"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.1 }}
                    whileHover={{ y: -5 }}
                  >
                    <SpendingHabitsContainer transactions={transactionsForScatter} habitsData={habitsData} loading={isInitialLoading} />
                  </motion.div>
                </div>

                {/* Row 2: Scatter Insights & Advanced Trends */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 mt-6">
                  <motion.div
                    className="xl:col-span-8 h-full"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    whileHover={{ y: -5 }}
                  >
                    <ScatterInsightsCard transactions={transactionsForScatter} />
                  </motion.div>
                  <motion.div
                    className="xl:col-span-4 h-full"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.1 }}
                    whileHover={{ y: -5 }}
                  >
                    <AdvancedInsightsToggleCard transactions={transactionsForScatter} />
                  </motion.div>
                </div>

                {/* Row 3: Cash Flow, Debt Utilization, and Savings Contributions */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
                  <motion.div
                    className="lg:col-span-1"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    whileHover={{ y: -5 }}
                  >
                    <SmartCashFlowForecast
                      transactions={transactionsForScatter}
                      apiForecast={forecastData}
                      realBalance={currentBalance}
                    />
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.2 }}
                    whileHover={{ y: -5 }}
                  >
                    <DebtCreditUtilizationCard
                      liabilities={liabilities}
                      creditHealth={creditHealthResult}
                      accounts={plaidAccounts} // Pass accounts for name resolution
                      loading={isInitialLoading || liabilitiesLoading}
                    />
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.3 }}
                    whileHover={{ y: -5 }}
                  >
                    <SavingsInvestmentCard goals={goals} />
                  </motion.div>
                </div>
              </>
            )}
          </div>
        </div>
      </PageWrapper >

      <SpendingBreakdownDialog
        isOpen={showSpendingModal}
        onOpenChange={setShowSpendingModal}
        data={categorySpendingData}
      />

      <Dialog open={showTrends} onOpenChange={setShowTrends}>
        <DialogContent className="sm:max-w-4xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black tracking-tight">Financial Trends</DialogTitle>
            <DialogDescription className="text-sm font-black text-slate-500 tracking-tight">
              Spending patterns over time
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <TimeTrendLineChart transactions={transactionsForScatter} isModal={true} />
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isNotificationModalOpen} onOpenChange={setIsNotificationModalOpen}>
        <DialogContent className={`p-0 border-none bg-transparent shadow-none ${activeModalType === 'creditHealth' ? 'max-w-lg' : 'max-w-md'} w-full flex justify-center items-center`}>
          <div className="w-full">
            {activeModalType === 'creditHealth' ? (
              <CreditHealthDetailView
                data={creditHealthResult}
                onClose={() => setIsNotificationModalOpen(false)}
              />
            ) : activeModalType === 'netWorth' ? (
              <NetWorthDetailView
                data={netWorthResult}
                onClose={() => setIsNotificationModalOpen(false)}
              />
            ) : activeModalType === 'analysis' ? (
              <AnalysisDetailView data={generationResult} />
            ) : (
              <InsightsOverviewDetailView summary={insightsSummary} />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}


