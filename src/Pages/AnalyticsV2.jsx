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
} from "recharts";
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
import { AnalyticsService } from "../services/api/analyticsService";
import { CashFlowService } from "../services/api/cashFlowService";
import { useAuth } from "../services/auth/AuthContext";
import { useBills } from "../hooks/useBills";
import { useGoals } from "../hooks/useGoals";
import { useTransactions } from "../hooks/useTransactions";
import { useReceipts } from "../hooks/useReceipts";
import PageWrapper from "../components/layout/PageWrapper";
import "jspdf-autotable";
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
  ChevronRight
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

const FinancialHealthScoreHub = ({ score, healthLevel }) => {
  const getGradientColors = (s) => {
    if (s < 50) {
      // Critical Red Palette
      return {
        primary: "#ef4444",   // Red-500
        secondary: "#991b1b", // Red-800
        accent: "#f87171",    // Red-400
        glow: "rgba(239, 68, 68, 0.25)"
      };
    } else if (s < 75) {
      // Cautionary Amber/Orange Palette
      return {
        primary: "#f59e0b",   // Amber-500
        secondary: "#b45309", // Amber-700
        accent: "#fbbf24",    // Amber-400
        glow: "rgba(245, 158, 11, 0.25)"
      };
    } else {
      // Optimal Emerald Green Palette
      return {
        primary: "#10b981",   // Emerald-500
        secondary: "#065f46", // Emerald-800
        accent: "#34d399",    // Emerald-400
        glow: "rgba(16, 185, 129, 0.25)"
      };
    }
  };

  const colors = getGradientColors(score);
  const size = 310; // Slightly bigger as requested
  const center = size / 2;
  const radius = 100; // Slightly increased
  const strokeWidth = 37; // Slightly increased
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center relative pt-0 px-4">
      <div className="relative" style={{ width: size, height: size }}>
        {/* Main 3D Circle SVG */}
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="transform -rotate-90 overflow-visible">
          <defs>
            {/* Soft Outer Bloom */}
            <filter id="outerBloom" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="12" result="blur" />
              <feFlood floodColor={colors.primary} floodOpacity="0.25" result="glow" />
              <feComposite in="glow" in2="blur" operator="in" />
              <feComposite in="SourceGraphic" operator="over" />
            </filter>

            {/* Tubular Volume Gradient */}
            <linearGradient id="bubbleGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={colors.accent} />
              <stop offset="45%" stopColor={colors.primary} />
              <stop offset="100%" stopColor={colors.secondary} />
            </linearGradient>

            {/* Specular Highlight (The 'Shine') */}
            <linearGradient id="shineGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="white" stopOpacity="0.7" />
              <stop offset="50%" stopColor="white" stopOpacity="0" />
            </linearGradient>

            {/* Inner Depth Shadow */}
            <filter id="innerVolume">
              <feOffset dx="-4" dy="6" />
              <feGaussianBlur stdDeviation="8" result="blur" />
              <feComposite operator="out" in="SourceGraphic" in2="blur" result="inverse" />
              <feFlood floodColor="#000" floodOpacity="0.4" result="color" />
              <feComposite operator="in" in="color" in2="inverse" result="shadow" />
              <feComposite operator="over" in="shadow" in2="SourceGraphic" />
            </filter>
          </defs>

          {/* Outer Boundary "Glass Tray" */}
          <circle
            cx={center}
            cy={center}
            r={radius + (strokeWidth / 2) + 6}
            fill={`${colors.primary}0D`} // 0D = 5% opacity
            stroke={`${colors.primary}33`} // 33 = 20% opacity
            strokeWidth="1"
            className="drop-shadow-sm"
          />

          {/* Background Shadow */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="rgba(0,0,0,0.06)"
            strokeWidth={strokeWidth + 4}
            className="blur-[6px]"
          />

          {/* The Track (Empty Part of Ring) */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="#f8fafc"
            strokeWidth={strokeWidth}
          />

          {/* The Progress Bubble (The Donut) */}
          <motion.circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="url(#bubbleGradient)"
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 2.2, ease: [0.34, 1.56, 0.64, 1] }} // Spring-y feel
            strokeLinecap="round"
            filter="url(#innerVolume)"
          />

          {/* Top Edge Specular Shine */}
          <motion.circle
            cx={center}
            cy={center}
            r={radius - 12}
            fill="none"
            stroke="white"
            strokeWidth="3"
            strokeDasharray={circumference * 0.25}
            strokeDashoffset={circumference * 0.1}
            className="opacity-40"
            strokeLinecap="round"
          />

          {/* Radial Inner Separator Ring */}
          <circle
            cx={center}
            cy={center}
            r={radius - (strokeWidth / 2) - 8}
            fill="white"
            stroke="#f1f5f9"
            strokeWidth="1"
            className="shadow-sm"
          />
        </svg>

        {/* Center Score Display */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1, duration: 0.8 }}
            className="flex flex-col items-center"
          >
            <div className="flex flex-col items-center mb-0">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight leading-tight">
                Financial Health
              </span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight leading-tight">
                Score:
              </span>
            </div>
            <span className="text-[60px] font-black text-slate-900 leading-none tracking-tight">
              {score}
            </span>
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 1.5 }}
              className="mt-1 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest text-white shadow-sm"
              style={{ backgroundColor: colors.primary }}
            >
              {healthLevel}
            </motion.div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

