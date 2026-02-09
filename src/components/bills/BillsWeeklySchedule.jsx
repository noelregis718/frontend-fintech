import React from 'react';
import { format } from 'date-fns';

const BillsWeeklySchedule = ({ billsByDayOfWeek }) => {
    return (
        <div className="bg-white/95 rounded-[16px] shadow-xl border border-white/20 flex flex-col h-full transition-all duration-300 hover:shadow-2xl hover:-translate-y-1">
            <div className="relative z-10 flex flex-col h-full">
                <div className="p-6 pb-3 border-b border-gray-200/70 flex-shrink-0">
                    <h3 className="text-lg font-semibold text-gray-900">Weekly Schedule</h3>
                </div>
                <div className="p-6 space-y-2 overflow-y-auto flex-1 min-h-0">
                    {Object.entries(billsByDayOfWeek).map(([day, data]) => {
                        const amount = data.amount || 0;
                        const bills = data.bills || [];
                        // Bills are always expenses in this context, so show as negative/red
                        const colorClass = amount !== 0 ? 'bg-red-100' : 'bg-gray-100';
                        const textColor = amount !== 0 ? 'text-red-700' : 'text-gray-700';
                        const absAmount = Math.abs(amount);

                        return (
                            <div key={day} className="rounded-lg border border-slate-200 overflow-hidden bg-slate-50 transition-all duration-200 hover:shadow-md hover:-translate-y-1">
                                <div className="flex items-center gap-3 p-3 hover:bg-gray-50 transition-colors cursor-pointer">
                                    <div className={`w-3 h-3 rounded-full ${colorClass} flex-shrink-0`} />
                                    <span className="flex-1 text-sm font-medium text-black">{day}</span>
                                    <span className={`text-sm font-semibold ${textColor}`}>
                                        {amount !== 0 ? '-' : ''}${absAmount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                                    </span>
                                </div>
                                {bills.length > 0 && (
                                    <div className="px-3 pb-3 pt-1 space-y-1.5">
                                        {bills.map((bill) => (
                                            <div key={bill.id} className="flex items-center text-xs pl-3 py-1.5 rounded bg-gray-50 hover:bg-gray-100 transition-colors">
                                                {(bill.dueDate || bill.nextDueDate) && (
                                                    <span className="text-[10px] text-gray-400 font-medium w-8 text-center shrink-0 mr-2 border-r border-gray-200">
                                                        {format(new Date(bill.nextDueDate || bill.dueDate), 'M/d')}
                                                    </span>
                                                )}
                                                <span className="text-gray-700 font-medium truncate flex-1 mr-2">{bill.name}</span>
                                                <span className="text-gray-600 font-semibold whitespace-nowrap">
                                                    ${typeof bill.amount === 'number' ? bill.amount.toFixed(2) : parseFloat(bill.amount || 0).toFixed(2)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default BillsWeeklySchedule;
