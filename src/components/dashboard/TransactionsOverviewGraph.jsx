import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { format, parse } from 'date-fns';

export default function TransactionsOverviewGraph({ 
  transactions = [], 
  timePeriod = 'month' 
}) {
  const [activeTab, setActiveTab] = useState('all');

  // Generate monthly chart data
  const chartData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    const currentYear = now.getFullYear();
    
    // Get data for the last 12 months
    const data = [];
    for (let i = 11; i >= 0; i--) {
      const monthDate = new Date(currentYear, now.getMonth() - i, 1);
      const monthStart = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
      const monthEnd = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0);
      
      const monthTransactions = (transactions || []).filter(tx => {
        const txDate = new Date(tx.date || tx.createdAt || tx.transaction_date);
        return txDate >= monthStart && txDate <= monthEnd;
      });

      // Calculate Earnings: Sum all credited amounts
      const earnings = monthTransactions.reduce((sum, tx) => {
        const amount = Number(tx.amount || 0);
        const type = (tx.type || tx.transaction_type || tx.tx_type || '').toLowerCase();
        const category = (tx.category?.[0] || tx.personal_finance_category?.primary || '').toLowerCase();
        
        // Identify credits: positive amounts, credit types, or specific categories
        const isCredit = 
          amount > 0 || 
          type.includes('credit') || 
          type.includes('deposit') ||
          type.includes('income') ||
          category.includes('income') ||
          category.includes('transfer_in');
        
        return isCredit ? sum + Math.abs(amount) : sum;
      }, 0);

      // Calculate Spending: Sum all debited amounts (including receipts)
      const spending = monthTransactions.reduce((sum, tx) => {
        const amount = Number(tx.amount || 0);
        const type = (tx.type || tx.transaction_type || tx.tx_type || '').toLowerCase();
        const category = (tx.category?.[0] || tx.personal_finance_category?.primary || '').toLowerCase();
        const merchantName = (tx.merchant_name || tx.name || '').toLowerCase();
        
        // Identify debits: negative amounts, debit types, payment types, or receipt transactions
        const isDebit = 
          amount < 0 ||
          type.includes('debit') ||
          type.includes('payment') ||
          type.includes('purchase') ||
          type.includes('withdrawal') ||
          category.includes('expense') ||
          category.includes('payment') ||
          category.includes('purchase') ||
          merchantName.includes('receipt') ||
          // Exclude credits and income
          (!type.includes('credit') && 
           !type.includes('deposit') && 
           !type.includes('income') &&
           !category.includes('income') &&
           !category.includes('transfer_in'));
        
        return isDebit ? sum + Math.abs(amount) : sum;
      }, 0);

      const saving = earnings - spending;

      data.push({
        month: months[monthDate.getMonth()],
        monthIndex: monthDate.getMonth(),
        earnings: earnings || 0,
        spending: spending || 0,
        saving: saving > 0 ? saving : 0
      });
    }

    return data;
  }, [transactions, timePeriod]);

  // Calculate total based on active tab
  const total = useMemo(() => {
    if (activeTab === 'all') {
      return chartData.reduce((sum, d) => sum + d.earnings + d.spending + d.saving, 0);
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
      // Get the month data to find monthIndex
      const monthData = chartData.find(d => d.month === label);
      const now = new Date();
      const currentYear = now.getFullYear();
      
      // Get month and year
      let monthYear = `${label} ${currentYear}`;
      if (monthData && monthData.monthIndex !== undefined) {
        try {
          const monthDate = new Date(currentYear, monthData.monthIndex, 1);
          monthYear = format(monthDate, 'MMMM yyyy');
        } catch (e) {
          monthYear = `${label} ${currentYear}`;
        }
      }

      // Get values from payload - use actual data from chartData if available
      const earningsValue = monthData?.earnings || payload.find(p => p.dataKey === 'earnings')?.value || 0;
      const spendingValue = monthData?.spending || payload.find(p => p.dataKey === 'spending')?.value || 0;
      const savingValue = monthData?.saving || payload.find(p => p.dataKey === 'saving')?.value || 0;

      return (
        <div className="bg-gray-800 rounded-lg shadow-lg p-4 border border-gray-700">
          <div className="text-white font-semibold text-sm mb-3">
            {monthYear}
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
    <Card className="border border-gray-200 shadow-sm h-full flex flex-col min-h-[400px]">
      <CardHeader className="flex-shrink-0 pb-3 pt-4 px-4">
        <div>
          <CardTitle className="text-lg font-semibold text-gray-900">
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
               <AreaChart data={displayData} margin={{ top: 10, right: 10, left: 0, bottom: 15 }}>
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
                  dataKey="month" 
                  tick={{ fontSize: 12, fill: '#6b7280' }}
                  axisLine={{ stroke: '#e5e7eb' }}
                />
                <YAxis 
                  tick={{ fontSize: 12, fill: '#6b7280' }}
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
  );
}

