import React, { useState, useEffect } from "react";
import { CashFlowService } from "../services/api/cashFlowService";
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
  Loader2
} from "lucide-react";
import { motion } from "framer-motion";
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip, PieChart as RechartsPieChart, Pie, Cell } from 'recharts';
import { useCashFlow } from "../hooks/useCashFlow";
import { useAnalytics } from "../hooks/useAnalytics";
import { toast } from "react-hot-toast";

export default function CashFlow() {
  const [timeframe, setTimeframe] = useState('30');
  const [scenarioAmount, setScenarioAmount] = useState('');
  const [scenarioResult, setScenarioResult] = useState(null);
  const [isLoadingScenario, setIsLoadingScenario] = useState(false);

  // Convert timeframe to API parameters - only one API call per timeframe
  const apiParams = React.useMemo(() => ({
    period: timeframe === '7' ? 'weekly' : 'monthly',
    months_ahead: timeframe === '7' ? 1 : timeframe === '90' ? 3 : 1
  }), [timeframe]);

  // Use the same pattern as dashboard - single API call with caching
  const { 
    forecast, 
    currentBalance, 
    projectedBalances, 
    insights, 
    riskFactors, 
    summary,
    loading: forecastLoading,
    error: forecastError,
    refetch: refetchForecast
  } = useCashFlow(apiParams);

  // Generate chart data from API response
  const forecastData = projectedBalances.map(item => ({
    date: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    balance: Math.round(item.balance),
    day: new Date(item.date).toLocaleDateString('en-US', { weekday: 'short' })
  }));

  // Use API data for expense breakdown (simplified for now)
  const expenseBreakdown = [
    { name: 'Housing', value: Math.round((summary?.total_expenses || 0) * 0.4), color: '#4f46e5' },
    { name: 'Food', value: Math.round((summary?.total_expenses || 0) * 0.2), color: '#10b981' },
    { name: 'Transport', value: Math.round((summary?.total_expenses || 0) * 0.15), color: '#3b82f6' },
    { name: 'Utilities', value: Math.round((summary?.total_expenses || 0) * 0.1), color: '#f59e0b' },
    { name: 'Entertainment', value: Math.round((summary?.total_expenses || 0) * 0.1), color: '#ec4899' },
    { name: 'Other', value: Math.round((summary?.total_expenses || 0) * 0.05), color: '#6b7280' }
  ];

  // Handle timeframe changes
  useEffect(() => {
    refetchForecast();
  }, [timeframe, refetchForecast]);

  // Handle forecast errors
  useEffect(() => {
    if (forecastError) {
      toast.error('Failed to load cash flow forecast. Please try again.');
    }
  }, [forecastError]);

  // Handle analytics errors
  useEffect(() => {
    if (analyticsError) {
      toast.error('Failed to load spending analytics. Please try again.');
    }
  }, [analyticsError]);

  // Generate chart data from API response
  const chartData = React.useMemo(() => {
    if (!forecast) {
      return [];
    }

    // Try to extract data from various possible API response structures
    const balances = forecast.projected_balances || forecast.balances || forecast.forecast || forecast.data || [];
    
    if (Array.isArray(balances) && balances.length > 0) {
      return balances.map(item => ({
        date: new Date(item.date || item.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        balance: Math.round(item.balance || item.amount || item.projected_balance || 0),
        day: new Date(item.date || item.timestamp).toLocaleDateString('en-US', { weekday: 'short' })
      }));
    }

    // If no balance data, try to generate from summary data
    if (summary && currentBalance) {
      const days = timeframe === '7' ? 7 : timeframe === '90' ? 90 : 30;
      const dailyChange = summary.net_change ? summary.net_change / days : 0;
      
      return Array.from({ length: days }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() + i);
        return {
          date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          balance: Math.round(currentBalance + (dailyChange * i)),
          day: date.toLocaleDateString('en-US', { weekday: 'short' })
        };
      });
    }

    // If still no data, return empty array
    return [];
  }, [forecast, summary, currentBalance, timeframe]);

  // Generate expense breakdown from real spending analytics
  const expenseBreakdown = React.useMemo(() => {
    // Use real spending breakdown from analytics API
    if (spendingBreakdown && Array.isArray(spendingBreakdown) && spendingBreakdown.length > 0) {
      return spendingBreakdown.map(item => ({
        name: item.category || item.name,
        value: Math.round(item.amount || item.value || 0),
        color: item.color || '#4f46e5'
      }));
    }

    // Use categories from analytics if available
    if (categories && Array.isArray(categories) && categories.length > 0) {
      const total = totalSpending || 0;
      const colors = ['#4f46e5', '#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#6b7280', '#8b5cf6', '#ef4444'];
      
      return categories.map((category, index) => ({
        name: category.name || category,
        value: Math.round((category.amount || category.percentage || 0) * total / 100),
        color: colors[index % colors.length]
      }));
    }

    // Only use forecast data if it has actual spending breakdown
    if (forecast?.spending_breakdown && Array.isArray(forecast.spending_breakdown)) {
      return forecast.spending_breakdown.map(item => ({
        name: item.category || item.name,
        value: Math.round(item.amount || item.value || 0),
        color: item.color || '#4f46e5'
      }));
    }

    // Return empty array if no real data available
    return [];
  }, [spendingBreakdown, categories, totalSpending, forecast]);

  const runScenario = async () => {
    if (!scenarioAmount || isNaN(scenarioAmount)) {
      toast.error('Please enter a valid amount');
      return;
    }
    
    setIsLoadingScenario(true);
    try {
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
      
      const response = await CashFlowService.createScenario(payload);
      const impactAnalysis = response?.data?.impact_analysis;
      
      setScenarioResult({
        can_afford: impactAnalysis?.can_afford || true,
        impact: impactAnalysis?.impact || 'Scenario created successfully.',
        recommendation: impactAnalysis?.recommendation || 'Review the forecast panel for detailed impact.',
        alternative: impactAnalysis?.alternative || null,
      });
      
      toast.success('Scenario analysis completed!');
    } catch (error) {
      console.error("Error running scenario:", error);
      toast.error('Failed to analyze scenario. Please try again.');
    } finally {
      setIsLoadingScenario(false);
    }
  };

