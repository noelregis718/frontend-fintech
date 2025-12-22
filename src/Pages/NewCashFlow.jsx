import React, { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { useAuth } from "../services/auth/AuthContext";
import PageWrapper from "../components/layout/PageWrapper";
import { CashFlowService } from "../services/api/cashFlowService";
import { useGoals } from "../hooks/useGoals";
import { useTransactions } from "../hooks/useTransactions";
import { useBills } from "../hooks/useBills";
import { motion } from "framer-motion";
import { Loader2, AlertCircle, TrendingUp, ArrowUpRight, ArrowDownRight, Clock, CheckCircle2, XCircle } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PolarAngleAxis, PolarGrid, Radar, RadarChart } from "recharts";
import BasicDatePicker from "../components/ui/calendar-1";
import { AnimatedRadialChart } from "../components/ui/animated-radial-chart";
import { SavingsGraph } from "../components/ui/savings-graph";
import { Chart, ChartTooltip, ChartTooltipContent } from "../components/ui/radar-chart";
import { getTransactionAmountAbs, isDebitTransaction, isTransferTransaction } from "../utils/transactionClassification";
import { format } from "date-fns";

// Helper to format currency safely
const formatCurrency = (value) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "$0";
  const num = Number(value);
  const sign = num < 0 ? "-" : "";
  return `${sign}$${Math.abs(num).toLocaleString()}`;
};

// Helper to format dates as "APR 28"
const formatShortDate = (iso) => {
  if (!iso) return "--";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "--";
  return d
    .toLocaleDateString("en-US", { month: "short", day: "2-digit" })
    .toUpperCase();
};

