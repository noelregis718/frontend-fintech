import React, { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { useAuth } from "../services/auth/AuthContext";
import { useFinancialDataContext } from "../contexts/FinancialDataContext";
import PageWrapper from "../components/layout/PageWrapper";
import { CashFlowService } from "../services/api/cashFlowService";
import { useGoals } from "../hooks/useGoals";
// import { useTransactions } from "../hooks/useTransactions"; // Removed in favor of context
import { useBills } from "../hooks/useBills";
import { motion } from "framer-motion";
import { Loader2, AlertCircle, TrendingUp, ArrowUpRight, ArrowDownRight, Clock, CheckCircle2, XCircle } from "lucide-react";
import { ResponsiveContainer, ComposedChart, BarChart, Bar, Line, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine, PolarAngleAxis, PolarGrid, Radar, RadarChart, Cell } from "recharts";
import BasicDatePicker from "../components/ui/calendar-1";
import { AnimatedRadialChart } from "../components/ui/animated-radial-chart";
import { SavingsGraph } from "../components/ui/savings-graph";
import { Chart, ChartTooltip, ChartTooltipContent } from "../components/ui/radar-chart";
import { getTransactionAmountAbs, isDebitTransaction, isTransferTransaction, isCreditTransaction } from "../utils/transactionClassification";
import { format, addMonths, addDays, startOfWeek, endOfWeek, isSameMonth } from "date-fns";
import { useNavigate } from "react-router-dom";
import ModernDropdown from "../components/ui/modernDropdown";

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
      className="relative rounded-[32px] overflow-hidden"
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid rgba(226, 232, 240, 0.8)',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)'
      }}
    >

      <Card className="relative z-10 bg-transparent shadow-none border-0">
        <CardContent className="flex flex-col items-stretch justify-between gap-4 px-6 py-3 md:flex-row md:items-center md:gap-10">
          <div className="flex flex-wrap items-center gap-6 md:gap-12">
            <div className="flex flex-col justify-center">
              <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1 leading-none">
                Cashflow Status
              </div>
              <div className={`mt-1 text-2xl font-black leading-[1.05] uppercase tracking-tight ${toneClasses.text}`}>
                {status.label}
              </div>
            </div>

            <div className="flex flex-col justify-center">
              <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1 leading-none">
                Cushion Days
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-3xl font-black text-slate-900 leading-none">
                  {runwayDays || "--"}
                </span>
                {runwayDays ? (
                  <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">
                    DAYS
                  </span>
                ) : null}
              </div>
            </div>

            <div className="flex flex-col justify-center">
              <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1 leading-none">
                Next Break Point
              </div>
              <div className="mt-1 text-2xl font-black text-slate-900 uppercase tracking-tight leading-none">
                {formatShortDate(nextBreakPointDate || runway.runwayDate || forecastData?.generatedAt)}
              </div>
            </div>

            <div className="flex flex-col justify-center">
              <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1 leading-none">
                Safe to Spend Today
              </div>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-2xl font-black text-slate-900 leading-none">
                  {formatCurrency(safeToSpendToday)}
                </span>
              </div>
            </div>
          </div>

          <div className="hidden min-w-[240px] items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-5 py-2 shadow-sm md:flex group hover:bg-slate-100 transition-all">
            <div className="mr-4 flex h-10 w-10 items-center justify-center rounded-full bg-white text-indigo-600 shadow-md border border-slate-100 group-hover:scale-110 transition-transform">
              <span className="text-xl leading-none">🔒</span>
            </div>
            <div>
              <div className="text-xs font-black text-slate-900 uppercase tracking-tight">
                At {runwayDays || "--"} Cushion Days
              </div>
              <div className="text-[10px] font-bold text-slate-500 mt-0.5 leading-snug">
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

    // Filter and process points based on period
    const getProcessedPoints = () => {
      if (!points.length) return [];

      const now = new Date();
      // Ensure we're comparing dates correctly (ignoring time for start dates)
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      // 1. Filter/Slice points based on selected period
      // We use slicing to ensure we always show data if available, avoiding strict date filtering issues
      let filtered = [...points];

      if (forecastData?.period === 'weekly') {
        // Show next 7 data points (Days)
        filtered = filtered.slice(0, 7);
      } else if (forecastData?.period === 'monthly') {
        // Show next 30 data points (Days)
        filtered = filtered.slice(0, 30);
      } else if (forecastData?.period === 'half-yearly') {
        // Show next 6 data points (Months)
        filtered = filtered.slice(0, 6);
      } else if (forecastData?.period === 'yearly') {
        // Show next 12 data points (Months)
        filtered = filtered.slice(0, 12);
      }

      // 2. Map metadata
      return filtered.map((p, idx) => {
        const dateObj = p.date ? new Date(p.date) : new Date();
        let xKey, label, monthLabel;

        if (forecastData?.period === 'weekly') {
          xKey = format(dateObj, 'yyyy-MM-dd');
          label = format(dateObj, 'EEEE, MMM d'); // Monday, Jan 12
          monthLabel = format(dateObj, 'EEE'); // Axis: Mon
        } else if (forecastData?.period === 'monthly') {
          xKey = format(dateObj, 'yyyy-MM-dd');
          label = format(dateObj, 'MMM d, yyyy'); // Jan 12, 2026
          monthLabel = format(dateObj, 'd'); // Axis: 12
        } else {
          // Half-Yearly / Yearly
          xKey = format(dateObj, 'yyyy-MM');
          label = format(dateObj, 'MMMM yyyy'); // January 2026
          monthLabel = format(dateObj, 'MMM'); // Axis: Jan
        }

        return {
          ...p,
          xKey,
          label,
          monthLabel,
          monthKey: format(dateObj, 'yyyy-MM'),
          date: dateObj
        };
      });
    };

    const processed = getProcessedPoints();

    const base = processed.map((p) => ({
      // xKey used for chart axis (stable ordering)
      xKey: p.xKey,
      date: p.date,
      monthLabel: p.monthLabel,
      monthKey: p.monthKey,
      // Tooltip label
      label: p.label,
      inflow: Number(p.income ?? p.inflow ?? 0),
      outflow: Number(p.expenses ?? p.outflow ?? 0),
      net: Number(p.netCashFlow ?? p.net ?? 0),

      rawBalance: Number(
        p.endingBalance ??
        p.runningBalance ??
        p.balance ??
        p.startingBalance ??
        0
      ),
    }));

    // If backend didn't give us a balance series, derive a running balance
    const hasBalanceSeries = base.some(d => Number.isFinite(d.rawBalance) && d.rawBalance !== 0);
    let runningBalance = 0;

    const withBalance = base.map((d) => {
      const balance = hasBalanceSeries
        ? d.rawBalance
        : (runningBalance += d.net);

      return {
        ...d,
        balance,
      };
    });

    // Normalise balance to 0–1 range for a clearly visible overlay path
    const balances = withBalance.map(d => d.balance);
    const minBalance = Math.min(...balances);
    const maxBalance = Math.max(...balances);
    const span = maxBalance - minBalance || 1; // avoid divide by zero

    const raw = withBalance.map((d) => ({
      ...d,
      // keep bars on absolute values, line on a normalised path
      forecastPath: 0.15 + 0.7 * ((d.balance - minBalance) / span),
      balancePos: d.balance >= 0 ? d.balance : null,
      balanceNeg: d.balance < 0 ? d.balance : null,
      // Single-looking line that changes color (we'll render 2 lines from the SAME dataset)
      balanceLinePos: d.balance >= 0 ? d.balance : null,
      balanceLineNeg: d.balance < 0 ? d.balance : null,
      isCross: false,
      showMonthTick: false,
    }));

    // Insert a zero-crossing point so green/red meet exactly at y=0
    const withCrossings = [];
    for (let i = 0; i < raw.length; i++) {
      const cur = raw[i];
      const next = raw[i + 1];
      withCrossings.push(cur);

      if (!next) continue;
      const curPos = cur.balance >= 0;
      const nextPos = next.balance >= 0;
      if (curPos === nextPos) continue;

      const denom = next.balance - cur.balance;
      const t = denom === 0 ? 0.5 : (0 - cur.balance) / denom;
      if (t <= 0 || t >= 1) continue;

      const crossDate =
        cur.date && next.date
          ? new Date(cur.date.getTime() + t * (next.date.getTime() - cur.date.getTime()))
          : null;

      withCrossings.push({
        ...cur,
        xKey: crossDate ? crossDate.toISOString().slice(0, 10) + "-x" : `${cur.xKey}-x`,
        date: crossDate,
        balance: 0,
        balancePos: 0,
        balanceNeg: 0,
        balanceLinePos: 0,
        balanceLineNeg: 0,
        net: 0,
        inflow: 0,
        outflow: 0,
        isCross: true,
        showMonthTick: false,
      });
    }

    // Show month ticks only when month changes (skip crossing points)
    let lastMonthKey = null;
    withCrossings.forEach((d) => {
      if (d.isCross) return;
      if (d.monthKey && d.monthKey !== lastMonthKey) {
        d.showMonthTick = true;
        lastMonthKey = d.monthKey;
      }
    });

    return withCrossings;
  }, [forecastData]);

  const colorUtils = useMemo(() => {
    const clamp01 = (x) => Math.max(0, Math.min(1, x));
    const hexToRgb = (hex) => {
      const h = String(hex).replace("#", "").trim();
      const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
      const n = parseInt(full, 16);
      // eslint-disable-next-line no-bitwise
      return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
    };
    const rgbToHex = ({ r, g, b }) => {
      const to2hex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
      return `#${to2hex(r)}${to2hex(g)}${to2hex(b)}`;
    };
    const lerp = (a, b, t) => a + (b - a) * t;
    const lerpColor = (from, to, t) => {
      const tt = clamp01(t);
      const a = hexToRgb(from);
      const b = hexToRgb(to);
      return rgbToHex({
        r: lerp(a.r, b.r, tt),
        g: lerp(a.g, b.g, tt),
        b: lerp(a.b, b.b, tt),
      });
    };
    // Enhanced color mapping: uses three-point interpolation for more vibrant colors based on magnitude
    const getProfitColor = (intensity) => {
      const t = clamp01(intensity);
      if (t < 0.5) {
        // Small to medium profit: light to medium green
        return lerpColor(greenLight, greenMedium, t * 2);
      } else {
        // Medium to large profit: medium to dark green
        return lerpColor(greenMedium, greenDark, (t - 0.5) * 2);
      }
    };
    const getLossColor = (intensity) => {
      const t = clamp01(intensity);
      if (t < 0.5) {
        // Small to medium loss: light to medium red
        return lerpColor(redLight, redMedium, t * 2);
      } else {
        // Medium to large loss: medium to dark red
        return lerpColor(redMedium, redDark, (t - 0.5) * 2);
      }
    };

    // Enhanced color ranges: more vibrant and deeper based on magnitude
    const greenLight = "#86efac"; // emerald-300 - lightest (small profits)
    const greenMedium = "#10b981"; // emerald-500 - medium (medium profits)
    const greenDark = "#047857"; // emerald-700 - deepest (large profits)
    const redLight = "#fca5a5"; // rose-300 - lightest (small losses)
    const redMedium = "#f87171"; // red-400 - medium (medium losses)
    const redDark = "#b91c1c"; // red-700 - deepest (large losses)

    return {
      clamp01,
      lerpColor,
      getProfitColor,
      getLossColor,
      greenLight,
      greenMedium,
      greenDark,
      redLight,
      redMedium,
      redDark,
    };
  }, []);

  const chartStats = useMemo(() => {
    const base = chartData.filter((d) => !d.isCross);
    const maxAbsNet = Math.max(1, ...base.map((d) => Math.abs(Number(d.net || 0))));
    const maxPosBal = Math.max(1, ...base.map((d) => Math.max(Number(d.balance || 0), 0)));
    const maxNegBalAbs = Math.max(1, ...base.map((d) => Math.abs(Math.min(Number(d.balance || 0), 0))));

    return {
      maxAbsNet,
      maxPosBal,
      maxNegBalAbs
    };
  }, [chartData]);

  // Filter bar chart data to exclude crossing points and calculate balance delta (change)
  const barChartData = useMemo(() => {
    const filtered = chartData.filter((d) => !d.isCross);
    return filtered.map((d, index) => {
      const netValue = Number(d.net || 0);
      const currentBalance = Number(d.balance || 0);

      // Calculate balance change (delta) from previous period
      let balanceDelta = 0;
      if (index === 0) {
        // For first period, use net cash flow as the change
        balanceDelta = netValue;
      } else {
        // For subsequent periods, calculate: current balance - previous balance
        const previousBalance = Number(filtered[index - 1].balance || 0);
        balanceDelta = currentBalance - previousBalance;
      }

      return {
        ...d,
        net: netValue, // Keep original net for tooltip
        balanceDelta: balanceDelta, // Balance change (delta) - this is what the bars will show
        // Keep all original fields for tooltip
        balance: currentBalance,
        inflow: Number(d.inflow || 0),
        outflow: Number(d.outflow || 0),
      };
    });
  }, [chartData]);

  const gradientStops = useMemo(() => {
    const n = chartData.length;
    const denom = Math.max(1, n - 1);

    const posLine = [];
    const negLine = [];
    const posFill = [];
    const negFill = [];

    for (let i = 0; i < n; i++) {
      const d = chartData[i];
      const offset = `${(i / denom) * 100}%`;

      // Calculate intensity based on magnitude (higher balance = more intense green, lower balance = more intense red)
      const posIntensity = colorUtils.clamp01(Math.max(0, Number(d.balance || 0)) / chartStats.maxPosBal);
      const negIntensity = colorUtils.clamp01(Math.abs(Math.min(0, Number(d.balance || 0))) / chartStats.maxNegBalAbs);

      // Use enhanced color functions: more profit = deeper green, more loss = deeper red
      posLine.push({
        offset,
        color: colorUtils.getProfitColor(posIntensity),
        opacity: 1,
      });
      negLine.push({
        offset,
        color: colorUtils.getLossColor(negIntensity),
        opacity: 1,
      });

      // Fill intensity: use same vibrant colors as the line, with opacity that increases with magnitude
      // Higher profit/loss = deeper color AND higher opacity for better visibility
      // Colors exactly match the balance line colors - more vibrant green for high profits, more vibrant red for high losses
      posFill.push({
        offset,
        color: colorUtils.getProfitColor(posIntensity), // Same color as line: more profit = deeper green
        opacity: 0.20 + 0.40 * posIntensity, // Increased opacity for more vibrant colors: high balance = more visible green area
      });
      negFill.push({
        offset,
        color: colorUtils.getLossColor(negIntensity), // Same color as line: more loss = deeper red
        opacity: 0.20 + 0.40 * negIntensity, // Increased opacity for more vibrant colors: low balance = more visible red area
      });
    }

    return { posLine, negLine, posFill, negFill };
  }, [chartData, chartStats, colorUtils]);

  if (!chartData.length) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-slate-400">
        <TrendingUp className="w-10 h-10 mb-2" />
        <p className="text-sm">Cash flow forecast will appear here once data is available.</p>
      </div>
    );
  }

  // NOTE: Original chart commented out above. New chart below matches the attached design:
  // Single-looking balance line (green→red) with area fills, and net bars positioned below.

  return (
    <div className="space-y-4">
      {/* Balance Line and Area Chart */}
      <ResponsiveContainer width="100%" height={280}>
        <ComposedChart
          data={chartData}
          margin={{ top: 20, right: 20, left: 8, bottom: 10 }}
        >
          <defs>
            {/* Value-based intensity across X (lighter when smaller, darker when larger) */}
            <linearGradient id="posBalanceFillX" x1="0" y1="0" x2="1" y2="0">
              {gradientStops.posFill.map((s, idx) => (
                <stop key={`pfill-${idx}`} offset={s.offset} stopColor={s.color} stopOpacity={s.opacity} />
              ))}
            </linearGradient>
            <linearGradient id="negBalanceFillX" x1="0" y1="0" x2="1" y2="0">
              {gradientStops.negFill.map((s, idx) => (
                <stop key={`nfill-${idx}`} offset={s.offset} stopColor={s.color} stopOpacity={s.opacity} />
              ))}
            </linearGradient>
            <linearGradient id="posBalanceLineX" x1="0" y1="0" x2="1" y2="0">
              {gradientStops.posLine.map((s, idx) => (
                <stop key={`pline-${idx}`} offset={s.offset} stopColor={s.color} stopOpacity={s.opacity} />
              ))}
            </linearGradient>
            <linearGradient id="negBalanceLineX" x1="0" y1="0" x2="1" y2="0">
              {gradientStops.negLine.map((s, idx) => (
                <stop key={`nline-${idx}`} offset={s.offset} stopColor={s.color} stopOpacity={s.opacity} />
              ))}
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" vertical={false} />
          {/* Show months below the balance graph (Jan/Feb/Mar...), not below the bars */}
          <XAxis
            dataKey="xKey"
            tickLine={false}
            axisLine={false}
            tickMargin={10}
            interval={0}
            tickFormatter={(_, idx) => (chartData[idx]?.showMonthTick ? chartData[idx].monthLabel : "")}
            angle={0}
            textAnchor="middle"
            tick={{ fontSize: 10, fontWeight: 500, fill: "#6b7280" }}
            height={28}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
            tick={{ fontSize: 10, fontWeight: 400, fill: "#6b7280" }}
            tickMargin={8}
          />
          {/* Subtle zero line (not highlighted) */}
          <ReferenceLine y={0} stroke="rgba(148,163,184,0.35)" strokeWidth={1} strokeDasharray="3 3" />
          <Tooltip
            cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
            content={({ active, payload }) => {
              if (!active || !payload || !payload.length) return null;
              const d = payload[0].payload;

              // Determine labels based on data
              const isDangerZone = d.net < 0 || d.balance < 0;
              const isProfit = d.net > 0;
              const isLoss = d.net < 0;
              const isAtRisk = d.balance < 2000 && d.net < 0;
              const isSafe = d.balance > 5000 && d.net > 0;
              const isGrowing = d.net > 0;
              const isDeclining = d.net < 0 && d.balance > 0;
              const isCritical = d.balance < 500;

              return (
                <div className="rounded-lg border border-slate-100 bg-white p-3 shadow-xl shadow-rose-500/10 min-w-[200px]">
                  <div className="mb-2 text-xs font-bold text-slate-800">{d.label}</div>
                  <div className="space-y-1 text-[11px]">
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-slate-500">Balance:</span>
                      <span className={`font-bold ${d.balance >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {formatCurrency(d.balance)}
                      </span>
                    </div>
                  </div>

                  {/* Labels/Badges Row - Below Balance */}
                  <div className="flex flex-wrap gap-1.5 mt-3 pt-2 border-t border-slate-100">
                    {isDangerZone && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[9px] font-bold uppercase tracking-wide">
                        Danger Zone
                      </span>
                    )}
                    {isProfit && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[9px] font-bold uppercase tracking-wide">
                        Profit
                      </span>
                    )}
                    {isLoss && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-600 text-[9px] font-bold uppercase tracking-wide">
                        Loss
                      </span>
                    )}
                    {isAtRisk && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[9px] font-bold uppercase tracking-wide">
                        At Risk
                      </span>
                    )}
                    {isSafe && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[9px] font-bold uppercase tracking-wide">
                        Safe
                      </span>
                    )}
                    {isCritical && (
                      <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[9px] font-bold uppercase tracking-wide">
                        Critical
                      </span>
                    )}
                    {isGrowing && (
                      <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[9px] font-bold uppercase tracking-wide">
                        Growing
                      </span>
                    )}
                    {isDeclining && (
                      <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 text-[9px] font-bold uppercase tracking-wide">
                        Declining
                      </span>
                    )}
                  </div>

                  {/* Additional Data Values */}
                  <div className="space-y-1 mt-2 text-[11px]">
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-slate-500">Net:</span>
                      <span className={`font-semibold ${d.net >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {formatCurrency(d.net)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-slate-500">Income:</span>
                      <span className="font-semibold text-emerald-700">
                        {formatCurrency(d.inflow || 0)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-slate-500">Expenses:</span>
                      <span className="font-semibold text-rose-700">
                        {formatCurrency(d.outflow || 0)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            }}
          />
          {/* Positive balance area */}
          <Area
            type="monotone"
            dataKey="balancePos"
            stroke="url(#posBalanceLineX)"
            strokeWidth={1}
            fill="url(#posBalanceFillX)"
            connectNulls
            dot={false}
          />
          {/* Negative balance area */}
          <Area
            type="monotone"
            dataKey="balanceNeg"
            stroke="url(#negBalanceLineX)"
            strokeWidth={1}
            fill="url(#negBalanceFillX)"
            connectNulls
            dot={false}
          />
          {/* Balance line drawn from the SAME dataset (prevents red line misalignment) */}
          <Line
            type="monotone"
            dataKey="balanceLinePos"
            stroke="url(#posBalanceLineX)"
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 1, stroke: "#fff", fill: "#16a34a" }}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="balanceLineNeg"
            stroke="url(#negBalanceLineX)"
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 1, stroke: "#fff", fill: "#ef4444" }}
            connectNulls
          />
        </ComposedChart>
      </ResponsiveContainer>

      {/* Net Bars Chart (positioned below) */}
      <ResponsiveContainer width="100%" height={140}>
        <BarChart
          data={barChartData}
          margin={{ top: 10, right: 20, left: 8, bottom: 20 }}
        >
          <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" vertical={false} />
          {/* Months below bars too (as requested), without increasing overall height */}
          <XAxis
            dataKey="xKey"
            tickLine={false}
            axisLine={false}
            tickMargin={6}
            interval={0}
            tickFormatter={(_, idx) => (barChartData[idx]?.showMonthTick ? barChartData[idx].monthLabel : "")}
            angle={0}
            textAnchor="middle"
            tick={{ fontSize: 10, fontWeight: 500, fill: "#6b7280" }}
            height={24}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => {
              if (Math.abs(v) >= 1000) {
                return `$${(v / 1000).toFixed(0)}k`;
              }
              return `$${Math.round(v)}`;
            }}
            tick={{ fontSize: 10, fontWeight: 400, fill: "#6b7280" }}
            tickMargin={8}
            domain={(dataMin, dataMax) => {
              // Get actual min/max from balance delta values in the data
              if (!barChartData || barChartData.length === 0) {
                return [dataMin, dataMax];
              }

              const deltaValues = barChartData.map((d) => Number(d.balanceDelta || 0)).filter(v => !isNaN(v));
              if (deltaValues.length === 0) {
                return [dataMin, dataMax];
              }

              const minDelta = Math.min(...deltaValues);
              const maxDelta = Math.max(...deltaValues);

              // Add 10% padding on each side
              const range = maxDelta - minDelta;
              const padding = range > 0 ? range * 0.1 : Math.max(Math.abs(minDelta), Math.abs(maxDelta)) * 0.1 || 100;

              // Ensure zero is included if there are mixed values
              const finalMin = minDelta < 0 ? minDelta - padding : Math.min(0, minDelta - padding);
              const finalMax = maxDelta > 0 ? maxDelta + padding : Math.max(0, maxDelta + padding);

              return [finalMin, finalMax];
            }}
            allowDataOverflow={false}
          />
          {/* Subtle zero line (not highlighted) */}
          <ReferenceLine y={0} stroke="rgba(148,163,184,0.35)" strokeWidth={1} strokeDasharray="3 3" />
          <Tooltip
            cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
            position={{ y: -190 }}
            content={({ active, payload }) => {
              if (!active || !payload || !payload.length) return null;
              const d = payload[0].payload;

              // Determine labels based on balance change (delta) and balance
              const balanceDelta = Number(d.balanceDelta || 0);
              const isDangerZone = balanceDelta < 0 || d.balance < 0;
              const isProfit = balanceDelta > 0;
              const isLoss = balanceDelta < 0;
              const isAtRisk = d.balance < 2000 && balanceDelta < 0;
              const isSafe = d.balance > 5000 && balanceDelta > 0;
              const isGrowing = balanceDelta > 0;
              const isDeclining = balanceDelta < 0 && d.balance > 0;
              const isCritical = d.balance < 500;

              return (
                <div className="rounded-lg border border-slate-100 bg-white p-3 shadow-xl shadow-rose-500/10 min-w-[200px]">
                  <div className="mb-2 text-xs font-bold text-slate-800">{d.label}</div>

                  {/* Labels/Badges Row */}
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {isDangerZone && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[9px] font-bold uppercase tracking-wide">
                        Danger Zone
                      </span>
                    )}
                    {isProfit && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[9px] font-bold uppercase tracking-wide">
                        Profit
                      </span>
                    )}
                    {isLoss && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-600 text-[9px] font-bold uppercase tracking-wide">
                        Loss
                      </span>
                    )}
                    {isAtRisk && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[9px] font-bold uppercase tracking-wide">
                        At Risk
                      </span>
                    )}
                    {isSafe && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[9px] font-bold uppercase tracking-wide">
                        Safe
                      </span>
                    )}
                    {isCritical && (
                      <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[9px] font-bold uppercase tracking-wide">
                        Critical
                      </span>
                    )}
                    {isGrowing && (
                      <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[9px] font-bold uppercase tracking-wide">
                        Growing
                      </span>
                    )}
                    {isDeclining && (
                      <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 text-[9px] font-bold uppercase tracking-wide">
                        Declining
                      </span>
                    )}
                  </div>

                  {/* Data Values */}
                  <div className="space-y-1.5 text-[11px] border-t border-slate-100 pt-2">
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-slate-500">Balance Change:</span>
                      <span className={`font-bold ${balanceDelta >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {balanceDelta >= 0 ? '+' : ''}{formatCurrency(balanceDelta)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-slate-500">Current Balance:</span>
                      <span className={`font-semibold ${d.balance >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {formatCurrency(d.balance)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-slate-500">Net Cash Flow:</span>
                      <span className={`font-semibold ${d.net >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {formatCurrency(d.net)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-slate-500">Income:</span>
                      <span className="font-semibold text-emerald-700">
                        {formatCurrency(d.inflow || 0)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-slate-500">Expenses:</span>
                      <span className="font-semibold text-rose-700">
                        {formatCurrency(d.outflow || 0)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            }}
          />
          {/* Balance change bars (delta) */}
          <Bar dataKey="balanceDelta" barSize={14} radius={[4, 4, 0, 0]}>
            {barChartData.map((d, i) => {
              const delta = Number(d.balanceDelta || 0);
              const maxAbsDelta = Math.max(1, ...barChartData.map(d => Math.abs(Number(d.balanceDelta || 0))));
              // Calculate intensity based on magnitude: more profit/loss = deeper color
              const intensity = colorUtils.clamp01(Math.abs(delta) / maxAbsDelta);
              return (
                <Cell
                  key={`delta-${i}`}
                  fill={
                    delta >= 0
                      ? colorUtils.getProfitColor(intensity) // More profit = deeper green
                      : colorUtils.getLossColor(intensity) // More loss = deeper red
                  }
                />
              );
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {/* Legend */}
      <div className="flex items-center justify-center gap-6 mt-2">
        <div className="flex items-center gap-2 text-xs text-gray-600">
          <div className="w-4 h-2 rounded-full" style={{ background: 'linear-gradient(90deg, #047857 0%, #b91c1c 100%)' }}></div>
          <span>Balance</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-600">
          <div className="w-3 h-3 rounded" style={{ backgroundColor: '#10b981' }}></div>
          <span>Net (Income − Expense)</span>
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

  // Calculate days with savings (net cash flow > $10) from last 30 days
  const savingsDaysData = useMemo(() => {
    if (!transactions || !transactions.length) return { savingsDays: 0, totalDays: 30, percentage: 0 };

    const now = new Date();
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(now.getDate() - 30);
    thirtyDaysAgo.setHours(0, 0, 0, 0);
    now.setHours(23, 59, 59, 999);

    // Group transactions by date
    const dailyMap = new Map();

    transactions.forEach((tx) => {
      if (isTransferTransaction(tx)) return;

      const txDate = new Date(tx.date || tx.createdAt || tx.posted_at);
      if (Number.isNaN(txDate.getTime()) || txDate < thirtyDaysAgo || txDate > now) return;

      const dateKey = format(txDate, 'yyyy-MM-dd');
      if (!dailyMap.has(dateKey)) {
        dailyMap.set(dateKey, { income: 0, expenses: 0 });
      }

      const dayData = dailyMap.get(dateKey);
      const amount = getTransactionAmountAbs(tx);

      if (isCreditTransaction(tx)) {
        dayData.income += amount;
      } else if (isDebitTransaction(tx)) {
        dayData.expenses += amount;
      }
    });

    // Count days with net cash flow > $10
    let savingsDays = 0;
    let positiveDays = 0;
    const totalDays = 30;

    dailyMap.forEach((dayData) => {
      const netCashFlow = dayData.income - dayData.expenses;
      if (netCashFlow > 10) {
        savingsDays++;
      }
      if (netCashFlow > 0) {
        positiveDays++;
      }
    });

    const percentage = Math.round((savingsDays / totalDays) * 100);

    return { savingsDays, positiveDays, totalDays, percentage };
  }, [transactions]);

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

  // Graph data for Predictive Velocity: Cash flow over last 30 days
  const predictiveVelocityData = useMemo(() => {
    const allTransactions = transactions || [];

    const now = new Date();
    now.setHours(23, 59, 59, 999);
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(now.getDate() - 30);
    thirtyDaysAgo.setHours(0, 0, 0, 0);

    // Group transactions by date for last 30 days
    const dailyMap = new Map();

    allTransactions.forEach((tx) => {
      if (isTransferTransaction(tx)) return;

      const txDate = new Date(tx.date || tx.createdAt || tx.posted_at);
      if (Number.isNaN(txDate.getTime()) || txDate < thirtyDaysAgo || txDate > now) return;

      const dateKey = format(txDate, 'yyyy-MM-dd');
      if (!dailyMap.has(dateKey)) {
        dailyMap.set(dateKey, { income: 0, expenses: 0, date: new Date(txDate) });
      }

      const dayData = dailyMap.get(dateKey);
      const amount = getTransactionAmountAbs(tx);

      if (isCreditTransaction(tx)) {
        dayData.income += amount;
      } else if (isDebitTransaction(tx)) {
        dayData.expenses += amount;
      }
    });

    // Generate array for all 30 days (fill missing days with 0)
    const data = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);

      const dateKey = format(date, 'yyyy-MM-dd');
      const dayData = dailyMap.get(dateKey) || { income: 0, expenses: 0, date };

      const netCashFlow = dayData.income - dayData.expenses;

      // Format date for display
      const dateLabel = format(date, "MMM d");
      const fullDateLabel = format(date, "EEEE, MMM d, yyyy");

      data.push({
        day: 30 - i,
        income: dayData.income,
        expenses: dayData.expenses,
        netCashFlow: netCashFlow,
        amount: netCashFlow,
        amountInK: Math.abs(netCashFlow) / 1000,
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
    console.log('🔍 Cash Flow Velocity - Total net cash flow (last 30 days):', formatCurrency(totalNet));
    console.log('🔍 Cash Flow Velocity - Average daily:', formatCurrency(avgDaily));

    return data;
  }, [transactions]);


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

  // Calculate total net cash flow for last 30 days
  const last30DaysCashFlow = useMemo(() => {
    if (!predictiveVelocityData || predictiveVelocityData.length === 0) return 0;
    return predictiveVelocityData.reduce((sum, d) => sum + d.netCashFlow, 0);
  }, [predictiveVelocityData]);

  const last30DaysMessage = useMemo(() => {
    const totalNet = last30DaysCashFlow;
    const formatted = formatCurrency(Math.abs(totalNet));
    const isPositive = totalNet >= 0;

    return isPositive
      ? `Net cash flow: +${formatted} over the last 30 days`
      : `Net cash flow: -${formatted} over the last 30 days`;
  }, [last30DaysCashFlow]);

  return (
    <div
      className="relative rounded-[32px] overflow-hidden min-w-0 h-full"
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        border: '1px solid rgba(255, 255, 255, 0.2)',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
      }}
    >
      {/* Vibrant Backdrop */}
      <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] rounded-full bg-indigo-500/10 blur-[80px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] rounded-full bg-purple-500/10 blur-[80px] pointer-events-none" />

      {/* Surface Texture */}
      <div className="absolute inset-0 bg-white/5 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />
      {/* Shiny effect overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

      <Card className="relative z-10 bg-transparent border-0 shadow-none h-full">
        <CardHeader className="pb-2 px-6 pt-6">
          <CardTitle className="text-xl font-black text-slate-900 uppercase tracking-tight">
            Savings & Goals
          </CardTitle>
          <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Insights & Velocity</div>
        </CardHeader>
        <CardContent className="space-y-4 px-5 pb-5">
          {/* Savings Section */}
          <div className="space-y-2 bg-white/60 backdrop-blur-md rounded-2xl p-4 border border-white/40 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-black text-slate-900 uppercase tracking-wider">Savings Days</span>
              <span className="text-[11px] font-black text-indigo-600 uppercase tabular-nums">{savingsDaysData.savingsDays}/{savingsDaysData.totalDays} Days</span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-200/50 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all"
                style={{ width: `${Math.min(100, savingsDaysData.percentage)}%` }}
              />
            </div>
            <div className="text-[10px] font-bold text-slate-500 mt-2 leading-snug">
              {savingsDaysData.savingsDays} days with savings (net cash flow {'>'} $10) • {savingsDaysData.positiveDays} days with positive cash flow
            </div>
          </div>

          {/* Predictive Velocity Section */}
          <div className="space-y-4">
            <div className="flex flex-col gap-0.5 mb-2 px-1">
              <span className="text-[11px] font-black text-slate-900 uppercase tracking-wider">
                Cash Flow Velocity
              </span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                Last 30 days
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
                            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                            <feMerge>
                              <feMergeNode in="coloredBlur" />
                              <feMergeNode in="SourceGraphic" />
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

            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider -mt-4 px-1">
              {last30DaysMessage}
            </div>

            {/* Set a Goal Button */}
            <button
              onClick={() => navigate('/goals')}
              className="w-full py-3 px-4 bg-white hover:bg-slate-50 text-slate-900 font-black text-[11px] rounded-2xl transition-all uppercase tracking-widest shadow-lg shadow-indigo-500/10 border border-slate-200 active:scale-[0.98]"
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

  // Calculate transaction status counts and amounts for current month
  const transactionStatusData = useMemo(() => {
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

    // Calculate counts and amounts by status: rejected, pending, and confirmed
    let rejectedCount = 0;
    let pendingCount = 0;
    let confirmedCount = 0;
    let rejectedAmount = 0;
    let confirmedAmount = 0;

    thisMonthTransactions.forEach(tx => {
      const status = (tx.status || '').toLowerCase();
      const amount = getTransactionAmountAbs(tx);

      if (status === 'rejected' || status === 'declined' || status === 'failed') {
        rejectedCount += 1;
        rejectedAmount += amount;
      } else if (status === 'pending') {
        pendingCount += 1;
      } else if (status === 'completed' || status === 'posted' || status === 'confirmed' || status === 'cleared') {
        confirmedCount += 1;
        confirmedAmount += amount;
      } else {
        // Default to confirmed if status is not specified
        confirmedCount += 1;
        confirmedAmount += amount;
      }
    });

    const totalCount = rejectedCount + pendingCount + confirmedCount;
    const confirmedPercentage = totalCount > 0 ? Math.round((confirmedCount / totalCount) * 100) : 0;

    return {
      rejectedCount,
      pendingCount,
      confirmedCount,
      totalCount,
      confirmedPercentage,
      rejectedAmount,
      confirmedAmount
    };
  }, [transactions]);

  return (
    <Card className="bg-transparent border-0 shadow-none rounded-[32px]">
      <CardHeader className="pb-1 px-4 pt-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg font-black text-slate-900 uppercase tracking-tight">
              Transaction Status
            </CardTitle>
            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Verification & Integrity</div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-4 space-y-4">
        {/* Total Transactions */}
        <div className="bg-white/60 backdrop-blur-md rounded-2xl p-3 border border-white/40 shadow-sm">
          <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Total Transactions</div>
          <div className="text-4xl font-black text-slate-900 leading-none">
            {transactionStatusData.totalCount}
          </div>
        </div>

        {/* Animated Radial Chart (Speedometer) - Shows Confirmed Percentage */}
        {transactionStatusData.totalCount > 0 ? (
          <div className="flex flex-col items-center py-2">
            <AnimatedRadialChart
              value={transactionStatusData.confirmedPercentage}
              size={240}
              strokeWidth={26}
              showLabels={true}
              duration={1.5}
            />
            <div className="mt-4 text-[12px] font-black text-indigo-600 uppercase tracking-widest">
              {transactionStatusData.confirmedPercentage}% Confirmed
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center h-48 text-sm text-slate-400">
            No transaction data available
          </div>
        )}

        {/* Transaction Status Breakdown */}
        {transactionStatusData.totalCount > 0 && (
          <div className="pt-2 border-t border-white/40">
            <div className="mb-1 text-[11px] font-black text-slate-900 uppercase tracking-widest px-1">
              Status Breakdown
            </div>
            <div className="space-y-1">
              {(() => {
                const confirmedPct = transactionStatusData.totalCount > 0
                  ? Math.round((transactionStatusData.confirmedCount / transactionStatusData.totalCount) * 100)
                  : 0;
                const rejectedPct = transactionStatusData.totalCount > 0
                  ? Math.round((transactionStatusData.rejectedCount / transactionStatusData.totalCount) * 100)
                  : 0;
                const pendingPct = transactionStatusData.totalCount > 0
                  ? Math.round((transactionStatusData.pendingCount / transactionStatusData.totalCount) * 100)
                  : 0;

                return (
                  <>
                    {/* Confirmed with amount */}
                    <div className="flex items-center justify-between bg-white/40 rounded-xl px-4 py-2 border border-white/20">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-tight">Confirmed</span>
                      </div>
                      <span className="text-[11px] font-black text-slate-900 tabular-nums">
                        {confirmedPct}% • {formatCurrency(transactionStatusData.confirmedAmount)}
                      </span>
                    </div>
                    {/* Rejected with amount */}
                    <div className="flex items-center justify-between bg-white/40 rounded-xl px-4 py-2 border border-white/20">
                      <div className="flex items-center gap-2">
                        <XCircle className="w-3.5 h-3.5 text-rose-500" />
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-tight">Rejected</span>
                      </div>
                      <span className="text-[11px] font-black text-slate-900 tabular-nums">
                        {rejectedPct}% • {formatCurrency(transactionStatusData.rejectedAmount)}
                      </span>
                    </div>
                    {/* Pending */}
                    <div className="flex items-center justify-between bg-white/40 rounded-xl px-4 py-2 border border-white/20">
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-amber-500" />
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-tight">Pending</span>
                      </div>
                      <span className="text-[11px] font-black text-slate-900 tabular-nums">
                        {pendingPct}% ({transactionStatusData.pendingCount})
                      </span>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {/* Fixed vs Flexible Spend This Month */}
        {categoryData.totalExpenses > 0 && (
          <div className="pt-2 border-t border-white/40">
            <div className="mb-1 text-[11px] font-black text-slate-900 uppercase tracking-widest px-1">
              Spending Mix This Month
            </div>
            <div className="space-y-1">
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
                    <div className="flex items-center justify-between bg-indigo-50/50 rounded-xl px-4 py-2 border border-indigo-100/50">
                      <span className="text-[10px] font-black text-indigo-700 uppercase tracking-tight">Fixed (Commitments)</span>
                      <span className="text-[11px] font-black text-slate-900 tabular-nums">
                        {fixedPct}% • {formatCurrency(categoryData.fixedExpenses)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between bg-purple-50/50 rounded-xl px-4 py-2 border border-purple-100/50">
                      <span className="text-[10px] font-black text-purple-700 uppercase tracking-tight">Flexible (Everyday)</span>
                      <span className="text-[11px] font-black text-slate-900 tabular-nums">
                        {flexiblePct}% • {formatCurrency(categoryData.flexibleExpenses)}
                      </span>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// Custom tick renderer for radar chart category labels
const renderCategoryTick = (props) => {
  const { x, y, payload, textAnchor } = props;
  const value = String(payload?.value ?? "");
  const words = value.split(" ");

  return (
    <text
      x={x}
      y={y}
      textAnchor={textAnchor || "middle"}
      fill="#475569"
      fontSize={10}
    >
      {words.map((word, index) => (
        <tspan
          key={index}
          x={x}
          dy={index === 0 ? 0 : 10}
        >
          {word}
        </tspan>
      ))}
    </text>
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
    <Card className="bg-transparent border-0 shadow-none rounded-[32px]">
      <CardHeader className="pb-2 px-6 pt-6">
        <div>
          <CardTitle className="text-lg font-black text-slate-900 uppercase tracking-tight">
            By Category
          </CardTitle>
          <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Last 30 days</div>
        </div>
      </CardHeader>
      <CardContent className="px-6 pb-2 pt-2">
        <Chart config={chartConfig} className="mx-auto aspect-square max-h-[350px] -mt-1">
          <RadarChart data={chartData} margin={{ top: 30, right: 50, bottom: 30, left: 50 }}>
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent formatter={(value) => formatCurrency(value)} />}
            />
            <PolarAngleAxis dataKey="category" tick={renderCategoryTick} />
            <PolarGrid />
            <Radar dataKey="amount" fill="var(--color-amount)" fillOpacity={0.6} />
          </RadarChart>
        </Chart>

        {/* Top 3 Categories */}
        {categoryData.length > 0 && (
          <div className="mt-4 pt-6 border-t border-white/40">
            <div className="mb-4 text-[11px] font-black text-slate-900 uppercase tracking-widest px-1">Top 3 Categories</div>
            <div className="space-y-2">
              {categoryData.slice(0, 3).map((item, index) => (
                <div key={index} className="flex items-center justify-between bg-white/40 rounded-xl px-4 py-2 border border-white/20">
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-6 bg-indigo-600 rounded-full"></div>
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-tight">{item.category}</span>
                  </div>
                  <span className="text-[11px] font-black text-slate-900 tabular-nums">{formatCurrency(item.amount)}</span>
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

  // Top 3 income sources from last 30 days (credit transactions grouped by source)
  const topIncomeSources = useMemo(() => {
    if (!transactions || !transactions.length) return [];

    const now = new Date();
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(now.getDate() - 30);
    thirtyDaysAgo.setHours(0, 0, 0, 0);

    // Group credit transactions by source name and sum amounts
    const incomeMap = new Map();
    let totalIncome = 0;

    transactions.forEach((tx) => {
      if (!isCreditTransaction(tx)) return;

      const date = new Date(tx.date || tx.createdAt || tx.posted_at);
      if (Number.isNaN(date.getTime()) || date < thirtyDaysAgo) return;

      const amount = getTransactionAmountAbs(tx);
      if (!Number.isFinite(amount) || amount <= 0) return;

      const name =
        tx.employer_name ||
        tx.merchantName ||
        tx.merchant_name ||
        tx.name ||
        tx.description ||
        (Array.isArray(tx.category) ? tx.category[0] : tx.category) ||
        "Income";

      const sourceName = String(name).trim() || "Income";
      incomeMap.set(sourceName, (incomeMap.get(sourceName) || 0) + amount);
      totalIncome += amount;
    });

    if (!incomeMap.size || totalIncome <= 0) return [];

    // Convert to array, sort by amount (highest first), and take top 5
    return Array.from(incomeMap.entries())
      .map(([name, amount]) => ({
        name,
        amount,
        pct: Math.round((amount / totalIncome) * 100),
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);
  }, [transactions]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left tile under graph */}
      <div
        className="relative rounded-[32px] overflow-hidden"
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.1)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.2)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
        }}
      >
        {/* Vibrant Backdrop */}
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] rounded-full bg-indigo-500/10 blur-[80px] pointer-events-none" />
        <div className="absolute inset-0 bg-white/5 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />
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
      <div className="flex flex-col gap-8">
        <div
          className="relative rounded-[32px] overflow-hidden"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
          }}
        >
          {/* Vibrant Backdrop */}
          <div className="absolute top-[-10%] right-[-10%] w-[60%] h-[60%] rounded-full bg-purple-500/10 blur-[80px] pointer-events-none" />
          <div className="absolute inset-0 bg-white/5 pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />
          {/* Shiny effect overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

          <Card className="relative z-10 bg-transparent border-0 shadow-none rounded-[24px] min-h-[300px]">
            <CardHeader className="pb-3 px-6 pt-6">
              <CardTitle className="flex items-center justify-between">
                <div>
                  <span className="text-lg font-black text-slate-900 uppercase tracking-tight">Income Sources</span>
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Velocity & Distribution</div>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-6 pb-6">
              {topIncomeSources.length > 0 ? (
                <div className="space-y-5">
                  <div className="text-sm font-bold text-slate-400 uppercase tracking-wider">
                    Last 30 Days
                  </div>
                  <div className="space-y-4">
                    {topIncomeSources.map((item, index) => (
                      <div
                        key={`${item.name}-${index}`}
                        className="flex items-center justify-between bg-white/40 rounded-xl px-4 py-3 border border-white/20 shadow-sm"
                      >
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-tight max-w-[50%] leading-tight">
                          {item.name}
                        </span>
                        <span className="text-[11px] font-black text-slate-900 whitespace-nowrap tabular-nums">
                          {formatCurrency(item.amount)} <span className="text-indigo-600 ml-1">({item.pct}%)</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-40 text-sm text-slate-400">
                  No income data in last 30 days
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div
          className="relative rounded-[32px] overflow-hidden"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
          }}
        >
          {/* Vibrant Backdrop */}
          <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] rounded-full bg-indigo-500/10 blur-[80px] pointer-events-none" />
          <div className="absolute inset-0 bg-white/5 pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />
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
        className="relative rounded-[32px] overflow-hidden"
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.1)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.2)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
        }}
      >
        {/* Vibrant Backdrop */}
        <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] rounded-full bg-cyan-500/10 blur-[80px] pointer-events-none" />
        <div className="absolute inset-0 bg-white/5 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />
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
  const [forecastPeriod, setForecastPeriod] = useState("half-yearly"); // Default to Half-Yearly

  const { goals, loading: goalsLoading } = useGoals({}, isAuthenticated);
  // Using shared context for instant loading of both transactions and forecast
  const {
    transactions,
    transactionsLoading: txLoading,
    forecastData: rawForecastData,
    forecastLoading,
    refetchForecast,
    error: contextError
  } = useFinancialDataContext();
  const { bills, loading: billsLoading } = useBills({}, isAuthenticated);

  const [error, setError] = useState(null);

  // Inject the *selected* period UI state into data so Chart knows how to filter
  const forecastData = useMemo(() => {
    if (!rawForecastData) return null;
    return { ...rawForecastData, period: forecastPeriod };
  }, [rawForecastData, forecastPeriod]);

  // Loading state management
  // We only show a major loading state if we have absolutely no data yet
  const loading = (forecastLoading && !rawForecastData) || (authLoading && !user);
  const graphLoading = forecastLoading && !!rawForecastData;

  // Define dropdown options
  const dropdownOptions = useMemo(() => [
    { value: 'half-yearly', label: 'Half-Yearly' },
    { value: 'yearly', label: 'Yearly' }
  ], []);

  // Update error from context or local
  useEffect(() => {
    if (contextError) setError(contextError);
  }, [contextError]);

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
    <PageWrapper contentClassName="space-y-6 w-full">
      <div className="space-y-6">
        {/* Page Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-4"
        >
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              Cash Flow
            </h1>
            <p className="text-slate-600 mt-1">
              Track your income, expenses, and forecast your financial future.
            </p>
          </div>
        </motion.div>

        {error && (
          <div className="flex items-center gap-3 rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4" />
            <span>{error}</span>
          </div>
        )}

        {/* Cash Flow Page Content Container */}
        <div
          className="rounded-[32px] p-0"
        >
          <div className="space-y-6">
            {/* KPI Strip - Shows loading state or data */}
            <div className="relative">
              {loading && !forecastData ? (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/50 backdrop-blur-sm rounded-[24px]">
                  <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
                </div>
              ) : null}
              <CashFlowKPIStripNew forecastData={forecastData} />
            </div>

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
                className="relative rounded-[32px] overflow-hidden flex flex-col min-h-[520px]"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  backdropFilter: 'blur(20px)',
                  WebkitBackdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
                }}
              >
                {/* Vibrant Backdrop */}
                <div className="absolute top-[-10%] right-[-10%] w-[60%] h-[60%] rounded-full bg-blue-500/10 blur-[80px] pointer-events-none" />
                <div className="absolute bottom-[-10%] left-[-10%] w-[60%] h-[60%] rounded-full bg-cyan-500/10 blur-[80px] pointer-events-none" />

                {/* Surface Texture */}
                <div className="absolute inset-0 bg-white/5 pointer-events-none" />
                <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />

                <Card className="relative z-10 bg-transparent border-0 shadow-none rounded-[32px] flex flex-col min-h-[520px]">
                  <CardHeader className="pb-2 px-6 pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-lg font-black text-slate-900 uppercase tracking-tight">
                          Cash Flow Forecast
                        </CardTitle>
                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Visualization & Analytics</div>
                      </div>

                      {/* Forecast Period Dropdown */}
                      <div className="w-64">
                        <ModernDropdown
                          value={forecastPeriod}
                          onChange={setForecastPeriod}
                          options={dropdownOptions}
                        />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-6 px-4 pb-4 flex-1 relative">
                    {(loading || graphLoading) && (
                      <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/30 backdrop-blur-[2px] rounded-b-[24px]">
                        <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
                      </div>
                    )}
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
    </PageWrapper>
  );
}


