import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { TrendingUp, Calendar, DollarSign, CheckCircle, Link, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { CashFlowService } from '../../services/api/cashFlowService';
import { useAuth } from '../../services/auth/AuthContext';

export default function CashFlowPreview({ forecast }) {
  const navigate = useNavigate();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  
  // State for data fetching
  const [forecastData, setForecastData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // API parameters for 7-day forecast
  const apiParams = {
    forecastPeriod: 'weekly',
    forecastDate: new Date().toISOString().split('T')[0],
    includeIncomePrediction: true,
    includeExpensePrediction: true,
    includeSavingsPrediction: true,
    includeRunwayDays: true,
    format: 'json'
  };

  // Fetch 7-day cash flow forecast
  const fetchForecast = async () => {
    try {
      console.log('🚀 Dashboard: Fetching 7-day cash flow forecast...');
      const response = await CashFlowService.getForecast(apiParams);
      console.log('✅ Dashboard: Cash flow forecast response:', response.data);
      setForecastData(response.data);
      setError(null);
    } catch (err) {
      console.error('❌ Dashboard: Cash flow forecast error:', err);
      setError('Failed to load forecast data');
    } finally {
      setLoading(false);
    }
  };

  // Load data when component mounts and user is authenticated
  useEffect(() => {
    if (!isAuthenticated || authLoading) {
      setLoading(false);
      return;
    }

    fetchForecast();
  }, [isAuthenticated, authLoading]);

  // Generate chart data from forecast (7-day mini version)
  const chartData = useMemo(() => {
    if (!forecastData) return [];

    const balances = forecastData.forecast || forecastData.projected_balances || forecastData.balances || [];
    
    if (Array.isArray(balances) && balances.length > 0) {
      // Take first 7 days for mini chart
      return balances.slice(0, 7).map((item, index) => ({
        date: item.date || new Date().toISOString().split('T')[0],
        balance: Math.round(item.balance || item.runningBalance || item.amount || item.projected_balance || 0),
        day: `Day ${index + 1}`
      }));
    }

    // Fallback: generate 7-day data from summary
    if (forecastData.summary && forecastData.currentBalance) {
      const dailyChange = forecastData.summary.netCashFlow ? forecastData.summary.netCashFlow / 7 : 0;
      
      return Array.from({ length: 7 }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() + i);
        return {
          date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          balance: Math.round(forecastData.currentBalance + (dailyChange * i)),
          day: `Day ${i + 1}`
        };
      });
    }

    return [];
  }, [forecastData]);

  const handleViewFullForecast = () => {
    navigate('/cash-flow');
  };

  return (
    <Card className="border-0 shadow-sm bg-white">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <TrendingUp className="w-12 h-12 text-indigo-600" />
            <div>
              <span className="text-xl font-bold text-gray-800">7-Day Cash Flow</span>
              {forecastData && (
                <p className="text-sm text-gray-500 font-normal">
                  Current: ${forecastData.predictedBalance?.toLocaleString() || '0'}
                </p>
              )}
            </div>
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            className="bg-gray-500 hover:bg-gray-600 text-white border-gray-500 hover:text-white"
            onClick={handleViewFullForecast}
          >
            View Full Forecast
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Mini Cash Flow Chart */}
        <div className="h-48">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto mb-2" />
                <p className="text-gray-500 text-sm">Loading forecast...</p>
              </div>
            </div>
          ) : chartData && chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                <defs>
                  <linearGradient id="miniBalanceGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis 
                  dataKey="day" 
                  axisLine={false} 
                  tickLine={false}
                  tick={{ fill: '#6b7280', fontSize: 10 }}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#6b7280', fontSize: 10 }} 
                  tickFormatter={(value) => `$${(value/1000)}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '0.5rem',
                    fontSize: '12px'
                  }}
                  formatter={(value) => [`$${value.toLocaleString()}`, 'Balance']}
                />
                <Area
                  type="monotone"
                  dataKey="balance"
                  stroke="#4f46e5"
                  strokeWidth={2}
                  fill="url(#miniBalanceGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : error ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Link className="w-8 h-8 text-indigo-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Connect Your Bank Accounts</h3>
                <p className="text-gray-600 text-sm max-w-md mb-4">
                  Connect your bank accounts to see your real-time cash flow forecast and financial insights.
                </p>
                <Button className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white">
                  Connect Accounts
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Link className="w-8 h-8 text-indigo-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Connect Your Bank Accounts</h3>
                <p className="text-gray-600 text-sm max-w-md mb-4">
                  Connect your bank accounts to see your real-time cash flow forecast and financial insights.
                </p>
                <Button className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white">
                  Connect Accounts
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-sm text-gray-500 mb-1">Next Payday</p>
            <p className="font-semibold text-gray-800">
              {forecastData?.nextPayday ? 
                new Date(forecastData.nextPayday).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 
                '-'
              }
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500 mb-1">Cash Runway</p>
            <p className="font-semibold text-gray-800">
              {forecastData?.runwayDays ? `${forecastData.runwayDays} days` : '0 days'}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500 mb-1">Status</p>
            <p className="font-semibold text-green-600 flex items-center justify-center gap-1">
              <CheckCircle className="w-4 h-4" /> 
              {forecastData ? 'Connected' : 'Not Connected'}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
