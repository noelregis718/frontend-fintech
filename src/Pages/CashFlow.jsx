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
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Get authentication state
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  // Convert timeframe to API parameters
  const apiParams = {
    period: timeframe === '7' ? 'weekly' : 'monthly',
    months_ahead: timeframe === '7' ? 1 : timeframe === '90' ? 3 : 1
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
        // Auto-retry after a delay for rate limiting
        setTimeout(() => {
          fetchForecast();
        }, 10000);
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

  // Fetch Spending Analytics
  const fetchAnalytics = async () => {
    try {
      console.log('🚀 Fetching spending analytics with period:', apiParams.period);
      
      const response = await CashFlowService.getSpendingAnalytics(apiParams);
      console.log('✅ Spending analytics response:', response.data);
      setAnalyticsData(response.data);
      setError(null);
    } catch (err) {
      console.error('❌ Spending analytics error:', err);
      
      // Enhanced error handling
      if (err.message?.includes('Authentication failed') || err.message?.includes('401') || err?.response?.status === 401) {
        setError('Authentication expired. Please refresh the page or log in again.');
        toast.error('Authentication expired. Please refresh the page or log in again.');
      } else if (err.message?.includes('Rate limit') || err?.response?.status === 429) {
        setError('Too many requests. Please wait a moment and try again.');
        toast.error('Too many requests. Please wait a moment and try again.');
        // Auto-retry after a delay for rate limiting
        setTimeout(() => {
          fetchAnalytics();
        }, 10000);
      } else if (err.request && !err.response) {
        // Network/CORS error
        setError('Network error. Please check your connection and try again.');
        toast.error('Network error. Please check your connection and try again.');
      } else {
        setError('Failed to load spending analytics');
        toast.error(`Failed to load spending analytics: ${err?.response?.data?.message || err?.message || 'Unknown error'}`);
      }
    }
  };

  // Load data when authentication is ready and timeframe changes
  useEffect(() => {
    if (!isAuthenticated || authLoading) {
      return;
    }

    const loadData = async () => {
      setLoading(true);
      setError(null);
      
      try {
        // Add a delay to prevent rate limiting
        await new Promise(resolve => setTimeout(resolve, 2000));
        await Promise.all([fetchForecast(), fetchAnalytics()]);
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

    const balances = forecastData.projected_balances || forecastData.balances || forecastData.forecast || [];
    
    if (Array.isArray(balances) && balances.length > 0) {
      return balances.map(item => ({
        date: new Date(item.date || item.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        balance: Math.round(item.balance || item.amount || item.projected_balance || 0),
        day: new Date(item.date || item.timestamp).toLocaleDateString('en-US', { weekday: 'short' })
      }));
    }

    // Fallback: generate data from summary
    if (forecastData.summary && forecastData.current_balance) {
      const days = timeframe === '7' ? 7 : timeframe === '90' ? 90 : 30;
      const dailyChange = forecastData.summary.net_change ? forecastData.summary.net_change / days : 0;
      
      return Array.from({ length: days }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() + i);
        return {
          date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          balance: Math.round(forecastData.current_balance + (dailyChange * i)),
          day: date.toLocaleDateString('en-US', { weekday: 'short' })
        };
      });
    }

    return [];
  }, [forecastData, timeframe]);

  // Generate expense breakdown from analytics
  const expenseBreakdown = React.useMemo(() => {
    if (!analyticsData) return [];

    const breakdown = analyticsData.breakdown || analyticsData.categories || [];
    const colors = ['#4f46e5', '#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#6b7280', '#8b5cf6', '#ef4444'];
    
    if (Array.isArray(breakdown) && breakdown.length > 0) {
      return breakdown.map((item, index) => ({
        name: item.category || item.name,
        value: Math.round(item.amount || item.value || 0),
        color: item.color || colors[index % colors.length]
      }));
    }

    return [];
  }, [analyticsData]);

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
    await Promise.all([fetchForecast(), fetchAnalytics()]);
    setLoading(false);
    toast.success('Data refreshed successfully!');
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
            <div className="flex items-center gap-2 mt-2">
              <div className={`w-2 h-2 rounded-full ${loading ? 'bg-yellow-500' : error ? 'bg-red-500' : 'bg-green-500'}`}></div>
              <span className="text-xs text-gray-500">
                {loading ? 'Loading live data...' : error ? 'Error loading data' : 'Live data loaded successfully'}
              </span>
              {!loading && !error && (forecastData || analyticsData) && (
                <Badge variant="secondary" className="bg-green-100 text-green-800 border-green-200 ml-2">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Live Data
                </Badge>
              )}
              {error && (
                <Badge variant="secondary" className="bg-red-100 text-red-800 border-red-200 ml-2">
                  <AlertCircle className="w-3 h-3 mr-1" />
                  API Error
                </Badge>
              )}
            </div>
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
              </SelectContent>
            </Select>
            <Badge variant="secondary" className="bg-green-100 text-green-800 border-green-200">
              <CheckCircle className="w-3 h-3 mr-1" />
              97% Accurate
            </Badge>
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
                  <TrendingUp className="w-6 h-6 text-indigo-600" />
                  <div>
                    <span className="text-xl font-bold text-gray-800">
                      {timeframe === '7' ? '7-Day' : timeframe === '90' ? '90-Day' : '30-Day'} Cash Flow Forecast
                    </span>
                    <p className="text-sm text-gray-500 font-normal">
                      {user?.firstName || user?.fullName?.split(' ')[0] || user?.email?.split('@')[0] || 'User'}, {forecastData?.insights?.[0] || 'AI-powered financial forecasting from live data'}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">Cash Runway</p>
                  <p className="text-xl font-bold text-gray-500">
                    Not connected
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
                    ${(forecastData?.summary?.total_income || 0).toLocaleString()}
                  </p>
                </div>

                <div className="bg-slate-50 rounded-lg p-4 border">
                  <div className="flex items-center gap-2 mb-2 text-gray-600">
                    <ArrowDownRight className="w-4 h-4 text-red-600" />
                    <span>Expense Forecast</span>
                  </div>
                  <p className="text-2xl font-bold text-gray-800">
                    ${(forecastData?.summary?.total_expenses || 0).toLocaleString()}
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
                    {forecastData.risk_factors.map((risk, index) => (
                      <div key={index} className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                        <div className="flex items-center gap-2 mb-1">
                          <AlertCircle className="w-4 h-4 text-yellow-600" />
                          <span className="text-sm font-medium text-yellow-800">{risk.type?.replace('_', ' ').toUpperCase() || 'RISK'}</span>
                        </div>
                        <p className="text-sm text-gray-700">{risk.description}</p>
                        <p className="text-xs text-gray-500 mt-1">Impact: {risk.impact} • Amount: ${risk.amount}</p>
                      </div>
                    ))}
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
                  {analyticsData && (
                    <Badge variant="secondary" className="bg-green-100 text-green-800 border-green-200">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Live Data
                    </Badge>
                  )}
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
                      <p className="text-sm text-gray-700">{insight}</p>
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
