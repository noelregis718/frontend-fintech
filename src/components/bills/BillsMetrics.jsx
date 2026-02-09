import React from 'react';
import { Loader2 } from 'lucide-react';

const BillsMetrics = ({
    upcomingLoading,
    summaryLoading,
    billsLoading,
    upcomingBills = [],
    summaryCardsData,
    getEffectiveStatus,
    ALLOWED_BILL_CATEGORIES = []
}) => {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Amount Due */}
            <div
                className="bg-white rounded-2xl p-6 shadow-xl border border-gray-100 hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 group flex flex-col justify-between min-h-[120px]"
            >
                <p className="text-sm font-medium text-slate-500 mb-2">Amount Due</p>
                <div className="flex items-end justify-between">
                    <p className="text-3xl font-bold text-slate-900 tracking-tight drop-shadow-sm">
                        {upcomingLoading || summaryLoading ? (
                            <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
                        ) : (
                            (() => {
                                const total = upcomingBills
                                    .filter(bill => (bill.status || getEffectiveStatus(bill) || 'pending') !== 'paid')
                                    .reduce((sum, bill) => sum + (typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0)), 0);
                                return `$${total.toFixed(2)}`;
                            })()
                        )}
                    </p>
                </div>
            </div>

            {/* Active Bills */}
            <div className="bg-white rounded-2xl p-6 shadow-xl border border-gray-100 hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 group flex flex-col justify-between min-h-[120px]">
                <p className="text-sm font-medium text-slate-500 mb-2">Active Bills</p>
                <div className="flex items-end justify-between">
                    <p className="text-3xl font-bold text-slate-900 tracking-tight">
                        {upcomingLoading || summaryLoading ? (
                            <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
                        ) : (
                            upcomingBills.filter(bill => (bill.status || getEffectiveStatus(bill) || 'pending') !== 'paid').length
                        )}
                    </p>
                </div>
            </div>

            {/* Upcoming Bills */}
            <div className="bg-white rounded-2xl p-6 shadow-xl border border-gray-100 hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 group flex flex-col justify-between min-h-[120px]">
                <p className="text-sm font-medium text-slate-500 mb-2">Upcoming Bills</p>
                <div className="flex items-end justify-between">
                    <p className="text-3xl font-bold text-slate-900 tracking-tight">
                        {upcomingLoading ? (
                            <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
                        ) : (
                            upcomingBills.filter(bill => ALLOWED_BILL_CATEGORIES.includes((bill.category || 'others').toLowerCase())).length
                        )}
                    </p>
                </div>
            </div>

            {/* Calendar View */}
            <div
                className="bg-white rounded-2xl p-6 shadow-xl border border-gray-100 hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 group flex flex-col justify-between min-h-[120px]"
            >
                <p className="text-sm font-medium text-slate-500 mb-2">Calendar View</p>
                <div className="flex items-end justify-between">
                    <p className="text-3xl font-bold text-slate-900 tracking-tight">
                        {billsLoading ? (
                            <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
                        ) : (
                            summaryCardsData.calendarView
                        )}
                    </p>
                </div>
            </div>
        </div>
    );
};

export default BillsMetrics;