<<<<<<< HEAD
=======

>>>>>>> f6c301c8c5d1b0b58dcb296623a8c8580a2bab3b
  // Show loading state
  if (forecastLoading || analyticsLoading) {
    return (
      <div className="min-h-screen p-6 space-y-6 bg-slate-50">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex items-center justify-center h-64">
            <div className="flex items-center gap-3">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
              <span className="text-lg text-gray-600">Loading live cash flow and spending data...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

<<<<<<< HEAD
  // Show error state
  if (forecastError || analyticsError) {
=======

  // Show error state when API fails
  if (forecastError) {
>>>>>>> f6c301c8c5d1b0b58dcb296623a8c8580a2bab3b
    return (
      <div className="min-h-screen p-6 space-y-6 bg-slate-50">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Unable to Load Live Data</h2>
            <p className="text-gray-600 mb-4">Failed to connect to the backend API.</p>
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 max-w-md">
              <p className="text-sm text-red-800">
                <strong>Cash Flow Error:</strong> {forecastError?.message || forecastError || 'None'}
              </p>
              <p className="text-sm text-red-800 mt-1">
                <strong>Analytics Error:</strong> {analyticsError?.message || analyticsError || 'None'}
              </p>
              <p className="text-xs text-red-600 mt-2">
                Please check your backend connection and try again.
              </p>
            </div>
            <div className="mt-4 space-y-2">
              <Button 
                onClick={refetchForecast}
                className="mr-2"
                variant="outline"
              >
                Retry Cash Flow
              </Button>
              <Button 
                onClick={refetchAnalytics}
                variant="outline"
              >
                Retry Analytics
              </Button>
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
            {/* Status indicator */}
            <div className="flex items-center gap-2 mt-2">
              <div className={`w-2 h-2 rounded-full ${forecastLoading || analyticsLoading ? 'bg-yellow-500' : forecastError || analyticsError ? 'bg-red-500' : 'bg-green-500'}`}></div>
              <span className="text-xs text-gray-500">
                {forecastLoading || analyticsLoading ? 'Loading...' : forecastError || analyticsError ? 'Error loading data' : 'Data loaded successfully'}
              </span>
              {!forecastLoading && !analyticsLoading && !forecastError && !analyticsError && (forecast || spendingData) && (
                <Badge variant="secondary" className="bg-green-100 text-green-800 border-green-200 ml-2">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Live Data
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
                      {forecast?.insights?.[0] || 'AI-powered financial forecasting'}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">Cash Runway</p>
                  <p className="text-xl font-bold text-green-600">
                    {forecast?.summary?.runway_months ? `${forecast.summary.runway_months * 30} days` : 'Not available'}
                  </p>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80 mb-6">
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

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-slate-50 rounded-lg p-4 border">
                  <div className="flex items-center gap-2 mb-2 text-gray-600">
                    <ArrowUpRight className="w-4 h-4 text-green-600" />
                    <span>Income Forecast</span>
                  </div>
                  <p className="text-2xl font-bold text-gray-800">
                    ${(forecast?.summary?.total_income || 0).toLocaleString()}
                  </p>
                </div>

                <div className="bg-slate-50 rounded-lg p-4 border">
                  <div className="flex items-center gap-2 mb-2 text-gray-600">
                    <ArrowDownRight className="w-4 h-4 text-red-600" />
                    <span>Expense Forecast</span>
                  </div>
                  <p className="text-2xl font-bold text-gray-800">
                    ${(forecast?.summary?.total_expenses || 0).toLocaleString()}
                  </p>
                </div>

                <div className="bg-slate-50 rounded-lg p-4 border">
                  <div className="flex items-center gap-2 mb-2 text-gray-600">
                    <TrendingUp className="w-4 h-4 text-indigo-600" />
                    <span>Net Change</span>
                  </div>
                  <p className={`text-2xl font-bold ${(forecast?.summary?.net_change || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {(forecast?.summary?.net_change || 0) >= 0 ? '+' : ''}${(forecast?.summary?.net_change || 0).toLocaleString()}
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
                {forecast?.risk_factors && forecast.risk_factors.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-gray-800 font-medium">Risk Factors</h4>
                    {forecast.risk_factors.map((risk, index) => (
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
                  {spendingData && (
                    <Badge variant="secondary" className="bg-green-100 text-green-800 border-green-200">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Live Data
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-center gap-6">
                {expenseBreakdown.length > 0 ? (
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
        {forecast?.insights && forecast.insights.length > 0 && (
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
                  {forecast.insights.map((insight, index) => (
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
