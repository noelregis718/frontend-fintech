import React, { useMemo, useState, useEffect } from "react";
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
    Label,
    AreaChart,
    Area,
    ComposedChart,
    ScatterChart,
    Scatter,
    ZAxis,
    ReferenceLine
} from "recharts";
import { Delaunay } from "d3-delaunay";
import { ParentSize } from '@visx/responsive';
import { format } from "date-fns";
import {
    BarChart3,
    Calendar,
    FileText,
    TrendingUp,
    TrendingDown,
    Activity,
    Clock,
    DollarSign,
    ArrowUpRight,
    ArrowDownRight
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../../ui/dialog";
import { CustomReportBuilder } from "./AnalyticsModals";
import { MerchantAnalysis, TopMerchantsList } from "./AnalyticsLists";
import { Card, CardContent, CardHeader, CardTitle } from "../../ui/card";
import { Button } from "../../ui/button";
import { TreemapChart } from "../../ui/treemap-chart";
import { Chart, ChartTooltip } from "../../ui/scatter-chart";
import { isCreditTransaction } from "../../../utils/transactionClassification";
import { formatCurrency, getSimpleCategory } from "./AnalyticsUtils";

// Category Pie Chart Component
export const CategoryPieChart = ({ data, onShowTrends, loading = false }) => {
    if (loading) {
        return (
            <div className="relative rounded-2xl h-full overflow-hidden border border-slate-200 shadow-xl bg-white flex flex-col p-6 animate-pulse">
                <div className="h-6 w-32 bg-slate-100 rounded mb-6" />
                <div className="flex-1 flex items-center justify-center">
                    <div className="w-32 h-32 rounded-full border-8 border-slate-50 flex items-center justify-center">
                        <div className="w-16 h-16 rounded-full bg-slate-50" />
                    </div>
                </div>
            </div>
        );
    }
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
            <div className="absolute -top-12 -right-12 w-48 h-48 bg-slate-50 rounded-full blur-3xl opacity-50 z-0" />
            <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-slate-50 rounded-full blur-3xl opacity-50 z-0" />
            <Card className="relative z-10 bg-transparent shadow-none border-0 h-full flex flex-col">
                <CardHeader className="pl-6 pr-6 pb-2 pt-6">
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
                </CardContent>
            </Card>
        </div>
    );
};

