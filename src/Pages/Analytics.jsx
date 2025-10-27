import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { AnalyticsService } from '../services/api/analyticsService';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { CheckCircle, TrendingUp, DollarSign, BarChart3, FileText, Target } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAuth } from '../services/auth/AuthContext';
import { useBills } from '../hooks/useBills';
import { useGoals } from '../hooks/useGoals';
import { useTransactions } from '../hooks/useTransactions';
import { useReceipts } from '../hooks/useReceipts';

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [period, setPeriod] = useState('monthly');
  const [groupBy, setGroupBy] = useState('category');

  // Get authentication state
  const { isAuthenticated } = useAuth();

  // Real data hooks for comprehensive backend integration
  const { bills: allBills, loading: billsLoading } = useBills({}, isAuthenticated);
  const { goals: allGoals, loading: goalsLoading } = useGoals({}, isAuthenticated);
  const { transactions: allTransactions, loading: transactionsLoading } = useTransactions({ limit: 500 }, isAuthenticated);
  const { allReceipts: allReceipts, loading: receiptsLoading } = useReceipts({}, isAuthenticated);

  // Calculate spending analytics from real backend data
  const calculateSpendingAnalytics = React.useMemo(() => {
    console.log('🔍 Analytics: Calculating spending analytics from real backend data');
    console.log('🔍 Analytics: allBills:', allBills.length, 'allGoals:', allGoals.length, 'allTransactions:', allTransactions.length, 'allReceipts:', allReceipts.length);
    
    // Calculate total spending from bills, goals, and transactions
    const billsTotal = allBills.reduce((sum, bill) => {
      const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
      return sum + amount;
    }, 0);
    
    const goalsTotal = allGoals.reduce((sum, goal) => {
      const contribution = goal.monthly_contribution || goal.monthlyContribution || 0;
      return sum + contribution;
    }, 0);
    
    // Calculate expenses from transactions (negative amounts or positive amounts marked as expenses)
    const transactionsExpenses = allTransactions.reduce((sum, tx) => {
      const amount = Math.abs(Number(tx.amount || 0));
      // Consider all transaction amounts as expenses for spending calculation
      return sum + amount;
    }, 0);
    
    const totalSpending = billsTotal + goalsTotal + transactionsExpenses;
    
    // Calculate total receipts
    const totalReceipts = allReceipts.length;
    
    // Calculate total amount from receipts
    const receiptsTotal = allReceipts.reduce((sum, receipt) => {
      const amount = typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0);
      return sum + amount;
    }, 0);
    
    // Calculate average amount
    const averageAmount = totalReceipts > 0 ? receiptsTotal / totalReceipts : 0;
    
    // Calculate matched transactions (receipts with matched transaction IDs)
    const matchedTransactions = allReceipts.filter(receipt => 
      receipt.matchedTransactionId || receipt.matched_transaction_id
    ).length;
    
    const analytics = {
      totalSpending: Math.round(totalSpending * 100) / 100,
      totalReceipts: totalReceipts,
      averageAmount: Math.round(averageAmount * 100) / 100,
      matchedTransactions: matchedTransactions,
      billsTotal: Math.round(billsTotal * 100) / 100,
      goalsTotal: Math.round(goalsTotal * 100) / 100,
      transactionsTotal: Math.round(transactionsExpenses * 100) / 100,
      receiptsTotal: Math.round(receiptsTotal * 100) / 100
    };
    
    console.log('✅ Analytics: Calculated spending analytics:', analytics);
    return analytics;
  }, [allBills, allGoals, allTransactions, allReceipts]);

  const fetchAnalytics = async () => {
    setLoading(true);
    setError(null);
    try {
      console.log('🔄 Analytics - Fetching analytics data:', { period, groupBy });
      const res = await AnalyticsService.spending({ period, group_by: groupBy });
      console.log('✅ Analytics - Received response:', res);
      setData(res?.data || null);
    } catch (err) {
      console.error('❌ Analytics Error:', err);
      setError(err);
      
      // Check if it's an authentication error
      if (err.message?.includes('Authentication failed') || err.message?.includes('401')) {
        toast.error('Authentication expired. Please refresh the page or log in again.');
        console.log('🔐 Authentication issue detected. Token may be expired.');
      } else {
        toast.error('Failed to load analytics data. Please try again.');
      }
    } finally { 
      setLoading(false); 
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [period, groupBy]);

  // Debug logging
  useEffect(() => {
    console.log('🔍 Analytics Page - Current state:', {
      data: data,
      loading: loading,
      error: error,
      period: period,
      groupBy: groupBy,
      calculateSpendingAnalytics: calculateSpendingAnalytics,
      allBills: allBills.length,
      allGoals: allGoals.length,
      allTransactions: allTransactions.length,
      allReceipts: allReceipts.length
    });
  }, [data, loading, error, period, groupBy, calculateSpendingAnalytics, allBills, allGoals, allTransactions, allReceipts]);

  return (
    <div className="min-h-screen pl-28 pr-6 pt-6 pb-6 space-y-6 bg-[#f2ebfa]">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-end justify-between gap-4 w-full">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Analytics</h1>
            <p className="text-gray-600 mt-1">Financial insights and spending analysis from backend API.</p>
            {/* Status indicator */}
            <div className="flex items-center gap-2 mt-2">
              <div className={`w-2 h-2 rounded-full ${loading ? 'bg-yellow-500' : error ? 'bg-red-500' : 'bg-green-500'}`}></div>
              <span className="text-xs text-gray-500">
                {loading ? 'Loading analytics...' : error ? 'Error loading analytics' : 'Analytics loaded successfully'}
              </span>
              {!loading && !error && data && (
                <Badge variant="secondary" className="bg-green-100 text-green-800 border-green-200 ml-2">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Live Data
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Debug Info */}
        {process.env.NODE_ENV === 'development' && (
          <Card className="bg-yellow-50 border-yellow-200">
            <CardHeader>
              <CardTitle className="text-yellow-800">Debug Info - Live Data Sources</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-yellow-700">
                <p><strong>Loading:</strong> {loading ? 'Yes' : 'No'}</p>
                <p><strong>Error:</strong> {error ? error.message : 'None'}</p>
                <p><strong>Period:</strong> {period}</p>
                <p><strong>Group By:</strong> {groupBy}</p>
                <p><strong>Token Status:</strong> {localStorage.getItem('ankfin_token') ? '✅ Present' : '❌ Missing'}</p>
                
                <div className="mt-4">
                  <p><strong>Live Data Sources:</strong></p>
                  <p>• Bills: {allBills.length} items</p>
                  <p>• Goals: {allGoals.length} items</p>
                  <p>• Transactions: {allTransactions.length} items</p>
                  <p>• Receipts: {allReceipts.length} items</p>
                </div>
                
                <div className="mt-4">
                  <p><strong>Calculated Analytics:</strong></p>
                  <p>• Total Spending: ${calculateSpendingAnalytics.totalSpending}</p>
                  <p>• Total Receipts: {calculateSpendingAnalytics.totalReceipts}</p>
                  <p>• Average Amount: ${calculateSpendingAnalytics.averageAmount}</p>
                  <p>• Matched Transactions: {calculateSpendingAnalytics.matchedTransactions}</p>
                </div>
                
                <p><strong>Raw API Data:</strong></p>
                <pre className="bg-yellow-100 p-2 rounded text-xs overflow-auto max-h-32">
                  {JSON.stringify(data, null, 2)}
                </pre>
                <div className="mt-4 space-y-2">
                  <Button 
                    onClick={() => {
                      console.log('🔄 Manual refresh triggered');
                      fetchAnalytics();
                    }}
                    size="sm"
                    variant="outline"
                    className="mr-2"
                  >
                    Refresh Data
                  </Button>
                  <Button 
                    onClick={() => {
                      console.log('🔐 Setting fresh token...');
                      const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI0YzdjZGI3Ni03YzU1LTQwNDMtODc5NC03Mjk5YzliNDBlNTQiLCJpYXQiOjE3NTY2NDk5MDcsImV4cCI6MTc1NjY1MDgwN30.mjIFD9f_kSVbr3Z-GILUs_rfYs44v6p6fpdHr4SOZ7Q";
                      const refreshToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI0YzdjZGI3Ni03YzU1LTQwNDMtODc5NC03Mjk5YzliNDBlNTQiLCJpYXQiOjE3NTY2NDk5MDcsImV4cCI6MTc1NzI1NDcwN30.LJo3piUk1PL4E-jS6kZJSAYvdkHOq7rPpzC5Bd2duY0";
                      localStorage.setItem('ankfin_token', token);
                      localStorage.setItem('ankfin_refresh_token', refreshToken);
                      toast.success('Token updated! Refreshing data...');
                      setTimeout(() => fetchAnalytics(), 1000);
                    }}
                    size="sm"
                    variant="outline"
                  >
                    Set Fresh Token
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Spending Analytics Cards */}
        <Card className="border-0 shadow-sm bg-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <BarChart3 className="w-6 h-6 text-indigo-600" />
              <span className="text-xl font-bold text-gray-800">Spending Analytics</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Total Spending */}
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-blue-600">Total Spending</p>
                    <p className="text-2xl font-bold text-blue-900">${calculateSpendingAnalytics.totalSpending || 0}</p>
                  </div>
                  <DollarSign className="w-8 h-8 text-blue-600" />
                </div>
              </div>

              {/* Total Receipts */}
              <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-green-600">Total Receipts</p>
                    <p className="text-2xl font-bold text-green-900">{calculateSpendingAnalytics.totalReceipts || 0}</p>
                  </div>
                  <FileText className="w-8 h-8 text-green-600" />
                </div>
              </div>

              {/* Average Amount */}
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-purple-600">Average Amount</p>
                    <p className="text-2xl font-bold text-purple-900">${calculateSpendingAnalytics.averageAmount || 0}</p>
                  </div>
                  <TrendingUp className="w-8 h-8 text-purple-600" />
                </div>
              </div>

              {/* Matched Transactions */}
              <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-orange-600">Matched Transactions</p>
                    <p className="text-2xl font-bold text-orange-900">{calculateSpendingAnalytics.matchedTransactions || 0}</p>
                  </div>
                  <Target className="w-8 h-8 text-orange-600" />
                </div>
              </div>
            </div>

            {/* View Insights Button */}
            <div className="mt-6">
              <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white">
                View Insights & Risks
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Analytics Chart */}
        <Card className="border-0 shadow-sm bg-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-indigo-600" />
              Spending Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3 mb-4">
              <div className="w-40">
                <Select value={period} onValueChange={setPeriod}>
                  <SelectTrigger><SelectValue placeholder="Period" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="w-48">
                <Select value={groupBy} onValueChange={setGroupBy}>
                  <SelectTrigger><SelectValue placeholder="Group by" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="category">Category</SelectItem>
                    <SelectItem value="merchant">Merchant</SelectItem>
                    <SelectItem value="day">Day</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            {loading ? (
              <div className="h-72 flex items-center justify-center">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto mb-2"></div>
                  <p className="text-gray-500">Loading analytics...</p>
                </div>
              </div>
            ) : error ? (
              <div className="h-72 flex items-center justify-center">
                <div className="text-center">
                  <div className="text-red-500 mb-4">
                    <BarChart3 className="w-12 h-12 mx-auto" />
                  </div>
                  <p className="text-gray-600 mb-4">Failed to load analytics data</p>
                  <Button onClick={fetchAnalytics} variant="outline">
                    Retry
                  </Button>
                </div>
              </div>
            ) : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.spending_by_category || []} margin={{ left: 20, right: 10 }}>
                    <XAxis dataKey="category" tickLine={false} axisLine={false} />
                    <YAxis tickLine={false} axisLine={false} />
                    <Tooltip />
                    <Bar dataKey="amount" fill="#4f46e5" radius={[4,4,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}


