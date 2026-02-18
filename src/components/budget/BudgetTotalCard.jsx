import React from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '../ui/card';

const BudgetTotalCard = ({ totalBudget, monthlyTotalSpending, formatCurrency, budgetTrendData, financialHealthData }) => {
    return (
        <motion.div
            whileHover={{ y: -5 }}
            transition={{ duration: 0.3 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative rounded-2xl overflow-hidden bg-white border border-slate-100 shadow-xl h-auto hover:shadow-2xl transition-all duration-300"
        >
            <Card className="relative z-10 bg-transparent border-0 shadow-none">
                <CardContent className="px-6 py-5">
                    <div className="flex items-center justify-between gap-8">
                        <div className="flex-1">
                            {(financialHealthData?.summary || budgetTrendData?.summary) ? (
                                <div className="text-[14px] font-semibold text-slate-700 leading-relaxed border-l-4 border-indigo-500 pl-5 py-2 bg-slate-50/50 rounded-r-lg">
                                    {financialHealthData?.summary || budgetTrendData.summary}
                                </div>
                            ) : (
                                <div className="text-sm font-black text-slate-400">Loading budget insights...</div>
                            )}
                        </div>

                        <div className="text-right">
                            <div className="text-[28px] font-black text-indigo-600 tracking-tight leading-none">
                                {formatCurrency(monthlyTotalSpending || 0).replace('$', '').replace(/\.00$/, '')} / {formatCurrency(totalBudget || 0).replace('$', '').replace(/\.00$/, '')}
                            </div>
                            <div className="text-[14px] font-black text-slate-400 tracking-tighter mt-1">
                                Budget utilized
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
};

export default BudgetTotalCard;