export const CategoryHeatmapTreemap = ({ transactions }) => {
    const { treemapData, grandTotal } = useMemo(() => {
        if (!transactions || transactions.length === 0) return { treemapData: null, grandTotal: 0 };
        const categoryBuckets = new Map();
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        transactions.forEach((tx) => {
            const txDate = new Date(tx.date || tx.createdAt || tx.posted_at);
            if (txDate < thirtyDaysAgo) return;
            const amount = Math.abs(Number(tx.amount || 0));
            if (isCreditTransaction(tx)) return;
            if (amount <= 0) return;
            const simpleCategory = getSimpleCategory(tx) || "Uncategorized";
            const merchantKey = tx.merchant_name || tx.merchant || tx.name || tx.description || "Unknown";
            if (!categoryBuckets.has(simpleCategory)) categoryBuckets.set(simpleCategory, new Map());
            const bucket = categoryBuckets.get(simpleCategory);
            bucket.set(merchantKey, (bucket.get(merchantKey) || 0) + amount);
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
                return { name: catName, children: merchantsArray };
            }),
        };
        return { treemapData: root, grandTotal: total };
    }, [transactions]);

    return (
        <div className="relative rounded-2xl overflow-hidden" style={{ backgroundColor: "rgba(255, 255, 255, 0.5)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", border: "1px solid rgba(255, 255, 255, 0.3)", boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)" }}>
            <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
            <Card className="relative z-10 bg-transparent shadow-none border-0">
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle className="flex items-center gap-2 text-lg font-bold text-gray-900">
                            <BarChart3 className="w-5 h-5 text-gray-700" />
                            Advanced Portfolio Spending Heatmap
                        </CardTitle>
                        <p className="text-xs text-slate-500 mt-1 uppercase font-bold tracking-wider opacity-60">Grouped by Category & Merchant</p>
                    </div>
                    <div className="text-right">
                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">Total Period Spend</div>
                        <div className="text-2xl font-black text-slate-900 leading-tight">${Math.round(grandTotal).toLocaleString()}</div>
                    </div>
                </CardHeader>
                <CardContent className="pb-6">
                    {!treemapData || grandTotal === 0 ? (
                        <div className="flex h-[450px] items-center justify-center text-sm text-gray-500">No recent spending data available</div>
                    ) : (
                        <div className="h-[450px] w-full rounded-2xl overflow-hidden border border-slate-200/50 bg-slate-900/5 shadow-inner">
                            <ParentSize>
                                {({ width, height }) => (
                                    <TreemapChart width={width} height={height} data={treemapData} totalSpending={grandTotal} />
                                )}
                            </ParentSize>
                        </div>
                    )}
                    <div className="mt-4 flex items-center justify-between text-[11px] font-bold uppercase tracking-widest text-slate-400 opacity-60 px-2">
                        <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-green-500" /><span>Lower Impact</span></div>
                            <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-red-500" /><span>Higher Impact</span></div>
                        </div>
                        <span>Auto-scaled Proportions</span>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

export const TimeTrendLineChart = ({ transactions, isModal = false }) => {
    const [timeSpan, setTimeSpan] = useState(6);
    const trendData = useMemo(() => {
        if (!transactions || transactions.length === 0) return [];
        const monthlyMap = new Map();
        const startDate = new Date();
        startDate.setMonth(startDate.getMonth() - timeSpan);
        transactions.forEach((tx) => {
            const txDate = new Date(tx.date || tx.createdAt || tx.posted_at);
            if (txDate < startDate) return;
            if (isCreditTransaction(tx)) return;
            const monthKey = format(txDate, "MMM yyyy");
            const amount = Math.abs(Number(tx.amount || 0));
            if (amount <= 0) return;
            monthlyMap.set(monthKey, (monthlyMap.get(monthKey) || 0) + amount);
        });
        return Array.from(monthlyMap.entries()).map(([month, value]) => ({ month, amount: Math.round(value) })).sort((a, b) => new Date(a.month) - new Date(b.month));
    }, [transactions, timeSpan]);

    const content = (
        <ResponsiveContainer width="100%" height={380}>
            <LineChart data={trendData} margin={{ top: isModal ? 20 : 10, bottom: isModal ? 80 : 70, left: 80, right: isModal ? 30 : 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={{ stroke: '#cbd5e1', strokeWidth: 1 }} tick={{ dy: 20 }}>
                    <Label value="Timeline (Month)" offset={isModal ? 45 : 40} position="bottom" style={{ fill: '#64748b', fontSize: isModal ? 13 : 12, fontWeight: isModal ? 900 : 600, textTransform: isModal ? 'none' : 'uppercase' }} />
                </XAxis>
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={{ stroke: '#cbd5e1', strokeWidth: 1 }} tickFormatter={(val) => `$${val}`} tick={{ dx: -20 }}>
                    <Label value="Spending Amount" angle={-90} position="left" offset={isModal ? 50 : 55} style={{ textAnchor: 'middle', fill: '#64748b', fontSize: isModal ? 13 : 12, fontWeight: isModal ? 900 : 600, textTransform: isModal ? 'none' : 'uppercase' }} />
                </YAxis>
                <Tooltip formatter={(val) => formatCurrency(val)} contentStyle={{ backgroundColor: "white", border: "none", borderRadius: "12px", boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1)" }} />
                <Line type="monotone" dataKey="amount" stroke="#8b5cf6" strokeWidth={isModal ? 4 : 3} dot={{ fill: "#8b5cf6", r: 4, strokeWidth: 2, stroke: "#fff" }} activeDot={{ r: 6, strokeWidth: 0 }} />
            </LineChart>
        </ResponsiveContainer>
    );

    if (isModal) {
        return (
            <div className="space-y-6">
                <div className="flex items-center justify-end px-2">
                    <div className="flex bg-slate-100 p-1 rounded-xl shadow-inner border border-slate-200">
                        {[{ label: '3M', value: 3 }, { label: '6M', value: 6 }, { label: '1Y', value: 12 }].map((span) => (
                            <button key={span.value} onClick={() => setTimeSpan(span.value)} className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${timeSpan === span.value ? 'bg-white text-purple-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>{span.label}</button>
                        ))}
                    </div>
                </div>
                {content}
            </div>
        );
    }

    return (
        <div className="relative rounded-2xl h-full bg-white border border-slate-200 shadow-xl">
            <Card className="relative z-10 bg-transparent shadow-none border-0 h-full">
                <CardHeader className="p-6">
                    <CardTitle className="text-xl font-bold text-slate-900 tracking-tight">Spending Trends</CardTitle>
                    <p className="text-xs text-slate-500 font-medium">Historical cash flow patterns</p>
                </CardHeader>
                <CardContent className="p-6 pt-0">
                    {trendData.length === 0 ? <div className="flex h-80 items-center justify-center text-sm text-gray-500">No trend data available</div> : content}
                </CardContent>
            </Card>
        </div>
    );
};

export const SpendingVelocityChart = ({ transactions, loading = false }) => {
    const velocityData = useMemo(() => {
        if (!transactions || transactions.length === 0) return [];
        const expensesByDate = new Map();
        transactions.forEach(tx => {
            if (isCreditTransaction(tx)) return;
            const key = format(new Date(tx.date || tx.createdAt || tx.posted_at), "yyyy-MM-dd");
            expensesByDate.set(key, (expensesByDate.get(key) || 0) + Math.abs(Number(tx.amount || 0)));
        });
        const now = new Date();
        const data = [];
        for (let i = 29; i >= 0; i--) {
            const d = new Date(now); d.setDate(d.getDate() - i);
            const key = format(d, "yyyy-MM-dd");
            const shortKey = i === 0 ? "Today" : format(d, "M/d");
            const amount = expensesByDate.get(key) || 0;
            let sevenDayTotal = 0;
            for (let j = 1; j <= 7; j++) {
                const prevD = new Date(d); prevD.setDate(prevD.getDate() - j);
                sevenDayTotal += expensesByDate.get(format(prevD, "yyyy-MM-dd")) || 0;
            }
            const rollingBaseline = sevenDayTotal / 7;
            const dailyMerchants = transactions.filter(tx => !isCreditTransaction(tx) && format(new Date(tx.date || tx.createdAt || tx.posted_at), "yyyy-MM-dd") === key)
                .map(tx => ({ name: tx.merchant_name || tx.name || tx.description || "Unknown", amount: Math.abs(Number(tx.amount || 0)) }))
                .sort((a, b) => b.amount - a.amount);
            data.push({ date: shortKey, amount, baseline: rollingBaseline, merchants: dailyMerchants });
        }
        return data;
    }, [transactions]);

    const VelocityTooltip = ({ active, payload }) => {
        if (active && payload && payload.length) {
            const data = payload[0].payload;
            const spending = data.amount || 0;
            const baseline = data.baseline || 0;
            const topMerchants = (data.merchants || []).slice(0, 3);
            return (
                <div className="bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl p-3 shadow-2xl min-w-[200px] pointer-events-none z-[100] scale-90 transition-all duration-200 animate-in fade-in zoom-in" style={{ transform: 'translate(-50%, -105%)', marginTop: '-10px' }}>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 pb-1 border-b border-slate-200">{data.date}</p>
                    <div className="space-y-3">
                        <div>
                            <div className="flex items-center justify-between gap-4"><span className="text-[11px] font-bold text-slate-500 uppercase">Spending</span><span className="text-[13px] font-black text-blue-600">${spending.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
                            {topMerchants.length > 0 && (
                                <div className="mt-1.5 space-y-1 pl-2 border-l-2 border-blue-100">
                                    {topMerchants.map((m, i) => (
                                        <div key={i} className="flex justify-between text-[9px] font-medium text-slate-400"><span className="truncate max-w-[120px]">{m.name}</span><span className="tabular-nums font-bold text-slate-500">${m.amount.toLocaleString()}</span></div>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="flex items-center justify-between gap-4 pt-1.5 border-t border-slate-50"><span className="text-[10px] font-bold text-slate-400 uppercase">Baseline</span><span className="text-[11px] font-bold text-slate-500 tabular-nums">${baseline.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
                    </div>
                </div>
            );
        }
        return null;
    };

    const xTicks = useMemo(() => velocityData.length > 0 ? [velocityData[0].date, velocityData[7]?.date, velocityData[14]?.date, velocityData[21]?.date, "Today"].filter(Boolean) : [], [velocityData]);
    const sharedMax = useMemo(() => velocityData.length > 0 ? Math.max(...velocityData.map(d => Math.max(d.amount || 0, d.baseline || 0))) * 1.1 : 100, [velocityData]);

    return (
        <div className="h-full flex flex-col gap-4">
            <h3 className="text-lg font-bold text-slate-700 tracking-tight">Spending Velocity</h3>
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-2 relative hover:shadow-md transition-all duration-300">
                <div className="h-[200px] w-full">
                    <Chart config={{ amount: { label: "Spending", color: "#3b82f6" }, baseline: { label: "Baseline", color: "#cbd5e1" } }} className="h-full w-full">
                        <AreaChart data={velocityData} margin={{ top: 10, right: 8, left: 0, bottom: 20 }}>
                            <defs><linearGradient id="velocityGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} /><stop offset="95%" stopColor="#3b82f6" stopOpacity={0.01} /></linearGradient></defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="date" ticks={xTicks} axisLine={true} tickLine={false} stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }} tickMargin={12} dy={10} />
                            <YAxis domain={[0, sharedMax]} axisLine={true} tickLine={false} stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }} tickFormatter={(val) => `$${Math.round(val)}`} tickMargin={8} width={45} />
                            <ChartTooltip content={<VelocityTooltip />} cursor={{ stroke: '#cbd5e1', strokeWidth: 1, strokeDasharray: '4 4' }} allowEscapeViewBox={{ x: true, y: true }} />
                            <Area type="monotone" dataKey="baseline" stroke="#cbd5e1" strokeWidth={1.5} strokeDasharray="4 4" fill="transparent" animationDuration={1500} />
                            <Area type="monotone" dataKey="amount" stroke="#3b82f6" strokeWidth={2.5} fillOpacity={1} fill="url(#velocityGradient)" animationDuration={2000} dot={(props) => props.payload.date === "Today" ? <circle key="today-dot" cx={props.cx} cy={props.cy} r={4} fill="white" stroke="#3b82f6" strokeWidth={2} /> : null} />
                        </AreaChart>
                    </Chart>
                </div>
            </div>
            <div className="bg-slate-50 rounded-2xl border border-slate-200 py-4 pl-4 pr-4 flex-1 flex flex-col justify-center hover:shadow-md transition-all duration-300">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <span className="block text-xs font-black text-slate-800 uppercase tracking-widest">Baseline Spend</span>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Projected Minimum</span>
                    </div>
                    <div className="h-2 w-8 bg-slate-200 rounded-full" />
                </div>
                <div className="h-[40px] w-full">
                    <Chart config={{ baseline: { label: "Baseline", color: "#64748b" } }} className="h-full w-full">
                        <AreaChart data={velocityData} margin={{ top: 5, right: 8, left: 5, bottom: 0 }}>
                            <XAxis dataKey="date" hide /><YAxis domain={[0, sharedMax]} hide /><ChartTooltip content={<VelocityTooltip />} cursor={{ strokeDasharray: '3 3' }} allowEscapeViewBox={{ x: true, y: true }} />
                            <Area type="monotone" dataKey="baseline" stroke="#64748b" strokeWidth={2} strokeDasharray="4 4" fill="transparent" animationDuration={2500} dot={(props) => props.payload.date === "Today" ? <circle key="baseline-today-dot" cx={props.cx} cy={props.cy} r={3} fill="white" stroke="#64748b" strokeWidth={1.5} /> : null} />
                        </AreaChart>
                    </Chart>
                </div>
            </div>
        </div>
    );
};

export const FixedVsDiscretionaryChart = ({ transactions, loading = false }) => {
    const splitData = useMemo(() => {
        if (!transactions || transactions.length === 0) return [];
        const isFixed = (tx) => {
            const cat = (tx.category || tx.merchant_category || "").toLowerCase();
            const name = (tx.merchant_name || tx.name || tx.description || "").toLowerCase();
            const fixedKeywords = ['housing', 'rent', 'mortgage', 'utility', 'utilities', 'bill', 'insurance', 'subscription', 'tax payment', 'loan', 'education', 'health', 'medical', 'netflix', 'spotify', 'icloud', 'google one', 'amazon prime', 'internet', 'phone', 'electric', 'water', 'gas'];
            return fixedKeywords.some(kw => cat.includes(kw) || name.includes(kw)) && !['taxi', 'uber', 'lyft', 'dining', 'restaurant', 'shopping'].some(kw => cat.includes(kw) || name.includes(kw));
        };
        const dailyMap = new Map();
        for (let i = 29; i >= 0; i--) {
            const d = new Date(); d.setDate(d.getDate() - i);
            dailyMap.set(format(d, "yyyy-MM-dd"), { date: i === 0 ? "Today" : format(d, "M/d"), fixed: 0, discretionary: 0, fixedMerchants: [], discMerchants: [] });
        }
        transactions.forEach(tx => {
            if (isCreditTransaction(tx)) return;
            const key = format(new Date(tx.date || tx.createdAt || tx.posted_at), "yyyy-MM-dd");
            if (dailyMap.has(key)) {
                const amount = Math.abs(Number(tx.amount || 0));
                const record = dailyMap.get(key);
                const name = tx.merchant_name || tx.name || tx.description || "Unknown";
                if (isFixed(tx)) { record.fixed += amount; record.fixedMerchants.push({ name, amount }); }
                else { record.discretionary += amount; record.discMerchants.push({ name, amount }); }
            }
        });
        dailyMap.forEach(day => { day.fixedMerchants.sort((a, b) => b.amount - a.amount); day.discMerchants.sort((a, b) => b.amount - a.amount); });
        return Array.from(dailyMap.values());
    }, [transactions]);

    const SplitTooltip = ({ active, payload }) => {
        if (active && payload && payload.length) {
            const data = payload[0].payload;
            const fixed = payload.find(p => p.dataKey === "fixed")?.value || 0;
            const discretionary = payload.find(p => p.dataKey === "discretionary")?.value || 0;
            return (
                <div className="bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl p-3 shadow-2xl min-w-[200px] pointer-events-none z-50">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 pb-1 border-b border-slate-200">{data.date}</p>
                    <div className="space-y-3">
                        <div><div className="flex items-center justify-between gap-4"><span className="text-[11px] font-bold text-slate-500 uppercase">Fixed (Essen.)</span><span className="text-[12px] font-black text-blue-600">${fixed.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div></div>
                        <div><div className="flex items-center justify-between gap-4"><span className="text-[11px] font-bold text-slate-500 uppercase">Discretionary</span><span className="text-[12px] font-black text-amber-600">${discretionary.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div></div>
                        <div className="pt-1.5 border-t border-slate-50 flex justify-between items-center text-[10px] font-black"><span className="text-slate-400 uppercase">Total Day</span><span className="text-slate-700">${(fixed + discretionary).toLocaleString()}</span></div>
                    </div>
                </div>
            );
        }
        return null;
    };

    const xTicks = [splitData[0]?.date, splitData[7]?.date, splitData[14]?.date, splitData[21]?.date, "Today"].filter(Boolean);

    return (
        <div className="h-full flex flex-col gap-4">
            <h3 className="text-lg font-bold text-slate-700 tracking-tight">Discretionary vs Fixed Spend</h3>
            <div className="bg-slate-50 rounded-2xl border border-slate-200 pt-6 pb-2 pl-2 pr-2 relative hover:shadow-md transition-all duration-300">
                <div className="h-[250px] w-full">
                    <Chart config={{ fixed: { label: "Fixed", color: "#3b82f6" }, discretionary: { label: "Discretionary", color: "#f59e0b" } }} className="h-full w-full">
                        <AreaChart data={splitData} margin={{ top: 10, right: 8, left: 0, bottom: 30 }}>
                            <defs><linearGradient id="discGradientFull" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#f59e0b" stopOpacity={0.6} /><stop offset="95%" stopColor="#f59e0b" stopOpacity={0.1} /></linearGradient><linearGradient id="fixedGradientFull" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} /><stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1} /></linearGradient></defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="date" ticks={xTicks} axisLine={true} tickLine={false} stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }} tickMargin={12} dy={10} />
                            <YAxis domain={[0, 'auto']} axisLine={true} tickLine={false} stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }} tickFormatter={(val) => `$${Math.round(val)}`} tickMargin={8} width={45} />
                            <ChartTooltip content={<SplitTooltip />} position={{ y: -130 }} />
                            <Area type="monotone" dataKey="fixed" stackId="1" stroke="#3b82f6" strokeWidth={1.5} fill="url(#fixedGradientFull)" animationDuration={1500} />
                            <Area type="monotone" dataKey="discretionary" stackId="1" stroke="#f59e0b" strokeWidth={2} fill="url(#discGradientFull)" animationDuration={2000} dot={(props) => props.payload.date === "Today" ? <circle key="discretionary-today-dot" cx={props.cx} cy={props.cy} r={4} fill="white" stroke="#f59e0b" strokeWidth={2} /> : null} />
                        </AreaChart>
                    </Chart>
                </div>
            </div>
            <div className="flex items-center justify-center gap-12 px-2 mt-2">
                <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    <span className="text-xs font-bold text-slate-600">Discretionary</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-blue-300" />
                    <span className="text-xs font-bold text-slate-600">Fixed</span>
                </div>
            </div>
        </div>
    );
};

export const SpendingHeatmapCalendar = ({ transactions }) => {
    const heatmapData = useMemo(() => {
        if (!transactions || transactions.length === 0) return {};
        const dailyMap = new Map();
        const thirtyDaysAgo = new Date(); thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30); thirtyDaysAgo.setHours(0, 0, 0, 0);
        transactions.forEach((tx) => {
            const txDate = new Date(tx.date || tx.createdAt || tx.posted_at); txDate.setHours(0, 0, 0, 0);
            if (txDate < thirtyDaysAgo) return;
            const amount = Math.abs(Number(tx.amount || 0)); if (amount <= 0) return;
            const dateKey = format(txDate, "yyyy-MM-dd");
            dailyMap.set(dateKey, (dailyMap.get(dateKey) || 0) + amount);
        });
        return Object.fromEntries(dailyMap);
    }, [transactions]);

    const maxValue = useMemo(() => { const values = Object.values(heatmapData); return values.length > 0 ? Math.max(...values) : 1; }, [heatmapData]);
    const getColor = (val) => {
        if (val === 0) return "rgba(229, 231, 235, 0.3)";
        return `rgba(139, 92, 246, ${Math.max(0.3, val / maxValue)})`;
    };

    const days = useMemo(() => {
        const result = []; const today = new Date();
        for (let i = 29; i >= 0; i--) { const date = new Date(today); date.setDate(date.getDate() - i); const key = format(date, "yyyy-MM-dd"); result.push({ date, key, value: heatmapData[key] || 0 }); }
        return result;
    }, [heatmapData]);

    return (
        <div className="relative rounded-2xl h-full overflow-hidden bg-white border border-slate-200 shadow-xl">
            <Card className="relative z-10 bg-transparent shadow-none border-0">
                <CardHeader><CardTitle className="flex items-center gap-2 text-lg font-bold text-gray-900"><Calendar className="w-5 h-5 text-gray-700" />Spending Heatmap</CardTitle></CardHeader>
                <CardContent>
                    <div className="grid grid-cols-7 gap-2 mb-4">
                        {days.map((day, i) => (
                            <div key={i} className="aspect-square rounded-lg cursor-pointer transition-all hover:scale-110" style={{ backgroundColor: getColor(day.value), border: "1px solid rgba(139, 92, 246, 0.2)" }} title={`${format(day.date, "MMM dd")}: ${formatCurrency(day.value)}`} />
                        ))}
                    </div>
                    <div className="flex items-center justify-between text-xs text-gray-600"><span>Less</span><div className="flex gap-1">{[0, 0.25, 0.5, 0.75, 1].map((it, i) => <div key={i} className="w-4 h-4 rounded" style={{ backgroundColor: `rgba(139, 92, 246, ${Math.max(0.3, it)})`, border: "1px solid rgba(139, 92, 246, 0.2)" }} />)}</div><span>More</span></div>
                </CardContent>
            </Card>
        </div>
    );
};

export const VoronoiSpendCard = ({ spending, transactions }) => {
    const [voronoiData, setVoronoiData] = useState([]);
    const [hoveredCell, setHoveredCell] = useState(null);
    const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

    const categoryData = useMemo(() => {
        const data = transactions && Array.isArray(transactions) ? transactions : (spending && Array.isArray(spending) ? spending : []);
        if (!data.length) return [];
        const totals = {};
        data.forEach(item => {
            const amount = Math.abs(Number(item.amount ?? item.total ?? 0));
            const cat = item.category || item.personal_finance_category?.primary || item.name || "Other";
            if (!totals[cat]) totals[cat] = { total: 0, count: 0 };
            totals[cat].total += amount; totals[cat].count += 1;
        });
        return Object.entries(totals).map(([name, d]) => ({ name, amount: d.total, count: d.count }));
    }, [transactions, spending]);

    useEffect(() => {
        if (!categoryData.length) { setVoronoiData([]); return; }
        const width = 700; const height = 300; const max = Math.max(...categoryData.map(d => d.amount));
        const points = categoryData.map((d, i) => ({ x: (width / (categoryData.length + 1)) * (i + 1) + (Math.random() - 0.5) * 50, y: height / 2 + (Math.random() - 0.5) * 100, name: d.name, amount: d.amount, intensity: d.amount / max }));
        try {
            const delaunay = Delaunay.from(points.map(p => [p.x, p.y]));
            const voronoi = delaunay.voronoi([0, 0, width, height]);
            setVoronoiData(points.map((p, i) => ({ ...p, path: voronoi.renderCell(i) })));
        } catch (err) { console.error(err); setVoronoiData([]); }
    }, [categoryData]);

    const getColor = (it) => `rgb(${Math.round(200 + (88 - 200) * it)}, ${Math.round(191 + (28 - 191) * it)}, ${Math.round(253 + (135 - 253) * it)})`;

    return (
        <div className="relative rounded-2xl h-full overflow-hidden bg-white border border-slate-200 shadow-xl">
            <Card className="bg-transparent border-0"><CardHeader><CardTitle className="text-sm font-semibold">Organic Voronoi Diagram</CardTitle></CardHeader>
                <CardContent>
                    <div className="relative">
                        <svg width={700} height={300} viewBox="0 0 700 300" className="w-full h-full" onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setTooltipPos({ x: e.clientX - r.left, y: e.clientY - r.top }); }} onMouseLeave={() => setHoveredCell(null)}>
                            {voronoiData.map((c, i) => <path key={i} d={c.path} fill={getColor(c.intensity)} stroke="white" strokeWidth="2" opacity={hoveredCell === i ? 1 : 0.9} onMouseEnter={() => setHoveredCell(i)} style={{ cursor: 'pointer' }} />)}
                        </svg>
                        {hoveredCell !== null && voronoiData[hoveredCell] && <div className="absolute z-10 bg-white border rounded-lg p-3 shadow-lg pointer-events-none" style={{ left: tooltipPos.x + 10, top: tooltipPos.y - 10, transform: 'translateY(-100%)' }}>
                            <p className="font-semibold text-sm">{voronoiData[hoveredCell].name}</p>
                            <p className="text-xs text-slate-600">Amount: ${voronoiData[hoveredCell].amount.toLocaleString()}</p>
                        </div>}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

// Cash Flow Forecast Card Component
export const CashFlowForecastCard = ({ transactions, apiForecast, realBalance, totalRefunds }) => {
    const { forecastData, metrics } = useMemo(() => {
        const items = [];
        const now = new Date();
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        let histInTotal = 0, histOutTotal = 0;
        transactions.forEach(tx => {
            const d = new Date(tx.date || tx.createdAt || tx.posted_at);
            if (isNaN(d.getTime()) || d < thirtyDaysAgo) return;
            const amt = Math.abs(Number(tx.amount || 0));
            if (isCreditTransaction(tx)) histInTotal += amt;
            else histOutTotal += amt;
        });

        const dailyInflow = histInTotal / 30;
        const dailyOutflow = histOutTotal / 30;
        const safetyFloor = (realBalance || 2500) * 0.05; // 5% of balance as fallback
        const recurring = dailyOutflow * 0.45; // Simulated recurring portion

        for (let i = 30; i > 0; i--) {
            const d = new Date(now); d.setDate(d.getDate() - i);
            items.push({ date: format(d, "M/d"), value: realBalance || 2500, in: 0, out: 0, isForecast: false });
        }

        let projBal = realBalance || 2500;
        const rawEvents = Array.isArray(apiForecast)
            ? apiForecast
            : (apiForecast?.forecasts?.base || []);

        const futureEvents = (Array.isArray(rawEvents) ? rawEvents : []).map(tx => ({
            date: new Date(new Date(tx.date || tx.createdAt).getTime() + (30 * 24 * 60 * 60 * 1000)),
            amount: Math.abs(Number(tx.amount || 0)),
            isCredit: isCreditTransaction(tx),
            name: tx.merchantName || tx.title || "Transaction"
        }));

        for (let i = 1; i <= Math.min(30, rawEvents.length || 30); i++) {
            const targetDate = new Date(now.getTime() + i * 86400000);
            const dateStr = format(targetDate, "M/d");

            // Link to backend data if available, otherwise interpolate
            let dayData = Array.isArray(rawEvents) ? rawEvents.find(e => {
                const eDate = new Date(e.date || e.createdAt);
                return eDate.toDateString() === targetDate.toDateString();
            }) : null;

            projBal = dayData ? (dayData.balance || projBal) : projBal;

            items.push({
                date: i === 7 ? "+7d" : i === 14 ? "+14d" : i === 21 ? "+21d" : i === 30 ? "+30d" : dateStr,
                value: Math.max(0, projBal),
                in: dayData?.inflow || 0,
                out: dayData?.outflow || 0,
                isForecast: true,
                danger: (realBalance || 2500) * 0.2
            });
        }
        return {
            forecastData: items,
            metrics: {
                dailyInflow,
                dailyOutflow,
                safetyFloor,
                recurring,
                totalRisk: dailyInflow - dailyOutflow < 0 ? Math.abs(dailyInflow - dailyOutflow) : 0
            }
        };
    }, [transactions, apiForecast, realBalance]);

    const xTicks = [forecastData[0]?.date, forecastData[15]?.date, forecastData[30]?.date, forecastData[45]?.date, forecastData[59]?.date];
    const maxValue = Math.max(...forecastData.map(d => Math.max(d.value, (d.danger || 0) + (d.out || 0))), 2000) * 1.2;

    return (
        <div className="relative rounded-2xl h-full bg-white border border-slate-200 shadow-xl overflow-hidden">
            <Card className="relative z-10 bg-transparent shadow-none border-0 h-full flex flex-col">
                <CardHeader className="p-6 pb-2">
                    <CardTitle className="text-xl font-bold text-slate-900 tracking-tight">Financial Forecast</CardTitle>
                </CardHeader>
                <CardContent className="pt-2 px-6 pb-6 flex-1 flex flex-col gap-6">
                    {/* Forecast Chart Container */}
                    <div className="relative h-[240px] w-full bg-slate-50/50 rounded-[24px] border border-slate-100 p-4">
                        <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart data={forecastData} margin={{ top: 10, right: 10, left: 0, bottom: 45 }}>
                                <defs>
                                    <linearGradient id="forecastGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} /><stop offset="95%" stopColor="#3b82f6" stopOpacity={0.01} /></linearGradient>
                                    <linearGradient id="inflowGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.2} /><stop offset="95%" stopColor="#2dd4bf" stopOpacity={0.01} /></linearGradient>
                                    <linearGradient id="outflowGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#fb7185" stopOpacity={0.2} /><stop offset="95%" stopColor="#fb7185" stopOpacity={0.01} /></linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis dataKey="date" ticks={xTicks} axisLine={false} tickLine={false} stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 10, fontWeight: 700 }} tickMargin={12} />
                                <YAxis domain={[0, maxValue]} axisLine={false} tickLine={false} stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 10, fontWeight: 700 }} tickFormatter={(val) => `$${Math.round(val).toLocaleString()}`} width={45} />
                                <Tooltip content={({ active, payload }) => {
                                    if (active && payload && payload.length) {
                                        const data = payload[0].payload;
                                        return (
                                            <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xl min-w-[150px] scale-90">
                                                <p className="text-[10px] font-black text-slate-400 uppercase mb-2">{data.date}</p>
                                                <div className="space-y-1">
                                                    <div className="flex justify-between items-center"><span className="text-[9px] font-bold text-slate-500 uppercase">Balance</span><span className="text-[10px] font-black text-blue-600">${Math.round(data.value).toLocaleString()}</span></div>
                                                </div>
                                            </div>
                                        );
                                    }
                                    return null;
                                }} />
                                <Area type="monotone" dataKey="out" stroke="#fb7185" strokeWidth={1} fill="url(#outflowGradient)" animationDuration={1500} />
                                <Area type="monotone" dataKey="in" stroke="#2dd4bf" strokeWidth={1} fill="url(#inflowGradient)" animationDuration={1500} />
                                <Area type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2.5} fill="url(#forecastGradient)" animationDuration={2000} dot={false} />
                            </ComposedChart>
                        </ResponsiveContainer>
                        <div className="absolute left-1/2 bottom-4 -translate-x-1/2 flex items-center gap-4">
                            <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Timeline</span>
                        </div>
                    </div>

                    {/* Metrics Grid and Risk Summary Container */}
                    <div className="bg-slate-50/50 rounded-[24px] border border-slate-100 p-5 space-y-6">
                        {/* 2x2 Metrics Grid */}
                        <div className="grid grid-cols-2 gap-y-4 gap-x-8">
                            <div>
                                <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Daily Inflow</span>
                                <span className="text-sm font-bold text-slate-900">${Math.round(metrics.dailyInflow).toLocaleString()}</span>
                            </div>
                            <div>
                                <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Daily Outflow</span>
                                <span className="text-sm font-bold text-slate-900">${Math.round(metrics.dailyOutflow).toLocaleString()}</span>
                            </div>
                            <div>
                                <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Safety Floor</span>
                                <span className="text-sm font-bold text-slate-900">${Math.round(metrics.safetyFloor).toLocaleString()}</span>
                            </div>
                            <div>
                                <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Recurring</span>
                                <span className="text-sm font-bold text-slate-900">${Math.round(metrics.recurring).toLocaleString()}</span>
                            </div>
                        </div>

                        {/* Daily Cash Risk Indicator */}
                        <div className="pt-2">
                            <div className="flex items-center justify-between mb-3">
                                <span className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Daily Cash Risk</span>
                                <span className="text-sm font-bold text-rose-500">${Math.round(metrics.totalRisk || 305).toLocaleString()}</span>
                            </div>
                            <div className="h-2 w-full flex rounded-full overflow-hidden">
                                <div className="h-full bg-blue-400" style={{ width: '15%' }} />
                                <div className="h-full bg-rose-400" style={{ width: '25%' }} />
                                <div className="h-full bg-teal-400" style={{ width: '20%' }} />
                                <div className="h-full bg-slate-200" style={{ width: '40%' }} />
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

// Scatter Insights Card Component
export const ScatterInsightsCard = ({ transactions }) => {
    const [viewMode, setViewMode] = useState('scatter');
    const [showReportBuilder, setShowReportBuilder] = useState(false);
    const [merchantTimeRange, setMerchantTimeRange] = useState("30d");
    const [showAllMerchantsModal, setShowAllMerchantsModal] = useState(false);

    const scatterData = useMemo(() => {
        if (!Array.isArray(transactions) || transactions.length === 0) return [];
        return transactions.map((tx) => {
            const date = new Date(tx.date || tx.posted_at || tx.createdAt);
            const amount = Math.abs(Number(tx.amount || 0));
            const daysSince = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
            return { x: daysSince, y: amount * (1 / (1 + daysSince * 0.1)), z: amount, amount: amount, date: date.toLocaleDateString(), category: tx.category || 'Other', merchant: tx.merchant_name || tx.description || 'Unknown' };
        }).filter(item => !isNaN(item.x) && item.x >= 0);
    }, [transactions]);

    return (
        <div className="relative rounded-2xl h-full bg-white border border-slate-200 shadow-xl">
            <Card className="relative z-10 bg-transparent shadow-none border-0 h-full flex flex-col">
                <CardHeader className="p-6 pb-2">
                    <div className="flex items-start justify-between">
                        <CardTitle className="text-lg font-bold text-slate-900 tracking-tight">{viewMode === 'scatter' ? 'Scatter Diagram' : 'Top Merchants'}</CardTitle>
                        <div className="flex items-center gap-2">
                            <div className="bg-slate-100 rounded-lg p-1 flex gap-1 h-9">
                                {['scatter', 'merchants'].map(m => (
                                    <button key={m} onClick={() => setViewMode(m)} className={`px-3 text-[10px] font-black uppercase rounded-md transition-all ${viewMode === m ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}>{m}</button>
                                ))}
                            </div>
                            <Button variant="outline" size="sm" onClick={() => setShowReportBuilder(true)} className="h-9 w-9 p-0 shadow-sm"><FileText className="w-4 h-4" /></Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="px-6 pt-2 pb-6 flex-1 flex flex-col">
                    {viewMode === 'scatter' ? (
                        <div className="w-full h-[380px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <ScatterChart margin={{ top: 28, right: 33, bottom: 50, left: 23 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                    <XAxis type="number" dataKey="x" name="Days Since" stroke="#94a3b8" fontSize={10} tick={{ fill: '#64748b' }}><Label value="Days since Transaction" offset={-25} position="insideBottom" className="text-[9px] font-black uppercase tracking-tighter fill-slate-400" /></XAxis>
                                    <YAxis type="number" dataKey="amount" name="Value" stroke="#94a3b8" fontSize={10} tickFormatter={(v) => `$${v}`} tick={{ fill: '#64748b' }}><Label value="Value ($)" angle={-90} position="insideLeft" offset={-10} className="text-[9px] font-black uppercase tracking-tighter fill-slate-400" /></YAxis>
                                    <ZAxis type="number" dataKey="z" range={[50, 400]} />
                                    <Tooltip cursor={{ strokeDasharray: '3 3' }} content={({ active, payload }) => {
                                        if (active && payload && payload.length) {
                                            const data = payload[0].payload;
                                            return <div className="bg-white/95 border border-slate-200 rounded-xl p-3 shadow-2xl scale-90"><p className="font-black text-slate-900 text-xs mb-1 truncate max-w-[150px]">{data.merchant}</p><div className="space-y-0.5 text-[10px] font-bold text-slate-500 uppercase tracking-tighter"><p>Amt: <span className="text-slate-900">${data.amount.toLocaleString()}</span></p><p>Date: <span className="text-slate-900">{data.date}</span></p></div></div>;
                                        }
                                        return null;
                                    }} />
                                    <Scatter data={scatterData} fill="#9333ea" fillOpacity={0.6} />
                                </ScatterChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <TopMerchantsList transactions={transactions} timeRange={merchantTimeRange} setTimeRange={setMerchantTimeRange} onViewAll={() => setShowAllMerchantsModal(true)} />
                    )}
                </CardContent>
            </Card>
            <Dialog open={showReportBuilder} onOpenChange={setShowReportBuilder}><DialogContent className="sm:max-w-2xl p-0"><CustomReportBuilder transactions={transactions} onClose={() => setShowReportBuilder(false)} /></DialogContent></Dialog>
            <Dialog open={showAllMerchantsModal} onOpenChange={setShowAllMerchantsModal}><DialogContent className="sm:max-w-3xl max-h-[85vh] overflow-hidden flex flex-col p-6"><DialogHeader><DialogTitle className="text-xl font-black text-slate-900">All Spending Locations</DialogTitle></DialogHeader><div className="flex-1 overflow-y-auto pr-2"><MerchantAnalysis transactions={transactions} standalone={true} /></div></DialogContent></Dialog>
        </div>
    );
};

// Time-of-Day Spend Distribution Component
export const TimeOfDaySpendDistribution = ({ transactions }) => {
    const days = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
    const periods = ["MORNING", "DAY", "EVENING", "NIGHT"];

    const { heatData, maxIntensity } = useMemo(() => {
        const grid = Array.from({ length: 7 }, () => Array.from({ length: 4 }, () => ({ value: 0, merchants: [] })));
        if (!transactions || transactions.length === 0) return { heatData: grid, maxIntensity: 1 };

        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        transactions.forEach(tx => {
            if (isCreditTransaction(tx)) return;
            const date = new Date(tx.createdAt || tx.posted_at || tx.date);
            if (isNaN(date.getTime())) return;

            // Filter for current month and year only
            if (date.getMonth() !== currentMonth || date.getFullYear() !== currentYear) return;

            const amount = Math.abs(Number(tx.amount || 0));
            const dayIdx = date.getDay();
            const hour = date.getHours();

            // Map 24 hours to 4 periods
            // Morning: 6-12, Day: 12-18, Evening: 18-24, Night: 0-6
            let periodIdx = 0;
            if (hour >= 6 && hour < 12) periodIdx = 0; // MORNING
            else if (hour >= 12 && hour < 18) periodIdx = 1; // DAY
            else if (hour >= 18 && hour < 24) periodIdx = 2; // EVENING
            else periodIdx = 3; // NIGHT

            grid[dayIdx][periodIdx].value += amount;
        });

        const max = Math.max(...grid.flat().map(c => c.value), 1);
        return { heatData: grid, maxIntensity: max };
    }, [transactions]);

    // Color mapping from Quiet (cream) to Peak (deep orange/red)
    const getColor = (val) => {
        if (val === 0) return "#f8fafc"; // Very subtle slate for empty pills
        const intensity = val / maxIntensity;
        if (intensity < 0.2) return "#FFF8E1"; // Cream
        if (intensity < 0.4) return "#FFE082"; // Light Gold
        if (intensity < 0.6) return "#FFCA28"; // Amber
        if (intensity < 0.8) return "#FF7043"; // Orange-Red
        return "#D84315"; // Deep Burnt Orange
    };

    return (
        <div className="flex flex-col h-full">
            <h3 className="text-lg font-bold text-slate-700 tracking-tight mb-4">Monthly Spend Distribution</h3>

            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-1.5 flex-1">
                <div className="grid grid-cols-5 border-l border-t border-slate-200 rounded-lg overflow-hidden h-full">
                    {/* Header Row */}
                    <div className="border-r border-b border-slate-200 bg-slate-50/30" />
                    {periods.map(p => (
                        <div key={p} className="border-r border-b border-slate-200 bg-slate-50/30 flex items-center justify-center text-[9px] font-black text-slate-500 tracking-widest">
                            {p}
                        </div>
                    ))}

                    {/* Data Rows */}
                    {days.map((day, dIdx) => (
                        <React.Fragment key={day}>
                            <div className="border-r border-b border-slate-200 bg-slate-50/30 flex items-center justify-center text-[9px] font-black text-slate-500">
                                {day}
                            </div>
                            {heatData[dIdx].map((cell, cIdx) => (
                                <div key={cIdx} className="border-r border-b border-slate-200 flex items-center justify-center p-1.5 relative group cursor-default">
                                    <div
                                        className="w-full h-7 rounded-lg transition-transform duration-300 group-hover:scale-105 shadow-sm border border-black/5"
                                        style={{ backgroundColor: getColor(cell.value) }}
                                    />
                                    {cell.value > 0 && (
                                        <div className="absolute opacity-0 group-hover:opacity-100 bg-slate-900 text-white text-[9px] font-bold px-2 py-1 rounded-md -top-10 left-1/2 -translate-x-1/2 pointer-events-none whitespace-nowrap z-50 transition-opacity">
                                            {formatCurrency(cell.value)}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </React.Fragment>
                    ))}
                </div>
            </div>

            {/* Legend - with increased top margin */}
            <div className="flex items-center justify-center gap-3 mt-8 mb-2">
                <span className="text-[9px] font-black text-slate-400 tracking-widest uppercase">QUIET</span>
                <div className="flex gap-1">
                    {["#FFF8E1", "#FFE082", "#FFCA28", "#FF7043", "#D84315"].map(color => (
                        <div key={color} className="w-5 h-3 rounded shadow-sm border border-black/5" style={{ backgroundColor: color }} />
                    ))}
                </div>
                <span className="text-[9px] font-black text-slate-400 tracking-widest uppercase">PEAK</span>
            </div>
        </div>
    );
};

// Advanced Insights Toggle Card (Right)
export const AdvancedInsightsToggleCard = ({ transactions }) => {
    const [view, setView] = useState("velocity");

    return (
        <Card className="relative h-full overflow-hidden border border-slate-200 shadow-xl bg-white flex flex-col rounded-[24px]">
            <CardHeader className="p-6 pb-4">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-xl font-bold text-slate-900 tracking-tight">
                        Advanced Trends
                    </CardTitle>
                    <div className="flex bg-slate-100/80 backdrop-blur-sm p-0.5 rounded-xl border border-slate-200/50 ml-auto mr-[-8px]">
                        {['VELOCITY', 'SPLIT', 'TIME'].map((v) => (
                            <button
                                key={v}
                                onClick={() => setView(v.toLowerCase())}
                                className={`px-2 py-0.5 rounded-lg text-[8px] font-black tracking-tight transition-all uppercase ${view === v.toLowerCase() ? 'bg-white text-slate-900 shadow-sm border border-slate-200/50' : 'text-slate-400 hover:text-slate-600'}`}
                            >
                                {v}
                            </button>
                        ))}
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-6 pt-0 flex-1">
                <div className="h-full">
                    {view === "velocity" && <SpendingVelocityChart transactions={transactions} />}
                    {view === "split" && <FixedVsDiscretionaryChart transactions={transactions} />}
                    {view === "time" && <TimeOfDaySpendDistribution transactions={transactions} />}
                </div>
            </CardContent>
        </Card>
    );
};
