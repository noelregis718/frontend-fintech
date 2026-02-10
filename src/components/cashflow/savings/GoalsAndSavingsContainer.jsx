import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Card, CardHeader, CardTitle, CardContent } from '../../ui/card';
import { format } from 'date-fns';
import SavingsProgressBar from './SavingsProgressBar';
import CashFlowVelocityChart from './CashFlowVelocityChart';
import { getTransactionAmountAbs, isDebitTransaction, isTransferTransaction, isCreditTransaction } from '../../../utils/transactionClassification';

// Helper to format currency safely
const formatCurrency = (value) => {
    if (value === null || value === undefined || Number.isNaN(Number(value))) return "$0";
    const num = Number(value);
    const sign = num < 0 ? "-" : "";
    return `${sign}$${Math.abs(num).toLocaleString()}`;
};

const GoalsAndSavingsContainer = ({ goals, transactions, forecastData, bills, loading }) => {
    const navigate = useNavigate();

    const savingsDaysData = useMemo(() => {
        if (!transactions || !transactions.length) return { savingsDays: 0, totalDays: 30, percentage: 0 };
        const now = new Date();
        const thirtyDaysAgo = new Date(now);
        thirtyDaysAgo.setDate(now.getDate() - 30);
        thirtyDaysAgo.setHours(0, 0, 0, 0);

        const dailyMap = new Map();
        transactions.forEach((tx) => {
            if (isTransferTransaction(tx)) return;
            const txDate = new Date(tx.date || tx.createdAt || tx.posted_at);
            if (Number.isNaN(txDate.getTime()) || txDate < thirtyDaysAgo) return;
            const dateKey = format(txDate, 'yyyy-MM-dd');
            if (!dailyMap.has(dateKey)) dailyMap.set(dateKey, { income: 0, expenses: 0 });
            const dayData = dailyMap.get(dateKey);
            const amount = getTransactionAmountAbs(tx);
            if (isCreditTransaction(tx)) dayData.income += amount;
            else if (isDebitTransaction(tx)) dayData.expenses += amount;
        });

        let savingsDays = 0;
        dailyMap.forEach((dayData) => {
            if (dayData.income - dayData.expenses > 10) savingsDays++;
        });
        return { savingsDays, totalDays: 30, percentage: Math.round((savingsDays / 30) * 100) };
    }, [transactions]);

    const velocityData = useMemo(() => {
        const now = new Date();
        const data = [];
        const dailyMap = new Map();

        (transactions || []).forEach((tx) => {
            if (isTransferTransaction(tx)) return;
            const txDate = new Date(tx.date || tx.createdAt || tx.posted_at);
            const dateKey = format(txDate, 'yyyy-MM-dd');
            if (!dailyMap.has(dateKey)) dailyMap.set(dateKey, { income: 0, expenses: 0 });
            const dayData = dailyMap.get(dateKey);
            const amount = getTransactionAmountAbs(tx);
            if (isCreditTransaction(tx)) dayData.income += amount;
            else if (isDebitTransaction(tx)) dayData.expenses += amount;
        });

        for (let i = 29; i >= 0; i--) {
            const date = new Date(now);
            date.setDate(date.getDate() - i);
            const dateKey = format(date, 'yyyy-MM-dd');
            const dayData = dailyMap.get(dateKey) || { income: 0, expenses: 0 };
            const net = dayData.income - dayData.expenses;
            data.push({
                dateLabel: format(date, "MMM d"),
                netCashFlow: net,
                amountInK: Math.abs(net) / 1000,
                income: dayData.income,
                expenses: dayData.expenses,
                isToday: i === 0
            });
        }
        return data;
    }, [transactions]);

    const totalNet30Days = useMemo(() => velocityData.reduce((sum, d) => sum + d.netCashFlow, 0), [velocityData]);
    const last30DaysMessage = totalNet30Days >= 0
        ? `Net cash flow: +${formatCurrency(totalNet30Days)} over the last 30 days`
        : `Net cash flow: -${formatCurrency(Math.abs(totalNet30Days))} over the last 30 days`;

    return (
        <motion.div
            whileHover={{ y: -5 }}
            transition={{ duration: 0.3 }}
            className="relative rounded-2xl overflow-hidden min-w-0 h-full hover:shadow-2xl transition-all duration-300 bg-white border border-slate-100 shadow-xl"
        >
            <Card className="relative z-10 bg-transparent border-0 shadow-none h-full">
                <CardHeader className="pb-2 px-6 pt-6">
                    <CardTitle className="text-[18.5px] font-black text-slate-900 tracking-tight">Savings & Goals</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col h-full space-y-6 px-5 pb-2">
                    <SavingsProgressBar {...savingsDaysData} />
                    <div className="flex flex-col flex-1 space-y-4">
                        <div className="flex flex-col gap-0.5 mb-2 px-1">
                            <span className="text-sm font-black text-slate-900 tracking-tight">Cash Flow Velocity</span>
                            <span className="text-sm font-black text-slate-400 tracking-tight">Last 30 days</span>
                        </div>
                        <CashFlowVelocityChart data={velocityData} loading={loading} />
                        <div className="text-sm font-black text-slate-500 tracking-tight mt-2 px-1">{last30DaysMessage}</div>
                        <button
                            onClick={() => navigate('/goals')}
                            className="w-full py-1 px-4 bg-white hover:bg-slate-50 text-slate-900 font-black text-[16px] rounded-2xl transition-all tracking-tight shadow-sm border border-slate-200 active:scale-[0.98] mt-auto mb-0"
                        >
                            Set a Goal
                        </button>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
};

export default GoalsAndSavingsContainer;
