import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Receipt } from 'lucide-react';
import { useFinancialDataContext } from '../../contexts/FinancialDataContext';
import { useBills } from '../../hooks/useBills';
import { useGoals } from '../../hooks/useGoals';
import { useAuth } from '../../services/auth/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';

const InlineCalendar = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState(null);
  const [selectedDayEvents, setSelectedDayEvents] = useState([]);
  const { isAuthenticated } = useAuth();
  
  const { transactions: contextTransactions = [], receipts: contextReceipts = [] } = useFinancialDataContext();
  const { bills: directBills = [] } = useBills({}, isAuthenticated);

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Get days in current month
  const daysInMonth = useMemo(() => {
    return new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  }, [currentDate]);

  // Get first day of month (0 = Sunday)
  const firstDayOfMonth = useMemo(() => {
    return new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();
  }, [currentDate]);

  // Calculate events for each day
  const dayEvents = useMemo(() => {
    const events = {};
    
    for (let day = 1; day <= daysInMonth; day++) {
      events[day] = { income: 0, expenses: 0, receipts: 0, transactions: [] };
    }

    // Add transactions (income = green, debit/expense = red)
    (contextTransactions || []).forEach(tx => {
      const txDate = new Date(tx.date || tx.createdAt || tx.posted_at);
      if (txDate.getMonth() === currentDate.getMonth() && txDate.getFullYear() === currentDate.getFullYear()) {
        const day = txDate.getDate();
        const amount = Math.abs(Number(tx.amount || 0));
        const type = String(tx.type || tx.transaction_type || '').toLowerCase();
        const isCredit = type === 'credit' || type === 'income' || type === 'deposit' || type === 'refund';
        
        if (isCredit) {
          events[day].income += amount;
        } else {
          events[day].expenses += amount;
        }
        
        events[day].transactions.push({
          type: isCredit ? 'income' : 'expense',
          amount,
          label: tx.description || tx.merchant || 'Transaction'
        });
      }
    });

    // Add receipts (blue)
    (contextReceipts || []).forEach(r => {
      const rDate = new Date(r.date || r.uploadDate || r.createdAt);
      if (rDate.getMonth() === currentDate.getMonth() && rDate.getFullYear() === currentDate.getFullYear()) {
        const day = rDate.getDate();
        const amount = typeof r.amount === 'string' ? parseFloat(r.amount) : (r.amount || 0);
        if (amount) {
          events[day].receipts += 1;
          events[day].transactions.push({
            type: 'receipt',
            amount,
            label: r.vendorName || r.merchant || 'Receipt'
          });
        }
      }
    });

    // Add bills (for upcoming dates)
    (directBills || []).forEach(bill => {
      const billDate = new Date(bill.dueDate || bill.due_date);
      if (billDate.getMonth() === currentDate.getMonth() && billDate.getFullYear() === currentDate.getFullYear()) {
        const day = billDate.getDate();
        const amount = Math.abs(Number(bill.amount || bill.billAmount || 0));
        events[day].expenses += amount;
        events[day].transactions.push({
          type: 'bill',
          amount,
          label: bill.billName || bill.name || 'Bill'
        });
      }
    });

    return events;
  }, [currentDate, contextTransactions, contextReceipts, directBills, daysInMonth]);

  // Handle day click
  const handleDayClick = (day) => {
    setSelectedDay(day);
    setSelectedDayEvents(dayEvents[day] || []);
  };

  // Navigate months
  const goToPreviousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    setSelectedDay(null);
  };

  const goToNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    setSelectedDay(null);
  };

  // Create calendar grid
  const calendarDays = [];
  
  // Add empty cells for days before the first day of month
  for (let i = 0; i < firstDayOfMonth; i++) {
    calendarDays.push(null);
  }
  
  // Add days of the month
  for (let day = 1; day <= daysInMonth; day++) {
    calendarDays.push(day);
  }

  const isToday = (day) => {
    const today = new Date();
    return (
      day === today.getDate() &&
      currentDate.getMonth() === today.getMonth() &&
      currentDate.getFullYear() === today.getFullYear()
    );
  };

  return (
    <div className="flex flex-col gap-2 w-full">
      {/* Calendar */}
      <div className="border border-purple-100 rounded-xl p-2 bg-gradient-to-br from-purple-50/30 to-white">
        {/* Header */}
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-bold text-slate-800">
            {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
          </h3>
          <div className="flex gap-1">
            <button
              onClick={goToPreviousMonth}
              className="p-0.5 hover:bg-white rounded-lg transition"
              title="Previous month"
            >
              <ChevronLeft className="w-3 h-3 text-slate-600" />
            </button>
            <button
              onClick={goToNextMonth}
              className="p-0.5 hover:bg-white rounded-lg transition"
              title="Next month"
            >
              <ChevronRight className="w-3 h-3 text-slate-600" />
            </button>
          </div>
        </div>

        {/* Weekday headers */}
        <div className="grid grid-cols-7 gap-0.5 mb-1">
          {dayNames.map(day => (
            <div key={day} className="text-center text-[8px] font-semibold text-slate-500 py-0.5">
              {day[0]}
            </div>
          ))}
        </div>

        {/* Calendar days */}
        <div className="grid grid-cols-7 gap-0.5">
          {calendarDays.map((day, index) => {
            if (day === null) {
              return <div key={`empty-${index}`} className="aspect-square" />;
            }

            const events = dayEvents[day];
            const hasIncome = events.income > 0;
            const hasExpenses = events.expenses > 0;
            const hasReceipts = events.receipts > 0;
            const isSelected = selectedDay === day;
            const isTodayDate = isToday(day);

            return (
              <button
                key={day}
                onClick={() => handleDayClick(day)}
                className={`aspect-square rounded-md p-0.5 transition-all text-center text-[10px] font-medium relative
                  ${isSelected 
                    ? 'ring-1.5 ring-purple-500 bg-purple-100' 
                    : isTodayDate 
                    ? 'ring-1.5 ring-indigo-400 bg-indigo-50' 
                    : 'hover:bg-purple-50 bg-white border border-purple-50'
                  }
                `}
              >
                <span className={`text-[9px] font-bold block leading-none ${isTodayDate ? 'text-indigo-700' : 'text-slate-700'}`}>
                  {day}
                </span>
                
                {/* Event indicators */}
                <div className="flex justify-center gap-0.5 mt-0.5">
                  {hasExpenses && (
                    <span
                      className="inline-block w-1 h-1 rounded-full bg-red-500"
                      title={`Expenses: $${events.expenses.toFixed(0)}`}
                    />
                  )}
                  {hasIncome && (
                    <span
                      className="inline-block w-1 h-1 rounded-full bg-green-500"
                      title={`Income: $${events.income.toFixed(0)}`}
                    />
                  )}
                  {hasReceipts && (
                    <span
                      className="inline-block w-1 h-1 rounded-full bg-blue-500"
                      title={`Receipts: ${events.receipts}`}
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center gap-2 mt-2 pt-2 border-t border-purple-100 text-[8px]">
          <div className="flex items-center gap-0.5">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-green-500" />
            <span className="text-slate-600">Income</span>
          </div>
          <div className="flex items-center gap-0.5">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500" />
            <span className="text-slate-600">Exp</span>
          </div>
          <div className="flex items-center gap-0.5">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-blue-500" />
            <span className="text-slate-600">Receipt</span>
          </div>
        </div>
      </div>

      {/* Selected Day Details */}
      <AnimatePresence>
        {selectedDay !== null && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="border border-purple-100 rounded-xl p-2 bg-gradient-to-br from-slate-50 to-white"
          >
            <h4 className="text-[10px] font-bold text-slate-800 mb-2">
              {monthNames[currentDate.getMonth()]} {selectedDay}
            </h4>

            {selectedDayEvents.income > 0 && (
              <div className="mb-1 flex items-center justify-between text-[9px]">
                <span className="text-slate-600">Income</span>
                <span className="font-bold text-green-600">${selectedDayEvents.income.toFixed(2)}</span>
              </div>
            )}

            {selectedDayEvents.expenses > 0 && (
              <div className="mb-1 flex items-center justify-between text-[9px]">
                <span className="text-slate-600">Expenses</span>
                <span className="font-bold text-red-600">${selectedDayEvents.expenses.toFixed(2)}</span>
              </div>
            )}

            {selectedDayEvents.receipts > 0 && (
              <div className="flex items-center justify-between text-[9px]">
                <span className="text-slate-600">Receipts</span>
                <span className="font-bold text-blue-600">{selectedDayEvents.receipts}</span>
              </div>
            )}

            {selectedDayEvents.income === 0 && selectedDayEvents.expenses === 0 && selectedDayEvents.receipts === 0 && (
              <p className="text-[8px] text-slate-500">No transactions</p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default InlineCalendar;

