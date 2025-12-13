import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { TrendingDown, Calendar } from 'lucide-react';
import { format, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay, subWeeks } from 'date-fns';

export default function ExpenseMeter({ transactions = [] }) {
  const [weekType, setWeekType] = useState('thisWeek'); // 'thisWeek' or 'lastWeek'
  
  // Get current week or last week (Monday to Sunday)
  const now = new Date();
  const baseDate = weekType === 'lastWeek' ? subWeeks(now, 1) : now;
  const weekStart = startOfWeek(baseDate, { weekStartsOn: 1 }); // Monday
  const weekEnd = endOfWeek(baseDate, { weekStartsOn: 1 }); // Sunday
  const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd });

  // Calculate expenses for each day of the week
  const dailyExpenses = useMemo(() => {
    const expenses = weekDays.map(day => {
      const dayStart = new Date(day);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(day);
      dayEnd.setHours(23, 59, 59, 999);
      
      const dayTransactions = (transactions || []).filter(tx => {
        // Try multiple date fields from Plaid response
        const dateStr = tx.date || tx.createdAt || tx.transaction_date || tx.posted_at || tx.created_at;
        if (!dateStr) return false;
        
        const txDate = new Date(dateStr);
        if (isNaN(txDate.getTime())) return false;
        
        // Check if transaction is within this day (accounting for timezone)
        const txDateOnly = new Date(txDate.getFullYear(), txDate.getMonth(), txDate.getDate());
        const dayDateOnly = new Date(day.getFullYear(), day.getMonth(), day.getDate());
        
        if (txDateOnly.getTime() !== dayDateOnly.getTime()) return false;
        
        // Only count expenses (not income)
        const amount = Number(tx.amount || 0);
        const type = (tx.type || tx.transaction_type || tx.tx_type || '').toLowerCase();
        
        // Determine if it's an expense
        const isExpense = 
          type.includes('expense') || 
          type.includes('debit') || 
          type.includes('payment') ||
          (!type.includes('income') && !type.includes('credit') && amount > 0);
        
        return isExpense;
      });

      const totalExpense = dayTransactions.reduce((sum, tx) => {
        return sum + Math.abs(Number(tx.amount || 0));
      }, 0);

      return {
        day,
        dayName: format(day, 'EEE'), // Mon, Tue, etc.
        dayNumber: format(day, 'd'), // Day number
        amount: totalExpense,
        isToday: weekType === 'thisWeek' && isSameDay(day, now)
      };
    });

    return expenses;
  }, [transactions, weekDays, now, weekType]);

  // Calculate total week expense
  const totalWeekExpense = dailyExpenses.reduce((sum, day) => sum + day.amount, 0);
  
  // Find max expense for scaling the bars
  const maxExpense = Math.max(...dailyExpenses.map(d => d.amount), 1);

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4 }}
      className="h-full"
    >
      <Card className="border border-gray-200 shadow-sm h-full overflow-hidden flex flex-col">
        <CardHeader className="pb-1 pt-2 px-3 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-xs font-semibold text-gray-900 flex items-center gap-1">
                <TrendingDown className="w-3 h-3 text-orange-600" />
                Weekly Spending
              </CardTitle>
            </div>
            <div className="flex gap-0.5 bg-white border border-gray-200 rounded p-0.5">
              <button
                onClick={() => setWeekType('thisWeek')}
                className={`px-1.5 py-0.5 rounded text-[8px] font-medium transition-all ${
                  weekType === 'thisWeek'
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-sm'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                This Week
              </button>
              <button
                onClick={() => setWeekType('lastWeek')}
                className={`px-1.5 py-0.5 rounded text-[8px] font-medium transition-all ${
                  weekType === 'lastWeek'
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-sm'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                Last Week
              </button>
            </div>
          </div>
          <p className="text-[8px] text-gray-600 mt-0.5 flex items-center gap-0.5">
            <Calendar className="w-2 h-2" />
            {format(weekStart, 'MMM d')} - {format(weekEnd, 'MMM d')}
          </p>
        </CardHeader>
        <CardContent className="pt-1 pb-2 px-3 flex-1 overflow-hidden flex flex-col min-h-0">
          {/* Total Week Expense */}
          <div className="mb-1 flex items-center justify-between flex-shrink-0">
            <p className="text-[8px] text-gray-600 font-medium">
              Total Spent {weekType === 'thisWeek' ? 'This Week' : 'Last Week'}:
            </p>
            <p className="text-[10px] font-bold text-gray-900">
              ${totalWeekExpense.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>

          {/* Daily Expenses - Horizontal Bars */}
          <div className="flex items-end justify-between gap-0.5 flex-1 min-h-0 pb-2">
            {dailyExpenses.map((dayData, index) => {
              const barHeight = maxExpense > 0 ? (dayData.amount / maxExpense) * 100 : 0;
              
              return (
                <div key={dayData.dayName + dayData.dayNumber} className="flex flex-col items-center flex-1 h-full justify-end">
                  {/* Bar */}
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${barHeight}%` }}
                    transition={{ duration: 0.5, delay: index * 0.05, ease: 'easeOut' }}
                    className={`w-full rounded-t-sm ${
                      dayData.isToday 
                        ? 'bg-gradient-to-t from-purple-500 to-indigo-600' 
                        : 'bg-gradient-to-t from-orange-400 to-red-500'
                    }`}
                    style={{ minHeight: barHeight > 0 ? '4px' : '0' }}
                  />
                  
                  {/* Day Label */}
                  <div className="mt-1 flex flex-col items-center">
                    <p className={`text-[7px] font-semibold ${
                      dayData.isToday ? 'text-purple-900' : 'text-gray-900'
                    }`}>
                      {dayData.dayName}
                    </p>
                    <p className={`text-[6px] font-medium ${
                      dayData.isToday ? 'text-purple-700' : 'text-gray-600'
                    }`}>
                      ${dayData.amount.toFixed(0)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