const KPITile = ({ title, value, subValue, icon: Icon, color, trend, iconBg, chartData, chartColor, isGlassy }) => {
  return (
    <div className="relative p-3 rounded-2xl group overflow-hidden transition-all duration-300 hover:translate-y-[-2px] hover:shadow-lg flex items-center justify-between min-h-[85px]"
      style={{
        backgroundColor: isGlassy ? 'rgba(255, 255, 255, 0.45)' : 'rgba(255, 255, 255, 0.7)',
        backdropFilter: isGlassy ? 'blur(12px) saturate(120%)' : 'none',
        WebkitBackdropFilter: isGlassy ? 'blur(12px) saturate(120%)' : 'none',
        border: isGlassy ? '1.5px solid rgba(255, 255, 255, 0.6)' : '1px solid rgba(255, 255, 255, 0.4)',
        boxShadow: isGlassy ? '0 8px 32px 0 rgba(31, 38, 135, 0.07)' : '0 8px 24px -10px rgba(0,0,0,0.04)'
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
          <div className={`p-1.5 rounded-xl ${iconBg} shadow-sm group-hover:scale-110 transition-transform duration-300`}>
            <Icon className={`w-3.5 h-3.5 ${color}`} />
          </div>
          <h3 className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">{title}</h3>
        </div>

        <div className="space-y-0.5">
          <div className="text-xl font-black text-slate-900 tracking-tight flex items-baseline gap-1.5">
            {value}
            {trend && (
              <span className={`flex items-center gap-0.5 text-[8px] font-bold px-1 py-0.5 rounded-full ${trend > 0 ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                {trend > 0 ? <ArrowUpRight className="w-2 h-2" /> : <ArrowDownRight className="w-2 h-2" />}
                {Math.abs(trend)}%
              </span>
            )}
          </div>
          <div className="text-[8px] font-medium text-slate-400">{subValue}</div>
        </div>
      </div>

      {/* Sparkline Chart on the Right */}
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
    </div>
  );
};

// Map 0–1 ratio to heat color from green → yellow → red
const getHeatColor = (ratio) => {
  const t = Math.max(0, Math.min(1, ratio || 0));
  // 0 = green (120deg), 1 = red (0deg)
  const hue = 120 - 120 * t;
  return `hsl(${hue}, 80%, 45%)`;
};

// Category Pie Chart Component
const CategoryPieChart = ({ transactions }) => {
  const [showTrends, setShowTrends] = useState(false);
  const categoryData = useMemo(() => {
    if (!transactions || transactions.length === 0) return [];

    const categoryMap = new Map();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    transactions.forEach((tx) => {
      const txDate = new Date(tx.date || tx.createdAt || tx.posted_at);
      if (txDate < thirtyDaysAgo) return;

      const amount = Math.abs(Number(tx.amount || 0));
      if (amount <= 0) return;

      const category = tx.category || tx.personal_finance_category?.primary || "Other";
      const current = categoryMap.get(category) || 0;
      categoryMap.set(category, current + amount);
    });

    // Calculate total first
    const allCategories = Array.from(categoryMap.entries()).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value: Math.round(value),
    }));

    const total = allCategories.reduce((sum, item) => sum + item.value, 0);

    // Filter categories that are more than 5% of total
    const filteredCategories = allCategories.filter((item) => {
      const percentage = (item.value / total) * 100;
      return percentage >= 5;
    });

    const colors = ["#3B82F6", "#8B5CF6", "#EC4899", "#F59E0B", "#10B981", "#6366F1", "#EF4444", "#14B8A6"];

    return filteredCategories
      .map((item, index) => ({
        ...item,
        color: colors[index % colors.length],
      }))
      .sort((a, b) => b.value - a.value);
  }, [transactions]);

  const total = categoryData.reduce((sum, item) => sum + item.value, 0);

  return (
    <div
      className="relative rounded-[32px] h-full overflow-hidden"
      style={{
        backgroundColor: "rgba(100, 116, 180, 0.25)", // Lightened background
        backdropFilter: "blur(15px) saturate(130%)",
        WebkitBackdropFilter: "blur(15px) saturate(130%)",
        border: "1px solid rgba(255, 255, 255, 0.6)",
        boxShadow: "0 8px 32px 0 rgba(0, 0, 0, 0.2)",
      }}
    >
      {/* Shiny effect overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-transparent rounded-[32px] pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent rounded-t-[32px] pointer-events-none" />

      <Card className="relative z-10 bg-transparent shadow-none border-0 h-full flex flex-col">
        <CardHeader className="p-6 pb-2">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-[15px] font-black text-white tracking-tight whitespace-nowrap drop-shadow-md">
                Category Analysis
              </CardTitle>
              <p className="text-[10px] text-white font-bold drop-shadow-sm">Spending by major categories</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-6 px-2.5 rounded-full bg-white border-slate-200 hover:bg-white/90 text-slate-900 transition-all shadow-sm group mt-0.5 mr-[-12px]"
              onClick={() => setShowTrends(true)}
            >
              <TrendingUp className="w-2.5 h-2.5 text-purple-600 group-hover:scale-110 transition-transform" />
              <span className="ml-1 text-[9px] font-bold">Trends</span>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-6 pt-0 flex-1 flex flex-col justify-between">
          {categoryData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-white/50">
              No category data available
            </div>
          ) : (
            <>
              <div className="flex-1 flex items-center justify-center min-h-[260px]">
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart margin={{ top: 20, right: 70, left: 70, bottom: 20 }}>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={70}
                      paddingAngle={5}
                      labelLine={false}
                      label={({ cx, cy, midAngle, innerRadius, outerRadius, percent, index }) => {
                        const RADIAN = Math.PI / 180;
                        const radius = outerRadius + 15;
                        const x = cx + radius * Math.cos(-midAngle * RADIAN);
                        const y = cy + radius * Math.sin(-midAngle * RADIAN);

                        return (
                          <text
                            x={x}
                            y={y}
                            fill={categoryData[index].color}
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
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip
                      offset={-10}
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          return (
                            <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xl transform -translate-y-full pointer-events-none">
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
              </div>

              <div className="mt-4 mx-[-12px] bg-white/95 rounded-xl p-5 shadow-xl border border-white/20">
                <div className="space-y-3.5">
                  {categoryData.slice(0, 4).map((item, index) => (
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

      {/* Spending Trends Modal */}
      <Dialog open={showTrends} onOpenChange={setShowTrends}>
        <DialogContent className="max-w-4xl p-0 overflow-hidden border-0 bg-slate-50/95 backdrop-blur-xl rounded-[32px] shadow-2xl">
          <div className="p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                <TrendingUp className="w-6 h-6 text-purple-600" />
                Spending Trends
              </h2>
              <p className="text-sm text-slate-500 font-medium">Historical cash flow and behavior patterns over time</p>
            </div>
            <div className="bg-white rounded-[24px] p-6 shadow-sm border border-slate-200/50">
              <TimeTrendLineChart transactions={transactions} isModal />
            </div>
          </div>
        </DialogContent>
      </Dialog>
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

  // Unclassified – let treemap skip instead of showing a generic "Other"
  return null;
};

// Category → Company/Place Spending Treemap Heatmap (TradingView-style)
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
      className="relative rounded-[24px] overflow-hidden"
      style={{
        backgroundColor: "rgba(255, 255, 255, 0.5)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
        border: "1px solid rgba(255, 255, 255, 0.3)",
        boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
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

// Spending Habits Component (The "Card")
const SpendingHabits = ({ transactions }) => {
  const [selectedHabit, setSelectedHabit] = useState(null);

  // Demo habits based on provided image
  const habits = [
    {
      id: "late_night",
      title: "Late-Night Food Delivery",
      icon: "🍔",
      count: 9,
      total: 342,
      trend: 48,
      timeframe: "Mostly between 9–11 PM",
      color: "bg-orange-100 text-orange-600",
      accent: "text-orange-500"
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
      accent: "text-blue-500"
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
      accent: "text-indigo-500"
    }
  ];

  return (
    <div
      className="relative rounded-[32px] h-full overflow-hidden"
      style={{
        backgroundColor: "rgba(255, 255, 255, 0.4)",
        backdropFilter: "blur(24px) saturate(140%)",
        WebkitBackdropFilter: "blur(24px) saturate(140%)",
        border: "1px solid rgba(255, 255, 255, 0.4)",
        boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.05), 0 4px 6px -2px rgba(0, 0, 0, 0.05)",
      }}
    >
      {/* Glossy Texture Overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/30 via-transparent to-transparent pointer-events-none" />

      <Card className="relative z-10 bg-transparent shadow-none border-0 h-full flex flex-col">
        <CardHeader className="p-6 pb-2">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Zap className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <CardTitle className="text-xl font-bold text-slate-800 tracking-tight">
                Spending Habits <span className="text-slate-400 font-medium text-sm ml-1">(Last 30 Days)</span>
              </CardTitle>
              <p className="text-xs text-slate-500 font-medium mt-0.5">Patterns we've noticed based on your behavior</p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6 pt-4 space-y-3 flex-1">
          {habits.map((habit) => (
            <button
              key={habit.id}
              onClick={() => setSelectedHabit(habit)}
              className="w-full text-left p-4 rounded-2xl bg-white/60 border border-white/80 hover:bg-white/90 hover:shadow-md transition-all duration-300 group"
            >
              <div className="flex items-start gap-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl ${habit.color} shadow-sm group-hover:scale-110 transition-transform`}>
                  {habit.icon}
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-slate-800 text-[15px]">{habit.title}</h4>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs font-semibold text-slate-500">
                      {habit.count} times this month · <span className="text-slate-900 font-bold">${habit.total} total</span>
                    </span>
                    {typeof habit.trend === 'number' && (
                      <span className="flex items-center text-[10px] font-bold text-rose-500">
                        <ArrowUpRight className="w-3 h-3" /> {habit.trend}% vs usual
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-medium text-slate-400 mt-0.5">{habit.timeframe}</p>
                </div>
              </div>
            </button>
          ))}
          <div className="pt-2 text-center">
            <Button variant="ghost" className="rounded-2xl text-slate-400 text-xs font-bold hover:bg-slate-50/50">
              View Details <ArrowUpRight className="ml-1 w-3 h-3" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Habit Detail Modal */}
      <Dialog open={!!selectedHabit} onOpenChange={() => setSelectedHabit(null)}>
        <DialogContent className="max-w-md p-0 overflow-hidden border-0 bg-slate-900/95 backdrop-blur-2xl rounded-[32px] shadow-2xl text-white">
          {selectedHabit && (
            <div className="p-8">
              <div className="flex items-center gap-4 mb-8">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl ${selectedHabit.color}`}>
                  {selectedHabit.icon}
                </div>
                <div>
                  <h2 className="text-2xl font-black tracking-tight">{selectedHabit.title}</h2>
                  <p className="text-sm text-slate-400 font-medium">
                    {selectedHabit.count} orders this month · ${selectedHabit.total} total
                  </p>
                </div>
              </div>

              {/* Peak Times Visualization (Simplified Dot pattern) */}
              <div className="relative py-8 border-y border-white/10 mb-8">
                <div className="flex justify-between items-center text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4">
                  <span>JAN</span>
                  <span>12 AM</span>
                </div>
                <div className="flex justify-between gap-1 h-3 mb-8">
                  {[...Array(24)].map((_, i) => (
                    <div
                      key={i}
                      className={`h-2 flex-1 rounded-full transition-all duration-500 ${i > 16 && i < 22 ? 'bg-orange-500 shadow-[0_0_12px_rgba(249,115,22,0.6)] scale-150' : 'bg-white/20'
                        }`}
                    />
                  ))}
                </div>
                <div className="mt-4 flex flex-col items-center">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4">Peak Times</span>
                  <div className="w-full h-8 bg-gradient-to-r from-slate-800 via-orange-500/40 to-slate-800 rounded-lg relative overflow-hidden flex items-center justify-between px-4">
                    <span className="text-[10px] font-bold text-slate-400">6 PM</span>
                    <span className="text-[10px] font-bold text-white">9 PM</span>
                    <span className="text-[10px] font-bold text-slate-400">12 AM</span>
                  </div>
                </div>
              </div>

              <div className="text-center">
                <p className="text-slate-300 text-sm font-medium">
                  This habit made up <span className="text-white font-black text-lg">27%</span> of your discretionary spending this month.
                </p>
              </div>

              <div className="mt-8 flex justify-center gap-2">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className={`w-1.5 h-1.5 rounded-full ${i === 2 ? 'bg-white' : 'bg-white/20'}`} />
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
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
    <div
      className="relative rounded-[32px] h-full overflow-hidden"
      style={{
        backgroundColor: "rgba(255, 255, 255, 0.7)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        border: "1px solid rgba(255, 255, 255, 0.4)",
        boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.05), 0 4px 6px -2px rgba(0, 0, 0, 0.025)",
      }}
    >
      {/* Shiny effect overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[32px] pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[32px] pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[32px] pointer-events-none" />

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
const SpendingHabitsContainer = ({ transactions }) => {
  // Demo habits based on provided image
  const habits = [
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

  const [selectedHabit, setSelectedHabit] = useState(habits[0]);

  return (
    <div
      className="relative rounded-[32px] overflow-hidden border border-white/40 shadow-2xl h-full flex flex-col xl:flex-row"
      style={{
        backgroundColor: "rgba(255, 255, 255, 0.2)",
        backdropFilter: "blur(24px) saturate(140%)",
        WebkitBackdropFilter: "blur(24px) saturate(140%)",
      }}
    >
      {/* Decorative ambient light for the whole box */}
      <div className="absolute -top-24 -right-24 w-64 h-64 bg-purple-500/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-orange-500/10 rounded-full blur-[100px] pointer-events-none" />

      {/* List Column - Left Section */}
      <div className="xl:w-[420px] flex flex-col border-r border-white/20 relative z-10 shrink-0">
        <div className="p-6 pb-2">
          <div className="flex flex-col gap-1">
            <h3 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              Spending Habits <span className="text-[13px] font-medium text-slate-500 mt-1">(Last 30 Days)</span>
            </h3>
            <p className="text-[13px] text-slate-600 font-medium">Patterns we've noticed based on your behavior</p>
          </div>
        </div>

        <div className="p-5 pt-3 space-y-3.5 flex-1 overflow-y-auto">
          {habits.map((habit) => (
            <button
              key={habit.id}
              onClick={() => setSelectedHabit(habit)}
              className={`w-full text-left p-4 rounded-[14px] transition-all duration-300 group border-2 ${selectedHabit?.id === habit.id
                ? 'bg-white shadow-2xl border-white translate-x-1 ring-4 ring-white/20'
                : 'bg-white/95 border-transparent hover:bg-white shadow-lg'
                }`}
            >
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 flex items-center justify-center text-xl drop-shadow-sm group-hover:scale-110 transition-transform">
                  {habit.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-slate-800 text-[14px] mb-1">{habit.title}</h4>
                  <div className="flex items-center gap-x-1.5 text-[11px] whitespace-nowrap">
                    <span className="font-black text-slate-900">
                      {habit.count} {habit.id === 'weekend_rides' ? 'trips' : 'times'} this month
                    </span>
                    <span className="text-slate-400">-</span>
                    <span className="text-slate-900 font-bold">${habit.total} total</span>
                    <span className="text-slate-400">-</span>
                    <span className="text-rose-500 font-bold flex items-center gap-0.5">
                      <span className="text-sm font-black">↑</span>
                      {typeof habit.trend === 'number' ? `+${habit.trend}% vs usual` : habit.trend}
                    </span>
                  </div>
                  <div className="text-[10.5px] text-slate-500 mt-2 font-medium">
                    {habit.timeframe}
                  </div>
                </div>
              </div>
            </button>
          ))}

          <div className="pt-2 flex justify-center pb-2">
            <Button
              variant="custom"
              className="bg-white/95 text-slate-800 font-bold text-[14px] px-10 py-3 rounded-[12px] shadow-xl border border-white/60 hover:bg-white hover:shadow-2xl transition-all group flex items-center gap-2"
            >
              View Details
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
            </Button>
          </div>
        </div>
      </div>

      {/* Detail Column - Right Section */}
      <div
        className="flex-1 flex flex-col relative z-10"
        style={{
          background: "linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(30, 41, 59, 0.95))",
          backdropFilter: "blur(40px)",
          WebkitBackdropFilter: "blur(40px)",
          boxShadow: "inset 0 0 100px rgba(59, 130, 246, 0.1)"
        }}
      >
        <div className="p-6 h-full flex flex-col text-white">
          <div className="flex flex-col items-center mb-6">
            <div className="flex items-center gap-3 mb-2">
              <span className="text-2xl drop-shadow-md">{selectedHabit.icon}</span>
              <h2 className="text-lg font-bold tracking-tight text-white">{selectedHabit.title}</h2>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
              <span className="font-bold text-white">{selectedHabit.count} {selectedHabit.id === 'weekend_rides' ? 'trips' : 'orders'} this month</span>
              <span className="opacity-50">•</span>
              <span className="font-bold text-white">${selectedHabit.total} total</span>
              <span className="opacity-50">•</span>
              <span className="text-orange-400 font-bold flex items-center gap-0.5">
                <span className="text-sm">↑</span>
                {typeof selectedHabit.trend === 'number' ? `+${selectedHabit.trend}% vs usual` : selectedHabit.trend}
              </span>
            </div>
          </div>

          {/* Behavior Timeline Visualization */}
          <div className="flex-1 flex flex-col justify-start gap-12 pt-4">
            <div className="relative px-2 h-20">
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

                    // Logic to follow heatmap height: peak during active periods
                    let heightFactor = 0;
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
                      heightFactor = Math.sin(i * 0.5) * 0.1; // Subtle wave for background
                    }

                    const y = 65 - (Math.max(0, heightFactor) * 50);
                    return { x, y };
                  });

                  return (
                    <>
                      <path
                        d={`M ${points.map(p => `${p.x}% ${p.y}%`).join(' L ')}`}
                        fill="none"
                        stroke="rgba(255,255,255,0.3)"
                        strokeWidth="1.5"
                        style={{ transition: 'all 0.8s ease-in-out' }}
                      />
                      {points.map((p, i) => (
                        <circle
                          key={i}
                          cx={`${p.x}%`}
                          cy={`${p.y}%`}
                          r={3.5}
                          fill="white"
                          filter="url(#glow)"
                          style={{ transition: 'all 0.8s ease-in-out' }}
                        />
                      ))}
                    </>
                  );
                })()}
              </svg>

              <div className="absolute bottom-0 left-0 right-0 border-t border-white/20 flex justify-between items-center text-[10px] font-bold text-white pt-2 px-1">
                <span className="opacity-90">JAN</span>
                <span className="opacity-90">12 AM</span>
              </div>
            </div>

            <div className="flex flex-col items-center">
              <div className="w-full flex items-center gap-3 mb-8">
                <div className="flex-1 h-[0.5px] bg-white/20" />
                <span className="text-[11px] font-bold text-white uppercase tracking-widest whitespace-nowrap">Peak Times</span>
                <div className="flex-1 h-[0.5px] bg-white/20" />
              </div>

              <div className="w-full">
                <div className="flex justify-between gap-1 h-10 items-end mb-3">
                  {[...Array(14)].map((_, i) => {
                    const colors = [
                      'rgba(71, 85, 105, 0.4)', // 6 PM
                      'rgba(71, 85, 105, 0.5)',
                      'rgba(148, 163, 184, 0.6)',
                      'rgba(203, 213, 225, 0.7)',
                      '#e2e8f0', // 8 PM
                      '#fde68a', // Transition to yellow
                      '#fbbf24',
                      '#f59e0b', // 9 PM Peak start
                      '#ea580c', // Bright Orange
                      '#c2410c', // Darker Orange
                      '#9a3412', // Brown/Red
                      '#7c2d12',
                      'rgba(71, 85, 105, 0.6)',
                      'rgba(71, 85, 105, 0.4)'  // 12 AM
                    ];
                    return (
                      <div
                        key={i}
                        className={`flex-1 rounded-sm transition-all duration-700 shadow-sm`}
                        style={{
                          height: `${30 + (i > 6 && i < 11 ? 70 : Math.sin(i * 0.5) * 20 + 20)}%`,
                          backgroundColor: colors[i] || 'rgba(255, 255, 255, 0.1)',
                          boxShadow: i > 6 && i < 10 ? '0 0 15px rgba(234, 88, 12, 0.4)' : 'none'
                        }}
                      />
                    );
                  })}
                </div>
                <div className="flex justify-between items-center text-[10px] font-bold text-white px-1 mt-1 opacity-90">
                  <span>6 PM</span>
                  <span>9 PM</span>
                  <span>12 AM</span>
                </div>
              </div>
            </div>
          </div>

          {/* Financial Impact Footer */}
          <div className="mt-auto pt-6 pb-2">
            <p className="text-[13px] text-white/80 leading-relaxed text-center max-w-[300px] mx-auto font-medium">
              This habit made up <span className="font-bold text-white">{selectedHabit.impact}%</span> of your discretionary<br />spending this month.
            </p>

            <div className="mt-8 flex justify-center gap-2">
              {habits.map((h, k) => (
                <div
                  key={k}
                  className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${h.id === selectedHabit.id ? 'bg-white' : 'bg-white/20'}`}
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
                <div className="w-84 text-[11px] font-medium text-slate-700 truncate">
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
      baseline: 80 + i * 1.5
    }));

    const dailyMap = new Map();
    const now = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const isToday = i === 0;
      dailyMap.set(format(d, "M/d"), {
        date: isToday ? "Today" : format(d, "M/d"),
        amount: 0,
        baseline: 50 + (30 - i) * 1.2 // Mocked dashed line growth
      });
    }

    transactions.forEach(tx => {
      const date = new Date(tx.date || tx.createdAt || tx.posted_at);
      const key = format(date, "M/d");
      if (dailyMap.has(key)) {
        const existing = dailyMap.get(key);
        existing.amount += Math.abs(Number(tx.amount || 0));
      }
    });

    return Array.from(dailyMap.values());
  }, [transactions]);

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

  const velocityConfig = useMemo(() => ({
    amount: { label: "Spending", color: "#3b82f6" },
    baseline: { label: "Baseline", color: "#cbd5e1" },
  }), []);

  const baselineConfig = useMemo(() => ({
    baseline: { label: "Baseline", color: "#64748b" },
  }), []);

  return (
    <div className="h-full flex flex-col pt-2">
      <div className="flex items-center gap-24 mb-4 pl-6">
        <div>
          <h3 className="text-base font-black text-slate-700 tracking-tight">Spending Velocity</h3>
          <p className="text-[11px] text-slate-400 font-bold uppercase tracking-tight">Daily spending trend</p>
        </div>
        <div className="bg-slate-50 px-3 py-1.5 rounded-xl text-[10px] font-black text-slate-500 border border-slate-100 shadow-sm">
          Last 30 Days
        </div>
      </div>

      {/* Main Chart Section */}
      <div className="relative h-[220px] w-full mt-2">
        <Chart config={velocityConfig} className="h-full w-full">
          <AreaChart data={velocityData} margin={{ top: 10, right: 20, left: 40, bottom: 55 }}>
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
              axisLine={true}
              tickLine={true}
              stroke="#94a3b8"
              tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }}
              tickMargin={8}
              dy={0}
            >
              <Label
                value="Date"
                offset={-25}
                position="insideBottom"
                className="text-[9px] font-black uppercase tracking-tighter fill-slate-400"
                style={{ textAnchor: 'middle' }}
              />
            </XAxis>
            <YAxis
              domain={[0, 'auto']}
              axisLine={true}
              tickLine={true}
              stroke="#94a3b8"
              tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }}
              tickFormatter={(val) => `$${Math.round(val)}`}
              tickMargin={8}
            >
              <Label
                value="Amount ($)"
                angle={-90}
                position="insideLeft"
                offset={-15}
                className="text-[9px] font-black uppercase tracking-tighter fill-slate-400"
                style={{ textAnchor: 'middle' }}
              />
            </YAxis>
            <ChartTooltip content={<ChartTooltipContent formatter={(value) => Number(value).toFixed(2)} />} />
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
                    <circle cx={props.cx} cy={props.cy} r={4} fill="white" stroke="#3b82f6" strokeWidth={2} />
                  );
                }
                return null;
              }}
            />
          </AreaChart>
        </Chart>
      </div>

      <div className="h-px w-full bg-slate-100 my-1" />

      {/* Bottom Baseline Section */}
      <div className="flex-1 flex flex-col">
        <div className="flex items-center justify-end gap-2 mb-2 pr-4">
          <div className="h-1.5 w-6 bg-slate-500 rounded-full" />
          <span className="text-[11px] font-black text-slate-500 uppercase tracking-widest">Baseline Spending</span>
        </div>

        <div className="h-[80px] w-full">
          <Chart config={baselineConfig} className="h-full w-full">
            <AreaChart data={velocityData} margin={{ top: 5, right: 20, left: 40, bottom: 20 }}>
              <defs>
                <linearGradient id="baselineBottomGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="date"
                ticks={xTicks}
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }}
                dy={5}
              />
              <ChartTooltip content={<ChartTooltipContent formatter={(value) => Number(value).toFixed(2)} />} />
              <Area
                type="monotone"
                dataKey="baseline"
                stroke="#64748b"
                strokeWidth={1.5}
                fill="url(#baselineBottomGradient)"
                animationDuration={2500}
                dot={(props) => {
                  if (props.payload.date === "Today") {
                    return (
                      <circle cx={props.cx} cy={props.cy} r={3} fill="white" stroke="#94a3b8" strokeWidth={1.5} />
                    );
                  }
                  return null;
                }}
              />
            </AreaChart>
          </Chart>
        </div>
      </div>
    </div>
  );
};

