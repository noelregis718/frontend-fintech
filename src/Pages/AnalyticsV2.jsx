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
} from "recharts";
import { Chart, ChartTooltip, ChartTooltipContent } from "../components/ui/scatter-chart";
import * as d3 from "d3";
import { Delaunay } from "d3-delaunay";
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
  Store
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
    // Premium Purple/Indigo spectrum from the image
    return {
      primary: "#9333ea", // vibrant purple
      secondary: "#4f46e5", // indigo
      accent: "#c084fc" // light violet 
    };
  };

  const colors = getGradientColors(score);
  const size = 300; // Increased size slightly
  const center = size / 2;
  const radius = 95;
  const strokeWidth = 42; // Chunkier ring like the image
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center relative py-6 px-4">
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
            fill="rgba(147, 51, 234, 0.05)"
            stroke="rgba(147, 51, 234, 0.2)"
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
          </motion.div>
        </div>
      </div>
    </div>
  );
};

const KPITile = ({ title, value, subValue, icon: Icon, color, trend, iconBg }) => {
  return (
    <div className="relative p-4 rounded-3xl group overflow-hidden transition-all duration-300 hover:translate-y-[-2px] hover:shadow-xl"
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.7)',
        border: '1px solid rgba(255, 255, 255, 0.4)',
        boxShadow: '0 10px 30px -10px rgba(0,0,0,0.05)'
      }}>
      <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-white/20 to-transparent rounded-bl-full pointer-events-none" />

      <div className="flex justify-between items-start mb-2 relative z-10">
        <div className={`p-2 rounded-2xl ${iconBg} shadow-sm group-hover:scale-110 transition-transform duration-300`}>
          <Icon className={`w-4 h-4 ${color}`} />
        </div>
        {trend && (
          <span className={`flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full ${trend > 0 ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
            {trend > 0 ? <ArrowUpRight className="w-2.5 h-2.5" /> : <ArrowDownRight className="w-2.5 h-2.5" />}
            {Math.abs(trend)}%
          </span>
        )}
      </div>

      <div className="space-y-0 relative z-10">
        <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{title}</h3>
        <div className="text-xl font-black text-slate-900 tracking-tight">{value}</div>
        <div className="text-[9px] font-medium text-slate-400">{subValue}</div>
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
            <PieChartIcon className="w-5 h-5 text-gray-700" />
            Category Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          {categoryData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-gray-500">
              No category data available
            </div>
          ) : (
            <div className="space-y-4">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => formatCurrency(value)}
                    contentStyle={{ backgroundColor: "white", border: "1px solid #e5e7eb", borderRadius: "8px" }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="grid grid-cols-2 gap-2 mt-4">
                {categoryData.map((item, index) => (
                  <div key={index} className="flex items-center gap-2 text-sm">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-gray-700">{item.name}</span>
                    <span className="ml-auto font-semibold text-gray-900">{formatCurrency(item.value)}</span>
                  </div>
                ))}
              </div>
            </div>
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

  // Food & dining
  if (
    text.includes("food") ||
    text.includes("dining") ||
    text.includes("restaurant") ||
    text.includes("cafe") ||
    text.includes("coffee") ||
    text.includes("grocery") ||
    text.includes("supermarket") ||
    text.includes("burger") ||
    text.includes("pizza")
  ) {
    return "Food & Dining";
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

  // Subscriptions & digital services
  if (
    text.includes("subscription") ||
    text.includes("subscrip") ||
    text.includes("icloud") ||
    text.includes("google") ||
    text.includes("microsoft") ||
    text.includes("apple") ||
    text.includes("adobe")
  ) {
    return "Subscriptions & Services";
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
  const data = useMemo(() => {
    if (!transactions || transactions.length === 0) return [];

    const categoryBuckets = new Map(); // category -> { name, merchants: Map }
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    transactions.forEach((tx) => {
      const txDate = new Date(tx.date || tx.createdAt || tx.posted_at);
      if (txDate < thirtyDaysAgo) return;

      const rawAmount = Number(tx.amount || 0);
      const amount = Math.abs(rawAmount);
      if (amount <= 0) return;

      const simpleCategory = getSimpleCategory(tx) || "Uncategorized";
      const merchantKey =
        tx.merchantName ||
        tx.vendorName ||
        tx.name ||
        tx.merchant ||
        "Unknown";

      if (!categoryBuckets.has(simpleCategory)) {
        categoryBuckets.set(simpleCategory, {
          name: simpleCategory,
          merchants: new Map(),
        });
      }

      const bucket = categoryBuckets.get(simpleCategory);
      const currentForMerchant = bucket.merchants.get(merchantKey) || 0;
      bucket.merchants.set(merchantKey, currentForMerchant + amount);
    });

    // Build hierarchical data: categories with child companies/places
    const categories = Array.from(categoryBuckets.values())
      .map((bucket) => {
        const merchantsArray = Array.from(bucket.merchants.entries())
          .filter(([name, value]) => name && value > 0)
          .map(([name, value]) => ({ name, value }))
          .sort((a, b) => b.value - a.value);

        const total = merchantsArray.reduce((sum, m) => sum + m.value, 0);

        return {
          name: bucket.name,
          children: merchantsArray,
          value: total,
        };
      })
      .filter((cat) => cat.children.length > 0 && cat.value > 0)
      .sort((a, b) => b.value - a.value);

    // Compute global totals and per-category summaries
    let grandTotal = 0;
    let maxMerchantValue = 0;
    categories.forEach((cat) => {
      grandTotal += cat.value;
      cat.children.forEach((m) => {
        if (m.value > maxMerchantValue) maxMerchantValue = m.value;
      });
    });

    const categorySummary = categories.map((cat) => ({
      name: cat.name,
      value: cat.value,
      share: grandTotal > 0 ? cat.value / grandTotal : 0,
    }));

    const categoryDetails = categories.map((cat) => ({
      name: cat.name,
      value: cat.value,
      companies: cat.children.slice(0, 8).map((m) => ({
        name: m.name,
        value: m.value,
        shareOfCategory: cat.value > 0 ? m.value / cat.value : 0,
      })),
    }));

    return {
      nodes: categories,
      total: grandTotal,
      maxValue: maxMerchantValue,
      categorySummary,
      categoryDetails,
    };
  }, [transactions]);

  const total = data.total || 0;
  const maxValue = data.maxValue || 0;
  const treemapData = data.nodes || [];
  const categorySummary = data.categorySummary || [];
  const categoryDetails = data.categoryDetails || [];

  const TreemapNode = (props) => {
    const { depth, x, y, width, height, name, value } = props;
    if (depth === 0 || width <= 0 || height <= 0) return null;

    const ratio = maxValue > 0 ? value / maxValue : 0;
    const color = getHeatColor(ratio);

    // Render category containers with label
    if (depth === 1) {
      return (
        <g>
          <rect
            x={x}
            y={y}
            width={width}
            height={height}
            rx={8}
            ry={8}
            fill="transparent"
            stroke="rgba(15,23,42,0.8)"
            strokeWidth={0.8}
          />
          {/* label chip background */}
          <rect
            x={x + 6}
            y={y + 6}
            width={Math.min(width - 12, Math.max(60, name.length * 7))}
            height={18}
            rx={6}
            ry={6}
            fill="rgba(2,6,23,0.65)"
            stroke="rgba(15,23,42,0.4)"
            strokeWidth={0.5}
          />
          <text
            x={x + 12}
            y={y + 19}
            fill="#cbd5e1"
            fontSize={12}
            fontWeight={700}
            textAnchor="start"
          >
            {name}
          </text>
        </g>
      );
    }

    // Very small tiles: render as plain rect blocks
    if (width < 60 || height < 28) {
      return (
        <g>
          <rect
            x={x}
            y={y}
            width={width}
            height={height}
            rx={4}
            ry={4}
            fill={color}
            stroke="rgba(15,23,42,0.5)"
            strokeWidth={0.5}
          />
        </g>
      );
    }

    return (
      <g>
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          rx={6}
          ry={6}
          fill={color}
          stroke="rgba(15,23,42,0.65)"
          strokeWidth={0.75}
        />
        <text
          x={x + 6}
          y={y + 16}
          fill="#ffffff"
          fontSize={11}
          fontWeight={600}
          textAnchor="start"
        >
          {name.length > 12 ? `${name.slice(0, 10)}…` : name}
        </text>
        <text
          x={x + 6}
          y={y + 30}
          fill="rgba(255,255,255,0.9)"
          fontSize={10}
          textAnchor="start"
        >
          {formatCurrency(value)}
        </text>
      </g>
    );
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
            <BarChart3 className="w-5 h-5 text-gray-700" />
            Spending Heatmap by Category & Merchant
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-gray-500">
              No recent category spending data
            </div>
          ) : (
            <div className="space-y-4">
              <div className="h-80 rounded-2xl overflow-hidden bg-slate-900/95 border border-slate-800">
                <ResponsiveContainer width="100%" height="100%">
                  <Treemap
                    data={treemapData}
                    dataKey="value"
                    ratio={4 / 3}
                    stroke="rgba(15,23,42,0.8)"
                    content={<TreemapNode />}
                  />
                </ResponsiveContainer>
              </div>

              <div className="flex flex-col gap-3 text-[11px] text-gray-600 mt-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-gray-500">Total shown:</span>
                    <span className="font-medium text-gray-800">{formatCurrency(total)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-gray-500">Cooler</span>
                    <div className="flex gap-1">
                      {[0, 0.25, 0.5, 0.75, 1].map((t) => (
                        <div
                          key={t}
                          className="w-4 h-4 rounded"
                          style={{
                            backgroundColor: getHeatColor(t),
                            border: "1px solid rgba(15, 23, 42, 0.15)",
                          }}
                        />
                      ))}
                    </div>
                    <span className="text-gray-500">Hotter</span>
                  </div>
                </div>

                {categorySummary.length > 0 && (
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    {categorySummary.map((cat) => (
                      <div key={cat.name} className="flex items-center gap-1">
                        <span className="font-medium text-gray-800">{cat.name}:</span>
                        <span className="text-gray-700">{formatCurrency(cat.value)}</span>
                        <span className="text-gray-400">({(cat.share * 100).toFixed(1)}%)</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Category → companies contribution list */}
                {categoryDetails.length > 0 && (
                  <div className="space-y-2">
                    {categoryDetails.map((cat) => (
                      <div key={cat.name} className="border border-gray-200 rounded-lg p-2 bg-white/70">
                        <div className="flex items-center justify-between">
                          <div className="text-[12px] font-semibold text-gray-800">
                            {cat.name}
                          </div>
                          <div className="text-[12px] text-gray-700">
                            {formatCurrency(cat.value)}
                          </div>
                        </div>
                        <div className="mt-1 flex flex-wrap gap-2">
                          {cat.companies.map((m) => (
                            <div
                              key={`${cat.name}-${m.name}`}
                              className="px-2 py-1 rounded-md border border-gray-200 bg-white/90 text-[11px] text-gray-700"
                              title={`${m.name}: ${formatCurrency(m.value)} (${(m.shareOfCategory * 100).toFixed(1)}% of ${cat.name})`}
                            >
                              <span className="font-medium">{m.name}</span>
                              <span className="mx-1">•</span>
                              <span>{formatCurrency(m.value)}</span>
                              <span className="text-gray-500"> ({(m.shareOfCategory * 100).toFixed(1)}%)</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

// Time Trend Line Chart Component
const TimeTrendLineChart = ({ transactions }) => {
  const trendData = useMemo(() => {
    if (!transactions || transactions.length === 0) return [];

    const monthlyMap = new Map();
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    transactions.forEach((tx) => {
      const txDate = new Date(tx.date || tx.createdAt || tx.posted_at);
      if (txDate < sixMonthsAgo) return;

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
      {/* Shiny effect overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

      <Card className="relative z-10 bg-transparent shadow-none border-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg font-bold text-gray-900">
            <TrendingUp className="w-5 h-5 text-gray-700" />
            Spending Trends
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          {trendData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-gray-500">
              No trend data available
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trendData} margin={{ bottom: 40, left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="month"
                  stroke="#6b7280"
                  fontSize={12}
                  tick={{ dy: 15 }}
                />
                <YAxis
                  stroke="#6b7280"
                  fontSize={12}
                  tickFormatter={(value) => `$${value}`}
                  tick={{ dx: -10 }}
                />
                <Tooltip
                  formatter={(value) => formatCurrency(value)}
                  contentStyle={{ backgroundColor: "white", border: "1px solid #e5e7eb", borderRadius: "8px" }}
                />
                <Line type="monotone" dataKey="amount" stroke="#8b5cf6" strokeWidth={2} dot={{ fill: "#8b5cf6", r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

// Merchant Analysis Component
const MerchantAnalysis = ({ transactions }) => {
  const [timeRange, setTimeRange] = useState("30d"); // '30d' or '7d'
  const [showAllMerchantsModal, setShowAllMerchantsModal] = useState(false);
  const [modalTimeRange, setModalTimeRange] = useState("30d"); // '30d' or '7d'

  // Calculate merchant data for the main chart (top 5)
  const { merchantData, barChartData } = useMemo(() => {
    if (!transactions || transactions.length === 0) {
      return { merchantData: [], barChartData: [] };
    }

    const merchantMap = new Map();
    const now = new Date();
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
      const category = tx.category || tx.personal_finance_category?.primary || "Other";

      if (merchantMap.has(merchant)) {
        const existing = merchantMap.get(merchant);
        merchantMap.set(merchant, {
          name: merchant,
          total: existing.total + amount,
          count: existing.count + 1,
          category,
          average: (existing.total + amount) / (existing.count + 1),
        });
      } else {
        merchantMap.set(merchant, {
          name: merchant,
          total: amount,
          count: 1,
          category,
          average: amount,
        });
      }
    });

    const sorted = Array.from(merchantMap.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);

    const topFive = sorted.slice(0, 5);
    const maxValue = topFive.reduce((max, m) => (m.total > max ? m.total : max), 0) || 1;

    return {
      merchantData: sorted,
      barChartData: topFive.map((m) => ({
        name: m.name,
        shortName: m.name.length > 22 ? m.name.substring(0, 22) + "..." : m.name,
        amount: Math.round(m.total),
        value: m.total,
        ratio: m.total / maxValue,
      })),
    };
  }, [transactions, timeRange]);

  // Calculate all merchant data for modal (uses modalTimeRange)
  const allMerchantData = useMemo(() => {
    if (!transactions || transactions.length === 0) {
      return [];
    }

    const merchantMap = new Map();
    const now = new Date();
    const daysBack = modalTimeRange === "7d" ? 7 : 30;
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
      const category = tx.category || tx.personal_finance_category?.primary || "Other";

      if (merchantMap.has(merchant)) {
        const existing = merchantMap.get(merchant);
        merchantMap.set(merchant, {
          name: merchant,
          total: existing.total + amount,
          count: existing.count + 1,
          category,
          average: (existing.total + amount) / (existing.count + 1),
        });
      } else {
        merchantMap.set(merchant, {
          name: merchant,
          total: amount,
          count: 1,
          category,
          average: amount,
        });
      }
    });

    return Array.from(merchantMap.values())
      .sort((a, b) => b.total - a.total);
  }, [transactions, modalTimeRange]);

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
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="flex items-center gap-2 text-lg font-bold text-gray-900">
            <Store className="w-5 h-5 text-gray-700" />
            Top Merchants
          </CardTitle>
          <div className="flex items-center gap-2">
            {/* Time range toggle */}
            <div className="inline-flex rounded-full bg-gray-100 p-0.5 text-xs">
              <button
                type="button"
                className={`px-3 py-1 rounded-full ${timeRange === "30d" ? "bg-white text-gray-900 shadow-sm" : "text-gray-600"
                  }`}
                onClick={() => setTimeRange("30d")}
              >
                Last 30 days
              </button>
              <button
                type="button"
                className={`px-3 py-1 rounded-full ${timeRange === "7d" ? "bg-white text-gray-900 shadow-sm" : "text-gray-600"
                  }`}
                onClick={() => setTimeRange("7d")}
              >
                Last 7 days
              </button>
            </div>
            {/* All Merchants button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAllMerchantsModal(true)}
              className="text-xs"
            >
              All Merchants
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {barChartData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-gray-500">
              No merchant data available
            </div>
          ) : (
            <div className="space-y-6">
              {/* Horizontal bar list, similar to the reference screenshot */}
              <div className="space-y-2 pt-1">
                {barChartData.map((m, index) => (
                  <div key={m.name} className="flex items-center gap-3">
                    {/* Label */}
                    <div className="w-40 text-xs font-medium text-gray-800 truncate">
                      {m.shortName}
                    </div>
                    {/* Bar */}
                    <div className="flex-1 relative h-7">
                      <div className="absolute inset-y-0 left-0 right-0 rounded-full bg-gray-100" />
                      <div
                        className={`absolute inset-y-0 left-0 rounded-full ${index % 2 === 0 ? "bg-orange-500" : "bg-teal-600"
                          }`}
                        style={{ width: `${Math.max(5, m.ratio * 100)}%` }}
                      />
                    </div>
                    {/* Value */}
                    <div className="w-16 text-right text-xs font-semibold text-gray-900">
                      {Math.round(m.amount).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>

            </div>
          )}
        </CardContent>
      </Card>

      {/* All Merchants Modal */}
      <Dialog open={showAllMerchantsModal} onOpenChange={setShowAllMerchantsModal}>
        <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-gray-900">All Merchants</DialogTitle>
            <DialogDescription className="text-sm text-gray-600">
              View all merchants and their transaction details
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4">
            {/* Time range filter in modal */}
            <div className="flex items-center justify-between mb-4">
              <div className="inline-flex rounded-full bg-gray-100 p-0.5 text-xs">
                <button
                  type="button"
                  className={`px-3 py-1 rounded-full ${modalTimeRange === "30d" ? "bg-white text-gray-900 shadow-sm" : "text-gray-600"
                    }`}
                  onClick={() => setModalTimeRange("30d")}
                >
                  Last 30 days
                </button>
                <button
                  type="button"
                  className={`px-3 py-1 rounded-full ${modalTimeRange === "7d" ? "bg-white text-gray-900 shadow-sm" : "text-gray-600"
                    }`}
                  onClick={() => setModalTimeRange("7d")}
                >
                  Last 7 days
                </button>
              </div>
            </div>

            {/* Merchant List */}
            {allMerchantData.length === 0 ? (
              <div className="flex h-64 items-center justify-center text-sm text-gray-500">
                No merchant data available
              </div>
            ) : (
              <div className="space-y-2 max-h-[60vh] overflow-y-auto">
                {allMerchantData.map((merchant, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-gray-50/50 rounded-lg hover:bg-gray-100/50 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-gray-900 truncate">{merchant.name}</div>
                      <div className="text-xs text-gray-500">
                        {merchant.count} transaction{merchant.count !== 1 ? "s" : ""} • {merchant.category}
                      </div>
                    </div>
                    <div className="text-right ml-4">
                      <div className="font-semibold text-gray-900">{formatCurrency(merchant.total)}</div>
                      <div className="text-xs text-gray-500">Avg: {formatCurrency(merchant.average)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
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

// Keep existing ScatterInsightsCard component
const ScatterInsightsCard = ({ transactions }) => {
  const [viewMode, setViewMode] = useState('scatter');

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
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm font-semibold text-slate-900">
                {viewMode === 'scatter' ? 'Scatter Diagram' : 'Report Builder'}
              </CardTitle>
              <p className="mt-1 text-xs text-slate-500">
                {viewMode === 'scatter'
                  ? 'Days since Transaction vs. Long-term Values'
                  : 'Create custom financial reports with filters and export'}
              </p>
            </div>
            <div className="relative inline-flex items-center bg-slate-100 rounded-lg p-1 gap-1">
              <span
                className={`absolute h-[calc(100%-8px)] bg-purple-600 rounded-md shadow-sm transition-all duration-300 ease-in-out ${viewMode === 'scatter'
                  ? 'left-1'
                  : 'left-[calc(50%+4px)]'
                  }`}
                style={{
                  width: 'calc(50% - 6px)'
                }}
              />
              <button
                onClick={() => setViewMode('scatter')}
                className={`relative w-[120px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-300 ease-in-out z-10 whitespace-nowrap text-center ${viewMode === 'scatter'
                  ? 'text-white'
                  : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                Scatter
              </button>
              <button
                onClick={() => setViewMode('report')}
                className={`relative w-[120px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-300 ease-in-out z-10 whitespace-nowrap text-center ${viewMode === 'report'
                  ? 'text-white'
                  : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                Report Builder
              </button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          {viewMode === 'scatter' ? (
            !hasData ? (
              <div className="flex h-64 items-center justify-center text-xs text-slate-400">
                No transaction data available yet.
              </div>
            ) : (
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
            )
          ) : (
            <CustomReportBuilder transactions={transactions} />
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
    // 1. Net Cash Flow
    const baseForecast = forecastData?.forecasts?.base || {};
    const summary = baseForecast.summary || forecastData?.summary || {};
    const netCashFlow = Number(summary.netCashFlow ?? summary.net_change ?? 0);

    // 2. Savings Rate & Budget Adherence
    // Use the combined transactions + receipts for more accuracy
    const txs = transactionsForScatter || [];

    let monthlyIncome = 0;
    let monthlyExpenses = 0;

    txs.forEach(tx => {
      const amount = Number(tx.amount || 0);
      // Logic from transactionClassification: 
      // Negative amount is usually income (credit), Positive is expense (debit)
      // EXCEPT for receipts which are force-negated in transactionsForScatter but should be treated as expenses
      if (tx.id?.startsWith('receipt_')) {
        monthlyExpenses += Math.abs(amount);
      } else if (amount < 0) {
        monthlyIncome += Math.abs(amount);
      } else {
        monthlyExpenses += amount;
      }
    });

    const savingsAmount = Math.max(0, monthlyIncome - monthlyExpenses);
    const savingsRate = monthlyIncome > 0 ? Math.round((savingsAmount / monthlyIncome) * 100) : 0;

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

    return {
      netCashFlow,
      savingsRate,
      budgetUtilization,
      runwayDays,
      score: roundedScore,
      healthLevel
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
        className="rounded-[24px] border border-gray-200 p-6 shadow-sm"
        style={{
          backgroundColor: 'rgba(107, 114, 128, 0.05)' // Grey with 5% opacity
        }}
      >
        <div className="space-y-6">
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
              <div className="mb-10">
                <div className="grid grid-cols-1 xl:grid-cols-[1.3fr_2fr] gap-6 items-center">
                  {/* Left: Score Hub (No background card) */}
                  <div className="relative flex items-center justify-center">
                    <FinancialHealthScoreHub
                      score={financialMetrics.score}
                      healthLevel={financialMetrics.healthLevel}
                    />
                  </div>

                  {/* Right: 4 Tiles Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <KPITile
                      title="Net Cash Flow"
                      value={formatCurrencyFull(financialMetrics.netCashFlow)}
                      subValue="Monthly Forecast"
                      icon={Zap}
                      color="text-orange-500"
                      iconBg="bg-orange-500/10"
                      trend={12}
                    />
                    <KPITile
                      title="Savings Rate"
                      value={`${financialMetrics.savingsRate}%`}
                      subValue={`${formatCurrencyFull(Math.max(0, Math.round(financialMetrics.netCashFlow * 0.2)))} Targeted`}
                      icon={Target}
                      color="text-purple-500"
                      iconBg="bg-purple-500/10"
                      trend={5}
                    />
                    <KPITile
                      title="Budget Status"
                      value={`${financialMetrics.budgetUtilization}%`}
                      subValue="Limit Utilization"
                      icon={ShieldCheck}
                      color="text-blue-500"
                      iconBg="bg-blue-500/10"
                    />
                    <KPITile
                      title="Cushion Days"
                      value={`${financialMetrics.runwayDays} Days`}
                      subValue="Financial Security"
                      icon={Clock}
                      color="text-emerald-500"
                      iconBg="bg-emerald-500/10"
                    />
                  </div>
                </div>
              </div>

              {/* 2-Column: Category Pie Chart | Time Trend Line Chart */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <CategoryPieChart transactions={transactionsForScatter} />
                <TimeTrendLineChart transactions={transactionsForScatter} />
              </div>

              {/* Merchant Table + Top Merchants Bar Chart */}
              <MerchantAnalysis transactions={transactionsForScatter} />

              {/* Scatter Insights / Report Builder */}
              <div className="grid grid-cols-1 gap-6">
                <ScatterInsightsCard transactions={transactionsForScatter} />
              </div>
            </>
          )}
        </div>
      </div>
    </PageWrapper>
  );
}

// Re-export heatmap for reuse in other analytics pages (e.g., NewAnalytics)
export { CategoryHeatmapTreemap };
