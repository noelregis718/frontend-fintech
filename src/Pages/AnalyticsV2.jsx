import React, { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Legend,
  ScatterChart,
  Scatter,
  ZAxis,
  Treemap,
  LabelList,
  AreaChart,
  Area,
  Label,
  ReferenceLine,
  ComposedChart,
} from "recharts";
import { useNavigate } from "react-router-dom";
import { Chart, ChartTooltip, ChartTooltipContent } from "../components/ui/scatter-chart";
import * as d3 from "d3";
import { Delaunay } from "d3-delaunay";
import { ParentSize } from '@visx/responsive';
import { TreemapChart } from "../components/ui/treemap-chart";
import { isCreditTransaction } from "../utils/transactionClassification";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../components/ui/dialog";
import { useAuth } from "../services/auth/AuthContext";
import { useBills } from "../hooks/useBills";
import { useGoals } from "../hooks/useGoals";
import { useFinancialDataContext } from "../contexts/FinancialDataContext";
import PageWrapper from "../components/layout/PageWrapper";
import "jspdf-autotable";
import { AnalyticsService } from "../services/api/analyticsService";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowUpRight,
  ArrowDownRight,
  Target,
  Zap,
  ShieldCheck,
  Wallet,
  Clock,
  CheckCircle2,
  Lock,
  AlertCircle,
  Loader2,
  TrendingUp,
  PieChart as PieChartIcon,
  BarChart3,
  Calendar,
  FileDown,
  Store,
  RotateCcw,
  FileText,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  X,
  Lightbulb
} from "lucide-react";
import { format } from "date-fns";
import DatePicker from "../components/ui/datePicker";
import jsPDF from "jspdf";

const formatCurrency = (value) => {
  if (value === null || value === undefined) return "$0";
  const num = Number(value) || 0;
  const sign = num < 0 ? "-" : "";
  return `${sign}$${Math.abs(num).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const formatCurrencyFull = (value) => {
  if (value === null || value === undefined) return "$0";
  const num = Number(value) || 0;
  const sign = num < 0 ? "-" : "";
  return `${sign}$${Math.abs(num).toLocaleString()}`;
};

// --- Financial Health Score Components ---

const FinancialHealthScoreHub = ({ score, healthLevel, drivers = [] }) => {
  const size = 280;
  const center = size / 2;
  const radius = 115; // Balanced radius
  const strokeWidth = 28; // Unified, sleek thickness
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="flex flex-col items-center h-full relative">
      {/* Top Gauge Section - Floating with Overlap */}
      <div className="relative z-20 flex flex-col items-center">
        {/* Background Decorative Circle (Tighter fit) */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[52%] w-[290px] h-[290px] rounded-full border border-slate-200 bg-white shadow-[0_10px_40px_rgba(0,0,0,0.04)] z-0" />

        <div className="relative z-10" style={{ width: size, height: size }}>
          {/* Arc Gauge SVG */}
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible">
            <defs>
              <linearGradient id="blueGaugeGradient" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#60a5fa" />
                <stop offset="100%" stopColor="#2563eb" />
              </linearGradient>
              <filter id="gaugeGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>

            {/* Background Track Circle */}
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="#F1F5F9"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
            />

            {/* Progress Bar Circle */}
            <motion.circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="url(#blueGaugeGradient)"
              strokeWidth={strokeWidth}
              initial={{ pathLength: 0 }}
              animate={{ pathLength: score / 100 }}
              transition={{ duration: 2, ease: "easeOut" }}
              strokeLinecap="round"
              filter="url(#gaugeGlow)"
              style={{ rotate: "-90deg", transformOrigin: "center" }}
            />
          </svg>

          {/* Center Display */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <p className="text-[11px] font-black text-slate-500 uppercase tracking-widest mb-1.5 leading-tight">
              FINANCIAL HEALTH<br />SCORE
            </p>
            <span className="text-[76px] font-black text-[#1e293b] leading-none mb-1.5">
              {score}
            </span>
            <div
              className="px-5 py-1 rounded-md text-[11px] font-black uppercase tracking-widest shadow-sm inline-block"
              style={{ backgroundColor: "#eef2ff", color: "#2563eb" }}
            >
              {healthLevel}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Content Card - Immersed by 25% (approx 70px) */}
      <Card className="border-0 shadow-xl bg-white rounded-2xl overflow-hidden w-full -mt-[70px] z-10">
        <CardContent className="pt-24 pb-6 px-6 flex flex-col items-center">
          <div className="w-full text-left -mt-4">
            <h3 className="text-[24px] font-extrabold text-[#111827] leading-tight mb-1">
              What's driving your score
            </h3>

            <div className="space-y-1.5 mb-0">
              {drivers && drivers.length > 0 ? (
                drivers.map((driver, index) => (
                  <div key={index} className="flex items-center gap-5">
                    <span
                      className={`text-[26px] font-black w-6 flex justify-center ${driver.type === 'positive' ? 'text-[#10b981]' : 'text-[#f43f5e]'
                        }`}
                    >
                      {driver.type === 'positive' ? '+' : '-'}
                    </span>
                    <span className="text-[16px] font-bold text-[#374151]">
                      {driver.label}
                      {driver.detail && <span className={`font-black ml-1 ${driver.type === 'positive' ? 'text-[#10b981]' : 'text-[#ef4444]'}`}>{driver.detail}</span>}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-slate-400 text-sm">No significant drivers detected.</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

const KPITile = ({ title, value, subValue, icon: Icon, color, trend, iconBg, chartData, chartColor, isGlassy, className }) => {
  return (
    <div className={`relative p-3 rounded-xl group overflow-hidden transition-all duration-300 hover:translate-y-[-2px] hover:shadow-2xl flex items-center justify-between min-h-[85px] ${className || ''}`}
      style={{
        backgroundColor: isGlassy ? 'rgba(255, 255, 255, 0.45)' : 'rgba(255, 255, 255, 0.7)',
        backdropFilter: isGlassy ? 'blur(12px) saturate(120%)' : 'none',
        WebkitBackdropFilter: isGlassy ? 'blur(12px) saturate(120%)' : 'none',
        border: isGlassy ? '1.5px solid rgba(255, 255, 255, 0.6)' : '1px solid rgba(255, 255, 255, 0.4)',
        boxShadow: isGlassy ? '0 12px 40px 0 rgba(31, 38, 135, 0.12)' : '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)'
      }}>
      {/* Glossy Reflection Overlay */}
      {isGlassy && (
        <div className="absolute inset-0 bg-gradient-to-br from-white/30 via-transparent to-transparent pointer-events-none z-0" />
      )}

      {!isGlassy && (
        <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-white/20 to-transparent rounded-bl-full pointer-events-none" />
      )}

      <div className="relative z-10 flex-1 space-y-1">
        <div className="flex items-center gap-2">

          <h3 className="text-lg font-bold text-slate-900 tracking-tight">{title}</h3>
        </div>

        <div className="text-xl font-black text-slate-900 tracking-tight flex items-baseline gap-1.5">
          {value}
          {!!trend && (
            <span className={`flex items-center gap-0.5 text-[8px] font-bold px-1 py-0.5 rounded-full ${trend > 0 ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
              {trend > 0 ? <ArrowUpRight className="w-2 h-2" /> : <ArrowDownRight className="w-2 h-2" />}
              {Math.abs(trend)}%
            </span>
          )}
        </div>
        <div className="text-[9px] font-medium text-slate-400">{subValue}</div>
      </div>



      {/* Sparkline Chart on the Right - Standard for others */}
      {
        title !== "Wealth Velocity" && (
          <div className="relative w-28 h-12 overflow-hidden pointer-events-none opacity-80 mr-[-8px]">
            {chartData && chartData.length > 0 && (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id={`gradient-${title.replace(/\s+/g, '')}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={chartColor} stopOpacity={0.4} />
                      <stop offset="95%" stopColor={chartColor} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke={chartColor}
                    strokeWidth={2}
                    fillOpacity={1}
                    fill={`url(#gradient-${title.replace(/\s+/g, '')})`}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        )
      }
    </div >
  );
};

const SpendingPaceCard = ({ trend = 0, status = 'faster', daysRemaining = 7, onViewBreakdown }) => (
  <Card className="border-0 shadow-xl bg-white rounded-2xl p-5 pb-4 flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl cursor-pointer">
    <div className="flex items-center gap-2 mb-2">
      <span className="font-extrabold text-[16px] text-[#111827]">Spending Pace</span>
    </div>
    <div className="flex-1">
      <h3 className="text-[28px] font-bold leading-tight text-[#111827] mb-3">
        You're spending <span className="text-[#059669]">{trend}% {status}</span> than last month
      </h3>
      <p className="text-[14px] text-slate-500 font-medium mb-4">
        {daysRemaining} days until you exceed your budget
      </p>
      <div className="w-full bg-slate-100 h-[6px] rounded-full overflow-hidden">
        <div className="bg-[#059669] h-full w-[60%] opacity-60" />
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onViewBreakdown?.();
        }}
        className="mt-3 text-[15px] font-bold text-[#3730a3] flex items-center gap-1.5 hover:opacity-80 transition-opacity"
      >
        View Spending Breakdown <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  </Card>
);

const SavingsRateCard = ({ rate = 0 }) => (
  <Card className="border-0 shadow-xl bg-white rounded-2xl p-4 flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl cursor-pointer">
    <div className="mb-2">
      <span className="font-extrabold text-[17px] text-[#111827]">Savings Rate</span>
    </div>
    <div className="flex-1 space-y-1.5">
      <h3 className="text-[30px] font-black text-[#111827] leading-tight flex items-baseline gap-2">
        {rate}% <span className="text-[15px] font-medium text-slate-500">this month</span>
      </h3>
      <p className="text-[15px] text-slate-600 font-medium leading-tight">
        Most people with your income save <span className="font-bold text-[#111827]">8-12%</span>
      </p>
    </div>

  </Card>
);

const FocusCard = ({ type = 1, title = "This Week's Priority", data }) => {
  const navigate = useNavigate();

  const categoryFocus = data?.category_focus || {};
  const weeklyComparison = data?.weekly_comparison || {};

  const topCategory = {
    name: categoryFocus.category ? categoryFocus.category.charAt(0).toUpperCase() + categoryFocus.category.slice(1) : "Spending",
    pctChange: weeklyComparison.spending_change_percentage || 0,
    dollarChange: weeklyComparison.spending_change_amount || 0,
    subStatus: weeklyComparison.subscriptions_status || "No change"
  };

  const isPositive = topCategory.dollarChange > 0; // "Positive" here means spending INCREASED (bad mostly, but valid metric)
  const colorClass = isPositive ? "text-[#059669]" : "text-[#10b981]"; // Emerald for increase

  return (
    <Card className="border-0 shadow-xl bg-white rounded-2xl p-5 flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl cursor-pointer min-h-[200px]">
      <div className="flex items-center justify-between mb-4">
        <span className="font-extrabold text-[19px] text-[#111827]">{title}</span>
      </div>

      {type === 1 ? (
        <div className="flex flex-col h-full">
          <Button
            onClick={() => navigate('/goals', { state: { openAddGoal: true } })}
            className="w-full bg-[#eef2ff] hover:bg-[#e0e7ff] text-[#3730a3] border-0 font-extrabold rounded-xl h-12 text-[16px] shadow-sm transition-all mb-5"
          >
            Set Up Auto-Save
          </Button>

          <div className="w-1/3 h-1.5 bg-[#10b981] rounded-full mb-4"></div>

          <h4 className="text-[17px] font-medium text-[#4b5563] mb-3">This week <span className="text-slate-400">vs</span> last week</h4>

          <div className="flex items-start justify-between">
            <div className="w-1/2 pr-.4 space-y-0.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[16px] text-[#111827]">Spending.</span>
              </div>
              <div className="flex items-center justify-between">
                <span className={`${colorClass} font-bold text-[19px]`}>{isPositive ? '+' : ''} ${Math.abs(topCategory.dollarChange)}</span>
                <div className="flex items-center gap-0.5 text-[#111827] text-[15px] font-medium">
                  {/* Arrow logic depends on existing code in file or previously defined isPositive/pctChange */}
                  {topCategory.pctChange > 0 ? <ArrowUp className="w-3.5 h-3.5" /> : <ArrowDown className="w-3.5 h-3.5" />} {Math.abs(topCategory.pctChange)}%
                </div>
              </div>
            </div>
            <div className="space-y-0.5 text-right w-1/2">
              <div className="font-medium text-[16px] text-[#4b5563]">{topCategory.name}</div>
              <div className="font-medium text-[16px] text-[#4b5563]">{topCategory.subStatus}</div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Type 2 Content (unchanged or similar update if needed) */}
          <p className="text-[17px] font-medium leading-relaxed text-[#374151]">
            Your <span className="font-bold text-[#111827]">{categoryFocus.category || "dining spending"}</span> is up <span className="text-[#059669] font-bold">{categoryFocus.percentage_change || 30}%</span> compared to last week. Try to cut back by <span className="font-bold text-[#111827]">${categoryFocus.recommendation_amount || 35}</span> to stay on track.
          </p>
          <Button className="w-full bg-[#f1f5f9] hover:bg-[#e2e8f0] text-[#475569] border-0 font-extrabold rounded-2xl h-12 text-[17px] shadow-sm transition-all">
            {categoryFocus.action_label || "Review Expenses"}
          </Button>
        </div>
      )}
    </Card>
  );
};

