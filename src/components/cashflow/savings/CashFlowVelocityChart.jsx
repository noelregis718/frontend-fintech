import React from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from "recharts";
import { Loader2 } from 'lucide-react';

// Helper to format currency safely
const formatCurrency = (value) => {
    if (value === null || value === undefined || Number.isNaN(Number(value))) return "$0";
    const num = Number(value);
    const sign = num < 0 ? "-" : "";
    return `${sign}$${Math.abs(num).toLocaleString()}`;
};

const CashFlowVelocityChart = ({ data, loading }) => {
    if (loading) {
        return (
            <div className="w-full h-56 flex items-center justify-center">
                <Loader2 className="w-4 h-4 animate-spin text-purple-500" />
            </div>
        );
    }

    if (!data || data.length === 0) {
        return (
            <div className="w-full h-56 flex flex-col items-center justify-center text-xs text-slate-400 gap-1">
                <div>No cash flow data available</div>
                <div className="text-[10px] text-slate-300">Forecast data will appear here</div>
            </div>
        );
    }

    return (
        <div className="h-56 w-[calc(100%+3rem)] relative -ml-6 mt-4 mb-0">
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
                    <defs>
                        <linearGradient id="predictiveVelocityGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.4} />
                            <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0} />
                        </linearGradient>
                        <filter id="glow">
                            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                            <feMerge>
                                <feMergeNode in="coloredBlur" />
                                <feMergeNode in="SourceGraphic" />
                            </feMerge>
                        </filter>
                    </defs>
                    <XAxis
                        dataKey="dateLabel"
                        tickLine={true}
                        axisLine={true}
                        tick={{ fontSize: 10, fill: '#64748b', fontWeight: 500 }}
                        interval={Math.floor(data.length / 6)}
                        angle={-45}
                        textAnchor="end"
                        height={50}
                        stroke="#cbd5e1"
                    />
                    <YAxis
                        tickLine={true}
                        axisLine={true}
                        tick={{ fontSize: 10, fill: '#64748b', fontWeight: 500 }}
                        tickFormatter={(value) => value === 0 ? '$0' : `$${(value).toFixed(1)}k`}
                        domain={[0, 'dataMax']}
                        stroke="#cbd5e1"
                    />
                    <Tooltip cursor={{ fill: "rgba(148, 163, 184, 0.08)" }} content={<VelocityTooltip />} />
                    <Area
                        type="monotone"
                        dataKey="amountInK"
                        stroke="#8B5CF6"
                        strokeWidth={3}
                        fill="url(#predictiveVelocityGradient)"
                        dot={false}
                        activeDot={{ r: 6, fill: '#8B5CF6', stroke: '#fff', strokeWidth: 3, filter: 'url(#glow)' }}
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
};

const VelocityTooltip = ({ active, payload }) => {
    if (!active || !payload || !payload.length) return null;
    const d = payload[0].payload;
    const isPositive = d.netCashFlow >= 0;

    return (
        <div className="rounded-lg border border-purple-200/80 bg-white/98 backdrop-blur-md p-2 shadow-xl shadow-purple-500/20 min-w-[160px] max-w-[200px]">
            <div className="flex items-center justify-between mb-1.5 pb-1 border-b border-purple-100">
                <div className="text-[9px] font-black text-purple-700 tracking-tight">{d.dateLabel}</div>
                {d.isToday && <span className="px-1.5 py-0.5 rounded-full bg-purple-100 text-[8px] font-medium text-purple-700">Today</span>}
            </div>
            <div className="flex items-center gap-1.5 mb-1.5">
                <div className={`w-2 h-2 rounded-full ${isPositive ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
                <div className={`text-sm font-bold ${isPositive ? 'text-emerald-700' : 'text-rose-700'}`}>{formatCurrency(d.netCashFlow)}</div>
            </div>
            <div className="space-y-1 mt-1.5 pt-1.5 border-t border-purple-100">
                <BreakdownRow label="Income" value={formatCurrency(d.income)} color="bg-emerald-400" valueColor="text-emerald-700" />
                <BreakdownRow label="Expenses" value={formatCurrency(d.expenses)} color="bg-rose-400" valueColor="text-rose-700" />
            </div>
        </div>
    );
};

const BreakdownRow = ({ label, value, color, valueColor }) => (
    <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
            <div className={`w-1.5 h-1.5 rounded-full ${color}`}></div>
            <span className="text-[9px] font-medium text-slate-600">{label}</span>
        </div>
        <span className={`text-[9px] font-bold ${valueColor}`}>{value}</span>
    </div>
);

export default CashFlowVelocityChart;
