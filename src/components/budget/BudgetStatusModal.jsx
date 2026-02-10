import React from 'react';
import { motion } from 'framer-motion';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';

const BudgetStatusModal = ({
    isOpen,
    onClose,
    budgetStatusSummary,
    budgetCategoriesData,
    formatCurrency,
    selectedMonth,
    transactions,
    isTransferTransaction,
    isDebitTransaction,
    getTransactionAmountAbs
}) => {
    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="text-3xl font-black bg-gradient-to-r from-gray-900 to-gray-500 bg-clip-text text-transparent tracking-tight">Budget Status Summary</DialogTitle>
                    <DialogDescription className="text-sm font-black text-gray-600">
                        Overview of all your budget categories and their current status
                    </DialogDescription>
                </DialogHeader>
                <div className="mt-4">
                    <div className="grid grid-cols-3 gap-4 mb-6">
                        <div className="bg-white border border-slate-200 rounded-lg p-3 text-center shadow-sm">
                            <div className="text-2xl font-black text-slate-900">{budgetStatusSummary.overBudget}</div>
                            <div className="text-sm text-slate-500 font-black tracking-tight mt-1">Over budget</div>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-lg p-3 text-center shadow-sm">
                            <div className="text-2xl font-black text-slate-900">{budgetStatusSummary.onTrack}</div>
                            <div className="text-sm text-slate-500 font-black tracking-tight mt-1">Approaching limit</div>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-lg p-3 text-center shadow-sm">
                            <div className="text-2xl font-black text-slate-900">{budgetStatusSummary.underBudget}</div>
                            <div className="text-sm text-slate-500 font-black tracking-tight mt-1">Under budget</div>
                        </div>
                    </div>

                    <div className="space-y-3">
                        {[...(budgetCategoriesData.allDashBudges || []), ...(budgetCategoriesData.allTrakletCategories || [])]
                            .sort((a, b) => (b.percentage - a.percentage))
                            .map((cat, idx) => {
                                const isOver = cat.percentage >= 100;
                                return (
                                    <motion.div
                                        key={idx}
                                        className={`p-4 rounded-xl border ${isOver ? 'border-rose-200 bg-rose-50' : 'border-slate-100 bg-white'} shadow-sm`}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: idx * 0.05 }}
                                    >
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="font-black text-slate-900">{cat.name}</div>
                                            <div className={`text-sm font-black ${isOver ? 'text-rose-600' : 'text-slate-500'}`}>{cat.percentage}%</div>
                                        </div>
                                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden mb-2">
                                            <div
                                                className={`h-full rounded-full ${isOver ? 'bg-rose-500' : 'bg-indigo-600'}`}
                                                style={{ width: `${Math.min(cat.percentage, 100)}%` }}
                                            />
                                        </div>
                                        <div className="flex justify-between text-xs font-black text-slate-500">
                                            <span>Spent: {formatCurrency(cat.spent)}</span>
                                            <span>Budget: {formatCurrency(cat.budget)}</span>
                                        </div>
                                    </motion.div>
                                );
                            })}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default BudgetStatusModal;