const RefundsSnapshotCard = ({ amount = 0 }) => {
  const data = [
    { value: 10 }, { value: 25 }, { value: 18 }, { value: 30 }, { value: 25 }, { value: 40 }, { value: 35 }, { value: 50 }
  ];

  return (
    <Card className="border-0 shadow-xl bg-white rounded-2xl p-4 flex flex-row items-center justify-between min-h-[100px] relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl cursor-pointer">
      <div className="space-y-0.5 z-10">
        <h3 className="font-extrabold text-[17px] text-[#111827]">Refunds</h3>
        <p className="text-[30px] font-black text-[#111827] mb-0">${amount}</p>
        <p className="text-[14px] text-slate-400 font-medium">Recovered Funds</p>
      </div>
      <div className="w-32 h-16 opacity-80">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="refundsGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area
              type="monotone"
              dataKey="value"
              stroke="#6366f1"
              strokeWidth={2}
              fill="url(#refundsGradient)"
              isAnimationActive={true}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
};

// Map 0â€“1 ratio to heat color from green â†’ yellow â†’ red
const getHeatColor = (ratio) => {
  const t = Math.max(0, Math.min(1, ratio || 0));
  // 0 = green (120deg), 1 = red (0deg)
  const hue = 120 - 120 * t;
  return `hsl(${hue}, 80%, 45%)`;
};

// --- New Spending Breakdown Modal Component ---
const SpendingBreakdownDialog = ({ isOpen, onOpenChange, data }) => {
  const [hoveredCategory, setHoveredCategory] = useState(null);
  const [categoryHover, setCategoryHover] = useState(null);

  const total = useMemo(() => data.reduce((sum, item) => sum + (item.value || 0), 0), [data]);

  if (!data || data.length === 0) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-gray-900">Category Breakdown Details</DialogTitle>
          <DialogDescription className="text-sm text-gray-600">
            Visual breakdown of spending categories - Last 30 days
          </DialogDescription>
        </DialogHeader>
        <div className="mt-4">
          <div className="flex flex-col items-center">
            {/* Chart Section */}
            <div className="relative h-80 flex items-center justify-center mb-6 w-full">
              {/* Tooltip */}
              {categoryHover && (
                <div
                  className="absolute -mt-24 bg-white text-gray-900 text-sm px-3 py-2 rounded-md border border-gray-200 shadow-md z-10"
                  style={{ left: categoryHover.x, top: categoryHover.y }}
                >
                  <div className="font-semibold">{categoryHover.category}</div>
                  <div className="text-xs text-gray-600">${categoryHover.amount.toLocaleString()} • {categoryHover.percentage}%</div>
                </div>
              )}
              {(() => {
                if (!total || data.length === 0) {
                  return <div className="text-gray-500">No category data available</div>;
                }

                const categories = data.slice(0, 10);
                const radius = 100;
                const cx = 150;
                const cy = 150;
                let startAngle = 0;

                const colorPalette = [
                  '#ef4444', '#f97316', '#eab308', '#84cc16', '#22c55e', '#10b981', '#14b8a6', '#06b6d4',
                  '#0ea5e9', '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e',
                  '#f59e0b', '#f97316', '#fb923c', '#fb7185', '#f87171', '#ef4444', '#dc2626', '#b91c1c',
                  '#7c2d12', '#92400e', '#78350f', '#713f12', '#854d0e', '#a16207', '#ca8a04', '#eab308',
                  '#84cc16', '#65a30d', '#4d7c0f', '#365314', '#1e3a8a', '#1e40af', '#2563eb', '#3b82f6',
                  '#60a5fa', '#93c5fd', '#dbeafe', '#7c3aed', '#6d28d9', '#5b21b6', '#4c1d95', '#3730a3',
                  '#4338ca', '#6366f1', '#818cf8', '#a78bfa', '#c4b5fd', '#ddd6fe', '#ede9fe', '#f3e8ff',
                  '#0d9488', '#14b8a6', '#2dd4bf', '#5eead4', '#99f6e4', '#ccfbf1', '#cffafe', '#a5f3fc',
                  '#67e8f9', '#22d3ee', '#06b6d4', '#0891b2', '#0e7490', '#155e75', '#164e63', '#134e4a',
                  '#065f46', '#047857', '#059669', '#10b981', '#34d399', '#6ee7b7', '#a7f3d0', '#d1fae5',
                  '#374151', '#4b5563', '#6b7280', '#9ca3af', '#d1d5db', '#e5e7eb', '#f3f4f6', '#f9fafb'
                ];

                const arcData = categories.map((item, idx) => {
                  const value = item.value || 0;
                  const slice = value / total;
                  const angle = slice * Math.PI * 2;
                  const endAngle = startAngle + angle;

                  const midAngle = startAngle + angle / 2;
                  let labelRadius = radius + (angle > Math.PI / 6 ? 45 : 40);
                  let labelX = cx + labelRadius * Math.cos(midAngle);
                  let labelY = cy + labelRadius * Math.sin(midAngle);
                  const percentage = Math.round(slice * 100);

                  startAngle = endAngle;

                  return {
                    item,
                    idx,
                    value,
                    slice,
                    angle,
                    endAngle,
                    midAngle,
                    labelX,
                    labelY,
                    labelRadius,
                    percentage
                  };
                });

                const arcs = arcData.map((arc, idx) => {
                  let { labelY, labelX, percentage } = arc;

                  if (percentage <= 1 && labelX > cx) {
                    const labelsAbove = arcData.filter((a, i) =>
                      i < idx &&
                      a.percentage <= 1 &&
                      Math.abs(a.labelX - labelX) < 20 &&
                      a.labelY < labelY &&
                      a.labelX > cx
                    );
                    if (labelsAbove.length > 0) {
                      labelY += 8;
                    }
                  }

                  const x1 = cx + radius * Math.cos(arc.midAngle - arc.angle / 2);
                  const y1 = cy + radius * Math.sin(arc.midAngle - arc.angle / 2);
                  const x2 = cx + radius * Math.cos(arc.midAngle + arc.angle / 2);
                  const y2 = cy + radius * Math.sin(arc.midAngle + arc.angle / 2);
                  const largeArc = arc.angle > Math.PI ? 1 : 0;
                  const path = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;

                  const color = arc.item.color || colorPalette[idx % colorPalette.length];

                  return {
                    path,
                    color,
                    labelX,
                    labelY,
                    label: `${percentage}%`,
                    name: arc.item.name,
                    amount: arc.value,
                    percentage
                  };
                });

                return (
                  <svg width="100%" height="100%" viewBox="0 0 300 300" className="drop-shadow-sm">
                    {arcs.map((a, i) => (
                      <motion.g key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.1 }}>
                        <path
                          d={a.path}
                          fill={a.color}
                          stroke="#ffffff"
                          strokeWidth="2"
                          className="transition-opacity cursor-pointer"
                          opacity={hoveredCategory ? (hoveredCategory === a.name ? 1 : 0.45) : 1}
                          onMouseMove={(e) => {
                            const rect = e.currentTarget.ownerSVGElement.getBoundingClientRect();
                            const x = e.clientX - rect.left + 10;
                            const y = e.clientY - rect.top + 10;
                            setCategoryHover({ x, y, category: a.name || 'Category', amount: Math.round(a.amount || 0), percentage: a.percentage });
                            setHoveredCategory(a.name || null);
                          }}
                          onMouseLeave={() => { setCategoryHover(null); setHoveredCategory(null); }}
                        />
                        {a.label && a.percentage > 0 && (
                          <text
                            x={a.labelX}
                            y={a.labelY}
                            fontSize="11"
                            fontWeight="700"
                            textAnchor="middle"
                            fill={a.color}
                            className="drop-shadow-sm"
                            style={{
                              filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.1))',
                              pointerEvents: 'none'
                            }}
                          >
                            {a.label}
                          </text>
                        )}
                      </motion.g>
                    ))}

                    <circle cx={cx} cy={cy} r="40" fill="#ffffff" stroke="#e5e7eb" strokeWidth="2" />
                    <text x={cx} y={cy - 5} fontSize="14" fontWeight="bold" textAnchor="middle" fill="#374151">
                      Total
                    </text>
                    <text x={cx} y={cy + 15} fontSize="18" fontWeight="bold" textAnchor="middle" fill="#1f2937">
                      ${Math.round(total).toLocaleString()}
                    </text>
                  </svg>
                );
              })()}
            </div>

            {/* Category Details Below Chart */}
            <div className="w-full bg-white rounded-2xl p-6 shadow-xl border border-slate-200">
              <div className="space-y-4">
                {data
                  .slice()
                  .sort((a, b) => (b.value || 0) - (a.value || 0))
                  .map((item, idx) => {
                    const percentage = total > 0 ? Math.round(((item.value || 0) / total) * 100) : 0;
                    const colorPalette = [
                      '#ef4444', '#f97316', '#eab308', '#84cc16', '#22c55e', '#10b981', '#14b8a6', '#06b6d4',
                      '#0ea5e9', '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e',
                      '#f59e0b', '#f97316', '#fb923c', '#fb7185', '#f87171', '#ef4444', '#dc2626', '#b91c1c'
                    ];
                    const color = item.color || colorPalette[idx % colorPalette.length];

                    return (
                      <div
                        key={idx}
                        className={`flex items-center justify-between p-3 rounded-xl transition-all ${hoveredCategory === item.name
                          ? 'bg-white shadow-md scale-[1.02] z-10'
                          : 'hover:bg-white/50'
                          }`}
                        onMouseEnter={() => setHoveredCategory(item.name || null)}
                        onMouseLeave={() => setHoveredCategory(null)}
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div
                            className="w-3 h-3 rounded-full flex-shrink-0 shadow-sm"
                            style={{ backgroundColor: color }}
                          ></div>
                          <span className="text-sm font-bold text-slate-700 truncate">
                            {item.name || 'Other'}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 ml-4">
                          <span className="text-sm font-black text-slate-900">
                            ${Number(item.value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>


      </DialogContent>
    </Dialog>
  );
};

// Category Pie Chart Component
const CategoryPieChart = ({ data, onShowTrends }) => {
  if (!data || data.length === 0) {
    return (
      <div className="relative rounded-2xl h-full overflow-hidden border border-slate-200 shadow-xl bg-white flex items-center justify-center">
        <div className="text-sm text-slate-400">No category data available</div>
      </div>
    );
  }

  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="relative rounded-2xl h-full overflow-hidden border border-slate-200 shadow-xl bg-white">
      {/* 1. Vibrant Backdrop (Gradient Blobs) */}
      <div className="absolute -top-12 -right-12 w-48 h-48 bg-slate-50 rounded-full blur-3xl opacity-50 z-0" />
      <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-slate-50 rounded-full blur-3xl opacity-50 z-0" />

      {/* 2. Frosted Glass Texture (Noise/Sheen) */}

      <Card className="relative z-10 bg-transparent shadow-none border-0 h-full flex flex-col">
        <CardHeader className="pl-4 pr-6 pb-2 pt-6">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-lg font-bold text-slate-900 tracking-tight whitespace-nowrap">
                Category Analysis
              </CardTitle>

            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-6 px-2.5 rounded-full bg-white border-slate-200 hover:bg-white/90 text-slate-900 transition-all shadow-sm group mt-0.5 mr-[-12px]"
              onClick={() => onShowTrends?.(true)}
            >
              <span className="text-[9px] font-bold">Trends</span>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="px-2 pt-0 pb-6 flex-1 flex flex-col">
          {data.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-white/50">
              No category data available
            </div>
          ) : (
            <>
              <div className="flex items-center justify-center min-h-[250px]">
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart data={data} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                    <defs>
                      <filter id="pieDropShadow" x="-50%" y="-50%" width="200%" height="200%">
                        <feGaussianBlur in="SourceAlpha" stdDeviation="5" result="blur" />
                        <feOffset dx="0" dy="10" result="offsetblur" />
                        <feFlood floodColor="rgba(0,0,0,0.4)" result="color" />
                        <feComposite in="color" in2="offsetblur" operator="in" result="shadow" />
                        <feMerge>
                          <feMergeNode in="shadow" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>
                    <Pie
                      data={data}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      labelLine={false}
                      label={({ cx, cy, midAngle, innerRadius, outerRadius, percent, index }) => {
                        const RADIAN = Math.PI / 180;
                        const radius = outerRadius + 18;
                        const x = cx + radius * Math.cos(-midAngle * RADIAN);
                        const y = cy + radius * Math.sin(-midAngle * RADIAN);

                        return (
                          <text
                            x={x}
                            y={y}
                            fill={data[index].color}
                            textAnchor={x > cx ? "start" : "end"}
                            dominantBaseline="central"
                            className="text-[12px] font-black"
                          >
                            {`${(percent * 100).toFixed(0)}%`}
                          </text>
                        );
                      }}
                      fill="#8884d8"
                      dataKey="value"
                      filter="url(#pieDropShadow)"
                    >
                      {data.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip
                      offset={-10}
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          return (
                            <div className="bg-white !opacity-100 border border-slate-200 rounded-xl p-3 shadow-2xl transform -translate-y-full pointer-events-none relative z-[100]">
                              <div className="flex items-center gap-2 mb-1">
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: payload[0].payload.color }} />
                                <p className="text-[12px] font-black text-slate-900 uppercase tracking-tight">{payload[0].name}</p>
                              </div>
                              <p className="text-[14px] font-black text-slate-700 tracking-tighter pl-4">
                                {formatCurrency(payload[0].value)}
                              </p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>

                {/* Total text removed as requested */}
              </div>

              <div className="mt-4 mx-2 bg-slate-50 rounded-xl p-5 shadow-xl border border-slate-200">
                <div className="space-y-3.5">
                  {data.slice(0, 4).map((item, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <div className="w-2.5 h-2.5 rounded-full shadow-sm brightness-[0.85]" style={{ backgroundColor: item.color }} />
                      <span className="text-[12px] font-bold text-slate-700">{item.name}</span>
                      <span className="ml-auto text-sm font-black text-slate-900 tabular-nums">
                        {formatCurrency(item.value)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>


    </div>
  );
};

// Simple high-level category classifier for merchants/transactions
const getSimpleCategory = (tx) => {
  const rawCategory =
    tx.category ||
    tx.personal_finance_category?.primary ||
    tx.personal_finance_category?.detailed ||
    "";
  const rawMerchant =
    tx.merchantName ||
    tx.vendorName ||
    tx.name ||
    tx.merchant ||
    "";

  const text = `${rawCategory} ${rawMerchant}`.toLowerCase();

  // Income & refunds
  if (
    text.includes("salary") ||
    text.includes("payroll") ||
    text.includes("paycheck") ||
    text.includes("income") ||
    text.includes("refund") ||
    text.includes("rebate") ||
    text.includes("cashback") ||
    text.includes("interest income") ||
    text.includes("dividend")
  ) {
    return "Income & Refunds";
  }

  // Food & Drinks
  if (
    text.includes("food") ||
    text.includes("dining") ||
    text.includes("restaurant") ||
    text.includes("cafe") ||
    text.includes("coffee") ||
    text.includes("grocery") ||
    text.includes("supermarket") ||
    text.includes("burger") ||
    text.includes("pizza") ||
    text.includes("starbucks") ||
    text.includes("dunkin") ||
    text.includes("doordash") ||
    text.includes("uber eats") ||
    text.includes("grubhub")
  ) {
    return "Food & Drinks";
  }

  // Transport & travel
  if (
    text.includes("uber") ||
    text.includes("lyft") ||
    text.includes("taxi") ||
    text.includes("metro") ||
    text.includes("train") ||
    text.includes("bus") ||
    text.includes("fuel") ||
    text.includes("gas") ||
    text.includes("parking") ||
    text.includes("toll")
  ) {
    return "Transport";
  }

  // Housing, rent, stays
  if (
    text.includes("rent") ||
    text.includes("mortgage") ||
    text.includes("airbnb") ||
    text.includes("hotel") ||
    text.includes("booking") ||
    text.includes("stay")
  ) {
    return "Housing & Stay";
  }

  // Shopping & general retail
  if (
    text.includes("amazon") ||
    text.includes("walmart") ||
    text.includes("target") ||
    text.includes("shopping") ||
    text.includes("store")
  ) {
    return "Shopping";
  }

  // Health & wellness
  if (
    text.includes("gym") ||
    text.includes("fitness") ||
    text.includes("health") ||
    text.includes("clinic") ||
    text.includes("pharmacy") ||
    text.includes("doctor")
  ) {
    return "Health & Wellness";
  }

  // Technology & Software
  if (
    text.includes("technology") ||
    text.includes("software") ||
    text.includes("digital") ||
    text.includes("icloud") ||
    text.includes("google") ||
    text.includes("microsoft") ||
    text.includes("apple") ||
    text.includes("adobe") ||
    text.includes("github") ||
    text.includes("openai") ||
    text.includes("aws") ||
    text.includes("azure") ||
    text.includes("heroku") ||
    text.includes("tech")
  ) {
    return "Technology";
  }

  // Entertainment
  if (
    text.includes("netflix") ||
    text.includes("spotify") ||
    text.includes("prime video") ||
    text.includes("cinema") ||
    text.includes("movie")
  ) {
    return "Entertainment";
  }

  // Bills & utilities
  if (
    text.includes("internet") ||
    text.includes("broadband") ||
    text.includes("mobile") ||
    text.includes("phone") ||
    text.includes("electric") ||
    text.includes("water") ||
    text.includes("utility")
  ) {
    return "Bills & Utilities";
  }

  // Financial fees & charges
  if (
    text.includes("fee") ||
    text.includes("charge") ||
    text.includes("overdraft") ||
    text.includes("atm") ||
    text.includes("wire") ||
    text.includes("transfer") ||
    text.includes("bank") ||
    text.includes("interest charge")
  ) {
    return "Financial & Fees";
  }

  // Unclassified â€“ let treemap skip instead of showing a generic "Other"
  return null;
};

// Category â†’ Company/Place Spending Treemap Heatmap (TradingView-style)
const CategoryHeatmapTreemap = ({ transactions }) => {
  const { treemapData, grandTotal } = useMemo(() => {
    if (!transactions || transactions.length === 0) return { treemapData: null, grandTotal: 0 };

    const categoryBuckets = new Map();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    transactions.forEach((tx) => {
      const txDate = new Date(tx.date || tx.createdAt || tx.posted_at);
      if (txDate < thirtyDaysAgo) return;

      const rawAmount = Number(tx.amount || 0);
      const amount = Math.abs(rawAmount);
      // Skip positive amounts (credits/refunds/income) to only show spending/debits
      // Note: In this app's context, spending is usually positive and credits are negative.
      if (isCreditTransaction(tx)) return;
      if (amount <= 0) return;

      const simpleCategory = getSimpleCategory(tx) || "Uncategorized";
      const merchantKey = tx.merchant_name || tx.merchant || tx.name || tx.description || "Unknown";

      if (!categoryBuckets.has(simpleCategory)) {
        categoryBuckets.set(simpleCategory, new Map());
      }

      const bucket = categoryBuckets.get(simpleCategory);
      const current = bucket.get(merchantKey) || 0;
      bucket.set(merchantKey, current + amount);
    });

    let total = 0;
    const root = {
      name: "Total",
      children: Array.from(categoryBuckets.entries()).map(([catName, merchants]) => {
        const merchantsArray = Array.from(merchants.entries())
          .map(([name, value]) => ({ name, value, category: catName }))
          .sort((a, b) => b.value - a.value);

        const catTotal = merchantsArray.reduce((sum, m) => sum + m.value, 0);
        total += catTotal;

        return {
          name: catName,
          children: merchantsArray,
        };
      }),
    };

    return { treemapData: root, grandTotal: total };
  }, [transactions]);

  return (
    <div
      className="relative rounded-2xl overflow-hidden"
      style={{
        backgroundColor: "rgba(255, 255, 255, 0.5)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
        border: "1px solid rgba(255, 255, 255, 0.3)",
        boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)",
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

      <Card className="relative z-10 bg-transparent shadow-none border-0">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg font-bold text-gray-900">
              <BarChart3 className="w-5 h-5 text-gray-700" />
              Advanced Portfolio Spending Heatmap
            </CardTitle>
            <p className="text-xs text-slate-500 mt-1 uppercase font-bold tracking-wider opacity-60">
              Grouped by Category & Merchant
            </p>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">Total Period Spend</div>
            <div className="text-2xl font-black text-slate-900 leading-tight">
              ${Math.round(grandTotal).toLocaleString()}
            </div>
          </div>
        </CardHeader>
        <CardContent className="pb-6">
          {!treemapData || grandTotal === 0 ? (
            <div className="flex h-[450px] items-center justify-center text-sm text-gray-500">
              No recent spending data available for heatmap
            </div>
          ) : (
            <div className="h-[450px] w-full rounded-2xl overflow-hidden border border-slate-200/50 bg-slate-900/5 shadow-inner">
              <ParentSize>
                {({ width, height }) => (
                  <TreemapChart
                    width={width}
                    height={height}
                    data={treemapData}
                    totalSpending={grandTotal}
                  />
                )}
              </ParentSize>
            </div>
          )}

          <div className="mt-4 flex items-center justify-between text-[11px] font-bold uppercase tracking-widest text-slate-400 opacity-60 px-2">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-green-500" />
                <span>Lower Impact</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-red-500" />
                <span>Higher Impact</span>
              </div>
            </div>
            <span>Auto-scaled Proportions</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};




// Time Trend Line Chart Component (Modified for Modal use)
const TimeTrendLineChart = ({ transactions, isModal = false }) => {
  const [timeSpan, setTimeSpan] = useState(6); // Default to 6 months

  const trendData = useMemo(() => {
    if (!transactions || transactions.length === 0) return [];

    const monthlyMap = new Map();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - timeSpan);

    transactions.forEach((tx) => {
      const txDate = new Date(tx.date || tx.createdAt || tx.posted_at);
      if (txDate < startDate) return;

      // ONLY show debit transactions (spending)
      if (isCreditTransaction(tx)) return;

      const monthKey = format(txDate, "MMM yyyy");
      const amount = Math.abs(Number(tx.amount || 0));
      if (amount <= 0) return;

      const current = monthlyMap.get(monthKey) || 0;
      monthlyMap.set(monthKey, current + amount);
    });

    return Array.from(monthlyMap.entries())
      .map(([month, value]) => ({
        month,
        amount: Math.round(value),
      }))
      .sort((a, b) => new Date(a.month) - new Date(b.month));
  }, [transactions, timeSpan]);

  if (isModal) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-end px-2">
          <div className="flex bg-slate-100 p-1 rounded-xl shadow-inner border border-slate-200">
            {[
              { label: '3M', value: 3 },
              { label: '6M', value: 6 },
              { label: '1Y', value: 12 }
            ].map((span) => (
              <button
                key={span.value}
                onClick={() => setTimeSpan(span.value)}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${timeSpan === span.value
                  ? 'bg-white text-purple-600 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
                  }`}
              >
                {span.label}
              </button>
            ))}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={380}>
          <LineChart data={trendData} margin={{ top: 20, bottom: 80, left: 80, right: 30 }}>
            <defs>
              <linearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.1} />
                <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
            <XAxis
              dataKey="month"
              stroke="#94a3b8"
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1', strokeWidth: 1 }}
              tick={{ dy: 20 }}
            >
              <Label
                value="Timeline (Month)"
                offset={45}
                position="bottom"
                style={{ fill: '#64748b', fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}
              />
            </XAxis>
            <YAxis
              stroke="#94a3b8"
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1', strokeWidth: 1 }}
              tickFormatter={(value) => `$${value}`}
              tick={{ dx: -20 }}
            >
              <Label
                value="Spending Amount ($)"
                angle={-90}
                position="left"
                offset={50}
                style={{ textAnchor: 'middle', fill: '#64748b', fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}
              />
            </YAxis>
            <Tooltip
              formatter={(value) => formatCurrency(value)}
              contentStyle={{
                backgroundColor: "white",
                border: "none",
                borderRadius: "12px",
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1)"
              }}
            />
            <Line
              type="monotone"
              dataKey="amount"
              stroke="#8b5cf6"
              strokeWidth={4}
              dot={{ fill: "#8b5cf6", r: 4, strokeWidth: 2, stroke: "#fff" }}
              activeDot={{ r: 6, strokeWidth: 0 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div className="relative rounded-2xl h-full bg-white border border-slate-200 shadow-xl">

      <Card className="relative z-10 bg-transparent shadow-none border-0 h-full">
        <CardHeader className="p-6">
          <CardTitle className="text-xl font-bold text-slate-900 tracking-tight">
            Spending Trends
          </CardTitle>
          <p className="text-xs text-slate-500 font-medium">Historical cash flow patterns</p>
        </CardHeader>
        <CardContent className="p-6 pt-0">
          {trendData.length === 0 ? (
            <div className="flex h-80 items-center justify-center text-sm text-gray-500">
              No trend data available
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={380}>
              <LineChart data={trendData} margin={{ top: 10, bottom: 70, left: 80, right: 20 }}>
                <XAxis
                  dataKey="month"
                  stroke="#94a3b8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#cbd5e1', strokeWidth: 1 }}
                  tick={{ dy: 20 }}
                >
                  <Label
                    value="Timeline (Month)"
                    offset={40}
                    position="bottom"
                    style={{ fill: '#64748b', fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}
                  />
                </XAxis>
                <YAxis
                  stroke="#94a3b8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#cbd5e1', strokeWidth: 1 }}
                  tickFormatter={(value) => `$${value}`}
                  tick={{ dx: -20 }}
                >
                  <Label
                    value="Spending Amount"
                    angle={-90}
                    position="left"
                    offset={55}
                    style={{ textAnchor: 'middle', fill: '#64748b', fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}
                  />
                </YAxis>
                <Tooltip
                  formatter={(value) => formatCurrency(value)}
                  contentStyle={{
                    backgroundColor: "white",
                    border: "none",
                    borderRadius: "12px",
                    boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1)"
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="amount"
                  stroke="#8b5cf6"
                  strokeWidth={3}
                  dot={{ fill: "#8b5cf6", r: 4, strokeWidth: 2, stroke: "#fff" }}
                  activeDot={{ r: 6, strokeWidth: 0 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

// Spending Habits Component - Splitting into List and Detail
const SpendingHabitsContainer = ({ transactions, habitsData }) => {
  // Demo habits based on provided image
  const defaultHabits = [
    {
      id: "late_night",
      title: "Late-Night Food Delivery",
      icon: "🍔",
      count: 9,
      total: 342,
      trend: 48,
      timeframe: "Mostly between 9–11 PM",
      color: "bg-orange-100 text-orange-600",
      accent: "text-orange-500",
      impact: 27,
      peakRange: "9:00 PM - 11:30 PM"
    },
    {
      id: "coffee",
      title: "Morning Coffee Runs",
      icon: "☕",
      count: 15,
      total: 75,
      trend: "more than usual",
      timeframe: "Typically 7–8 AM",
      color: "bg-blue-100 text-blue-600",
      accent: "text-blue-500",
      impact: 8,
      peakRange: "7:15 AM - 8:45 AM"
    },
    {
      id: "weekend_rides",
      title: "Weekend Rideshares",
      icon: "🚗",
      count: 6,
      total: 180,
      trend: 60,
      timeframe: "Fri & Sat nights",
      color: "bg-indigo-100 text-indigo-600",
      accent: "text-indigo-500",
      impact: 15,
      peakRange: "10:00 PM - 1:30 AM"
    }
  ];

  const habits = useMemo(() => {
    const defaultColors = [
      { color: "bg-orange-100 text-orange-600", accent: "text-orange-500" },
      { color: "bg-blue-100 text-blue-600", accent: "text-blue-500" },
      { color: "bg-indigo-100 text-indigo-600", accent: "text-indigo-500" },
      { color: "bg-purple-100 text-purple-600", accent: "text-purple-500" },
      { color: "bg-emerald-100 text-emerald-600", accent: "text-emerald-500" },
      { color: "bg-rose-100 text-rose-600", accent: "text-rose-500" },
    ];

    return (habitsData || defaultHabits).map((h, i) => ({
      ...h,
      timeframe: h.timeframe || h.peakTime,
      // API returns trend as number, default has string/number mixed logic in component, but safety check is good
      // API returns percentageOfCategory, default uses impact
      impactValue: h.percentageOfCategory !== undefined ? h.percentageOfCategory : h.impact,
      dailyIntensity: h.dailyIntensity || null,
      color: h.color || defaultColors[i % defaultColors.length].color,
      accent: h.accent || defaultColors[i % defaultColors.length].accent
    }));
  }, [habitsData]);

  const [selectedHabitId, setSelectedHabitId] = useState(null);
  const selectedHabit = habits.find(h => h.id === selectedHabitId) || habits[0];

  useEffect(() => {
    if (habitsData && habitsData.length > 0 && !selectedHabitId) {
      setSelectedHabitId(habitsData[0].id);
    }
  }, [habitsData]);

  // Handler for selection
  const handleSelectHabit = (habit) => {
    setSelectedHabitId(habit.id);
  };

  return (
    <div className="relative rounded-2xl h-full overflow-hidden border border-slate-200 shadow-2xl flex flex-col xl:flex-row bg-white">

      {/* List Column - Left Section */}
      <div className="xl:w-[420px] flex flex-col border-r border-white/10 relative z-10 shrink-0">
        <div className="p-4 pl-5 pb-2">
          <div className="flex flex-col gap-1">
            <h3 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
              Spending Habits
            </h3>

          </div>
        </div>

        <div className="p-4 pt-4 space-y-4 flex-1 overflow-y-auto custom-scrollbar">
          {habits.map((habit) => (
            <button
              key={habit.id}
              onClick={() => handleSelectHabit(habit)}
              className={`w-full text-left p-4 rounded-2xl transition-all duration-300 group border ${selectedHabit?.id === habit.id
                ? 'bg-white shadow-2xl border-white translate-x-1 ring-4 ring-white/20'
                : 'bg-white/60 border-white/40 hover:bg-white/80 shadow-xl'
                }`}
            >
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-xl shadow-inner border border-slate-200 group-hover:scale-110 transition-transform hidden">
                  {habit.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <h4 className="font-black text-slate-900 text-[13px] tracking-tight">{habit.title}</h4>
                    <span className="text-[10px] font-black text-rose-600 flex items-center gap-0.5">
                      {typeof habit.trend === 'number' ? `${habit.trend}%` : 'High'}
                    </span>
                  </div>
                  <div className="flex items-center gap-x-1.5 text-[11px]">
                    <span className="font-bold text-slate-500 tracking-tighter">
                      {habit.count} {habit.id === 'weekend_rides' ? 'trips' : 'times'}
                    </span>
                    <span className="text-slate-900 font-black">${habit.total} total</span>
                  </div>
                  <div className="text-[9px] text-slate-400 mt-2 font-bold uppercase tracking-tight">
                    {habit.timeframe}
                  </div>
                </div>
              </div>
            </button>
          ))}

          <div className="pt-6 flex justify-center pb-2">
            <Button
              variant="custom"
              className="bg-white/95 text-slate-900 font-black text-[12px] uppercase tracking-wider px-8 py-3 rounded-xl shadow-xl border border-white hover:bg-white hover:shadow-2xl transition-all group flex items-center gap-2"
            >
              Expand Logic
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
            </Button>
          </div>
        </div>
      </div>

      {/* Detail Column - Right Section */}
      <div className="flex-1 flex flex-col relative z-10 bg-white/50">
        <div className="p-4 h-full flex flex-col text-slate-900 relative z-10">
          <div className="flex flex-col items-center mb-2">
            <div className="w-16 h-16 rounded-[24px] bg-white/60 flex items-center justify-center mb-4 border border-white/60 shadow-xl backdrop-blur-md hidden">
              <span className="text-3xl drop-shadow-lg">{selectedHabit.icon}</span>
            </div>
            <h2 className="text-xl font-black tracking-tight text-slate-900 mb-2">{selectedHabit.title}</h2>
            <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
              <span className="text-slate-700">{selectedHabit.count} occurrences</span>
              <span className="text-slate-700">${selectedHabit.total} spent</span>
              <span className="text-orange-600 bg-orange-100 px-1.5 py-0.5 rounded-md">Trend +{selectedHabit.trend}%</span>
            </div>
          </div>

          {/* Behavior Timeline Visualization */}
          <div className="flex-1 flex flex-col justify-start gap-2 pt-1">
            <div className="relative px-2 h-16">
              <svg className="absolute inset-0 w-full h-full overflow-visible" preserveAspectRatio="none">
                <defs>
                  <filter id="glow">
                    <feGaussianBlur stdDeviation="1.5" result="coloredBlur" />
                    <feMerge>
                      <feMergeNode in="coloredBlur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                {/* Connecting Line and Dots */}
                {(() => {
                  const points = [...Array(24)].map((_, i) => {
                    const x = (i / 23) * 100;
                    let heightFactor = 0;

                    if (selectedHabit.dailyIntensity && selectedHabit.dailyIntensity.length === 24) {
                      // Use API provided intensity (0-100 scale usually, normalize to 0-1)
                      heightFactor = selectedHabit.dailyIntensity[i] / 100;
                    } else {
                      // Fallback to demo logic
                      const isActive = (selectedHabit.id === 'late_night' && i > 15 && i < 23) ||
                        (selectedHabit.id === 'coffee' && i > 5 && i < 11) ||
                        (selectedHabit.id === 'weekend_rides' && (i > 18 || i < 3));

                      if (isActive) {
                        if (selectedHabit.id === 'late_night') heightFactor = 1 - Math.abs(i - 20) / 4;
                        else if (selectedHabit.id === 'coffee') heightFactor = 1 - Math.abs(i - 8) / 3;
                        else if (selectedHabit.id === 'weekend_rides') {
                          const dist = i > 12 ? Math.abs(i - 23) : Math.abs(i + 1);
                          heightFactor = 1 - dist / 4;
                        }
                      } else {
                        heightFactor = Math.sin(i * 0.5) * 0.1;
                      }
                    }

                    const y = 65 - (Math.max(0, heightFactor) * 50);
                    return { x, y };
                  });

                  return (
                    <>
                      <path
                        d={`M ${points.map(p => `${p.x} ${p.y}`).join(' L ')}`}
                        fill="none"
                        stroke="rgba(148, 163, 184, 0.5)"
                        strokeWidth="1.5"
                        style={{ transition: 'all 0.8s ease-in-out' }}
                      />
                      {points.map((p, i) => (
                        <circle
                          key={i}
                          cx={`${p.x}%`}
                          cy={`${p.y}%`}
                          r={i % 3 === 0 ? 3 : 1.5}
                          fill={i % 3 === 0 ? "#0f172a" : "rgba(148, 163, 184, 0.6)"}
                          filter={i % 3 === 0 ? "none" : "none"}
                          style={{ transition: 'all 0.8s ease-in-out' }}
                        />
                      ))}
                    </>
                  );
                })()}
              </svg>

              <div className="absolute bottom-0 left-0 right-0 border-t border-slate-200 flex justify-between items-center text-[10px] font-black text-slate-400 pt-2 px-1 tracking-widest uppercase">
                <span>Morning</span>
                <span>Active Period</span>
                <span>Night</span>
              </div>
            </div>

            <div className="flex flex-col items-center">
              <div className="w-full flex items-center gap-3 mb-8">
                <div className="flex-1 h-[1px] bg-gradient-to-r from-transparent via-slate-300 to-transparent" />
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] whitespace-nowrap">Peak Intensity</span>
                <div className="flex-1 h-[1px] bg-gradient-to-r from-transparent via-slate-300 to-transparent" />
              </div>

              <div className="w-full">
                <div className="flex justify-between gap-1.5 h-12 items-end mb-4">
                  {[...Array(14)].map((_, i) => {
                    const colors = [
                      'rgba(71, 85, 105, 0.4)',
                      'rgba(71, 85, 105, 0.5)',
                      'rgba(148, 163, 184, 0.6)',
                      'rgba(203, 213, 225, 0.7)',
                      '#e2e8f0',
                      '#fde68a',
                      '#fbbf24',
                      '#f59e0b',
                      '#ea580c',
                      '#c2410c',
                      '#9a3412',
                      '#7c2d12',
                      'rgba(71, 85, 105, 0.6)',
                      'rgba(71, 85, 105, 0.4)'
                    ];
                    return (
                      <div
                        key={i}
                        className={`flex-1 rounded-sm transition-all duration-700 shadow-lg`}
                        style={{
                          height: `${20 + (i > 6 && i < 11 ? 80 : Math.sin(i * 0.5) * 20 + 20)}%`,
                          backgroundColor: colors[i] || 'rgba(255, 255, 255, 0.1)',
                          boxShadow: i > 6 && i < 10 ? '0 0 20px rgba(234, 88, 12, 0.4)' : 'none'
                        }}
                      />
                    );
                  })}
                </div>
                <div className="flex justify-between items-center text-[9px] font-black text-slate-400 px-1 mt-1 tracking-widest uppercase">
                  <span>Start (6 PM)</span>
                  <span className="text-orange-500 opacity-100 bg-orange-50 px-1 rounded-sm">Peak Window</span>
                  <span>End (12 AM)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Financial Impact Footer */}
          <div className="pt-6 border-t border-slate-200 mt-4">
            <div className="flex items-center gap-4 p-3 bg-white/60 rounded-2xl shadow-sm border border-white/50">
              <div className="p-2.5 rounded-xl bg-slate-900 text-white shrink-0 shadow-lg">
                <span className="text-lg font-black">{selectedHabit.impactValue}%</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed font-bold uppercase tracking-tight">
                This habit represents <span className="text-slate-900 font-black decoration-orange-300 decoration-2 underline-offset-2">significant discretionary leverage</span> against your monthly cash flow.
              </p>
            </div>

            <div className="mt-6 flex justify-center gap-3">
              {habits.map((h, k) => (
                <div
                  key={k}
                  className={`h-1.5 rounded-full transition-all duration-300 ${h.id === selectedHabit.id ? 'w-8 bg-slate-900' : 'w-1.5 bg-slate-300'}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Top Merchants List Component (Extracted for reuse)
const TopMerchantsList = ({ transactions, timeRange, setTimeRange, onViewAll }) => {
  const { barChartData } = useMemo(() => {
    if (!transactions || transactions.length === 0) {
      return { barChartData: [] };
    }

    const merchantMap = new Map();
    const daysBack = timeRange === "7d" ? 7 : 30;
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - daysBack);
    fromDate.setHours(0, 0, 0, 0);
    const toDate = new Date();
    toDate.setHours(23, 59, 59, 999);

    transactions.forEach((tx) => {
      const txDate = new Date(tx.date || tx.createdAt || tx.posted_at);
      if (isNaN(txDate.getTime())) return;
      if (txDate < fromDate || txDate > toDate) return;

      const amount = Math.abs(Number(tx.amount || 0));
      if (amount <= 0) return;

      const merchant = tx.merchant_name || tx.merchant || tx.name || tx.description || "Unknown";

      if (merchantMap.has(merchant)) {
        const existing = merchantMap.get(merchant);
        merchantMap.set(merchant, {
          name: merchant,
          total: existing.total + amount,
        });
      } else {
        merchantMap.set(merchant, {
          name: merchant,
          total: amount,
        });
      }
    });

    const sorted = Array.from(merchantMap.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 8);

    const maxValue = sorted.reduce((max, m) => (m.total > max ? m.total : max), 0) || 1;

    return {
      barChartData: sorted.map((m) => ({
        name: m.name,
        shortName: m.name,
        amount: Math.round(m.total),
        ratio: m.total / maxValue,
      })),
    };
  }, [transactions, timeRange]);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4 px-6 mt-2">
        <div className="inline-flex rounded-lg bg-slate-100/80 p-1 scale-90 origin-left">
          <button
            onClick={() => setTimeRange("30d")}
            className={`px-3 py-1 text-[10px] font-bold rounded-md transition-all ${timeRange === "30d" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
          >
            30 DAYS
          </button>
          <button
            onClick={() => setTimeRange("7d")}
            className={`px-3 py-1 text-[10px] font-bold rounded-md transition-all ${timeRange === "7d" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
          >
            7 DAYS
          </button>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onViewAll}
          className="text-[10px] uppercase font-bold tracking-wider text-purple-600 hover:text-purple-700 h-7 px-2"
        >
          View All
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 custom-scrollbar">
        {barChartData.length === 0 ? (
          <div className="flex h-40 items-center justify-center text-xs text-slate-400">
            No merchant data available
          </div>
        ) : (
          <div className="space-y-4">
            {barChartData.map((m, index) => (
              <div key={m.name} className="flex items-center gap-3">
                <div className="w-[220px] text-[11px] font-medium text-slate-700 truncate">
                  {m.shortName}
                </div>
                <div className="flex-1 relative h-6">
                  <div className="absolute inset-y-0 left-0 right-0 rounded-full bg-slate-100/50" />
                  <div
                    className={`absolute inset-y-0 left-0 rounded-full transition-all duration-1000 ${index % 2 === 0 ? "bg-orange-500" : "bg-teal-500"}`}
                    style={{ width: `${Math.max(8, m.ratio * 100)}%` }}
                  />
                </div>
                <div className="w-16 text-right text-[11px] font-black text-slate-900 pr-2">
                  {m.amount.toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// Spending Velocity Component refined to match image
const SpendingVelocityChart = ({ transactions }) => {
  const velocityData = useMemo(() => {
    if (!transactions || transactions.length === 0) return Array.from({ length: 30 }, (_, i) => ({
      date: `4/${i + 1}`,
      amount: 40 + Math.random() * 60,
      baseline: 80 + i * 1.5,
      merchants: []
    }));

    // Group all expenses (debits) by date for efficient lookup
    const expensesByDate = new Map();
    transactions.forEach(tx => {
      if (isCreditTransaction(tx)) return;
      const date = new Date(tx.date || tx.createdAt || tx.posted_at);
      const key = format(date, "yyyy-MM-dd");
      expensesByDate.set(key, (expensesByDate.get(key) || 0) + Math.abs(Number(tx.amount || 0)));
    });

    const now = new Date();
    const data = [];

    // We build 30 days of data
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = format(d, "yyyy-MM-dd");
      const shortKey = i === 0 ? "Today" : format(d, "M/d");

      // 1. Calculate Daily Amount
      const amount = expensesByDate.get(key) || 0;

      // 2. Calculate 7-Day Rolling Baseline (Average of previous 7 days)
      let sevenDayTotal = 0;
      for (let j = 1; j <= 7; j++) {
        const prevD = new Date(d);
        prevD.setDate(prevD.getDate() - j);
        const prevKey = format(prevD, "yyyy-MM-dd");
        sevenDayTotal += expensesByDate.get(prevKey) || 0;
      }
      const rollingBaseline = sevenDayTotal / 7;

      // 3. Collect Merchants for this day
      const dailyMerchants = transactions
        .filter(tx => {
          if (isCreditTransaction(tx)) return false;
          const txDate = new Date(tx.date || tx.createdAt || tx.posted_at);
          return format(txDate, "yyyy-MM-dd") === key;
        })
        .map(tx => ({
          name: tx.merchant_name || tx.name || tx.description || "Unknown",
          amount: Math.abs(Number(tx.amount || 0))
        }))
        .sort((a, b) => b.amount - a.amount);

      data.push({
        date: shortKey,
        amount,
        baseline: rollingBaseline,
        merchants: dailyMerchants
      });
    }

    return data;
  }, [transactions]);

  // Custom Tooltip for Velocity Chart
  const VelocityTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const spending = data.amount || 0;
      const baseline = data.baseline || 0;
      const topMerchants = (data.merchants || []).slice(0, 3);

      return (
        <div
          className="bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl p-3 shadow-2xl min-w-[200px] pointer-events-none z-[100] scale-90 transition-all duration-200 animate-in fade-in zoom-in"
          style={{ transform: 'translate(-50%, -105%)', marginTop: '-10px' }}
        >
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 pb-1 border-b border-slate-200">
            {data.date}
          </p>

          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-[11px] font-bold text-slate-500 uppercase">Spending</span>
                <span className="text-[13px] font-black text-blue-600">${spending.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>

              {topMerchants.length > 0 && (
                <div className="mt-1.5 space-y-1 pl-2 border-l-2 border-blue-100">
                  {topMerchants.map((m, i) => (
                    <div key={i} className="flex justify-between text-[9px] font-medium text-slate-400">
                      <span className="truncate max-w-[120px]">{m.name}</span>
                      <span className="tabular-nums font-bold text-slate-500">${m.amount.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-4 pt-1.5 border-t border-slate-50">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Baseline</span>
              <span className="text-[11px] font-bold text-slate-500 tabular-nums">${baseline.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  // Specific ticks for X-Axis to match image (every ~7 days)
  const xTicks = useMemo(() => {
    const ticks = [];
    if (velocityData.length > 0) {
      ticks.push(velocityData[0].date);
      ticks.push(velocityData[7]?.date);
      ticks.push(velocityData[14]?.date);
      ticks.push(velocityData[21]?.date);
      ticks.push("Today");
    }
    return ticks.filter(Boolean);
  }, [velocityData]);

  // Calculate a shared max for consistent scaling between top and bottom charts
  const sharedMax = useMemo(() => {
    if (!velocityData || velocityData.length === 0) return 100;
    return Math.max(...velocityData.map(d => Math.max(d.amount || 0, d.baseline || 0))) * 1.1; // 10% buffer
  }, [velocityData]);

  const velocityConfig = useMemo(() => ({
    amount: { label: "Spending", color: "#3b82f6" },
    baseline: { label: "Baseline", color: "#cbd5e1" },
  }), []);

  const baselineConfig = useMemo(() => ({
    baseline: { label: "Baseline", color: "#64748b" },
  }), []);

  return (
    <div className="h-full flex flex-col pt-0 gap-3">
      <div className="flex items-center gap-24 mb-1 pl-6">
        <div>
          <h3 className="text-lg font-bold text-slate-700 tracking-tight">Spending Velocity</h3>

        </div>

      </div>

      {/* Main Chart Section - White Box */}
      <div className="bg-slate-50 rounded-2xl border border-slate-200 shadow-xl pt-2 pb-2 pl-4 pr-8 relative mx-6 hover:shadow-2xl transition-all duration-300">
        <div className="h-[210px] w-full">
          <Chart config={velocityConfig} className="h-full w-full">
            <AreaChart data={velocityData} margin={{ top: 10, right: 20, left: 20, bottom: 65 }}>
              <defs>
                <linearGradient id="velocityGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis
                dataKey="date"
                ticks={xTicks}
                axisLine={false}
                tickLine={false}
                stroke="#94a3b8"
                tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }}
                tickMargin={12}
                dy={10}
              >
                <Label
                  value="Date"
                  offset={-30}
                  position="insideBottom"
                  className="text-[9px] font-black uppercase tracking-tighter fill-slate-400"
                  style={{ textAnchor: 'middle' }}
                />
              </XAxis>
              <YAxis
                domain={[0, sharedMax]}
                axisLine={false}
                tickLine={false}
                stroke="#94a3b8"
                tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }}
                tickFormatter={(val) => `$${Math.round(val)}`}
                tickMargin={12}
              >
                <Label
                  value="Amount ($)"
                  angle={-90}
                  position="insideLeft"
                  offset={0}
                  className="text-[9px] font-black uppercase tracking-tighter fill-slate-400"
                  style={{ textAnchor: 'middle' }}
                />
              </YAxis>
              <ChartTooltip
                content={<VelocityTooltip />}
                cursor={{ stroke: '#cbd5e1', strokeWidth: 1, strokeDasharray: '4 4' }}
                allowEscapeViewBox={{ x: true, y: true }}
              />
              {/* Dashed Baseline Line inside main chart */}
              <Area
                type="monotone"
                dataKey="baseline"
                stroke="#cbd5e1"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                fill="transparent"
                animationDuration={1500}
              />
              <Area
                type="monotone"
                dataKey="amount"
                stroke="#3b82f6"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#velocityGradient)"
                animationDuration={2000}
                dot={(props) => {
                  if (props.payload.date === "Today") {
                    return (
                      <circle key="today-dot" cx={props.cx} cy={props.cy} r={4} fill="white" stroke="#3b82f6" strokeWidth={2} />
                    );
                  }
                  return null;
                }}
              />
            </AreaChart>
          </Chart>
        </div>
      </div>

      {/* Bottom Baseline Section - White Box */}
      <div className="bg-slate-50 rounded-2xl border border-slate-200 shadow-xl py-3 pl-4 pr-8 flex-1 flex flex-col justify-center mx-6 mb-6 hover:shadow-2xl transition-all duration-300">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div>
              <span className="block text-[11px] font-black text-slate-700 uppercase tracking-wide">Baseline Spend</span>
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Projected Minimum</span>
            </div>
          </div>
          <div className="h-1.5 w-6 bg-slate-200 rounded-full" />
        </div>

        <div className="h-[35px] w-full -mt-2">
          <Chart config={baselineConfig} className="h-full w-full">
            <AreaChart
              data={velocityData}
              margin={{ top: 5, right: 20, left: 20, bottom: 0 }}
              onMouseMove={(e) => {
                // Ensure tooltip shows on hover
              }}
            >
              <defs>
                <linearGradient id="baselineBottomGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#64748b" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#64748b" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="date"
                hide
              />
              <YAxis
                domain={[0, sharedMax]}
                hide
              />
              <ChartTooltip
                content={<VelocityTooltip />}
                cursor={{ strokeDasharray: '3 3' }}
                allowEscapeViewBox={{ x: true, y: true }}
              />
              <Area
                type="monotone"
                dataKey="baseline"
                stroke="#64748b"
                strokeWidth={2}
                strokeDasharray="4 4"
                fill="transparent"
                animationDuration={2500}
                dot={(props) => {
                  if (props.payload.date === "Today") {
                    return (
                      <circle cx={props.cx} cy={props.cy} r={3} fill="white" stroke="#64748b" strokeWidth={1.5} />
                    );
                  }
                  return null;
                }}
              />
            </AreaChart>
          </Chart>
        </div>
      </div>
    </div >
  );
};

// Fixed vs Discretionary Component refined to match image
const FixedVsDiscretionaryChart = ({ transactions }) => {
  const splitData = useMemo(() => {
    if (!transactions || transactions.length === 0) {
      return Array.from({ length: 30 }, (_, i) => ({
        date: `4/${i + 1}`,
        fixed: 70 + Math.random() * 10,
        discretionary: 30 + i * 2 + Math.random() * 20,
        fixedMerchants: [],
        discMerchants: []
      }));
    }

    // Helper to classify as Fixed (Essential)
    const isFixed = (tx) => {
      const cat = (tx.category || tx.merchant_category || "").toLowerCase();
      const name = (tx.merchant_name || tx.name || tx.description || "").toLowerCase();

      // Essential fixed cost keywords
      const fixedKeywords = ['housing', 'rent', 'mortgage', 'utility', 'utilities', 'bill', 'insurance', 'subscription', 'tax payment', 'loan', 'education', 'health', 'medical', 'netflix', 'spotify', 'icloud', 'google one', 'amazon prime', 'internet', 'phone', 'electric', 'water', 'gas'];
      const matchesFixed = fixedKeywords.some(kw => cat.includes(kw) || name.includes(kw));

      // Exclude things that might accidentally match (like taxi matching tax)
      const discretionaryExclusions = ['taxi', 'uber', 'lyft', 'dining', 'restaurant', 'shopping'];
      const matchesExclusion = discretionaryExclusions.some(kw => cat.includes(kw) || name.includes(kw));

      return matchesFixed && !matchesExclusion;
    };

    const dailyMap = new Map();
    const now = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const isToday = i === 0;
      const key = format(d, "yyyy-MM-dd");
      dailyMap.set(key, {
        date: isToday ? "Today" : format(d, "M/d"),
        fixed: 0,
        discretionary: 0,
        fixedMerchants: [],
        discMerchants: []
      });
    }

    transactions.forEach(tx => {
      if (isCreditTransaction(tx)) return; // Skip income

      const date = new Date(tx.date || tx.createdAt || tx.posted_at);
      const key = format(date, "yyyy-MM-dd");

      if (dailyMap.has(key)) {
        const amount = Math.abs(Number(tx.amount || 0));
        const record = dailyMap.get(key);
        const name = tx.merchant_name || tx.name || tx.description || "Unknown";

        if (isFixed(tx)) {
          record.fixed += amount;
          record.fixedMerchants.push({ name, amount });
        } else {
          record.discretionary += amount;
          record.discMerchants.push({ name, amount });
        }
      }
    });

    // Sort merchants for each day
    dailyMap.forEach(day => {
      day.fixedMerchants.sort((a, b) => b.amount - a.amount);
      day.discMerchants.sort((a, b) => b.amount - a.amount);
    });

    return Array.from(dailyMap.values());
  }, [transactions]);

  // Custom Tooltip for Split Chart
  const SplitTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      // Pull values directly from series payload for guaranteed accuracy
      const fixed = payload.find(p => p.dataKey === "fixed")?.value || 0;
      const discretionary = payload.find(p => p.dataKey === "discretionary")?.value || 0;
      const topFixed = (data.fixedMerchants || []).slice(0, 2);
      const topDisc = (data.discMerchants || []).slice(0, 2);

      return (
        <div className="bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl p-3 shadow-2xl min-w-[200px] pointer-events-none z-50">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 pb-1 border-b border-slate-200">
            {data.date}
          </p>

          <div className="space-y-3">
            {/* Fixed Section */}
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-[11px] font-bold text-slate-500 uppercase">Fixed (Essen.)</span>
                <span className="text-[12px] font-black text-blue-600">${fixed.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              {topFixed.length > 0 && (
                <div className="mt-1 space-y-0.5 pl-2 border-l-2 border-blue-100">
                  {topFixed.map((m, i) => (
                    <div key={i} className="flex justify-between text-[8px] font-medium text-slate-400">
                      <span className="truncate max-w-[100px]">{m.name}</span>
                      <span className="tabular-nums">${m.amount.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Discretionary Section */}
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-[11px] font-bold text-slate-500 uppercase">Discretionary</span>
                <span className="text-[12px] font-black text-amber-600">${discretionary.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              {topDisc.length > 0 && (
                <div className="mt-1 space-y-0.5 pl-2 border-l-2 border-amber-100">
                  {topDisc.map((m, i) => (
                    <div key={i} className="flex justify-between text-[8px] font-medium text-slate-400">
                      <span className="truncate max-w-[100px]">{m.name}</span>
                      <span className="tabular-nums">${m.amount.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-1.5 border-t border-slate-50 flex justify-between items-center text-[10px] font-black">
              <span className="text-slate-400 uppercase">Total Day</span>
              <span className="text-slate-700">${(fixed + discretionary).toLocaleString()}</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  const xTicks = useMemo(() => {
    const ticks = [];
    if (splitData.length > 0) {
      ticks.push(splitData[0].date);
      ticks.push(splitData[7]?.date);
      ticks.push(splitData[14]?.date);
      ticks.push(splitData[21]?.date);
      ticks.push("Today");
    }
    return ticks.filter(Boolean);
  }, [splitData]);

  const splitConfig = useMemo(() => ({
    fixed: { label: "Fixed", color: "#3b82f6" },
    discretionary: { label: "Discretionary", color: "#f59e0b" },
  }), []);

  return (
    <div className="h-full flex flex-col pt-2">
      <div className="flex items-center justify-between mb-4">
        <div className="pl-6">
          <h3 className="text-lg font-bold text-slate-700 tracking-tight">Discretionary vs Fixed Spend</h3>

        </div>
      </div>

      <div className="bg-slate-50 rounded-2xl border border-slate-200 shadow-xl pt-6 pb-2 px-2 mt-1 mx-6 hover:shadow-2xl transition-all duration-300">
        <div className="h-[250px] w-full">
          <Chart config={splitConfig} className="h-full w-full">
            <AreaChart data={splitData} margin={{ top: 10, right: 25, left: 35, bottom: 60 }}>
              <defs>
                <linearGradient id="discGradientFull" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.6} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.1} />
                </linearGradient>
                <linearGradient id="fixedGradientFull" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis
                dataKey="date"
                ticks={xTicks}
                axisLine={false}
                tickLine={false}
                stroke="#94a3b8"
                tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }}
                tickMargin={12}
                dy={10}
              >
                <Label
                  value="Date"
                  offset={-30}
                  position="insideBottom"
                  className="text-[9px] font-black uppercase tracking-tighter fill-slate-400"
                  style={{ textAnchor: 'middle' }}
                />
              </XAxis>
              <YAxis
                domain={[0, 'auto']}
                axisLine={false}
                tickLine={false}
                stroke="#94a3b8"
                tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }}
                tickFormatter={(val) => `$${Math.round(val)}`}
                tickMargin={12}
              >
                <Label
                  value="Amount ($)"
                  angle={-90}
                  position="insideLeft"
                  offset={0}
                  className="text-[9px] font-black uppercase tracking-tighter fill-slate-400"
                  style={{ textAnchor: 'middle' }}
                />
              </YAxis>
              <ChartTooltip content={<SplitTooltip />} position={{ y: -130 }} />
              <Area
                type="monotone"
                dataKey="fixed"
                stackId="1"
                stroke="#3b82f6"
                strokeWidth={1.5}
                fill="url(#fixedGradientFull)"
                animationDuration={1500}
              />
              <Area
                type="monotone"
                dataKey="discretionary"
                stackId="1"
                stroke="#f59e0b"
                strokeWidth={2}
                fill="url(#discGradientFull)"
                animationDuration={2000}
                dot={(props) => {
                  if (props.payload.date === "Today") {
                    return <circle cx={props.cx} cy={props.cy} r={4} fill="white" stroke="#f59e0b" strokeWidth={2} />;
                  }
                  return null;
                }}
              />
            </AreaChart>
          </Chart>
        </div>
      </div>


      {/* Legend & Details Section */}
      <div className="flex-1 space-y-2 mt-4">
        <div className="flex items-center justify-center gap-12 px-2">
          <div className="flex flex-col items-start gap-1">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-sm shadow-amber-200" />
              <span className="text-[12px] font-black text-amber-600 tracking-tight">Discretionary</span>
            </div>
            <span className="text-[10px] text-slate-400 font-bold tracking-tight lowercase ml-4.5">(Food, rides, shopping)</span>
          </div>

          <div className="flex flex-col items-start gap-1">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-blue-300 shadow-sm shadow-blue-100" />
              <span className="text-[12px] font-black text-blue-600 tracking-tight">Fixed</span>
            </div>
            <span className="text-[10px] text-slate-400 font-bold tracking-tight lowercase ml-4.5">(rent, bills, essentials)</span>
          </div>
        </div>

        {/* Action List Section */}
        <div className="mt-4 px-2 space-y-2">

        </div>
      </div>
    </div >
  );
};

// Re-implemented MerchantAnalysis for modal use
const MerchantAnalysis = ({ transactions, standalone = false }) => {
  const [modalTimeRange, setModalTimeRange] = useState("30d");

  const allMerchantData = useMemo(() => {
    if (!transactions || transactions.length === 0) return [];

    const merchantMap = new Map();
    const daysBack = modalTimeRange === "7d" ? 7 : 30;
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - daysBack);
    fromDate.setHours(0, 0, 0, 0);

    transactions.forEach((tx) => {
      const txDate = new Date(tx.date || tx.createdAt || tx.posted_at);
      if (isNaN(txDate.getTime())) return;
      if (txDate < fromDate) return;

      const amount = Math.abs(Number(tx.amount || 0));
      if (amount <= 0) return;

      const merchant = tx.merchant_name || tx.merchant || tx.name || tx.description || "Unknown";
      const category = tx.category || tx.personal_finance_category?.primary || "Other";

      if (merchantMap.has(merchant)) {
        const existing = merchantMap.get(merchant);
        merchantMap.set(merchant, {
          ...existing,
          total: existing.total + amount,
          count: existing.count + 1,
        });
      } else {
        merchantMap.set(merchant, {
          name: merchant,
          total: amount,
          count: 1,
          category,
        });
      }
    });

    return Array.from(merchantMap.values()).sort((a, b) => b.total - a.total);
  }, [transactions, modalTimeRange]);

  return (
    <div className="mt-4">
      <div className="flex items-center justify-between mb-4">
        <div className="inline-flex rounded-full bg-slate-100 p-0.5 text-xs">
          <button
            onClick={() => setModalTimeRange("30d")}
            className={`px-3 py-1 rounded-full font-bold transition-all ${modalTimeRange === "30d" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}
          >
            Last 30 days
          </button>
          <button
            onClick={() => setModalTimeRange("7d")}
            className={`px-3 py-1 rounded-full font-bold transition-all ${modalTimeRange === "7d" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}
          >
            Last 7 days
          </button>
        </div>
      </div>

      <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
        {allMerchantData.length === 0 ? (
          <div className="flex h-64 items-center justify-center text-sm text-slate-400 font-bold uppercase">
            No merchant data available
          </div>
        ) : (
          allMerchantData.map((merchant, index) => (
            <div
              key={index}
              className="flex items-center justify-between p-4 bg-slate-50/50 border border-slate-200 rounded-2xl hover:bg-white hover:shadow-xl transition-all duration-300 group"
            >
              <div className="flex-1 min-w-0">
                <div className="font-black text-slate-900 truncate group-hover:text-purple-600 transition-colors uppercase tracking-tight text-sm">
                  {merchant.name}
                </div>
                <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                  {merchant.count} transaction{merchant.count !== 1 ? "s" : ""} â€¢ {merchant.category}
                </div>
              </div>
              <div className="text-right ml-4">
                <div className="font-black text-slate-900 text-sm tracking-tight">{formatCurrency(merchant.total)}</div>
                <div className="text-[10px] text-slate-400 font-bold uppercase">Avg: {formatCurrency(merchant.total / merchant.count)}</div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
// Spending Heatmap Calendar Component
const SpendingHeatmapCalendar = ({ transactions }) => {
  const heatmapData = useMemo(() => {
    if (!transactions || transactions.length === 0) return {};

    const dailyMap = new Map();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    thirtyDaysAgo.setHours(0, 0, 0, 0);

    transactions.forEach((tx) => {
      const txDate = new Date(tx.date || tx.createdAt || tx.posted_at);
      txDate.setHours(0, 0, 0, 0);
      if (txDate < thirtyDaysAgo) return;

      const amount = Math.abs(Number(tx.amount || 0));
      if (amount <= 0) return;

      const dateKey = format(txDate, "yyyy-MM-dd");
      const current = dailyMap.get(dateKey) || 0;
      dailyMap.set(dateKey, current + amount);
    });

    return Object.fromEntries(dailyMap);
  }, [transactions]);

  const maxValue = useMemo(() => {
    const values = Object.values(heatmapData);
    return values.length > 0 ? Math.max(...values) : 1;
  }, [heatmapData]);

  const getIntensity = (value) => {
    if (value === 0) return 0;
    return Math.min(1, value / maxValue);
  };

  const getColor = (intensity) => {
    if (intensity === 0) return "rgba(229, 231, 235, 0.3)";
    return `rgba(139, 92, 246, ${Math.max(0.3, intensity)})`;
  };

  // Generate last 30 days
  const days = useMemo(() => {
    const result = [];
    const today = new Date();
    for (let i = 29; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateKey = format(date, "yyyy-MM-dd");
      result.push({
        date: date,
        dateKey,
        value: heatmapData[dateKey] || 0,
      });
    }
    return result;
  }, [heatmapData]);

  return (
    <div className="relative rounded-2xl h-full overflow-hidden bg-white border border-slate-200 shadow-xl">

      <Card className="relative z-10 bg-transparent shadow-none border-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg font-bold text-gray-900">
            <Calendar className="w-5 h-5 text-gray-700" />
            Spending Heatmap
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-7 gap-2">
              {days.map((day, index) => {
                const intensity = getIntensity(day.value);
                return (
                  <div
                    key={index}
                    className="aspect-square rounded-lg cursor-pointer transition-all hover:scale-110"
                    style={{
                      backgroundColor: getColor(intensity),
                      border: "1px solid rgba(139, 92, 246, 0.2)",
                    }}
                    title={`${format(day.date, "MMM dd")}: ${formatCurrency(day.value)}`}
                  />
                );
              })}
            </div>
            <div className="flex items-center justify-between text-xs text-gray-600">
              <span>Less</span>
              <div className="flex gap-1">
                {[0, 0.25, 0.5, 0.75, 1].map((intensity, i) => (
                  <div
                    key={i}
                    className="w-4 h-4 rounded"
                    style={{
                      backgroundColor: getColor(intensity),
                      border: "1px solid rgba(139, 92, 246, 0.2)",
                    }}
                  />
                ))}
              </div>
              <span>More</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Custom Report Builder Component
const CustomReportBuilder = ({ transactions, onClose }) => {
  const [dateRange, setDateRange] = useState({ start: null, end: null });
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [isExporting, setIsExporting] = useState(false);

  const availableCategories = useMemo(() => {
    if (!transactions || transactions.length === 0) return [];
    const categories = new Set();
    transactions.forEach((tx) => {
      const category = tx.category || tx.personal_finance_category?.primary || "Other";
      categories.add(category);
    });
    return Array.from(categories).sort();
  }, [transactions]);

  // Filter transactions based on date range and selected categories
  const filteredTransactions = useMemo(() => {
    if (!transactions || transactions.length === 0) return [];

    let filtered = [...transactions];

    // Filter by date range
    if (dateRange.start && dateRange.end) {
      const startDate = new Date(dateRange.start);
      const endDate = new Date(dateRange.end);
      endDate.setHours(23, 59, 59, 999); // Include the entire end date

      filtered = filtered.filter((tx) => {
        const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
        return txDate >= startDate && txDate <= endDate;
      });
    }

    // Filter by selected categories
    if (selectedCategories.length > 0) {
      filtered = filtered.filter((tx) => {
        const category = tx.category || tx.personal_finance_category?.primary || "Other";
        return selectedCategories.includes(category);
      });
    }

    // Sort by date (newest first)
    return filtered.sort((a, b) => {
      const dateA = new Date(a.date || a.createdAt || a.transaction_date);
      const dateB = new Date(b.date || b.createdAt || b.transaction_date);
      return dateB - dateA;
    });
  }, [transactions, dateRange, selectedCategories]);

  // Calculate summary statistics
  const summary = useMemo(() => {
    let totalIncome = 0;
    let totalExpenses = 0;

    filteredTransactions.forEach((tx) => {
      const amount = Math.abs(Number(tx.amount) || 0);
      const type = String(tx.type || tx.transaction_type || "").toLowerCase();

      if (type === "income" || type === "credit" || (amount > 0 && type !== "debit" && type !== "expense")) {
        totalIncome += amount;
      } else {
        totalExpenses += amount;
      }
    });

    return {
      totalIncome,
      totalExpenses,
      net: totalIncome - totalExpenses,
      count: filteredTransactions.length,
    };
  }, [filteredTransactions]);

  const handleExport = async () => {
    // Validate date range
    if (!dateRange.start || !dateRange.end) {
      alert("Please select a date range before exporting.");
      return;
    }

    if (filteredTransactions.length === 0) {
      alert("No transactions found for the selected date range and categories.");
      return;
    }

    setIsExporting(true);

    try {
      // Create new PDF document
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 15;
      let yPosition = margin;

      // Helper function to format currency
      const formatCurrency = (value) => {
        const num = Number(value) || 0;
        const sign = num < 0 ? "-" : "";
        return `${sign}$${Math.abs(num).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      };

      // Helper function to format date
      const formatDate = (dateString) => {
        if (!dateString) return "N/A";
        try {
          const date = new Date(dateString);
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          const year = date.getFullYear();
          return `${month}/${day}/${year}`;
        } catch {
          return "N/A";
        }
      };

      // Header Section
      doc.setFontSize(20);
      doc.setFont(undefined, "bold");
      doc.text("Custom Financial Report", margin, yPosition);
      yPosition += 10;

      doc.setFontSize(10);
      doc.setFont(undefined, "normal");
      doc.text(`Generated: ${format(new Date(), "MM/dd/yyyy hh:mm a")}`, margin, yPosition);
      yPosition += 8;

      // Date Range
      doc.setFont(undefined, "bold");
      doc.text("Date Range:", margin, yPosition);
      doc.setFont(undefined, "normal");
      doc.text(`${formatDate(dateRange.start)} - ${formatDate(dateRange.end)}`, margin + 35, yPosition);
      yPosition += 8;

      // Selected Categories
      if (selectedCategories.length > 0) {
        doc.setFont(undefined, "bold");
        doc.text("Categories:", margin, yPosition);
        doc.setFont(undefined, "normal");
        const categoriesText = selectedCategories.join(", ");
        const splitCategories = doc.splitTextToSize(categoriesText, pageWidth - margin * 2 - 35);
        doc.text(splitCategories, margin + 35, yPosition);
        yPosition += splitCategories.length * 5 + 3;
      } else {
        doc.setFont(undefined, "bold");
        doc.text("Categories:", margin, yPosition);
        doc.setFont(undefined, "normal");
        doc.text("All Categories", margin + 35, yPosition);
        yPosition += 8;
      }

      yPosition += 5;

      // Summary Section
      doc.setFontSize(12);
      doc.setFont(undefined, "bold");
      doc.text("Summary", margin, yPosition);
      yPosition += 8;

      doc.setFontSize(10);
      doc.setFont(undefined, "normal");
      doc.text(`Total Income: ${formatCurrency(summary.totalIncome)}`, margin + 5, yPosition);
      yPosition += 6;
      doc.text(`Total Expenses: ${formatCurrency(summary.totalExpenses)}`, margin + 5, yPosition);
      yPosition += 6;
      doc.setFont(undefined, "bold");
      doc.text(`Net Amount: ${formatCurrency(summary.net)}`, margin + 5, yPosition);
      yPosition += 6;
      doc.setFont(undefined, "normal");
      doc.text(`Total Transactions: ${summary.count}`, margin + 5, yPosition);
      yPosition += 10;

      // Prepare table data
      const tableData = filteredTransactions.map((tx) => {
        const amount = Number(tx.amount) || 0;
        const type = String(tx.type || tx.transaction_type || "").toLowerCase();
        const isIncome = type === "income" || type === "credit" || (amount > 0 && type !== "debit" && type !== "expense");

        return [
          formatDate(tx.date || tx.createdAt || tx.transaction_date),
          tx.merchant || tx.merchant_name || tx.description || "N/A",
          tx.category || tx.personal_finance_category?.primary || "Other",
          formatCurrency(amount),
          isIncome ? "Income" : "Expense",
        ];
      });

      // Transaction Details Table
      doc.setFontSize(12);
      doc.setFont(undefined, "bold");
      doc.text("Transaction Details", margin, yPosition);
      yPosition += 8;

      // Add table using autoTable (extends jsPDF prototype)
      // Ensure autoTable is available on doc
      if (typeof doc.autoTable === 'function') {
        doc.autoTable({
          startY: yPosition,
          head: [["Date", "Merchant/Description", "Category", "Amount", "Type"]],
          body: tableData,
          theme: "striped",
          headStyles: {
            fillColor: [79, 70, 229], // Indigo color
            textColor: 255,
            fontStyle: "bold",
            fontSize: 9,
          },
          bodyStyles: {
            fontSize: 8,
            textColor: [0, 0, 0],
          },
          alternateRowStyles: {
            fillColor: [245, 245, 250],
          },
          columnStyles: {
            0: { cellWidth: 25 }, // Date
            1: { cellWidth: 60 }, // Merchant
            2: { cellWidth: 35 }, // Category
            3: { cellWidth: 30, halign: "right" }, // Amount
            4: { cellWidth: 25 }, // Type
          },
          margin: { left: margin, right: margin },
          styles: {
            cellPadding: 3,
          },
        });
      } else {
        // Fallback: use direct import
        const autoTable = (await import('jspdf-autotable')).default;
        autoTable(doc, {
          startY: yPosition,
          head: [["Date", "Merchant/Description", "Category", "Amount", "Type"]],
          body: tableData,
          theme: "striped",
          headStyles: {
            fillColor: [79, 70, 229],
            textColor: 255,
            fontStyle: "bold",
            fontSize: 9,
          },
          bodyStyles: {
            fontSize: 8,
            textColor: [0, 0, 0],
          },
          alternateRowStyles: {
            fillColor: [245, 245, 250],
          },
          columnStyles: {
            0: { cellWidth: 25 },
            1: { cellWidth: 60 },
            2: { cellWidth: 35 },
            3: { cellWidth: 30, halign: "right" },
            4: { cellWidth: 25 },
          },
          margin: { left: margin, right: margin },
          styles: {
            cellPadding: 3,
          },
        });
      }

      // Generate filename
      const startDateStr = formatDate(dateRange.start).replace(/\//g, "-");
      const endDateStr = formatDate(dateRange.end).replace(/\//g, "-");
      const filename = `Financial_Report_${startDateStr}_to_${endDateStr}.pdf`;

      // Save PDF
      doc.save(filename);

      setIsExporting(false);
    } catch (error) {
      console.error("Error generating PDF:", error);
      alert("An error occurred while generating the PDF. Please try again.");
      setIsExporting(false);
    }
  };

  return (
    <div className="relative rounded-2xl h-full overflow-hidden bg-white border border-slate-200 shadow-xl">

      <Card className="relative z-10 bg-transparent shadow-none border-0">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="flex items-center gap-2 text-lg font-bold text-gray-900">
            <FileDown className="w-5 h-5 text-gray-700" />
            Custom Report Builder
          </CardTitle>
          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full hover:bg-slate-100 -mr-2" onClick={onClose}>
            <X className="w-4 h-4 text-slate-500" />
          </Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Date Range</label>
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <DatePicker
                    value={dateRange.start}
                    onChange={(value) => setDateRange({ ...dateRange, start: value })}
                    placeholder="mm/dd/yyyy"
                    triggerClassName="w-full"
                  />
                </div>
                <div className="flex-1 relative">
                  <DatePicker
                    value={dateRange.end}
                    onChange={(value) => setDateRange({ ...dateRange, end: value })}
                    placeholder="mm/dd/yyyy"
                    triggerClassName="w-full"
                  />
                </div>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-4 block">Categories</label>
              <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                {availableCategories.map((category) => (
                  <Badge
                    key={category}
                    variant={selectedCategories.includes(category) ? "default" : "outline"}
                    className="cursor-pointer"
                    onClick={() => {
                      if (selectedCategories.includes(category)) {
                        setSelectedCategories(selectedCategories.filter((c) => c !== category));
                      } else {
                        setSelectedCategories([...selectedCategories, category]);
                      }
                    }}
                  >
                    {category}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="flex gap-2 pt-10">
              <Button
                onClick={handleExport}
                className="flex-1"
                disabled={isExporting || !dateRange.start || !dateRange.end}
              >
                {isExporting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating PDF...
                  </>
                ) : (
                  <>
                    <FileDown className="w-4 h-4 mr-2" />
                    Export to PDF
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Keep existing VoronoiSpendCard component
const VoronoiSpendCard = ({ spending, transactions }) => {
  const [voronoiData, setVoronoiData] = useState([]);
  const [hoveredCell, setHoveredCell] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  const categoryData = useMemo(() => {
    const data = transactions && Array.isArray(transactions) ? transactions : (spending && Array.isArray(spending) ? spending : []);
    if (!data || data.length === 0) return [];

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

  const voronoiPoints = useMemo(() => {
    if (categoryData.length === 0) return [];

    const maxAmount = Math.max(...categoryData.map(d => d.amount));
    const width = 700;
    const height = 300;

    return categoryData.map((d, i) => ({
      x: (width / (categoryData.length + 1)) * (i + 1) + (Math.random() - 0.5) * 50,
      y: height / 2 + (Math.random() - 0.5) * 100,
      name: d.name,
      amount: d.amount,
      intensity: d.amount / maxAmount,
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

  const getColorFromIntensity = (intensity) => {
    const lightPurple = [200, 191, 253];
    const darkPurple = [88, 28, 135];

    const r = Math.round(lightPurple[0] + (darkPurple[0] - lightPurple[0]) * intensity);
    const g = Math.round(lightPurple[1] + (darkPurple[1] - lightPurple[1]) * intensity);
    const b = Math.round(lightPurple[2] + (darkPurple[2] - lightPurple[2]) * intensity);

    return `rgb(${r}, ${g}, ${b})`;
  };

  return (
    <div className="relative rounded-2xl h-full overflow-hidden bg-white border border-slate-200 shadow-xl">

      <Card className="relative z-10 bg-transparent shadow-none border-0">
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
const CashFlowForecastCard = ({ transactions, apiForecast, realBalance, totalRefunds }) => {
  const { forecastData, totals } = useMemo(() => {
    const items = [];
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000));

    // 1. Process 30-Day History (Factual)
    const sortedTxs = [...(transactions || [])]
      .filter(tx => {
        const d = new Date(tx.date || tx.createdAt);
        return d >= thirtyDaysAgo && d <= now;
      })
      .sort((a, b) => new Date(a.date || a.createdAt) - new Date(b.date || b.createdAt));

    let startPointBalance = realBalance || 2500;
    // Adjust startPointBalance to reflect the balance *before* the 30-day history period
    sortedTxs.forEach(tx => {
      const amt = Math.abs(Number(tx.amount || 0));
      if (isCreditTransaction(tx)) startPointBalance -= amt;
      else startPointBalance += amt;
    });

    let runningBal = startPointBalance;
    let histInTotal = 0, histOutTotal = 0;

    for (let i = 0; i < 30; i++) {
      const targetDate = new Date(thirtyDaysAgo.getTime() + i * 86400000);
      const dayTxs = sortedTxs.filter(tx => {
        const txd = new Date(tx.date || tx.createdAt);
        return txd.getFullYear() === targetDate.getFullYear() &&
          txd.getMonth() === targetDate.getMonth() &&
          txd.getDate() === targetDate.getDate();
      });

      let dIn = 0, dOut = 0;
      const names = [];
      dayTxs.forEach(tx => {
        const amt = Math.abs(Number(tx.amount || 0));
        const sign = isCreditTransaction(tx) ? "+" : "-";
        names.push(`${tx.merchantName || tx.title || "Transaction"}: ${sign}$${amt.toLocaleString()}`);
        if (isCreditTransaction(tx)) dIn += amt;
        else dOut += amt;
      });

      runningBal += (dIn - dOut);
      histInTotal += dIn;
      histOutTotal += dOut;

      items.push({
        date: targetDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short' }),
        value: runningBal,
        in: dIn,
        out: dOut,
        names: names.join(", "),
        isForecast: false,
        danger: (realBalance || 2500) * 0.2
      });
    }

    // 2. Process 30-Day Future (Smart Recurring Forecast)
    let projBal = realBalance || runningBal;

    // Create a 'lookup' for history to project future recurrences
    const futureEvents = sortedTxs.map(tx => ({
      // Shift by exactly 30 days
      date: new Date(new Date(tx.date || tx.createdAt).getTime() + (30 * 24 * 60 * 60 * 1000)),
      amount: Math.abs(Number(tx.amount || 0)),
      isCredit: isCreditTransaction(tx),
      name: tx.merchantName || tx.title || "Transaction"
    }));

    for (let i = 1; i <= 30; i++) {
      const targetDate = new Date(now.getTime() + i * 86400000);

      // Find projected events for this specific day
      const dayEvents = futureEvents.filter(e =>
        e.date.getFullYear() === targetDate.getFullYear() &&
        e.date.getMonth() === targetDate.getMonth() &&
        e.date.getDate() === targetDate.getDate()
      );

      let pIn = 0, pOut = 0;
      const pNames = [];
      dayEvents.forEach(e => {
        const sign = e.isCredit ? "+" : "-";
        pNames.push(`${e.name}: ${sign}$${e.amount.toLocaleString()}`);
        if (e.isCredit) pIn += e.amount;
        else pOut += e.amount;
      });

      // Add a small daily drift for random spending (10% of history avg)
      const dailyDrift = (histOutTotal / 30) * 0.1;
      pOut += dailyDrift;

      projBal += (pIn - pOut);

      items.push({
        date: i === 7 ? "+7d" : i === 14 ? "+14d" : i === 21 ? "+21d" : i === 30 ? "+30d" : `d${i}`,
        value: Math.max(0, projBal),
        in: pIn,
        out: pOut,
        names: pNames.join(", "),
        isForecast: true,
        danger: (realBalance || 2500) * 0.2
      });
    }

    return {
      forecastData: items,
      totals: {
        in: histInTotal / 30,
        out: histOutTotal / 30,
        rec: (histOutTotal * 0.45) / 30 // Approx recurring portion
      }
    };
  }, [transactions, apiForecast, realBalance]);

  // Dynamic Y-Axis scale
  // Dynamic Y-Axis scale - Stack danger + out for max height calculation
  const xTicks = [
    forecastData[0]?.date,
    forecastData[15]?.date,
    forecastData[30]?.date, // Approximately Today
    forecastData[45]?.date,
    forecastData[59]?.date
  ];
  const maxValue = Math.max(...forecastData.map(d => Math.max(d.value, (d.danger || 0) + (d.out || 0))), 2000) * 1.2;

  return (
    <div className="relative rounded-2xl h-full bg-white border border-slate-200 shadow-xl">

      <Card className="relative z-10 bg-transparent shadow-none border-0 h-full flex flex-col">
        <CardHeader className="p-6 pb-2">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg font-bold text-slate-900 tracking-tight">Financial Forecast</CardTitle>

            </div>

          </div>
        </CardHeader>
        <CardContent className="pt-2 px-6 pb-6 flex-1 flex flex-col">
          <div className="relative h-[280px] w-full bg-slate-50 rounded-2xl border border-slate-200 shadow-inner p-4">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={forecastData} margin={{ top: 10, right: 10, left: 35, bottom: 45 }}>
                <defs>
                  <linearGradient id="forecastGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.05} />
                  </linearGradient>
                  <linearGradient id="dangerGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0.05} />
                  </linearGradient>
                  <linearGradient id="inflowGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#2dd4bf" stopOpacity={0.05} />
                  </linearGradient>
                  <linearGradient id="outflowGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#fb7185" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#fb7185" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="date"
                  ticks={xTicks}
                  axisLine={true}
                  tickLine={true}
                  stroke="#94a3b8"
                  tick={{ fill: '#64748b', fontSize: 10, fontWeight: 'bold' }}
                  tickMargin={12}
                >
                  <Label value="Timeline" offset={-15} position="insideBottom" fill="#94a3b8" fontSize={9} fontWeight="bold" />
                </XAxis>
                <YAxis
                  domain={[0, maxValue]}
                  ticks={[0, Math.round(maxValue * 0.33), Math.round(maxValue * 0.66), Math.round(maxValue)]}
                  axisLine={true}
                  tickLine={true}
                  stroke="#94a3b8"
                  tick={{ fill: '#64748b', fontSize: 10, fontWeight: 'bold' }}
                  tickFormatter={(val) => `$${val.toLocaleString()}`}
                  width={65}
                >
                  <Label value="Projected Balance ($)" angle={-90} offset={-15} position="insideLeft" style={{ textAnchor: 'middle', fill: '#94a3b8', fontSize: 9, fontWeight: 'bold' }} />
                </YAxis>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xl min-w-[180px]">
                          <p className="text-[11px] font-black text-slate-400 uppercase mb-2">
                            {data.date} {data.isForecast ? "(Predicted)" : "(Actual)"}
                          </p>
                          <div className="space-y-1.5">
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] font-bold text-slate-500 uppercase">Balance</span>
                              <span className="text-[11px] font-black text-blue-600">${Number(data.value).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                            </div>
                            {(data.in > 0) && (
                              <div className="flex justify-between items-center">
                                <span className="text-[10px] font-bold text-slate-500 uppercase">{data.isForecast ? "Predicted In" : "Actual In"}</span>
                                <span className="text-[11px] font-black text-teal-600">+${Number(data.in).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                              </div>
                            )}
                            {(data.out > 0) && (
                              <div className="flex justify-between items-center">
                                <span className="text-[10px] font-bold text-slate-500 uppercase">{data.isForecast ? "Predicted Out" : "Actual Out"}</span>
                                <span className="text-[11px] font-black text-rose-600">-${Number(data.out).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                              </div>
                            )}
                          </div>
                          {data.names && (
                            <div className="mt-2 pt-2 border-t border-slate-200">
                              <p className="text-[9px] font-medium text-slate-500 italic leading-tight">{data.names}</p>
                            </div>
                          )}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="danger"
                  stackId="unavailable"
                  name="Danger Zone"
                  stroke="none"
                  fill="#ef4444"
                  fillOpacity={0.1}
                  animationDuration={0}
                />
                <Area
                  type="monotone"
                  dataKey="out"
                  stackId="unavailable"
                  name="out"
                  stroke="#fb7185"
                  strokeWidth={2}
                  fill="url(#outflowGradient)"
                  fillOpacity={1}
                  animationDuration={2000}
                />
                <Area
                  type="monotone"
                  dataKey="in"
                  name="in"
                  stroke="#2dd4bf"
                  strokeWidth={2}
                  fill="url(#inflowGradient)"
                  fillOpacity={0.8}
                  animationDuration={2000}
                />
                {/* Main Forecast Line */}
                <Area
                  type="monotone"
                  dataKey="value"
                  name="Balance"
                  stroke="#3b82f6"
                  strokeWidth={3}
                  fill="url(#forecastGradient)"
                  animationDuration={2000}
                  dot={false}
                />
                <ReferenceLine
                  y={forecastData[0]?.danger || 0}
                  stroke="#ef4444"
                  strokeDasharray="3 3"
                  strokeOpacity={0.3}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {/* Unified Grey Legend & Risk Box */}
          <div className="mt-6 mx-0 bg-slate-50 rounded-2xl p-6 shadow-xl border border-slate-200 hover:shadow-2xl transition-all duration-300">
            <div className="grid grid-cols-2 gap-x-8 gap-y-4 mb-5 pb-5 border-b border-slate-200">
              <div className="flex items-center gap-2">

                <div className="flex flex-col min-w-0">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter truncate leading-none mb-1">Daily Inflow</span>
                  <span className="text-[11px] font-black text-slate-900">${Math.round(totals.in).toLocaleString()}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">

                <div className="flex flex-col min-w-0">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter truncate leading-none mb-1">Daily Outflow</span>
                  <span className="text-[11px] font-black text-slate-900">${Math.round(totals.out).toLocaleString()}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">

                <div className="flex flex-col min-w-0">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter truncate leading-none mb-1">Refunds</span>
                  <span className="text-[11px] font-black text-slate-900">${(totalRefunds || 0).toLocaleString()}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">

                <div className="flex flex-col min-w-0">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter truncate leading-none mb-1">Recurring</span>
                  <span className="text-[11px] font-black text-slate-900">${Math.round(totals.rec).toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-black text-slate-900 uppercase tracking-tight">Daily Cash Risk</span>
                </div>
                <span className="text-[12px] font-black text-rose-600">${Math.round(forecastData[0]?.danger + totals.out).toLocaleString()}</span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden flex">
                <div className="h-full bg-blue-400 shadow-[inset_-1px_0_0_rgba(255,255,255,0.2)]" style={{ width: `${Math.min(100, (forecastData[0]?.danger / maxValue) * 100)}%` }} />
                <div className="h-full bg-rose-400 shadow-[inset_-1px_0_0_rgba(255,255,255,0.2)]" style={{ width: `${Math.min(100, (totals.out / maxValue) * 100)}%` }} />
                <div className="h-full bg-teal-400 shadow-[inset_-1px_0_0_rgba(255,255,255,0.2)]" style={{ width: `${Math.min(100, (totals.in / maxValue) * 100)}%` }} />
                <div className="h-full bg-slate-200 flex-1" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Debt & Credit Utilization Card Component
const DebtCreditUtilizationCard = () => {
  const cards = [
    { name: "Travel Card", current: 770, limit: 6800, color: "bg-teal-400", pct: 24, subLimit: 500 },
    { name: "Amex Card", current: 380, limit: 6000, color: "bg-orange-400", pct: 63, subLimit: 600 },
    { name: "Bank Card", current: 470, limit: 6000, color: "bg-rose-400", pct: 78, subLimit: 600 },
  ];

  return (
    <div className="relative rounded-2xl h-full bg-white border border-slate-200 shadow-xl">

      <Card className="relative z-10 bg-transparent shadow-none border-0 h-full flex flex-col">
        <CardHeader className="p-6 pb-2">
          <CardTitle className="text-lg font-bold text-slate-900 tracking-tight">Debt & Credit Utilization</CardTitle>

        </CardHeader>
        <CardContent className="pt-2 px-6 pb-6 flex-1 flex flex-col">
          <div className="space-y-6 flex-1">
            {cards.map((card, i) => (
              <div key={i} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-2.5 h-2.5 rounded-full ${card.color} shadow-sm`} />
                    <span className="text-[12px] font-black text-slate-900 tracking-tight">{card.name}</span>
                  </div>
                  <div className="text-[11px] font-bold text-slate-500 uppercase">
                    <span className="text-slate-900 font-black">${card.current}</span> / ${card.limit.toLocaleString()}
                  </div>
                </div>
                <div className="relative h-2.5 w-full bg-white/20 rounded-full overflow-hidden border border-white/10">
                  <div className={`h-full ${card.color} transition-all duration-1000 shadow-sm`} style={{ width: `${card.pct}%` }} />
                </div>
                <div className="flex items-center justify-between text-[10px] font-black text-slate-900 uppercase tracking-tighter">
                  <div className="flex items-center gap-1">
                    <span>{card.pct}% utilization</span>
                  </div>
                  <span className="text-slate-500 font-bold">Limit: ${card.subLimit}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Unified Grey Legend & Summary Box */}
          <div className="mt-6 mx-0 bg-slate-50 rounded-2xl p-6 shadow-xl border border-slate-200 hover:shadow-2xl transition-all duration-300">
            <div className="bg-amber-50/50 rounded-xl p-3 border border-amber-200 mb-6 flex items-center gap-3">

              <p className="text-[11px] font-bold text-slate-700 leading-tight">
                Attention: <span className="text-amber-800 font-black">Pay $400</span> by EOM to reduce high interest risk.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6 pt-1 leading-none">
              <div className="space-y-1.5">
                <div className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">Avg. Utilization</div>
                <div className="flex items-baseline gap-1">
                  <span className="text-lg font-black text-slate-900">55%</span>
                  <span className="text-[10px] font-bold text-emerald-600">Healthy</span>
                </div>
              </div>
              <div className="space-y-1.5 text-right">
                <div className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">Est. Interest</div>
                <div className="flex items-baseline justify-end gap-1">
                  <span className="text-lg font-black text-slate-900">$280</span>
                  <span className="text-[10px] font-bold text-slate-400">/mo</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between px-1 pt-4 border-t border-slate-200/60">
              <div className="flex items-center gap-2">

                <span className="text-[10px] font-black text-slate-500 uppercase tracking-tighter">Low</span>
              </div>
              <div className="flex items-center gap-2">

                <span className="text-[10px] font-black text-slate-500 uppercase tracking-tighter">Moderate</span>
              </div>
              <div className="flex items-center gap-2">

                <span className="text-[10px] font-black text-slate-500 uppercase tracking-tighter">High</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div >
  );
};

// Savings & Investment Contributions Component
// Savings & Investment Contributions Component
const SavingsInvestmentCard = ({ goals = [] }) => {
  const { chartData, chartConfig, metrics, activeGoals } = useMemo(() => {
    // 1. Safe Processing of Goals
    const validGoals = (goals || []).filter(g => g.currentAmount > 0 || g.targetAmount > 0);

    // Default metrics if no goals
    if (validGoals.length === 0) {
      return {
        chartData: [],
        chartConfig: {},
        metrics: { totalSaved: 0, totalTarget: 0, monthlyRate: 0, projectedYearly: 0 },
        activeGoals: []
      };
    }

    // 2. Select Top 3 Goals for Visualization (to keep chart clean)
    const topGoals = validGoals
      .sort((a, b) => (Number(b.currentAmount) || 0) - (Number(a.currentAmount) || 0))
      .slice(0, 3);

    const goalColors = ["#ef4444", "#3b82f6", "#22c55e", "#8b5cf6", "#f97316"];

    // 3. Configure Chart Keys & Colors
    const config = {};
    topGoals.forEach((g, idx) => {
      // Create a unique safe key for the chart data
      const key = `goal_${idx}`;
      config[key] = {
        label: g.title || g.name || "Goal",
        color: goalColors[idx % goalColors.length],
        id: g.id
      };
    });

    // 4. Generate 12-Month History (Reconstructed)
    // We assume linear growth based on monthlyContribution for existing goals
    const months = [];
    const today = new Date();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      months.push({
        date: d,
        monthLabel: d.toLocaleDateString('en-US', { month: 'short' }),
        idx: i // 0 is oldest, 11 is now
      });
    }

    const data = months.map(m => {
      const point = { month: m.monthLabel };
      topGoals.forEach((g, i) => {
        const key = `goal_${i}`;
        const current = Number(g.currentAmount || g.current_amount || 0);
        const monthly = Number(g.monthlyContribution || g.monthly_contribution || 0);

        // Reconstruct: Value = Current - (Monthly * MonthsAgo)
        // MonthsAgo = 11 - m.idx (0 for current month, 11 for 11 months ago)
        const monthsAgo = 11 - m.idx;
        let estimatedVal = current - (monthly * monthsAgo);

        // Clamp to 0 (goals didn't exist or were < 0)
        point[key] = Math.max(0, estimatedVal);
      });
      return point;
    });

    // 5. Calculate Metrics
    const totalSaved = validGoals.reduce((sum, g) => sum + (Number(g.currentAmount || 0)), 0);
    const monthlyRate = validGoals.reduce((sum, g) => sum + (Number(g.monthlyContribution || 0)), 0);

    return {
      chartData: data,
      chartConfig: config,
      metrics: {
        totalSaved,
        totalTarget: validGoals.reduce((sum, g) => sum + (Number(g.targetAmount || 0)), 0),
        monthlyRate,
        projectedYearly: monthlyRate * 12
      },
      activeGoals: topGoals
    };
  }, [goals]);

  return (
    <div className="relative rounded-2xl h-full bg-white border border-slate-200 shadow-xl">

      <Card className="relative z-10 bg-transparent shadow-none border-0 h-full flex flex-col">
        <CardHeader className="p-6 pb-2">
          <CardTitle className="text-lg font-bold text-slate-900 tracking-tight">Savings & Investment Contributions</CardTitle>

        </CardHeader>
        <CardContent className="pt-2 px-6 pb-6 flex-1 flex flex-col">
          {/* 1. White Elevated Box for Graph and Goal Legend */}
          <div className="bg-slate-50 rounded-2xl p-5 shadow-inner border border-slate-200">
            <div className="relative w-full h-[200px]">
              {chartData.length > 0 ? (
                <Chart config={chartConfig} className="h-full w-full">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      {Object.entries(chartConfig).map(([key, cfg], i) => (
                        <linearGradient key={key} id={`grad_${key}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={cfg.color} stopOpacity={0.4} />
                          <stop offset="95%" stopColor={cfg.color} stopOpacity={0.1} />
                        </linearGradient>
                      ))}
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis
                      dataKey="month"
                      axisLine={true}
                      tickLine={true}
                      stroke="#94a3b8"
                      tick={{ fill: '#64748b', fontSize: 10, fontWeight: 'bold' }}
                      tickMargin={8}
                    />
                    <YAxis
                      axisLine={true}
                      tickLine={true}
                      stroke="#94a3b8"
                      tick={{ fill: '#64748b', fontSize: 10, fontWeight: 'bold' }}
                      tickFormatter={(val) => `$${val >= 1000 ? (val / 1000).toFixed(1) + 'k' : val}`}
                      width={35}
                    />
                    <ChartTooltip content={<ChartTooltipContent formatter={(value, name, item) => {
                      const cfg = chartConfig[name];
                      return (
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full" style={{ background: cfg?.color }} />
                          <span className="text-slate-500 font-medium">{cfg?.label}:</span>
                          <span className="text-slate-900 font-bold">${Number(value || 0).toLocaleString()}</span>
                        </div>
                      );
                    }} />} />

                    {Object.keys(chartConfig).map((key, index) => (
                      <Area
                        key={key}
                        type="monotone"
                        dataKey={key}
                        stackId="1"
                        stroke={chartConfig[key].color}
                        fill={`url(#grad_${key})`}
                        strokeWidth={2}
                      />
                    ))}
                  </AreaChart>
                </Chart>
              ) : (
                <div className="h-full w-full flex flex-col items-center justify-center text-slate-400">

                  <p className="text-xs font-bold uppercase tracking-widest">No Active Savings Goals</p>
                  <Button variant="link" className="text-emerald-500 text-xs mt-2">Create a Goal</Button>
                </div>
              )}
            </div>

            {/* Goal Legend (Inside White Box) */}
            <div className="flex flex-wrap gap-x-4 gap-y-2 mt-4 pt-4 border-t border-slate-200">
              {activeGoals.map((g, i) => (
                <div key={i} className="flex items-center gap-1.5">

                  <span className="text-[10px] font-black text-slate-900 uppercase truncate max-w-[100px]">{g.title}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Global Progress & Metrics (Outside on Glass - "As it is" but with Black Text) */}
          <div className="mt-8 px-1">
            <div className="grid grid-cols-2 gap-8 mb-6">
              <div>
                <div className="text-2xl font-black text-slate-900 tracking-tighter">${(metrics.totalSaved || 0).toLocaleString()}</div>
                <div className="text-[10px] font-black text-slate-900 uppercase tracking-tighter">Total Saved</div>
              </div>
              <div>
                <div className="text-2xl font-black text-slate-900 tracking-tighter flex items-baseline gap-1">
                  ${(metrics.monthlyRate || 0).toLocaleString()}<span className="text-xs text-slate-900/60 font-black">/mo</span>
                </div>
                <div className="text-[10px] font-black text-slate-900 uppercase tracking-tighter">Contribution Rate</div>
              </div>
            </div>

            {/* Global Goal Progress Bar */}
            <div className="mt-1">
              <div className="flex justify-between items-center mb-1.5">
                <span className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Global Goal Progress</span>
                <span className="text-[12px] font-black text-slate-900">
                  {Math.round((metrics.totalSaved / (metrics.totalTarget || 1)) * 100)}%
                </span>
              </div>
              <div className="h-2.5 w-full bg-white/20 rounded-full overflow-hidden border border-white/10 shadow-inner">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, (metrics.totalSaved / (metrics.totalTarget || 1)) * 100)}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className="h-full bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-full shadow-[0_0_15px_rgba(16,185,129,0.4)]"
                />
              </div>
              <div className="flex justify-between mt-2 text-[10px] font-black text-slate-900 uppercase tracking-tighter">
                <span>${(metrics.totalSaved || 0).toLocaleString()} saved</span>
                <span>Target: ${(metrics.totalTarget || 0).toLocaleString()}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Refactored ScatterInsightsCard
const ScatterInsightsCard = ({ transactions }) => {
  const [viewMode, setViewMode] = useState('scatter'); // 'scatter' or 'merchants'
  const [showReportBuilder, setShowReportBuilder] = useState(false);
  const [merchantTimeRange, setMerchantTimeRange] = useState("30d");
  const [showAllMerchantsModal, setShowAllMerchantsModal] = useState(false);

  const scatterData = useMemo(() => {
    if (!Array.isArray(transactions) || transactions.length === 0) {
      return [];
    }

    return transactions.map((tx) => {
      const date = new Date(tx.date || tx.posted_at || tx.created_at);
      const amount = Math.abs(Number(tx.amount || 0));

      const daysSince = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
      const category = tx.category || tx.merchant_name || 'Other';
      const baseValue = amount;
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

  const hasData = scatterData.length > 0;

  return (
    <div className="relative rounded-2xl h-full bg-white border border-slate-200 shadow-xl">

      <Card className="relative z-10 bg-transparent shadow-none border-0 h-full flex flex-col">
        <CardHeader className="p-6 pb-2">
          <div className="flex items-start justify-between gap-4">
            <div className="max-w-[280px]">
              <CardTitle className="text-lg font-bold text-slate-900 tracking-tight">
                {viewMode === 'scatter' ? 'Scatter Diagram' : 'Top Merchants'}
              </CardTitle>

            </div>

            <div className="flex items-center gap-2">
              <div className="relative inline-flex items-center bg-slate-100/50 rounded-lg p-1 gap-1 border border-slate-200/50">
                <span
                  className={`absolute h-[calc(100%-8px)] bg-purple-600 rounded-md shadow-sm transition-all duration-300 ease-in-out ${viewMode === 'scatter'
                    ? 'left-1'
                    : 'left-[calc(50%+4px)]'
                    }`}
                  style={{ width: 'calc(50% - 6px)' }}
                />
                <button
                  onClick={() => setViewMode('scatter')}
                  className={`relative px-4 py-1.5 text-[10px] font-black uppercase rounded-md transition-colors duration-300 z-10 ${viewMode === 'scatter' ? 'text-white' : 'text-slate-500 hover:text-slate-900'}`}
                >
                  Scatter
                </button>
                <button
                  onClick={() => setViewMode('merchants')}
                  className={`relative px-4 py-1.5 text-[10px] font-black uppercase rounded-md transition-colors duration-300 z-10 ${viewMode === 'merchants' ? 'text-white' : 'text-slate-500 hover:text-slate-900'}`}
                >
                  Merchants
                </button>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowReportBuilder(true)}
                className="bg-white/60 hover:bg-white border-slate-200 text-slate-600 hover:text-purple-600 rounded-lg h-9 w-9 p-0 flex items-center justify-center transition-all duration-300 shadow-sm"
                title="Report Builder"
              >
                <FileText className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-6 pt-2 pb-6 flex-1 flex flex-col">
          <div className="flex-1 overflow-visible">
            {viewMode === 'scatter' ? (
              !hasData ? (
                <div className="flex h-full items-center justify-center text-xs text-slate-400 font-bold uppercase">
                  No transaction data available.
                </div>
              ) : (
                <div className="w-full h-[380px]">
                  <Chart config={chartConfig} className="w-full h-full">
                    <ScatterChart margin={{ top: 20, right: 45, bottom: 50, left: 35 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis
                        type="number"
                        dataKey="x"
                        name="Days Since"
                        stroke="#94a3b8"
                        fontSize={10}
                        tickLine={true}
                        axisLine={true}
                        tick={{ fill: '#64748b', fontWeight: 600 }}
                        tickMargin={10}
                      >
                        <Label
                          value="Days since Transaction"
                          offset={-25}
                          position="insideBottom"
                          className="text-[9px] font-black uppercase tracking-tighter fill-slate-400"
                          style={{ textAnchor: 'middle' }}
                        />
                      </XAxis>
                      <YAxis
                        type="number"
                        dataKey="amount"
                        name="Value"
                        stroke="#94a3b8"
                        fontSize={10}
                        tickLine={true}
                        axisLine={true}
                        tick={{ fill: '#64748b', fontWeight: 600 }}
                        tickFormatter={(value) => `$${value}`}
                        tickMargin={8}
                        dx={-5}
                      >
                        <Label
                          value="Value ($)"
                          angle={-90}
                          position="insideLeft"
                          offset={-10}
                          className="text-[9px] font-black uppercase tracking-tighter fill-slate-400"
                          style={{ textAnchor: 'middle' }}
                        />
                      </YAxis>
                      <ZAxis type="number" dataKey="z" range={[50, 400]} />
                      <ChartTooltip
                        cursor={{ strokeDasharray: '3 3' }}
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl p-3 shadow-2xl scale-90">
                                <p className="font-black text-slate-900 text-xs mb-1 truncate max-w-[150px]">{data.merchant}</p>
                                <div className="space-y-0.5 text-[10px] font-bold text-slate-500 uppercase tracking-tighter">
                                  <p>Amt: <span className="text-slate-900">${data.amount.toLocaleString()}</span></p>
                                  <p>Date: <span className="text-slate-900">{data.date}</span></p>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Scatter
                        data={scatterData}
                        fill="#9333ea"
                        fillOpacity={0.6}
                        stroke="#9333ea"
                        strokeWidth={1}
                      />
                    </ScatterChart>
                  </Chart>
                </div>
              )
            ) : (
              <TopMerchantsList
                transactions={transactions}
                timeRange={merchantTimeRange}
                setTimeRange={setMerchantTimeRange}
                onViewAll={() => setShowAllMerchantsModal(true)}
              />
            )}
          </div>

        </CardContent>
      </Card>

      {/* Report Builder Dialog */}
      <Dialog open={showReportBuilder} onOpenChange={setShowReportBuilder}>
        <DialogContent className="sm:max-w-2xl bg-white/95 backdrop-blur-2xl border-white/40 shadow-2xl rounded-[32px] p-0 overflow-hidden [&>button]:hidden">
          <CustomReportBuilder transactions={transactions} onClose={() => setShowReportBuilder(false)} />
        </DialogContent>
      </Dialog>

      {/* Re-use View All Merchants Logic */}
      <Dialog open={showAllMerchantsModal} onOpenChange={setShowAllMerchantsModal}>
        <DialogContent className="sm:max-w-3xl max-h-[85vh] overflow-hidden flex flex-col p-6 rounded-[32px]">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-xl font-black text-slate-900">All Spending Locations</DialogTitle>

          </DialogHeader>
          <div className="flex-1 overflow-y-auto pr-2">
            <MerchantAnalysis transactions={transactions} standalone={true} />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Time-of-Day Spend Distribution Component
const TimeOfDaySpendDistribution = ({ transactions }) => {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const periods = ["Morning", "Day", "Evening", "Night"];

  const { heatData, maxIntensity } = useMemo(() => {
    // Initial 7x8 grid (7 days, 8 cells/day)
    // Structure: dayIndex -> cellIndex -> { value, merchants: [] }
    const grid = Array.from({ length: 7 }, () =>
      Array.from({ length: 8 }, () => ({ value: 0, merchants: [] }))
    );

    if (!transactions || transactions.length === 0) {
      return { heatData: grid, maxIntensity: 1 };
    }

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    transactions.forEach(tx => {
      if (isCreditTransaction(tx)) return; // Skip income

      // Prioritize timestamped dates
      const dateStr = tx.createdAt || tx.posted_at || tx.date;
      const date = new Date(dateStr);

      // Only show spending for the current month
      if (date < startOfMonth || date > now) return;

      const day = date.getDay(); // 0-6 (Sun-Sat)

      let hour = date.getHours();
      const mins = date.getMinutes();
      const secs = date.getSeconds();

      // Fallback: If time is exactly 0:00:00, it's likely a date-only record.
      // Distribute to 12 PM (Day) so it's not lumped in 'Night'
      if (hour === 0 && mins === 0 && secs === 0) {
        hour = 12;
      }

      const amount = Math.abs(Number(tx.amount || 0));
      const name = tx.merchant_name || tx.name || tx.description || "Unknown";

      // Cell Mapping:
      // Morning (6-9, 9-12): Cells 0, 1
      // Day (12-15, 15-18): Cells 2, 3
      // Evening (18-21, 21-00): Cells 4, 5
      // Night (00-03, 03-06): Cells 6, 7

      let cellIdx;
      if (hour >= 6 && hour < 12) {
        cellIdx = hour < 9 ? 0 : 1;
      } else if (hour >= 12 && hour < 18) {
        cellIdx = hour < 15 ? 2 : 3;
      } else if (hour >= 18 && hour <= 23) {
        cellIdx = hour < 21 ? 4 : 5;
      } else {
        cellIdx = hour < 3 ? 6 : 7;
      }

      const cell = grid[day][cellIdx];
      cell.value += amount;
      cell.merchants.push({ name, amount });
    });

    // Sort and find max for normalization
    let max = 1;
    grid.forEach(row => {
      row.forEach(cell => {
        if (cell.value > max) max = cell.value;
        // Sort merchants per cell
        cell.merchants.sort((a, b) => b.amount - a.amount);
      });
    });

    return { heatData: grid, maxIntensity: max };
  }, [transactions]);

  const getColor = (val) => {
    if (val === 0) return "bg-slate-100/30";
    const ratio = Math.sqrt(val / maxIntensity);
    if (ratio < 0.25) return "bg-amber-100/40";
    if (ratio < 0.45) return "bg-amber-200";
    if (ratio < 0.65) return "bg-amber-400";
    if (ratio < 0.85) return "bg-orange-500";
    return "bg-orange-700";
  };

  const getDynamicColor = (val) => {
    if (!val || val === 0) return {};
    const ratio = Math.sqrt(val / maxIntensity);
    // Transitioning from light yellow-gold (55) to deep orange-red (15)
    const hue = 50 - ratio * 35;
    const saturation = 70 + ratio * 30; // Get more vibrant as it heats up
    const lightness = 95 - ratio * 40;
    return { backgroundColor: `hsl(${hue}, ${Math.min(100, saturation)}%, ${lightness}%)` };
  };

  const getTimeRange = (groupIndex, subIndex) => {
    const hours = [
      "6 AM - 9 AM", "9 AM - 12 PM",
      "12 PM - 3 PM", "3 PM - 6 PM",
      "6 PM - 9 PM", "9 PM - 12 AM",
      "12 AM - 3 AM", "3 AM - 6 AM"
    ];
    return hours[groupIndex * 2 + subIndex];
  };

  // Custom Local Tooltip Component
  const HeatTooltip = ({ day, groupIndex, subIndex, data, dayIdx, colIdx }) => {
    if (!data || data.value === 0) return null;
    const topMerchants = data.merchants.slice(0, 3);

    // Dynamic Positioning Logic
    let positionClass = "";

    // For Wednesday (the middle row) or when specifically tight, show to the side
    if (dayIdx === 3) {
      // User specifically wants "Day" (colIdx 2, 3) to show ABOVE
      if (colIdx === 2 || colIdx === 3) {
        positionClass = "bottom-full mb-2 left-1/2 -translate-x-1/2";
      } else {
        // Others on Wed show to the side
        positionClass = colIdx < 4
          ? "left-full ml-4 top-1/2 -translate-y-1/2"
          : "right-full mr-4 top-1/2 -translate-y-1/2";
      }
    } else {
      // Standard Flip Logic
      const vertical = dayIdx < 3 ? "top-full mt-2" : "bottom-full mb-2";
      let horizontal = "left-1/2 -translate-x-1/2";
      if (colIdx < 2) horizontal = "left-0";
      if (colIdx >= 4) horizontal = "right-0";
      positionClass = `${vertical} ${horizontal}`;
    }

    return (
      <div className={`absolute ${positionClass} p-3 bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl shadow-2xl min-w-[180px] z-[100] animate-in fade-in zoom-in duration-200 pointer-events-none`}>
        <div className="flex items-center justify-between mb-2 pb-1 border-b border-slate-200">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{day}</span>
          <span className="text-[10px] font-bold text-slate-500">{getTimeRange(groupIndex, subIndex)}</span>
        </div>

        <div className="mb-2">
          <div className="text-[14px] font-black text-slate-900">${data.value.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
          <div className="text-[9px] font-bold text-slate-400 uppercase tracking-tight italic">Total Spent</div>
        </div>

        {topMerchants.length > 0 && (
          <div className="space-y-1">
            <div className="text-[9px] font-black text-slate-400 uppercase border-b border-slate-50 pb-0.5">Top Spends</div>
            {topMerchants.map((m, i) => (
              <div key={i} className="flex justify-between items-center gap-2">
                <span className="text-[9px] font-bold text-slate-600 truncate max-w-[100px]">{m.name}</span>
                <span className="text-[9px] font-bold text-slate-400 tabular-nums">${m.amount.toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const [hoveredCell, setHoveredCell] = useState(null); // { dayIdx, groupIdx, subIdx }

  return (
    <div className="h-full flex flex-col pt-1 px-6 pb-0">
      <div className="mb-3.5 flex items-center justify-between">
        <h3 className="text-lg font-bold text-slate-700 tracking-tight mb-0">Monthly Activity Distribution</h3>
      </div>

      <div className="flex-1 w-full overflow-hidden">
        <div className="w-full border border-slate-300 rounded-xl overflow-hidden bg-slate-50 shadow-inner transition-all duration-300">
          <div className="grid grid-cols-[60px_1fr] divide-x divide-slate-300 bg-slate-50/50 border-b border-slate-300">
            {/* Corner Header */}
            <div className="h-10 flex items-center justify-center">
            </div>
            {/* Period Headers */}
            <div className="grid grid-cols-4 divide-x divide-slate-300">
              {periods.map(p => (
                <div key={p} className="flex flex-col items-center justify-center h-10">
                  <span className="text-[12px] font-black text-slate-700 tracking-tight leading-none uppercase">{p}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-300">
            {days.map((day, dIdx) => (
              <div key={day} className="grid grid-cols-[60px_1fr] divide-x divide-slate-300 h-10">
                <div className="flex items-center justify-center text-[10px] font-black text-slate-500 uppercase tracking-tighter bg-slate-50/30">
                  {day}
                </div>
                <div className="grid grid-cols-4 divide-x divide-slate-300">
                  {[0, 1, 2, 3].map((groupIndex) => (
                    <div key={groupIndex} className="flex p-1 gap-1">
                      {[0, 1].map((subIndex) => {
                        const cellData = heatData[dIdx][groupIndex * 2 + subIndex];
                        const isHovered = hoveredCell?.dayIdx === dIdx && hoveredCell?.groupIdx === groupIndex && hoveredCell?.subIdx === subIndex;

                        return (
                          <div
                            key={subIndex}
                            className={`relative flex-1 rounded-md transition-all duration-300 cursor-pointer hover:scale-105 hover:ring-2 hover:ring-slate-400 hover:z-20`}
                            style={getDynamicColor(cellData.value)}
                            onMouseEnter={() => setHoveredCell({ dayIdx: dIdx, groupIdx: groupIndex, subIdx: subIndex })}
                            onMouseLeave={() => setHoveredCell(null)}
                          >
                            {isHovered && (
                              <HeatTooltip
                                day={day}
                                groupIndex={groupIndex}
                                subIndex={subIndex}
                                data={cellData}
                                dayIdx={dIdx}
                                colIdx={groupIndex * 2 + subIndex}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Scale moved below the box */}
        <div className="flex items-center justify-center gap-4 mt-5 mb-3">
          <span className="text-[11px] font-black text-slate-500 uppercase tracking-widest">Quiet</span>
          <div className="flex gap-1.5">
            <div className="w-5 h-3.5 rounded-[3px] bg-amber-100/40" />
            <div className="w-5 h-3.5 rounded-[3px] bg-amber-200" />
            <div className="w-5 h-3.5 rounded-[3px] bg-amber-400" />
            <div className="w-5 h-3.5 rounded-[3px] bg-orange-500" />
            <div className="w-5 h-3.5 rounded-[3px] bg-orange-700" />
          </div>
          <span className="text-[11px] font-black text-slate-500 uppercase tracking-widest">Peak</span>
        </div>
      </div>
    </div>
  );
};

// Advanced Insights Toggle Card (Right)
const AdvancedInsightsToggleCard = ({ transactions }) => {
  const [insightMode, setInsightMode] = useState('velocity'); // 'velocity', 'split', or 'time'

  return (
    <div className="relative rounded-2xl h-full bg-white border border-slate-200 shadow-xl">

      <Card className="relative z-10 bg-transparent shadow-none border-0 h-full flex flex-col">
        <CardHeader className="p-6 pb-1">
          <div className="flex items-center justify-between">
            <div className="max-w-[150px]">
              <CardTitle className="text-lg font-bold text-slate-900 tracking-tight mb-0">Advanced Trends</CardTitle>

            </div>

            <div className="relative inline-flex items-center bg-slate-100 rounded-lg p-0.5 gap-0.5 border border-slate-200 shadow-inner scale-90 origin-right">
              <button
                onClick={() => setInsightMode('velocity')}
                className={`px-2 py-1 text-[8px] font-black uppercase rounded-md transition-all duration-300 ${insightMode === 'velocity' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Velocity
              </button>
              <button
                onClick={() => setInsightMode('split')}
                className={`px-2 py-1 text-[8px] font-black uppercase rounded-md transition-all duration-300 ${insightMode === 'split' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Split
              </button>
              <button
                onClick={() => setInsightMode('time')}
                className={`px-2 py-1 text-[8px] font-black uppercase rounded-md transition-all duration-300 ${insightMode === 'time' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Time
              </button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 pt-1 h-[440px]">
          {insightMode === 'velocity' ? (
            <SpendingVelocityChart transactions={transactions} />
          ) : insightMode === 'split' ? (
            <FixedVsDiscretionaryChart transactions={transactions} />
          ) : (
            <TimeOfDaySpendDistribution transactions={transactions} />
          )}
        </CardContent>
      </Card>
    </div>
  );
};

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

  // This part is inside the Layout in original file, I need to check where KPITile is rendered.
  // Let's modify the place where kpiData is defined or used to include the fetched data.

  const kpiData = useMemo(() => {
    // Process trends for sparklines
    const processTrend = (data) => data?.map(item => ({ value: item.value || 0 })) || [];

    // Use fetched data if available, otherwise fall back on calculated or summary
    const wealthTrend = analyticsSummary?.trends?.wealthVelocity || [];

    // Inject refunds into wealth Velocity chart data for display in tile
    const wealthChartData = processTrend(wealthTrend);
    // @ts-ignore
    wealthChartData.refundTotal = refundsData?.totalRefunds || 0;

    return {
      wealthVelocity: {
        value: analyticsSummary?.wealthVelocity ?? "0", // Fallback
        trend: analyticsSummary?.trends?.wealthVelocity?.[analyticsSummary.trends.wealthVelocity.length - 1]?.value || 0,
        chartData: wealthChartData
      },
      savingsRate: {
        // Use the specific API data if available
        value: savingsRateData?.rate !== undefined ? savingsRateData.rate : (analyticsSummary?.savingsRate ?? 0),
        chartData: processTrend(analyticsSummary?.trends?.savingsRate)
      },
      budgetUtilization: {
        value: analyticsSummary?.budgetUtilization ?? 0,
        trend: analyticsSummary?.trends?.budgetStatus?.[analyticsSummary.trends.budgetStatus.length - 1]?.value || 0,
        daysRemaining: 7
      },
      totalRefunds: {
        value: refundsData?.totalRefunds !== undefined ? refundsData.totalRefunds : (analyticsSummary?.totalRefunds ?? 0),
        chartData: processTrend(analyticsSummary?.trends?.refunds)
      }
    };
  }, [analyticsSummary, savingsRateData, refundsData]);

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

  // --- Spending Pace Data State ---
  const [spendingPaceData, setSpendingPaceData] = useState(null);

  useEffect(() => {
    const fetchSpendingPace = async () => {
      try {
        const response = await AnalyticsService.getSpendingPace();
        if (response.data?.success) {
          setSpendingPaceData(response.data.data);
        }
      } catch (error) {
        console.error("Failed to fetch spending pace:", error);
      }
    };
    fetchSpendingPace();
  }, []);
  // --- End Spending Pace Data State ---









  const { bills } = useBills({}, isAuthenticated);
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
    // Use the combined transactions + receipts for more accuracy
    const txs = transactionsForScatter || [];

    let monthlyIncome = 0;
    let monthlyExpenses = 0;
    let totalRefunds = 0;
    txs.forEach(tx => {
      const amount = Number(tx.amount || 0);
      const type = String(tx.type || '').toLowerCase();
      const category = String(tx.category || '').toLowerCase();
      const isRefund = tx.isRefund || type === 'refund' || category.includes('refund');

      // Logic from transactionClassification: 
      // Negative amount is usually income (credit), Positive is expense (debit)
      // EXCEPT for receipts which are force-negated in transactionsForScatter but should be treated as expenses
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
    const savingsRate = totalInflow > 0 ? Math.round((savingsAmount / totalInflow) * 100) : 0;

    // 3. Budget Adherence (against bills)
    const fixedCosts = (bills || []).reduce((sum, b) => sum + (Number(b.amount) || 0), 0);
    const budgetUtilization = fixedCosts > 0 ? Math.min(Math.round((monthlyExpenses / fixedCosts) * 100), 100) : 0;

    // 4. Runway / Cushion
    const runwayDays = Number(baseForecast?.runway?.runwayDays ?? forecastData?.runwayDays ?? 0);

    // Health Score Logic (same as BudgetDashboard)
    const expenseRatio = monthlyIncome > 0 ? (monthlyExpenses / monthlyIncome) * 100 : 0;
    let expenseScore = expenseRatio <= 50 ? 40 : expenseRatio <= 70 ? 30 : expenseRatio <= 90 ? 20 : expenseRatio <= 100 ? 10 : 0;
    let savingsScore = savingsRate >= 20 ? 30 : savingsRate >= 15 ? 25 : savingsRate >= 10 ? 20 : savingsRate >= 5 ? 15 : savingsRate > 0 ? 10 : 0;
    let budgetScore = budgetUtilization <= 80 ? 20 : budgetUtilization <= 90 ? 18 : budgetUtilization <= 100 ? 15 : budgetUtilization <= 110 ? 10 : 10; // min 10
    let emergencyFundScore = runwayDays >= 90 ? 10 : runwayDays >= 60 ? 8 : runwayDays >= 30 ? 5 : 0;

    const totalScore = expenseScore + savingsScore + budgetScore + emergencyFundScore;
    const roundedScore = Math.round(Math.max(0, Math.min(100, totalScore)));
    const healthLevel = roundedScore >= 80 ? 'Excellent' : roundedScore >= 65 ? 'Good' : roundedScore >= 50 ? 'Fair' : 'Poor';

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
        <div className="-mt-3 mb-2 pb-3 border-b border-gray-300 -mx-6 px-6">
          <h1 className="text-lg font-bold text-gray-900 mb-1">Analytics</h1>
          <p className="text-[13.5px] text-gray-600 font-medium leading-tight">
            Deep dive into spending patterns, trends, and financial behavior
          </p>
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
                        score={healthScoreData ? healthScoreData.score : financialMetrics.score}
                        healthLevel={healthScoreData ? healthScoreData.level : financialMetrics.healthLevel}
                        drivers={healthScoreData ? healthScoreData.drivers : []}
                      />
                    </div>

                    {/* Right Column: Insights Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Column 1: Primary Insights (Left) */}
                      <div className="space-y-6 flex flex-col">
                        <SpendingPaceCard
                          trend={spendingPaceData ? spendingPaceData.trend_percentage : (kpiData.budgetUtilization?.value || 0)}
                          daysRemaining={spendingPaceData ? spendingPaceData.days_until_limit : (kpiData.budgetUtilization?.daysRemaining || 7)}
                          status={spendingPaceData ? spendingPaceData.status : 'faster'}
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
                        <SavingsRateCard rate={kpiData.savingsRate?.value || 0} />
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
                            subValue="Income vs Expense Ratio"
                            icon={Zap}
                            color="#8b5cf6"
                            trend={Number(kpiData.wealthVelocity?.trend || 0)}
                            iconBg="bg-violet-100"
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
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    whileHover={{ y: -5 }}
                  >
                    <CashFlowForecastCard
                      transactions={transactionsForScatter}
                      apiForecast={forecastData}
                      realBalance={currentBalance}
                      totalRefunds={kpiData.totalRefunds?.value}
                    />
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.1 }}
                    whileHover={{ y: -5 }}
                  >
                    <DebtCreditUtilizationCard />
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.2 }}
                    whileHover={{ y: -5 }}
                  >
                    <SavingsInvestmentCard goals={goals} />
                  </motion.div>
                </div>
              </>
            )}
          </div>
        </div>
      </PageWrapper>

      <SpendingBreakdownDialog
        isOpen={showSpendingModal}
        onOpenChange={setShowSpendingModal}
        data={categorySpendingData}
      />

      <Dialog open={showTrends} onOpenChange={setShowTrends}>
        <DialogContent className="sm:max-w-4xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black tracking-tight">Financial Trends</DialogTitle>
            <DialogDescription className="text-sm font-black text-slate-500 uppercase tracking-widest">
              Spending Patterns Over Time
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <TimeTrendLineChart transactions={transactionsForScatter} isModal={true} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}


