import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { ChevronLeft, ChevronRight, X, Calendar, DollarSign, RefreshCw, CreditCard, Target, TrendingUp, Receipt } from 'lucide-react';
import { CashFlowService } from '../../services/api/cashFlowService';
import { useBills } from '../../hooks/useBills';
import { useGoals } from '../../hooks/useGoals';
import { useTransactions } from '../../hooks/useTransactions';
import { useFinancialData } from '../../hooks/useFinancialData';
import { useAuth } from '../../services/auth/AuthContext';

export default function CalendarPopup({ isOpen, onClose, currentBalance = 0 }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [forecastData, setForecastData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedDay, setSelectedDay] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  
  // Real data hooks (same pattern as Split Engine)
  const { isAuthenticated } = useAuth();
  const { bills: directBills, loading: directBillsLoading } = useBills({}, isAuthenticated);
  const { data: billsDataRaw, loading: billsLoading } = useBills({}, isAuthenticated);
  const { goals, loading: goalsLoading } = useGoals({}, isAuthenticated);
  const { transactions, loading: transactionsLoading } = useTransactions({ limit: 200 }, isAuthenticated);
  const { 
    financialSummary, 
    analytics: realAnalytics, 
    goals: financialGoals, 
    bills: financialBills,
    derivedData,
    loading: financialLoading 
  } = useFinancialData({ isAuthenticated });

  // Combine and normalize all data sources (same as Split Engine)
  const allBills = useMemo(() => {
    const combined = [];
    
    // Add bills from direct useBills hook (primary source)
    if (Array.isArray(directBills)) {
      console.log('🔍 CalendarPopup: directBills from useBills:', directBills);
      combined.push(...directBills);
    }
    
    // Add bills from secondary useBills hook
    if (billsDataRaw) {
      console.log('🔍 CalendarPopup: billsDataRaw:', billsDataRaw);
      if (Array.isArray(billsDataRaw)) combined.push(...billsDataRaw);
      else if (Array.isArray(billsDataRaw?.bills)) combined.push(...billsDataRaw.bills);
      else if (Array.isArray(billsDataRaw?.data)) combined.push(...billsDataRaw.data);
      else if (Array.isArray(billsDataRaw?.results)) combined.push(...billsDataRaw.results);
    }
    
    // Add bills from financial data
    if (Array.isArray(financialBills)) {
      console.log('🔍 CalendarPopup: financialBills:', financialBills);
      combined.push(...financialBills);
    }
    
    // Remove duplicates based on id
    const unique = combined.filter((bill, index, self) => 
      index === self.findIndex(b => b.id === bill.id)
    );
    
    console.log('🔍 CalendarPopup: Final allBills array:', unique.length, 'bills:', unique);
    return unique;
  }, [directBills, billsDataRaw, financialBills]);

  const allGoals = useMemo(() => {
    const combined = [
      ...(Array.isArray(goals) ? goals : []),
      ...(Array.isArray(financialGoals) ? financialGoals : [])
    ];
    // Remove duplicates based on id
    const unique = combined.filter((goal, index, self) => 
      index === self.findIndex(g => g.id === goal.id)
    );
    return unique;
  }, [goals, financialGoals]);

  const allTransactions = useMemo(() => {
    return Array.isArray(transactions) ? transactions : [];
  }, [transactions]);

  // Fetch forecast data when popup opens
  useEffect(() => {
    if (isOpen) {
      fetchForecastData();
    }
  }, [isOpen, currentDate]);

  const fetchForecastData = async () => {
    setLoading(true);
    try {
      console.log('🚀 CalendarPopup: Fetching live forecast data for month:', currentDate.getMonth() + 1, currentDate.getFullYear());
      
      // Fetch daily forecast data for the current month
      const response = await CashFlowService.getForecast({
        forecastPeriod: 'daily',
        period: 'monthly',
        startDate: new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).toISOString().split('T')[0],
        endDate: new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).toISOString().split('T')[0],
        includeIncomePrediction: true,
        includeExpensePrediction: true,
        includeRunwayDays: true
      });
      
      console.log('✅ CalendarPopup: Live forecast response:', response.data);
      setForecastData(response.data);
      setLastUpdated(new Date());
    } catch (error) {
      console.error('❌ CalendarPopup: Error fetching live forecast data:', error);
      // Set fallback data with current balance
      setForecastData({
        forecast: [],
        currentBalance: currentBalance,
        predictedBalance: currentBalance
      });
      setLastUpdated(new Date());
    } finally {
      setLoading(false);
    }
  };

  const navigateMonth = (direction) => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(prev.getMonth() + direction);
      return newDate;
    });
  };

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    
    // Add all days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(day);
    }
    
    return days;
  };

  const getBalanceForDay = (day) => {
    const targetDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    
    // Get base balance from real data
    const baseBalance = financialSummary?.currentBalance || 
                      derivedData?.currentBalance || 
                      currentBalance || 0;
    
    // Calculate what happens on this specific day
    let dayTotal = 0;
    
    // 1. Income calculations (only on paydays)
    const monthlyIncome = financialSummary?.totalIncome || 
                         derivedData?.monthlyIncome || 
                         realAnalytics?.monthlyIncome || 0;
    
    if (day === 1 || day === 15) {
      dayTotal += monthlyIncome / 2; // Bi-weekly income
    }
    
    // 2. Bills due on this day
    const billsForDay = allBills.filter(bill => {
      const dueDate = new Date(bill.due_date || bill.dueDate || targetDate);
      return dueDate.getDate() === day && 
             dueDate.getMonth() === currentDate.getMonth() && 
             dueDate.getFullYear() === currentDate.getFullYear();
    });
    
    const billsAmount = billsForDay.reduce((sum, bill) => {
      const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
      return sum + amount;
    }, 0);
    
    dayTotal -= billsAmount;
    
    // 3. Transactions for this day
    const transactionsForDay = allTransactions.filter(transaction => {
      const txDate = new Date(transaction.date || transaction.createdAt);
      return txDate.getDate() === day && 
             txDate.getMonth() === currentDate.getMonth() && 
             txDate.getFullYear() === currentDate.getFullYear();
    });
    
    const transactionsAmount = transactionsForDay.reduce((sum, tx) => {
      return sum + Math.abs(Number(tx.amount || 0));
    }, 0);
    
    dayTotal -= transactionsAmount;
    
    // 4. Goals contributions - show monthly contributions on 1st day
    const goalsForDay = allGoals.filter(goal => {
      // Show all goals on 1st day, or specific contribution days
      const contributionDay = goal.contribution_day || goal.contributionDay || 1;
      return contributionDay === day || day === 1;
    });
    
    const goalsAmount = goalsForDay.reduce((sum, goal) => {
      // Use the monthly_contribution field directly
      const amount = goal.monthly_contribution || 0;
      console.log('🎯 Goal contribution for', goal.title || goal.name, ':', amount);
      return sum + amount;
    }, 0);
    
    console.log('💰 Total goals amount for day', day, ':', goalsAmount);
    dayTotal -= goalsAmount;
    
    // 5. Add upcoming bills for the month (show on 1st day if no specific due date)
    if (day === 1) {
      const upcomingBills = allBills.filter(bill => {
        const dueDate = new Date(bill.due_date || bill.dueDate);
        return dueDate.getMonth() === currentDate.getMonth() && 
               dueDate.getFullYear() === currentDate.getFullYear();
      });
      
      const upcomingBillsAmount = upcomingBills.reduce((sum, bill) => {
        const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
        return sum + amount;
      }, 0);
      
      dayTotal -= upcomingBillsAmount;
    }
    
    // Return the net change for this day (not running balance)
    return dayTotal;
  };

  // Debug function to log real data
  const debugRealData = () => {
    console.log('🔍 CalendarPopup Debug - Real Data:');
    console.log('📊 Financial Summary:', financialSummary);
    console.log('💰 Derived Data:', derivedData);
    console.log('📈 Analytics:', realAnalytics);
    console.log('💳 Bills:', allBills);
    console.log('🎯 Goals:', allGoals);
    console.log('💸 Transactions:', allTransactions);
  };

  // Call debug function when component mounts
  React.useEffect(() => {
    if (isOpen) {
      debugRealData();
    }
  }, [isOpen, allBills, allGoals, allTransactions, financialSummary]);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const days = getDaysInMonth(currentDate);
  const today = new Date();
  const isCurrentMonth = currentDate.getMonth() === today.getMonth() && 
                        currentDate.getFullYear() === today.getFullYear();

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[95vh] overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Calendar className="w-12 h-12 text-indigo-600" />
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                      {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
                    </h2>
                    <p className="text-sm text-gray-600">
                      Your live financial forecast. Click any day for details.
                    </p>
                    {lastUpdated && (
                      <p className="text-xs text-gray-500 mt-1">
                        Last updated: {lastUpdated.toLocaleTimeString()}
                      </p>
                    )}
                    
                    {/* Real Data Summary */}
                    <div className="mt-3 flex flex-wrap gap-4 text-xs">
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                        <span className="text-gray-600">{allBills.length} bills</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span className="text-gray-600">{allGoals.length} goals</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <span className="text-gray-600">{allTransactions.length} transactions</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={fetchForecastData}
                    disabled={loading}
                    className="p-2"
                    title="Refresh live data"
                  >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigateMonth(-1)}
                    className="p-2"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigateMonth(1)}
                    className="p-2"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={onClose}
                    className="p-2 ml-2"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Calendar Content */}
            <div className="p-6 flex-1 overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Day Headers */}
                  <div className="grid grid-cols-7 gap-1 mb-2">
                    {dayNames.map(day => (
                      <div key={day} className="p-2 text-center text-sm font-medium text-gray-500">
                        {day}
                      </div>
                    ))}
                  </div>

                  {/* Calendar Grid */}
                  <div className="grid grid-cols-7 gap-1 mb-6 min-h-[400px]">
                    {days.map((day, index) => {
                      if (!day) {
                        return <div key={index} className="h-20" />;
                      }

                      const balance = getBalanceForDay(day);
                      const isToday = isCurrentMonth && day === today.getDate();
                      const isSelected = selectedDay === day;
                      
                      return (
                        <motion.div
                          key={day}
                          className={`relative h-20 p-2 rounded-lg border-2 cursor-pointer transition-all duration-200 hover:shadow-md ${
                            isToday 
                              ? 'border-indigo-500 bg-indigo-50' 
                              : isSelected 
                                ? 'border-purple-500 bg-purple-50' 
                                : 'border-gray-200 hover:border-gray-300'
                          }`}
                          onClick={() => setSelectedDay(selectedDay === day ? null : day)}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                        >
                          <div className="flex flex-col h-full">
                            <div className={`text-sm font-medium ${
                              isToday ? 'text-indigo-700' : 'text-gray-900'
                            }`}>
                              {day}
                            </div>
                            <div className="flex-1 flex items-end">
                              <div className="text-xs text-gray-600 font-medium">
                                {(() => {
                                  const dayTotal = getBalanceForDay(day);
                                  
                                  // Show $0 if no activity
                                  if (dayTotal === 0) {
                                    return '$0.00';
                                  }
                                  
                                  // Show positive amounts with + sign
                                  if (dayTotal > 0) {
                                    return `+${formatCurrency(dayTotal)}`;
                                  }
                                  
                                  // Show negative amounts with - sign
                                  return formatCurrency(dayTotal);
                                })()}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>

                  {/* Selected Day Details */}
                  {selectedDay && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-6 p-6 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg border border-indigo-200"
                    >
                      <div className="flex items-center gap-2 mb-4">
                        <DollarSign className="w-5 h-5 text-indigo-600" />
                        <h3 className="text-lg font-semibold text-gray-900">
                          {monthNames[currentDate.getMonth()]} {selectedDay}, {currentDate.getFullYear()}
                        </h3>
                      </div>
                      
                      <div className="text-3xl font-bold text-indigo-600 mb-4">
                        {(() => {
                          const dayTotal = getBalanceForDay(selectedDay);
                          if (dayTotal === 0) {
                            return '$0.00';
                          } else if (dayTotal > 0) {
                            return `+${formatCurrency(dayTotal)}`;
                          } else {
                            return formatCurrency(dayTotal);
                          }
                        })()}
                      </div>
                      
                      {/* Financial Breakdown */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Bills for this day */}
                        {(() => {
                          const targetDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), selectedDay);
                          const billsForDay = allBills.filter(bill => {
                            const dueDate = new Date(bill.due_date || bill.dueDate || bill.nextDueDate || targetDate);
                            return dueDate.getDate() === selectedDay && 
                                   dueDate.getMonth() === currentDate.getMonth() && 
                                   dueDate.getFullYear() === currentDate.getFullYear();
                          });
                          
                          return billsForDay.length > 0 ? (
                            <div className="bg-white p-4 rounded-lg border border-red-200">
                              <div className="flex items-center gap-2 mb-3">
                                <CreditCard className="w-4 h-4 text-red-500" />
                                <h4 className="font-semibold text-gray-900">Bills Due ({billsForDay.length})</h4>
                              </div>
                              <div className="space-y-3">
                                {billsForDay.map((bill, index) => {
                                  const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
                                  const isPaid = bill.is_paid || bill.isPaid || bill.status === 'paid';
                                  
                                  return (
                                    <div key={bill.id || index} className={`p-2 rounded border-l-4 ${
                                      isPaid ? 'border-l-green-400 bg-green-50' : 'border-l-red-400 bg-red-50'
                                    }`}>
                                      <div className="flex justify-between items-start">
                                        <div className="flex-1">
                                          <div className="flex items-center gap-2">
                                            <span className="font-medium text-gray-900">
                                              {bill.name || bill.vendor || 'Bill'}
                                            </span>
                                            {isPaid && (
                                              <span className="px-1.5 py-0.5 text-xs bg-green-100 text-green-700 rounded">
                                                Paid
                                              </span>
                                            )}
                                            {bill.autopay_enabled && (
                                              <span className="px-1.5 py-0.5 text-xs bg-blue-100 text-blue-700 rounded">
                                                Auto
                                              </span>
                                            )}
                                          </div>
                                          <div className="text-xs text-gray-600 mt-1">
                                            {bill.category || 'Other'} • {bill.frequency || 'Monthly'}
                                          </div>
                                          {bill.vendor && bill.vendor !== bill.name && (
                                            <div className="text-xs text-gray-500">
                                              {bill.vendor}
                                            </div>
                                          )}
                                        </div>
                                        <div className="text-right">
                                          <div className={`font-semibold ${isPaid ? 'text-green-600' : 'text-red-600'}`}>
                                            -{formatCurrency(amount)}
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                                <div className="border-t pt-2 mt-2">
                                  <div className="flex justify-between items-center text-sm font-semibold">
                                    <span className="text-gray-900">Total Bills Due:</span>
                                    <span className="text-red-600">
                                      -{formatCurrency(billsForDay.reduce((sum, bill) => {
                                        const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
                                        return sum + amount;
                                      }, 0))}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ) : null;
                        })()}
                        
                        {/* Transactions for this day */}
                        {(() => {
                          const transactionsForDay = allTransactions.filter(transaction => {
                            const txDate = new Date(transaction.date || transaction.createdAt || transaction.transaction_date);
                            return txDate.getDate() === selectedDay && 
                                   txDate.getMonth() === currentDate.getMonth() && 
                                   txDate.getFullYear() === currentDate.getFullYear();
                          });
                          
                          return transactionsForDay.length > 0 ? (
                            <div className="bg-white p-4 rounded-lg border border-blue-200">
                              <div className="flex items-center gap-2 mb-3">
                                <Receipt className="w-4 h-4 text-blue-500" />
                                <h4 className="font-semibold text-gray-900">Transactions ({transactionsForDay.length})</h4>
                              </div>
                              <div className="space-y-2 max-h-48 overflow-y-auto">
                                {transactionsForDay.slice(0, 5).map((tx, index) => {
                                  const amount = Math.abs(Number(tx.amount || 0));
                                  const isIncome = (tx.amount || 0) > 0;
                                  const category = tx.category || tx.category_name || tx.subcategory || 'Other';
                                  
                                  return (
                                    <div key={tx.id || index} className={`p-2 rounded border-l-4 ${
                                      isIncome ? 'border-l-green-400 bg-green-50' : 'border-l-blue-400 bg-blue-50'
                                    }`}>
                                      <div className="flex justify-between items-start">
                                        <div className="flex-1">
                                          <div className="font-medium text-gray-900 text-sm">
                                            {tx.merchant || tx.name || tx.description || 'Transaction'}
                                          </div>
                                          <div className="text-xs text-gray-600 mt-1">
                                            {category}
                                            {tx.account_name && ` • ${tx.account_name}`}
                                          </div>
                                          {tx.location && (
                                            <div className="text-xs text-gray-500">
                                              📍 {tx.location}
                                            </div>
                                          )}
                                        </div>
                                        <div className="text-right">
                                          <div className={`font-semibold text-sm ${
                                            isIncome ? 'text-green-600' : 'text-blue-600'
                                          }`}>
                                            {isIncome ? '+' : '-'}{formatCurrency(amount)}
                                          </div>
                                          <div className="text-xs text-gray-500">
                                            {new Date(tx.date || tx.createdAt || tx.transaction_date).toLocaleTimeString('en-US', {
                                              hour: '2-digit',
                                              minute: '2-digit'
                                            })}
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                                {transactionsForDay.length > 5 && (
                                  <div className="text-center py-2">
                                    <div className="text-xs text-gray-500">
                                      +{transactionsForDay.length - 5} more transactions
                                    </div>
                                  </div>
                                )}
                                <div className="border-t pt-2 mt-2">
                                  <div className="flex justify-between items-center text-sm font-semibold">
                                    <span className="text-gray-900">Net Transactions:</span>
                                    <span className={`${
                                      transactionsForDay.reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0) >= 0 
                                        ? 'text-green-600' : 'text-blue-600'
                                    }`}>
                                      {(() => {
                                        const net = transactionsForDay.reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
                                        return net >= 0 ? `+${formatCurrency(net)}` : formatCurrency(net);
                                      })()}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ) : null;
                        })()}
                        
                        {/* Goals for this day */}
                        {(() => {
                          const goalsForDay = allGoals.filter(goal => {
                            const contributionDay = goal.contribution_day || goal.contributionDay || 1;
                            return contributionDay === selectedDay || selectedDay === 1;
                          });
                          
                          return goalsForDay.length > 0 ? (
                            <div className="bg-white p-4 rounded-lg border border-green-200">
                              <div className="flex items-center gap-2 mb-3">
                                <Target className="w-4 h-4 text-green-500" />
                                <h4 className="font-semibold text-gray-900">Goal Contributions ({goalsForDay.length})</h4>
                              </div>
                              <div className="space-y-3">
                                {goalsForDay.map((goal, index) => {
                                  const monthlyContribution = goal.monthly_contribution || goal.monthlyContribution || 0;
                                  const targetAmount = goal.target_amount || goal.targetAmount || 0;
                                  const currentAmount = goal.current_amount || goal.currentAmount || 0;
                                  const progress = targetAmount > 0 ? (currentAmount / targetAmount) * 100 : 0;
                                  const category = goal.category || 'general';
                                  
                                  return (
                                    <div key={goal.id || index} className="p-2 rounded border-l-4 border-l-green-400 bg-green-50">
                                      <div className="flex justify-between items-start">
                                        <div className="flex-1">
                                          <div className="flex items-center gap-2">
                                            <span className="font-medium text-gray-900 text-sm">
                                              {goal.title || goal.name || 'Goal'}
                                            </span>
                                            <span className={`px-1.5 py-0.5 text-xs rounded ${
                                              goal.priority === 'high' ? 'bg-red-100 text-red-700' :
                                              goal.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                                              'bg-gray-100 text-gray-700'
                                            }`}>
                                              {goal.priority || 'Low'}
                                            </span>
                                          </div>
                                          <div className="text-xs text-gray-600 mt-1">
                                            {category.charAt(0).toUpperCase() + category.slice(1)} • {Math.round(progress)}% Complete
                                          </div>
                                          <div className="text-xs text-gray-500">
                                            ${currentAmount?.toLocaleString()} / ${targetAmount?.toLocaleString()}
                                          </div>
                                          {goal.target_date && (
                                            <div className="text-xs text-gray-500">
                                              Target: {new Date(goal.target_date).toLocaleDateString()}
                                            </div>
                                          )}
                                        </div>
                                        <div className="text-right">
                                          <div className="font-semibold text-green-600 text-sm">
                                            -{formatCurrency(monthlyContribution)}
                                          </div>
                                          <div className="text-xs text-gray-500">
                                            Monthly
                                          </div>
                                        </div>
                                      </div>
                                      {/* Progress bar */}
                                      <div className="mt-2">
                                        <div className="w-full bg-gray-200 rounded-full h-1.5">
                                          <div 
                                            className="bg-green-500 h-1.5 rounded-full transition-all duration-300"
                                            style={{ width: `${Math.min(100, progress)}%` }}
                                          ></div>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                                <div className="border-t pt-2 mt-2">
                                  <div className="flex justify-between items-center text-sm font-semibold">
                                    <span className="text-gray-900">Total Goal Contributions:</span>
                                    <span className="text-green-600">
                                      -{formatCurrency(goalsForDay.reduce((sum, goal) => sum + (goal.monthly_contribution || goal.monthlyContribution || 0), 0))}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ) : null;
                        })()}
                        
                        {/* Income for this day */}
                        {(() => {
                          const monthlyIncome = financialSummary?.totalIncome || 
                                              derivedData?.monthlyIncome || 
                                              realAnalytics?.monthlyIncome || 0;
                          
                          const incomeForDay = [];
                          
                          // Add bi-weekly income on 1st and 15th
                          if (selectedDay === 1 || selectedDay === 15) {
                            incomeForDay.push({
                              id: `income-${selectedDay}`,
                              name: selectedDay === 1 ? 'Monthly Salary (1st half)' : 'Monthly Salary (2nd half)',
                              amount: monthlyIncome / 2,
                              type: 'salary',
                              description: 'Regular paycheck'
                            });
                          }
                          
                          // Add any income transactions for this day
                          const incomeTransactions = allTransactions.filter(tx => {
                            const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
                            return txDate.getDate() === selectedDay && 
                                   txDate.getMonth() === currentDate.getMonth() && 
                                   txDate.getFullYear() === currentDate.getFullYear() &&
                                   (Number(tx.amount) || 0) > 0;
                          });
                          
                          incomeTransactions.forEach(tx => {
                            incomeForDay.push({
                              id: tx.id,
                              name: tx.merchant || tx.name || tx.description || 'Income',
                              amount: Number(tx.amount) || 0,
                              type: 'transaction',
                              description: tx.category || 'Income transaction'
                            });
                          });
                          
                          return incomeForDay.length > 0 ? (
                            <div className="bg-white p-4 rounded-lg border border-green-200">
                              <div className="flex items-center gap-2 mb-3">
                                <TrendingUp className="w-4 h-4 text-green-500" />
                                <h4 className="font-semibold text-gray-900">Income ({incomeForDay.length})</h4>
                              </div>
                              <div className="space-y-2">
                                {incomeForDay.map((income, index) => (
                                  <div key={income.id || index} className="p-2 rounded border-l-4 border-l-green-400 bg-green-50">
                                    <div className="flex justify-between items-start">
                                      <div className="flex-1">
                                        <div className="flex items-center gap-2">
                                          <span className="font-medium text-gray-900 text-sm">
                                            {income.name}
                                          </span>
                                          <span className={`px-1.5 py-0.5 text-xs rounded ${
                                            income.type === 'salary' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'
                                          }`}>
                                            {income.type === 'salary' ? 'Salary' : 'Other'}
                                          </span>
                                        </div>
                                        <div className="text-xs text-gray-600 mt-1">
                                          {income.description}
                                        </div>
                                      </div>
                                      <div className="text-right">
                                        <div className="font-semibold text-green-600 text-sm">
                                          +{formatCurrency(income.amount)}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                                <div className="border-t pt-2 mt-2">
                                  <div className="flex justify-between items-center text-sm font-semibold">
                                    <span className="text-gray-900">Total Income:</span>
                                    <span className="text-green-600">
                                      +{formatCurrency(incomeForDay.reduce((sum, income) => sum + income.amount, 0))}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ) : null;
                        })()}
                        
                        {/* Upcoming Bills for the month */}
                        {(() => {
                          const upcomingBills = allBills.filter(bill => {
                            const dueDate = new Date(bill.due_date || bill.dueDate);
                            return dueDate.getMonth() === currentDate.getMonth() && 
                                   dueDate.getFullYear() === currentDate.getFullYear();
                          });
                          
                          return upcomingBills.length > 0 ? (
                            <div className="bg-white p-4 rounded-lg border">
                              <div className="flex items-center gap-2 mb-3">
                                <CreditCard className="w-4 h-4 text-red-500" />
                                <h4 className="font-semibold text-gray-900">Upcoming Bills This Month</h4>
                              </div>
                              <div className="space-y-2">
                                {upcomingBills.map((bill, index) => (
                                  <div key={index} className="flex justify-between items-center text-sm">
                                    <span className="text-gray-700">{bill.name || bill.vendor || 'Bill'}</span>
                                    <span className="font-medium text-red-600">
                                      -{formatCurrency(bill.amount || 0)}
                                    </span>
                                  </div>
                                ))}
                                <div className="border-t pt-2 mt-2">
                                  <div className="flex justify-between items-center text-sm font-semibold">
                                    <span className="text-gray-900">Total Bills:</span>
                                    <span className="text-red-600">
                                      -{formatCurrency(upcomingBills.reduce((sum, bill) => sum + (bill.amount || 0), 0))}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ) : null;
                        })()}
                        
                        {/* Income for this day */}
                        {(() => {
                          const isPayday = selectedDay === 1 || selectedDay === 15;
                          const monthlyIncome = financialSummary?.totalIncome || 
                                             derivedData?.monthlyIncome || 
                                             realAnalytics?.monthlyIncome || 0;
                          
                          return isPayday && monthlyIncome > 0 ? (
                            <div className="bg-white p-4 rounded-lg border">
                              <div className="flex items-center gap-2 mb-3">
                                <TrendingUp className="w-4 h-4 text-green-500" />
                                <h4 className="font-semibold text-gray-900">Income</h4>
                              </div>
                              <div className="text-sm">
                                <div className="flex justify-between items-center">
                                  <span className="text-gray-700">Payday</span>
                                  <span className="font-medium text-green-600">
                                    +{formatCurrency(monthlyIncome / 2)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          ) : null;
                        })()}
                      </div>
                    </motion.div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
