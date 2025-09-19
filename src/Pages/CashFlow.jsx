import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Input } from "../components/ui/input";
import { 
  TrendingUp, 
  AlertCircle, 
  CheckCircle,
  Brain,
  Zap,
  ArrowUpRight,
  ArrowDownRight,
  PieChart,
  Loader2,
  RefreshCw
} from "lucide-react";
import { motion } from "framer-motion";
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip, PieChart as RechartsPieChart, Pie, Cell } from 'recharts';
import { toast } from "react-hot-toast";
import apiClient from "../services/api/apiClient";
import { CashFlowService } from "../services/api/cashFlowService";
import { useAuth } from "../services/auth/AuthContext";

export default function CashFlow() {
  const [timeframe, setTimeframe] = useState('30');
  const [scenarioAmount, setScenarioAmount] = useState('');
  const [scenarioResult, setScenarioResult] = useState(null);
  const [isLoadingScenario, setIsLoadingScenario] = useState(false);
  
  // API Data States
  const [forecastData, setForecastData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Get authentication state
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  // Convert timeframe to API parameters matching the CashFlowForecast schema
  const apiParams = {
    forecastPeriod: 
      timeframe === '1' ? 'daily' :
      timeframe === '7' ? 'weekly' :
      timeframe === '30' ? 'monthly' :
      timeframe === '90' ? 'quarterly' :
      timeframe === '365' ? 'yearly' :
      'monthly',
    forecastDate: new Date().toISOString().split('T')[0],
    includeIncomePrediction: true,
    includeExpensePrediction: true,
    includeSavingsPrediction: true,
    includeRunwayDays: true,
    format: 'json'
  };

  // Fetch Cash Flow Forecast
  const fetchForecast = async () => {
    try {
      console.log('🚀 Fetching cash flow forecast with params:', apiParams);
      const response = await CashFlowService.getForecast(apiParams);
      console.log('✅ Cash flow forecast response:', response.data);
      setForecastData(response.data);
      setError(null);
    } catch (err) {
      console.error('❌ Cash flow forecast error:', err);
      
      // Enhanced error handling
      if (err.message?.includes('Authentication failed') || err.message?.includes('401') || err?.response?.status === 401) {
        setError('Authentication expired. Please refresh the page or log in again.');
        toast.error('Authentication expired. Please refresh the page or log in again.');
      } else if (err.message?.includes('Rate limit') || err?.response?.status === 429) {
        setError('Too many requests. Please wait a moment and try again.');
        toast.error('Too many requests. Please wait a moment and try again.');
      } else if (err.request && !err.response) {
        // Network/CORS error
        setError('Network error. Please check your connection and try again.');
        toast.error('Network error. Please check your connection and try again.');
      } else {
        setError('Failed to load cash flow forecast');
        toast.error(`Failed to load cash flow forecast: ${err?.response?.data?.message || err?.message || 'Unknown error'}`);
      }
    }
  };

  // Note: Removed fetchAnalytics() method - all data now comes from single getForecast() call

  // Load data when authentication is ready and timeframe changes
  useEffect(() => {
    if (!isAuthenticated || authLoading) {
      return;
    }

    const loadData = async () => {
      setLoading(true);
      setError(null);
      
      try {
        // Single API call to get all cash flow data
        await fetchForecast();
      } catch (err) {
        console.error('❌ Data loading error:', err);
        setError('Failed to load data');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [timeframe, isAuthenticated, authLoading]);

  // Generate chart data from forecast
  const chartData = React.useMemo(() => {
    if (!forecastData) return [];

    const balances = forecastData.forecast || forecastData.projected_balances || forecastData.balances || [];
    
    // Determine the number of days to show based on timeframe
    const daysToShow = 
      timeframe === '1' ? 1 :
      timeframe === '7' ? 7 : 
      timeframe === '30' ? 30 :
      timeframe === '90' ? 90 :
      timeframe === '365' ? 365 :
      30;
    
    if (Array.isArray(balances) && balances.length > 0) {
      // For 30 days, group into weeks even if data comes from backend
      if (timeframe === '30') {
        const weeks = Math.ceil(daysToShow / 7); // 5 weeks for 30 days
        return Array.from({ length: weeks }, (_, weekIndex) => {
          const weekStartIndex = weekIndex * 7;
          const weekEndIndex = Math.min(weekStartIndex + 6, balances.length - 1);
          const midWeekIndex = Math.floor((weekStartIndex + weekEndIndex) / 2);
          
          const item = balances[midWeekIndex] || balances[weekStartIndex] || balances[0];
          const weekLabel = `Week ${weekIndex + 1}`;
          
          console.log(`📊 Backend data - Week ${weekIndex + 1}:`, weekLabel, item);
          
          return {
            date: item.date || new Date().toISOString().split('T')[0],
            balance: Math.round(item.balance || item.runningBalance || item.amount || item.projected_balance || 0),
            day: weekLabel
          };
        });
      }
      
      // For 90 days, group into bi-weekly periods with specific day labels
      if (timeframe === '90') {
        const biWeeklyDays = [1, 15, 30, 45, 60, 75, 90]; // 7 bi-weekly periods
        return biWeeklyDays.map((dayNumber, index) => {
          const dayIndex = dayNumber - 1; // Convert to 0-based index
          const item = balances[dayIndex] || balances[balances.length - 1] || balances[0];
          const dayLabel = `Day ${dayNumber}`;
          
          console.log(`📊 Backend data - Day ${dayNumber}:`, dayLabel, item);
          
          return {
            date: item.date || new Date().toISOString().split('T')[0],
            balance: Math.round(item.balance || item.runningBalance || item.amount || item.projected_balance || 0),
            day: dayLabel
          };
        });
      }
      
      // For 365 days, group into months starting from current month
      if (timeframe === '365') {
        const months = 12; // 12 months for 365 days
        const currentDate = new Date();
        const currentMonth = currentDate.getMonth(); // 0-based (0 = Jan, 1 = Feb, etc.)
        
        return Array.from({ length: months }, (_, monthIndex) => {
          const monthStartIndex = Math.floor((monthIndex * daysToShow) / months);
          const monthEndIndex = Math.floor(((monthIndex + 1) * daysToShow) / months) - 1;
          const midMonthIndex = Math.floor((monthStartIndex + monthEndIndex) / 2);
          
          const item = balances[midMonthIndex] || balances[monthStartIndex] || balances[0];
          
          // Calculate the month index starting from current month
          const monthIndexFromCurrent = (currentMonth + monthIndex) % 12;
          const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
          const monthLabel = monthNames[monthIndexFromCurrent];
          
          console.log(`📊 Backend data - Month ${monthIndex + 1} (${monthLabel}):`, monthLabel, item);
          
          return {
            date: item.date || new Date().toISOString().split('T')[0],
            balance: Math.round(item.balance || item.runningBalance || item.amount || item.projected_balance || 0),
            day: monthLabel
          };
        });
      }
      
      // For other timeframes, limit the data to the specified number of days
      return balances.slice(0, daysToShow).map((item, index) => ({
        date: item.date || new Date().toISOString().split('T')[0],
        balance: Math.round(item.balance || item.runningBalance || item.amount || item.projected_balance || 0),
        day: item.day || `Day ${index + 1}`
      }));
    }

    // Fallback: generate data from summary
    if (forecastData.summary && forecastData.currentBalance) {
      const days = 
        timeframe === '1' ? 1 :
        timeframe === '7' ? 7 : 
        timeframe === '30' ? 30 :
        timeframe === '90' ? 90 :
        timeframe === '365' ? 365 :
        30;
      const dailyChange = forecastData.summary.netCashFlow ? forecastData.summary.netCashFlow / days : 0;
      
      // For 30 days, group into weeks
      if (days === 30) {
        const weeks = Math.ceil(days / 7); // 5 weeks for 30 days
        const weeklyData = Array.from({ length: weeks }, (_, weekIndex) => {
          const weekStartDay = weekIndex * 7;
          const weekEndDay = Math.min(weekStartDay + 6, days - 1);
          const midWeekDay = Math.floor((weekStartDay + weekEndDay) / 2);
          
          const date = new Date();
          date.setDate(date.getDate() + midWeekDay);
          
          const weekLabel = `Week ${weekIndex + 1}`;
          console.log(`📊 30-day chart data - Week ${weekIndex + 1}:`, weekLabel);
          
          return {
            date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            balance: Math.round(forecastData.currentBalance + (dailyChange * midWeekDay)),
            day: weekLabel
          };
        });
        console.log('📊 30-day weekly chart data:', weeklyData);
        return weeklyData;
      }
      
      // For 90 days, group into bi-weekly periods with specific day labels
      if (days === 90) {
        const biWeeklyDays = [1, 15, 30, 45, 60, 75, 90]; // 7 bi-weekly periods
        const biWeeklyData = biWeeklyDays.map((dayNumber) => {
          const dayIndex = dayNumber - 1; // Convert to 0-based index
          const date = new Date();
          date.setDate(date.getDate() + dayIndex);
          
          const dayLabel = `Day ${dayNumber}`;
          console.log(`📊 90-day chart data - Day ${dayNumber}:`, dayLabel);
          
          return {
            date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            balance: Math.round(forecastData.currentBalance + (dailyChange * dayIndex)),
            day: dayLabel
          };
        });
        console.log('📊 90-day bi-weekly chart data:', biWeeklyData);
        return biWeeklyData;
      }
      
      // For 365 days, group into months starting from current month
      if (days === 365) {
        const months = 12; // 12 months for 365 days
        const currentDate = new Date();
        const currentMonth = currentDate.getMonth(); // 0-based (0 = Jan, 1 = Feb, etc.)
        
        const monthlyData = Array.from({ length: months }, (_, monthIndex) => {
          const monthStartDay = Math.floor((monthIndex * days) / months);
          const monthEndDay = Math.floor(((monthIndex + 1) * days) / months) - 1;
          const midMonthDay = Math.floor((monthStartDay + monthEndDay) / 2);
          
          const date = new Date();
          date.setDate(date.getDate() + midMonthDay);
          
          // Calculate the month index starting from current month
          const monthIndexFromCurrent = (currentMonth + monthIndex) % 12;
          const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
          const monthLabel = monthNames[monthIndexFromCurrent];
          console.log(`📊 365-day chart data - Month ${monthIndex + 1} (${monthLabel}):`, monthLabel);
          
          return {
            date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            balance: Math.round(forecastData.currentBalance + (dailyChange * midMonthDay)),
            day: monthLabel
          };
        });
        console.log('📊 365-day monthly chart data:', monthlyData);
        return monthlyData;
      }
      
      // For other timeframes, use the original logic
      return Array.from({ length: days }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() + i);
        
        // Generate appropriate labels based on timeframe
        let dayLabel;
        if (days <= 7) {
          // For 7 days or less, show day names
          dayLabel = date.toLocaleDateString('en-US', { weekday: 'short' });
        } else if (days <= 30) {
          // For 30 days, show week numbers
          dayLabel = `Week ${Math.floor(i / 7) + 1}`;
        } else {
          // For other timeframes, show day numbers
          dayLabel = `Day ${i + 1}`;
        }
        
        return {
          date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          balance: Math.round(forecastData.currentBalance + (dailyChange * i)),
          day: dayLabel
        };
      });
    }

    return [];
  }, [forecastData, timeframe]);

  // Generate expense breakdown from forecast data
  const expenseBreakdown = React.useMemo(() => {
    if (!forecastData) return [];

    // Create expense breakdown from forecast data
    const colors = ['#4f46e5', '#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#6b7280', '#8b5cf6', '#ef4444'];
    
    // Use expense prediction to create a simple breakdown
    const totalExpenses = forecastData.expensePrediction || 0;
    if (totalExpenses > 0) {
      return [
        { name: 'Essential Expenses', value: Math.round(totalExpenses * 0.6), color: colors[0] },
        { name: 'Discretionary', value: Math.round(totalExpenses * 0.3), color: colors[1] },
        { name: 'Savings', value: Math.round(totalExpenses * 0.1), color: colors[2] }
      ];
    }

    return [];
  }, [forecastData]);

  // Run scenario analysis
  const runScenario = async () => {
    if (!scenarioAmount || isNaN(scenarioAmount)) {
      toast.error('Please enter a valid amount');
      return;
    }
    
    setIsLoadingScenario(true);
    try {
      console.log('🚀 Running scenario analysis for amount:', scenarioAmount);
      
      const payload = {
        name: 'One-off spend',
        description: 'Ad-hoc scenario analysis',
        timeline_months: 1,
        one_time_expenses: [{ 
          name: 'Planned spend', 
          amount: parseFloat(scenarioAmount), 
          date: new Date().toISOString().slice(0,10) 
        }],
        recurring_changes: []
      };
      
      const response = await apiClient.post('/cash-flow/scenarios', payload);
      console.log('✅ Scenario analysis response:', response.data);
      
      const impactAnalysis = response.data?.impact_analysis;
      setScenarioResult({
        can_afford: impactAnalysis?.can_afford || true,
        impact: impactAnalysis?.impact || 'Scenario created successfully.',
        recommendation: impactAnalysis?.recommendation || 'Review the forecast panel for detailed impact.',
        alternative: impactAnalysis?.alternative || null,
      });
      
      toast.success('Scenario analysis completed!');
    } catch (error) {
      console.error("❌ Scenario analysis error:", error);
      toast.error('Failed to analyze scenario. Please try again.');
    } finally {
      setIsLoadingScenario(false);
    }
  };

  // Refresh data
  const refreshData = async () => {
    setLoading(true);
    try {
      // Single API call to refresh all data
      await fetchForecast();
      toast.success('Data refreshed successfully!');
    } catch (err) {
      console.error('❌ Refresh error:', err);
      toast.error('Failed to refresh data');
    } finally {
      setLoading(false);
    }
  };

  // Show loading state while AuthContext initializes
  if (authLoading) {
    return (
      <div className="min-h-screen p-6 bg-slate-50">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show message if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen p-6 bg-slate-50">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <TrendingUp className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Please Sign In</h2>
              <p className="text-gray-600">You need to be signed in to view your cash flow forecast.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 space-y-6 bg-slate-50">
      <div className="max-w-7xl mx-auto space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4"
        >
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Cash Flow Intelligence</h1>
            <p className="text-gray-600 mt-1">AI-powered financial forecasting and scenario planning.</p>
            {error && (
              <div className="flex items-center gap-2 mt-2">
                <div className="w-2 h-2 rounded-full bg-red-500"></div>
                <span className="text-xs text-gray-500">Error loading data</span>
                <Badge variant="secondary" className="bg-red-100 text-red-800 border-red-200 ml-2">
                  <AlertCircle className="w-3 h-3 mr-1" />
                  API Error
                </Badge>
              </div>
            )}
          </div>
          <div className="flex gap-3 items-center">
            <Select value={timeframe} onValueChange={setTimeframe}>
              <SelectTrigger className="w-32 bg-gray-100 border-gray-200 rounded-lg px-3 py-2">
                <div className="w-full flex items-center justify-between">
                  <SelectValue />
                  <span className="ml-auto text-black">▼</span>
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">7 Days</SelectItem>
                <SelectItem value="30">30 Days</SelectItem>
                <SelectItem value="90">90 Days</SelectItem>
                <SelectItem value="365">365 Days</SelectItem>
              </SelectContent>
            </Select>
            <motion.div
              whileHover={{ 
                scale: 1.05
              }}
              transition={{ 
                duration: 0.2,
                ease: "easeInOut"
              }}
              className="cursor-pointer"
            >
              <Badge variant="secondary" className="bg-green-100 text-green-800 border-green-200 text-xs whitespace-nowrap hover:bg-green-150 hover:border-green-300 hover:text-green-900 transition-all duration-200 focus:outline-none focus:ring-0">
                <CheckCircle className="w-3 h-3 mr-1" />
                97% Accurate
              </Badge>
            </motion.div>
          </div>
        </motion.div>

        {/* Main Forecast Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="border-0 shadow-sm bg-white">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <TrendingUp className="w-12 h-12 text-indigo-600" />
                  <div>
                    <span className="text-xl font-bold text-gray-800">
                      {timeframe === '1' ? '1-Day' :
                       timeframe === '7' ? '7-Day' :
                       timeframe === '30' ? '30-Day' :
                       timeframe === '90' ? '90-Day' :
                       timeframe === '365' ? '365-Day' :
                       '30-Day'} Cash Flow Forecast
                    </span>
                    <p className="text-sm text-gray-500 font-normal">
                      {user?.firstName || user?.fullName?.split(' ')[0] || user?.email?.split('@')[0] || 'User'}, {forecastData?.insights?.[0]?.title || forecastData?.insights?.[0]?.description || 'AI-powered financial forecasting from live data'}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">Cash Runway</p>
                  <p className="text-xl font-bold text-green-600">
                    {forecastData?.runwayDays ? `${forecastData.runwayDays} days` : 'Connected'}
                  </p>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80 mb-6">
                {loading ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center">
                      <Loader2 className="w-12 h-12 text-indigo-600 animate-spin mx-auto mb-2" />
                      <p className="text-gray-500">Loading forecast data...</p>
                    </div>
                  </div>
                ) : chartData && chartData.length > 0 ? (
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
                        interval={timeframe === '365' ? 'preserveStartEnd' : timeframe === '90' ? 'preserveStartEnd' : 0}
                        angle={0}
                        textAnchor="middle"
                        height={timeframe === '365' ? 50 : timeframe === '90' ? 50 : 30}
                        tickFormatter={(value, index) => {
                          // Ensure week labels are displayed for 30-day timeframe
                          if (timeframe === '30' && value && typeof value === 'string' && value.startsWith('Week')) {
                            return value;
                          }
                          // Ensure day labels are displayed for 90-day timeframe
                          if (timeframe === '90' && value && typeof value === 'string' && value.startsWith('Day')) {
                            return value;
                          }
                          // Ensure month labels are displayed for 365-day timeframe
                          if (timeframe === '365' && value && typeof value === 'string' && ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].includes(value)) {
                            return value;
                          }
                          return value;
                        }}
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
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center">
                      <TrendingUp className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                      <p className="text-gray-500">No forecast data available</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-slate-50 rounded-lg p-4 border">
                  <div className="flex items-center gap-2 mb-2 text-gray-600">
                    <ArrowUpRight className="w-4 h-4 text-green-600" />
                    <span>Income Forecast</span>
                  </div>
                  <p className="text-2xl font-bold text-gray-800">
                    ${(forecastData?.summary?.totalIncome || 0).toLocaleString()}
                  </p>
                </div>

                <div className="bg-slate-50 rounded-lg p-4 border">
                  <div className="flex items-center gap-2 mb-2 text-gray-600">
                    <ArrowDownRight className="w-4 h-4 text-red-600" />
                    <span>Expense Forecast</span>
                  </div>
                  <p className="text-2xl font-bold text-gray-800">
                    ${(forecastData?.summary?.totalExpenses || 0).toLocaleString()}
                  </p>
                </div>

                <div className="bg-slate-50 rounded-lg p-4 border">
                  <div className="flex items-center gap-2 mb-2 text-gray-600">
                    <TrendingUp className="w-4 h-4 text-indigo-600" />
                    <span>Net Change</span>
                  </div>
                  <p className={`text-2xl font-bold ${(forecastData?.summary?.net_change || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {(forecastData?.summary?.net_change || 0) >= 0 ? '+' : ''}${(forecastData?.summary?.net_change || 0).toLocaleString()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Scenario Planning */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="border-0 shadow-sm bg-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <Brain className="w-6 h-6 text-indigo-600" />
                  <span className="text-xl font-bold text-gray-800">AI Scenario Planning</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <label className="text-sm font-medium text-gray-700">Test a spending scenario</label>
                  <div className="flex gap-3 mt-2">
                    <Input
                      placeholder="Amount ($)"
                      value={scenarioAmount}
                      onChange={(e) => setScenarioAmount(e.target.value)}
                      className="bg-gray-100 border-gray-200 focus:border-gray-200 focus:ring-0 focus:outline-none focus:ring-offset-0 focus:ring-transparent focus:border-gray-200 focus:shadow-none"
                      style={{
                        outline: 'none',
                        boxShadow: 'none'
                      }}
                    />
                    <Button 
                      onClick={runScenario}
                      disabled={isLoadingScenario || !scenarioAmount}
                      className="bg-gray-100 hover:bg-gray-200 text-black border-gray-200"
                    >
                      {isLoadingScenario ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <Zap className="w-4 h-4 mr-2 text-black" />
                          Analyze
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {scenarioResult && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-4"
                  >
                    <div className={`p-4 rounded-lg border ${
                      scenarioResult.can_afford 
                        ? 'bg-green-50 border-green-200' 
                        : 'bg-red-50 border-red-200'
                    }`}>
                      <div className="flex items-center gap-2 mb-2">
                        {scenarioResult.can_afford ? (
                          <CheckCircle className="w-5 h-5 text-green-600" />
                        ) : (
                          <AlertCircle className="w-5 h-5 text-red-600" />
                        )}
                        <span className={`font-semibold ${
                          scenarioResult.can_afford ? 'text-green-800' : 'text-red-800'
                        }`}>
                          {scenarioResult.can_afford ? 'Affordable' : 'High Risk'}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700">{scenarioResult.impact}</p>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <h4 className="text-gray-800 font-medium mb-1">AI Recommendation</h4>
                        <p className="text-sm text-gray-600">{scenarioResult.recommendation}</p>
                      </div>
                      {scenarioResult.alternative && (
                        <div>
                          <h4 className="text-gray-800 font-medium mb-1">Alternative</h4>
                          <p className="text-sm text-gray-600">{scenarioResult.alternative}</p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}

                {/* Risk Factors */}
                {forecastData?.risk_factors && forecastData.risk_factors.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-gray-800 font-medium">Risk Factors</h4>
                    {(() => {
                      // Deduplicate risk factors based on type and description
                      const uniqueRisks = forecastData.risk_factors.filter((risk, index, array) => {
                        return array.findIndex(r => 
                          r.type === risk.type && 
                          r.description === risk.description
                        ) === index;
                      });
                      
                      return uniqueRisks.map((risk, index) => (
                        <div key={`${risk.type}-${index}`} className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                          <div className="flex items-center gap-2 mb-1">
                            <AlertCircle className="w-4 h-4 text-yellow-600" />
                            <span className="text-sm font-medium text-yellow-800">{risk.type?.replace('_', ' ').toUpperCase() || 'RISK'}</span>
                          </div>
                          <p className="text-sm text-gray-700">{risk.description}</p>
                          <p className="text-xs text-gray-500 mt-1">Impact: {risk.impact} • Amount: ${risk.amount}</p>
                        </div>
                      ));
                    })()}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Expense Breakdown */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card className="border-0 shadow-sm bg-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <PieChart className="w-6 h-6 text-indigo-600" />
                  <span className="text-xl font-bold text-gray-800">Spending Analysis</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-center gap-6">
                {loading ? (
                  <div className="flex items-center justify-center h-40 w-full">
                    <div className="text-center">
                      <Loader2 className="w-12 h-12 text-indigo-600 animate-spin mx-auto mb-2" />
                      <p className="text-gray-500">Loading spending data...</p>
                    </div>
                  </div>
                ) : expenseBreakdown.length > 0 ? (
                  <>
                    <div className="h-40 w-40">
                      <ResponsiveContainer width="100%" height="100%">
                        <RechartsPieChart>
                          <Pie
                            data={expenseBreakdown}
                            cx="50%"
                            cy="50%"
                            innerRadius={45}
                            outerRadius={70}
                            paddingAngle={3}
                            dataKey="value"
                          >
                            {expenseBreakdown.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} stroke={entry.color} />
                            ))}
                          </Pie>
                        </RechartsPieChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="space-y-2 flex-1">
                      {expenseBreakdown.map((item) => (
                        <div key={item.name} className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <div 
                              className="w-2.5 h-2.5 rounded-full" 
                              style={{ backgroundColor: item.color }}
                            />
                            <span className="text-gray-600">{item.name}</span>
                          </div>
                          <span className="font-medium text-gray-800">
                            ${item.value.toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-center h-40 w-full">
                    <div className="text-center">
                      <PieChart className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                      <p className="text-gray-500">No spending data available</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* AI Insights */}
        {(forecastData?.insights && forecastData.insights.length > 0) && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <Card className="border-0 shadow-sm bg-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <Brain className="w-6 h-6 text-indigo-600" />
                  <span className="text-xl font-bold text-gray-800">AI Insights</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {forecastData.insights.map((insight, index) => (
                    <div key={index} className="flex items-start gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <CheckCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-800 mb-1">{insight.title || insight.description || 'Insight'}</h4>
                        <p className="text-sm text-gray-700">{insight.description || insight.title || 'No description available'}</p>
                        {insight.severity && (
                          <span className={`inline-block mt-2 px-2 py-1 text-xs font-medium rounded-full ${
                            insight.severity === 'high' ? 'bg-red-100 text-red-800' :
                            insight.severity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            {insight.severity.toUpperCase()}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  );
}
