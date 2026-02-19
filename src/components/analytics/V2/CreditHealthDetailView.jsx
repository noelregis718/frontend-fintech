import React from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';

const StatCard = ({ label, value, subtext }) => {
    return (
        <motion.div
            whileHover={{ y: -2 }}
            className="p-3 rounded-xl border transition-all shadow-sm bg-gray-50/50 border-gray-100"
        >
            <p className="text-[9px] font-black opacity-60 mb-1">{label}</p>
            <h3 className="text-base font-black tracking-tighter text-gray-900">{value}</h3>
            {subtext && <p className="text-[9px] opacity-60 font-bold leading-none mt-1 text-gray-500">{subtext}</p>}
        </motion.div>
    );
};

const CreditHealthDetailView = ({ data, onClose }) => {
    if (!data) {
        return (
            <div className="w-full max-w-md bg-white rounded-2xl p-10 flex flex-col items-center justify-center text-center border border-gray-100 shadow-xl">
                <h3 className="text-base font-black text-gray-900 mb-1">Processing Analysis...</h3>
                <p className="text-[11px] text-gray-500 font-medium leading-relaxed">
                    Analyzing liabilities and credit health signals.
                </p>
            </div>
        );
    }

    const {
        financialState,
        lsi,
        riskProfile,
        optimization,
        summary,
        creditAccounts,
        debtTrajectory,
        creditAccountCount
    } = data;

    return (
        <div className="w-full max-w-lg bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-2xl flex flex-col max-h-[90vh]">
            {/* Header Area */}
            <div className="p-6 pb-4 border-b border-gray-100 bg-white sticky top-0 z-20">
                <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-3">
                        <div>
                            <h2 className="text-lg font-black text-gray-900 tracking-tight leading-none">Credit Health Plan</h2>
                        </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2">
                                <span className="text-[10px] font-black text-gray-400 capitalize">Lsi</span>
                                <span className="text-sm font-black text-gray-800">{lsi.lsi.toFixed(1)}</span>
                            </div>
                            {onClose && (
                                <button
                                    onClick={onClose}
                                    className="p-1.5 -mr-2 -mt-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400 hover:text-gray-600"
                                >
                                    <X size={16} strokeWidth={3} />
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pb-1">
                    <div className="bg-white border border-gray-100 rounded-2xl p-3 shadow-sm">
                        <p className="text-[9px] font-black text-gray-400 mb-1">Utilization</p>
                        <span className={`text-xl font-black ${financialState.overallUtilization > 30 ? 'text-rose-600' : 'text-emerald-600'}`}>
                            {financialState.overallUtilization}%
                        </span>
                        <div className="w-full h-1 bg-gray-100 rounded-full mt-2 overflow-hidden">
                            <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(100, financialState.overallUtilization)}%` }} className={`h-full ${financialState.overallUtilization > 30 ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                        </div>
                    </div>
                    <div className="bg-white border border-gray-100 rounded-2xl p-3 shadow-sm">
                        <p className="text-[9px] font-black text-gray-400 mb-1">Risk trajectory</p>
                        <div className="flex items-center gap-1.5">
                            <span className="text-sm font-black text-gray-900 capitalize">{riskProfile.trajectory}</span>
                        </div>
                        <p className="text-[9px] font-bold text-gray-400 mt-1">Impact: {riskProfile.score}</p>
                    </div>
                    <div className="bg-white border border-gray-100 rounded-2xl p-3 shadow-sm">
                        <p className="text-[9px] font-black text-gray-400 mb-1">Liquidity index</p>
                        <span className="text-sm font-black text-gray-600 capitalize">
                            {lsi.lsi < 30 ? 'Critical' : lsi.lsi < 50 ? 'Caution' : 'Optimal'}
                        </span>
                        <p className="text-[9px] font-bold text-gray-400 mt-1">Coverage: {lsi.components.inverseCoverage.toFixed(1)}%</p>
                    </div>
                </div>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6 custom-scrollbar bg-white">

                {/* 1. Summary Card */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="bg-gray-50 border border-gray-100 rounded-2xl p-5 relative shadow-sm"
                >
                    <div className="flex items-center gap-2 mb-3">
                        <span className="text-[10px] font-black text-gray-400 capitalize">Autonomous strategy summary</span>
                    </div>
                    <p className="text-sm text-gray-900 font-bold leading-relaxed">
                        "{summary}"
                    </p>
                </motion.div>

                {/* 2. Recommended Optimization Actions */}
                <section>
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <h4 className="text-[11px] font-black text-gray-900">Ranked payment actions</h4>
                        </div>
                        <span className="text-[10px] font-black text-gray-600 italic">Aloa priority</span>
                    </div>
                    <div className="space-y-3">
                        {optimization.recommendedActions.map((action, idx) => (
                            <motion.div
                                key={idx}
                                initial={{ opacity: 0, x: -10 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                transition={{ delay: idx * 0.1 }}
                                className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm relative overflow-hidden group hover:border-gray-200 transition-all"
                            >
                                <div className={`absolute left-0 top-0 h-full w-1 ${action.priority === 'required' ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                                <div className="flex justify-between items-start mb-2 ml-2">
                                    <span className={`text-[10px] font-black capitalize ${action.priority === 'required' ? 'text-rose-600' : 'text-emerald-600'}`}>
                                        {action.type.replace(/_/g, ' ')}
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] font-black text-gray-400 line-through mb-[-2px]">${action.amount * 1.5}</span>
                                        <span className="text-sm font-black text-gray-900">${action.amount}</span>
                                    </div>
                                </div>
                                <div className="ml-2">
                                    <h5 className="text-[13px] font-black text-gray-900 mb-1 leading-tight">{action.accountName}</h5>
                                    <p className="text-[11px] text-gray-500 font-medium leading-relaxed mb-3">{action.reasoning}</p>
                                    <div className="flex items-center justify-between mt-auto">
                                        <div className="flex gap-4 items-center">
                                            <span className="text-[9px] font-black text-gray-600 capitalize">{action.priority}</span>
                                            {action.interestSaved > 0 && (
                                                <span className="text-[9px] font-black text-emerald-600 capitalize">Save ${action.interestSaved}</span>
                                            )}
                                            <span className="text-[9px] font-black text-gray-400">Apr: {action.apr}%</span>
                                            {action.netBenefit > 0 && (
                                                <span className="text-[9px] font-black text-emerald-500">Benefit: ${action.netBenefit}</span>
                                            )}
                                        </div>
                                        <motion.button whileHover={{ x: 3 }} className="text-gray-900 text-[10px] font-black capitalize">
                                            Execute
                                        </motion.button>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </section>

                {/* 3. Debt Trajectory & Journey */}
                <section>
                    <div className="flex items-center gap-2 mb-4">
                        <h4 className="text-[11px] font-black text-gray-900">Debt payoff journey</h4>
                    </div>
                    <div className="bg-gray-50 border border-gray-100 rounded-3xl p-6 text-gray-900 shadow-sm">
                        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
                            <div className="text-center md:text-left">
                                <p className="text-[10px] font-black text-gray-400 capitalize mb-1.5">Payoff horizon</p>
                                <div className="flex items-center justify-center md:justify-start gap-2">
                                    <h4 className="text-4xl font-black">{debtTrajectory.totalMonthsToPayoff}</h4>
                                    <span className="text-lg font-bold text-gray-400">Months</span>
                                </div>
                                <p className="text-[11px] font-medium text-gray-500 mt-2 opacity-80 italic">Predictive behavioral trajectory applied.</p>
                            </div>
                            <div className="flex flex-col items-center md:items-end gap-3 w-full md:w-auto">
                                <div className="w-full h-1 bg-gray-200 rounded-full overflow-hidden mb-1">
                                    <motion.div initial={{ width: 0 }} animate={{ width: "35%" }} className="h-full bg-emerald-400 rounded-full" />
                                </div>
                                <div className="flex w-full justify-between gap-8">
                                    <div className="text-center md:text-right">
                                        <p className="text-[9px] font-black text-gray-400 capitalize mb-0.5">Total interest</p>
                                        <p className="text-lg font-black">${debtTrajectory.totalInterestCost}</p>
                                    </div>
                                    <div className="text-center md:text-right">
                                        <p className="text-[9px] font-black text-gray-400 capitalize mb-0.5">Min payments</p>
                                        <p className="text-lg font-black">${financialState.totalMinimumPayments}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 4. Detailed Credit Accounts List */}
                <section>
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <h4 className="text-[11px] font-black text-gray-900">Analyzed accounts ({creditAccountCount})</h4>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                        {creditAccounts.map((account, idx) => (
                            <div key={idx} className="border border-gray-100 rounded-2xl p-4 hover:shadow-sm transition-shadow">
                                <div className="flex justify-between items-start mb-3">
                                    <h5 className="text-[13px] font-black text-gray-800">
                                        {account.name}
                                    </h5>
                                    <span className={`text-[9px] font-black capitalize ${account.utilizationBand === 'excellent' ? 'text-emerald-600' :
                                        account.utilizationBand === 'good' ? 'text-gray-600' :
                                            'text-rose-600'
                                        }`}>
                                        {account.utilizationBand}
                                    </span>
                                </div>

                                <div className="grid grid-cols-3 gap-4 mb-3">
                                    <div>
                                        <p className="text-[8px] font-black text-gray-400 capitalize mb-0.5">Balance</p>
                                        <p className="text-[13px] font-bold text-gray-900">${account.balance.toLocaleString()}</p>
                                    </div>
                                    <div>
                                        <p className="text-[8px] font-black text-gray-400 capitalize mb-0.5">Utilization</p>
                                        <p className="text-[13px] font-bold text-gray-900">{account.utilization.toFixed(1)}%</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[8px] font-black text-gray-400 capitalize mb-0.5">Apr</p>
                                        <p className="text-[13px] font-bold text-gray-900 uppercase tracking-tight">{account.apr}%</p>
                                    </div>
                                </div>

                                <div className="w-full bg-gray-50 h-1 rounded-full overflow-hidden mb-3">
                                    <div
                                        className={`h-full rounded-full ${account.utilization > 30 ? 'bg-rose-500' : 'bg-gray-900'}`}
                                        style={{ width: `${Math.min(100, account.utilization)}%` }}
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4 mb-3 p-3 bg-gray-50/50 rounded-xl">
                                    <div>
                                        <p className="text-[8px] font-black text-gray-400 capitalize mb-0.5">Daily interest</p>
                                        <p className="text-[11px] font-bold text-gray-900">${account.dailyInterest}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[8px] font-black text-gray-400 capitalize mb-0.5">Projected cycle interest</p>
                                        <p className="text-[11px] font-bold text-gray-900">${account.projectedCycleInterest}</p>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between pt-3 border-t border-gray-50">
                                    <div className="flex items-center gap-1.5">
                                        <span className="text-[10px] font-bold text-gray-500 capitalize">
                                            {account.daysUntilDue <= 0 ? (
                                                <span className="text-rose-600">Due today</span>
                                            ) : (
                                                `Due in ${account.daysUntilDue} days`
                                            )}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <span className="text-[10px] font-black text-gray-400 capitalize">Limit: ${account.limit.toLocaleString()}</span>
                                        <span className="text-[10px] font-black text-gray-700 capitalize">Min: ${account.minimumPayment}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* 5. Deep Financial State Indices */}
                <section>
                    <div className="flex items-center gap-2 mb-4">
                        <h4 className="text-[11px] font-black text-gray-900">Financial state indices</h4>
                        <span className="text-[9px] font-black text-emerald-600 capitalize">Band: {financialState.utilizationBand}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <StatCard label="Total debt" value={`$${financialState.totalCreditUsed.toLocaleString()}`} subtext="Current exposure" />
                        <StatCard label="Credit limit" value={`$${financialState.totalCreditLimit.toLocaleString()}`} subtext="Available buffer" />
                        <StatCard label="Monthly income" value={`$${financialState.monthlyIncome.toLocaleString()}`} subtext="Total inflows" />
                        <StatCard label="Liquid assets" value={`$${financialState.liquidAssets.toLocaleString()}`} subtext="Coverage base" />
                        <StatCard label="Min payments" value={`$${financialState.totalMinimumPayments}`} subtext="Fixed burden" />
                        <StatCard label="Monthly interest" value={`$${financialState.totalMonthlyInterest}`} subtext="Interest drift" />
                        <StatCard label="Daily interest" value={`$${financialState.totalDailyInterest}`} subtext="Accrual velocity" />
                        <StatCard label="Interest velocity" value={`${lsi.components.interestVelocity.toFixed(1)}x`} subtext="Relative drift" />
                        <StatCard label="Surplus capacity" value={`$${optimization.availableSurplus}`} subtext="Free cash flow" />
                    </div>
                </section>

                {/* 6. Individual Payoff Trajectories */}
                <section>
                    <div className="flex items-center gap-2 mb-4">
                        <h4 className="text-[11px] font-black text-gray-900">Payoff trajectory (per account)</h4>
                    </div>
                    <div className="space-y-3">
                        {debtTrajectory.accounts.map((acc, idx) => (
                            <div key={idx} className="bg-gray-50 border border-gray-100 rounded-xl p-3 flex justify-between items-center">
                                <div>
                                    <p className="text-[11px] font-black text-gray-900 capitalize tracking-tight">{acc.name}</p>
                                    <p className="text-[9px] font-bold text-gray-500 capitalize">{acc.monthsToPayoff} months • Apr: {acc.apr}%</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-[11px] font-black text-gray-900">${acc.totalCost.toLocaleString()}</p>
                                    <p className="text-[9px] font-bold text-gray-400 capitalize">Interest: ${acc.totalInterest}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* 7. Active Risk Signals */}
                {riskProfile.signals.length > 0 && (
                    <div className="bg-rose-50 border border-rose-100 rounded-2xl p-4">
                        <div className="flex items-center justify-between mb-3">
                            <h4 className="text-[10px] font-black text-rose-700 capitalize">Autonomous detection signals</h4>
                            <span className="text-[9px] font-black text-rose-500">Risk Score: {riskProfile.score}</span>
                        </div>
                        <div className="space-y-3">
                            {riskProfile.signals.map((signal, idx) => (
                                <div key={idx} className="flex gap-3 items-start p-2 bg-white/50 rounded-lg">
                                    <div className="w-1 h-1 rounded-full bg-rose-500 mt-1.5" />
                                    <div>
                                        <div className="flex items-center gap-2 mb-0.5">
                                            <p className="text-[11px] font-black text-rose-900 capitalize tracking-tight">{signal.type.replace(/_/g, ' ')}</p>
                                            <span className={`text-[8px] font-black px-1 rounded ${signal.severity === 'high' ? 'bg-rose-100 text-rose-700' : 'bg-orange-100 text-orange-700'}`}>
                                                {signal.severity}
                                            </span>
                                        </div>
                                        <p className="text-[11px] font-medium text-rose-800 leading-normal">{signal.message}</p>
                                        {signal.value && <p className="text-[9px] font-bold text-rose-600/60 mt-0.5">Delta: {signal.value.toFixed(2)}</p>}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CreditHealthDetailView;
