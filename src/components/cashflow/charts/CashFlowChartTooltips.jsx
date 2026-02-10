import React from 'react';

// Helper to format currency safely
const formatCurrency = (value) => {
    if (value === null || value === undefined || Number.isNaN(Number(value))) return "$0";
    const num = Number(value);
    const sign = num < 0 ? "-" : "";
    return `${sign}$${Math.abs(num).toLocaleString()}`;
};

export const BalanceTooltip = ({ active, payload }) => {
    if (!active || !payload || !payload.length) return null;
    const d = payload[0].payload;

    const isDangerZone = d.net < 0 || d.balance < 0;
    const isProfit = d.net > 0;
    const isLoss = d.net < 0;
    const isAtRisk = d.balance < 2000 && d.net < 0;
    const isSafe = d.balance > 5000 && d.net > 0;
    const isGrowing = d.net > 0;
    const isDeclining = d.net < 0 && d.balance > 0;
    const isCritical = d.balance < 500;

    return (
        <div className="rounded-lg border border-slate-100 bg-white p-3 shadow-xl shadow-rose-500/10 min-w-[200px]">
            <div className="mb-2 text-xs font-bold text-slate-800">{d.label}</div>
            <div className="space-y-1 text-[11px]">
                <div className="flex items-center justify-between gap-4">
                    <span className="text-slate-500">Balance:</span>
                    <span className={`font-bold ${d.balance >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {formatCurrency(d.balance)}
                    </span>
                </div>
            </div>

            <div className="flex flex-wrap gap-1.5 mt-3 pt-2 border-t border-slate-100">
                {isDangerZone && <Badge label="Danger Zone" color="bg-rose-100 text-rose-700" />}
                {isProfit && <Badge label="Profit" color="bg-emerald-100 text-emerald-700" />}
                {isLoss && <Badge label="Loss" color="bg-rose-100 text-rose-600" />}
                {isAtRisk && <Badge label="At Risk" color="bg-amber-100 text-amber-700" />}
                {isSafe && <Badge label="Safe" color="bg-emerald-100 text-emerald-700" />}
                {isCritical && <Badge label="Critical" color="bg-red-100 text-red-700" />}
                {isGrowing && <Badge label="Growing" color="bg-blue-100 text-blue-700" />}
                {isDeclining && <Badge label="Declining" color="bg-orange-100 text-orange-700" />}
            </div>

            <div className="space-y-1 mt-2 text-[11px]">
                <DataRow label="Net:" value={formatCurrency(d.net)} valueClass={d.net >= 0 ? 'text-emerald-600' : 'text-rose-600'} />
                <DataRow label="Income:" value={formatCurrency(d.inflow || 0)} valueClass="text-emerald-700" />
                <DataRow label="Expenses:" value={formatCurrency(d.outflow || 0)} valueClass="text-rose-700" />
            </div>
        </div>
    );
};

export const RSITooltip = ({ active, payload }) => {
    if (!active || !payload || !payload.length) return null;
    const d = payload[0].payload;

    const balanceDelta = Number(d.balanceDelta || 0);
    const isDangerZone = balanceDelta < 0 || d.balance < 0;
    const isProfit = balanceDelta > 0;
    const isLoss = balanceDelta < 0;
    const isAtRisk = d.balance < 2000 && balanceDelta < 0;
    const isSafe = d.balance > 5000 && balanceDelta > 0;
    const isGrowing = balanceDelta > 0;
    const isDeclining = balanceDelta < 0 && d.balance > 0;
    const isCritical = d.balance < 500;

    return (
        <div className="rounded-lg border border-slate-100 bg-white p-3 shadow-xl shadow-rose-500/10 min-w-[200px]">
            <div className="mb-2 text-xs font-bold text-slate-800">{d.label}</div>

            <div className="flex flex-wrap gap-1.5 mb-3">
                {isDangerZone && <Badge label="Danger Zone" color="bg-rose-100 text-rose-700" />}
                {isProfit && <Badge label="Profit" color="bg-emerald-100 text-emerald-700" />}
                {isLoss && <Badge label="Loss" color="bg-rose-100 text-rose-600" />}
                {isAtRisk && <Badge label="At Risk" color="bg-amber-100 text-amber-700" />}
                {isSafe && <Badge label="Safe" color="bg-emerald-100 text-emerald-700" />}
                {isCritical && <Badge label="Critical" color="bg-red-100 text-red-700" />}
                {isGrowing && <Badge label="Growing" color="bg-blue-100 text-blue-700" />}
                {isDeclining && <Badge label="Declining" color="bg-orange-100 text-orange-700" />}
            </div>

            <div className="space-y-1.5 text-[11px] border-t border-slate-100 pt-2">
                <DataRow label="Current Balance:" value={formatCurrency(d.balance)} valueClass={d.balance >= 0 ? 'text-emerald-700' : 'text-rose-700'} />
                <DataRow label="Net Cash Flow:" value={formatCurrency(d.net)} valueClass={d.net >= 0 ? 'text-emerald-600' : 'text-rose-600'} />
                <DataRow label="Income:" value={formatCurrency(d.inflow || 0)} valueClass="text-emerald-700" />
                <DataRow label="Expenses:" value={formatCurrency(d.outflow || 0)} valueClass="text-rose-700" />
            </div>
        </div>
    );
};

const Badge = ({ label, color }) => (
    <span className={`px-2 py-0.5 rounded-full ${color} text-[9px] font-black tracking-tight`}>
        {label}
    </span>
);

const DataRow = ({ label, value, valueClass }) => (
    <div className="flex items-center justify-between gap-4">
        <span className="text-slate-500">{label}</span>
        <span className={`font-semibold ${valueClass}`}>{value}</span>
    </div>
);
