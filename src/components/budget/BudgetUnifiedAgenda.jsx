import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { format, lastDayOfMonth } from 'date-fns';
import { CheckSquare, Square, Trash2, Plus, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/card';
import { Button } from '../ui/button';
import BudgetStatusModal from './BudgetStatusModal';

const BudgetUnifiedAgenda = ({
    // Agenda Props
    agendaItems,
    toggleTodo,
    deleteTodo,
    newTodo,
    setNewTodo,
    addTodo,
    setShowAgendaModal,

    // Status Props
    budgetStatusSummary,
    setShowBudgetModal,
    transactions,
    selectedMonth,
    formatCategoryName,

    // Calendar Props
    calendarWeekOffset,
    setCalendarWeekOffset,
    monthlyCalendarData,
    formatCurrency
}) => {
    // 0 = Days 1-15, 1 = Days 16-End
    const [viewPeriod, setViewPeriod] = useState(0);
    const [showStatusModal, setShowStatusModal] = useState(false);

    const handleNextPeriod = () => {
        if (viewPeriod === 0) {
            setViewPeriod(1);
        } else {
            // Go to next month
            setCalendarWeekOffset(calendarWeekOffset + 1);
            setViewPeriod(0);
        }
    };

    const handlePrevPeriod = () => {
        if (viewPeriod === 1) {
            setViewPeriod(0);
        } else {
            // Go to prev month
            setCalendarWeekOffset(calendarWeekOffset - 1);
            setViewPeriod(1);
        }
    };

    // Calculate display range for header
    const currentMonth = monthlyCalendarData.startDate ? format(monthlyCalendarData.startDate, 'MMMM') : '';
    const lastDay = monthlyCalendarData.startDate ? lastDayOfMonth(monthlyCalendarData.startDate).getDate() : 30;
    const headerRange = viewPeriod === 0
        ? `${currentMonth} 1 - ${currentMonth} 15`
        : `${currentMonth} 16 - ${currentMonth} ${lastDay}`;

    return (
        <motion.div
            whileHover={{ y: -5 }}
            transition={{ duration: 0.3 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative rounded-2xl overflow-hidden bg-white border border-slate-100 shadow-xl hover:shadow-2xl transition-all duration-300 w-full"
            style={{ minHeight: '390px' }}
        >
            <Card className="relative z-10 bg-transparent border-0 shadow-none h-full">
                <CardHeader className="flex flex-row items-baseline justify-between pb-4 border-b border-slate-100">
                    <CardTitle className="text-slate-900 text-[18.5px] font-black tracking-tight">Agenda</CardTitle>
                    <button
                        onClick={() => setShowAgendaModal(true)}
                        className="px-3 py-1 bg-slate-50 rounded-md border border-slate-200 shadow-none text-sm font-black text-slate-500 hover:text-slate-700 hover:bg-slate-100 hover:border-slate-300 transition-all tracking-tight"
                    >
                        View All Details
                    </button>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="flex flex-col lg:flex-row h-full">
                        {/* 1. Todo List Section (Left) - Contains Task List and Add Task Input */}
                        <div className="lg:w-[240px] p-6 border-b lg:border-b-0 lg:border-r border-slate-100 flex flex-col relative shrink-0">
                            {/* Add Task Input */}
                            <div className="flex items-center gap-2 mb-4">
                                <Plus className="w-4 h-4 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="ADD TASK..."
                                    className="text-sm font-black text-slate-500 bg-transparent border-none outline-none focus:ring-0 placeholder:text-slate-300 w-full tracking-widest uppercase"
                                    value={newTodo}
                                    onChange={(e) => setNewTodo(e.target.value)}
                                    onKeyDown={addTodo}
                                />
                            </div>

                            <div className="space-y-3 flex-1 overflow-y-auto max-h-[300px] pr-2 custom-scrollbar">
                                {agendaItems.length === 0 && (
                                    <div className="flex flex-col items-center justify-center h-full text-slate-300 text-xs font-bold tracking-wider uppercase opacity-50">
                                        No tasks for today
                                    </div>
                                )}
                                {agendaItems.map((item) => (
                                    <div key={item.id} className="flex items-center justify-between group">
                                        <div className="flex items-center gap-3 cursor-pointer flex-1" onClick={() => toggleTodo(item.id)}>
                                            <div className="flex-shrink-0">
                                                {item.completed ? (
                                                    <CheckSquare className="w-5 h-5 text-indigo-600" />
                                                ) : (
                                                    <Square className="w-5 h-5 text-slate-300 group-hover:text-indigo-400" />
                                                )}
                                            </div>
                                            <span className={`text-sm font-black text-slate-800 select-none ${item.completed ? 'line-through text-slate-400' : ''}`}>
                                                {item.text}
                                            </span>
                                        </div>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); deleteTodo(item.id); }}
                                            className="opacity-0 group-hover:opacity-100 p-1.5 text-slate-400 hover:text-red-500 transition-all rounded-lg hover:bg-red-50"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* 2. Status Summary Section (Middle) - Contains Status Summary and Set Budget Button */}
                        <div className="lg:w-[150px] p-6 border-b lg:border-b-0 lg:border-r border-slate-100 flex flex-col justify-start shrink-0">
                            <div className="text-sm font-black text-slate-500 tracking-tighter mb-4">Status Summary</div>

                            <Button
                                variant="outline"
                                className="mb-6 w-full py-2 h-auto flex items-center justify-center gap-1.5 border-slate-200 hover:bg-slate-50 hover:border-slate-300 shadow-sm group"
                                onClick={() => setShowStatusModal(true)}
                            >
                                <span className="text-xs font-black text-slate-700 group-hover:text-slate-900 transition-colors">Status</span>
                            </Button>

                            {budgetStatusSummary.total > 0 ? (
                                <div className="space-y-2">
                                    {budgetStatusSummary.overBudget > 0 && (
                                        <div className="px-3 py-1.5 bg-red-500/10 border border-red-500/20 rounded-lg">
                                            <div className="text-[11px] font-black text-red-700 tracking-tight leading-tight">{budgetStatusSummary.overBudget} Over Budget</div>
                                        </div>
                                    )}
                                    {budgetStatusSummary.onTrack > 0 && (
                                        <div className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                                            <div className="text-[11px] font-black text-amber-700 tracking-tight leading-tight">{budgetStatusSummary.onTrack} Warning</div>
                                        </div>
                                    )}
                                    {budgetStatusSummary.underBudget > 0 && (
                                        <div className="px-3 py-1.5 bg-green-500/10 border border-green-500/20 rounded-lg">
                                            <div className="text-[11px] font-black text-green-700 tracking-tight leading-tight">{budgetStatusSummary.underBudget} Under Budget</div>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="text-xs font-black text-slate-400 mt-2">No active alerts</div>
                            )}
                        </div>

                        {/* 3. Calendar Section (Right and Wider) */}
                        <div className="flex-1 p-6 lg:pl-8">
                            <div className="flex items-center justify-between mb-4 px-1">
                                <button
                                    onClick={handlePrevPeriod}
                                    className="w-8 h-8 flex items-center justify-center bg-white rounded-full shadow-sm hover:bg-slate-50 transition-all text-slate-800 border border-slate-100"
                                >
                                    <ChevronLeftIcon className="w-4 h-4 stroke-[3]" />
                                </button>
                                <div className="text-sm font-black text-slate-900 tracking-widest px-3 uppercase">
                                    {headerRange}
                                </div>
                                <button
                                    onClick={handleNextPeriod}
                                    className="w-8 h-8 flex items-center justify-center bg-white rounded-full shadow-sm hover:bg-slate-50 transition-all text-slate-800 border border-slate-100"
                                >
                                    <ChevronRightIcon className="w-4 h-4 stroke-[3]" />
                                </button>
                            </div>

                            <div className="grid grid-cols-7 gap-2 mb-3">
                                {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((day, idx) => (
                                    <div key={idx} className="text-[11px] font-black text-slate-400 text-center tracking-widest">{day}</div>
                                ))}
                            </div>

                            <div className="grid grid-cols-7 gap-2">
                                {monthlyCalendarData.days && monthlyCalendarData.days.map((day, idx) => {
                                    // Logic to manage 1-15 vs 16-end views
                                    if (viewPeriod === 0) {
                                        // Show padding (isEmpty) + days <= 15
                                        if (!day.isEmpty && day.dayNumber > 15) return null;
                                    } else {
                                        // Show days > 15 only. Hide Start Padding.
                                        if (day.isEmpty || day.dayNumber <= 15) return null;
                                    }

                                    if (day.isEmpty) return <div key={idx} className="w-full aspect-[4/5]" />;

                                    const isToday = format(day.date, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
                                    let amount = '';
                                    let amountColor = 'text-slate-400';
                                    if (day.income > 0) {
                                        amount = `+${formatCurrency(day.income).replace(/[^0-9.]/g, '')}`;
                                        amountColor = 'text-green-600';
                                    } else if (day.expenses > 0) {
                                        amount = `-${formatCurrency(day.expenses).replace(/[^0-9.]/g, '')}`;
                                        amountColor = 'text-red-500';
                                    }

                                    return (
                                        <div
                                            key={idx}
                                            className={`bg-white rounded-xl p-1 w-full aspect-[4/5] flex flex-col items-center justify-center transition-all border ${isToday ? 'border-indigo-600 ring-2 ring-indigo-500/10' : 'border-slate-100'} hover:shadow-md hover:scale-105 cursor-pointer`}
                                        >
                                            <div className={`text-[13px] font-black ${isToday ? 'text-indigo-600' : 'text-slate-900'}`}>{day.dayNumber}</div>
                                            {amount && (
                                                <div className={`text-[10px] font-black mt-1 leading-none ${amountColor} bg-slate-50 px-1 py-0.5 rounded-[3px]`}>{amount}</div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <BudgetStatusModal
                isOpen={showStatusModal}
                onClose={() => setShowStatusModal(false)}
                transactions={transactions}
                selectedMonth={selectedMonth}
                formatCurrency={formatCurrency}
                formatCategoryName={formatCategoryName}
            />
        </motion.div>
    );
};

export default BudgetUnifiedAgenda;
