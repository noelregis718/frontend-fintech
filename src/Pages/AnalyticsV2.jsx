import React, { useEffect, useMemo, useState } from "react";
import {
  RadialBarChart,
  RadialBar,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  Treemap,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  AreaChart,
  Area,
} from "recharts";
import * as d3 from "d3";
import { Delaunay } from "d3-delaunay";
import Heatmap from 'react-heatmap-grid';
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { AnalyticsService } from "../services/api/analyticsService";
import { CashFlowService } from "../services/api/cashFlowService";
import { useAuth } from "../services/auth/AuthContext";
import { useBills } from "../hooks/useBills";
import { useGoals } from "../hooks/useGoals";
import { useTransactions } from "../hooks/useTransactions";
import { useReceipts } from "../hooks/useReceipts";
import PageWrapper from "../components/layout/PageWrapper";
import { AlertCircle, Loader2, TrendingUp } from "lucide-react";

const formatCurrency = (value) => {
  if (value === null || value === undefined) return "$0";
  const num = Number(value) || 0;
  const sign = num < 0 ? "-" : "";
  return `${sign}$${Math.abs(num).toLocaleString()}`;
};

const HealthSummaryCard = ({ forecast, netWorth }) => {
  const summary = forecast?.summary || forecast?.forecasts?.base?.summary || {};
  const runway = forecast?.forecasts?.base?.runway || {};

  const totalIncome = Number(summary.totalIncome ?? 0);
  const totalExpenses = Number(summary.totalExpenses ?? 0);
  const netCashFlow = Number(summary.netCashFlow ?? summary.net_change ?? 0);
  const runwayDays = Number(runway.runwayDays ?? 0);
  const currentNetWorth = Number(netWorth?.currentNetWorth ?? netWorth?.netWorth ?? 0);

  const score = useMemo(() => {
    // Simple composite score from net cash flow, runway, and net worth trend
    let base = 50;
    if (!forecast) return 0;

    if (netCashFlow > 0) base += 10;
    if (netCashFlow > totalExpenses * 0.1) base += 5;
    if (runwayDays >= 60) base += 15;
    else if (runwayDays >= 30) base += 8;
    else if (runwayDays <= 14) base -= 10;

    if (currentNetWorth > 0) base += 10;

    return Math.max(0, Math.min(100, Math.round(base)));
  }, [forecast, netCashFlow, totalExpenses, runwayDays, currentNetWorth]);

  const status =
    score >= 80
      ? { label: "Healthy", tone: "good" }
      : score >= 55
      ? { label: "Stable", tone: "warning" }
      : { label: "Fragile", tone: "bad" };

  const toneColors =
    status.tone === "good"
      ? {
          ring: "#a855f7",
          glow: "shadow-[0_0_40px_rgba(168,85,247,0.6)]",
          badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
        }
      : status.tone === "warning"
      ? {
          ring: "#f59e0b",
          glow: "shadow-[0_0_40px_rgba(245,158,11,0.5)]",
          badge: "bg-amber-50 text-amber-700 border-amber-200",
        }
      : {
          ring: "#ef4444",
          glow: "shadow-[0_0_40px_rgba(239,68,68,0.5)]",
          badge: "bg-rose-50 text-rose-700 border-rose-200",
        };

  const radialData = [{ name: "Score", value: score, fill: toneColors.ring }];

  const safeToSpend = useMemo(() => {
    if (!forecast) return 0;
    const period = (forecast.period || "monthly").toLowerCase();
    const days = period === "weekly" ? 7 : period === "yearly" ? 365 : 30;
    const dailyNet = (totalIncome - totalExpenses) / days;
    return Math.max(0, Math.round(dailyNet));
  }, [forecast, totalIncome, totalExpenses]);

  // Calculate contribution percentages for the 6 circles
  const circleContributions = useMemo(() => {
    const total = Math.abs(netCashFlow) + Math.abs(totalExpenses) + (runwayDays * 10) + Math.abs(currentNetWorth) + (totalIncome / 10) + (runwayDays > 0 ? 100 : 0);
    
    return {
      cashFlow: (Math.abs(netCashFlow) / total) * 100,
      risk: (Math.abs(totalExpenses) / total) * 100,
      goals: ((runwayDays * 10) / total) * 100,
      discipline: (Math.abs(currentNetWorth) / total) * 100,
      velocity: ((totalIncome / 10) / total) * 100,
      stability: ((runwayDays > 0 ? 100 : 0) / total) * 100,
    };
  }, [netCashFlow, totalExpenses, runwayDays, currentNetWorth, totalIncome]);

  // Function to get color intensity based on contribution (0 = light, 1 = dark)
  const getCircleColor = (contribution, isPurple = true) => {
    // Normalize contribution to 0-1 scale (0 = 5%, 1 = 25%)
    const normalizedIntensity = Math.min(1, Math.max(0, (contribution - 5) / 20));
    
    if (isPurple) {
      // Purple scale: from light purple to dark purple
      const lightPurple = { r: 243, g: 232, b: 255 }; // light purple
      const darkPurple = { r: 139, g: 92, b: 246 }; // dark purple
      
      const r = Math.round(lightPurple.r + (darkPurple.r - lightPurple.r) * normalizedIntensity);
      const g = Math.round(lightPurple.g + (darkPurple.g - lightPurple.g) * normalizedIntensity);
      const b = Math.round(lightPurple.b + (darkPurple.b - lightPurple.b) * normalizedIntensity);
      
      return { bg: `rgb(${r}, ${g}, ${b})`, border: `rgb(${Math.max(r - 40, 0)}, ${Math.max(g - 40, 0)}, ${Math.max(b - 40, 0)})` };
    } else {
      // Slate scale: from light slate to dark slate
      const lightSlate = { r: 241, g: 245, b: 250 }; // light slate
      const darkSlate = { r: 100, g: 116, b: 139 }; // dark slate
      
      const r = Math.round(lightSlate.r + (darkSlate.r - lightSlate.r) * normalizedIntensity);
      const g = Math.round(lightSlate.g + (darkSlate.g - lightSlate.g) * normalizedIntensity);
      const b = Math.round(lightSlate.b + (darkSlate.b - lightSlate.b) * normalizedIntensity);
      
      return { bg: `rgb(${r}, ${g}, ${b})`, border: `rgb(${Math.max(r - 20, 0)}, ${Math.max(g - 20, 0)}, ${Math.max(b - 20, 0)})` };
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row items-center gap-0">
          {/* Left: Circular Score with Labels - Flex grow with margin right */}
          <div className="relative flex-shrink-0 ml-0 flex-grow flex justify-end pr-48">
            {/* Center Circle */}
            <div className={`relative h-40 w-40 rounded-full bg-white/40 backdrop-blur ${toneColors.glow}`}>
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart
                  cx="50%"
                  cy="50%"
                  innerRadius="70%"
                  outerRadius="95%"
                  barSize={18}
                  data={radialData}
                  startAngle={220}
                  endAngle={-40}
                >
                  <RadialBar
                    minAngle={15}
                    background
                    clockWise
                    dataKey="value"
                    cornerRadius={999}
                  />
                </RadialBarChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[10px] font-medium tracking-[0.15em] text-slate-500 uppercase">
                  Financial Health
                </span>
                <span className="mt-1 text-4xl font-black text-purple-600">{score}</span>
              </div>
            </div>

            {/* Orbiting Labels - 6 circles */}
            <div className="absolute inset-0 pointer-events-none" style={{ right: '-60px' }}>
              {(() => {
                const cashFlowColor = getCircleColor(circleContributions.cashFlow, true);
                const riskColor = getCircleColor(circleContributions.risk, false);
                const goalsColor = getCircleColor(circleContributions.goals, true);
                const disciplineColor = getCircleColor(circleContributions.discipline, false);
                const velocityColor = getCircleColor(circleContributions.velocity, true);
                const stabilityColor = getCircleColor(circleContributions.stability, false);

                return (
                  <>
                    {/* LEFT SIDE - Cash Flow (Top Left) */}
                    <div className="absolute -top-1 left-10 border-2 rounded-full w-12 h-12 flex items-center justify-center text-[8px] font-semibold text-slate-700 shadow-lg" style={{ backgroundColor: cashFlowColor.bg, borderColor: cashFlowColor.border }}>
                      Cash Flow
                    </div>
                    {/* LEFT SIDE - Velocity (Middle Left) */}
                    <div className="absolute top-1/2 left-10 transform -translate-y-1/2 border-2 rounded-full w-12 h-12 flex items-center justify-center text-[8px] font-semibold text-slate-700 shadow-lg" style={{ backgroundColor: velocityColor.bg, borderColor: velocityColor.border }}>
                      Velocity
                    </div>
                    {/* LEFT SIDE - Stability (Bottom Left) */}
                    <div className="absolute -bottom-1 left-10 border-2 rounded-full w-12 h-12 flex items-center justify-center text-[8px] font-semibold text-slate-700 shadow-lg" style={{ backgroundColor: stabilityColor.bg, borderColor: stabilityColor.border }}>
                      Stability
                    </div>

                    {/* RIGHT SIDE - Risk (Top Right) */}
                    <div className="absolute -top-1 right-40 border-2 rounded-full w-12 h-12 flex items-center justify-center text-[8px] font-semibold text-slate-700 shadow-lg" style={{ backgroundColor: riskColor.bg, borderColor: riskColor.border }}>
                      Risk
                    </div>
                    {/* RIGHT SIDE - Goals (Middle Right) */}
                    <div className="absolute top-1/2 right-40 transform -translate-y-1/2 border-2 rounded-full w-12 h-12 flex items-center justify-center text-[8px] font-semibold text-slate-700 shadow-lg" style={{ backgroundColor: goalsColor.bg, borderColor: goalsColor.border }}>
                      Goals
                    </div>
                    {/* RIGHT SIDE - Discipline (Bottom Right) */}
                    <div className="absolute -bottom-1 right-40 border-2 rounded-full w-12 h-12 flex items-center justify-center text-[8px] font-semibold text-slate-700 shadow-lg" style={{ backgroundColor: disciplineColor.bg, borderColor: disciplineColor.border }}>
                      Discipline
                    </div>
                  </>
                );
              })()}
            </div>
          </div>

           {/* Right: KPI Cards with Sparklines - Fixed position, moved left */}
           <div className="grid grid-cols-5 gap-2 flex-shrink-0 w-auto -ml-6">
             {/* Net Cash Flow */}
             <div className="rounded-lg bg-white/80 p-1 shadow-sm flex flex-col h-full">
              <div className="text-[15px] font-bold text-slate-900 mb-2">
                Net Cash Flow
              </div>
              <div className="text-xs font-bold text-slate-900 mb-1.5">
                {formatCurrency(netCashFlow)}
              </div>
              <div className="flex-1 -mx-2">
                <ResponsiveContainer width="100%" height={48}>
                  <AreaChart data={[{v:20},{v:35},{v:25},{v:45},{v:40}]}>
                    <Area type="monotone" dataKey="v" stroke="none" fill="url(#colorGradient)" />
                    <defs>
                      <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#a855f7" stopOpacity={0.4} />
                        <stop offset="100%" stopColor="#a855f7" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

             {/* Burn Rate */}
             <div className="rounded-lg bg-white/80 p-1 shadow-sm flex flex-col h-full">
              <div className="text-[15px] font-bold text-slate-900 mb-2">
                Burn Rate
              </div>
              <div className="text-xs font-bold text-slate-900 mb-1.5">
                18 days left
              </div>
              <div className="flex-1 -mx-2">
                <ResponsiveContainer width="100%" height={48}>
                  <AreaChart data={[{v:40},{v:35},{v:30},{v:25},{v:20}]}>
                    <Area type="monotone" dataKey="v" stroke="none" fill="url(#colorBurn)" />
                    <defs>
                      <linearGradient id="colorBurn" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#a855f7" stopOpacity={0.4} />
                        <stop offset="100%" stopColor="#a855f7" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

             {/* Savings Rate */}
             <div className="rounded-lg bg-white/80 p-1 shadow-sm flex flex-col h-full">
              <div className="text-[15px] font-bold text-slate-900 mb-2">
                Savings Rate
              </div>
              <div className="text-xs font-bold text-slate-900 mb-1.5">
                15% <span className="text-[8px] text-slate-500">(Target 20%)</span>
              </div>
              <div className="flex-1 -mx-2">
                <ResponsiveContainer width="100%" height={48}>
                  <AreaChart data={[{v:10},{v:13},{v:15},{v:14},{v:16}]}>
                    <Area type="monotone" dataKey="v" stroke="none" fill="url(#colorSave)" />
                    <defs>
                      <linearGradient id="colorSave" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#a855f7" stopOpacity={0.4} />
                        <stop offset="100%" stopColor="#a855f7" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

             {/* Fixed/Variable */}
             <div className="rounded-lg bg-white/80 p-1 shadow-sm flex flex-col h-full">
              <div className="text-[15px] font-bold text-slate-900 mb-2">
                Fixed/Variable
              </div>
              <div className="text-xs font-bold text-slate-900 mb-1.5">
                60/40
              </div>
              <div className="flex-1 -mx-2">
                <ResponsiveContainer width="100%" height={48}>
                  <AreaChart data={[{v:60},{v:58},{v:60},{v:59},{v:60}]}>
                    <Area type="monotone" dataKey="v" stroke="none" fill="url(#colorFixed)" />
                    <defs>
                      <linearGradient id="colorFixed" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#a855f7" stopOpacity={0.4} />
                        <stop offset="100%" stopColor="#a855f7" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

             {/* Subscription Load */}
             <div className="rounded-lg bg-white/80 p-1 shadow-sm flex flex-col h-full">
              <div className="text-[15px] font-bold text-slate-900 mb-2">
                Subscription Load
              </div>
              <div className="text-xs font-bold text-slate-900 mb-1.5">
                4%
              </div>
              <div className="flex-1 -mx-2">
                <ResponsiveContainer width="100%" height={48}>
                  <AreaChart data={[{v:3},{v:3.5},{v:4},{v:3.8},{v:4}]}>
                    <Area type="monotone" dataKey="v" stroke="none" fill="url(#colorSub)" />
                    <defs>
                      <linearGradient id="colorSub" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#a855f7" stopOpacity={0.4} />
                        <stop offset="100%" stopColor="#a855f7" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
      </div>
    </div>
  );
};

const VoronoiSpendCard = ({ spending, transactions }) => {
  const [voronoiData, setVoronoiData] = useState([]);
  
  const categoryData = useMemo(() => {
    // Use transactions from Plaid if available
    const data = transactions && Array.isArray(transactions) ? transactions : (spending && Array.isArray(spending) ? spending : []);
    if (!data || data.length === 0) return [];

    // Group transactions by category and sum amounts
    const categoryTotals = {};
    data.forEach((item) => {
      const amount = Math.abs(Number(item.amount ?? item.total ?? 0));
      const category = item.category || item.personal_finance_category?.primary || item.name || "Other";
      
      if (!categoryTotals[category]) {
        categoryTotals[category] = { total: 0, count: 0 };
      }
      categoryTotals[category].total += amount;
      categoryTotals[category].count += 1;
    });

    return Object.entries(categoryTotals).map(([category, data]) => ({
      name: category,
      amount: data.total,
      count: data.count,
    }));
  }, [transactions, spending]);

  // Generate Voronoi diagram points
  const voronoiPoints = useMemo(() => {
    if (categoryData.length === 0) return [];
    
    const maxAmount = Math.max(...categoryData.map(d => d.amount));
    const width = 700;
    const height = 300;
    
    // Spread points evenly with some randomness based on category order
    return categoryData.map((d, i) => ({
      x: (width / (categoryData.length + 1)) * (i + 1) + (Math.random() - 0.5) * 50,
      y: height / 2 + (Math.random() - 0.5) * 100,
      name: d.name,
      amount: d.amount,
      intensity: d.amount / maxAmount, // 0 to 1
    }));
  }, [categoryData]);

  useEffect(() => {
    if (voronoiPoints.length === 0) {
      setVoronoiData([]);
      return;
    }

    try {
      const width = 700;
      const height = 300;
      const bounds = [0, 0, width, height];
      
      const points = voronoiPoints.map(d => [d.x, d.y]);
      const delaunay = Delaunay.from(points);
      const voronoi = delaunay.voronoi(bounds);
      
      const voronoiCells = voronoiPoints.map((d, i) => ({
        ...d,
        path: voronoi.renderCell(i),
      }));
      
      setVoronoiData(voronoiCells);
    } catch (err) {
      console.error("Error generating Voronoi diagram:", err);
      setVoronoiData([]);
    }
  }, [voronoiPoints]);

  // Purple gradient color based on intensity
  const getColorFromIntensity = (intensity) => {
    // Light purple to dark purple gradient
    const lightPurple = [200, 191, 253]; // #c8bffd
    const darkPurple = [88, 28, 135]; // #581c87
    
    const r = Math.round(lightPurple[0] + (darkPurple[0] - lightPurple[0]) * intensity);
    const g = Math.round(lightPurple[1] + (darkPurple[1] - lightPurple[1]) * intensity);
    const b = Math.round(lightPurple[2] + (darkPurple[2] - lightPurple[2]) * intensity);
    
    return `rgb(${r}, ${g}, ${b})`;
  };

  return (
    <Card className="bg-white/90 border-purple-100 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-slate-900">
          Organic Voronoi Diagram
        </CardTitle>
        <p className="mt-1 text-xs text-slate-500">
          Spending visualized by category in Voronoi clusters.
        </p>
      </CardHeader>
      <CardContent className="pt-4">
        {voronoiData.length === 0 ? (
          <div className="h-80 flex items-center justify-center text-xs text-slate-400 text-center">
            {categoryData.length === 0
              ? "No spending data available yet."
              : "Generating diagram..."}
          </div>
        ) : (
          <svg width={700} height={300} viewBox="0 0 700 300" className="w-full h-full">
              {/* Render Voronoi cells */}
              {voronoiData.map((cell, i) => (
                <g key={`cell-${i}`}>
                  <path
                    d={cell.path}
                    fill={getColorFromIntensity(cell.intensity)}
                    stroke="white"
                    strokeWidth="2"
                    opacity="0.9"
                  />
                </g>
              ))}
              
            </svg>
        )}
        
        <div className="mt-4">
          <div className="text-xs font-semibold text-slate-600 mb-2">Spending Breakdown:</div>
          <div className="flex flex-wrap gap-2">
            {categoryData.map((cat, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-medium text-white"
                style={{
                  backgroundColor: getColorFromIntensity(cat.amount / Math.max(...categoryData.map(d => d.amount))),
                }}
              >
                {cat.name}: ${cat.amount.toLocaleString()}
              </span>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

const ScatterInsightsCard = ({ transactions }) => {
  const xLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const allYLabels = ['12a', '1a', '2a', '3a', '4a', '5a', '6a', '7a', '8a', '9a', '10a', '11a', '12p', '1p', '2p', '3p', '4p', '5p', '6p', '7p', '8p', '9p', '10p', '11p'];

  const { heatmapData, yLabels } = useMemo(() => {
    if (!Array.isArray(transactions) || transactions.length === 0) {
      // Return empty data for 6 timeframes
      return {
        heatmapData: [
          new Array(7).fill(0), // 12 AM
          new Array(7).fill(0), // 4 AM
          new Array(7).fill(0), // 8 AM
          new Array(7).fill(0), // 12 PM
          new Array(7).fill(0), // 4 PM
          new Array(7).fill(0), // 8 PM
        ],
        yLabels: ["12 AM", "4 AM", "8 AM", "12 PM", "4 PM", "8 PM"],
      };
    }

    // Define the 6 fixed timeframes
    const timeframes = [0, 4, 8, 12, 16, 20]; // 12 AM, 4 AM, 8 AM, 12 PM, 4 PM, 8 PM
    const labels = ["12 AM", "4 AM", "8 AM", "12 PM", "4 PM", "8 PM"];

    // Initialize 2D array for the 6 timeframes x 7 days
    const mappedData = timeframes.map(() => new Array(7).fill(0));

    // Helper function to find closest timeframe
    const findClosestTimeframe = (hour) => {
      let closest = 0;
      let minDiff = Math.abs(hour - timeframes[0]);
      
      for (let i = 1; i < timeframes.length; i++) {
        const diff = Math.abs(hour - timeframes[i]);
        if (diff < minDiff) {
          minDiff = diff;
          closest = i;
        }
      }
      
      return closest;
    };

    // Aggregate spending by day of week and map to closest timeframe
    transactions.forEach((tx) => {
      const date = new Date(tx.date || tx.posted_at || tx.created_at);
      if (Number.isNaN(date.getTime())) return;

      const dayOfWeek = date.getDay(); // 0 = Sunday, 6 = Saturday
      const hour = date.getHours(); // 0-23
      const amount = Math.abs(Number(tx.amount || 0));
      
      // Find closest timeframe
      const closestIdx = findClosestTimeframe(hour);
      mappedData[closestIdx][dayOfWeek] += amount;
    });

    return {
      heatmapData: mappedData,
      yLabels: labels,
    };
  }, [transactions]);

  const maxValue = useMemo(() => {
    if (heatmapData.length === 0) return 1;
    return Math.max(...heatmapData.flat(), 1);
  }, [heatmapData]);

  return (
    <Card className="bg-white/90 border-purple-100 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-slate-900">
          Spending Heat Map
        </CardTitle>
        <p className="mt-1 text-xs text-slate-500">
          Spending patterns by day of week and hour.
        </p>
      </CardHeader>
      <CardContent className="pt-4">
        {heatmapData.flat().every(v => v === 0) ? (
          <div className="flex h-64 items-center justify-center text-xs text-slate-400">
            No spending data available yet.
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {/* Heatmap Grid */}
            <div className="overflow-x-auto">
              <div className="min-w-max">
                {/* Day labels row */}
                <div className="flex gap-3 mb-3 ml-12">
                  {xLabels.map((day) => (
                    <div key={day} className="w-12 text-center text-xs font-semibold text-slate-600">
                      {day}
                    </div>
                  ))}
                </div>
                
                {/* Heatmap rows */}
                {heatmapData.map((row, hourIdx) => (
                  <div key={hourIdx} className="flex items-center gap-3 mb-2">
                    {/* Hour label */}
                    <div className="w-10 text-right text-xs font-semibold text-slate-600">
                      {yLabels[hourIdx]}
                    </div>
                    
                    {/* Cells */}
                    <div className="flex gap-3">
                      {row.map((value, dayIdx) => {
                        const intensity = value / maxValue;
                        const bgColor = `rgba(168, 85, 247, ${Math.max(0.15, intensity)})`;
                        
                        return (
                          <div
                            key={`${hourIdx}-${dayIdx}`}
                            className="rounded-lg cursor-pointer transition-all hover:shadow-md"
                            style={{
                              width: '48px',
                              height: '32px',
                              backgroundColor: bgColor,
                              border: '1px solid rgba(168, 85, 247, 0.2)',
                            }}
                            title={`${yLabels[hourIdx]} on ${xLabels[dayIdx]}: $${value.toLocaleString()}`}
                          />
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Legend */}
            <div className="mt-4 pt-4 border-t border-slate-200">
              <p className="text-xs font-medium text-slate-600 mb-2">Legend:</p>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Light</span>
                <div className="flex gap-1">
                  {[0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map((intensity, i) => (
                    <div
                      key={i}
                      className="rounded"
                      style={{
                        width: '16px',
                        height: '16px',
                        backgroundColor: `rgba(168, 85, 247, ${intensity})`,
                        border: '1px solid rgba(168, 85, 247, 0.3)',
                      }}
                    />
                  ))}
                </div>
                <span className="text-xs text-slate-500">Dark (higher spending)</span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default function AnalyticsV2() {
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [forecast, setForecast] = useState(null);
  const [spending, setSpending] = useState(null);
  const [netWorth, setNetWorth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [period, setPeriod] = useState("monthly");

  const { bills } = useBills({}, isAuthenticated);
  const { goals } = useGoals({}, isAuthenticated);
  const { transactions } = useTransactions({ limit: 500 }, isAuthenticated);
  const { receipts } = useReceipts({}, isAuthenticated);

  useEffect(() => {
    if (!isAuthenticated || authLoading) return;

    let canceled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const [forecastRes, spendingRes, netWorthRes] = await Promise.all([
          CashFlowService.getForecast({ period: "monthly" }),
          AnalyticsService.getSpendingAnalytics({ period }),
          AnalyticsService.getNetWorth({ period }),
        ]);

        if (canceled) return;
        setForecast(forecastRes?.data || null);
        setSpending(spendingRes?.data?.data || spendingRes?.data || null);
        setNetWorth(netWorthRes?.data?.data || netWorthRes?.data || null);
      } catch (err) {
        if (canceled) return;
        console.error("AnalyticsV2: error loading analytics", err);
        setError("Unable to load analytics from the server.");
      } finally {
        if (!canceled) setLoading(false);
      }
    };

    load();

    return () => {
      canceled = true;
    };
  }, [isAuthenticated, authLoading, period]);

  const transactionsForScatter = useMemo(() => {
    const fromReceipts = (receipts || []).map((receipt) => ({
      id: `receipt_${receipt.id || receipt._id}`,
      amount: -(Math.abs(typeof receipt.amount === "string" ? parseFloat(receipt.amount) : receipt.amount || 0)),
      date: receipt.date || receipt.uploadDate || receipt.createdAt,
      category: receipt.category || "Other",
      merchant: receipt.vendorName || receipt.merchant || "Receipt",
    }));
    return [...(transactions || []), ...fromReceipts];
  }, [transactions, receipts]);

  if (!isAuthenticated && !authLoading) {
    return (
      <PageWrapper title="Analytics">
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
    <PageWrapper title="Analytics" contentClassName="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Analytics</h1>
          <p className="mt-1 text-sm text-slate-600">
            Holistic view of your financial health, spending clusters, and behavioral patterns.
          </p>
        </div>
      </div>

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
          <HealthSummaryCard forecast={forecast} netWorth={netWorth} />

           <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
             <VoronoiSpendCard spending={spending?.categories || spending?.data || spending} transactions={transactionsForScatter} />
             <ScatterInsightsCard transactions={transactionsForScatter} />
           </div>
        </>
      )}
    </PageWrapper>
  );
}


