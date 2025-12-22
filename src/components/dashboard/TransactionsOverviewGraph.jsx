import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { format } from 'date-fns';
import {
  getTransactionAmountAbs,
  isCreditTransaction,
  isDebitTransaction,
  isTransferTransaction
} from '../../utils/transactionClassification';
import {
  getDateRangeForPeriod,
  getWeekStart,
  getMonthStart,
  startOfDay,
  addDays
} from '../../utils/dateRanges';

export default function TransactionsOverviewGraph({ 
  transactions = [], 
  timePeriod = 'month' 
}) {
  const [activeTab, setActiveTab] = useState('all');

  // Generate chart data based on timePeriod
  // week = current week (Sunday to today)
  // month = current calendar month (1st to today)
  // year = rolling 365 days (monthly buckets)
  const chartData = useMemo(() => {
    const now = new Date();
    const txList = transactions || [];

    const buildPoint = (rangeStart, rangeEndExclusive, label) => {
      const bucketTransactions = txList.filter(tx => {
        const txDate = new Date(tx.date || tx.createdAt);
        return txDate >= rangeStart && txDate < rangeEndExclusive;
      });

      const earnings = bucketTransactions.reduce((sum, tx) => {
        if (isTransferTransaction(tx)) return sum;
        return isCreditTransaction(tx) ? sum + getTransactionAmountAbs(tx) : sum;
      }, 0);

      const spending = bucketTransactions.reduce((sum, tx) => {
        if (isTransferTransaction(tx)) return sum;
        const merchantName = String(tx.merchantName || tx.name || '').toLowerCase();
        const isReceipt = Boolean(tx.isReceipt) || merchantName.includes('receipt');
        const isDebit = isReceipt || isDebitTransaction(tx);
        return isDebit ? sum + getTransactionAmountAbs(tx) : sum;
      }, 0);

      const saving = earnings - spending;

      return {
        label,
        periodStart: rangeStart.toISOString(),
        earnings: earnings || 0,
        spending: spending || 0,
        saving: saving > 0 ? saving : 0
      };
    };

    if (timePeriod === 'week') {
      // Current week: Sunday to today (ongoing week)
      const weekStart = getWeekStart(now);
      const dayOfWeek = now.getDay(); // 0 = Sunday, 6 = Saturday
      const data = [];
      
      // Show each day from Sunday to today
      for (let i = 0; i <= dayOfWeek; i++) {
        const day = startOfDay(addDays(weekStart, i));
        const nextDay = addDays(day, 1);
        data.push(buildPoint(day, nextDay, format(day, 'EEE')));
      }
      return data;
    }

    if (timePeriod === 'month') {
      // Current month: 1st to today
      const monthStart = getMonthStart(now);
      const currentDay = now.getDate();
      const data = [];
      
      // Show each day from 1st to today
      for (let i = 0; i < currentDay; i++) {
        const day = startOfDay(addDays(monthStart, i));
        const nextDay = addDays(day, 1);
        data.push(buildPoint(day, nextDay, format(day, 'MMM d')));
      }
      return data;
    }
    
    // Year: Rolling 365 days from today (monthly buckets for readability)
    const data = [];
    for (let i = 11; i >= 0; i--) {
      const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthEndExclusive = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      data.push(buildPoint(monthStart, monthEndExclusive, format(monthStart, 'MMM')));
    }

    return data;
  }, [transactions, timePeriod]);

  // Calculate total based on active tab
  const total = useMemo(() => {
    if (activeTab === 'all') {
      // Sum of earnings + spending (don't include saving as it's already earnings - spending)
      return chartData.reduce((sum, d) => sum + d.earnings + d.spending, 0);
    } else if (activeTab === 'earnings') {
      return chartData.reduce((sum, d) => sum + d.earnings, 0);
    } else if (activeTab === 'spending') {
      return chartData.reduce((sum, d) => sum + d.spending, 0);
    } else if (activeTab === 'saving') {
      return chartData.reduce((sum, d) => sum + d.saving, 0);
    }
    return 0;
  }, [chartData, activeTab]);

  // Filter chart data based on active tab
  const displayData = useMemo(() => {
    if (activeTab === 'all') {
      return chartData;
    } else if (activeTab === 'earnings') {
      return chartData.map(d => ({ ...d, spending: 0, saving: 0 }));
    } else if (activeTab === 'spending') {
      return chartData.map(d => ({ ...d, earnings: 0, saving: 0 }));
    } else if (activeTab === 'saving') {
      return chartData.map(d => ({ ...d, earnings: 0, spending: 0 }));
    }
    return chartData;
  }, [chartData, activeTab]);

  // Custom Tooltip Component
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const point = payload?.[0]?.payload;
      const pointDate = point?.periodStart ? new Date(point.periodStart) : null;

      let title = label;
      if (pointDate && !Number.isNaN(pointDate.getTime())) {
        title = timePeriod === 'year' ? format(pointDate, 'MMMM yyyy') : format(pointDate, 'MMM d, yyyy');
      }

      const earningsValue = payload.find(p => p.dataKey === 'earnings')?.value || 0;
      const spendingValue = payload.find(p => p.dataKey === 'spending')?.value || 0;
      const savingValue = payload.find(p => p.dataKey === 'saving')?.value || 0;

      return (
        <div className="bg-gray-800 rounded-lg shadow-lg p-4 border border-gray-700">
          <div className="text-white font-semibold text-sm mb-3">
            {title}
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-purple-500"></div>
              <span className="text-white text-sm">Earnings:</span>
              <span className="text-white text-sm font-semibold ml-auto">
                ${earningsValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-orange-500"></div>
              <span className="text-white text-sm">Spending:</span>
              <span className="text-white text-sm font-semibold ml-auto">
                ${spendingValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-blue-400"></div>
              <span className="text-white text-sm">Saving:</span>
              <span className="text-white text-sm font-semibold ml-auto">
                ${savingValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="rounded-xl relative overflow-hidden h-full flex flex-col min-h-[400px]">
      {/* Enhanced glossy / frosted glass effect - matches AI chat and Total Balance */}
      {/* Base vertical purple fade */}
      <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-xl pointer-events-none" />
      {/* Stronger top glow */}
      <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-xl pointer-events-none" />
      {/* Stronger bottom glow */}
      <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-xl pointer-events-none" />
      {/* Glass overlay */}
      <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-xl border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
      {/* Highlight sheen */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-xl pointer-events-none" />
      
      {/* Content */}
      <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col min-h-[400px]">
        <CardHeader className="flex-shrink-0 pb-3 pt-4 px-4">
        <div>
          <CardTitle className="text-xl font-medium text-gray-600">
            Transactions Overview
          </CardTitle>
          {/* Amount and Clickable Legend on same line */}
          <div className="flex items-center justify-between mt-2">
            <p className="text-2xl font-bold text-gray-900">
              ${total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            {/* Clickable Legend Buttons */}
            <div className="flex items-center gap-6 border-b border-gray-200 pb-2">
              <button
                onClick={() => setActiveTab('all')}
                className="relative px-1 text-sm font-medium transition-colors"
              >
                <span className={activeTab === 'all' ? 'text-purple-600' : 'text-gray-500 hover:text-gray-700'}>
                  All
                </span>
                {activeTab === 'all' && (
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: '100%' }}
                    transition={{ duration: 0.3 }}
                    className="absolute bottom-[-8px] left-0 right-0 h-0.5 bg-purple-600"
                  />
                )}
              </button>
              <button
                onClick={() => setActiveTab('earnings')}
                className="relative px-1 text-sm font-medium transition-colors"
              >
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                  <span className={activeTab === 'earnings' ? 'text-purple-600' : 'text-gray-500 hover:text-gray-700'}>
                    Earnings
                  </span>
                </div>
                {activeTab === 'earnings' && (
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: '100%' }}
                    transition={{ duration: 0.3 }}
                    className="absolute bottom-[-8px] left-0 right-0 h-0.5 bg-purple-600"
                  />
                )}
              </button>
              <button
                onClick={() => setActiveTab('spending')}
                className="relative px-1 text-sm font-medium transition-colors"
              >
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-orange-500"></div>
                  <span className={activeTab === 'spending' ? 'text-purple-600' : 'text-gray-500 hover:text-gray-700'}>
                    Spending
                  </span>
                </div>
                {activeTab === 'spending' && (
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: '100%' }}
                    transition={{ duration: 0.3 }}
                    className="absolute bottom-[-8px] left-0 right-0 h-0.5 bg-purple-600"
                  />
                )}
              </button>
              <button
                onClick={() => setActiveTab('saving')}
                className="relative px-1 text-sm font-medium transition-colors"
              >
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                  <span className={activeTab === 'saving' ? 'text-purple-600' : 'text-gray-500 hover:text-gray-700'}>
                    Saving
                  </span>
                </div>
                {activeTab === 'saving' && (
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: '100%' }}
                    transition={{ duration: 0.3 }}
                    className="absolute bottom-[-8px] left-0 right-0 h-0.5 bg-purple-600"
                  />
                )}
              </button>
            </div>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="flex-1 overflow-hidden flex flex-col min-h-0 pt-2 pb-4 px-4">
        <div className="h-full w-full flex-1 min-h-0" style={{ minHeight: '300px' }}>
          {chartData.length > 0 ? (
             <ResponsiveContainer width="100%" height="100%">
               <AreaChart data={displayData} margin={{ top: 10, right: 10, left: -10, bottom: 30 }}>
                <defs>
                  <linearGradient id="earningsGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a855f7" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#a855f7" stopOpacity={0.1}/>
                  </linearGradient>
                  <linearGradient id="spendingGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0.1}/>
                  </linearGradient>
                  <linearGradient id="savingGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis 
                  dataKey="label" 
                  tick={{ fontSize: 12, fill: '#6b7280', dy: 10 }}
                  axisLine={{ stroke: '#e5e7eb' }}
                  tickMargin={8}
                />
                <YAxis 
                  tick={{ fontSize: 12, fill: '#6b7280', dx: -10 }}
                  axisLine={{ stroke: '#e5e7eb' }}
                  tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                />
                <Tooltip content={<CustomTooltip />} />
                {activeTab === 'all' || activeTab === 'earnings' ? (
                  <Area
                    type="monotone"
                    dataKey="earnings"
                    stackId="1"
                    stroke="#a855f7"
                    fill="url(#earningsGradient)"
                    strokeWidth={2}
                  />
                ) : null}
                {activeTab === 'all' || activeTab === 'spending' ? (
                  <Area
                    type="monotone"
                    dataKey="spending"
                    stackId="2"
                    stroke="#f97316"
                    fill="url(#spendingGradient)"
                    strokeWidth={2}
                  />
                ) : null}
                {activeTab === 'all' || activeTab === 'saving' ? (
                  <Area
                    type="monotone"
                    dataKey="saving"
                    stackId="3"
                    stroke="#3b82f6"
                    fill="url(#savingGradient)"
                    strokeWidth={2}
                  />
                ) : null}
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <p className="text-gray-500 text-sm">No transaction data available</p>
                <p className="text-gray-400 text-xs mt-1">Connect your accounts to see insights</p>
              </div>
            </div>
          )}
        </div>
      </CardContent>
      </Card>
    </div>
  );
}

