import React, { useMemo } from 'react';
import { ResponsiveContainer, ComposedChart, Area, Line, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine } from "recharts";
import { BalanceTooltip } from './CashFlowChartTooltips';

const CashFlowBalanceChart = ({ chartData, chartStats, gradientStops }) => {
    if (!chartData.length) return null;

    return (
        <ResponsiveContainer width="100%" height={280}>
            <ComposedChart
                data={chartData}
                margin={{ top: 20, right: 50, left: 8, bottom: 10 }}
            >
                <defs>
                    <linearGradient id="posBalanceFillX" x1="0" y1="0" x2="1" y2="0">
                        {gradientStops.posFill.map((s, idx) => (
                            <stop key={`pfill-${idx}`} offset={s.offset} stopColor={s.color} stopOpacity={s.opacity} />
                        ))}
                    </linearGradient>
                    <linearGradient id="negBalanceFillX" x1="0" y1="0" x2="1" y2="0">
                        {gradientStops.negFill.map((s, idx) => (
                            <stop key={`nfill-${idx}`} offset={s.offset} stopColor={s.color} stopOpacity={s.opacity} />
                        ))}
                    </linearGradient>
                    <linearGradient id="posBalanceLineX" x1="0" y1="0" x2="1" y2="0">
                        {gradientStops.posLine.map((s, idx) => (
                            <stop key={`pline-${idx}`} offset={s.offset} stopColor={s.color} stopOpacity={s.opacity} />
                        ))}
                    </linearGradient>
                    <linearGradient id="negBalanceLineX" x1="0" y1="0" x2="1" y2="0">
                        {gradientStops.negLine.map((s, idx) => (
                            <stop key={`nline-${idx}`} offset={s.offset} stopColor={s.color} stopOpacity={s.opacity} />
                        ))}
                    </linearGradient>
                </defs>
                <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" vertical={false} />
                <XAxis
                    dataKey="xKey"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={10}
                    interval={0}
                    tickFormatter={(_, idx) => (chartData[idx]?.showMonthTick ? chartData[idx].monthLabel : "")}
                    textAnchor="middle"
                    tick={{ fontSize: 10, fontWeight: 500, fill: "#6b7280" }}
                    height={28}
                />
                <YAxis
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                    tick={{ fontSize: 10, fontWeight: 400, fill: "#6b7280" }}
                    tickMargin={8}
                />
                <ReferenceLine y={0} stroke="rgba(148,163,184,0.35)" strokeWidth={1} strokeDasharray="3 3" />
                <Tooltip cursor={{ fill: "rgba(148, 163, 184, 0.08)" }} content={<BalanceTooltip />} />

                <Area
                    type="monotone"
                    dataKey="balancePos"
                    stroke="url(#posBalanceLineX)"
                    strokeWidth={1}
                    fill="url(#posBalanceFillX)"
                    connectNulls
                    dot={false}
                />
                <Area
                    type="monotone"
                    dataKey="balanceNeg"
                    stroke="url(#negBalanceLineX)"
                    strokeWidth={1}
                    fill="url(#negBalanceFillX)"
                    connectNulls
                    dot={false}
                />
                <Line
                    type="monotone"
                    dataKey="balanceLinePos"
                    stroke="url(#posBalanceLineX)"
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 1, stroke: "#fff", fill: "#16a34a" }}
                    connectNulls
                />
                <Line
                    type="monotone"
                    dataKey="balanceLineNeg"
                    stroke="url(#negBalanceLineX)"
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 1, stroke: "#fff", fill: "#ef4444" }}
                    connectNulls
                />
            </ComposedChart>
        </ResponsiveContainer>
    );
};

export default CashFlowBalanceChart;
