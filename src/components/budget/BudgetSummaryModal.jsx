import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/button';
import { format } from 'date-fns';
import { Loader2, Calendar, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';
import { BudgetService } from '../../services/api/budgetService';
import { Progress } from '../ui/progress';

const BudgetSummaryModal = ({ isOpen, onClose, userId }) => {
    const [period, setPeriod] = useState('month'); // week, month, year
    const [loading, setLoading] = useState(false);
    const [summaryData, setSummaryData] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (isOpen && userId) {
            fetchSummary();
        }
    }, [isOpen, userId, period]);

    const fetchSummary = async () => {
        setLoading(true);
        setError(null);
        try {
            // Pass null for year to default to current year/date
            const response = await BudgetService.getPeriodSummary(userId, period);

            if (response.success && response.data) {
                setSummaryData(response.data);
            } else {
                setError(response.error || 'Failed to fetch summary data');
            }
        } catch (err) {
            console.error('Error fetching budget summary:', err);
            setError('An unexpected error occurred');
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            maximumFractionDigits: 0
        }).format(amount);
    };

    // Helper to format category names for display (from "food_and_drink" to "Food & Drink")
    const formatCategoryName = (name) => {
        if (!name) return 'Other';
        return name
            .split(/[_ ]+/)
            .map(word => {
                const lowerWord = word.toLowerCase();
                if (lowerWord === 'and') return '&';
                return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
            })
            .join(' ');
    };

    // Helper to get period label
    const getPeriodLabel = () => {
        if (!summaryData) return '';
        const start = new Date(summaryData.startDate);
        const end = new Date(summaryData.endDate);

        if (period === 'year') {
            return format(start, 'yyyy');
        } else if (period === 'month') {
            return format(start, 'MMMM yyyy');
        } else {
            return `${format(start, 'MMM d')} - ${format(end, 'MMM d, yyyy')}`;
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold flex items-center justify-between">
                        <span>Budget Summary</span>
                        {summaryData && (
                            <span className="text-sm font-normal text-slate-500 bg-slate-100 px-3 py-1 rounded-full mr-8">
                                {getPeriodLabel()}
                            </span>
                        )}
                    </DialogTitle>
                    <DialogDescription>
                        Overview of your income, expenses, and budget adherence.
                    </DialogDescription>
                </DialogHeader>

                {/* Period Selector */}
                <div className="flex justify-center mb-6">
                    <div className="flex bg-slate-100 p-1 rounded-lg">
                        {['week', 'month', 'year'].map((p) => (
                            <button
                                key={p}
                                onClick={() => setPeriod(p)}
                                className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${period === p
                                    ? 'bg-white text-indigo-600 shadow-sm'
                                    : 'text-slate-500 hover:text-slate-700'
                                    }`}
                            >
                                {p.charAt(0).toUpperCase() + p.slice(1)}
                            </button>
                        ))}
                    </div>
                </div>

                {loading ? (
                    <div className="flex flex-col items-center justify-center py-12">
                        <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mb-3" />
                        <p className="text-slate-500">Loading summary data...</p>
                    </div>
                ) : error ? (
                    <div className="text-center py-12 text-red-500">
                        <p>{error}</p>
                        <Button variant="outline" onClick={fetchSummary} className="mt-4">
                            Retry
                        </Button>
                    </div>
                ) : summaryData ? (
                    <div className="space-y-8">
                        {/* Top Stats Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                                <div className="text-slate-500 text-sm font-black tracking-tight mb-1">Income</div>
                                <div className="text-2xl font-bold text-slate-900">{formatCurrency(summaryData.income || 0)}</div>
                            </div>

                            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                                <div className="text-slate-500 text-sm font-black tracking-tight mb-1">Expenses</div>
                                <div className="text-2xl font-bold text-slate-900">{formatCurrency(summaryData.expenses || 0)}</div>
                            </div>

                            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                                <div className="text-slate-500 text-sm font-black tracking-tight mb-1">Net Savings</div>
                                <div className={`text-2xl font-bold ${(summaryData.netSavings || 0) >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                                    {formatCurrency(summaryData.netSavings || 0)}
                                </div>
                            </div>

                            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                                <div className="text-slate-500 text-sm font-black tracking-tight mb-1">Transactions</div>
                                <div className="text-2xl font-bold text-slate-900">{summaryData.transactionCount || 0}</div>
                            </div>
                        </div>

                        {/* Budget Breakdown */}
                        <div>
                            <h3 className="text-lg font-bold text-slate-900 mb-4">Budget Breakdown</h3>
                            <div className="space-y-4">
                                {summaryData.budget?.categories?.length > 0 ? (
                                    summaryData.budget.categories
                                        .sort((a, b) => b.spentAmount - a.spentAmount)
                                        .map((cat) => (
                                            <div key={cat.id} className="bg-white border boundary-slate-200 rounded-xl p-4 shadow-sm">
                                                <div className="flex justify-between items-center mb-2">
                                                    <div className="font-semibold text-slate-800">{formatCategoryName(cat.name)}</div>
                                                    <div className="text-sm font-medium text-slate-500">
                                                        {formatCurrency(cat.spentAmount)} <span className="text-slate-300">/</span> {formatCurrency(cat.budgetAmount)}
                                                    </div>
                                                </div>
                                                <div className="relative pt-1">
                                                    <div className="flex mb-2 items-center justify-between">
                                                        <div className="text-xs font-semibold inline-block text-slate-600">
                                                            {Math.round(cat.percentageUsed)}%
                                                        </div>
                                                        <div className="text-xs font-semibold inline-block text-slate-600">
                                                            {formatCurrency(cat.remainingAmount)} left
                                                        </div>
                                                    </div>
                                                    <Progress
                                                        value={cat.percentageUsed}
                                                        className="h-2"
                                                        indicatorClassName={cat.percentageUsed > 100 ? "bg-red-500" : cat.percentageUsed > 85 ? "bg-amber-500" : "bg-emerald-500"}
                                                    />
                                                </div>
                                            </div>
                                        ))
                                ) : (
                                    <div className="text-center py-8 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                                        No budget categories found for this period.
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Total Budget Summary if available */}
                        {summaryData.budget && (
                            <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-6 flex flex-col md:flex-row items-center justify-between gap-4">
                                <div>
                                    <h4 className="font-bold text-indigo-900 text-lg">Total Budget Status</h4>
                                    <p className="text-indigo-700 text-sm">
                                        You have spent {formatCurrency(summaryData.expenses || 0)} of your {formatCurrency(summaryData.budget.totalAmount || 0)} budget.
                                    </p>
                                </div>
                                <div className="text-3xl font-black text-indigo-600">
                                    {formatCurrency(Math.max(0, (summaryData.budget.totalAmount || 0) - (summaryData.expenses || 0)))}
                                    <span className="text-sm font-normal text-indigo-500 block text-right">Remaining</span>
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="text-center py-12 text-slate-400">
                        Select a period to view summary
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
};

export default BudgetSummaryModal;
