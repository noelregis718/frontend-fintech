import React, { useMemo } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine, Cell } from "recharts";
import { RSITooltip } from './CashFlowChartTooltips';
import { colorUtils, formatCurrency } from './chartUtils';

const CashFlowRSIChart = ({ barChartData }) => {
    if (!barChartData.length) return null;

    const maxAbsDelta = useMemo(() => {
        const deltaValues = barChartData.map((d) => Math.abs(Number(d.balanceDelta || 0)));
        return Math.max(1, ...deltaValues);
    }, [barChartData]);

    return (
        <div className="space-y-4">
            <div className="px-6 -mb-1">
                <h3 className="text-[18.5px] font-black text-slate-900 tracking-tight leading-none">Relative Strength Index</h3>
            </div>

            <ResponsiveContainer width="100%" height={140}>
                <BarChart data={barChartData} margin={{ top: 10, right: 20, left: 8, bottom: 20 }}>
                    <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                        dataKey="xKey"
                        tickLine={false}
                        minTickGap={30}
                        axisLine={false}
                        tickMargin={6}
                        interval="preserveStartEnd"
                        tickFormatter={(_, idx) => barChartData[idx]?.monthLabel}
                        tick={{ fontSize: 10, fontWeight: 500, fill: "#6b7280" }}
                        height={24}
                        padding={{ left: 20, right: 20 }}
                    />
                    <YAxis
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(v) => {
                            const val = Math.abs(v);
                            const sign = v < 0 ? "-" : "";
                            const formatted = val >= 1000 ? `$${(val / 1000).toFixed(0)}k` : `$${Math.round(val)}`;
                            return `${sign}${formatted}`;
                        }}
                        tick={{ fontSize: 10, fontWeight: 400, fill: "#6b7280" }}
                        tickMargin={8}
                    />
                    <ReferenceLine y={0} stroke="rgba(148,163,184,0.35)" strokeWidth={1} strokeDasharray="3 3" />
                    <Tooltip cursor={{ fill: "rgba(148, 163, 184, 0.08)" }} position={{ y: -190 }} content={<RSITooltip />} />

                    <Bar dataKey="balanceDelta" barSize={28} radius={[4, 4, 0, 0]}>
                        {barChartData.map((d, i) => {
                            const delta = Number(d.balanceDelta || 0);
                            const intensity = colorUtils.clamp01(Math.abs(delta) / maxAbsDelta);
                            return (
                                <Cell
                                    key={`delta-${i}`}
                                    fill={delta >= 0 ? colorUtils.getProfitColor(intensity) : colorUtils.getLossColor(intensity)}
                                />
                            );
                        })}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>

            <div className="flex items-center justify-center gap-6 mt-2 pb-2">
                <LegendItem color="linear-gradient(90deg, #047857 0%, #b91c1c 100%)" label="Balance" isGradient />
                <LegendItem color="#10b981" label="Net (Income − Expense)" />
            </div>
        </div>
    );
};

const LegendItem = ({ color, label, isGradient }) => (
    <div className="flex items-center gap-2 text-xs text-gray-600">
        <div className={isGradient ? "w-4 h-2 rounded-full" : "w-3 h-3 rounded"} style={{ background: color }}></div>
        <span>{label}</span>
    </div>
);

export default CashFlowRSIChart;
