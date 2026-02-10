import React from 'react';
import { format } from 'date-fns';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';

const BudgetCalendar = ({
    calendarWeekOffset,
    setCalendarWeekOffset,
    monthlyCalendarData,
    formatCurrency
}) => {
    return (
        <div className="flex-shrink-0 -mt-2">
            <div className="bg-white/40 backdrop-blur-md rounded-xl p-3 border border-white/50 w-auto ml-2 shadow-sm">
                <div className="flex items-center justify-between mb-3 px-1">
                    <button
                        onClick={() => setCalendarWeekOffset(calendarWeekOffset - 1)}
                        className="w-8 h-8 flex items-center justify-center bg-white rounded-full shadow-sm hover:bg-slate-50 transition-all text-slate-800 border border-slate-100"
                    >
                        <ChevronLeftIcon className="w-4 h-4 stroke-[3]" />
                    </button>
                    <div className="text-sm font-black text-slate-900 tracking-widest px-3">
                        {format(monthlyCalendarData.startDate, 'MMMM d')} - {format(monthlyCalendarData.endDate, 'MMMM d')}
                    </div>
                    <button
                        onClick={() => setCalendarWeekOffset(calendarWeekOffset + 1)}
                        className="w-8 h-8 flex items-center justify-center bg-white rounded-full shadow-sm hover:bg-slate-50 transition-all text-slate-800 border border-slate-100"
                    >
                        <ChevronRightIcon className="w-4 h-4 stroke-[3]" />
                    </button>
                </div>

                <div className="grid grid-cols-7 gap-2 mb-3">
                    {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((day, idx) => (
                        <div key={idx} className="text-sm font-black text-slate-400 text-center tracking-widest">{day}</div>
                    ))}
                </div>

                <div className="grid grid-cols-7 gap-2">
                    {monthlyCalendarData.days.map((day, idx) => {
                        if (day.isEmpty) return <div key={idx} className="w-12 h-14" />;
                        const isToday = format(day.date, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
                        let amount = '';
                        let amountColor = 'text-slate-400';
                        if (day.income > 0) {
                            amount = `+${formatCurrency(day.income).replace('$', '')}`;
                            amountColor = 'text-green-600';
                        } else if (day.expenses > 0) {
                            amount = `-${formatCurrency(day.expenses).replace('$', '')}`;
                            amountColor = 'text-red-500';
                        }

                        return (
                            <div
                                key={idx}
                                className={`bg-white rounded-xl p-1.5 w-12 h-14 flex flex-col items-center justify-center transition-all border ${isToday ? 'border-indigo-600 ring-4 ring-indigo-500/10' : 'border-slate-100'} hover:shadow-md hover:scale-105 cursor-pointer`}
                            >
                                <div className={`text-[14px] font-black ${isToday ? 'text-indigo-600' : 'text-slate-900'}`}>{day.dayNumber}</div>
                                {amount && (
                                    <div className={`text-sm font-black mt-1 leading-none ${amountColor} bg-slate-50 px-1 py-0.5 rounded-[4px]`}>{amount}</div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default BudgetCalendar;
