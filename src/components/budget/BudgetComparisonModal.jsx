import React from 'react';
import { motion } from 'framer-motion';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';

const BudgetComparisonModal = ({
    isOpen,
    onClose,
    categories,
    categorySpendingData
}) => {
    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold text-gray-900">Budget vs Actual</DialogTitle>
                    <DialogDescription className="text-sm text-gray-600">
                        Track your spending against your planned budget limits - Current Month
                    </DialogDescription>
                </DialogHeader>
                <div className="mt-4 space-y-3">
                    {categories && categories.length > 0 ? (
                        categories.map((budgetCat, idx) => {
                            const actualCat = categorySpendingData?.categories?.find(c =>
                                (c.category || '').toLowerCase() === (budgetCat.name || '').toLowerCase() ||
                                (c.category || '').toLowerCase().includes((budgetCat.name || '').toLowerCase())
                            );

                            const actualAmount = actualCat ? actualCat.amount : 0;
                            const limitAmount = budgetCat.limit || budgetCat.budget || 0;
                            const variance = limitAmount - actualAmount;
                            const percentUsed = limitAmount > 0 ? (actualAmount / limitAmount) * 100 : 0;
                            const isOverBudget = variance < 0;

                            return (
                                <motion.div
                                    key={idx}
                                    className={`flex items-center justify-between p-4 rounded-md border ${isOverBudget ? 'border-red-200 bg-red-50' : 'border-gray-200 bg-white'} hover:bg-slate-50 transition-all`}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: idx * 0.05 }}
                                >
                                    <div className="flex-1 min-w-0 mr-4">
                                        <div className="flex items-center justify-between mb-1">
                                            <div className="font-bold text-slate-900 truncate">{budgetCat.name || 'Uncategorized'}</div>
                                            <div className={`text-xs font-bold ${isOverBudget ? 'text-red-700' : 'text-slate-500'}`}>
                                                {isOverBudget ? 'OVER BUDGET' : `${percentUsed.toFixed(0)}% Used`}
                                            </div>
                                        </div>
                                        <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full rounded-full ${isOverBudget ? 'bg-red-500' : 'bg-indigo-500'}`}
                                                style={{ width: `${Math.min(percentUsed, 100)}%` }}
                                            />
                                        </div>
                                        <div className="flex justify-between mt-1 text-xs">
                                            <span className="text-slate-500">Spent: <span className="font-semibold text-slate-900">${actualAmount.toFixed(0)}</span></span>
                                            <span className="text-slate-500">Plan: <span className="font-semibold text-slate-900">${limitAmount.toFixed(0)}</span></span>
                                        </div>
                                    </div>
                                    <div className="text-right min-w-[80px]">
                                        <div className={`text-lg font-black ${isOverBudget ? 'text-red-600' : 'text-indigo-600'}`}>
                                            {variance >= 0 ? '+' : ''}{variance.toFixed(0)}
                                        </div>
                                        <div className="text-[10px] uppercase font-bold text-slate-400">
                                            {isOverBudget ? 'Over' : 'Remaining'}
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })
                    ) : (
                        <div className="text-sm text-gray-500 text-center py-8">No budget categories defined. Set up your budget to see comparisons.</div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default BudgetComparisonModal;