const CashFlowKPIStripNew = ({ forecastData }) => {
  const baseForecast = forecastData?.forecasts?.base || {};
  const summary = baseForecast.summary || forecastData?.summary || {};
  const runway = baseForecast.runway || {};

  const netCashFlow = Number(summary.netCashFlow ?? summary.net_change ?? 0);
  const runwayDays = Number(runway.runwayDays ?? forecastData?.runwayDays ?? 0);

  const status = useMemo(() => {
    if (!forecastData) return { label: "LOADING", tone: "neutral" };
    if (runwayDays >= 60 && netCashFlow >= 0) return { label: "HEALTHY", tone: "good" };
    if (runwayDays >= 30 && netCashFlow >= -100) return { label: "WATCH", tone: "warning" };
    if (runwayDays > 0) return { label: "AT RISK", tone: "bad" };
    return { label: "UNKNOWN", tone: "neutral" };
  }, [forecastData, runwayDays, netCashFlow]);

  const safeToSpendToday = useMemo(() => {
    if (!forecastData) return 0;
    const period = (forecastData.period || "monthly").toLowerCase();
    const days = period === "weekly" ? 7 : period === "yearly" ? 365 : 30;
    const income = Number(summary.totalIncome ?? forecastData.incomePrediction ?? 0);
    const expenses = Number(summary.totalExpenses ?? forecastData.expensePrediction ?? 0);
    const dailyNet = (income - expenses) / days;
    return Math.max(0, Math.round(dailyNet));
  }, [forecastData, summary]);

  const toneClasses =
    status.tone === "good"
      ? { text: "text-emerald-500" }
      : status.tone === "warning"
      ? { text: "text-amber-500" }
      : status.tone === "bad"
      ? { text: "text-rose-500" }
      : { text: "text-slate-600" };

  return (
    <Card className="mb-6 border-purple-100 rounded-[24px] bg-gradient-to-r from-purple-50/80 via-white/80 to-indigo-50/80 shadow-md shadow-purple-100/60 backdrop-blur-xl">
      <CardContent className="flex flex-col items-stretch justify-between gap-2 px-4 py-3 md:flex-row md:items-center md:px-4 md:py-3 md:gap-10">
        <div className="flex flex-wrap items-center gap-4 md:gap-10">
          <div className="flex flex-col justify-center">
            <div className="text-sm font-semibold tracking-[0.06em] text-slate-600 leading-[1.1] mb-1">
              Cashflow Status
            </div>
            <div className={`mt-0 text-2xl font-extrabold leading-[1.05] ${toneClasses.text}`}>
              {status.label}
            </div>
          </div>

          <div className="flex flex-col justify-center">
            <div className="text-sm font-semibold tracking-[0.06em] text-slate-600 leading-[1.1] mb-1">
              Cushion Days
            </div>
            <div className="mt-0 flex items-baseline gap-1">
              <span className="text-2xl font-extrabold text-purple-700 leading-[1.05]">
                {runwayDays || "--"}
              </span>
              {runwayDays ? (
                <span className="text-2xl font-extrabold text-purple-500 leading-[1.05]">
                  DAYS
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col justify-center">
            <div className="text-sm font-semibold tracking-[0.06em] text-slate-600 leading-[1.1] mb-1">
              Next Break Point
            </div>
            <div className="mt-0 text-2xl font-extrabold text-purple-700 leading-[1.05]">
              {formatShortDate(runway.runwayDate || forecastData?.generatedAt)}
            </div>
          </div>

          <div className="flex flex-col justify-center">
            <div className="text-sm font-semibold tracking-[0.06em] text-slate-600 leading-[1.1] mb-1">
              Safe to Spend Today
            </div>
            <div className="mt-0 flex items-baseline gap-1">
              <span className="text-2xl font-extrabold text-purple-700 leading-[1.05]">
                {formatCurrency(safeToSpendToday)}
              </span>
            </div>
          </div>
        </div>

        <div className="hidden min-w-[210px] items-center justify-center rounded-2xl border border-purple-200 bg-white/80 px-4 py-3 text-[11px] text-slate-600 shadow-sm md:flex">
          <div className="mr-3 flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-indigo-500 text-white shadow-md">
            <span className="text-lg leading-none">🔒</span>
          </div>
          <div>
            <div className="font-semibold text-slate-800">
              At {runwayDays || "--"} Cushion Days
            </div>
            <div className="text-[10px] text-slate-500">
              Emergency fund completes in ~2 months
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

const HeroCashFlowChart = ({ forecastData }) => {
  const chartData = useMemo(() => {
    const baseForecast = forecastData?.forecasts?.base || {};
    const points = baseForecast.forecast || forecastData?.forecast || [];
    if (!Array.isArray(points)) return [];

    // Calculate week labels based on forecast data dates or current date
    const getWeekLabel = (p, idx) => {
      let weekStart;
      
      // Try to use date from forecast point if available
      if (p.date || p.startDate || p.periodStart) {
        const dateStr = p.date || p.startDate || p.periodStart;
        weekStart = new Date(dateStr);
        if (isNaN(weekStart.getTime())) {
          weekStart = null;
        }
      }
      
      // If no valid date, calculate from current date
      if (!weekStart) {
        const now = new Date();
        const currentWeekStart = new Date(now);
        currentWeekStart.setDate(now.getDate() - now.getDay());
        weekStart = new Date(currentWeekStart);
        weekStart.setDate(currentWeekStart.getDate() + (idx * 7));
      } else {
        // If we have a date, find the start of that week (Sunday)
        const dayOfWeek = weekStart.getDay();
        weekStart.setDate(weekStart.getDate() - dayOfWeek);
      }
      
      // Calculate end of week (Saturday)
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);
      
      const startMonth = weekStart.toLocaleDateString('en-US', { month: 'short' });
      const startDay = weekStart.getDate();
      const endMonth = weekEnd.toLocaleDateString('en-US', { month: 'short' });
      const endDay = weekEnd.getDate();
      
      if (startMonth === endMonth) {
        return `${startMonth} ${startDay}-${endDay}`;
      } else {
        return `${startMonth} ${startDay} - ${endMonth} ${endDay}`;
      }
    };

    return points.map((p, idx) => {
      const weekLabel = getWeekLabel(p, idx);
      return {
        label: weekLabel || `Week ${idx + 1}`,
        inflow: Number(p.income ?? p.inflow ?? 0),
        outflow: Number(p.expenses ?? p.outflow ?? 0),
        net: Number(p.netCashFlow ?? p.net ?? 0),
      };
    });
  }, [forecastData]);

  if (!chartData.length) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-slate-400">
        <TrendingUp className="w-10 h-10 mb-2" />
        <p className="text-sm">Cash flow forecast will appear here once data is available.</p>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={420}>
      <BarChart data={chartData} stackOffset="sign" margin={{ top: 20, right: 30, left: 10, bottom: 70 }} barCategoryGap="20%">
        <XAxis 
          dataKey="label" 
          tickLine={false} 
          axisLine={false} 
          tickMargin={12} 
          interval={0}
          angle={-45}
          textAnchor="end"
          tick={{ fontSize: 11, fontWeight: 500 }} 
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
          tick={{ fontSize: 11, fontWeight: 500 }}
        />
        <Tooltip
          cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
          content={({ active, payload }) => {
            if (!active || !payload) return null;
            return (
              <div className="rounded-lg border border-slate-100 bg-white p-3 shadow-xl shadow-purple-500/10">
                <div className="mb-2 text-xs font-bold text-slate-800">{payload[0].payload.label}</div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-4 text-[11px]">
                    <span className="text-slate-500">Inflow:</span>
                    <span className="font-bold text-purple-600">{formatCurrency(payload[0].payload.inflow)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 text-[11px]">
                    <span className="text-slate-500">Outflow:</span>
                    <span className="font-bold text-sky-500">{formatCurrency(payload[0].payload.outflow)}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-4 border-t pt-1 text-[11px]">
                    <span className="text-slate-800 font-medium">Net:</span>
                    <span className={`font-bold ${payload[0].payload.net >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {formatCurrency(payload[0].payload.net)}
                    </span>
                  </div>
                </div>
              </div>
            );
          }}
        />
        <Bar dataKey="inflow" stackId="cash" fill="#a855f7" radius={[6, 6, 0, 0]} barSize={32} />
        <Bar dataKey="outflow" stackId="cash" fill="#38bdf8" radius={[0, 0, 6, 6]} barSize={32} />
      </BarChart>
    </ResponsiveContainer>
  );
};

const GoalsAndSavings = ({ goals, transactions }) => {
  const activeGoals = goals || [];

  const monthlySavings = useMemo(() => {
    if (!transactions || !transactions.length) return 0;
    const now = new Date();
    const month = now.getMonth();
    const year = now.getFullYear();
    return transactions
      .filter((t) => {
        const d = new Date(t.date || t.posted_at || t.created_at);
        if (Number.isNaN(d.getTime())) return false;
        return d.getMonth() === month && d.getFullYear() === year && Number(t.amount || 0) > 0;
      })
      .reduce((sum, t) => sum + Math.abs(Number(t.amount || 0)), 0);
  }, [transactions]);

  return (
    <div className="flex flex-col gap-4 h-full w-full">
      {/* Active Goals - enhanced glossy tile */}
      <div className="flex-1 relative rounded-[24px] overflow-hidden min-w-0">
        {/* Enhanced glossy / frosted glass effect */}
        <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-[24px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-[24px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-[24px] pointer-events-none" />
        <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-[24px] border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-[24px] pointer-events-none" />

        <Card className="relative z-10 bg-transparent border-0 shadow-none h-full">
          <CardHeader className="pb-2 px-5 pt-5">
            <CardTitle className="text-sm font-bold text-slate-800">
              Active Goals
            </CardTitle>
            <div className="text-[10px] font-medium text-slate-400">Savings Insights</div>
          </CardHeader>
          <CardContent className="space-y-3 px-5 pb-5">
          {activeGoals.length === 0 ? (
            <p className="text-[11px] text-slate-500">No active goals.</p>
          ) : (
            activeGoals.slice(0, 2).map((goal) => (
              <div key={goal.id || goal._id} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-50 text-sm shrink-0">
                      {goal.name?.toLowerCase().includes('internet') ? '🌐' : '💰'}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-slate-800 truncate max-w-[120px]">
                        {goal.name || goal.title}
                      </div>
                      <div className="text-[9px] font-medium text-slate-400">
                        {formatCurrency(goal.monthly_contribution || 0)}/mo
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-black text-slate-800 shrink-0">+{Math.round(goal.progress_percent || 0)}%</span>
                </div>
                <div className="h-1 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-purple-500"
                    style={{ width: `${Math.min(100, goal.progress_percent || 0)}%` }}
                  />
                </div>
              </div>
            ))
          )}
          </CardContent>
        </Card>
      </div>

      {/* Savings Engine - enhanced glossy tile */}
      <div className="flex-1 relative rounded-[24px] overflow-hidden min-w-0">
        {/* Enhanced glossy / frosted glass effect */}
        <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-[24px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-[24px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-[24px] pointer-events-none" />
        <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-[24px] border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-[24px] pointer-events-none" />

        <Card className="relative z-10 bg-transparent border-0 shadow-none h-full">
          <CardHeader className="pb-2 px-5 pt-5">
            <CardTitle className="text-sm font-bold text-slate-800">
              Savings Engine
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 px-5 pb-5">
          <div className="text-[10px] text-slate-500 leading-tight">Auto-save $100 on surplus days</div>
          <div className="h-12 w-full rounded-lg bg-purple-50/50 flex items-center justify-center overflow-hidden relative">
            <SavingsGraph width={120} height={40} />
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold text-slate-700">Predictive Velocity</span>
              <div className="h-3 w-6 rounded-full bg-slate-200 relative shrink-0">
                <div className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-white" />
              </div>
            </div>
            <div className="text-[9px] text-slate-400">Auto-pause on density</div>
            <div className="h-1 w-full rounded-full bg-slate-100">
              <div className="h-full w-2/3 rounded-full bg-purple-500" />
            </div>
          </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

const CategoryBreakdown = ({ transactions = [] }) => {
  // Calculate category spending from transactions (last 30 days for expenses, current month for recent transactions)
  const categoryData = useMemo(() => {
    if (!transactions || transactions.length === 0) return { totalExpenses: 0, maxExpenses: 0, recentTransactions: [] };

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    // Filter for last 30 days for expense calculation
    const recentTx = transactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      return txDate >= thirtyDaysAgo && !isTransferTransaction(tx) && isDebitTransaction(tx);
    });

    // Calculate total expenses
    const totalExpenses = recentTx.reduce((sum, tx) => {
      return sum + getTransactionAmountAbs(tx);
    }, 0);

    // Calculate max value for speedometer (use 1.2x of total for better visualization, or minimum 1000)
    const maxExpenses = Math.max(totalExpenses * 1.2, 1000);

    // Get current month date range for recent transactions
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    startOfMonth.setHours(0, 0, 0, 0);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    endOfMonth.setHours(23, 59, 59, 999);

    // Filter transactions for current month only (all types, not just debits)
    const thisMonthTx = transactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      return txDate >= startOfMonth && txDate <= endOfMonth && !isTransferTransaction(tx);
    });

    // Get recent transactions with status from current month
    const recentTransactions = thisMonthTx
      .sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt))
      .slice(0, 3)
      .map(tx => ({
        date: tx.date || tx.createdAt,
        amount: getTransactionAmountAbs(tx),
        description: tx.description || tx.merchantName || tx.name || 'Transaction',
        status: tx.status || (tx.pending ? 'pending' : 'confirmed')
      }));

    return { totalExpenses, maxExpenses, recentTransactions };
  }, [transactions]);

  const getStatusInfo = (status) => {
    const normalized = (status || '').toLowerCase();
    if (normalized === 'pending') {
      return { label: 'Pending', color: 'bg-orange-100 text-orange-700 border-orange-200', icon: Clock, iconColor: 'text-orange-500' };
    }
    if (normalized === 'confirmed' || normalized === 'posted' || normalized === 'cleared') {
      return { label: 'Confirmed', color: 'bg-green-100 text-green-700 border-green-200', icon: CheckCircle2, iconColor: 'text-green-500' };
    }
    if (normalized === 'rejected' || normalized === 'declined' || normalized === 'failed') {
      return { label: 'Rejected', color: 'bg-red-100 text-red-700 border-red-200', icon: XCircle, iconColor: 'text-red-500' };
    }
    return { label: 'Confirmed', color: 'bg-green-100 text-green-700 border-green-200', icon: CheckCircle2, iconColor: 'text-green-500' };
  };

  return (
    <Card className="bg-transparent border-0 shadow-none rounded-[24px]">
      <CardHeader className="pb-3 px-6 pt-6">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-bold text-slate-800">
            Category Breakdown
          </CardTitle>
          <span className="text-xs text-slate-500 font-medium">Last 30</span>
        </div>
      </CardHeader>
      <CardContent className="px-6 pb-6 space-y-6">
        {/* Total Expenses */}
        <div>
          <div className="text-xs text-slate-500 font-medium mb-1">Total Expenses</div>
          <div className="text-2xl font-bold text-slate-800">
            {formatCurrency(categoryData.totalExpenses)}
          </div>
        </div>

        {/* Animated Radial Chart (Speedometer) */}
        {categoryData.totalExpenses > 0 ? (
          <div className="flex flex-col items-center">
            <AnimatedRadialChart
              value={Math.min((categoryData.totalExpenses / categoryData.maxExpenses) * 100, 100)}
              size={220}
              strokeWidth={24}
              showLabels={true}
              duration={1.5}
            />
          </div>
        ) : (
          <div className="flex items-center justify-center h-48 text-sm text-slate-400">
            No transaction data available
          </div>
        )}

        {/* Payment Status This Month - Summed by Status */}
        {(() => {
          // Get current month date range
          const now = new Date();
          const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
          startOfMonth.setHours(0, 0, 0, 0);
          const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          endOfMonth.setHours(23, 59, 59, 999);

          // Filter transactions for this month
          const thisMonthTransactions = transactions.filter(tx => {
            const txDate = new Date(tx.date || tx.createdAt);
            return txDate >= startOfMonth && txDate <= endOfMonth;
          });

          // Calculate sums by status: rejected, pending, and confirmed
          let rejectedSum = 0;
          let pendingSum = 0;
          let confirmedSum = 0;

          thisMonthTransactions.forEach(tx => {
            const status = (tx.status || '').toLowerCase();
            const amount = getTransactionAmountAbs(tx);
            if (status === 'rejected' || status === 'declined' || status === 'failed') {
              rejectedSum += amount;
            } else if (status === 'pending') {
              pendingSum += amount;
            } else if (status === 'completed' || status === 'posted' || status === 'confirmed' || status === 'cleared') {
              confirmedSum += amount;
            } else {
              // Default to confirmed if status is not specified
              confirmedSum += amount;
            }
          });

          // Format current month year
          const currentMonthYear = format(now, "MMMM, yyyy");

          // Create array of status summaries - always show all three in order: Confirmed, Rejected, Pending
          const statusSummaries = [
            { type: 'confirmed', sum: confirmedSum },
            { type: 'rejected', sum: rejectedSum },
            { type: 'pending', sum: pendingSum }
          ];

          // Only show section if at least one status has transactions
          if (confirmedSum === 0 && rejectedSum === 0 && pendingSum === 0) return null;

          return (
            <div className="pt-4 border-t border-slate-200">
              <div className="space-y-3">
                {statusSummaries.map((item, index) => {
                  const statusInfo = getStatusInfo(item.type);
                  const StatusIcon = statusInfo.icon;
                  const formattedAmount = `$${item.sum.toFixed(2)}`;
                  
                  return (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <StatusIcon className={`w-4 h-4 ${statusInfo.iconColor}`} />
                        <div className="text-xs font-medium text-slate-800">
                          {currentMonthYear} ({formattedAmount})
                        </div>
                      </div>
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-[10px] font-medium border ${statusInfo.color}`}>
                        {statusInfo.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}
      </CardContent>
    </Card>
  );
};

const ByCategory = ({ transactions = [] }) => {
  // Calculate category spending from transactions (last 30 days)
  const categoryData = useMemo(() => {
    if (!transactions || transactions.length === 0) return [];

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    // Filter transactions from last 30 days, exclude transfers
    const recentTx = transactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      return txDate >= thirtyDaysAgo && !isTransferTransaction(tx) && isDebitTransaction(tx);
    });

    // Group by category
    const categoryMap = new Map();
    
    recentTx.forEach(tx => {
      const amount = getTransactionAmountAbs(tx);
      let categoryName = tx.category || tx.merchant_category || tx.subcategory || 'Other';
      
      // Normalize category names
      if (Array.isArray(categoryName)) {
        categoryName = categoryName[0] || 'Other';
      }
      
      // Format category name for display
      categoryName = categoryName
        .split(/[_\s]+/)
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
      
      if (!categoryMap.has(categoryName)) {
        categoryMap.set(categoryName, 0);
      }
      categoryMap.set(categoryName, categoryMap.get(categoryName) + amount);
    });

    // Convert to array and sort by amount
    const categories = Array.from(categoryMap.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 6); // Top 6 categories

    return categories;
  }, [transactions]);

  const chartData = categoryData.map(item => ({
    category: item.category, // Show full category name
    amount: Math.round(item.amount)
  }));

  const chartConfig = {
    amount: {
      label: "Amount",
      color: "#8b5cf6", // Purple color
    },
  };

  if (chartData.length === 0) {
    return (
      <Card className="bg-transparent border-0 shadow-none rounded-[24px]">
        <CardHeader className="pb-3 px-6 pt-6">
          <CardTitle className="text-base font-bold text-slate-800">By Category</CardTitle>
        </CardHeader>
        <CardContent className="px-6 pb-6">
          <div className="flex items-center justify-center h-48 text-sm text-slate-400">
            No transaction data available
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-transparent border-0 shadow-none rounded-[24px]">
      <CardHeader className="pb-2 px-6 pt-6">
        <CardTitle className="text-base font-bold text-slate-800">By Category</CardTitle>
        <div className="text-xs text-slate-500 font-medium mt-1">Last 30 days</div>
      </CardHeader>
      <CardContent className="px-6 pb-2 pt-2">
        <style>{`
          .recharts-polar-angle-axis-tick text {
            text-overflow: ellipsis;
            overflow: visible !important;
            white-space: nowrap !important;
          }
          .recharts-polar-angle-axis-tick {
            transform: translate(0, 0);
          }
        `}</style>
        <Chart config={chartConfig} className="mx-auto aspect-square max-h-[300px] -mt-2">
          <RadarChart data={chartData} margin={{ top: 50, right: 70, bottom: 50, left: 70 }} outerRadius={80}>
            <ChartTooltip cursor={false} content={<ChartTooltipContent formatter={(value) => formatCurrency(value)} />} />
            <PolarAngleAxis 
              dataKey="category" 
              tick={{ 
                fontSize: 10, 
                fill: '#475569',
                textAnchor: 'middle',
                dx: 0,
                dy: 0
              }}
              tickFormatter={(value) => value}
              radius={125}
            />
            <PolarGrid />
            <Radar dataKey="amount" fill="#8b5cf6" fillOpacity={0.6} />
          </RadarChart>
        </Chart>

        {/* Top 3 Categories */}
        {categoryData.length > 0 && (
           <div className="mt-2 pt-4 border-t border-slate-200">
            <div className="text-xs font-semibold text-slate-600 mb-3">Top 3 Categories</div>
            <div className="space-y-2">
              {categoryData.slice(0, 3).map((item, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-purple-500"></div>
                    <span className="text-xs font-medium text-slate-800">{item.category}</span>
                  </div>
                  <span className="text-xs font-bold text-slate-900">{formatCurrency(item.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const DynogressAndImpact = ({ forecastData, transactions = [] }) => {
  const baseForecast = forecastData?.forecasts?.base || {};
  const summary = baseForecast.summary || forecastData?.summary || {};
  const runway = baseForecast.runway || {};

  const netCashFlow = Number(summary.netCashFlow ?? summary.net_change ?? 0);
  const finalBalance = Number(summary.finalBalance ?? forecastData?.predictedBalance ?? 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left tile under graph */}
      <div className="relative rounded-[24px] overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-[24px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-[24px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-[24px] pointer-events-none" />
        <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-[24px] border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-[24px] pointer-events-none" />

        <div className="relative z-10">
          <CategoryBreakdown transactions={transactions} />
        </div>
      </div>

      {/* Middle column: Dynogress and date picker */}
      <div className="flex flex-col gap-6">
        <div className="relative rounded-[24px] overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-[24px] border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-[24px] pointer-events-none" />

        <Card className="relative z-10 bg-transparent border-0 shadow-none rounded-[24px]">
          <CardHeader className="pb-3 px-6 pt-6">
            <CardTitle className="flex items-center justify-between text-base font-bold text-slate-800">
              <span>Dynogress vs If Dashboard</span>
              <span className="inline-flex items-center rounded-full bg-purple-50 px-3 py-1 text-[10px] font-bold text-purple-600 border border-purple-100">
                If Nothing Changes
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 px-6 pb-6">
            <div className="flex items-center justify-between rounded-[20px] border border-purple-50 bg-purple-50/40 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white shadow-sm text-lg">
                  🔒
                </div>
                <div>
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Velocity</div>
                  <div className="text-xs font-semibold text-slate-800">Reduce Weekend Spend {`>`} Lock Q3</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Best Action</div>
                <div className="text-xs font-semibold text-slate-800">Risk: Inflation</div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center rounded-full bg-purple-100 px-3 py-1 text-[10px] font-bold text-purple-700">
                  Increase Income 1.8x
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
        </div>

        <div className="relative rounded-[24px] overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-[24px] border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-[24px] pointer-events-none" />

          <div className="relative z-10">
            <BasicDatePicker forecastData={forecastData} />
          </div>
        </div>
      </div>

      {/* Right tile under graph */}
      <div className="relative rounded-[24px] overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-[24px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-[24px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-[24px] pointer-events-none" />
        <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-[24px] border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-[24px] pointer-events-none" />

        <div className="relative z-10">
          <ByCategory transactions={transactions} />
        </div>
      </div>
    </div>
  );
};


export default function NewCashFlow() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [forecastData, setForecastData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { goals, loading: goalsLoading } = useGoals({}, isAuthenticated);
  const { transactions, loading: txLoading } = useTransactions({ limit: 300 }, isAuthenticated);
  const { bills, loading: billsLoading } = useBills({}, isAuthenticated);

  useEffect(() => {
    if (!isAuthenticated || authLoading) return;

    let canceled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const resp = await CashFlowService.getForecast({ period: "weekly" });
        if (!canceled) {
          setForecastData(resp?.data || null);
        }
      } catch (err) {
        if (!canceled) {
          console.error("NewCashFlow: error loading forecast", err);
          setError("Unable to load cash flow forecast.");
        }
      } finally {
        if (!canceled) setLoading(false);
      }
    };

    load();

    return () => {
      canceled = true;
    };
  }, [isAuthenticated, authLoading]);

  if (!isAuthenticated && !authLoading) {
    return (
      <PageWrapper>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <AlertCircle className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <h2 className="text-lg font-semibold text-slate-800 mb-1">
              Sign in to view your cash flow
            </h2>
          </div>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper contentClassName="w-full mx-auto space-y-8 px-4 md:px-8">
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-6 h-6 animate-spin text-purple-500" />
        </div>
      ) : error ? (
        <div className="flex items-center justify-center h-64">
          <div className="flex items-center gap-3 rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4" />
            <span>{error}</span>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          <CashFlowKPIStripNew forecastData={forecastData} />

          <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-8 items-stretch w-full">
            <div className="w-full">
              <GoalsAndSavings
                goals={goals}
                transactions={transactions}
                loading={goalsLoading || txLoading || billsLoading}
              />
            </div>

            {/* Main Cash Flow Visualization - enhanced glossy effect */}
            <div className="relative rounded-[32px] overflow-hidden flex flex-col min-h-[520px]">
              {/* Enhanced glossy / frosted glass effect */}
              <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-[32px] pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-[32px] pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-[32px] pointer-events-none" />
              <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-[32px] border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-[32px] pointer-events-none" />

              <Card className="relative z-10 bg-transparent border-0 shadow-none rounded-[32px] flex flex-col min-h-[520px]">
                <CardHeader className="pb-2 px-8 pt-8">
                  <CardTitle className="text-2xl font-extrabold text-slate-900 tracking-tight">
                    Cash Flow Visualization
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4 flex-1">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="h-full min-h-[420px]"
                  >
                    <HeroCashFlowChart forecastData={forecastData} />
                  </motion.div>
                </CardContent>
              </Card>
            </div>
          </div>

          <DynogressAndImpact forecastData={forecastData} transactions={transactions} />
        </div>
      )}
    </PageWrapper>
  );
}

