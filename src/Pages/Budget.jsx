import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Map, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  AlertTriangle,
  AlertCircle,
  CheckCircle,
  BarChart3,
  Loader2,
  Target,
  Calendar,
  Activity,
  PieChart,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Shield,
  Brain,
  Zap
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Input } from '../components/ui/input';
// import { TransactionService } from '../services/api/transactionService';
// import { CashFlowService } from '../services/api/cashFlowService';
import { useAuth } from '../services/auth/AuthContext';
import { useFinancialDataContext } from '../contexts/FinancialDataContext';
// import { useBills } from '../hooks/useBills';
import { useGoals } from '../hooks/useGoals';
// Use centralized transactions from FinancialDataContext to avoid duplicate fetching and unstable references
// import { useReceipts } from '../hooks/useReceipts';
import { toast } from 'react-hot-toast';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip, BarChart, Bar, PieChart as RechartsPieChart, Pie, Cell, LineChart, Line } from 'recharts';
import FloatingChatButton from '../components/chat/FloatingChatButton';

export default function Budget() {
  // State for data
  const [budgetData, setBudgetData] = useState(null);
  const [actualSpending, setActualSpending] = useState(null);
  const [categoryBreakdown, setCategoryBreakdown] = useState(null);
  const [comparisons, setComparisons] = useState([]); // week/month/year snapshot cards
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeframe, setTimeframe] = useState('month'); // week, month, year
  const [selectedCategory, setSelectedCategory] = useState('all');
  
  // State for collapsible sections
  const [isBudgetOverviewExpanded, setIsBudgetOverviewExpanded] = useState(true);
  const [isCategoryBreakdownExpanded, setIsCategoryBreakdownExpanded] = useState(true);
  const [isTrendsExpanded, setIsTrendsExpanded] = useState(false);
  
  // Get auth context
  const { user } = useAuth();
  const { transactions: contextTransactions, transactionsLoading } = useFinancialDataContext();
  // Avoid triggering extra network requests on this page; rely on context for core data.
  // If/when goals are provided via context, wire them similarly to transactions.
  // const { data: goalsData, loading: goalsLoading } = useGoals();
  // Bills are only used for display elsewhere in Budget; avoid fetching here to prevent extra calls
  // const { data: billsData, loading: billsLoading } = useBills();
  
  // Extract data from hooks
  // Use context-provided transactions (already merged/deduped)
  const transactions = Array.isArray(contextTransactions) ? contextTransactions : [];
  const bills = [];
  const goals = React.useMemo(() => [], []);

  // Calculate budget vs actual data
  // Stable callback to prevent re-creations across renders
  const calculateBudgetData = React.useCallback(() => {
    try {
      console.log('🔄 Budget - Calculating budget data:', {
        transactions: transactions?.length || 0,
        goals: goals?.length || 0,
        timeframe
      });

      if (!Array.isArray(transactions) || !Array.isArray(goals)) {
        console.log('⚠️ Budget - Missing data:', { transactions: !!transactions, goals: !!goals });
        setBudgetData(null);
        setActualSpending(null);
        setCategoryBreakdown(null);
        return;
      }

      const now = new Date();
      let startDate, endDate;
      
      switch (timeframe) {
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          endDate = now;
          break;
        case 'month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          endDate = now;
          break;
        case 'year':
          startDate = new Date(now.getFullYear(), 0, 1);
          endDate = now;
          break;
        default:
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          endDate = now;
      }

      // Filter transactions by date range
      const filteredTransactions = (transactions || []).filter(transaction => {
        if (!transaction || (!transaction.date && !transaction.createdAt)) return false;
        const transactionDate = new Date(transaction.date || transaction.createdAt);
        return !isNaN(transactionDate.getTime()) && transactionDate >= startDate && transactionDate <= endDate;
      });

      // Calculate actual spending by category
      const spendingByCategory = {};
      filteredTransactions.forEach(transaction => {
        const amount = parseFloat(transaction.amount) || 0;
        if (amount < 0) { // Only expenses
          const category = transaction.category || transaction.subcategory || 'Other';
          spendingByCategory[category] = (spendingByCategory[category] || 0) + Math.abs(amount);
        }
      });

      // Calculate total spending
      const totalSpending = Object.values(spendingByCategory).reduce((sum, amount) => sum + amount, 0);

      // Calculate budget from goals (assuming goals represent budget targets)
      const totalBudget = (goals || []).reduce((sum, goal) => {
        const targetAmount = parseFloat(goal.targetAmount || goal.target_amount || 0);
        return sum + targetAmount;
      }, 0);

      console.log('📊 Budget - Calculation results:', {
        totalSpending,
        totalBudget,
        spendingByCategory,
        filteredTransactions: filteredTransactions.length
      });

      // Calculate overspending
      const overspending = totalSpending - totalBudget;
      const isOverBudget = overspending > 0;

      // Calculate percentages
      const percentage = totalBudget > 0 ? Math.round((totalSpending / totalBudget) * 100) : 0;
      const widthPercentage = totalBudget > 0 ? Math.min((totalSpending / totalBudget) * 100, 100) : 0;

      setBudgetData({
        totalBudget,
        totalSpending,
        overspending: Math.abs(overspending),
        isOverBudget,
        spendingByCategory,
        timeframe,
        startDate,
        endDate,
        percentage,
        widthPercentage
      });

      setActualSpending({
        transactions: filteredTransactions,
        totalAmount: totalSpending,
        categoryBreakdown: spendingByCategory
      });

      // Calculate category breakdown with safe division
      const categoryBreakdownData = Object.entries(spendingByCategory).map(([category, amount]) => ({
        category,
        amount,
        percentage: totalSpending > 0 ? (amount / totalSpending) * 100 : 0
      }));
      
      setCategoryBreakdown(categoryBreakdownData);

      // Build comparisons for last week, month, year vs current period
      const buildRange = (type) => {
        const now = new Date();
        let start;
        if (type === 'week') start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        else if (type === 'month') start = new Date(now.getFullYear(), now.getMonth(), 1);
        else start = new Date(now.getFullYear(), 0, 1);
        return { start, end: now };
      };

      const calcFor = ({ start, end }) => {
        const tx = (transactions || []).filter(t => {
          const d = new Date(t.date || t.createdAt);
          return !isNaN(d) && d >= start && d <= end;
        });
        const spend = tx.reduce((sum, t) => {
          const amt = parseFloat(t.amount) || 0;
          return amt < 0 ? sum + Math.abs(amt) : sum;
        }, 0);
        const pct = totalBudget > 0 ? Math.round((spend / totalBudget) * 100) : 0;
        return { spend, pct };
      };

      const ranges = [
        { key: 'week', label: 'This Week', ...buildRange('week') },
        { key: 'month', label: 'This Month', ...buildRange('month') },
        { key: 'year', label: 'This Year', ...buildRange('year') },
      ];
      const comps = ranges.map(r => ({
        key: r.key,
        label: r.label,
        ...calcFor(r)
      }));
      setComparisons(comps);
    } catch (error) {
      console.error('Error calculating budget data:', error);
      setError('Failed to calculate budget data');
    }
  }, [transactions, goals, timeframe]);

  useEffect(() => {
    if (Array.isArray(transactions) && Array.isArray(goals)) {
      calculateBudgetData();
      setLoading(false);
    }
  }, [calculateBudgetData, transactions, goals]);

  // Handle loading states (goalsLoading removed to avoid extra dependency churn)
  useEffect(() => {
    if (transactionsLoading) {
      setLoading(true);
    }
  }, [transactionsLoading]);

  const getTimeframeLabel = () => {
    switch (timeframe) {
      case 'week': return 'Last Week';
      case 'month': return 'This Month';
      case 'year': return 'This Year';
      default: return 'Last 30 Days';
    }
  };

  const getBudgetStatusColor = () => {
    if (!budgetData) return 'text-gray-500';
    return budgetData.isOverBudget ? 'text-red-500' : 'text-green-500';
  };

  const getBudgetStatusIcon = () => {
    if (!budgetData) return AlertCircle;
    return budgetData.isOverBudget ? TrendingUp : CheckCircle;
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const getCategoryColor = (index) => {
    const colors = [
      '#8884d8', '#82ca9d', '#ffc658', '#ff7c7c', '#8dd1e1',
      '#d084d0', '#87d068', '#ffb347', '#ff6b6b', '#4ecdc4'
    ];
    return colors[index % colors.length];
  };

  if (loading) {
    return (
      <div className="min-h-screen p-6 bg-[#f2ebfa]">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-center h-64">
            <div className="flex items-center space-x-2">
              <Loader2 className="h-6 w-6 animate-spin text-purple-600" />
              <span className="text-lg font-medium text-gray-600">Loading budget data...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen p-6 bg-[#f2ebfa]">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h2 className="text-xl font-semibold text-gray-900 mb-2">Error Loading Budget Data</h2>
              <p className="text-gray-600 mb-4">{error}</p>
              <Button 
                onClick={() => {
                  setError(null);
                  setLoading(true);
                  calculateBudgetData();
                }}
                variant="outline"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Try Again
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 space-y-4 bg-[#f2ebfa]">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-purple-100 rounded-xl">
                <Map className="h-8 w-8 text-purple-600" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Budget Analysis</h1>
                <p className="text-gray-600">Track your spending against budget goals</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <Select value={timeframe} onValueChange={setTimeframe}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="week">Last Week</SelectItem>
                  <SelectItem value="month">This Month</SelectItem>
                  <SelectItem value="year">This Year</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </motion.div>

        {/* Budget Overview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-4"
        >
          <Card className="border border-gray-200 shadow-sm">
            <CardHeader className="bg-white border-b rounded-t-lg">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center space-x-2">
                  <Target className="h-5 w-5" />
                  <span>Budget Overview - {getTimeframeLabel()}</span>
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsBudgetOverviewExpanded(!isBudgetOverviewExpanded)}
                  className="text-gray-600 hover:bg-gray-100"
                >
                  {isBudgetOverviewExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </Button>
              </div>
            </CardHeader>
            
            <AnimatePresence>
              {isBudgetOverviewExpanded && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <CardContent className="p-4">
                    {budgetData ? (
                      <>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Budget vs Actual */}
                        <div className="text-center">
                          <div className="text-xl font-bold text-gray-900 mb-1">
                            {formatCurrency(budgetData.totalBudget || 0)}
                          </div>
                          <div className="text-xs text-gray-600">Total Budget</div>
                        </div>
                        
                        <div className="text-center">
                          <div className="text-xl font-bold text-gray-900 mb-1">
                            {formatCurrency(budgetData.totalSpending || 0)}
                          </div>
                          <div className="text-xs text-gray-600">Actual Spending</div>
                        </div>
                        
                        <div className="text-center">
                          <div className={`text-xl font-bold mb-1 ${getBudgetStatusColor()}`}>
                            {budgetData.isOverBudget ? '+' : '-'}{formatCurrency(budgetData.overspending || 0)}
                          </div>
                          <div className="text-xs text-gray-600 flex items-center justify-center space-x-1">
                            {React.createElement(getBudgetStatusIcon(), { className: "h-3 w-3" })}
                            <span>{budgetData.isOverBudget ? 'Over Budget' : 'Under Budget'}</span>
                          </div>
                        </div>
                      </div>
                      
                      {/* Progress Bar */}
                      <div className="mt-4">
                        <div className="flex justify-between text-xs text-gray-600 mb-1">
                          <span>Budget Progress</span>
                          <span>{budgetData.percentage || 0}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full transition-all duration-500 ${budgetData.isOverBudget ? 'bg-red-500' : 'bg-green-500'}`}
                            style={{ 
                              width: `${budgetData.widthPercentage || 0}%` 
                            }}
                          />
                        </div>
                      </div>
                      </>
                    ) : (
                      <div className="text-center py-4">
                        <AlertCircle className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                        <p className="text-sm text-gray-600">No budget data available</p>
                      </div>
                    )}
                  </CardContent>
                </motion.div>
              )}
            </AnimatePresence>
          </Card>
        </motion.div>

        {/* Timeline Comparison */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="mb-4"
        >
          <Card className="border border-gray-200 shadow-sm">
            <CardHeader className="bg-white border-b rounded-t-lg">
              <CardTitle className="flex items-center space-x-2">
                <BarChart3 className="h-5 w-5" />
                <span>Spending vs Budget by Timeline</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {comparisons.map((c) => (
                  <div key={c.key} className="rounded-xl bg-white border border-gray-200 shadow-sm overflow-hidden">
                    {/* Header */}
                    <div className="px-4 py-2 flex items-center justify-between bg-gray-50 border-b">
                      <div className="text-xs font-medium text-gray-700">{c.label}</div>
                      <div className={`text-xs px-2 py-0.5 rounded-full ${c.spend > (budgetData?.totalBudget || 0) ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                        {c.spend > (budgetData?.totalBudget || 0) ? 'High' : 'Healthy'}
                      </div>
                    </div>
                    {/* Body */}
                    <div className="px-4 py-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <div className="text-lg font-semibold text-gray-900">{formatCurrency(c.spend)}</div>
                          <div className="text-xs text-gray-500">Actual</div>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-semibold text-gray-900">{formatCurrency(budgetData?.totalBudget || 0)}</div>
                          <div className="text-xs text-gray-500">Budget</div>
                        </div>
                      </div>

                      {/* Bar with remaining indicator */}
                      <div className="mt-3">
                        <div className="flex justify-between text-xs text-gray-600 mb-1">
                          <span>Utilization</span>
                          <span>{c.pct}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-1.5">
                          <div
                            className={`${c.spend > (budgetData?.totalBudget || 0) ? 'bg-red-500' : 'bg-green-500'} h-1.5 rounded-full`}
                            style={{ width: `${Math.min(c.pct, 100)}%` }}
                          />
                        </div>
                        <div className="mt-1 flex items-center justify-between text-xs">
                          <span className={c.spend > (budgetData?.totalBudget || 0) ? 'text-red-600' : 'text-green-600'}>
                            {c.spend > (budgetData?.totalBudget || 0) ? 'Overspending risk' : 'Within budget'}
                          </span>
                          <span className="text-gray-600">Remaining: {formatCurrency(Math.max((budgetData?.totalBudget || 0) - c.spend, 0))}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Floating Chat Button */}
        <FloatingChatButton />
      </div>
    </div>
  );
}
