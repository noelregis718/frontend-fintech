import React, { useEffect, useMemo, useState } from "react";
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
  Zap,
  AlertCircle,
  Loader2,
  Activity,
  List,
} from "lucide-react";
import { NotificationService, InsightsService } from "../services/api";
import NotificationsPanel from "../components/dashboard/NotificationsPanel";
import AnalysisDetailView from "../components/analytics/V2/AnalysisDetailView";
import InsightsOverviewDetailView from "../components/analytics/V2/InsightsOverviewDetailView";
import CreditHealthDetailView from "../components/analytics/V2/CreditHealthDetailView";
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


// --- Financial Health Score Components ---

// Extracted KPIs and Score Cards to AnalyticsKPIs.jsx


// Utilities extracted to AnalyticsUtils.js


// --- New Spending Breakdown Modal Component ---
// Extracted SpendingBreakdownDialog to AnalyticsModals.jsx


// Category Pie Chart Component
// Extracted CategoryPieChart to AnalyticsCharts.jsx


// Simple high-level category classifier for merchants/transactions
// getSimpleCategory extracted to AnalyticsUtils.js


// Category â†’ Company/Place Spending Treemap Heatmap (TradingView-style)
// Extracted CategoryHeatmapTreemap to AnalyticsCharts.jsx





// Time Trend Line Chart Component (Modified for Modal use)
// Extracted TimeTrendLineChart to AnalyticsCharts.jsx


// Spending Habits Component - Splitting into List and Detail
// Extracted SpendingHabitsContainer to AnalyticsLists.jsx


// Top Merchants List Component (Extracted for reuse)
// Extracted TopMerchantsList to AnalyticsLists.jsx


// Spending Velocity Component refined to match image
// Extracted SpendingVelocityChart to AnalyticsCharts.jsx

// Fixed vs Discretionary Component refined to match image
// Extracted FixedVsDiscretionaryChart to AnalyticsCharts.jsx

// Re-implemented MerchantAnalysis for modal use
// Extracted MerchantAnalysis to AnalyticsLists.jsx
// Spending Heatmap Calendar Component
// Extracted SpendingHeatmapCalendar to AnalyticsCharts.jsx

// Custom Report Builder Component
// Extracted CustomReportBuilder to AnalyticsModals.jsx

// Keep existing VoronoiSpendCard component
// Extracted VoronoiSpendCard to AnalyticsCharts.jsx

// Extracted VoronoiSpendCard to AnalyticsCharts.jsx
// Extracted CashFlowForecastCard to AnalyticsCharts.jsx

// Debt & Credit Utilization Card Component
// Extracted DebtCreditUtilizationCard to AnalyticsKPIs.jsx

// Savings & Investment Contributions Component
// Savings & Investment Contributions Component
// Extracted SavingsInvestmentCard to AnalyticsKPIs.jsx

// Refactored ScatterInsightsCard
// Extracted ScatterInsightsCard to AnalyticsCharts.jsx

// Time-of-Day Spend Distribution Component
// Extracted TimeOfDaySpendDistribution to AnalyticsCharts.jsx

