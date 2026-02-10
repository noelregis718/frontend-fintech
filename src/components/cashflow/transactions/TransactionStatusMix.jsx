import React, { useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../../ui/card';
import { CheckCircle2, XCircle, Clock } from 'lucide-react';
import { AnimatedRadialChart } from '../../ui/animated-radial-chart';
import { getTransactionAmountAbs, isDebitTransaction, isTransferTransaction, isCreditTransaction } from '../../../utils/transactionClassification';
import { format } from 'date-fns';

// Helper to format currency safely
const formatCurrency = (value) => {
    if (value === null || value === undefined || Number.isNaN(Number(value))) return "$0";
    const num = Number(value);
    const sign = num < 0 ? "-" : "";
    return `${sign}$${Math.abs(num).toLocaleString()}`;
};

const TransactionStatusMix = ({ transactions = [], forecastData }) => {
    const statusData = useMemo(() => {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        startOfMonth.setHours(0, 0, 0, 0);
        const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        endOfMonth.setHours(23, 59, 59, 999);

        const monthTx = transactions.filter(tx => {
            const d = new Date(tx.date || tx.createdAt);
            return d >= startOfMonth && d <= endOfMonth;
        });

        let rejectedCount = 0, pendingCount = 0, confirmedCount = 0;
        let rejectedAmount = 0, confirmedAmount = 0, fixedExpenses = 0, flexibleExpenses = 0, totalExpenses = 0;

        const recurrenceMap = new Map();
        transactions.forEach(tx => {
            if (isTransferTransaction(tx) || !isDebitTransaction(tx)) return;
            const key = (tx.merchant_name || tx.name || 'unknown').toLowerCase();
            const monthKey = format(new Date(tx.date || tx.createdAt), 'yyyy-MM');
            if (!recurrenceMap.has(key)) recurrenceMap.set(key, new Set());
            recurrenceMap.get(key).add(monthKey);
        });

        monthTx.forEach(tx => {
            const status = (tx.status || '').toLowerCase();
            const amount = getTransactionAmountAbs(tx);
            if (['rejected', 'declined', 'failed'].includes(status)) {
                rejectedCount++; rejectedAmount += amount;
            } else if (status === 'pending') {
                pendingCount++;
            } else {
                confirmedCount++; confirmedAmount += amount;
            }

            if (isDebitTransaction(tx) && !isTransferTransaction(tx)) {
                totalExpenses += amount;
                const key = (tx.merchant_name || tx.name || 'unknown').toLowerCase();
                if (recurrenceMap.get(key)?.size >= 2) fixedExpenses += amount;
                else flexibleExpenses += amount;
            }
        });

        const totalCount = rejectedCount + pendingCount + confirmedCount;
        return {
            rejectedCount, pendingCount, confirmedCount, totalCount,
            confirmedPercentage: totalCount > 0 ? Math.round((confirmedCount / totalCount) * 100) : 0,
            rejectedAmount, confirmedAmount, fixedExpenses, flexibleExpenses, totalExpenses
        };
    }, [transactions]);

    return (
        <Card className="bg-transparent border-0 shadow-none rounded-2xl">
            <CardHeader className="pb-1 px-4 pt-4">
                <CardTitle className="text-[18.5px] font-black text-slate-900 tracking-tight">Transaction Status</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4 space-y-4">
                <StatBox label="Total Transactions" value={statusData.totalCount} />
                {statusData.totalCount > 0 ? (
                    <div className="flex flex-col items-center py-0 -mt-10">
                        <AnimatedRadialChart value={statusData.confirmedPercentage} size={300} strokeWidth={30} showLabels={true} />
                        <div className="mt-2 text-sm font-black text-indigo-600 tracking-tight">{statusData.confirmedPercentage}% Confirmed</div>
                        <div className="pt-2 border-t border-white/40 w-full mt-4">
                            <div className="mb-4 text-sm font-black text-slate-900 tracking-tight px-1">Status Breakdown</div>
                            <div className="space-y-2.5">
                                <StatusRow icon={CheckCircle2} label="Confirmed" color="text-emerald-500" value={`${Math.round((statusData.confirmedCount / statusData.totalCount) * 100)}% • ${formatCurrency(statusData.confirmedAmount)}`} />
                                <StatusRow icon={XCircle} label="Rejected" color="text-rose-500" value={`${Math.round((statusData.rejectedCount / statusData.totalCount) * 100)}% • ${formatCurrency(statusData.rejectedAmount)}`} />
                                <StatusRow icon={Clock} label="Pending" color="text-amber-500" value={`${Math.round((statusData.pendingCount / statusData.totalCount) * 100)}% (${statusData.pendingCount})`} />
                            </div>
                        </div>
                        {statusData.totalExpenses > 0 && (
                            <div className="pt-2 border-t border-white/40 w-full mt-4">
                                <div className="mb-6 text-sm font-black text-slate-900 tracking-tight px-1">Spending Mix This Month</div>
                                <div className="space-y-3">
                                    <MixRow label="Fixed (Commitments)" color="bg-indigo-50/50 text-indigo-700 border-indigo-100/50" value={`${Math.round(statusData.fixedExpenses / statusData.totalExpenses * 100)}% • ${formatCurrency(statusData.fixedExpenses)}`} />
                                    <MixRow label="Flexible (Everyday)" color="bg-purple-50/50 text-purple-700 border-purple-100/50" value={`${Math.max(0, 100 - Math.round(statusData.fixedExpenses / statusData.totalExpenses * 100))}% • ${formatCurrency(statusData.flexibleExpenses)}`} />
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="flex items-center justify-center h-48 text-sm text-slate-400">No transaction data available</div>
                )}
            </CardContent>
        </Card>
    );
};

const StatBox = ({ label, value }) => (
    <div className="bg-white/60 backdrop-blur-md rounded-2xl p-3 border border-white/40 shadow-sm">
        <div className="text-sm font-black text-slate-500 tracking-tight mb-1">{label}</div>
        <div className="text-[27px] font-black text-slate-900 leading-none">{value}</div>
    </div>
);

const StatusRow = ({ icon: Icon, label, color, value }) => (
    <div className="flex items-center justify-between bg-white/40 rounded-xl px-4 py-2.5 border border-white/20 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md cursor-pointer">
        <div className="flex items-center gap-2.5">
            <Icon className={`w-4 h-4 ${color}`} />
            <span className="text-sm font-black text-slate-500 tracking-tight">{label}</span>
        </div>
        <span className="text-sm font-black text-slate-900 tabular-nums">{value}</span>
    </div>
);

const MixRow = ({ label, color, value }) => (
    <div className={`flex items-center justify-between rounded-xl px-4 py-2.5 border shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md cursor-pointer ${color}`}>
        <span className="text-sm font-black tracking-tight">{label}</span>
        <span className="text-sm font-black text-slate-900 tabular-nums">{value}</span>
    </div>
);

export default TransactionStatusMix;
