import React, { useState, useEffect } from "react";
import { CashFlowForecast, Transaction, Bill } from "../entities";
import { InvokeLLM } from "../integrations/Core";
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
  PieChart
} from "lucide-react";
import { motion } from "framer-motion";
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip, PieChart as RechartsPieChart, Pie, Cell } from 'recharts';

export default function CashFlow() {
  const [forecasts, setForecasts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [bills, setBills] = useState([]);
  const [timeframe, setTimeframe] = useState('30');
  const [scenarioAmount, setScenarioAmount] = useState('');
  const [scenarioResult, setScenarioResult] = useState(null);
  const [isLoadingScenario, setIsLoadingScenario] = useState(false);

  // Extended forecast data
  const forecastData = [
    { date: 'Jan 15', balance: 4847, day: 'Today' },
    { date: 'Jan 16', balance: 4727, day: 'Thu' },
    { date: 'Jan 17', balance: 7182, day: 'Fri' },
    { date: 'Jan 18', balance: 7082, day: 'Sat' },
    { date: 'Jan 19', balance: 7032, day: 'Sun' },
    { date: 'Jan 20', balance: 6232, day: 'Mon' },
    { date: 'Jan 21', balance: 6102, day: 'Tue' },
    { date: 'Jan 22', balance: 5972, day: 'Wed' },
    { date: 'Jan 23', balance: 5842, day: 'Thu' },
    { date: 'Jan 24', balance: 8342, day: 'Fri' },
    { date: 'Jan 25', balance: 8242, day: 'Sat' },
    { date: 'Jan 26', balance: 8192, day: 'Sun' },
    { date: 'Jan 27', balance: 7392, day: 'Mon' },
    { date: 'Jan 28', balance: 7262, day: 'Tue' },
  ];

  const expenseBreakdown = [
    { name: 'Housing', value: 1200, color: '#4f46e5' },
    { name: 'Food', value: 400, color: '#10b981' },
    { name: 'Transport', value: 200, color: '#3b82f6' },
    { name: 'Utilities', value: 150, color: '#f59e0b' },
    { name: 'Entertainment', value: 100, color: '#ec4899' },
    { name: 'Other', value: 150, color: '#6b7280' }
  ];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [forecastsData, transactionsData, billsData] = await Promise.all([
        CashFlowForecast.list('-forecast_date', 30),
        Transaction.list('-date', 50),
        Bill.list('-due_date', 20)
      ]);

      setForecasts(forecastsData);
      setTransactions(transactionsData);
      setBills(billsData);
    } catch (error) {
      console.error("Error loading cash flow data:", error);
    }
  };

  const runScenario = async () => {
    if (!scenarioAmount || isNaN(scenarioAmount)) return;
    
    setIsLoadingScenario(true);
    try {
      const result = await InvokeLLM({
        prompt: `Analyze the financial impact of spending $${scenarioAmount} on the current cash flow. 
        Current balance: $4,847
        Monthly income: ~$5,000
        Monthly expenses: ~$2,200
        Upcoming bills in next 7 days: $945
        
        Provide a brief analysis of:
        1. Can they afford this expense?
        2. Impact on cash runway
        3. Recommendations
        
        Keep response under 100 words and be practical.`,
        response_json_schema: {
          type: "object",
          properties: {
            can_afford: { type: "boolean" },
            impact: { type: "string" },
            recommendation: { type: "string" },
            alternative: { type: "string" }
          }
        }
      });

      setScenarioResult(result);
    } catch (error) {
      console.error("Error running scenario:", error);
    } finally {
      setIsLoadingScenario(false);
    }
  };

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
                    <span className="text-xl font-bold text-gray-800">14-Day Cash Flow Forecast</span>
                    <p className="text-sm text-gray-500 font-normal">Next paycheck arrives Friday.</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">Cash Runway</p>
                  <p className="text-xl font-bold text-green-600">47 days</p>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80 mb-6">
                <ResponsiveContainer width="100%" height="100%">
                   <AreaChart data={forecastData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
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
                  <p className="text-2xl font-bold text-gray-800">$5,000</p>
                </div>

                <div className="bg-slate-50 rounded-lg p-4 border">
                  <div className="flex items-center gap-2 mb-2 text-gray-600">
                    <ArrowDownRight className="w-4 h-4 text-red-600" />
                    <span>Expense Forecast</span>
                  </div>
                  <p className="text-2xl font-bold text-gray-800">$1,940</p>
                </div>

                <div className="bg-slate-50 rounded-lg p-4 border">
                  <div className="flex items-center gap-2 mb-2 text-gray-600">
                    <TrendingUp className="w-4 h-4 text-indigo-600" />
                    <span>Net Change</span>
                  </div>
                  <p className="text-2xl font-bold text-green-600">+$3,060</p>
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
                         <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-black" />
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
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
