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
  ZAxis,
} from "recharts";
import { Chart, ChartTooltip, ChartTooltipContent } from "../components/ui/scatter-chart";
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

  // Create normalized values for 6 radial bars (0-100 scale)
  const radialData = useMemo(() => {
    // Normalize each metric to 0-100 scale based on reasonable ranges
    const normalizeValue = (value, max) => Math.min(100, Math.max(0, (value / max) * 100));
    
    return [
      { 
        name: "Cash Flow", 
        value: normalizeValue(Math.abs(netCashFlow), Math.max(Math.abs(totalIncome), 1000)), 
        fill: "#a855f7" 
      },
      { 
        name: "Risk", 
        value: normalizeValue(Math.abs(totalExpenses), Math.max(Math.abs(totalIncome), 1000)), 
        fill: "#64748b" 
      },
      { 
        name: "Goals", 
        value: normalizeValue(runwayDays, 90), 
        fill: "#8b5cf6" 
      },
      { 
        name: "Discipline", 
        value: normalizeValue(Math.abs(currentNetWorth), Math.max(Math.abs(currentNetWorth), 10000)), 
        fill: "#94a3b8" 
      },
      { 
        name: "Velocity", 
        value: normalizeValue(totalIncome, Math.max(totalIncome, 5000)), 
        fill: "#c084fc" 
      },
      { 
        name: "Stability", 
        value: runwayDays > 0 ? normalizeValue(runwayDays, 90) : 0, 
        fill: "#e2e8f0" 
      },
    ];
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
                  innerRadius="60%"
                  outerRadius="95%"
                  barSize={6}
                  data={radialData}
                  startAngle={90}
                  endAngle={-270}
                >
                  <RadialBar
                    minAngle={5}
                    background={{ fill: 'rgba(0,0,0,0.05)' }}
                    clockWise
                    dataKey="value"
                    cornerRadius={999}
                  />
                </RadialBarChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[6px] font-medium tracking-[0.08em] text-slate-500 uppercase">
                  Financial Health
                </span>
                <span className="mt-0.5 text-3xl font-black text-purple-600">{score}</span>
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
                    {/* LEFT SIDE - Cash Flow (Top Left) - Forward */}
                    <div className="absolute -top-1 left-20 z-50 scale-125 border-2 rounded-full w-12 h-12 flex items-center justify-center text-[8px] font-semibold text-slate-700 shadow-2xl" style={{ backgroundColor: cashFlowColor.bg, borderColor: cashFlowColor.border }}>
                      Cash Flow
                    </div>
                    {/* LEFT SIDE - Discipline (Middle Left) - Back */}
                    <div className="absolute top-1/2 left-10 z-0 scale-85 transform -translate-y-1/2 border-2 rounded-full w-12 h-12 flex items-center justify-center text-[8px] font-semibold text-slate-700 shadow-md" style={{ backgroundColor: disciplineColor.bg, borderColor: disciplineColor.border }}>
                      Discipline
                    </div>
                    {/* LEFT SIDE - Velocity (Bottom Left) - Forward */}
                    <div className="absolute -bottom-1 left-20 z-50 scale-125 border-2 rounded-full w-12 h-12 flex items-center justify-center text-[8px] font-semibold text-slate-700 shadow-2xl" style={{ backgroundColor: velocityColor.bg, borderColor: velocityColor.border }}>
                      Velocity
                    </div>

                    {/* RIGHT SIDE - Risk (Top Right) - Forward */}
                    <div className="absolute -top-1 z-50 scale-125 border-2 rounded-full w-12 h-12 flex items-center justify-center text-[8px] font-semibold text-slate-700 shadow-2xl" style={{ backgroundColor: riskColor.bg, borderColor: riskColor.border, left: '320px' }}>
                      Risk
                    </div>
                    {/* RIGHT SIDE - Goals (Middle Right) - Back */}
                    <div className="absolute top-1/2 z-0 scale-85 transform -translate-y-1/2 border-2 rounded-full w-12 h-12 flex items-center justify-center text-[8px] font-semibold text-slate-700 shadow-md" style={{ backgroundColor: goalsColor.bg, borderColor: goalsColor.border, left: '355px' }}>
                      Goals
                    </div>
                    {/* RIGHT SIDE - Stability (Bottom Right) - Forward */}
                    <div className="absolute -bottom-1 z-50 scale-125 border-2 rounded-full w-12 h-12 flex items-center justify-center text-[8px] font-semibold text-slate-700 shadow-2xl" style={{ backgroundColor: stabilityColor.bg, borderColor: stabilityColor.border, left: '320px' }}>
                      Stability
                    </div>
                  </>
                );
              })()}
            </div>
          </div>

           {/* Right: KPI Cards with Sparklines - Fixed position, moved left */}
           <div className="grid grid-cols-5 gap-2 flex-shrink-0 w-auto -ml-6">
             {/* Net Cash Flow */}
             <div className="rounded-lg bg-white/80 p-1 shadow-sm flex flex-col h-full relative overflow-hidden">
               {/* Glass background */}
               <div className="absolute inset-0 bg-gradient-to-b from-purple-400/70 via-purple-300/60 to-white/90 rounded-lg pointer-events-none" />
               <div className="absolute inset-0 bg-gradient-to-b from-purple-500/60 via-transparent to-transparent rounded-lg pointer-events-none" />
               <div className="absolute inset-0 bg-gradient-to-t from-purple-300/50 via-transparent to-transparent rounded-lg pointer-events-none" />
               <div className="absolute inset-0 bg-white/70 backdrop-blur-xl rounded-lg border border-purple-300/40 shadow-[0_14px_30px_rgba(88,28,135,0.18)] pointer-events-none" />
               <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/5 rounded-lg pointer-events-none" />

               <div className="relative z-10 flex flex-col h-full">
                 <div className="text-[15px] font-bold text-slate-900 mb-1.5">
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
                           <stop offset="0%" stopColor="#a855f7" stopOpacity={0.5} />
                           <stop offset="100%" stopColor="#a855f7" stopOpacity={0} />
                         </linearGradient>
                       </defs>
                     </AreaChart>
                   </ResponsiveContainer>
                 </div>
               </div>
             </div>

             {/* Burn Rate */}
             <div className="rounded-lg bg-white/80 p-1 shadow-sm flex flex-col h-full relative overflow-hidden">
               {/* Glass background */}
               <div className="absolute inset-0 bg-gradient-to-b from-purple-400/70 via-purple-300/60 to-white/90 rounded-lg pointer-events-none" />
               <div className="absolute inset-0 bg-gradient-to-b from-purple-500/60 via-transparent to-transparent rounded-lg pointer-events-none" />
               <div className="absolute inset-0 bg-gradient-to-t from-purple-300/50 via-transparent to-transparent rounded-lg pointer-events-none" />
               <div className="absolute inset-0 bg-white/70 backdrop-blur-xl rounded-lg border border-purple-300/40 shadow-[0_14px_30px_rgba(88,28,135,0.18)] pointer-events-none" />
               <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/5 rounded-lg pointer-events-none" />

               <div className="relative z-10 flex flex-col h-full">
                 <div className="text-[15px] font-bold text-slate-900 mb-1.5">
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
                           <stop offset="0%" stopColor="#a855f7" stopOpacity={0.5} />
                           <stop offset="100%" stopColor="#a855f7" stopOpacity={0} />
                         </linearGradient>
                       </defs>
                     </AreaChart>
                   </ResponsiveContainer>
                 </div>
               </div>
             </div>

             {/* Savings Rate */}
             <div className="rounded-lg bg-white/80 p-1 shadow-sm flex flex-col h-full relative overflow-hidden">
               {/* Glass background */}
               <div className="absolute inset-0 bg-gradient-to-b from-purple-400/70 via-purple-300/60 to-white/90 rounded-lg pointer-events-none" />
               <div className="absolute inset-0 bg-gradient-to-b from-purple-500/60 via-transparent to-transparent rounded-lg pointer-events-none" />
               <div className="absolute inset-0 bg-gradient-to-t from-purple-300/50 via-transparent to-transparent rounded-lg pointer-events-none" />
               <div className="absolute inset-0 bg-white/70 backdrop-blur-xl rounded-lg border border-purple-300/40 shadow-[0_14px_30px_rgba(88,28,135,0.18)] pointer-events-none" />
               <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/5 rounded-lg pointer-events-none" />

               <div className="relative z-10 flex flex-col h-full">
                 <div className="text-[15px] font-bold text-slate-900 mb-1.5">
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
                           <stop offset="0%" stopColor="#a855f7" stopOpacity={0.5} />
                           <stop offset="100%" stopColor="#a855f7" stopOpacity={0} />
                         </linearGradient>
                       </defs>
                     </AreaChart>
                   </ResponsiveContainer>
                 </div>
               </div>
             </div>

             {/* Fixed/Variable */}
             <div className="rounded-lg bg-white/80 p-1 shadow-sm flex flex-col h-full relative overflow-hidden">
               {/* Glass background */}
               <div className="absolute inset-0 bg-gradient-to-b from-purple-400/70 via-purple-300/60 to-white/90 rounded-lg pointer-events-none" />
               <div className="absolute inset-0 bg-gradient-to-b from-purple-500/60 via-transparent to-transparent rounded-lg pointer-events-none" />
               <div className="absolute inset-0 bg-gradient-to-t from-purple-300/50 via-transparent to-transparent rounded-lg pointer-events-none" />
               <div className="absolute inset-0 bg-white/70 backdrop-blur-xl rounded-lg border border-purple-300/40 shadow-[0_14px_30px_rgba(88,28,135,0.18)] pointer-events-none" />
               <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/5 rounded-lg pointer-events-none" />

               <div className="relative z-10 flex flex-col h-full">
                 <div className="text-[15px] font-bold text-slate-900 mb-1.5">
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
                           <stop offset="0%" stopColor="#a855f7" stopOpacity={0.5} />
                           <stop offset="100%" stopColor="#a855f7" stopOpacity={0} />
                         </linearGradient>
                       </defs>
                     </AreaChart>
                   </ResponsiveContainer>
                 </div>
               </div>
             </div>

             {/* Subscription Load */}
             <div className="rounded-lg bg-white/80 p-1 shadow-sm flex flex-col h-full relative overflow-hidden">
               {/* Glass background */}
               <div className="absolute inset-0 bg-gradient-to-b from-purple-400/70 via-purple-300/60 to-white/90 rounded-lg pointer-events-none" />
               <div className="absolute inset-0 bg-gradient-to-b from-purple-500/60 via-transparent to-transparent rounded-lg pointer-events-none" />
               <div className="absolute inset-0 bg-gradient-to-t from-purple-300/50 via-transparent to-transparent rounded-lg pointer-events-none" />
               <div className="absolute inset-0 bg-white/70 backdrop-blur-xl rounded-lg border border-purple-300/40 shadow-[0_14px_30px_rgba(88,28,135,0.18)] pointer-events-none" />
               <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/5 rounded-lg pointer-events-none" />

               <div className="relative z-10 flex flex-col h-full">
                 <div className="text-[15px] font-bold text-slate-900 mb-1.5">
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
                           <stop offset="0%" stopColor="#a855f7" stopOpacity={0.5} />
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
    </div>
  );
};

