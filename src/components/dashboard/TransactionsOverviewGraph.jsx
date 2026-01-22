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
    <div
      className="relative rounded-[32px] h-full overflow-hidden flex flex-col min-h-[400px]"
    >
      {/* 1. Vibrant Backdrop (Gradient Blobs) - Same as Budget/SavingGoals */}
      <div className="absolute top-[-20%] left-[-20%] w-[80%] h-[80%] rounded-full bg-purple-500/30 blur-[80px]" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[80%] h-[80%] rounded-full bg-blue-500/30 blur-[80px]" />
      <div className="absolute top-[20%] right-[10%] w-[40%] h-[40%] rounded-full bg-pink-500/30 blur-[60px]" />

      {/* 2. Frosted Glass Texture (Noise/Sheen) */}
      <div className="absolute inset-0 bg-white/10 backdrop-blur-2xl border border-white/20 shadow-2xl" />
      <div className="absolute inset-0 bg-white/5" />
      <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent pointer-events-none" />

      {/* Content */}
      <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col min-h-[400px]">
        <CardHeader className="flex-shrink-0 pb-3 pt-6 px-6">
          <div>
            <CardTitle className="text-slate-900 text-[16px] font-black uppercase tracking-tight mb-0">
              Transactions Overview
            </CardTitle>
            {/* Amount and Clickable Legend on same line */}
            <div className="flex items-center justify-between mt-2">
              <p className="text-xl font-black text-slate-900 uppercase">
                ${total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
              {/* Clickable Legend Buttons */}
              <div className="flex items-center gap-4 bg-slate-100/50 rounded-lg p-0.5 border border-white/20 shadow-inner">
                <button
                  onClick={() => setActiveTab('all')}
                  className={`px-3 py-1 text-[10px] font-black uppercase rounded-md transition-all duration-300 ${activeTab === 'all'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-400 hover:text-slate-600'
                    }`}
                >
                  All
                </button>
                <button
                  onClick={() => setActiveTab('earnings')}
                  className={`px-3 py-1 text-[10px] font-black uppercase rounded-md transition-all duration-300 ${activeTab === 'earnings'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-400 hover:text-slate-600'
                    }`}
                >
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-purple-500"></div>
                    <span>Earnings</span>
                  </div>
                </button>
                <button
                  onClick={() => setActiveTab('spending')}
                  className={`px-3 py-1 text-[10px] font-black uppercase rounded-md transition-all duration-300 ${activeTab === 'spending'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-400 hover:text-slate-600'
                    }`}
                >
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-orange-500"></div>
                    <span>Spending</span>
                  </div>
                </button>
                <button
                  onClick={() => setActiveTab('saving')}
                  className={`px-3 py-1 text-[10px] font-black uppercase rounded-md transition-all duration-300 ${activeTab === 'saving'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-400 hover:text-slate-600'
                    }`}
                >
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                    <span>Saving</span>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex-1 overflow-hidden flex flex-col min-h-0 pt-0 pb-6 px-6">
          <div className="h-full w-full flex-1 min-h-0 p-4 rounded-2xl bg-white/80 border border-white shadow-sm" style={{ minHeight: '340px' }}>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={displayData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                  <defs>
                    <linearGradient id="earningsGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#a855f7" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#a855f7" stopOpacity={0.1} />
                    </linearGradient>
                    <linearGradient id="spendingGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f97316" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#f97316" stopOpacity={0.1} />
                    </linearGradient>
                    <linearGradient id="savingGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: '#0f172a', fontWeight: 'bold' }}
                    axisLine={false}
                    tickLine={false}
                    tickMargin={12}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#0f172a', fontWeight: 'bold' }}
                    axisLine={false}
                    tickLine={false}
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

