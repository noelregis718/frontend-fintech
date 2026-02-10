import React, { useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../../ui/card';
import { RadarChart, PolarAngleAxis, PolarGrid, Radar } from "recharts";
import { Chart, ChartTooltip, ChartTooltipContent } from '../../ui/radar-chart';
import { getTransactionAmountAbs, isDebitTransaction, isTransferTransaction } from '../../../utils/transactionClassification';

// Helper to format currency safely
const formatCurrency = (value) => {
    if (value === null || value === undefined || Number.isNaN(Number(value))) return "$0";
    const num = Number(value);
    const sign = num < 0 ? "-" : "";
    return `${sign}$${Math.abs(num).toLocaleString()}`;
};

const renderCategoryTick = (props) => {
    const { x, y, cx, cy, payload, textAnchor } = props;
    const value = String(payload?.value ?? "");
    const angle = Math.atan2(y - cy, x - cx);
    const newX = x + 35 * Math.cos(angle);
    const newY = y + 35 * Math.sin(angle);

    return (
        <text x={newX} y={newY} textAnchor={textAnchor || "middle"} fill="#475569" fontSize={10} className="font-bold">
            {value.split(" ").map((word, i) => (
                <tspan key={i} x={newX} dy={i === 0 ? 0 : 14}>{word}</tspan>
            ))}
        </text>
    );
};

const ByCategoryRadar = ({ transactions = [] }) => {
    const categoryData = useMemo(() => {
        if (!transactions.length) return [];
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const map = new Map();
        transactions.filter(tx => {
            const d = new Date(tx.date || tx.createdAt);
            return d >= thirtyDaysAgo && !isTransferTransaction(tx) && isDebitTransaction(tx);
        }).forEach(tx => {
            const amount = getTransactionAmountAbs(tx);
            let cat = tx.category || tx.merchant_category || 'Other';
            if (Array.isArray(cat)) cat = cat[0] || 'Other';
            cat = cat.replace(/([a-z])([A-Z])/g, '$1 $2').split(/[_\s-]+/)
                .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');

            map.set(cat, (map.get(cat) || 0) + amount);
        });

        return Array.from(map.entries()).map(([category, amount]) => ({ category, amount }))
            .sort((a, b) => b.amount - a.amount).slice(0, 6);
    }, [transactions]);

    if (!categoryData.length) {
        return (
            <Card className="bg-transparent border-0 shadow-none rounded-2xl">
                <CardHeader className="pb-3 px-6 pt-6"><CardTitle className="text-base font-semibold text-gray-600">By Category</CardTitle></CardHeader>
                <CardContent className="px-6 pb-6"><div className="flex items-center justify-center h-48 text-sm text-slate-400">No transaction data available</div></CardContent>
            </Card>
        );
    }

    return (
        <Card className="bg-transparent border-0 shadow-none rounded-2xl">
            <CardHeader className="pb-2 px-6 pt-6">
                <div className="flex items-center justify-between w-full">
                    <CardTitle className="text-[18.5px] font-black text-slate-900 tracking-tight">By Category</CardTitle>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-sm font-black tracking-tight self-start mt-1">Last 30 Days</span>
                </div>
            </CardHeader>
            <CardContent className="px-6 pb-2 pt-2">
                <Chart config={{ amount: { label: "Amount", color: "#8b5cf6" } }} className="mx-auto aspect-square max-h-[500px] -mt-1">
                    <RadarChart data={categoryData} margin={{ top: 30, right: 50, bottom: 30, left: 50 }}>
                        <ChartTooltip cursor={false} content={<ChartTooltipContent className="bg-white opacity-100 shadow-xl" formatter={formatCurrency} />} />
                        <PolarAngleAxis dataKey="category" tick={renderCategoryTick} />
                        <PolarGrid />
                        <Radar dataKey="amount" fill="var(--color-amount)" fillOpacity={0.6} />
                    </RadarChart>
                </Chart>
                <div className="-mt-4 pt-2 border-t border-white/40">
                    <div className="mb-4 text-sm font-black text-slate-900 tracking-tight px-1">Top 6 Categories</div>
                    <div className="space-y-2.5">
                        {categoryData.map((item, i) => (
                            <div key={i} className="flex items-center justify-between bg-white/40 rounded-xl px-4 py-2.5 border border-white/20 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md cursor-pointer">
                                <div className="flex items-center gap-3">
                                    <div className="w-2 h-7 bg-indigo-600 rounded-full"></div>
                                    <span className="text-sm font-black text-slate-700 tracking-tight">{item.category}</span>
                                </div>
                                <span className="text-sm font-black text-slate-900 tabular-nums">{formatCurrency(item.amount)}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

export default ByCategoryRadar;
