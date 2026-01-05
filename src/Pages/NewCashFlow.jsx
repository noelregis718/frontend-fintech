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
import { ResponsiveContainer, BarChart, Bar, AreaChart, Area, XAxis, YAxis, Tooltip, PolarAngleAxis, PolarGrid, Radar, RadarChart } from "recharts";
import BasicDatePicker from "../components/ui/calendar-1";
import { AnimatedRadialChart } from "../components/ui/animated-radial-chart";
import { SavingsGraph } from "../components/ui/savings-graph";
import { Chart, ChartTooltip, ChartTooltipContent } from "../components/ui/radar-chart";
import { getTransactionAmountAbs, isDebitTransaction, isTransferTransaction, isCreditTransaction } from "../utils/transactionClassification";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";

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
  const estimatedSavings = Number(
    summary.totalSavings ??
      forecastData?.savingsPrediction ??
      baseForecast?.summary?.savings ??
      0
  );

  // Normalized forecast points with dates and balances for KPI logic
  const normalizedForecastPoints = useMemo(() => {
    const rawPoints =
      baseForecast.projections ||
      baseForecast.forecast ||
      forecastData?.forecast ||
      [];

    if (!Array.isArray(rawPoints) || !rawPoints.length) return [];

    return rawPoints
      .map((p) => {
        const dateStr = p.date || p.startDate || p.periodStart || p.periodDate;
        const d = dateStr ? new Date(dateStr) : null;
        const validDate = d && !Number.isNaN(d.getTime()) ? d : null;

        const balance = Number(
          p.endingBalance ??
            p.runningBalance ??
            p.startingBalance ??
            p.balance ??
            0
        );

        return {
          raw: p,
          date: validDate,
          balance,
        };
      })
      .filter((p) => p.date);
  }, [baseForecast, forecastData]);

  const status = useMemo(() => {
    if (!forecastData) return { label: "LOADING", tone: "neutral" };
    if (runwayDays >= 60 && netCashFlow >= 0) return { label: "HEALTHY", tone: "good" };
    if (runwayDays >= 30 && netCashFlow >= -100) return { label: "WATCH", tone: "warning" };
    if (runwayDays > 0) return { label: "AT RISK", tone: "bad" };
    return { label: "UNKNOWN", tone: "neutral" };
  }, [forecastData, runwayDays, netCashFlow]);

  // Next break point: the next future date where balance is at or below zero,
  // or a derived date based on runwayDays when detailed points are unavailable.
  const nextBreakPointDate = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Prefer backend-provided runwayDate if it is in the future
    if (runway.runwayDate) {
      const d = new Date(runway.runwayDate);
      if (!Number.isNaN(d.getTime())) {
        const runwayDay = new Date(d);
        runwayDay.setHours(0, 0, 0, 0);
        if (runwayDay >= today) {
          return runway.runwayDate;
        }
      }
    }

    // If we don't have detailed forecast points, approximate using runwayDays
    if (!normalizedForecastPoints.length) {
      if (runwayDays > 0) {
        const approx = new Date(today);
        approx.setDate(approx.getDate() + runwayDays);
        return approx.toISOString();
      }
      return forecastData?.generatedAt || null;
    }

    const futurePoints = normalizedForecastPoints
      .filter((p) => {
        const d = new Date(p.date);
        d.setHours(0, 0, 0, 0);
        return d >= today;
      })
      .sort((a, b) => a.date - b.date);

    if (!futurePoints.length) {
      if (runwayDays > 0) {
        const approx = new Date(today);
        approx.setDate(approx.getDate() + runwayDays);
        return approx.toISOString();
      }
      return forecastData?.generatedAt || null;
    }

    // First date where balance is at or below zero
    const breakPoint = futurePoints.find((p) => p.balance <= 0);

    return (breakPoint || futurePoints[0]).date.toISOString();
  }, [forecastData, normalizedForecastPoints, runway.runwayDate]);

  // Safe to spend today: based on how much positive cushion exists in the future path.
  // Falls back to summary income/expense when no detailed forecast points exist.
  const safeToSpendToday = useMemo(() => {
    // Fallback: if no points, use summary net per day (old logic)
    if (!normalizedForecastPoints.length) {
    if (!forecastData) return 0;
    const period = (forecastData.period || "monthly").toLowerCase();
    const days = period === "weekly" ? 7 : period === "yearly" ? 365 : 30;
      const income = Number(
        summary.totalIncome ?? forecastData.incomePrediction ?? 0
      );
      const expenses = Number(
        summary.totalExpenses ?? forecastData.expensePrediction ?? 0
      );
    const dailyNet = (income - expenses) / days;
      // Never show negative safe-to-spend; clamp at 0
    return Math.max(0, Math.round(dailyNet));
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const futurePoints = normalizedForecastPoints
      .filter((p) => {
        const d = new Date(p.date);
        d.setHours(0, 0, 0, 0);
        return d >= today;
      })
      .sort((a, b) => a.date - b.date);

    if (!futurePoints.length) return 0;

    // If forecast already goes negative, there is no safe amount to overspend.
    const minBalancePoint = futurePoints.reduce(
      (min, p) => (p.balance < min.balance ? p : min),
      futurePoints[0]
    );

    // If the path is projected to go below or equal to zero, there is no
    // safe amount to spend beyond essentials — show 0 rather than negative.
    if (minBalancePoint.balance <= 0) {
      return 0;
    }

    const firstDate = futurePoints[0].date;
    const minDate = minBalancePoint.date;

    const msPerDay = 24 * 60 * 60 * 1000;
    const daysUntilMin = Math.max(
      1,
      Math.round((minDate.getTime() - firstDate.getTime()) / msPerDay)
    );

    const safePerDay = minBalancePoint.balance / daysUntilMin;

    // Never show negative; clamp at 0 but allow positives to pass through
    return Math.max(0, Math.round(safePerDay));
  }, [normalizedForecastPoints]);

  const toneClasses =
    status.tone === "good"
      ? { text: "text-emerald-500" }
      : status.tone === "warning"
      ? { text: "text-amber-500" }
      : status.tone === "bad"
      ? { text: "text-rose-500" }
      : { text: "text-slate-600" };

  // Human-readable savings status line.
  // If the user has savings, show a positive message.
  // If not, show a gentle nudge to start saving.
  const savingsStatusMessage = useMemo(() => {
    if (!Number.isFinite(estimatedSavings) || estimatedSavings <= 0) {
      return "No savings yet — start setting some money aside.";
    }

    return "You have savings set aside — keep building your cushion.";
  }, [estimatedSavings]);

  return (
    <div 
      className="mb-6 relative rounded-[24px] overflow-hidden"
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        border: '1px solid rgba(255, 255, 255, 0.3)',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
      }}
    >
      {/* Shiny effect overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />
      
      <Card className="relative z-10 bg-transparent shadow-none border-0">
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
              {formatShortDate(nextBreakPointDate || runway.runwayDate || forecastData?.generatedAt)}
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
              {savingsStatusMessage}
            </div>
          </div>
        </div>
        </CardContent>
      </Card>
    </div>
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
    <div>
      <ResponsiveContainer width="100%" height={420}>
        <BarChart data={chartData} stackOffset="sign" margin={{ top: 20, right: 30, left: 10, bottom: 90 }} barCategoryGap="20%">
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
      {/* Legend */}
      <div className="flex items-center justify-center gap-6 mt-4">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: '#a855f7' }}></div>
          <span className="text-sm font-medium text-gray-700">Income</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: '#38bdf8' }}></div>
          <span className="text-sm font-medium text-gray-700">Expense</span>
        </div>
      </div>
    </div>
  );
};

