import React, { useState, useMemo } from 'react';
import { format, addMonths, subMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek, isSameMonth, isSameDay, addDays, getDay } from 'date-fns';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent } from '../../ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../ui/dialog';
import { getTransactionAmountAbs, isCreditTransaction, isDebitTransaction } from '../../../utils/transactionClassification';

const CashFlowCalendar = ({ transactions = [] }) => {
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const nextMonth = () => {
        setCurrentMonth(addMonths(currentMonth, 1));
    };

    const prevMonth = () => {
        setCurrentMonth(subMonths(currentMonth, 1));
    };

    const handleDateClick = (date) => {
        setSelectedDate(date);
        setIsModalOpen(true);
    };

    const dailyData = useMemo(() => {
        if (!selectedDate) return { income: 0, expenses: 0, net: 0, list: [] };

        const dayTransactions = transactions.filter(tx => {
            const txDate = new Date(tx.date || tx.createdAt);
            return isSameDay(txDate, selectedDate);
        });

        let income = 0;
        let expenses = 0;
        const list = dayTransactions.map(tx => {
            const amount = getTransactionAmountAbs(tx);
            const isIncome = isCreditTransaction(tx);
            if (isIncome) {
                income += amount;
            } else {
                expenses += amount;
            }
            return {
                name: tx.merchantName || tx.name || tx.description || "Transaction",
                amount: amount,
                isIncome: isIncome
            };
        });

        return {
            income,
            expenses,
            net: income - expenses,
            list
        };
    }, [selectedDate, transactions]);

    const formatCurrency = (value) => {
        const sign = value < 0 ? "-" : "";
        return `${sign}$${Math.abs(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    const renderHeader = () => {
        return (
            <div className="flex items-center justify-between mb-8 px-2">
                <button
                    onClick={prevMonth}
                    className="p-1 hover:bg-slate-50 rounded-full transition-colors text-slate-400 hover:text-slate-600"
                >
                    <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
                </button>
                <h2 className="text-2xl font-black text-[#1e293b] tracking-tight">
                    {format(currentMonth, 'MMMM yyyy')}
                </h2>
                <button
                    onClick={nextMonth}
                    className="p-1 hover:bg-slate-50 rounded-full transition-colors text-slate-400 hover:text-slate-600"
                >
                    <ChevronRight className="w-5 h-5 stroke-[2.5]" />
                </button>
            </div>
        );
    };

    const renderDays = () => {
        const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
        return (
            <div className="grid grid-cols-7 mb-4">
                {days.map((day, index) => (
                    <div key={index} className="text-center text-sm font-bold text-slate-400 uppercase">
                        {day}
                    </div>
                ))}
            </div>
        );
    };

    const renderCells = () => {
        const monthStart = startOfMonth(currentMonth);
        const monthEnd = endOfMonth(monthStart);
        const startDate = startOfWeek(monthStart);
        const endDate = endOfWeek(monthEnd);

        const rows = [];
        let days = [];
        let day = startDate;
        let formattedDate = "";

        while (day <= endDate) {
            for (let i = 0; i < 7; i++) {
                formattedDate = format(day, "d");
                const cloneDay = day;
                const isCurrentMonth = isSameMonth(day, monthStart);
                const isToday = isSameDay(day, new Date());

                days.push(
                    <div
                        key={day.toString()}
                        onClick={() => isCurrentMonth && handleDateClick(cloneDay)}
                        className={`flex items-center justify-center h-12 text-base font-bold transition-all
                            ${!isCurrentMonth ? "text-transparent pointer-events-none" : "text-[#1e293b] hover:bg-slate-50 cursor-pointer rounded-lg"}
                            ${isToday && isCurrentMonth ? "text-orange-500 scale-110" : ""}
                        `}
                    >
                        <span>{formattedDate}</span>
                    </div>
                );
                day = addDays(day, 1);
            }
            rows.push(
                <div className="grid grid-cols-7 gap-y-1" key={day.toString()}>
                    {days}
                </div>
            );
            days = [];
        }
        return <div className="space-y-1">{rows}</div>;
    };

    return (
        <>
            <motion.div
                whileHover={{ y: -5 }}
                transition={{ duration: 0.3 }}
                className="relative rounded-3xl overflow-hidden hover:shadow-2xl transition-all duration-300 bg-white border border-slate-100 shadow-xl"
            >
                <Card className="relative z-10 bg-transparent border-0 shadow-none rounded-3xl">
                    <CardContent className="p-10">
                        {renderHeader()}
                        {renderDays()}
                        {renderCells()}
                    </CardContent>
                </Card>
            </motion.div>

            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogContent className="sm:max-w-[480px] p-0 border-0 overflow-hidden rounded-[32px]">
                    <div className="bg-white p-8">
                        <DialogHeader className="mb-6 flex flex-row items-center justify-between space-y-0 text-center sm:text-start">
                            <DialogTitle className="text-xl font-bold text-slate-900 tracking-tight">
                                Date Details - {selectedDate ? format(selectedDate, 'EEEE, MMMM d, yyyy') : ''}
                            </DialogTitle>
                        </DialogHeader>

                        <div className="space-y-4">
                            {/* Summary row */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-emerald-100/40 border border-emerald-200/50 rounded-xl p-4 transition-all hover:bg-emerald-100/60 shadow-sm">
                                    <div className="text-[10px] font-bold text-emerald-600 mb-1">Income</div>
                                    <div className="text-2xl font-black text-emerald-700 tracking-tight">{formatCurrency(dailyData.income)}</div>
                                </div>
                                <div className="bg-rose-100/40 border border-rose-200/50 rounded-xl p-4 transition-all hover:bg-rose-100/60 shadow-sm">
                                    <div className="text-[10px] font-bold text-rose-600 mb-1">Expenses</div>
                                    <div className="text-2xl font-black text-rose-700 tracking-tight">{formatCurrency(dailyData.expenses)}</div>
                                </div>
                            </div>

                            {/* Net Cash Flow */}
                            <div className="bg-indigo-100/40 border border-indigo-200/50 rounded-xl p-5 transition-all hover:bg-indigo-100/60 shadow-sm">
                                <div className="text-[10px] font-bold text-indigo-600 mb-1">Net Cash Flow</div>
                                <div className={`text-2xl font-black tracking-tight ${dailyData.net >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                                    {formatCurrency(dailyData.net)}
                                </div>
                            </div>

                            {/* Transactions List */}
                            <div className="pt-2">
                                <div className="text-xs font-bold text-slate-400 mb-3 ml-0.5">Transactions</div>
                                <div className="space-y-2 max-h-[170px] overflow-y-auto pr-2 custom-scrollbar">
                                    {dailyData.list.length > 0 ? (
                                        dailyData.list.map((tx, idx) => (
                                            <div key={idx} className="bg-slate-100/50 border border-slate-200/50 rounded-xl p-4 flex flex-col justify-center transition-all hover:bg-slate-100/80 hover:-translate-y-0.5 shadow-sm">
                                                <div className="text-sm font-bold text-slate-800 truncate mb-0.5">{tx.name}</div>
                                                <div className="text-sm font-black text-slate-600 tabular-nums">
                                                    {formatCurrency(tx.amount)}
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="text-center py-8 text-slate-400 font-bold text-xs bg-slate-100/30 rounded-2xl border border-dashed border-slate-300">
                                            No transactions recorded for this day
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
};

export default CashFlowCalendar;
