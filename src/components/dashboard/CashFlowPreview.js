import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { TrendingUp, Calendar, DollarSign, CheckCircle } from "lucide-react";
import { motion } from "framer-motion";
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';

export default function CashFlowPreview({ forecast }) {
  // Use real API data instead of static data
  const projectedBalances = forecast?.scenarios?.base?.projected_balances || [];
  const summary = forecast?.scenarios?.base?.summary;
  
  // Generate chart data from API response (first 7 days)
  const forecastData = projectedBalances.slice(0, 7).map(item => ({
    day: new Date(item.date).toLocaleDateString('en-US', { weekday: 'short' }),
    balance: Math.round(item.balance)
  }));

  // Fallback to static data if API data is not available
  const fallbackData = [
    { day: 'Today', balance: 4847 },
    { day: 'Thu', balance: 4727 },
    { day: 'Fri', balance: 7182 },
    { day: 'Sat', balance: 7082 },
    { day: 'Sun', balance: 7032 },
    { day: 'Mon', balance: 6232 },
    { day: 'Tue', balance: 6102 },
  ];

  const chartData = forecastData.length > 0 ? forecastData : fallbackData;
  const runwayDays = summary?.runway_months ? Math.round(summary.runway_months * 30) : 47;
  const nextPayday = forecast?.nextPayday || "Friday, Jan 17";

  return (
    <Card className="border-0 shadow-sm bg-white">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <TrendingUp className="w-6 h-6 text-indigo-600" />
            <span className="text-xl font-bold text-gray-800">7-Day Cash Flow</span>
          </div>
          <Button variant="outline" size="sm" className="bg-gray-500 hover:bg-gray-600 text-white border-gray-500 hover:text-white">View Full Forecast</Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
              <defs>
                <linearGradient id="balanceGradientClean" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.1}/>
                  <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis 
                dataKey="day" 
                axisLine={false} 
                tickLine={false}
                tick={{ fill: '#6b7280', fontSize: 12 }}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#6b7280', fontSize: 12 }} 
                tickFormatter={(value) => `$${(value/1000)}k`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '0.5rem',
                }}
                formatter={(value) => [`$${value.toLocaleString()}`, 'Balance']}
              />
              <Area
                type="monotone"
                dataKey="balance"
                stroke="#4f46e5"
                strokeWidth={2}
                fill="url(#balanceGradientClean)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-sm text-gray-500 mb-1">Next Payday</p>
            <p className="font-semibold text-gray-800">{nextPayday}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500 mb-1">Cash Runway</p>
            <p className="font-semibold text-gray-800">{runwayDays} days</p>
          </div>
          <div>
            <p className="text-sm text-gray-500 mb-1">Status</p>
            <p className="font-semibold text-green-600 flex items-center justify-center gap-1">
              <CheckCircle className="w-4 h-4" /> Healthy
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
