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

        const sanitizeTitle = (title) => {
            if (!title) return "Spending Pattern";
            // Remove "null" (case insensitive) and clean up spaces
            let sanitized = title.replace(/\s*null\s*/gi, ' ').replace(/\s+/g, ' ').trim();
            return sanitized || "Spending Pattern";
        };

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
            title: sanitizeTitle(h.title),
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
            <div className="xl:w-[420px] flex flex-col border-r border-slate-100 relative z-10 shrink-0">
                <div className="pt-6 pl-5 pb-4"><h3 className="text-lg font-bold text-slate-900 tracking-tight">Spending Habits</h3></div>
                <div className="p-3 pt-4 space-y-3 flex-1 overflow-y-auto custom-scrollbar">
                    {habits.map((habit) => (
                        <button
                            key={habit.id}
                            onClick={() => setSelectedHabitId(habit.id)}
                            className={`w-full text-left p-4 rounded-xl transition-all border ${selectedHabit?.id === habit.id ? 'bg-slate-50 shadow-md border-slate-400 ring-4 ring-slate-100 translate-x-1 z-10 relative' : 'bg-slate-50 border-slate-100 hover:bg-slate-50 hover:border-slate-200 shadow-sm'}`}
                        >
                            <div className="flex items-start">
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-bold text-[16px] text-slate-900 leading-tight mb-1 truncate">{habit.title}</h4>
                                    <div className="flex items-center gap-x-1.5 text-[11px] mb-1">
                                        <span className="font-bold text-slate-500">{habit.count} {habit.countLabel}</span>
                                        <div className="w-1 h-1 rounded-full bg-slate-200" />
                                        <span className="font-black text-slate-900">${Math.round(Number(habit.total)).toLocaleString()}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{habit.timeframe}</div>
                                        <span className={`text-[10px] font-black uppercase ${habit.trend > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                                            {habit.trendDisplay}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </button>
                    ))}
                    {habits.length > 5 && (
                        <div className="pt-2 flex justify-center pb-1">
                            <Button variant="outline" className="h-7 text-slate-900 font-bold text-[9px] uppercase px-4 rounded-lg shadow-sm border-slate-200 hover:bg-slate-50 transition-all group flex items-center gap-1">
                                Expand Analysis <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5" />
                            </Button>
                        </div>
                    )}
                </div>
            </div>

            <div className="flex-1 flex flex-col bg-slate-50/20 p-4 relative z-10">
                <div className="flex flex-col items-center mb-4 w-full text-center">
                    <div className="flex items-center gap-2 mb-1.5">
                        <span className="text-xl">{selectedHabit.icon}</span>
                        <h2 className="text-lg font-bold text-slate-900 leading-tight">{selectedHabit.title}</h2>
                    </div>

                    <div className="w-full h-px bg-slate-100 mb-1.5" />

                    <div className="flex items-center justify-center gap-2 text-[9px] font-bold text-slate-500 uppercase tracking-wider">
                        <span>{selectedHabit.count} {selectedHabit.countLabel} this month</span>
                        <span className="text-slate-300">•</span>
                        <span>${Math.round(Number(selectedHabit.total)).toLocaleString()} total</span>
                        <span className="text-slate-300">•</span>
                        <span className={selectedHabit.trend > 0 ? "text-orange-500" : "text-emerald-500"}>
                            {selectedHabit.trendDisplay} vs usual
                        </span>
                    </div>

                    <div className="w-full h-px bg-slate-100 mt-1.5 mb-6" />
                </div>

                <div className="flex-1 flex flex-col justify-center w-full px-2">
                    {/* Sparkline with dots */}
                    <div className="relative h-20 w-full mb-8">
                        <svg className="w-full h-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
                            {(() => {
                                const intensity = selectedHabit.dailyIntensity || Array(20).fill(20 + Math.random() * 30);
                                const points = intensity.map((val, i) => ({
                                    x: (i / (intensity.length - 1)) * 100,
                                    y: 80 - (val / 100) * 60
                                }));
                                const pathD = `M ${points.map(p => `${p.x} ${p.y}`).join(' L ')}`;
                                return (
                                    <>
                                        <path
                                            d={pathD}
                                            fill="none"
                                            stroke="#e2e8f0"
                                            strokeWidth="1.5"
                                        />
                                        {points.map((p, i) => (
                                            <circle
                                                key={i}
                                                cx={p.x}
                                                cy={p.y}
                                                r="1.2"
                                                fill="white"
                                                stroke="#cbd5e1"
                                                strokeWidth="0.8"
                                                className={i === 12 ? "fill-orange-400 stroke-orange-200 r-[2]" : ""}
                                            />
                                        ))}
                                    </>
                                );
                            })()}
                        </svg>
                        <div className="flex justify-between mt-1 text-[8px] font-bold text-slate-400 uppercase tracking-widest px-1">
                            <span>Jan</span>
                            <span>12 AM</span>
                        </div>
                    </div>

                    {/* Peak Times Heatmap Bar */}
                    <div className="w-full mb-8">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="flex-1 h-px bg-slate-100" />
                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap">Peak Times</span>
                            <div className="flex-1 h-px bg-slate-100" />
                        </div>

                        <div className="flex gap-1 h-8 w-full mb-3">
                            {[...Array(15)].map((_, i) => {
                                const intensityArr = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 0.9, 1, 0.8, 0.6, 0.4, 0.3, 0.2, 0.1];
                                const opacity = intensityArr[i] || 0.1;
                                return (
                                    <div
                                        key={i}
                                        className="flex-1 rounded-sm shadow-sm border border-black/5"
                                        style={{
                                            backgroundColor: `rgba(${selectedHabit.id === 'late_night_food' ? '249, 115, 22' : '59, 130, 246'}, ${opacity * 0.6})`
                                        }}
                                    />
                                );
                            })}
                        </div>

                        <div className="flex justify-between text-[9px] font-bold text-slate-400 px-1 uppercase tracking-widest">
                            <span>6 PM</span>
                            <span>9 PM</span>
                            <span>12 AM</span>
                        </div>
                    </div>

                    {/* Impact phrasing */}
                    <div className="w-full h-px bg-slate-100 mb-4" />
                    <div className="text-center px-4">
                        <p className="text-[11px] text-slate-600 font-medium leading-tight">
                            This habit made up <span className="text-slate-900 font-bold">{selectedHabit.impactValue}%</span> of your discretionary spending this month.
                        </p>
                    </div>
                </div>

                {/* Pagination Dots */}
                <div className="flex justify-center gap-1.5 mt-auto pt-4">
                    {[...Array(4)].map((_, i) => (
                        <div key={i} className={`w-1.5 h-1.5 rounded-full ${i === 2 ? 'bg-slate-400' : 'bg-slate-200'}`} />
                    ))}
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
            <div className="flex items-center justify-between mb-6 px-2 mt-4">
                <div className="inline-flex rounded-lg bg-slate-100/80 p-1 scale-90 origin-left">
                    <button onClick={() => setTimeRange("30d")} className={`px-3 py-1 text-[10px] font-bold rounded-md ${timeRange === "30d" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}>30 DAYS</button>
                    <button onClick={() => setTimeRange("7d")} className={`px-3 py-1 text-[10px] font-bold rounded-md ${timeRange === "7d" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}>7 DAYS</button>
                </div>
                <Button variant="ghost" size="sm" onClick={onViewAll} className="text-[10px] uppercase font-bold text-purple-600 h-7 px-2">View All</Button>
            </div>
            <div className="flex-1 overflow-y-auto px-2 custom-scrollbar">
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
