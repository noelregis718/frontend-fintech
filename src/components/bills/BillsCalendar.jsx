import React from 'react';
import { format } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '../ui/button';

const BillsCalendar = ({
    calendarMonth,
    onMonthChange,
    calendarBillsData,
    checkBillPaymentStatus,
    getEffectiveStatus
}) => {
    return (
        <div className="bg-white/95 rounded-[16px] shadow-xl border border-white/20 flex flex-col h-full overflow-hidden transition-all duration-300 hover:shadow-2xl hover:-translate-y-1">
            <div className="relative z-10 flex flex-col h-full">
                <div className="p-6 pb-3 border-b border-gray-200/70 flex-shrink-0">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-gray-900">Bills Calendar</h3>
                        <div className="flex items-center gap-1">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                    const prevMonth = new Date(calendarMonth);
                                    prevMonth.setMonth(prevMonth.getMonth() - 1);
                                    onMonthChange(prevMonth);
                                }}
                                className="h-6 w-6 p-0"
                            >
                                <ChevronLeft className="w-3 h-3" />
                            </Button>
                            <span className="text-xs font-medium text-gray-700 min-w-[100px] text-center">
                                {format(calendarMonth, 'MMM yyyy')}
                            </span>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                    const nextMonth = new Date(calendarMonth);
                                    nextMonth.setMonth(nextMonth.getMonth() + 1);
                                    onMonthChange(nextMonth);
                                }}
                                className="h-6 w-6 p-0"
                            >
                                <ChevronRight className="w-3 h-3" />
                            </Button>
                        </div>
                    </div>
                </div>

                <div className="p-6 pb-8 flex flex-col flex-1 min-h-0">
                    {/* Calendar Grid */}
                    <div className="flex flex-col flex-1 min-h-0">
                        {/* Days of week header */}
                        <div className="grid grid-cols-7 gap-2 mb-4 flex-shrink-0">
                            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, idx) => (
                                <div key={idx} className="text-center text-xs font-black text-gray-400 py-1 uppercase tracking-widest">
                                    {day}
                                </div>
                            ))}
                        </div>

                        {/* Calendar days */}
                        {(() => {
                            const year = calendarMonth.getFullYear();
                            const month = calendarMonth.getMonth();
                            const firstDay = new Date(year, month, 1);
                            const lastDay = new Date(year, month + 1, 0);
                            const daysInMonth = lastDay.getDate();
                            const startingDayOfWeek = firstDay.getDay();

                            const days = [];

                            // Empty cells for days before month starts
                            for (let i = 0; i < startingDayOfWeek; i++) {
                                days.push(<div key={`empty-${i}`} className="flex-1" />);
                            }

                            // Days of the month
                            for (let day = 1; day <= daysInMonth; day++) {
                                const date = new Date(year, month, day);
                                const dateKey = format(date, 'yyyy-MM-dd');
                                // Get bills from calendarBillsData
                                const billsForDay = calendarBillsData[dateKey] || [];
                                const isToday = format(date, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');

                                const hasBills = billsForDay.length > 0;

                                // Check bill statuses
                                let dayStatus = 'none';
                                let paidCount = 0;
                                let unpaidCount = 0;

                                if (hasBills) {
                                    const statuses = billsForDay.map(bill => checkBillPaymentStatus(bill, date));
                                    paidCount = statuses.filter(s => s === 'paid').length;
                                    unpaidCount = statuses.filter(s => s === 'unpaid').length;

                                    if (unpaidCount === 0 && paidCount > 0) {
                                        dayStatus = 'paid'; // All paid
                                    } else if (unpaidCount > 0) {
                                        // Has unpaid bills
                                        const now = new Date();
                                        now.setHours(0, 0, 0, 0);
                                        if (date < now) {
                                            dayStatus = 'overdue';
                                        } else {
                                            dayStatus = 'upcoming';
                                        }
                                    }
                                }

                                days.push(
                                    <div
                                        key={day}
                                        className={`flex-1 p-3 border rounded-xl flex flex-col items-center justify-center min-h-[85px] cursor-pointer transition-all duration-200 hover:shadow-lg hover:-translate-y-1
                    ${isToday ? 'border-purple-500 border-2 shadow-sm' : 'border-gray-100'}
                    ${dayStatus === 'paid' ? 'bg-green-50 border-green-200' :
                                                dayStatus === 'overdue' ? 'bg-red-50 border-red-200' :
                                                    dayStatus === 'upcoming' ? 'bg-orange-50 border-orange-200' :
                                                        isToday ? 'bg-purple-50/50' : 'bg-white'
                                            }
                  `}
                                    >
                                        <span className={`text-lg font-black ${dayStatus === 'paid' ? 'text-green-700' :
                                            dayStatus === 'overdue' ? 'text-red-700' :
                                                dayStatus === 'upcoming' ? 'text-orange-700' :
                                                    isToday ? 'text-purple-900' : 'text-gray-900'
                                            }`}>
                                            {day}
                                        </span>

                                        {dayStatus === 'paid' && (
                                            <span className="text-[9px] text-green-600 font-bold leading-tight mt-1">
                                                Paid
                                            </span>
                                        )}

                                        {dayStatus === 'overdue' && (
                                            <span className="text-[9px] text-red-600 font-bold leading-tight mt-1">
                                                Due
                                            </span>
                                        )}

                                        {dayStatus === 'upcoming' && (
                                            <span className="text-[9px] text-orange-600 font-bold leading-tight mt-1">
                                                {billsForDay.length}
                                            </span>
                                        )}
                                    </div>
                                );
                            }

                            return (
                                <div className="grid grid-cols-7 gap-2 flex-1 auto-rows-fr">
                                    {days}
                                </div>
                            );
                        })()}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BillsCalendar;
