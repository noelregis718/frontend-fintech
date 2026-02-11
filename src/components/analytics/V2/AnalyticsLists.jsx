import React, { useMemo, useState, useEffect } from "react";
import { ChevronRight } from "lucide-react";
import { Button } from "../../ui/button";
import { formatCurrency } from "./AnalyticsUtils";

// Spending Habits Component
export const SpendingHabitsContainer = ({ transactions, habitsData }) => {
    const defaultLabels = {
        late_night_food: "trips",
        subscription_pattern: "services",
        high_frequency_spending: "visits"
    };

    const habits = useMemo(() => {
        if (!habitsData || habitsData.length === 0) return [];

        const defaultColors = [
            { color: "bg-orange-100 text-orange-600", accent: "text-orange-500" },
            { color: "bg-blue-100 text-blue-600", accent: "text-blue-500" },
            { color: "bg-indigo-100 text-indigo-600", accent: "text-indigo-500" },
            { color: "bg-purple-100 text-purple-600", accent: "text-purple-500" },
            { color: "bg-emerald-100 text-emerald-600", accent: "text-emerald-500" },
            { color: "bg-rose-100 text-rose-600", accent: "text-rose-500" },
        ];

        return habitsData.map((h, i) => ({
            ...h,
            timeframe: h.peakTime || "Various",
            impactValue: h.percentageOfCategory !== undefined ? h.percentageOfCategory : 0,
            color: defaultColors[i % defaultColors.length].color,
            accent: defaultColors[i % defaultColors.length].accent,
            trendDisplay: h.trend > 0 ? `+${(h.trend / 10).toFixed(0)}%` : "Stable",
            countLabel: defaultLabels[h.id] || "times"
        }));
    }, [habitsData]);

    const [selectedHabitId, setSelectedHabitId] = useState(null);
    const selectedHabit = habits.find(h => h.id === selectedHabitId) || habits[0];

    useEffect(() => {
        if (habits.length > 0 && !selectedHabitId) {
            setSelectedHabitId(habits[0].id);
        }
    }, [habits, selectedHabitId]);

    if (habits.length === 0) return null;

    return (
        <div className="relative rounded-2xl h-full overflow-hidden border border-slate-200 shadow-xl flex flex-col xl:flex-row bg-white">
            <div className="xl:w-[300px] flex flex-col border-r border-slate-100 relative z-10 shrink-0">
                <div className="p-3 pl-5 pb-1"><h3 className="text-[14px] font-black text-slate-900 uppercase tracking-wider">Spending Habits</h3></div>
                <div className="p-2.5 pt-1.5 space-y-2 flex-1 overflow-y-auto custom-scrollbar">
                    {habits.map((habit) => (
                        <button
                            key={habit.id}
                            onClick={() => setSelectedHabitId(habit.id)}
                            className={`w-full text-left p-2.5 rounded-xl transition-all border ${selectedHabit?.id === habit.id ? 'bg-white shadow-md border-slate-200 translate-x-1 ring-2 ring-slate-50' : 'bg-white/60 border-transparent hover:bg-slate-50 shadow-sm'}`}
                        >
                            <div className="flex items-start gap-2.5">
                                <div className="w-8 h-8 flex items-center justify-center text-xl shrink-0">
                                    {habit.icon || "📊"}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-black text-[14px] text-slate-900 leading-[1.1] mb-1">{habit.title}</h4>
                                    <div className="flex items-center gap-x-1.5 text-[10px] mb-1.5">
                                        <span className="font-bold text-slate-500">{habit.count} {habit.countLabel}</span>
                                        <div className="w-1 h-1 rounded-full bg-slate-200" />
                                        <span className="font-black text-slate-900">${Math.round(Number(habit.total)).toLocaleString()}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <div className="text-[8px] text-slate-400 font-bold uppercase tracking-wider">{habit.timeframe}</div>
                                        <span className={`text-[9px] font-black uppercase ${habit.trend > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                                            {habit.trendDisplay}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </button>
                    ))}
                    <div className="pt-2 flex justify-center pb-1">
                        <Button variant="outline" className="h-7 text-slate-900 font-bold text-[9px] uppercase px-4 rounded-lg shadow-sm border-slate-200 hover:bg-slate-50 transition-all group flex items-center gap-1">
                            Expand Analysis <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5" />
                        </Button>
                    </div>
                </div>
            </div>

            <div className="flex-1 flex flex-col bg-slate-50/20 p-5 relative z-10">
                <div className="flex flex-col items-start mb-6 w-full">
                    <div className="flex items-center gap-4 w-full">
                        <div className="w-14 h-14 flex items-center justify-center text-4xl shrink-0">
                            {selectedHabit.icon || "📊"}
                        </div>
                        <div className="flex-1 min-w-0">
                            <h2 className="text-xl font-black text-slate-900 mb-1 leading-tight">{selectedHabit.title}</h2>
                            <div className="flex items-center gap-3 text-[9px] font-black text-slate-400 uppercase tracking-widest">
                                <span className="flex items-center gap-1"><div className="w-1 h-1 rounded-full bg-slate-300" />{selectedHabit.count} {selectedHabit.countLabel}</span>
                                <span className="flex items-center gap-1"><div className="w-1 h-1 rounded-full bg-slate-300" />${Math.round(Number(selectedHabit.total)).toLocaleString()} spent</span>
                                <span className="flex items-center gap-1 text-rose-500 font-black"><div className="w-1 h-1 rounded-full bg-rose-500" />{selectedHabit.trendDisplay}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex-1 flex flex-col justify-center gap-6 py-2">
                    <div className="relative h-28 bg-white/50 rounded-2xl border border-white p-4 shadow-sm overflow-hidden">
                        <svg className="absolute inset-x-0 top-4 bottom-6 w-full h-full p-1 overflow-visible" preserveAspectRatio="none">
                            <defs>
                                <linearGradient id="habitLineGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            {(() => {
                                const intensity = selectedHabit.dailyIntensity || Array(24).fill(0);
                                const points = intensity.map((val, i) => ({
                                    x: (i / 23) * 100,
                                    y: 80 - (val / 100) * 70
                                }));
                                const pathD = `M ${points.map(p => `${p.x} ${p.y}`).join(' L ')}`;
                                const areaD = `${pathD} L 100 100 L 0 100 Z`;
                                return (
                                    <>
                                        <path d={areaD} fill="url(#habitLineGradient)" opacity="0.5" />
                                        <path
                                            d={pathD}
                                            fill="none"
                                            stroke="#3b82f6"
                                            strokeWidth="2.5"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        />
                                    </>
                                );
                            })()}
                        </svg>
                        <div className="absolute bottom-2 left-5 right-5 flex justify-between text-[8px] font-black text-slate-400 uppercase tracking-widest">
                            <span>Morning Activity</span>
                            <span>Evening Peak</span>
                        </div>
                    </div>

                    <div className="w-full">
                        <div className="flex justify-between gap-1.5 h-16 items-end mb-3">
                            {[...Array(24)].map((_, i) => {
                                const isPeak = (selectedHabit.id === 'late_night_food' && i >= 18 && i <= 22) || (selectedHabit.id === 'subscription_pattern' && i === 7) || (i > 8 && i < 14);
                                return (
                                    <div
                                        key={i}
                                        className={`flex-1 rounded-sm transition-all duration-500 ${isPeak ? 'shadow-md shadow-orange-100' : 'opacity-40'}`}
                                        style={{
                                            height: `${15 + (isPeak ? 85 : 5 + Math.random() * 20)}%`,
                                            backgroundColor: isPeak ? '#f97316' : '#94a3b8'
                                        }}
                                    />
                                );
                            })}
                        </div>
                        <div className="flex justify-between items-center text-[8px] font-black text-slate-400 px-1 uppercase tracking-widest">
                            <span>00:00</span>
                            <span className="text-orange-500 font-black px-2 py-0.5 bg-orange-50 rounded-full border border-orange-100/30">
                                Peak: {selectedHabit.timeframe}
                            </span>
                            <span>23:59</span>
                        </div>
                    </div>
                </div>

                <div className="pt-5 border-t border-slate-100 w-full mt-auto">
                    <div className="flex items-center gap-4 p-4 bg-white shadow-sm rounded-2xl border border-slate-100">
                        <div className="w-12 h-12 rounded-xl bg-slate-900 flex items-center justify-center text-white shadow-lg shrink-0">
                            <span className="text-lg font-black">{selectedHabit.impactValue}%</span>
                        </div>
                        <div className="flex-1">
                            <h4 className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Impact Analysis</h4>
                            <p className="text-[12px] text-slate-700 font-bold leading-tight">
                                This represents <span className="text-slate-900 font-black underline decoration-orange-400 decoration-2 underline-offset-2">{selectedHabit.impact}</span> leverage within its category.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Top Merchants List Component
export const TopMerchantsList = ({ transactions, timeRange, setTimeRange, onViewAll }) => {
    const barChartData = useMemo(() => {
        if (!transactions?.length) return [];
        const map = new Map();
        const days = timeRange === "7d" ? 7 : 30;
        const from = new Date(); from.setDate(from.getDate() - days); from.setHours(0, 0, 0, 0);
        transactions.forEach(tx => {
            const dt = new Date(tx.date || tx.createdAt || tx.posted_at);
            if (dt >= from) {
                const amt = Math.abs(Number(tx.amount || 0)); if (amt <= 0) return;
                const m = tx.merchant_name || tx.merchant || tx.name || tx.description || "Unknown";
                map.set(m, (map.get(m) || 0) + amt);
            }
        });
        const sorted = Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8);
        const max = Math.max(...sorted.map(m => m[1])) || 1;
        return sorted.map(m => ({ name: m[0], amount: Math.round(m[1]), ratio: m[1] / max }));
    }, [transactions, timeRange]);

    return (
        <div className="flex flex-col h-full">
            <div className="flex items-center justify-between mb-4 px-6 mt-2">
                <div className="inline-flex rounded-lg bg-slate-100/80 p-1 scale-90 origin-left">
                    <button onClick={() => setTimeRange("30d")} className={`px-3 py-1 text-[10px] font-bold rounded-md ${timeRange === "30d" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}>30 DAYS</button>
                    <button onClick={() => setTimeRange("7d")} className={`px-3 py-1 text-[10px] font-bold rounded-md ${timeRange === "7d" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}>7 DAYS</button>
                </div>
                <Button variant="ghost" size="sm" onClick={onViewAll} className="text-[10px] uppercase font-bold text-purple-600 h-7 px-2">View All</Button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 custom-scrollbar">
                {barChartData.length === 0 ? <div className="flex h-40 items-center justify-center text-xs text-slate-400">No data available</div> : (
                    <div className="space-y-4">
                        {barChartData.map((m, i) => (
                            <div key={m.name} className="flex items-center gap-3">
                                <div className="w-[220px] text-[11px] font-medium text-slate-700 truncate">{m.name}</div>
                                <div className="flex-1 relative h-6 rounded-full bg-slate-100/50 overflow-hidden"><div className={`absolute inset-y-0 left-0 rounded-full ${i % 2 === 0 ? "bg-orange-500" : "bg-teal-500"}`} style={{ width: `${Math.max(8, m.ratio * 100)}%` }} /></div>
                                <div className="w-16 text-right text-[11px] font-black text-slate-900 pr-2">{m.amount.toLocaleString()}</div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

// Merchant Analysis Component
export const MerchantAnalysis = ({ transactions }) => {
    const [modalTimeRange, setModalTimeRange] = useState("30d");
    const data = useMemo(() => {
        if (!transactions?.length) return [];
        const map = new Map();
        const from = new Date(); from.setDate(from.getDate() - (modalTimeRange === "7d" ? 7 : 30)); from.setHours(0, 0, 0, 0);
        transactions.forEach(tx => {
            const dt = new Date(tx.date || tx.createdAt || tx.posted_at);
            if (dt >= from) {
                const m = tx.merchant_name || tx.merchant || tx.name || tx.description || "Unknown";
                const amt = Math.abs(Number(tx.amount || 0)); if (amt <= 0) return;
                const ex = map.get(m) || { name: m, total: 0, count: 0, category: tx.category || "Other" };
                map.set(m, { ...ex, total: ex.total + amt, count: ex.count + 1 });
            }
        });
        return Array.from(map.values()).sort((a, b) => b.total - a.total);
    }, [transactions, modalTimeRange]);

    return (
        <div className="mt-4">
            <div className="flex items-center mb-4 px-1"><div className="inline-flex rounded-full bg-slate-100 p-0.5 text-xs">
                <button onClick={() => setModalTimeRange("30d")} className={`px-3 py-1 rounded-full font-bold ${modalTimeRange === "30d" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}>Last 30 days</button>
                <button onClick={() => setModalTimeRange("7d")} className={`px-3 py-1 rounded-full font-bold ${modalTimeRange === "7d" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}>Last 7 days</button>
            </div></div>
            <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                {data.length === 0 ? <div className="flex h-64 items-center justify-center text-sm text-slate-400 font-bold uppercase">No data available</div> : data.map((m, i) => (
                    <div key={i} className="flex items-center justify-between p-4 bg-slate-50/50 border rounded-2xl hover:bg-white hover:shadow-xl transition-all group">
                        <div className="flex-1 min-w-0"><div className="font-black text-slate-900 truncate group-hover:text-purple-600 transition-colors uppercase text-sm">{m.name}</div><div className="text-[10px] text-slate-400 font-bold uppercase">{m.count} transactions • {m.category}</div></div>
                        <div className="text-right ml-4"><div className="font-black text-slate-900 text-sm">{formatCurrency(m.total)}</div><div className="text-[10px] text-slate-400 font-bold uppercase">Avg: {formatCurrency(m.total / m.count)}</div></div>
                    </div>
                ))}
            </div>
        </div>
    );
};
