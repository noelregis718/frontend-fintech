import React from 'react';
import { motion } from 'framer-motion';
import {
    Sparkles,
    ShieldCheck,
    Info
} from 'lucide-react';

const StatCard = ({ label, value, subtext, trend }) => (
    <motion.div
        whileHover={{ y: -1 }}
        className="bg-gray-50/50 p-4 rounded-xl border border-gray-100 transition-all shadow-sm"
    >
        <div className="flex justify-between items-start mb-1">
            <p className="text-[10px] font-bold text-gray-400"> {label}</p>
            {trend !== undefined && (
                <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${trend >= 0 ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'
                    }`}>
                    {trend >= 0 ? '+' : ''}{trend}%
                </span>
            )}
        </div>
        <div className="space-y-0.5">
            <h3 className="text-lg font-black text-gray-900 tracking-tighter">{value}</h3>
            {subtext && <p className="text-[10px] text-gray-400 font-medium leading-none">{subtext}</p>}
        </div>
    </motion.div>
);

const AnalysisDetailView = ({ data }) => {
    if (!data?.userFinancialSummary) {
        return (
            <div className="w-full max-w-md bg-white rounded-2xl p-10 flex flex-col items-center justify-center text-center border border-gray-100 shadow-xl">
                <h3 className="text-base font-black text-gray-900 mb-1">Analyzing...</h3>
                <p className="text-[11px] text-gray-500 font-medium leading-relaxed">
                    Generating your latest financial standing summary.
                </p>
            </div>
        );
    }

    const {
        monthlyIncome,
        monthlyExpenses,
        netCashFlow,
        savingsRate,
        spendingTrend
    } = data.userFinancialSummary;

    const healthScore = data.dataQuality?.score || 0;

    return (
        <div className="w-full max-w-md bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-2xl">
            {/* Small Clean Header */}
            <div className="p-5 border-b border-gray-100 bg-gray-50/30">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h2 className="text-base font-black text-gray-900 tracking-tight leading-none">Latest Analysis</h2>
                        <p className="text-gray-400 text-[10px] font-bold mt-1.5">
                            Financial Standing Summary
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div className="bg-white border border-gray-100 rounded-xl p-3 shadow-sm">
                        <p className="text-[9px] font-bold text-gray-400 mb-1">Health Score</p>
                        <div className="flex items-baseline gap-1">
                            <span className="text-xl font-black text-gray-900 leading-none">{healthScore}</span>
                            <span className="text-[10px] font-bold text-gray-400">/100</span>
                        </div>
                        <div className="w-full h-1 bg-gray-50 rounded-full mt-2 overflow-hidden">
                            <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${healthScore}%` }}
                                transition={{ duration: 1 }}
                                className="h-full bg-indigo-500 rounded-full"
                            />
                        </div>
                    </div>
                    <div className="bg-white border border-gray-100 rounded-xl p-3 shadow-sm">
                        <p className="text-[9px] font-bold text-gray-400 mb-1">Savings Rate</p>
                        <div className="flex items-baseline gap-1">
                            <span className="text-xl font-black text-gray-900 leading-none">{Number(savingsRate).toFixed(1)}%</span>
                        </div>
                        <p className={`text-[9px] font-bold mt-1 leading-none ${savingsRate > 0 ? 'text-green-600' : 'text-red-500'}`}>
                            {savingsRate > 20 ? 'Target met' : 'Below target'}
                        </p>
                    </div>
                </div>
            </div>

            {/* Body Statistics - Icons Removed */}
            <div className="p-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                    <StatCard
                        label="Monthly Income"
                        value={`$${monthlyIncome}`}
                        subtext="Total inflows"
                    />
                    <StatCard
                        label="Expenses"
                        value={`$${Number(monthlyExpenses).toFixed(0)}`}
                        subtext="Total outflows"
                    />
                    <StatCard
                        label="Net Cash Flow"
                        value={`${netCashFlow >= 0 ? '+' : ''}$${Number(netCashFlow).toFixed(0)}`}
                        subtext="Disposable balance"
                    />
                    <StatCard
                        label="Spending Trend"
                        value={spendingTrend}
                        subtext="Current behavior"
                    />
                </div>

                {/* Simplified Integrity Section */}
                <div className="bg-gray-50/50 rounded-xl p-4 border border-gray-100 mt-2">
                    <div className="flex items-center gap-2 mb-3">
                        <span className="text-[9px] font-black text-gray-400">Data Integrity</span>
                    </div>
                    <div className="space-y-2">
                        {(data.dataQuality?.factors || []).map((factor, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                                <div className="w-1 h-1 rounded-full bg-indigo-500" />
                                <span className="text-[10px] font-bold text-gray-600 capitalize">{factor.replace(/_/g, ' ')}</span>
                            </div>
                        ))}
                    </div>
                    <div className="mt-4 pt-3 border-t border-gray-200/50">
                        <p className="text-[10px] text-gray-400 font-medium leading-relaxed italic">
                            "Based on the last 30 days of data, your financial health is stable."
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AnalysisDetailView;