const VoronoiSpendCard = ({ spending, transactions }) => {
  const [voronoiData, setVoronoiData] = useState([]);
  const [hoveredCell, setHoveredCell] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  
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
    <div className="relative rounded-2xl overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-2xl pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
      <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-purple-300/50 shadow-[0_18px_45px_rgba(147,51,234,0.25)] pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />

      <Card className="relative z-10 bg-transparent border-0 shadow-none rounded-2xl">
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
          <div className="relative">
            <svg 
              width={700} 
              height={300} 
              viewBox="0 0 700 300" 
              className="w-full h-full"
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setTooltipPos({
                  x: e.clientX - rect.left,
                  y: e.clientY - rect.top,
                });
              }}
              onMouseLeave={() => setHoveredCell(null)}
            >
              {/* Render Voronoi cells */}
              {voronoiData.map((cell, i) => (
                <g key={`cell-${i}`}>
                  <path
                    d={cell.path}
                    fill={getColorFromIntensity(cell.intensity)}
                    stroke="white"
                    strokeWidth="2"
                    opacity={hoveredCell === i ? 1 : 0.9}
                    onMouseEnter={() => setHoveredCell(i)}
                    onMouseLeave={() => setHoveredCell(null)}
                    style={{ cursor: 'pointer' }}
                  />
                </g>
              ))}
            </svg>
            
            {/* Tooltip */}
            {hoveredCell !== null && voronoiData[hoveredCell] && (
              <div
                className="absolute z-10 bg-white border border-slate-200 rounded-lg p-3 shadow-lg pointer-events-none"
                style={{
                  left: `${tooltipPos.x + 10}px`,
                  top: `${tooltipPos.y - 10}px`,
                  transform: 'translateY(-100%)',
                }}
              >
                <p className="font-semibold text-slate-900 text-sm mb-1">
                  {voronoiData[hoveredCell].name}
                </p>
                <p className="text-xs text-slate-600">
                  Amount: ${voronoiData[hoveredCell].amount.toLocaleString()}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Transactions: {categoryData.find(c => c.name === voronoiData[hoveredCell].name)?.count || 0}
                </p>
              </div>
            )}
          </div>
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
    </div>
  );
};

