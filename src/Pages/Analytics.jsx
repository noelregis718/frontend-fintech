import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { AnalyticsService } from '../services/api/analyticsService';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { CheckCircle, TrendingUp, DollarSign, BarChart3 } from 'lucide-react';
import { toast } from 'react-hot-toast';

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [period, setPeriod] = useState('monthly');
  const [groupBy, setGroupBy] = useState('category');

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
      groupBy: groupBy
    });
  }, [data, loading, error, period, groupBy]);

  return (
    <div className="min-h-screen p-6 bg-slate-50">
      <div className="max-w-6xl mx-auto space-y-6">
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
              <CardTitle className="text-yellow-800">Debug Info</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-yellow-700">
                <p><strong>Loading:</strong> {loading ? 'Yes' : 'No'}</p>
                <p><strong>Error:</strong> {error ? error.message : 'None'}</p>
                <p><strong>Period:</strong> {period}</p>
                <p><strong>Group By:</strong> {groupBy}</p>
                <p><strong>Token Status:</strong> {localStorage.getItem('ankfin_token') ? '✅ Present' : '❌ Missing'}</p>
                <p><strong>Raw Data:</strong></p>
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

        {/* Analytics Content */}
        <Card className="border-0 shadow-sm bg-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-indigo-600" />
              Spending Analytics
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