// Fixed vs Discretionary Component refined to match image
const FixedVsDiscretionaryChart = ({ transactions }) => {
  const splitData = useMemo(() => {
    if (!transactions || transactions.length === 0) {
      return Array.from({ length: 30 }, (_, i) => ({
        date: `4/${i + 1}`,
        fixed: 70 + Math.random() * 10,
        discretionary: 30 + i * 2 + Math.random() * 20
      }));
    }

    const now = new Date();
    const data = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const isToday = i === 0;
      // Mock logic for stacking: Fixed is the base, Discretionary sits on top
      const baseFixed = 65 + Math.random() * 5;
      const baseDisc = 20 + (30 - i) * 1.5 + Math.random() * 15;

      data.push({
        date: isToday ? "Today" : format(d, "M/d"),
        fixed: baseFixed,
        discretionary: baseDisc
      });
    }
    return data;
  }, [transactions]);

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
          <h3 className="text-base font-black text-slate-700 tracking-tight">Discretionary vs Fixed Spend</h3>
          <p className="text-[11px] text-slate-400 font-bold uppercase tracking-tight">Spending split</p>
        </div>
      </div>

      <div className="relative h-[220px] w-full mt-2">
        <Chart config={splitConfig} className="h-full w-full">
          <AreaChart data={splitData} margin={{ top: 10, right: 20, left: 40, bottom: 55 }}>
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
              axisLine={true}
              tickLine={true}
              stroke="#94a3b8"
              tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }}
              tickMargin={8}
              dy={0}
            >
              <Label
                value="Date"
                offset={-25}
                position="insideBottom"
                className="text-[9px] font-black uppercase tracking-tighter fill-slate-400"
                style={{ textAnchor: 'middle' }}
              />
            </XAxis>
            <YAxis
              domain={[0, 'auto']}
              axisLine={true}
              tickLine={true}
              stroke="#94a3b8"
              tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }}
              tickFormatter={(val) => `$${Math.round(val)}`}
              tickMargin={6}
            >
              <Label
                value="Amount ($)"
                angle={-90}
                position="insideLeft"
                offset={-10}
                className="text-[9px] font-black uppercase tracking-tighter fill-slate-400"
                style={{ textAnchor: 'middle' }}
              />
            </YAxis>
            <ChartTooltip content={<ChartTooltipContent formatter={(val) => Number(val).toFixed(2)} />} />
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

      <div className="h-px w-full bg-slate-100 my-2" />

      {/* Legend & Details Section */}
      <div className="flex-1 space-y-2">
        <div className="flex items-center justify-around px-2">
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
              <span className="text-[12px] font-black text-slate-500 tracking-tight">Fixed</span>
            </div>
            <span className="text-[10px] text-slate-400 font-bold tracking-tight lowercase ml-4.5">(rent, bills, essentials)</span>
          </div>
        </div>

        {/* Action List Section */}
        <div className="mt-4 px-2 space-y-2">

        </div>
      </div>
    </div>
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
              className="flex items-center justify-between p-4 bg-slate-50/50 border border-slate-100 rounded-2xl hover:bg-white hover:shadow-md transition-all duration-300 group"
            >
              <div className="flex-1 min-w-0">
                <div className="font-black text-slate-900 truncate group-hover:text-purple-600 transition-colors uppercase tracking-tight text-sm">
                  {merchant.name}
                </div>
                <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                  {merchant.count} transaction{merchant.count !== 1 ? "s" : ""} • {merchant.category}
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
    <div
      className="relative rounded-[24px] overflow-hidden"
      style={{
        backgroundColor: "rgba(255, 255, 255, 0.5)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
        border: "1px solid rgba(255, 255, 255, 0.3)",
        boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
      }}
    >
      {/* Shiny effect overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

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
const CustomReportBuilder = ({ transactions }) => {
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
    <div
      className="relative rounded-[24px] overflow-hidden"
      style={{
        backgroundColor: "rgba(255, 255, 255, 0.5)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
        border: "1px solid rgba(255, 255, 255, 0.3)",
        boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
      }}
    >
      {/* Shiny effect overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

      <Card className="relative z-10 bg-transparent shadow-none border-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg font-bold text-gray-900">
            <FileDown className="w-5 h-5 text-gray-700" />
            Custom Report Builder
          </CardTitle>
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
    <div
      className="relative rounded-[24px] overflow-hidden"
      style={{
        backgroundColor: "rgba(255, 255, 255, 0.5)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
        border: "1px solid rgba(255, 255, 255, 0.3)",
        boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
      }}
    >
      {/* Shiny effect overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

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
// Cash Flow Forecast Card Component
const CashFlowForecastCard = ({ transactions }) => {
  const forecastData = useMemo(() => {
    // Mocking 30 days forecast based on simple logic
    const data = [];
    const now = new Date();
    for (let i = 0; i < 30; i++) {
      const d = new Date(now);
      d.setDate(d.getDate() + i);
      // Base sine wave + trend
      const base = 600 + Math.sin(i / 3) * 200 + i * 10;
      data.push({
        date: i === 0 ? "Today" : i === 7 ? "+7 Days" : i === 14 ? "+14 Days" : i === 21 ? "+21 Days" : i === 29 ? "End" : `Day ${i}`,
        value: base,
        danger: 400, // Danger zone threshold
      });
    }
    return data;
  }, [transactions]);

  const xTicks = ["Today", "+7 Days", "+14 Days", "+21 Days"];

  return (
    <Card className="rounded-[32px] overflow-hidden border-slate-200/50 bg-white/70 backdrop-blur-xl shadow-xl shadow-slate-200/50 h-full">
      <CardHeader className="p-6 pb-2">
        <CardTitle className="text-base font-black text-slate-700 tracking-tight">Cash Flow Forecast</CardTitle>
        <p className="text-[11px] text-slate-400 font-bold uppercase tracking-tight">Next 30 Days</p>
      </CardHeader>
      <CardContent className="pt-6 px-6 pb-6">
        <div className="relative h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={forecastData} margin={{ top: 10, right: 10, left: 10, bottom: 10 }}>
              <defs>
                <linearGradient id="forecastGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.05} />
                </linearGradient>
                <linearGradient id="dangerGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0.05} />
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
                tickMargin={16}
              />
              <YAxis
                domain={[0, 1200]}
                ticks={[0, 400, 800, 1200]}
                axisLine={true}
                tickLine={true}
                stroke="#94a3b8"
                tick={{ fill: '#64748b', fontSize: 10, fontWeight: 'bold' }}
                tickFormatter={(val) => `$${val.toLocaleString()}`}
                width={35}
              />
              <Tooltip
                formatter={(value, name) => {
                  if (name === 'Danger Zone') return [null, null]; // Hide Danger Zone from tooltip
                  return [`$${Number(value).toFixed(2)}`, "Balance"];
                }}
                labelStyle={{ fontWeight: 'bold', color: '#1e293b' }}
                contentStyle={{ borderRadius: '12px', borderColor: '#e2e8f0', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                itemStyle={{ color: '#3b82f6', fontWeight: 'bold' }}
                filterNull={true}
              />
              {/* Danger Zone Rendering as an Area */}
              <Area
                type="monotone"
                dataKey="danger"
                name="Danger Zone"
                stroke="none"
                fill="url(#dangerGradient)"
                fillOpacity={1}
                animationDuration={0}
              />
              {/* Main Forecast Line */}
              <Area
                type="monotone"
                dataKey="value"
                name="Balance"
                stroke="#3b82f6"
                strokeWidth={2}
                fill="url(#forecastGradient)"
                animationDuration={2000}
                dot={false}
              />
              {/* Danger Zone Label */}
              <text x="95%" y="75%" fill="#ef4444" fontSize="10" fontWeight="bold" textAnchor="end">Danger Zone</text>
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-100/50">
          <div className="flex flex-wrap gap-x-4 gap-y-2 mb-6">
            <div className="flex items-center gap-2">
              <div className="w-4 h-1.5 rounded-full bg-teal-400" />
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tight">Expected Inflows</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-1.5 rounded-full bg-rose-400" />
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tight">Expected Outflows</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-1.5 rounded-full bg-teal-200" />
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tight">Recurring Payments</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-1.5 rounded-full bg-blue-200" />
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tight">Minimum Safe Balance</span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-blue-600" />
              </div>
              <span className="text-[11px] font-black text-slate-800 uppercase tracking-tight">Minimum Safe Balance</span>
            </div>
            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden flex">
              <div className="h-full bg-blue-400" style={{ width: '40%' }} />
              <div className="h-full bg-teal-400" style={{ width: '30%' }} />
              <div className="h-full bg-teal-200" style={{ width: '20%' }} />
              <div className="h-full bg-slate-300" style={{ width: '10%' }} />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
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
    <Card className="rounded-[32px] overflow-hidden border-slate-200/50 bg-white/70 backdrop-blur-xl shadow-xl shadow-slate-200/50 h-full">
      <CardHeader className="p-6 pb-2">
        <CardTitle className="text-base font-black text-slate-700 tracking-tight">Debt & Credit Utilization</CardTitle>
        <p className="text-[11px] text-slate-400 font-bold uppercase tracking-tight">Current Overview</p>
      </CardHeader>
      <CardContent className="pt-2 px-6 pb-6">
        <div className="space-y-6">
          {cards.map((card, i) => (
            <div key={i} className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${card.color}`} />
                  <span className="text-[12px] font-black text-slate-800 tracking-tight">{card.name}</span>
                </div>
                <div className="text-[11px] font-bold text-slate-500 uppercase">
                  <span className="text-slate-800 font-black">${card.current}</span> of ${card.limit.toLocaleString()}
                </div>
              </div>
              <div className="relative h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className={`h-full ${card.color} transition-all duration-1000`} style={{ width: `${card.pct}%` }} />
              </div>
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                <div className="flex items-center gap-1">
                  <div className={`w-1 h-1 rounded-full ${card.color}`} />
                  <span>{card.pct}%</span>
                </div>
                <span>Limit: ${card.subLimit}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 pt-3 border-t border-slate-100/50">
          <div className="bg-amber-50/50 rounded-xl p-3 border border-amber-100/50 mb-6">
            <p className="text-xs font-bold text-slate-600 tracking-tight">
              Attention: <span className="text-amber-700 font-black">Pay $400</span> to reduce high interest risk.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="space-y-1">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Avg. Utilization</div>
              <div className="flex items-baseline gap-2">
                <span className="text-base font-black text-slate-800">55%</span>
                <span className="text-[11px] font-bold text-slate-500">$155</span>
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Est. Interest this Month</div>
              <div className="flex items-baseline gap-2">
                <span className="text-base font-black text-slate-800">$280</span>
                <span className="text-[11px] font-bold text-slate-400">$280</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-teal-400 shadow-sm" />
              <span className="text-[10px] font-black text-slate-400 uppercase">Low</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-amber-400 shadow-sm" />
              <span className="text-[10px] font-black text-slate-400 uppercase">Moderate</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-rose-400 shadow-sm" />
              <span className="text-[10px] font-black text-slate-400 uppercase">High</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// Savings & Investment Contributions Component
const SavingsInvestmentCard = ({ goals = [] }) => {
  const goalMetrics = useMemo(() => {
    if (!goals || goals.length === 0) return { percent: 0, current: 0, target: 0 };
    const totalCurrent = goals.reduce((sum, g) => sum + (Number(g.currentAmount || g.current_amount || 0)), 0);
    const totalTarget = goals.reduce((sum, g) => sum + (Number(g.targetAmount || g.target_amount || 0)), 0);
    const percent = totalTarget > 0 ? Math.min(Math.round((totalCurrent / totalTarget) * 100), 100) : 0;
    return { percent, current: totalCurrent, target: totalTarget };
  }, [goals]);

  const data = [
    { month: "May", retirement: 1500, brokerage: 1200, emergency: 800 },
    { month: "Jun", retirement: 1800, brokerage: 1100, emergency: 900 },
    { month: "Jul", retirement: 1600, brokerage: 1400, emergency: 700 },
    { month: "Aug", retirement: 2000, brokerage: 1300, emergency: 1000 },
    { month: "Sep", retirement: 2200, brokerage: 1500, emergency: 950 },
    { month: "Oct", retirement: 2800, brokerage: 1800, emergency: 1100 },
    { month: "Jan", retirement: 3200, brokerage: 2200, emergency: 1300 },
    { month: "Apr", retirement: 4000, brokerage: 2800, emergency: 1500 },
  ];

  const savingsConfig = useMemo(() => ({
    retirement: { label: "Retirement", color: "#f59e0b" },
    brokerage: { label: "Brokerage", color: "#fbbf24" },
    emergency: { label: "Emergency Fund", color: "#3b82f6" },
  }), []);

  return (
    <Card className="rounded-[32px] overflow-hidden border-slate-200/50 bg-white/70 backdrop-blur-xl shadow-xl shadow-slate-200/50 h-full">
      <CardHeader className="p-6 pb-2">
        <CardTitle className="text-base font-black text-slate-700 tracking-tight">Savings & Investment Contributions</CardTitle>
        <p className="text-[11px] text-slate-400 font-bold uppercase tracking-tight">Last 12 Months</p>
      </CardHeader>
      <CardContent className="pt-6 px-6 pb-6">
        <div className="relative h-[250px] w-full">
          <Chart config={savingsConfig} className="h-full w-full">
            <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
              <defs>
                <linearGradient id="retGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.1} />
                </linearGradient>
                <linearGradient id="brokerGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#fbbf24" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#fbbf24" stopOpacity={0.05} />
                </linearGradient>
                <linearGradient id="emGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.05} />
                </linearGradient>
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
                domain={[0, 7500]}
                ticks={[0, 2500, 5000, 7500]}
                axisLine={true}
                tickLine={true}
                stroke="#94a3b8"
                tick={{ fill: '#64748b', fontSize: 10, fontWeight: 'bold' }}
                tickFormatter={(val) => `$${val.toLocaleString()}`}
                width={45}
              />
              <ChartTooltip content={<ChartTooltipContent formatter={(value) => `$${Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} />} />
              <Area type="monotone" dataKey="emergency" stackId="1" stroke="#3b82f6" fill="url(#emGradient)" strokeWidth={1} />
              <Area type="monotone" dataKey="brokerage" stackId="1" stroke="#fbbf24" fill="url(#brokerGradient)" strokeWidth={1} />
              <Area
                type="monotone"
                dataKey="retirement"
                stackId="1"
                stroke="#f59e0b"
                fill="url(#retGradient)"
                strokeWidth={2}
                dot={(props) => {
                  if (props.payload.month === "Apr") {
                    return <circle cx={props.cx} cy={props.cy} r={4} fill="white" stroke="#f59e0b" strokeWidth={2} />;
                  }
                  return null;
                }}
              />
            </AreaChart>
          </Chart>
        </div>

        <div className="mt-4 flex items-center justify-between px-2">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-sm" />
              <span className="text-[10px] font-black text-slate-400 uppercase">Retirement</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-amber-300 shadow-sm" />
              <span className="text-[10px] font-black text-slate-400 uppercase">Brokerage</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-blue-300 shadow-sm" />
              <span className="text-[10px] font-black text-slate-400 uppercase">Emergency Fund</span>
            </div>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-8 border-t border-slate-100/50 pt-3">
          <div>
            <div className="text-xl font-black text-slate-900 tracking-tighter">$3,100</div>
            <div className="text-[10px] font-bold text-slate-400 uppercase">Saved this Year</div>
          </div>
          <div>
            <div className="text-xl font-black text-slate-900 tracking-tighter flex items-baseline gap-1">
              $6,000<span className="text-xs text-slate-400">/mo</span>
            </div>
            <div className="text-[10px] font-bold text-slate-400 uppercase">Target Savings</div>
          </div>
        </div>

        {/* Cumulative Goal Progress Bar */}
        <div className="mt-8 space-y-2">
          <div className="flex items-center justify-between text-[10px] font-black text-slate-400 uppercase tracking-widest">
            <span>Overall Goal Progress</span>
            <span className="text-blue-500">{goalMetrics.percent}%</span>
          </div>
          <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden relative shadow-inner">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${goalMetrics.percent}%` }}
              transition={{ duration: 1.5, ease: "easeOut" }}
              className="h-full bg-gradient-to-r from-blue-400 to-blue-600 rounded-full relative"
            >
              <div className="absolute inset-0 bg-white/20 animate-pulse" />
            </motion.div>
          </div>
          <div className="flex items-center justify-between text-[9px] font-bold text-slate-400">
            <span>${goalMetrics.current.toLocaleString()}</span>
            <span>Target: ${goalMetrics.target.toLocaleString()}</span>
          </div>
        </div>
      </CardContent>
    </Card>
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
    <div
      className="relative rounded-[32px] h-full overflow-hidden"
      style={{
        backgroundColor: "rgba(255, 255, 255, 0.7)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        border: "1px solid rgba(255, 255, 255, 0.4)",
        boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.05), 0 4px 6px -2px rgba(0, 0, 0, 0.025)",
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[32px] pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[32px] pointer-events-none" />

      <Card className="relative z-10 bg-transparent shadow-none border-0 h-full">
        <CardHeader className="p-6 pb-2">
          <div className="flex items-start justify-between gap-4">
            <div className="max-w-[280px]">
              <CardTitle className="text-sm font-black text-slate-900 uppercase tracking-tight">
                {viewMode === 'scatter' ? 'Scatter Diagram' : 'Top Merchants'}
              </CardTitle>
              <p className="mt-1 text-[10px] leading-tight text-slate-500 font-bold uppercase tracking-tighter">
                {viewMode === 'scatter'
                  ? 'Days since Transaction vs. Values'
                  : 'Your top spending locations'}
              </p>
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
        <CardContent className="p-0 pt-4 h-[420px]">
          {viewMode === 'scatter' ? (
            !hasData ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-400 font-bold uppercase">
                No transaction data available.
              </div>
            ) : (
              <div className="w-full h-full">
                <Chart config={chartConfig} className="w-full h-full">
                  <ScatterChart margin={{ top: 20, right: 45, bottom: 60, left: 35 }}>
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
                      tickMargin={8}
                    >
                      <Label
                        value="Days since Transaction"
                        offset={-20}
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
        </CardContent>
      </Card>

      {/* Report Builder Dialog */}
      <Dialog open={showReportBuilder} onOpenChange={setShowReportBuilder}>
        <DialogContent className="sm:max-w-2xl bg-white/95 backdrop-blur-2xl border-white/40 shadow-2xl rounded-[32px] p-0 overflow-hidden">
          <CustomReportBuilder transactions={transactions} />
        </DialogContent>
      </Dialog>

      {/* Re-use View All Merchants Logic */}
      <Dialog open={showAllMerchantsModal} onOpenChange={setShowAllMerchantsModal}>
        <DialogContent className="sm:max-w-3xl max-h-[85vh] overflow-hidden flex flex-col p-6 rounded-[32px]">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-xl font-black text-slate-900">All Spending Locations</DialogTitle>
            <DialogDescription className="text-xs font-bold text-slate-500 uppercase">Analysis of all merchants and frequencies</DialogDescription>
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
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const periods = ["Morning", "Day", "Evening", "Night"];

  // Mocking heatmap data: [dayIndex][periodIndex]
  // 4 columns (Morning, Day, Evening, Night) -> but wait, image shows more than 4 cells per row.
  // Actually, the image shows 8 cells per row, but only 4 column headers. 
  // It looks like each period has 2 sub-cells.
  const heatData = [
    [1, 2, 1, 3, 5, 4, 7, 6], // Mon
    [1, 1, 2, 2, 6, 8, 9, 8], // Tue
    [2, 3, 3, 4, 7, 9, 10, 9], // Wed
    [2, 2, 4, 3, 8, 10, 8, 5], // Thu
    [1, 2, 3, 4, 9, 8, 5, 3], // Fri
    [1, 1, 2, 2, 7, 5, 3, 2], // Sat
  ];

  const getColor = (val) => {
    if (val <= 2) return "bg-blue-100/50";
    if (val <= 4) return "bg-blue-200/60";
    if (val <= 6) return "bg-amber-100";
    if (val <= 8) return "bg-amber-400/70";
    return "bg-orange-500/80";
  };

  return (
    <div className="h-full flex flex-col pt-2 px-6 pb-6">
      <div className="mb-4">
        <h3 className="text-sm font-black text-slate-700 tracking-tight mb-1">Time-of-Day Spend Distribution</h3>
        <div className="flex flex-col gap-1">
          <p className="text-[10px] text-slate-400 font-bold tracking-tight">When do you spend the most?</p>
          <div className="flex items-center gap-2 self-end">
            <span className="text-[9px] font-bold text-slate-400 uppercase">Less</span>
            <div className="flex gap-1">
              <div className="w-3 h-2 rounded-sm bg-blue-100/50" />
              <div className="w-3 h-2 rounded-sm bg-blue-200/60" />
              <div className="w-3 h-2 rounded-sm bg-amber-100" />
              <div className="w-3 h-2 rounded-sm bg-amber-400/70" />
              <div className="w-3 h-2 rounded-sm bg-orange-500/80" />
            </div>
            <span className="text-[9px] font-bold text-slate-400 uppercase">More</span>
          </div>
        </div>
      </div>

      <div className="flex-1 w-full overflow-hidden">
        <div className="w-full border border-slate-200 rounded-3xl overflow-hidden">
          <div className="grid grid-cols-[80px_1fr] divide-x divide-slate-200 bg-slate-50/50">
            {/* Corner Header */}
            <div className="h-11"></div>
            {/* Period Headers */}
            <div className="grid grid-cols-4 divide-x divide-slate-200">
              {periods.map(p => (
                <div key={p} className="flex items-center justify-center h-11 text-[12px] font-black text-slate-600 tracking-tight">
                  {p}
                </div>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-200">
            {days.map((day, dIdx) => (
              <div key={day} className="grid grid-cols-[80px_1fr] divide-x divide-slate-200 h-11">
                <div className="flex items-center justify-center text-[12px] font-black text-slate-500 uppercase tracking-tighter bg-slate-50/30">
                  {day}
                </div>
                <div className="grid grid-cols-4 divide-x divide-slate-200">
                  {[0, 1, 2, 3].map((groupIndex) => (
                    <div key={groupIndex} className="flex p-1 gap-1">
                      {heatData[dIdx].slice(groupIndex * 2, groupIndex * 2 + 2).map((val, subIndex) => (
                        <div
                          key={subIndex}
                          className={`flex-1 rounded-sm ${getColor(val)} transition-all duration-1000`}
                          style={{ transitionDelay: `${(dIdx * 8 + (groupIndex * 2 + subIndex)) * 20}ms` }}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// Advanced Insights Toggle Card (Right)
const AdvancedInsightsToggleCard = ({ transactions }) => {
  const [insightMode, setInsightMode] = useState('velocity'); // 'velocity', 'split', or 'time'

  return (
    <div
      className="relative rounded-[32px] h-full overflow-hidden"
      style={{
        backgroundColor: "rgba(255, 255, 255, 0.7)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        border: "1px solid rgba(255, 255, 255, 0.4)",
        boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.05), 0 4px 6px -2px rgba(0, 0, 0, 0.025)",
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-transparent pointer-events-none" />

      <Card className="relative z-10 bg-transparent shadow-none border-0 h-full">
        <CardHeader className="p-6 pb-2">
          <div className="flex items-center justify-between">
            <div className="max-w-[150px]">
              <CardTitle className="text-sm font-black text-slate-900 uppercase tracking-tight">Advanced Trends</CardTitle>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter mt-1 line-clamp-1">Dynamic behavior tracking</p>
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
        <CardContent className="p-0 pt-2 h-[420px]">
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
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [spending, setSpending] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [period, setPeriod] = useState("monthly");
  const [forecastData, setForecastData] = useState(null);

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
        const [spendingRes, forecastRes] = await Promise.all([
          AnalyticsService.getSpendingAnalytics({ period }),
          CashFlowService.getForecast({ period: 'monthly' })
        ]);

        if (canceled) return;
        setSpending(spendingRes?.data?.data || spendingRes?.data || null);
        setForecastData(forecastRes?.data?.data || forecastRes?.data || null);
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
    <PageWrapper title="Analytics" contentClassName="space-y-6 w-full">
      {/* Page Header */}
      <div>
        <h1 className="text-lg font-bold text-gray-900 mb-1">Analytics</h1>
        <p className="text-gray-600 text-sm mb-0">
          Deep dive into spending patterns, trends, and financial behavior
        </p>
      </div>

      {/* Main Content Container */}
      <div
        className="rounded-[24px] border border-gray-200 pt-2 pb-6 px-6 shadow-sm"
        style={{
          backgroundColor: 'rgba(107, 114, 128, 0.05)' // Grey with 5% opacity
        }}
      >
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
              {/* --- New Financial Health Hub & KPIs --- */}
              <div className="mb-2">
                <div className="grid grid-cols-1 xl:grid-cols-[1.3fr_2fr] gap-4 items-start">
                  {/* Left: Score Hub (No background card) */}
                  <div className="relative flex items-start justify-center mt-[-10px]">
                    <FinancialHealthScoreHub
                      score={financialMetrics.score}
                      healthLevel={financialMetrics.healthLevel}
                    />
                  </div>

                  {/* Right: 4 Tiles Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-16">
                    <KPITile
                      title="Wealth Velocity"
                      value={`${financialMetrics.wealthVelocity}%`}
                      subValue="How your wealth moves"
                      icon={TrendingUp}
                      color="text-emerald-500"
                      iconBg="bg-emerald-500/10"
                      chartData={financialMetrics.trends.netFlow}
                      chartColor="#10b981"
                      isGlassy={true}
                    />
                    <KPITile
                      title="Savings Rate"
                      value={`${financialMetrics.savingsRate}%`}
                      subValue={`${formatCurrencyFull(Math.max(0, Math.round(financialMetrics.netCashFlow * 0.2)))} Targeted`}
                      icon={Target}
                      color="text-purple-500"
                      iconBg="bg-purple-500/10"
                      chartData={financialMetrics.trends.savingsRate}
                      chartColor="#a855f7"
                    />
                    <KPITile
                      title="Budget Status"
                      value={`${financialMetrics.budgetUtilization}%`}
                      subValue="Limit Utilization"
                      icon={ShieldCheck}
                      color="text-blue-500"
                      iconBg="bg-blue-500/10"
                      chartData={financialMetrics.trends.budget}
                      chartColor="#3b82f6"
                    />
                    <KPITile
                      title="Refunds"
                      value={formatCurrencyFull(financialMetrics.totalRefunds)}
                      subValue="Recovered Funds"
                      icon={RotateCcw}
                      color="text-indigo-500"
                      iconBg="bg-indigo-500/10"
                      chartData={financialMetrics.trends.refunds}
                      chartColor="#6366f1"
                    />
                  </div>
                </div>
              </div>

              {/* Row 1: Category Pie Chart & Spending Habits Split */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                <div className="xl:col-span-3 h-full">
                  <CategoryPieChart transactions={transactionsForScatter} />
                </div>
                <div className="xl:col-span-9 h-full">
                  <SpendingHabitsContainer transactions={transactionsForScatter} />
                </div>
              </div>

              {/* Row 2: Scatter Insights & Advanced Trends */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 mt-6">
                <div className="xl:col-span-8 h-full">
                  <ScatterInsightsCard transactions={transactionsForScatter} />
                </div>
                <div className="xl:col-span-4 h-full">
                  <AdvancedInsightsToggleCard transactions={transactionsForScatter} />
                </div>
              </div>

              {/* Row 3: Cash Flow, Debt Utilization, and Savings Contributions */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
                <CashFlowForecastCard transactions={transactionsForScatter} />
                <DebtCreditUtilizationCard />
                <SavingsInvestmentCard goals={goals} />
              </div>
            </>
          )}
        </div>
      </div>
    </PageWrapper>
  );
}