const ScatterInsightsCard = ({ transactions }) => {
  const [viewMode, setViewMode] = useState('scatter'); // Default to scatter
  const xLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const allYLabels = ['12a', '1a', '2a', '3a', '4a', '5a', '6a', '7a', '8a', '9a', '10a', '11a', '12p', '1p', '2p', '3p', '4p', '5p', '6p', '7p', '8p', '9p', '10p', '11p'];

  // Prepare scatter chart data from transactions
  const scatterData = useMemo(() => {
    if (!Array.isArray(transactions) || transactions.length === 0) {
      return [];
    }

    return transactions.map((tx) => {
      const date = new Date(tx.date || tx.posted_at || tx.created_at);
      const amount = Math.abs(Number(tx.amount || 0));
      
      // Calculate days since transaction (for X-axis - recency)
      const daysSince = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
      
      // Calculate long-term value score (for Y-axis)
      // Based on amount and category importance
      const category = tx.category || tx.merchant_name || 'Other';
      const baseValue = amount;
      // Simple heuristic: larger amounts and recent transactions have higher value
      const valueScore = baseValue * (1 / (1 + daysSince * 0.1));
      
      return {
        x: daysSince,
        y: valueScore,
        z: amount,
        amount: amount,
        date: date.toLocaleDateString(),
        category: category,
        merchant: tx.merchant_name || tx.description || 'Unknown',
      };
    }).filter(item => !isNaN(item.x) && !isNaN(item.y) && item.x >= 0);
  }, [transactions]);

  const chartConfig = {
    transactions: {
      label: "Transactions",
      color: "#a855f7",
    },
  };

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

  const hasData = scatterData.length > 0 || !heatmapData.flat().every(v => v === 0);

  return (
    <div className="relative rounded-2xl overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-2xl pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
      <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-purple-300/50 shadow-[0_18px_45px_rgba(147,51,234,0.25)] pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />

      <Card className="relative z-10 bg-transparent border-0 shadow-none rounded-2xl">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold text-slate-900">
              {viewMode === 'scatter' ? 'Scatter Diagram' : 'Heat Map'}
            </CardTitle>
            <p className="mt-1 text-xs text-slate-500">
              {viewMode === 'scatter' 
                ? 'Days since Transaction vs. Long-term Values' 
                : 'Spending patterns by day of week and hour'}
            </p>
          </div>
          {/* Modern Toggle Switch */}
          <div className="relative inline-flex items-center bg-slate-100 rounded-lg p-1">
            {/* Sliding Background Indicator */}
            <span
              className={`absolute h-[calc(100%-8px)] bg-purple-600 rounded-md shadow-sm transition-all duration-300 ease-in-out ${
                viewMode === 'scatter' ? 'left-1 w-[calc(50%-4px)]' : 'left-[calc(50%+2px)] w-[calc(50%-4px)]'
              }`}
            />
            <button
              onClick={() => setViewMode('scatter')}
              className={`relative px-4 py-1.5 text-xs font-medium rounded-md transition-colors duration-300 ease-in-out z-10 ${
                viewMode === 'scatter'
                  ? 'text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Scatter
            </button>
            <button
              onClick={() => setViewMode('heatmap')}
              className={`relative px-4 py-1.5 text-xs font-medium rounded-md transition-colors duration-300 ease-in-out z-10 ${
                viewMode === 'heatmap'
                  ? 'text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Heat Map
            </button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        {!hasData ? (
          <div className="flex h-64 items-center justify-center text-xs text-slate-400">
            No transaction data available yet.
          </div>
        ) : viewMode === 'scatter' ? (
          // Scatter Chart View
          <div className="w-full min-h-[400px] h-[450px]">
            <Chart config={chartConfig} className="w-full !aspect-auto h-full">
              <ScatterChart
                margin={{ top: 30, right: 30, bottom: 50, left: 60 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  type="number"
                  dataKey="x"
                  name="Days Since"
                  unit=" days"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#64748b', fontSize: 12, dy: 10 }}
                  label={{ value: 'Days since Transaction', position: 'insideBottom', offset: -40, style: { fill: '#64748b', fontSize: 12 } }}
                  domain={['dataMin', 'dataMax']}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name="Long-term Values"
                  unit=" $"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#64748b', fontSize: 12, dx: -10 }}
                  tickFormatter={(value) => value.toFixed(2)}
                  label={{ value: 'Long-term Values', angle: -90, position: 'insideLeft', offset: -45, style: { fill: '#64748b', fontSize: 12 } }}
                  domain={['dataMin', 'dataMax']}
                />
                <ZAxis type="number" dataKey="z" range={[60, 500]} name="Amount" unit=" $" />
                <ChartTooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-lg">
                          <p className="font-semibold text-slate-900 mb-1">{data.merchant}</p>
                          <p className="text-xs text-slate-600 mb-1">Category: {data.category}</p>
                          <p className="text-xs text-slate-600 mb-1">Date: {data.date}</p>
                          <p className="text-xs font-medium text-slate-900">Amount: ${data.amount.toLocaleString()}</p>
                          <p className="text-xs text-slate-500 mt-1">Days Since: {data.x} days</p>
                          <p className="text-xs text-slate-500">Value Score: ${Math.round(data.y).toLocaleString()}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Scatter
                  data={scatterData}
                  fill="#a855f7"
                  fillOpacity={0.6}
                  stroke="#a855f7"
                  strokeWidth={1.5}
                />
              </ScatterChart>
            </Chart>
          </div>
        ) : (
          // Heatmap View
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
    </div>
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


