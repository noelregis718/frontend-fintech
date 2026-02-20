import React, { useMemo, useState } from "react";
import {
    ResponsiveContainer,
    ComposedChart,
    Area,
    CartesianGrid,
    XAxis,
    YAxis,
    Tooltip
} from "recharts";
import { format, addDays, addHours } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "../../ui/card";
import { TrendingUp, AlertCircle, Info, Calendar, ChevronDown } from "lucide-react";

/**
 * SmartCashFlowForecast Component
 * Provides a predictive financial forecast with confidence levels and narrative insights.
 */
export const SmartCashFlowForecast = ({ transactions, apiForecast, realBalance }) => {
    const [predictionPeriod, setPredictionPeriod] = useState('week'); // 'day', 'week', 'month'
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);

    const { forecastData, metrics, smartInsight, confidenceLevel } = useMemo(() => {
        const items = [];
        const now = new Date();
        const thirtyDaysAgo = addDays(now, -30);
        const ninetyDaysAgo = addDays(now, -90);
        const monthGroups = [
            { start: now, end: addDays(now, -30) },
            { start: addDays(now, -31), end: addDays(now, -60) },
            { start: addDays(now, -61), end: addDays(now, -90) }
        ];

        // 1. Improved Income & Spending Detection
        let incomeStreams = new Map();
        let expenseStreams = new Map(); // For identifying recurring expenses across 3 months
        let histInTotal = 0, histOutTotal = 0;

        transactions?.forEach(tx => {
            const d = new Date(tx.date || tx.createdAt || tx.posted_at);
            if (isNaN(d.getTime()) || d < ninetyDaysAgo) return;

            const amt = Math.abs(Number(tx.amount || 0));
            const isIncome = tx.amount < 0 || tx.type === 'credit' || tx.category === 'Income';

            let rawMerchant = tx.merchant_name || tx.name || tx.description || "Unknown";
            // Capitalize first letter of each word
            const merchant = rawMerchant.replace(
                /\w\S*/g,
                (txt) => txt.charAt(0).toUpperCase() + txt.substring(1).toLowerCase()
            );

            if (isIncome) {
                if (d >= thirtyDaysAgo) histInTotal += amt;
                const key = `${merchant}-${Math.round(amt / 10) * 10}`;
                if (!incomeStreams.has(key)) {
                    incomeStreams.set(key, { merchant, amount: amt, count: 0, lastDate: d });
                }
                const stream = incomeStreams.get(key);
                stream.count++;
                if (d > stream.lastDate) stream.lastDate = d;
            } else {
                if (d >= thirtyDaysAgo) histOutTotal += amt;

                // Track expenses for 3-month recurring logic
                const key = `${merchant}-${Math.round(amt / 10) * 10}`;
                if (!expenseStreams.has(key)) {
                    expenseStreams.set(key, { merchant, amount: amt, months: new Set() });
                }
                const stream = expenseStreams.get(key);

                // Identify which month group this transaction belongs to
                monthGroups.forEach((group, idx) => {
                    if (d <= group.start && d >= group.end) {
                        stream.months.add(idx);
                    }
                });
            }
        });

        // Calculate accurate recurring total
        let recurringTotal = 0;
        expenseStreams.forEach(stream => {
            // If it appears in all 3 month buckets, count it as recurring
            if (stream.months.size >= 3) {
                recurringTotal += stream.amount;
            }
        });

        // Identify most likely recurring income
        const sortedStreams = Array.from(incomeStreams.values()).sort((a, b) => b.count - a.count);
        const topIncome = sortedStreams[0] || { merchant: "Direct Deposit", amount: histInTotal / 4, count: 0, lastDate: now };
        // Predict next occurrence (assume bi-weekly if count >= 2, else monthly)
        const nextIncomeDate = topIncome.count >= 2 ? addDays(topIncome.lastDate, 14) : addDays(topIncome.lastDate, 30);

        const dailyInflow = histInTotal / 30;
        const dailyOutflow = histOutTotal / 30;
        const safetyFloor = (realBalance || 2500) * 0.05;
        const recurring = recurringTotal; // Use the 3-month pattern-matched sum

        // 2. Period-specific Spending Forecast
        let periodSpending = dailyOutflow;
        let periodInflow = dailyInflow;
        let forecastDays = 1;

        if (predictionPeriod === 'week') {
            periodSpending = dailyOutflow * 7;
            periodInflow = dailyInflow * 7;
            forecastDays = 7;
        } else if (predictionPeriod === 'month') {
            periodSpending = histOutTotal;
            periodInflow = histInTotal;
            forecastDays = 30;
        }

        // 3. Build Confidence - Use backend confidence if available
        let backendConfidence = 0;
        const apiPeriod = predictionPeriod === 'day' ? 'daily' : predictionPeriod === 'week' ? 'weekly' : 'monthly';
        const apiData = apiForecast?.periods?.[apiPeriod]?.forecast;

        if (apiForecast?.periods?.[apiPeriod]?.confidenceLevel) {
            const conf = apiForecast.periods[apiPeriod].confidenceLevel;
            // Map string levels to numeric if needed, or use as is
            backendConfidence = conf === 'high' ? 95 : conf === 'medium' ? 80 : 60;
        }

        const confidenceLevel = backendConfidence || Math.min(98, 70 + (topIncome.count * 10));

        // 4. Narrative Insight
        const dateStr = format(nextIncomeDate, "MMM dd");
        const periodLabel = predictionPeriod === 'day' ? 'for today' : predictionPeriod === 'week' ? 'for this week' : 'for this month';

        // Use backend insight if available
        let finalInsight = `Based on your ${topIncome.count > 0 ? topIncome.merchant : 'past'} patterns, your next foreseeable income of $${Math.round(topIncome.amount).toLocaleString()} is expected around ${dateStr}. Your forecasted spending ${periodLabel} is $${Math.round(periodSpending).toLocaleString()}.`;

        // if (apiForecast?.periods?.[apiPeriod]?.insights?.length > 0) {
        //     const firstInsight = apiForecast.periods[apiPeriod].insights[0];
        //     finalInsight = typeof firstInsight === 'string' 
        //         ? firstInsight 
        //         : (firstInsight.description || firstInsight.title || "Insight available");
        // }

        const smartInsight = finalInsight;

        // 5. Chart Projections (period-specific)
        // If API data is available for the selected period, use it directly
        if (apiData && Array.isArray(apiData) && apiData.length > 0) {
            apiData.forEach(point => {
                let dateLabel = format(new Date(point.date), "M/d");
                if (predictionPeriod === 'day') {
                    dateLabel = format(new Date(point.date), "ha");
                } else if (predictionPeriod === 'week') {
                    dateLabel = format(new Date(point.date), "EEE");
                }

                items.push({
                    date: point.date, // Use ISO string as unique key
                    value: Math.max(0, point.balance || point.endingBalance),
                    in: point.income || 0,
                    out: point.expenses || 0,
                    isForecast: true
                });
            });

            // Update metrics from API data
            const apiMetrics = apiForecast.periods[apiPeriod].summary || {};
            return {
                forecastData: items,
                metrics: {
                    inflow: apiMetrics.totalIncome || periodInflow,
                    outflow: apiMetrics.totalExpenses || periodSpending,
                    safetyFloor,
                    recurring,
                    totalRisk: Math.max(0, (apiMetrics.totalExpenses || periodSpending) - (apiMetrics.totalIncome || periodInflow))
                },
                smartInsight,
                confidenceLevel
            };
        }

        // Fallback to client-side calculation if API data is missing
        let projBal = realBalance || 2500;
        const rawEvents = Array.isArray(apiForecast) ? apiForecast : (apiForecast?.forecasts?.base || []);
        const futureEvents = (Array.isArray(rawEvents) ? rawEvents : []).map(tx => ({
            date: new Date(tx.date || tx.createdAt),
            amount: Math.abs(Number(tx.amount || 0)),
            isCredit: tx.amount < 0 || tx.type === 'credit' || tx.category === 'Income'
        }));

        const totalSteps = predictionPeriod === 'day' ? 24 : forecastDays;
        for (let i = 1; i <= totalSteps; i++) {
            const targetDate = predictionPeriod === 'day' ? addHours(now, i) : addDays(now, i);
            const dayEvents = futureEvents.filter(e => e.date.toDateString() === targetDate.toDateString());
            let pIn = 0, pOut = 0;
            dayEvents.forEach(e => { if (e.isCredit) pIn += e.amount; else pOut += e.amount; });
            pOut += (dailyOutflow * 0.15); // Add buffer
            projBal += (pIn - pOut);

            let dateLabel = format(targetDate, "M/d");
            if (predictionPeriod === 'day') {
                dateLabel = format(targetDate, "ha");
            } else if (predictionPeriod === 'week') {
                dateLabel = format(targetDate, "EEE");
            }

            items.push({
                date: targetDate.toISOString(), // Use ISO string as unique key
                value: Math.max(0, projBal),
                in: pIn,
                out: pOut,
                isForecast: true
            });
        }

        return {
            forecastData: items,
            metrics: {
                inflow: periodInflow,
                outflow: periodSpending,
                safetyFloor,
                recurring,
                totalRisk: Math.max(0, periodSpending - periodInflow)
            },
            smartInsight,
            confidenceLevel
        };
    }, [transactions, apiForecast, realBalance, predictionPeriod]);

    const formatXAxis = (tickItem) => {
        const date = new Date(tickItem);
        return format(date, "d/M");
    };

    const xTicks = useMemo(() => {
        if (!forecastData || forecastData.length === 0) return [];

        if (forecastData.length <= 4) return forecastData.map(d => d.date);

        return [
            forecastData[0].date,
            forecastData[Math.floor(forecastData.length / 3)].date,
            forecastData[Math.floor((forecastData.length / 3) * 2)].date,
            forecastData[forecastData.length - 1].date
        ];
    }, [forecastData]);

    const maxValue = useMemo(() => {
        const vals = forecastData.map(d => d.value);
        return Math.max(...vals, 2000);
    }, [forecastData]);

    return (
        <div className="relative rounded-xl h-full bg-white border border-slate-200 shadow-xl overflow-hidden">
            <Card className="relative z-10 bg-transparent shadow-none border-0 h-full flex flex-col">
                <CardHeader className="p-4 pb-2">
                    <CardTitle className="text-lg font-bold text-slate-900 tracking-tight">
                        Smart Financial Forecast
                    </CardTitle>
                </CardHeader>
                <CardContent className="pt-2 px-4 pb-4 flex-1 flex flex-col gap-4">

                    {/* Narrative Insight Section */}
                    <div className="bg-gradient-to-br from-indigo-50/80 to-blue-50/50 border border-indigo-100/50 rounded-xl p-4 transition-all hover:shadow-md">
                        <div className="space-y-0.5">
                            <div className="flex items-center justify-between">
                                <span className="text-[13px] font-bold text-indigo-950">Smart Forecast Insight</span>
                                <span className={`text-[13px] font-bold ${confidenceLevel > 80 ? 'text-emerald-600' : 'text-amber-600'}`}>
                                    {confidenceLevel}% Confidence
                                </span>
                            </div>
                            <p className="text-[13px] text-indigo-950 font-semibold leading-relaxed">
                                {smartInsight}
                            </p>
                        </div>
                    </div>

                    {/* Timeframe Selector above the graph */}
                    <div className="flex justify-end -mb-2 z-20 relative">
                        <div className="relative">
                            <button
                                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                className="px-3 py-1.5 text-xs font-bold bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm flex items-center gap-1.5"
                            >
                                {predictionPeriod.charAt(0).toUpperCase() + predictionPeriod.slice(1)}
                                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
                            </button>

                            {isDropdownOpen && (
                                <div className="absolute right-0 mt-2 w-32 bg-white border border-slate-200 rounded-lg shadow-xl z-50 overflow-hidden">
                                    {['day', 'week', 'month'].map(period => (
                                        <button
                                            key={period}
                                            onClick={() => {
                                                setPredictionPeriod(period);
                                                setIsDropdownOpen(false);
                                            }}
                                            className={`w-full px-4 py-2 text-left text-xs font-bold transition-all ${predictionPeriod === period
                                                ? 'bg-indigo-50 text-indigo-700'
                                                : 'text-slate-600 hover:bg-slate-50'
                                                }`}
                                        >
                                            {period.charAt(0).toUpperCase() + period.slice(1)}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Forecast Chart Container */}
                    <div className="relative h-[180px] w-full bg-slate-50 rounded-xl border border-slate-200 p-3">
                        <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart data={forecastData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                                <defs>
                                    <linearGradient id="forecastGradient" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.2} />
                                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.01} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                <XAxis
                                    dataKey="date"
                                    ticks={xTicks}
                                    tickFormatter={formatXAxis}
                                    axisLine={{ stroke: '#e2e8f0', strokeWidth: 1 }}
                                    tickLine={{ stroke: '#e2e8f0' }}
                                    stroke="#94a3b8"
                                    tick={{ fill: '#64748b', fontSize: 10, fontWeight: 700 }}
                                    tickMargin={12}
                                />
                                <YAxis
                                    domain={[0, 'auto']}
                                    tickCount={8}
                                    axisLine={{ stroke: '#e2e8f0', strokeWidth: 1 }}
                                    tickLine={{ stroke: '#e2e8f0' }}
                                    stroke="#94a3b8"
                                    tick={{ fill: '#64748b', fontSize: 10, fontWeight: 700 }}
                                    tickFormatter={(val) => `$${Math.round(val).toLocaleString()}`}
                                    width={55}
                                />
                                <Tooltip content={<CustomTooltip />} />
                                <Area
                                    type="monotone"
                                    dataKey="value"
                                    stroke="#4f46e5"
                                    strokeWidth={3}
                                    fill="url(#forecastGradient)"
                                    animationDuration={2000}
                                    dot={false}
                                />
                            </ComposedChart>
                        </ResponsiveContainer>
                    </div>

                    {/* Recurring Amount Display */}
                    <div className="bg-slate-50 rounded-xl border border-slate-200 p-3 flex items-center justify-between">
                        <span className="text-[12px] font-black text-[#64748b] tracking-tighter">Recurring Monthly</span>
                        <span className="text-lg font-black text-slate-900">${Math.round(metrics.recurring * 30).toLocaleString()}</span>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

const MetricBox = ({ label, value, subText, color = "text-slate-900" }) => (
    <div className="space-y-1">
        <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</span>
        <span className={`text-2xl font-black ${color} tracking-tighter`}>${Math.round(value).toLocaleString()}</span>
        {subText && <span className="block text-[9px] font-bold text-slate-400 uppercase">{subText}</span>}
    </div>
);

const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
        const data = payload[0].payload;
        return (
            <div className="bg-white/95 backdrop-blur-md p-3 rounded-xl border border-slate-200 shadow-2xl scale-95 transition-all">
                <p className="text-[10px] font-black text-slate-400 capitalize mb-2 border-b border-slate-100 pb-1">
                    {format(new Date(data.date), "MMM dd, ha")}
                </p>
                <div className="space-y-1.5">
                    <div className="flex justify-between items-center gap-6">
                        <span className="text-[11px] font-bold text-slate-500 capitalize">Projected Balance</span>
                        <span className="text-[12px] font-black text-indigo-600">${Math.round(data.value).toLocaleString()}</span>
                    </div>
                    {data.isForecast && (
                        <div className="flex items-center gap-1.5 text-[9px] font-black text-emerald-600 italic">
                            <TrendingUp className="w-3 h-3" />
                            Reliable Projection
                        </div>
                    )}
                </div>
            </div>
        );
    }
    return null;
};
