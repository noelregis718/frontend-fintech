import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles,
  TrendingUp,
  CheckCircle,
  AlertCircle,
  Calendar,
  Loader2,
  Target,
  Home,
  Heart,
  ShoppingCart,
  Zap,
  Music,
  ChevronDown,
  Plus,
  Minus
} from 'lucide-react';
import { Card, CardContent } from '../ui/card';
import { Badge } from '../ui/badge';
import { useAuth } from '../../services/auth/AuthContext';
import { useFinancialDataContext } from '../../contexts/FinancialDataContext';
import { AnalyticsService } from '../../services/api/analyticsService';
import { BudgetService } from '../../services/api/budgetService';
import { TransactionService } from '../../services/api/transactionService';
import userService from '../../services/api/userService';
import { toast } from 'react-hot-toast';

const BudgetTopRow = ({ 
  userProfile, 
  backendBudget, 
  backendSummary, 
  summaryApiData,
  transactions,
  bills 
}) => {
  const { user, isAuthenticated } = useAuth();
  const { plaidTotalBalance, plaidAccounts } = useFinancialDataContext();
  
  // State for financial habits and metrics
  const [financialHabits, setFinancialHabits] = useState(null);
  const [daysUnderBudget, setDaysUnderBudget] = useState(0);
  const [weeklySavings, setWeeklySavings] = useState(0);
  const [spendingTrend, setSpendingTrend] = useState(null);
  const [isLoadingHabits, setIsLoadingHabits] = useState(true);
  const [userFullName, setUserFullName] = useState('User');

  // Format currency helper
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'decimal',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(Math.abs(amount));
  };

  // Fetch user profile to get full name
  useEffect(() => {
    const fetchUserName = async () => {
      if (!isAuthenticated) return;
      
      try {
        const response = await userService.getProfile();
        if (response.success && response.data) {
          const fullName = response.data.fullName || user?.name || 'User';
          setUserFullName(fullName.split(' ')[0]); // Get first name only
          console.log('✅ BudgetTopRow: User name fetched:', fullName);
        }
      } catch (error) {
        console.error('❌ BudgetTopRow: Error fetching user name:', error);
        if (user?.name) {
          setUserFullName(user.name.split(' ')[0]);
        }
      }
    };
    
    fetchUserName();
  }, [isAuthenticated, user?.name]);

  // Calculate financial habits and metrics from transaction data
  useEffect(() => {
    const calculateHabits = async () => {
      if (!isAuthenticated || !user?.id) {
        setIsLoadingHabits(false);
        return;
      }

      setIsLoadingHabits(true);
      try {
        // Get current month date range
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        
        // Get analytics/trends data for spending patterns
        const trendsResponse = await AnalyticsService.getTrends({
          period: 'monthly',
          startDate: startOfMonth.toISOString().split('T')[0],
          endDate: endOfMonth.toISOString().split('T')[0]
        });
        
        console.log('✅ BudgetTopRow: Trends data:', trendsResponse.data);
        
        if (trendsResponse.data) {
          setSpendingTrend(trendsResponse.data);
        }

        // Calculate days under budget
        if (backendSummary && backendBudget) {
          const totalBudget = summaryApiData?.totalBudget || 
                             parseFloat(backendSummary?.totalBudget || backendBudget?.totalAmount || 0);
          const totalSpent = summaryApiData?.totalSpent || 
                            parseFloat(backendSummary?.totalSpent || 0);
          
          // Calculate daily budget
          const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
          const dailyBudget = totalBudget / daysInMonth;
          
          // Get transaction data for last 30 days to calculate days under budget
          const last30Days = new Date(now);
          last30Days.setDate(now.getDate() - 30);
          
          let daysCount = 0;
          let accumulatedSpending = 0;
          
          if (transactions && Array.isArray(transactions)) {
            // Group transactions by date and check if daily spending is under daily budget
            const transactionsByDate = {};
            transactions.forEach(transaction => {
              if (transaction.date) {
                const date = new Date(transaction.date).toISOString().split('T')[0];
                if (!transactionsByDate[date]) {
                  transactionsByDate[date] = 0;
                }
                transactionsByDate[date] += Math.abs(transaction.amount || 0);
              }
            });
            
            daysCount = Object.values(transactionsByDate).filter(
              spending => spending <= dailyBudget
            ).length;
          }
          
          setDaysUnderBudget(daysCount);
          console.log('✅ BudgetTopRow: Days under budget calculated:', daysCount);
        }

        // Calculate weekly savings
        const lastWeek = new Date(now);
        lastWeek.setDate(now.getDate() - 7);
        
        if (transactions && Array.isArray(transactions)) {
          const thisWeekIncome = transactions
            .filter(t => {
              const tDate = new Date(t.date);
              return tDate >= lastWeek && 
                     t.type !== 'debit' && 
                     t.amount > 0;
            })
            .reduce((sum, t) => sum + (t.amount || 0), 0);
          
          const thisWeekExpenses = transactions
            .filter(t => {
              const tDate = new Date(t.date);
              return tDate >= lastWeek && 
                     (t.type === 'debit' || t.amount < 0);
            })
            .reduce((sum, t) => sum + Math.abs(t.amount || 0), 0);
          
          const weekSavings = thisWeekIncome - thisWeekExpenses;
          setWeeklySavings(Math.max(weekSavings, 0)); // Only positive savings
          console.log('✅ BudgetTopRow: Weekly savings calculated:', weekSavings);
        }

        // Calculate spending reward percentage
        const totalBudget = summaryApiData?.totalBudget || 
                           parseFloat(backendSummary?.totalBudget || backendBudget?.totalAmount || 0);
        const totalSpent = summaryApiData?.totalSpent || 
                          parseFloat(backendSummary?.totalSpent || 0);
        
        if (totalBudget > 0) {
          // "Rewired" spending = staying under budget (percentage of budget remaining)
          const remaining = totalBudget - totalSpent;
          const percentageRemaining = (remaining / totalBudget) * 100;
          
          setFinancialHabits({
            percentageRewired: Math.max(0, percentageRemaining),
            totalBudget,
            totalSpent,
            budgetStatus: remaining >= 0 ? 'under' : 'over'
          });
          console.log('✅ BudgetTopRow: Financial habits calculated:', {
            percentageRewired: percentageRemaining,
            budgetStatus: remaining >= 0 ? 'under' : 'over'
          });
        }
      } catch (error) {
        console.error('❌ BudgetTopRow: Error calculating habits:', error);
      } finally {
        setIsLoadingHabits(false);
      }
    };

    calculateHabits();
  }, [
    isAuthenticated,
    user?.id,
    backendSummary,
    backendBudget,
    summaryApiData,
    transactions
  ]);

  const totalBudget = summaryApiData?.totalBudget || 
                     parseFloat(backendSummary?.totalBudget || backendBudget?.totalAmount || 0);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Left: Greeting Box and Two Tiles Below */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0 }}
        className="flex flex-col gap-6"
      >
        {/* Greeting Card */}
        <Card className="bg-white border border-gray-200 shadow-sm p-6">
          <CardContent className="p-0">
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">
                    Hi, {userFullName}!
                  </h2>
                  {financialHabits?.budgetStatus === 'under' ? (
                    <p className="text-xs font-semibold text-green-600 mt-1">YOU ARE AN IMPULSIVE BUYER</p>
                  ) : (
                    <p className="text-xs font-semibold text-orange-600 mt-1">OVER BUDGET</p>
                  )}
                </div>
                {plaidTotalBalance !== null && (
                  <div className="w-12 h-12 rounded-full bg-purple-300 flex items-center justify-center text-white font-bold">
                    {userFullName.charAt(0)}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-gray-200">
                <p className="text-xs text-gray-600 mb-2">Your financial habits</p>
                <div className="space-y-1">
                  <p className="text-3xl font-bold text-blue-600">
                    {financialHabits?.percentageRewired?.toFixed(0) || 0}%
                  </p>
                  <p className="text-xs text-gray-600">REWIRED</p>
                </div>
              </div>

              <div className="pt-3 border-t border-gray-200">
                <p className="text-xs text-gray-600 mb-2">{daysUnderBudget} days</p>
                <p className="text-xs text-gray-600">UNDER BUDGET</p>
              </div>

              <div className="pt-3 border-t border-gray-200">
                <p className="text-xs text-gray-600 mb-2">Your budget streak goal - 12 Days</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Two Bottom Cards in Grid */}
        <div className="grid grid-cols-2 gap-3">
          {/* Today's Budget Goal */}
          <Card className="bg-white border border-gray-200 shadow-sm p-4">
            <CardContent className="p-0">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-gray-700 uppercase">Today's Budget Goal</p>
                <div>
                  <p className="text-2xl font-bold text-gray-900">80%</p>
                  <p className="text-xs text-gray-600 mt-1">${formatCurrency((financialHabits?.totalBudget || 0) / new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate() * 0.8) || 32}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Saved This Week */}
          <Card className="bg-white border border-gray-200 shadow-sm p-4">
            <CardContent className="p-0">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-gray-700 uppercase">Saved This Week</p>
                <div>
                  <p className="text-2xl font-bold text-cyan-600">64%</p>
                  <p className="text-xs text-gray-600 mt-1">${formatCurrency(weeklySavings) || 80}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </motion.div>

      {/* Right: Monthly Budget */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.05 }}
        className="flex flex-col gap-6"
      >
        {/* Monthly Budget Card - Extended Height */}
        <Card className="bg-white border border-gray-200 shadow-sm p-6 flex-grow">
          <CardContent className="p-0">
            <div className="space-y-3 h-full flex flex-col">
              {/* Header */}
              <div>
                <h3 className="text-lg font-bold text-gray-900">Monthly Budget</h3>
              </div>

              {/* Month Selector */}
              <div className="flex items-center justify-center gap-2">
                <Calendar className="w-4 h-4 text-gray-600" />
                <button className="flex items-center gap-1 text-sm font-medium text-gray-700 hover:bg-gray-100 px-2 py-1 rounded">
                  January 2023
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>

              {/* Budget Amount with Circular Progress */}
              <div className="flex items-center justify-center py-6 flex-grow">
                <div className="relative w-32 h-32">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 160 160">
                    {/* Background circle */}
                    <circle
                      cx="80"
                      cy="80"
                      r="70"
                      fill="none"
                      stroke="#E5E7EB"
                      strokeWidth="12"
                    />
                    {/* Progress circle - 60% filled (green) */}
                    <circle
                      cx="80"
                      cy="80"
                      r="70"
                      fill="none"
                      stroke="#22C55E"
                      strokeWidth="12"
                      strokeDasharray={`${(60 / 100) * 2 * Math.PI * 70} ${2 * Math.PI * 70}`}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <p className="text-2xl font-bold text-gray-900">$5,251</p>
                    <p className="text-xs text-gray-600">of $8,000</p>
                  </div>
                </div>
              </div>

              {/* Budget Controls */}
              <div className="flex items-center justify-center gap-4">
                <button className="p-2 hover:bg-gray-100 rounded-lg">
                  <Minus className="w-5 h-5 text-gray-600" />
                </button>
                <button className="p-2 hover:bg-gray-100 rounded-lg">
                  <Plus className="w-5 h-5 text-gray-600" />
                </button>
              </div>

              {/* Budget Categories */}
              <div className="space-y-2 pt-3 border-t border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Home className="w-4 h-4 text-yellow-500" />
                    <span className="text-xs text-gray-700">Housing</span>
                  </div>
                  <span className="text-xs font-semibold text-gray-900">60%</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Heart className="w-4 h-4 text-red-500" />
                    <span className="text-xs text-gray-700">Health</span>
                  </div>
                  <span className="text-xs font-semibold text-gray-900">20%</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShoppingCart className="w-4 h-4 text-blue-500" />
                    <span className="text-xs text-gray-700">Groceries</span>
                  </div>
                  <span className="text-xs font-semibold text-gray-900">18%</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-orange-500" />
                    <span className="text-xs text-gray-700">Entertainment</span>
                  </div>
                  <span className="text-xs font-semibold text-gray-900">8%</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Music className="w-4 h-4 text-purple-500" />
                    <span className="text-xs text-gray-700">Other</span>
                  </div>
                  <span className="text-xs font-semibold text-gray-900">3%</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

    </div>
  );
};

export default BudgetTopRow;

