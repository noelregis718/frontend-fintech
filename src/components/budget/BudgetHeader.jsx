import React from 'react';
import { motion } from 'framer-motion';
import { FileText } from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';

const BudgetHeader = ({
    setShowSummaryModal,
    budgetBurnRate,
    monthlyBudgetPercentage,
    totalBudget,
    formatCurrency,
    monthlyTotalSpending,
    budgetTrendData,
    financialHealthData
}) => {
    return (
        <>
            {/* Page Header */}
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="-mb-3 pb-3 border-b border-gray-300 -mx-6 px-6 -mt-3 flex items-center justify-between"
            >
                <div>
                    <h1 className="text-lg font-bold text-slate-900">
                        Budget
                    </h1>
                    <p className="text-gray-600 mt-1 text-[13.5px] font-medium">
                        Manage your spending limits and track expenses across categories.
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <Button
                        className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-sm"
                        onClick={() => setShowSummaryModal(true)}
                    >
                        <FileText className="w-4 h-4 mr-2" />
                        Summary
                    </Button>
                </div>
            </motion.div>

            <div className="rounded-[24px] pt-0 pb-0">
                {/* Header Section - Single Row */}
                <motion.div
                    whileHover={{ y: -5 }}
                    transition={{ duration: 0.3 }}
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-0 relative rounded-2xl bg-white border border-slate-100 px-6 py-3 overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-300"
                >
                    <div className="relative z-10 flex flex-row items-center justify-between w-full">
                        <div className="flex items-center gap-12">
                            <div className="flex flex-col">
                                <div className="text-slate-900 text-[18.5px] font-black tracking-tight mb-2 leading-none">Daily Spending Limit</div>
                                <div className="text-[27px] font-black text-indigo-600 tracking-tight leading-none mt-1">{budgetBurnRate.formattedLimit}</div>
                            </div>
                            <div className="w-px h-10 bg-slate-100" />
                            <div className="flex flex-col">
                                <div className="text-slate-900 text-[18.5px] font-black tracking-tight mb-2 leading-none">Total Budget Progress</div>
                                <div className="text-[27px] font-black text-indigo-600 tracking-tight leading-none mt-1">{Math.round(monthlyBudgetPercentage)}%</div>
                            </div>
                        </div>

                        {(financialHealthData?.summary || budgetTrendData?.summary) && (
                            <div className="text-[13.5px] font-bold text-slate-500 max-w-[500px] leading-snug mt-1.5 border-l border-slate-100 pl-8 h-fit italic text-right">
                                {financialHealthData?.summary || budgetTrendData.summary}
                            </div>
                        )}
                    </div>
                </motion.div>

            </div>
        </>
    );
};

export default BudgetHeader;