// Advanced Insights Toggle Card (Right)
// Extracted AdvancedInsightsToggleCard content to AnalyticsV2 components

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
    receipts: contextReceipts
  } = useFinancialDataContext();

  // --- Analytics Summary Data State ---
  const [analyticsSummary, setAnalyticsSummary] = useState(null);

  // --- Notification Data State ---
  const [notifications, setNotifications] = useState([]);
  const [isNotificationModalOpen, setIsNotificationModalOpen] = useState(false);
  const [activeModalType, setActiveModalType] = useState('analysis'); // 'analysis' | 'insights' | 'creditHealth'
  const [generationResult, setGenerationResult] = useState(null);
  const [insightsSummary, setInsightsSummary] = useState(null);
  const [creditHealthResult, setCreditHealthResult] = useState(null);
  const [isCreditHealthLoading, setIsCreditHealthLoading] = useState(false);

  // Fetch notifications
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const response = await NotificationService.getNotifications({ limit: 50 });
        if (response.data?.success) {
          const payload = response.data.data;
          const items = Array.isArray(payload) ? payload : (payload?.notifications || []);
          setNotifications(items);
        }
      } catch (error) {
        console.error("Failed to fetch notifications:", error);
      }
    };
    if (isAuthenticated) {
      fetchNotifications();
    }
  }, [isAuthenticated]);

  // Fetch generation result and insights summary
  useEffect(() => {
    if (isAuthenticated) {
      // Latest Analysis Data
      InsightsService.generateInsights({
        categories: ['spending'],
        forceRefresh: false,
        priority: 'high'
      }).then(response => {
        if (response.data?.success) {
          setGenerationResult(response.data.data);
        }
      }).catch(err => console.warn('Failed to fetch latest analysis:', err));

      // Insights Summary
      InsightsService.getInsightsSummary().then(response => {
        if (response.data?.success) {
          setInsightsSummary(response.data.data);
        }
      }).catch(err => console.warn('Failed to fetch insights summary:', err));
    }
  }, [isAuthenticated]);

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

  // --- Weekly Insights Data State ---
  const [weeklyInsightsData, setWeeklyInsightsData] = useState(null);

  useEffect(() => {
    const fetchWeeklyInsights = async () => {
      try {
        const response = await AnalyticsService.getWeeklyInsights();
        if (response.data?.success) {
          setWeeklyInsightsData(response.data.data);
        }
      } catch (error) {
        console.error("Failed to fetch weekly insights:", error);
      }
    };
    fetchWeeklyInsights();
  }, []);
  // --- End Weekly Insights Data State ---

  // --- Savings Rate Data State ---
  const [savingsRateData, setSavingsRateData] = useState(null);
  useEffect(() => {
    const fetchSavingsRate = async () => {
      try {
        const response = await AnalyticsService.getSavingsRate();
        if (response.data?.success) {
          setSavingsRateData(response.data.data);
        }
      } catch (error) {
        console.error("Failed to fetch savings rate:", error);
      }
    };
    fetchSavingsRate();
  }, []);
  // --- End Savings Rate Data State ---

  // --- Refunds Data State ---
  const [refundsData, setRefundsData] = useState(null);
  useEffect(() => {
    const fetchRefunds = async () => {
      try {
        const response = await AnalyticsService.getRefundsSummary();
        if (response.data?.success) {
          setRefundsData(response.data.data);
        }
      } catch (error) {
        console.error("Failed to fetch refunds summary:", error);
      }
    };
    fetchRefunds();
  }, []);
  // --- End Refunds Data State ---

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const response = await AnalyticsService.getAnalyticsSummary();
        if (response.data?.success) {
          setAnalyticsSummary(response.data.data);
        }
      } catch (error) {
        console.error("Failed to fetch analytics summary:", error);
      }
    };
    fetchSummary();
  }, []);

  // --- Budget Trend Data State ---
  const [budgetTrendData, setBudgetTrendData] = useState(null);
  useEffect(() => {
    const fetchBudgetTrend = async () => {
      try {
        const response = await AnalyticsService.getBudgetTrendSummary();
        if (response.data?.success) {
          setBudgetTrendData(response.data.data);
        }
      } catch (error) {
        console.error("Failed to fetch budget trend summary:", error);
      }
    };
    fetchBudgetTrend();
  }, []);
  // --- End Budget Trend Data State ---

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

  // --- Spending Habits Data State ---
  const [habitsData, setHabitsData] = useState(null);

  useEffect(() => {
    const fetchHabits = async () => {
      try {
        const response = await AnalyticsService.getSpendingHabits();
        if (response.data?.success) {
          setHabitsData(response.data.data.habits);
        }
      } catch (error) {
        console.error("Failed to fetch spending habits:", error);
      }
    };
    fetchHabits();
  }, []);
  // --- End Spending Habits Data State ---


  // --- Health Score Data State ---
  const [healthScoreData, setHealthScoreData] = useState(null);

  useEffect(() => {
    const fetchHealthScore = async () => {
      try {
        const response = await AnalyticsService.getHealthScore();
        if (response.data?.success) {
          setHealthScoreData(response.data.data);
        }
      } catch (error) {
        console.error("Failed to fetch health score:", error);
      }
    };
    fetchHealthScore();
  }, []);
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

  // --- Category Spending Calculation (Shared) ---
  const categorySpendingData = useMemo(() => {
    if (!transactionsForScatter || transactionsForScatter.length === 0) return [];

    const categoryMap = new Map();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    transactionsForScatter.forEach((tx) => {
      const txDate = new Date(tx.date || tx.createdAt || tx.posted_at);
      if (txDate < thirtyDaysAgo) return;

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

  // --- Financial Health Calculations ---
  const financialMetrics = useMemo(() => {
    // 1. Wealth Velocity (Progress Acceleration)
    const baseForecast = forecastData?.forecasts?.base || {};
    const summary = baseForecast.summary || forecastData?.summary || {};
    const netCashFlow = Number(summary.netCashFlow ?? summary.net_change ?? 0);

    // We'll define Wealth Velocity as the speed of asset accumulation: (Savings + Investments) / Income
    // This is more actionable than raw cash flow.

    // 2. Savings Rate & Budget Adherence
    // Filter for current month to match Dashboard's default 'month' period
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const txs = (transactionsForScatter || []).filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt || tx.posted_at);
      return txDate >= startOfMonth && txDate <= now;
    });

    let monthlyIncome = 0;
    let monthlyExpenses = 0;
    let totalRefunds = 0;
    txs.forEach(tx => {
      const amount = Number(tx.amount || 0);
      const type = String(tx.type || '').toLowerCase();
      const category = String(tx.category || '').toLowerCase();
      const isRefund = tx.isRefund || type === 'refund' || category.includes('refund');

      if (tx.id?.startsWith('receipt_')) {
        monthlyExpenses += Math.abs(amount);
      } else if (isRefund) {
        totalRefunds += Math.abs(amount);
      } else if (amount < 0) {
        monthlyIncome += Math.abs(amount);
      } else {
        monthlyExpenses += amount;
      }
    });

    const totalInflow = monthlyIncome + totalRefunds;
    const savingsAmount = Math.max(0, totalInflow - monthlyExpenses);
    const savingsRate = totalInflow > 0 ? (savingsAmount / totalInflow) * 100 : 0;

    // 3. Budget Adherence (against bills)
    const fixedCosts = (bills || []).reduce((sum, b) => sum + (Number(b.amount) || 0), 0);
    const budgetUtilization = fixedCosts > 0 ? Math.min(Math.round((monthlyExpenses / fixedCosts) * 100), 100) : 0;

    // 4. Runway / Cushion
    const runwayDays = Number(baseForecast?.runway?.runwayDays ?? forecastData?.runwayDays ?? 0);

    // Health Score Logic (Matching Dashboard/SummaryBoxes logic exactly)
    let totalScore = 50; // Base score
    if (savingsRate > 20) totalScore += 30;
    else if (savingsRate > 15) totalScore += 25;
    else if (savingsRate > 10) totalScore += 20;
    else if (savingsRate > 5) totalScore += 15;
    else if (savingsRate > 0) totalScore += 10;
    else totalScore -= 10;

    if (currentBalance > 10000) totalScore += 20;
    else if (currentBalance > 5000) totalScore += 15;
    else if (currentBalance > 1000) totalScore += 10;
    else if (currentBalance > 0) totalScore += 5;

    const roundedScore = Math.max(0, Math.min(100, totalScore));

    let healthLevel = 'Low';
    if (roundedScore >= 90) healthLevel = 'Great';
    else if (roundedScore >= 75) healthLevel = 'Good';
    else if (roundedScore >= 60) healthLevel = 'Fair';
    else if (roundedScore >= 40) healthLevel = 'Poor';

    // 5. Wealth Velocity Calculation
    // We'll define this as the "Rate of Wealth Accumulation"
    const wealthAccumulation = savingsAmount + (totalRefunds * 0.5); // Refunds are "found" wealth
    const wealthVelocity = totalInflow > 0 ? ((wealthAccumulation / totalInflow) * 100).toFixed(1) : 0;

    // --- Trend Data Generation ---
    const generateTrendData = () => {
      const days = 30;
      const trendData = {
        netFlow: [],
        savingsRate: [],
        budget: [],
        refunds: []
      };

      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - (days * 24 * 60 * 60 * 1000));

      const dailyMap = new Map();
      for (let i = 0; i < days; i++) {
        const date = new Date(thirtyDaysAgo.getTime() + (i * 24 * 60 * 60 * 1000)).toISOString().split('T')[0];
        dailyMap.set(date, { income: 0, expense: 0, refunds: 0 });
      }

      txs.forEach(tx => {
        const dateStr = new Date(tx.date || tx.createdAt || tx.posted_at).toISOString().split('T')[0];
        if (dailyMap.has(dateStr)) {
          const day = dailyMap.get(dateStr);
          const amount = Number(tx.amount || 0);
          const type = String(tx.type || '').toLowerCase();
          const category = String(tx.category || '').toLowerCase();
          const isRefund = tx.isRefund || type === 'refund' || category.includes('refund');

          if (tx.id?.startsWith('receipt_')) {
            day.expense += Math.abs(amount);
          } else if (isRefund) {
            day.refunds += Math.abs(amount);
          } else if (amount < 0) {
            day.income += Math.abs(amount);
          } else {
            day.expense += amount;
          }
        }
      });

      let cumulativeRefunds = 0;
      dailyMap.forEach((vals, date) => {
        const dailyInflow = vals.income + vals.refunds;
        const dailyNet = dailyInflow - vals.expense;
        const dailyUtilization = fixedCosts > 0 ? (vals.expense / (fixedCosts / 30)) * 100 : 0;

        cumulativeRefunds += vals.refunds;

        // Calculate Daily Wealth Velocity % (Efficiency)
        const dailyVelocity = dailyInflow > 0 ? (Math.max(0, dailyNet) / dailyInflow) * 100 : 0;

        // Use a simple 3-day moving average for smoothing if there's enough data
        const prevValues = trendData.netFlow.slice(-2).map(v => v.value);
        const smoothedValue = prevValues.length > 0
          ? (prevValues.reduce((a, b) => a + b, 0) + dailyVelocity) / (prevValues.length + 1)
          : dailyVelocity;

        trendData.netFlow.push({ value: smoothedValue });
        trendData.savingsRate.push({ value: dailyVelocity });
        trendData.budget.push({ value: Math.min(100, dailyUtilization) });
        trendData.refunds.push({ value: cumulativeRefunds });
      });

      return trendData;
    };

    return {
      netCashFlow,
      wealthVelocity,
      savingsRate,
      budgetUtilization,
      runwayDays,
      totalRefunds,
      score: roundedScore,
      healthLevel,
      trends: generateTrendData()
    };
  }, [transactionsForScatter, forecastData, bills]);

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
          </div>
        </div>

        {/* Main Content Container - Styling Removed */}
        <div className="">
          <div className="space-y-4">
            {loading ? (
              <div className="flex h-72 items-center justify-center">
                <div className="text-center text-slate-500">
                  <Loader2 className="mx-auto mb-3 h-8 w-8 animate-spin text-purple-500" />
                  Loading analytics from backend...
                </div>
              </div>
            ) : error ? (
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
                        score={financialMetrics.score}
                        healthLevel={financialMetrics.healthLevel}
                        drivers={healthScoreData ? healthScoreData.drivers : []}
                      />
                    </div>

                    {/* Right Column: Insights Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Column 1: Primary Insights (Left) */}
                      <div className="space-y-6 flex flex-col">
                        <SpendingPaceCard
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
                          rate={kpiData.savingsRate?.value || 0}
                          benchmark={kpiData.savingsRate?.benchmark}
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
                                {kpiData.wealthVelocity?.value || "0.0"}
                              </span>
                            }
                            subValue="Income vs Expense Spikes"
                            color="#8b5cf6"
                            trend={Number(kpiData.wealthVelocity?.trend || 0)}
                            chartData={kpiData.wealthVelocity?.chartData}
                            chartColor="#8b5cf6"
                            className="min-h-[130px] p-6 pb-3"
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
                    <CategoryPieChart data={pieChartData} onShowTrends={setShowTrends} />
                  </motion.div>
                  <motion.div
                    className="xl:col-span-9"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.1 }}
                    whileHover={{ y: -5 }}
                  >
                    <SpendingHabitsContainer transactions={transactionsForScatter} habitsData={habitsData} />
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
                    <DebtCreditUtilizationCard />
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
              <CreditHealthDetailView data={creditHealthResult} />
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