const GoalsAndSavings = ({ goals, transactions, forecastData, bills, loading }) => {
  const navigate = useNavigate();
  const activeGoals = goals || [];

  // Calculate savings percentage from goals
  const savingsPercentage = useMemo(() => {
    if (!activeGoals.length) return 0;
    const totalProgress = activeGoals.reduce((sum, goal) => sum + (goal.progress_percent || 0), 0);
    return Math.round(totalProgress / activeGoals.length);
  }, [activeGoals]);

  // Calculate days until next goal milestone
  const daysUntilMilestone = useMemo(() => {
    if (!activeGoals.length) return 0;
    const closestGoal = activeGoals.reduce((closest, goal) => {
      const progress = goal.progress_percent || 0;
      const remaining = 100 - progress;
      return remaining < (closest.remaining || 100) ? { ...goal, remaining } : closest;
    }, { remaining: 100 });
    return Math.round(closestGoal.remaining / 10); // Rough estimate: 10% per day
  }, [activeGoals]);

  // Graph data for Predictive Velocity: Cash flow over next 30 days
  const predictiveVelocityData = useMemo(() => {
    const baseForecast = forecastData?.forecasts?.base || {};
    const forecastPoints = baseForecast.forecast || baseForecast.projections || forecastData?.forecast || [];
    const allTransactions = transactions || [];
    
    console.log('🔍 Cash Flow Velocity - Forecast points:', forecastPoints.length);
    console.log('🔍 Cash Flow Velocity - Transactions:', allTransactions.length);

    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const data = [];
    
    // Generate 30 days of cash flow data
    for (let i = 0; i < 30; i++) {
      const date = new Date(now);
      date.setDate(date.getDate() + i);
      date.setHours(0, 0, 0, 0);
      
      // Find forecast point for this date
      let forecastPoint = null;
      if (Array.isArray(forecastPoints) && forecastPoints.length > 0) {
        forecastPoint = forecastPoints.find((p) => {
          const pointDate = new Date(p.date || p.startDate || p.periodStart || p.periodDate);
          if (Number.isNaN(pointDate.getTime())) return false;
          pointDate.setHours(0, 0, 0, 0);
          return pointDate.getTime() === date.getTime();
        });
      }
      
      // Calculate cash flow for this day
      let income = 0;
      let expenses = 0;
      let netCashFlow = 0;
      
      if (forecastPoint) {
        income = Number(forecastPoint.income || forecastPoint.inflow || 0);
        expenses = Number(forecastPoint.expenses || forecastPoint.outflow || 0);
        netCashFlow = Number(forecastPoint.netCashFlow || forecastPoint.net || income - expenses);
      } else {
        // Fallback: estimate from historical transactions for this day of week
        const dayOfWeek = date.getDay();
        const dayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dayOfWeek];
        
        // Get average income/expenses for this day of week from last 4 weeks
        const fourWeeksAgo = new Date(date);
        fourWeeksAgo.setDate(fourWeeksAgo.getDate() - 28);
        
        const historicalTx = allTransactions.filter((tx) => {
          const txDate = new Date(tx.date || tx.createdAt);
          if (Number.isNaN(txDate.getTime())) return false;
          return txDate >= fourWeeksAgo && txDate < date && txDate.getDay() === dayOfWeek;
        });
        
        const dayIncome = historicalTx
          .filter(tx => isCreditTransaction(tx) && !isTransferTransaction(tx))
          .reduce((sum, tx) => sum + getTransactionAmountAbs(tx), 0);
        
        const dayExpenses = historicalTx
          .filter(tx => isDebitTransaction(tx) && !isTransferTransaction(tx))
          .reduce((sum, tx) => sum + getTransactionAmountAbs(tx), 0);
        
        const weekCount = Math.max(1, Math.floor(historicalTx.length / 7));
        income = weekCount > 0 ? dayIncome / weekCount : 0;
        expenses = weekCount > 0 ? dayExpenses / weekCount : 0;
        netCashFlow = income - expenses;
      }
      
      // Format date for display
      const dateLabel = format(date, "MMM d");
      const fullDateLabel = format(date, "EEEE, MMM d, yyyy");
      
      data.push({
        day: i + 1,
        income: income,
        expenses: expenses,
        netCashFlow: netCashFlow,
        amount: netCashFlow, // Use net cash flow as the main amount
        amountInK: Math.abs(netCashFlow) / 1000, // Convert to thousands for chart display (use abs for scaling)
        date: date.toISOString(),
        dateLabel: dateLabel,
        fullDateLabel: fullDateLabel,
        isToday: i === 0,
        isWeekend: date.getDay() === 0 || date.getDay() === 6
      });
    }
    
    // Debug: Log cash flow summary
    const totalNet = data.reduce((sum, d) => sum + d.netCashFlow, 0);
    const avgDaily = totalNet / 30;
    console.log('🔍 Cash Flow Velocity - Total net cash flow (30 days):', formatCurrency(totalNet));
    console.log('🔍 Cash Flow Velocity - Average daily:', formatCurrency(avgDaily));
    
    return data;
  }, [forecastData, transactions]);


  // Calculate average daily cash flow
  const averageDailyCashFlow = useMemo(() => {
    if (!predictiveVelocityData || predictiveVelocityData.length === 0) return 0;
    const total = predictiveVelocityData.reduce((sum, d) => sum + d.netCashFlow, 0);
    return total / predictiveVelocityData.length;
  }, [predictiveVelocityData]);

  // Calculate change percentage (compare first half vs second half)
  const cashFlowChange = useMemo(() => {
    if (!predictiveVelocityData || predictiveVelocityData.length < 2) return 0;
    const mid = Math.floor(predictiveVelocityData.length / 2);
    const firstHalf = predictiveVelocityData.slice(0, mid).reduce((sum, d) => sum + d.netCashFlow, 0) / mid;
    const secondHalf = predictiveVelocityData.slice(mid).reduce((sum, d) => sum + d.netCashFlow, 0) / (predictiveVelocityData.length - mid);
    if (firstHalf === 0) return 0;
    return Math.round(((secondHalf - firstHalf) / Math.abs(firstHalf)) * 100);
  }, [predictiveVelocityData]);

  // Calculate total net cash flow for next 30 days
  const next30DaysCashFlow = useMemo(() => {
    if (!predictiveVelocityData || predictiveVelocityData.length === 0) return 0;
    return predictiveVelocityData.reduce((sum, d) => sum + d.netCashFlow, 0);
  }, [predictiveVelocityData]);

  const next30DaysMessage = useMemo(() => {
    const totalNet = next30DaysCashFlow;
    const formatted = formatCurrency(Math.abs(totalNet));
    const isPositive = totalNet >= 0;
    
    return isPositive 
      ? `Projected net cash flow: +${formatted} over the next 30 days`
      : `Projected net cash flow: -${formatted} over the next 30 days`;
  }, [next30DaysCashFlow]);

  return (
    <div 
      className="relative rounded-[24px] overflow-hidden min-w-0 h-full"
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        border: '1px solid rgba(255, 255, 255, 0.3)',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
      }}
    >
      {/* Shiny effect overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

      <Card className="relative z-10 bg-transparent border-0 shadow-none h-full">
        <CardHeader className="pb-2 px-5 pt-5">
          <CardTitle className="text-base font-semibold text-gray-600">
            Savings & Goals Overview
          </CardTitle>
          <div className="text-[10px] font-medium text-slate-400 mb-16">Savinge Insights</div>
        </CardHeader>
        <CardContent className="space-y-4 px-5 pb-5">
          {/* Savings Section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-semibold text-gray-900">Savings</span>
              <span className="text-xs font-semibold text-gray-900">${daysUntilMilestone} DAYS</span>
            </div>
            <div className="h-2 w-full rounded-full bg-gray-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-purple-500 transition-all"
                style={{ width: `${Math.min(100, savingsPercentage)}%` }}
              />
            </div>
            <div className="text-xs text-gray-600">
              Current savings yets {savingsPercentage.toFixed(2)}%
            </div>
          </div>

          {/* Predictive Velocity Section */}
          <div className="space-y-3">
            <div className="flex flex-col gap-0.5 mb-8">
              <span className="text-sm font-semibold text-gray-900">
                Predictive Velocity
              </span>
              <span className="text-xs text-slate-400">
                Cash Flow (next 30 days)
              </span>
            </div>
            
            {/* Interactive Predictive Velocity Chart with Smart Hover Effects */}
            <div className="h-56 w-full relative -ml-6 mt-4 mb-0">
              {loading ? (
                <div className="w-full h-full flex items-center justify-center">
                  <Loader2 className="w-4 h-4 animate-spin text-purple-500" />
                </div>
              ) : predictiveVelocityData && predictiveVelocityData.length > 0 ? (
                (() => {
                  // Calculate min and max for Y-axis to handle negative values
                  const allValues = predictiveVelocityData.map(d => d.netCashFlow);
                  const minValue = Math.min(...allValues, 0);
                  const maxValue = Math.max(...allValues, 0);
                  const absMax = Math.max(Math.abs(minValue), Math.abs(maxValue));
                  
                  // Normalize data for chart (use absolute value for display, but keep sign for tooltip)
                  const chartData = predictiveVelocityData.map(d => ({
                    ...d,
                    // For chart display, use absolute value scaled to thousands
                    amountInK: Math.abs(d.netCashFlow) / 1000,
                    // Keep original for tooltip
                    isPositive: d.netCashFlow >= 0
                  }));
                  
                  return (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={chartData}
                        margin={{ top: 10, right: 15, left: 30, bottom: 15 }}
                      >
                        <defs>
                          <linearGradient id="predictiveVelocityGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.4} />
                            <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0} />
                          </linearGradient>
                          <filter id="glow">
                            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                            <feMerge>
                              <feMergeNode in="coloredBlur"/>
                              <feMergeNode in="SourceGraphic"/>
                            </feMerge>
                          </filter>
                        </defs>
                        <XAxis
                          dataKey="dateLabel"
                          tickLine={true}
                          axisLine={true}
                          tick={{ fontSize: 10, fill: '#64748b', fontWeight: 500 }}
                          interval={Math.floor(chartData.length / 6)} // Show ~6 labels
                          angle={-45}
                          textAnchor="end"
                          height={50}
                          stroke="#cbd5e1"
                        />
                        <YAxis
                          tickLine={true}
                          axisLine={true}
                          tick={{ fontSize: 10, fill: '#64748b', fontWeight: 500 }}
                          tickFormatter={(value) => {
                            // Convert from thousands back to actual value and format
                            const actualValue = value * 1000;
                            if (Math.abs(actualValue) >= 1000) {
                              return `$${(actualValue / 1000).toFixed(1)}k`;
                            }
                            return `$${Math.round(actualValue)}`;
                          }}
                          domain={[0, 'dataMax']}
                          stroke="#cbd5e1"
                          label={{ 
                            value: 'Cash Flow ($)', 
                            angle: -90, 
                            position: 'insideLeft',
                            style: { textAnchor: 'middle', fontSize: 11, fill: '#64748b', fontWeight: 500 }
                          }}
                        />
                        <Tooltip
                          cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
                          content={({ active, payload }) => {
                            if (!active || !payload || !payload.length) return null;
                            const data = payload[0].payload;
                            const isPositive = data.netCashFlow >= 0;
                            
                            return (
                              <div className="rounded-lg border border-purple-200/80 bg-white/98 backdrop-blur-md p-2 shadow-xl shadow-purple-500/20 min-w-[160px] max-w-[200px]">
                                {/* Date Header */}
                                <div className="flex items-center justify-between mb-1.5 pb-1 border-b border-purple-100">
                                  <div className="text-[9px] font-semibold text-purple-700 uppercase tracking-tight">
                                    {data.dateLabel}
                                  </div>
                                  {data.isToday && (
                                    <span className="px-1.5 py-0.5 rounded-full bg-purple-100 text-[8px] font-medium text-purple-700">
                                      Today
                                    </span>
                                  )}
                                </div>
                                
                                {/* Net Cash Flow */}
                                <div className="flex items-center gap-1.5 mb-1.5">
                                  <div className={`w-2 h-2 rounded-full ${isPositive ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
                                  <div className={`text-sm font-bold ${isPositive ? 'text-emerald-700' : 'text-rose-700'}`}>
                                    {formatCurrency(data.netCashFlow)}
                                  </div>
                                </div>
                                
                                {/* Income and Expenses Breakdown */}
                                <div className="space-y-1 mt-1.5 pt-1.5 border-t border-purple-100">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-1">
                                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-400"></div>
                                      <span className="text-[9px] font-medium text-slate-600">Income</span>
                                    </div>
                                    <span className="text-[9px] font-bold text-emerald-700">
                                      {formatCurrency(data.income)}
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-1">
                                      <div className="w-1.5 h-1.5 rounded-full bg-rose-400"></div>
                                      <span className="text-[9px] font-medium text-slate-600">Expenses</span>
                                    </div>
                                    <span className="text-[9px] font-bold text-rose-700">
                                      {formatCurrency(data.expenses)}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="amountInK"
                          stroke="#8B5CF6"
                          strokeWidth={3}
                          fill="url(#predictiveVelocityGradient)"
                          dot={false}
                          activeDot={{ 
                            r: 6, 
                            fill: '#8B5CF6', 
                            stroke: '#fff', 
                            strokeWidth: 3,
                            filter: 'url(#glow)',
                            style: { transition: 'all 0.3s ease' }
                          }}
                          animationDuration={300}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  );
                })()
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-xs text-slate-400 gap-1">
                  <div>No cash flow data available</div>
                  <div className="text-[10px] text-slate-300">Forecast data will appear here</div>
                </div>
              )}
              
              {/* Custom scrollbar and tooltip animation styles */}
              <style>{`
                .custom-scrollbar::-webkit-scrollbar {
                  width: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                  background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                  background: #c4b5fd;
                  border-radius: 2px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                  background: #a78bfa;
                }
                @keyframes tooltipFadeIn {
                  from {
                    opacity: 0;
                    transform: scale(0.95) translateY(-5px);
                  }
                  to {
                    opacity: 1;
                    transform: scale(1) translateY(0);
                  }
                }
              `}</style>
            </div>
            
            {/* Spacer div for spacing after graph */}
            <div style={{ height: '0' }}></div>
            
            <div className="text-xs text-gray-600 -mt-4">
              {next30DaysMessage}
            </div>
            
            {/* Spacer div for spacing */}
            <div style={{ height: '0.5rem' }}></div>
            
            {/* Set a Goal Button */}
            <button
              onClick={() => navigate('/goals')}
              className="w-full py-1.5 px-4 bg-purple-100 hover:bg-purple-200 text-purple-700 font-medium text-xs rounded-lg transition-colors"
            >
              Set a Goal
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

const CategoryBreakdown = ({ transactions = [], forecastData, bills = [] }) => {
  // Calculate category spending and monthly income/expenses from transactions.
  // Fixed vs flexible is derived from Plaid transaction history:
  // - Fixed = recurring merchants/categories that appear in previous months
  // - Flexible = new / non-recurring spend this month
  const categoryData = useMemo(() => {
    if (!transactions || transactions.length === 0)
      return {
        totalExpenses: 0,
        maxExpenses: 0,
        recentTransactions: [],
        fixedExpenses: 0,
        flexibleExpenses: 0,
      };

    // Get current month date range
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    startOfMonth.setHours(0, 0, 0, 0);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    endOfMonth.setHours(23, 59, 59, 999);

    // Filter transactions for current month only (exclude transfers)
    const monthTx = transactions.filter((tx) => {
      const txDate = new Date(tx.date || tx.createdAt);
      return txDate >= startOfMonth && txDate <= endOfMonth && !isTransferTransaction(tx);
    });

    // Helper to derive a merchant/category key for recurrence detection
    const getRecurringKey = (tx) => {
      const raw =
        tx.merchantName ||
        tx.merchant_name ||
        tx.name ||
        tx.description ||
        (Array.isArray(tx.category) ? tx.category.join(" ") : tx.category) ||
        "unknown";
      return String(raw).trim().toLowerCase().replace(/\s+/g, " ");
    };

    // Build recurrence map from full transaction history (all months)
    const recurrenceMap = new Map();
    transactions.forEach((tx) => {
      if (isTransferTransaction(tx) || !isDebitTransaction(tx)) return;
      const d = new Date(tx.date || tx.createdAt);
      if (Number.isNaN(d.getTime())) return;
      const monthKey = `${d.getFullYear()}-${d.getMonth()}`;
      const key = getRecurringKey(tx);
      if (!recurrenceMap.has(key)) {
        recurrenceMap.set(key, { count: 0, months: new Set() });
      }
      const entry = recurrenceMap.get(key);
      entry.count += 1;
      entry.months.add(monthKey);
    });

    // Consider a merchant "recurring" if it appears in at least 2 different months
    // and at least 2 total occurrences.
    const recurringKeys = new Set(
      Array.from(recurrenceMap.entries())
        .filter(([_, info]) => info.count >= 2 && info.months.size >= 2)
        .map(([key]) => key)
    );

    // Calculate total expenses (current month) from debits
    const totalExpenses = monthTx.reduce((sum, tx) => {
      if (!isDebitTransaction(tx)) return sum;
      return sum + getTransactionAmountAbs(tx);
    }, 0);

    // Calculate total income (current month) from credits
    const totalIncome = monthTx.reduce((sum, tx) => {
      if (!isCreditTransaction(tx)) return sum;
      return sum + getTransactionAmountAbs(tx);
    }, 0);

    // Split this month's expenses into:
    // - Fixed: recurring merchants (seen in previous months)
    // - Flexible: new / non-recurring spend
    let fixedExpenses = 0;
    let flexibleExpenses = 0;

    monthTx.forEach((tx) => {
      if (!isDebitTransaction(tx)) return;
      const amount = getTransactionAmountAbs(tx);
      const key = getRecurringKey(tx);
      if (recurringKeys.has(key)) {
        fixedExpenses += amount;
      } else {
        flexibleExpenses += amount;
      }
    });

    // Calculate max value for speedometer using a budget- or income-anchored cap.
    // Prefer current-month income from transactions; fall back to forecast income, totalExpenses, and a floor.
    const baseForecast = forecastData?.forecasts?.base || {};
    const summary = baseForecast.summary || forecastData?.summary || {};
    const forecastIncome = Number(
      summary.totalIncome ?? forecastData?.incomePrediction ?? 0
    );

    const anchoredIncome =
      totalIncome > 0 ? totalIncome : forecastIncome > 0 ? forecastIncome : 0;

    let maxExpenses;
    if (anchoredIncome > 0) {
      // Anchor gauge to current-month income so the dial shows
      // "how much of your income you've spent this month"
      maxExpenses = Math.max(anchoredIncome, totalExpenses, 1000);
    } else {
      // If we don't know income at all, fall back to a conservative cap based on expenses.
      maxExpenses = Math.max(totalExpenses || 0, 1000);
    }

    // Get recent transactions with status from current month
    const recentTransactions = monthTx
      .sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt))
      .slice(0, 3)
      .map(tx => ({
        date: tx.date || tx.createdAt,
        amount: getTransactionAmountAbs(tx),
        description: tx.description || tx.merchantName || tx.name || 'Transaction',
        status: tx.status || (tx.pending ? 'pending' : 'confirmed')
      }));

    return {
      totalExpenses,
      maxExpenses,
      recentTransactions,
      fixedExpenses,
      flexibleExpenses,
    };
  }, [transactions, forecastData, bills]);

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
          <CardTitle className="text-base font-semibold text-gray-600">
            Category Breakdown
          </CardTitle>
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

        {/* Fixed vs Flexible Spend This Month */}
        {categoryData.totalExpenses > 0 && (
          <div className="pt-1 border-t border-slate-200">
            <div className="mt-2 mb-2 text-xs font-semibold text-slate-600">
              Spending Mix This Month
            </div>
            <div className="space-y-1.5">
              {(() => {
                const fixedPct =
                  categoryData.totalExpenses > 0
                    ? Math.round(
                        (categoryData.fixedExpenses / categoryData.totalExpenses) *
                          100
                      )
                    : 0;
                const flexiblePct = Math.max(0, 100 - fixedPct);
                return (
                  <>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">Fixed (bills & commitments)</span>
                      <span className="font-semibold text-slate-800">
                        {fixedPct}% ({formatCurrency(categoryData.fixedExpenses)})
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">Flexible (everyday spend)</span>
                      <span className="font-semibold text-slate-800">
                        {flexiblePct}% ({formatCurrency(categoryData.flexibleExpenses)})
                      </span>
                    </div>
                  </>
                );
              })()}
            </div>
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
                    <div key={index} className="flex items-center justify-between mt-1.5">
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
          <CardTitle className="text-base font-semibold text-gray-600">By Category</CardTitle>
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
        <CardTitle className="text-base font-semibold text-gray-600">By Category</CardTitle>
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

const DynogressAndImpact = ({ forecastData, transactions = [], bills = [] }) => {
  const baseForecast = forecastData?.forecasts?.base || {};
  const summary = baseForecast.summary || forecastData?.summary || {};
  const runway = baseForecast.runway || {};

  const netCashFlow = Number(summary.netCashFlow ?? summary.net_change ?? 0);
  const finalBalance = Number(summary.finalBalance ?? forecastData?.predictedBalance ?? 0);
  const runwayDays = Number(runway.runwayDays ?? forecastData?.runwayDays ?? 0);

  // Derive a single primary insight (velocity + risk + action) from forecast + Plaid data
  const insight = useMemo(() => {
    const candidates = [];

    // Helper: safely get current month range
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    startOfMonth.setHours(0, 0, 0, 0);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    endOfMonth.setHours(23, 59, 59, 999);

    // === 1) Weekend overspending vs weekdays (last ~60 days) ===
    if (transactions && transactions.length) {
      const cutoff = new Date(now);
      cutoff.setDate(now.getDate() - 60);

      let weekendSpend = 0;
      let weekdaySpend = 0;

      transactions.forEach((tx) => {
        if (isTransferTransaction(tx) || !isDebitTransaction(tx)) return;
        const d = new Date(tx.date || tx.created_at || tx.createdAt || tx.posted_at);
        if (Number.isNaN(d.getTime()) || d < cutoff) return;
        const amt = getTransactionAmountAbs(tx);
        if (!Number.isFinite(amt) || amt <= 0) return;
        const day = d.getDay(); // 0 = Sun, 6 = Sat
        if (day === 0 || day === 6) weekendSpend += amt;
        else weekdaySpend += amt;
      });

      if (weekendSpend > 0 && weekdaySpend > 0) {
        const ratio = weekendSpend / weekdaySpend;
        if (ratio >= 1.3) {
          const trimAmount = Math.max(
            25,
            Math.round(weekendSpend - weekdaySpend)
          );
          candidates.push({
            key: "weekend-overspend",
            score: ratio * weekendSpend,
            velocityText: `Reduce weekend spend by ${formatCurrency(
              trimAmount
            )} to smooth your cashflow path.`,
            riskLabel: "Risk: Weekend overspending",
            actionLabel: "Trim weekend spending",
            actionDetails: `Cut about ${formatCurrency(
              trimAmount
            )} from typical weekend spend to bring it closer to weekday levels.`,
          });
        }
      }
    }

    // === 2) High fixed commitments vs income (this month) ===
    const monthlyIncome = Number(
      summary.totalIncome ?? forecastData?.incomePrediction ?? 0
    );

    if (monthlyIncome > 0) {
      let fixedBillsThisMonth = 0;
      (bills || []).forEach((bill) => {
        const rawDate =
          bill.due_date || bill.dueDate || bill.date || bill.next_due_date;
        const d = new Date(rawDate);
        if (Number.isNaN(d.getTime())) return;
        if (d < startOfMonth || d > endOfMonth) return;
        const amount = Number(
          bill.amount ?? bill.expected_amount ?? bill.minimum_payment ?? 0
        );
        if (!Number.isFinite(amount) || amount <= 0) return;
        fixedBillsThisMonth += Math.abs(amount);
      });

      if (fixedBillsThisMonth > 0) {
        const fixedRatio = fixedBillsThisMonth / monthlyIncome;
        if (fixedRatio >= 0.6) {
          candidates.push({
            key: "high-fixed-costs",
            score: fixedRatio * fixedBillsThisMonth,
            velocityText:
              "High share of income is locked into recurring bills this month.",
            riskLabel: "Risk: Heavy fixed commitments",
              actionLabel: "Review & reduce bills",
              actionDetails: `Recurring bills are using about ${Math.round(
                fixedRatio * 100
              )}% of your monthly income.`,
          });
        }
      }
    }

    // === 3) Upcoming bill density spike (next 30 days) ===
    if (bills && bills.length) {
      const in30 = new Date(now);
      in30.setDate(now.getDate() + 30);

      // Simple density metric: largest single 7-day window
      const sortedBills = bills
        .map((bill) => {
          const rawDate =
            bill.due_date || bill.dueDate || bill.date || bill.next_due_date;
          const d = new Date(rawDate);
          return {
            date: d,
            amount: Number(
              bill.amount ?? bill.expected_amount ?? bill.minimum_payment ?? 0
            ),
          };
        })
        .filter(
          (b) =>
            !Number.isNaN(b.date.getTime()) &&
            b.date >= now &&
            b.date <= in30 &&
            Number.isFinite(b.amount) &&
            b.amount > 0
        )
        .sort((a, b) => a.date - b.date);

      let maxWindowTotal = 0;
      for (let i = 0; i < sortedBills.length; i++) {
        const start = sortedBills[i].date;
        const windowEnd = new Date(start);
        windowEnd.setDate(start.getDate() + 7);
        let sum = 0;
        for (let j = i; j < sortedBills.length; j++) {
          if (sortedBills[j].date > windowEnd) break;
          sum += sortedBills[j].amount;
        }
        if (sum > maxWindowTotal) maxWindowTotal = sum;
      }

      const balanceAnchor = Number(
        forecastData?.currentBalance ?? finalBalance ?? 0
      );

      if (maxWindowTotal > 0 && balanceAnchor > 0) {
        const densityRatio = maxWindowTotal / balanceAnchor;
        if (densityRatio >= 0.4) {
          candidates.push({
            key: "bill-density",
            score: densityRatio * maxWindowTotal,
            velocityText:
              "Several large bills are clustered in the next few weeks.",
            riskLabel: "Risk: Upcoming bill spike",
            actionLabel: "Set aside for bills",
          });
        }
      }
    }

    // === 4) Low savings rate vs income (forecast) ===
    const savingsForecast = Number(
      summary.totalSavings ?? forecastData?.savingsPrediction ?? 0
    );
    if (monthlyIncome > 0 && savingsForecast >= 0) {
      const savingsRate = savingsForecast / monthlyIncome;
      if (savingsRate < 0.1) {
        candidates.push({
          key: "low-savings-rate",
          score: (0.15 - savingsRate) * monthlyIncome,
          // Velocity speaks about savings so the user understands the issue
          velocityText:
            "Your cashflow path leaves little room for future savings right now.",
          // Best action focuses on spending choices instead of repeating the savings message
          riskLabel: "Risk: Low savings rate",
          actionLabel: "Trim flexible spending",
          actionDetails:
            "Focus on reducing your top 1–2 flexible categories this month (for example Dining or Shopping) to free up room for savings.",
        });
      }
    }

    // === 5) Positive trajectory (fallback when no major risks) ===
    if (!candidates.length && netCashFlow >= 0 && runwayDays >= 30) {
      candidates.push({
        key: "on-track",
        score: 1,
        velocityText:
          "Your current cashflow path is generally on track with your income.",
        riskLabel: "Risk: None major right now",
        actionLabel: "Stay consistent",
        actionDetails:
          "Keeping spending near current levels and continuing any savings you already do will maintain this path.",
      });
    }

    if (!candidates.length) {
      return {
        velocityText:
          "Cashflow signals are mixed — keep an eye on spending over the next few weeks.",
        riskLabel: "Risk: Cashflow uncertainty",
        actionLabel: "Monitor trends",
        actionDetails:
          "Track income and expenses over this month; small shifts can quickly clarify your direction.",
      };
    }

    // Pick the highest-scoring candidate
    candidates.sort((a, b) => b.score - a.score);
    const top = candidates[0];
    return {
      velocityText: top.velocityText,
      riskLabel: top.riskLabel,
      actionLabel: top.actionLabel,
      actionDetails: top.actionDetails || "",
    };
  }, [forecastData, summary, netCashFlow, runwayDays, finalBalance, transactions, bills]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left tile under graph */}
      <div 
        className="relative rounded-[24px] overflow-hidden"
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.5)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          border: '1px solid rgba(255, 255, 255, 0.3)',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
        }}
      >
        {/* Shiny effect overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

        <div className="relative z-10">
          <CategoryBreakdown
            transactions={transactions}
            forecastData={forecastData}
            bills={bills}
          />
        </div>
      </div>

      {/* Middle column: Dynogress and date picker */}
      <div className="flex flex-col gap-6">
        <div 
          className="relative rounded-[24px] overflow-hidden"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.5)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            border: '1px solid rgba(255, 255, 255, 0.3)',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
          }}
        >
          {/* Shiny effect overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

        <Card className="relative z-10 bg-transparent border-0 shadow-none rounded-[24px] min-h-[260px]">
          <CardHeader className="pb-3 px-6 pt-6">
            <CardTitle className="flex items-center justify-between text-base font-semibold text-gray-600">
              <span>Cashflow Path Comparison</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6 px-6 pb-6">
            <div className="flex items-start mb-1">
              <div>
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Velocity
                </div>
                <div className="text-xs font-semibold text-slate-800">
                  {insight.velocityText}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Best Action
                </div>
                <div className="mt-1 text-xs font-semibold text-slate-800">
                  {insight.riskLabel}
                </div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center rounded-full bg-purple-100 px-3 py-1 text-[10px] font-bold text-purple-700">
                  {insight.actionLabel}
                </span>
              </div>
            </div>
            {insight.actionDetails && (
              <div className="mt-2 text-[10px] text-slate-500 leading-snug">
                {insight.actionDetails}
              </div>
            )}
          </CardContent>
        </Card>
        </div>

        <div 
          className="relative rounded-[24px] overflow-hidden"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.5)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            border: '1px solid rgba(255, 255, 255, 0.3)',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
          }}
        >
          {/* Shiny effect overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

          <div className="relative z-10">
            <BasicDatePicker forecastData={forecastData} transactions={transactions} />
          </div>
        </div>
      </div>

      {/* Right tile under graph */}
      <div 
        className="relative rounded-[24px] overflow-hidden"
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.5)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          border: '1px solid rgba(255, 255, 255, 0.3)',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
        }}
      >
        {/* Shiny effect overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

        <div className="relative z-10">
          <ByCategory transactions={transactions} />
        </div>
      </div>
    </div>
  );
};


export default function NewCashFlow() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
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
          {/* Page Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mb-0"
          >
            <div>
              <h1 className="text-lg font-bold text-gray-900 mb-1">
                Cash Flow
              </h1>
              <p className="text-gray-600 text-sm mb-0">
                Track your income, expenses, and forecast your financial future.
              </p>
            </div>
          </motion.div>

          {/* Cash Flow Page Content Container */}
          <div 
            className="rounded-[24px] border border-gray-200 p-6 shadow-sm"
            style={{
              backgroundColor: 'rgba(107, 114, 128, 0.05)' // Grey with 5% opacity
            }}
          >
            <div className="space-y-8">
              <CashFlowKPIStripNew forecastData={forecastData} />

              <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-8 items-stretch w-full">
                <div className="w-full">
                  <GoalsAndSavings
                    goals={goals}
                    transactions={transactions}
                    forecastData={forecastData}
                    bills={bills}
                    loading={goalsLoading || txLoading || billsLoading}
                  />
                </div>

                {/* Main Cash Flow Visualization - enhanced glossy effect */}
                <div 
                  className="relative rounded-[24px] overflow-hidden flex flex-col min-h-[520px]"
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.5)',
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255, 255, 255, 0.3)',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                  }}
                >
                  {/* Shiny effect overlay */}
                  <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
                  <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

                  <Card className="relative z-10 bg-transparent border-0 shadow-none rounded-[24px] flex flex-col min-h-[520px]">
                    <CardHeader className="pb-2 px-8 pt-8">
                      <CardTitle className="text-base font-semibold text-gray-600">
                        Cash Flow Visualization Forecast
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6 px-4 pb-4 flex-1">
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

              <DynogressAndImpact
                forecastData={forecastData}
                transactions={transactions}
                bills={bills}
              />
            </div>
          </div>
        </div>
      )}
    </PageWrapper>
  );
}


