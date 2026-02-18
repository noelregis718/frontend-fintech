import React from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '../ui/card';

const BudgetForecastCard = ({
    budgetBurnRate,
    last7DaysSpending,
    bills,
    formatCurrency
}) => {
    return (
        <motion.div
            whileHover={{ y: -5 }}
            transition={{ duration: 0.3 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative bg-white border border-slate-100 shadow-xl rounded-2xl overflow-hidden hover:shadow-2xl transition-all duration-300 h-full"
        >
            <Card className="relative z-20 bg-transparent border-0 shadow-none h-full">
                <CardContent className="px-5 pt-4 pb-4 h-full flex flex-col">
                    <div className="text-slate-900 text-[18.5px] font-black tracking-tight mb-3">Forecast & Pressure</div>
                    <div className="mb-8 mt-1 bg-slate-50 p-2 rounded-xl border border-slate-200 shadow-none">
                        <div className="text-sm font-black text-slate-500 mb-0.5">Left to Spend</div>
                        <div className={`text-[20px] font-black ${budgetBurnRate.monthlyBudget - budgetBurnRate.monthlyExpenses >= 0 ? 'text-slate-900' : 'text-red-600'} tracking-tight`}>
                            {(() => {
                                const remaining = budgetBurnRate.monthlyBudget - budgetBurnRate.monthlyExpenses;
                                const displayRemaining = Math.max(0, remaining);
                                return `${displayRemaining > 0 ? '+' : ''}${formatCurrency(displayRemaining).replace('$', '$ ')}`;
                            })()}
                        </div>
                    </div>

                    <div className="mb-3 pl-1 -mt-1">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-1 h-12 bg-indigo-500 rounded-full shadow-[0_0_10px_rgba(99,102,241,0.5)]" />
                            <div className="flex gap-2.5">
                                {(() => {
                                    const today = new Date();
                                    today.setHours(0, 0, 0, 0);
                                    return Array.from({ length: 10 }, (_, i) => {
                                        const d = new Date(today);
                                        d.setDate(today.getDate() + i + 1);
                                        let dayTotal = 0;
                                        let items = [];
                                        if (Array.isArray(bills)) {
                                            bills.forEach(bill => {
                                                const due = new Date(bill.nextDueDate || bill.dueDate);
                                                due.setHours(0, 0, 0, 0);
                                                if (due.getTime() === d.getTime()) {
                                                    const amount = Number(bill.amount || 0);
                                                    dayTotal += amount;
                                                    items.push(`${bill.name || bill.vendor}: $${amount.toFixed(0)}`);
                                                }
                                            });
                                        }
                                        const hasSpending = dayTotal > 0;
                                        const isHigh = dayTotal > 100;
                                        return (
                                            <div
                                                key={i}
                                                className={`w-4 h-4 rounded-full ${hasSpending ? (isHigh ? 'bg-orange-500' : 'bg-indigo-500') : 'bg-slate-200'} border-2 border-white cursor-pointer transition-all hover:scale-125`}
                                                title={`${d.toLocaleDateString()}: ${hasSpending ? items.join(', ') : 'No planned spending'}`}
                                            />
                                        );
                                    });
                                })()}
                            </div>
                        </div>
                        <div className="flex flex-col pl-5 mt-1">
                            <div className="text-sm font-black text-slate-500 tracking-tighter mb-1.5">Spending Radar / 10 Days</div>
                            <div className="flex items-center gap-3">
                                <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-slate-200" /><span className="text-sm font-medium text-slate-500">Steady</span></div>
                                <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-indigo-500" /><span className="text-sm font-medium text-slate-500">Planned</span></div>
                                <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-orange-500" /><span className="text-sm font-medium text-slate-500">High</span></div>
                            </div>
                        </div>
                    </div>

                    <div className="mt-auto bg-slate-50 p-3 rounded-xl border border-slate-200 shadow-none">
                        <div className="text-sm font-black text-slate-500 mb-1">Upcoming Pressure</div>
                        <div className="text-sm font-black text-slate-900 leading-relaxed">
                            {(() => {
                                const pressure = budgetBurnRate.monthlyBudget > 0 ? Math.round((last7DaysSpending / (budgetBurnRate.monthlyBudget * 0.23)) * 100) : 0;
                                return `Next 7 days will utilize ${pressure}% of week's budget`;
                            })()}
                        </div>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
};

export default BudgetForecastCard;
