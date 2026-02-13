import React, { useState, useMemo } from 'react';
import { useBudget } from '../../hooks/useBudget';
import { format } from 'date-fns';

import {
    getTransactionAmountAbs,
    isDebitTransaction,
    isTransferTransaction
} from '../../utils/transactionClassification';

const BudgetOverviewWidget = ({ transactions = [] }) => {
    // Basic state for the toggle
    const [view, setView] = useState('summary'); // 'summary' or 'expenses'

    // Get budget data
    const { budget: budgetData } = useBudget();

    // Calculate current month's spending
    const currentMonth = useMemo(() => new Date(), []);
    const budgetTotal = budgetData?.amount || 2600; // Default or fetched amount

    // Filter transactions for current month
    const monthlySpending = useMemo(() => {
        return transactions.reduce((acc, tx) => {
            const txDate = new Date(tx.date);
            if (
                txDate.getMonth() === currentMonth.getMonth() &&
                txDate.getFullYear() === currentMonth.getFullYear()
            ) {
                if (isTransferTransaction(tx)) return acc;

                const merchantName = (tx.merchantName || tx.name || '').toLowerCase();
                const isReceipt = Boolean(tx.isReceipt) || merchantName.includes('receipt');
                const isDebit = isReceipt || isDebitTransaction(tx);

                if (isDebit) {
                    return acc + getTransactionAmountAbs(tx);
                }
            }
            return acc;
        }, 0);
    }, [transactions, currentMonth]);

    // Calculations
    const spentSoFar = monthlySpending;
    const leftToSpend = Math.max(0, budgetTotal - spentSoFar);
    const budgetUsedPercent = Math.min(100, Math.round((spentSoFar / budgetTotal) * 100));
    const isOverBudget = spentSoFar > budgetTotal;
    const overSpendAmount = Math.max(0, spentSoFar - budgetTotal);

    // Daily Average
    const today = new Date();
    const dayOfMonth = today.getDate();
    const avgDailySpend = dayOfMonth > 0 ? Math.round(spentSoFar / dayOfMonth) : 0;

    // Date formatting for header
    const currentMonthLabel = format(currentMonth, 'MMMM yyyy');

    // Category Spending Calculation
    const categorySpending = useMemo(() => {
        if (!budgetData?.categories || budgetData.categories.length === 0) return [];

        const spendingMap = {};

        // Initialize with default categories from budget
        budgetData.categories.forEach(cat => {
            spendingMap[cat.name] = {
                ...cat,
                spent: 0,
                count: 0
            };
        });

        // Sum up transactions by category
        transactions.forEach(tx => {
            const txDate = new Date(tx.date);
            if (
                txDate.getMonth() === currentMonth.getMonth() &&
                txDate.getFullYear() === currentMonth.getFullYear() &&
                tx.amount > 0
            ) {
                // Try to find matching category
                const catName = tx.category || 'Uncategorized';
                // Simple matching - in real app might need ID matching or smarter logic
                const matchedCatKey = Object.keys(spendingMap).find(key =>
                    key.toLowerCase() === catName.toLowerCase()
                );

                if (matchedCatKey) {
                    spendingMap[matchedCatKey].spent += Number(tx.amount);
                    spendingMap[matchedCatKey].count += 1;
                } else {
                    // Handle uncategorized or non-budget categories if needed
                    // For now, ignoring or could add to 'Other'
                }
            }
        });

        return Object.values(spendingMap).sort((a, b) => b.spent - a.spent);
    }, [budgetData, transactions, currentMonth]);

    // 10 Budget Health Conditions Logic
    const budgetInsights = useMemo(() => {
        const insights = [];
        const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
        const daysPassed = Math.max(1, new Date().getDate());
        const daysLeft = daysInMonth - daysPassed;
        const projectedSpend = avgDailySpend * daysLeft + spentSoFar;

        // Helper for styling
        const alertStyle = "bg-red-50 border-red-100 text-red-800";
        const warningStyle = "bg-orange-50 border-orange-100 text-orange-800";
        const infoStyle = "bg-blue-50 border-blue-100 text-blue-800";
        const successStyle = "bg-emerald-50 border-emerald-100 text-emerald-800";

        // Condition 1: Critical Overspend (Total)
        if (spentSoFar > budgetTotal) {
            insights.push({
                id: 1,
                priority: 10,
                style: alertStyle,
                title: "Critical Overspend",
                message: `Critical: You've exceeded your monthly budget by $${(spentSoFar - budgetTotal).toLocaleString()}. Review your discretionary spending.`
            });
        }

        // Condition 2: Near Limit (Total) - Only if not over budget
        else if (spentSoFar > budgetTotal * 0.9) {
            insights.push({
                id: 2,
                priority: 9,
                style: warningStyle,
                title: "Approaching Limit",
                message: `Warning: You've used over 90% of your budget. With ${daysLeft} days left, reduce daily expenses to stay within limits.`
            });
        }

        // Condition 3: High Velocity (Projected to overspend) - Only if not already critically flagged
        else if (projectedSpend > budgetTotal && daysPassed > 5) {
            insights.push({
                id: 3,
                priority: 8,
                style: warningStyle,
                title: "High Spending Velocity",
                message: `Pacing Alert: At $${avgDailySpend}/day, you're projected to exceed budget by $${(projectedSpend - budgetTotal).toLocaleString()}.`
            });
        }

        // Condition 4: Category Breach (Specific)
        const breachedCategories = categorySpending.filter(c => c.spent > c.limit && c.limit > 0);
        if (breachedCategories.length > 0) {
            const topBreach = breachedCategories[0];
            insights.push({
                id: 4,
                priority: 7,
                style: alertStyle,
                title: "Category Alert",
                message: `Alert: '${topBreach.name}' spending exceeded limit by $${(topBreach.spent - topBreach.limit).toLocaleString()}. Consider reallocating funds.`
            });
        }

        // Condition 5: Category Warning (Specific)
        const warningCategories = categorySpending.filter(c => c.spent > c.limit * 0.9 && c.spent <= c.limit && c.limit > 0);
        if (warningCategories.length > 0) {
            const topWarn = warningCategories[0];
            insights.push({
                id: 5,
                priority: 6,
                style: warningStyle,
                title: "Category Watch",
                message: `Watch: '${topWarn.name}' spending is high (>90%). Monitor this category closely for the next ${daysLeft} days.`
            });
        }

        // Condition 6: Early Month Splurge
        if (daysPassed <= 7 && (spentSoFar / budgetTotal) > 0.35) {
            insights.push({
                id: 6,
                priority: 5,
                style: infoStyle,
                title: "Pacing Alert",
                message: `Notice: It's early, but you've spent ${(spentSoFar / budgetTotal * 100).toFixed(0)}% of your budget. Pace your spending wisely.`
            });
        }

        // Condition 7: Zero Budget Set
        if (budgetTotal === 0 || budgetTotal === 2600) { // Assuming 2600 might be a placeholder/default
            insights.push({
                id: 7,
                priority: 4,
                style: infoStyle,
                title: "Setup Recommendation",
                message: `Setup: You're using a default budget amount. Customize your monthly limits in the Budget page for accuracy.`
            });
        }

        // Condition 8: Uncategorized Transactions
        const uncategorized = categorySpending.find(c => c.name === 'Uncategorized');
        if (uncategorized && uncategorized.spent > budgetTotal * 0.1) {
            insights.push({
                id: 8,
                priority: 3,
                style: warningStyle,
                title: "Data Quality",
                message: `Data Quality: You have $${uncategorized.spent.toLocaleString()} in uncategorized transactions. Categorize these for better accuracy.`
            });
        }

        // Condition 9: Savings Opportunity (Under spending significantly)
        if (daysPassed > 15 && (spentSoFar / budgetTotal) < (daysPassed / daysInMonth) * 0.8) {
            insights.push({
                id: 9,
                priority: 2,
                style: successStyle,
                title: "Savings Opportunity",
                message: `Great Job: You're under budget. Maintain this pace to save ~$${(budgetTotal - projectedSpend).toLocaleString()} by month's end.`
            });
        }

        // Condition 10: On Track (Default healthy state)
        if (insights.length === 0) {
            insights.push({
                id: 10,
                priority: 1,
                style: successStyle,
                title: "On Track",
                message: `On Track: You're maintaining a healthy spending pace for ${currentMonthLabel}. Keep sticking to your plan.`
            });
        }

        // Sort by priority (descending) and take top 1 for main display, or show list
        return insights.sort((a, b) => b.priority - a.priority);
    }, [spentSoFar, budgetTotal, avgDailySpend, categorySpending, currentMonth]);

    return (
        <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-4 flex flex-col hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
            <div className="flex justify-between items-center mb-3">
                <h2 className="text-slate-900 text-[18.5px] font-black tracking-tight">Budget</h2>
                <p className="text-[11px] text-slate-400 font-bold">
                    {currentMonthLabel}
                </p>
            </div>

            <div className="mb-4 border border-slate-300 rounded-2xl p-4">
                <p className="text-sm font-bold text-emerald-500 mb-1 text-right">
                    Left to Budget
                </p>
                <div className="flex items-baseline gap-1.5">
                    <span className="text-[27px] font-black text-slate-900">
                        ${leftToSpend.toLocaleString()}
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">
                        of ${budgetTotal.toLocaleString()}
                    </span>
                </div>
            </div>

            {/* Toggle Switch */}
            <div className="bg-slate-100/50 p-0.5 rounded-lg flex mb-4 w-fit">
                <button
                    onClick={() => setView('summary')}
                    className={`px-3 py-1 rounded-md text-[11px] font-black transition-all ${view === 'summary'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-700'
                        }`}
                >
                    Summary
                </button>
                <button
                    onClick={() => setView('expenses')}
                    className={`px-3 py-1 rounded-md text-[11px] font-black transition-all ${view === 'expenses'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-700'
                        }`}
                >
                    Expenses
                </button>
            </div>

            <div className="overflow-y-auto pr-1 -mr-1 custom-scrollbar">
                {view === 'summary' ? (
                    <div className="flex flex-col">
                        <div className="space-y-2 border border-slate-300 rounded-2xl p-4">
                            <div className="flex justify-between items-center py-1.5">
                                <span className="text-sm font-black tracking-tight text-slate-900">Budget</span>
                                <span className="text-[16.5px] font-black text-slate-900">${budgetTotal.toLocaleString()}</span>
                            </div>

                            <div className="flex justify-between items-center py-1.5">
                                <span className="text-sm font-black tracking-tight text-slate-900">Spent So Far</span>
                                <span className={`text-[16.5px] font-black ${isOverBudget ? 'text-red-500' : 'text-orange-500'}`}>
                                    ${spentSoFar.toLocaleString()}
                                </span>
                            </div>

                            <div className="flex justify-between items-center py-1.5">
                                <span className="text-sm font-black tracking-tight text-slate-900">Left To Spend</span>
                                <span className="text-[16.5px] font-black text-slate-900">${leftToSpend.toLocaleString()}</span>
                            </div>

                            <div className="flex justify-between items-center py-1.5">
                                <span className="text-sm font-black tracking-tight text-slate-900">Budget Used</span>
                                <span className={`text-[16.5px] font-black ${budgetUsedPercent >= 90 ? 'text-red-500' : 'text-slate-900'}`}>
                                    {budgetUsedPercent}%
                                </span>
                            </div>

                            <div className="flex justify-between items-center py-1.5">
                                <span className="text-sm font-black tracking-tight text-slate-900">Avg Daily Spend</span>
                                <span className="text-[16.5px] font-black text-slate-900">${avgDailySpend} / day</span>
                            </div>
                        </div>

                        {/* Top Insight Display */}
                        {budgetInsights.length > 0 && (
                            <div className="mt-4 mb-auto flex items-start gap-2 px-1">
                                <div className={`w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 ${isOverBudget ? 'bg-red-500' : 'bg-slate-400'}`} />
                                <p className="text-[11px] font-bold text-slate-600 leading-tight">
                                    {budgetInsights[0].message}
                                </p>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="space-y-3">
                        {categorySpending.length > 0 ? (
                            categorySpending.map((cat, index) => {
                                const percent = Math.min(100, Math.round((cat.spent / cat.limit) * 100)) || 0;
                                const isCatOver = cat.spent > cat.limit;
                                return (
                                    <div key={index} className="group">
                                        <div className="flex justify-between items-center mb-1">
                                            <div className="flex items-center gap-2">
                                                <div className={`w-2 h-2 rounded-full ${isCatOver ? 'bg-red-500' : 'bg-emerald-500'}`} />
                                                <span className="text-[10px] font-bold text-gray-700">{cat.name}</span>
                                            </div>
                                            <span className="text-[10px] font-black text-gray-900">
                                                ${cat.spent.toLocaleString()} <span className="text-slate-400 font-medium">/ ${cat.limit.toLocaleString()}</span>
                                            </span>
                                        </div>
                                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full rounded-full ${isCatOver ? 'bg-red-500' : 'bg-emerald-500'}`}
                                                style={{ width: `${percent}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="flex flex-col items-center justify-center text-center py-8 opacity-60 min-h-[270px]">
                                <p className="text-[10px] font-bold text-gray-400">No category breakdown available yet.</p>
                            </div>
                        )}
                    </div>
                )}
            </div>


        </div>
    );
};

export default BudgetOverviewWidget;
