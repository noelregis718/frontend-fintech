import React from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';

const StatCard = ({ label, value, subtext }) => {
    return (
        <motion.div
            whileHover={{ y: -2 }}
            className="p-4 rounded-xl border transition-all shadow-sm bg-white border-gray-100 flex flex-col justify-between h-full"
        >
            <div className="mb-2">
                <p className="text-[12px] font-semibold text-slate-500 tracking-tight">{label}</p>
            </div>
            <div>
                <h3 className="text-lg font-bold tracking-tight text-slate-900">{value}</h3>
                {subtext && <p className="text-[11px] text-slate-400 font-medium mt-1">{subtext}</p>}
            </div>
        </motion.div>
    );
};

const BreakdownItem = ({ label, value, percentage, color }) => {
    return (
        <div className="space-y-1.5">
            <div className="flex justify-between items-center text-[12px] font-semibold">
                <span className="text-slate-600">{label}</span>
                <span className="text-slate-900">${value.toLocaleString()}</span>
            </div>
            <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${percentage}%` }}
                    className={`h-full ${color}`}
                />
            </div>
        </div>
    );
};

const NetWorthDetailView = ({ data, onClose }) => {
    if (!data) {
        return (
            <div className="w-full max-w-md bg-white rounded-xl p-10 flex flex-col items-center justify-center text-center border border-slate-100 shadow-xl">
                <h3 className="text-base font-bold text-slate-900 mb-1">Calculating net worth...</h3>
                <p className="text-[12px] text-slate-500 font-medium leading-relaxed">
                    Aggregating assets and liabilities across all accounts.
                </p>
            </div>
        );
    }

    const { currentNetWorth, assets, liabilities } = data;

    const totalAssets = Object.values(assets).reduce((a, b) => a + b, 0);
    const totalLiabilities = Object.values(liabilities).reduce((a, b) => a + b, 0);

    return (
        <div className="w-full max-w-lg bg-white rounded-xl overflow-hidden border border-slate-200 shadow-2xl flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="p-6 bg-white border-b border-slate-100 sticky top-0 z-20">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h2 className="text-xl font-bold text-slate-900 tracking-tight leading-none mb-1.5">Net worth analysis</h2>
                        <p className="text-[12px] text-slate-400 font-semibold tracking-tight">Real-time balance sheet</p>
                    </div>
                    {onClose && (
                        <button
                            onClick={onClose}
                            className="p-2 -mr-2 -mt-2 hover:bg-slate-50 rounded-full transition-colors text-slate-400 hover:text-slate-600"
                        >
                            <X size={20} strokeWidth={2} />
                        </button>
                    )}
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6 text-slate-900 shadow-sm relative overflow-hidden">
                    <p className="text-[12px] font-semibold text-slate-400 mb-1.5">Total net worth</p>
                    <h3 className="text-4xl font-bold tracking-tighter">${currentNetWorth.toLocaleString()}</h3>
                    <div className={`text-[12px] font-bold mt-1 ${currentNetWorth >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {currentNetWorth >= 0 ? 'Positive' : 'Negative'} momentum
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar bg-slate-50/30">
                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-4">
                    <StatCard
                        label="Total assets"
                        value={`$${totalAssets.toLocaleString()}`}
                        subtext={`${Object.keys(assets).filter(k => assets[k] > 0).length} managed accounts`}
                    />
                    <StatCard
                        label="Total liabilities"
                        value={`$${totalLiabilities.toLocaleString()}`}
                        subtext={`${Object.keys(liabilities).filter(k => liabilities[k] > 0).length} debt channels`}
                    />
                </div>

                {/* Assets Breakdown */}
                <section className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                        <h4 className="text-[12px] font-bold text-slate-900 tracking-tight">Asset distribution</h4>
                    </div>
                    <div className="space-y-4">
                        <BreakdownItem
                            label="Checking accounts"
                            value={assets.checking}
                            percentage={totalAssets > 0 ? (assets.checking / totalAssets) * 100 : 0}
                            color="bg-emerald-500"
                        />
                        <BreakdownItem
                            label="Savings accounts"
                            value={assets.savings}
                            percentage={totalAssets > 0 ? (assets.savings / totalAssets) * 100 : 0}
                            color="bg-teal-500"
                        />
                        <BreakdownItem
                            label="Investments"
                            value={assets.investments}
                            percentage={totalAssets > 0 ? (assets.investments / totalAssets) * 100 : 0}
                            color="bg-blue-500"
                        />
                        <BreakdownItem
                            label="Other assets"
                            value={assets.other}
                            percentage={totalAssets > 0 ? (assets.other / totalAssets) * 100 : 0}
                            color="bg-slate-400"
                        />
                    </div>
                </section>

                {/* Liabilities Breakdown */}
                <section className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                        <h4 className="text-[12px] font-bold text-slate-900 tracking-tight">Liability distribution</h4>
                    </div>
                    <div className="space-y-4">
                        <BreakdownItem
                            label="Credit cards"
                            value={liabilities.creditCards}
                            percentage={totalLiabilities > 0 ? (liabilities.creditCards / totalLiabilities) * 100 : 0}
                            color="bg-rose-500"
                        />
                        <BreakdownItem
                            label="Loans"
                            value={liabilities.loans}
                            percentage={totalLiabilities > 0 ? (liabilities.loans / totalLiabilities) * 100 : 0}
                            color="bg-orange-500"
                        />
                        <BreakdownItem
                            label="Other debt"
                            value={liabilities.other}
                            percentage={totalLiabilities > 0 ? (liabilities.other / totalLiabilities) * 100 : 0}
                            color="bg-slate-500"
                        />
                    </div>
                </section>

                {/* Summary Insight */}
                <div className="p-4 bg-slate-100 rounded-xl border border-slate-200">
                    <div className="flex gap-3">
                        <p className="text-[12px] font-medium text-slate-600 leading-relaxed">
                            Your liabilities represent <span className="font-bold text-slate-900">{(totalLiabilities / (totalAssets || 1) * 100).toFixed(1)}%</span> of your total assets.
                            {totalAssets > totalLiabilities ? " You maintain a positive net position." : " Focus on high-interest reduction to strengthen your position."}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default NetWorthDetailView;
