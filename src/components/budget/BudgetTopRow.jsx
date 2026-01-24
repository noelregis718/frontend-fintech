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
import { AnimatedCircularProgressBar } from '../ui/animated-circular-progress-bar';
import { useAuth } from '../../services/auth/AuthContext';
import { useFinancialDataContext } from '../../contexts/FinancialDataContext';
import { AnalyticsService } from '../../services/api/analyticsService';
import { BudgetService } from '../../services/api/budgetService';
import { TransactionService } from '../../services/api/transactionService';
import userService from '../../services/api/userService';
import { toast } from 'react-hot-toast';
import {
  isCreditTransaction,
  isDebitTransaction,
  isTransferTransaction,
  getTransactionAmountAbs
} from '../../utils/transactionClassification';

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

        // Calculate weekly savings - only real Plaid income and expenses (exclude transfers)
        const lastWeek = new Date(now);
        lastWeek.setDate(now.getDate() - 7);
        lastWeek.setHours(0, 0, 0, 0);

        if (transactions && Array.isArray(transactions)) {
          // Calculate real income (credits only, exclude transfers)
          const thisWeekIncome = transactions
            .filter(t => {
              const tDate = new Date(t.date);
              tDate.setHours(0, 0, 0, 0);
              return tDate >= lastWeek &&
                isCreditTransaction(t) &&
                !isTransferTransaction(t);
            })
            .reduce((sum, t) => sum + getTransactionAmountAbs(t), 0);

          // Calculate real expenses (debits only, exclude transfers)
          const thisWeekExpenses = transactions
            .filter(t => {
              const tDate = new Date(t.date);
              tDate.setHours(0, 0, 0, 0);
              return tDate >= lastWeek &&
                isDebitTransaction(t) &&
                !isTransferTransaction(t);
            })
            .reduce((sum, t) => sum + getTransactionAmountAbs(t), 0);

          const weekSavings = thisWeekIncome - thisWeekExpenses;
          setWeeklySavings(Math.max(weekSavings, 0)); // Only positive savings
          console.log('✅ BudgetTopRow: Weekly savings calculated:', {
            income: thisWeekIncome,
            expenses: thisWeekExpenses,
            savings: weekSavings
          });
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
        <div className="relative rounded-2xl overflow-hidden">
          {/* Enhanced glossy / frosted glass effect */}
          <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-2xl pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
          <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />

          <Card className="relative z-10 bg-transparent border-0 shadow-none p-0">
            <CardContent className="p-6">
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                      Hi, {userFullName}!
                    </h2>
                    {financialHabits?.budgetStatus === 'under' ? (
                      <p className="text-xs font-semibold text-green-600 mt-1">Spending Analysis</p>
                    ) : (
                      <p className="text-xs font-semibold text-orange-600 mt-1">Over Budget</p>
                    )}
                  </div>
                  {plaidTotalBalance !== null && (
                    <div className="w-12 h-12 rounded-full bg-purple-300 flex items-center justify-center text-white font-bold">
                      {userFullName.charAt(0)}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-gray-200">
                  <p className="text-sm font-semibold mb-4" style={{ color: '#1b3c59' }}>
                    Your financial habits
                  </p>

                  {/* REWIRED Percentage */}
                  <div style={{ marginBottom: "16px" }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "48px",
                          lineHeight: "1",
                          fontWeight: 500,
                          color: "#2f6fb3",
                        }}
                      >
                        {financialHabits?.percentageRewired?.toFixed(0) || 0}
                      </span>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "center",
                          alignItems: "flex-start",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "18px",
                            lineHeight: "1.1",
                            color: "#2f6fb3",
                          }}
                        >
                          %
                        </span>
                        <span
                          style={{
                            fontSize: "11px",
                            letterSpacing: "1.4px",
                            textTransform: "capitalize",
                            color: "#7b8ba5",
                            marginTop: "2px",
                          }}
                        >
                          Rewired
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* UNDER BUDGET Days */}
                  <div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "40px",
                          lineHeight: "1",
                          fontWeight: 500,
                          color: "#2f6fb3",
                        }}
                      >
                        {daysUnderBudget}
                      </span>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "center",
                          alignItems: "flex-start",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "16px",
                            lineHeight: "1.1",
                            color: "#2f6fb3",
                          }}
                        >
                          days
                        </span>
                        <span
                          style={{
                            fontSize: "11px",
                            letterSpacing: "1.4px",
                            textTransform: "capitalize",
                            color: "#7b8ba5",
                            marginTop: "2px",
                          }}
                        >
                          Under Budget
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-200">
                  <p className="text-xs text-gray-600 mb-2">Your budget streak goal - 12 Days</p>
                  {/* Progress Bar */}
                  <div className="w-full">
                    <div
                      style={{
                        width: "100%",
                        height: "8px",
                        backgroundColor: "#E5E7EB",
                        borderRadius: "4px",
                        overflow: "hidden",
                        position: "relative",
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.min((daysUnderBudget / 12) * 100, 100)}%`,
                          height: "100%",
                          backgroundColor: "#3B82F6",
                          borderRadius: "4px",
                          transition: "width 0.3s ease",
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Two Bottom Cards in Grid */}
        <div className="grid grid-cols-2 gap-3">
          {/* Today's Budget Goal */}
          <div className="relative rounded-2xl overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />

            <Card className="relative z-10 bg-transparent border-0 shadow-none p-2">
              <CardContent className="p-0">
                <div className="flex flex-col items-center h-full min-h-[130px]">
                  <p className="text-[9px] font-semibold text-gray-700 w-full text-center mb-6">Today's Budget Goal</p>
                  <div className="flex flex-col items-center flex-grow justify-end pb-2">
                    {(() => {
                      const dailyBudget = (financialHabits?.totalBudget || 0) / new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate() || 40;
                      const spentToday = dailyBudget * 0.8 || 32;
                      const todayPercent = (spentToday / dailyBudget) * 100;
                      return (
                        <>
                          <div className="relative" style={{ width: '60px', height: '60px' }}>
                            <AnimatedCircularProgressBar
                              max={100}
                              min={0}
                              value={todayPercent}
                              gaugePrimaryColor="rgb(59 130 246)"
                              gaugeSecondaryColor="#E5E7EB"
                              className="!w-[60px] !h-[60px] !text-[11px]"
                            />
                          </div>
                          <p className="text-[9px] text-gray-600 mt-2 text-center">
                            ${formatCurrency(spentToday)} of ${formatCurrency(dailyBudget)}
                          </p>
                        </>
                      );
                    })()}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Saved This Week */}
          <div className="relative rounded-2xl overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
            <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />

            <Card className="relative z-10 bg-transparent border-0 shadow-none p-2">
              <CardContent className="p-0">
                <div className="flex flex-col items-center h-full min-h-[130px]">
                  <p className="text-[9px] font-semibold text-gray-700 w-full text-center mb-6">Saved This Week</p>
                  <div className="flex flex-col items-center flex-grow justify-end pb-2">
                    {(() => {
                      const savedAmount = weeklySavings || 80;
                      const targetAmount = 125;
                      const savedPercent = (savedAmount / targetAmount) * 100;
                      return (
                        <>
                          <div className="relative" style={{ width: '60px', height: '60px' }}>
                            <AnimatedCircularProgressBar
                              max={100}
                              min={0}
                              value={savedPercent}
                              gaugePrimaryColor="rgb(103 232 249)"
                              gaugeSecondaryColor="#E5E7EB"
                              className="!w-[60px] !h-[60px] !text-[11px]"
                            />
                          </div>
                          <p className="text-[9px] text-gray-600 mt-2 text-center">
                            ${formatCurrency(savedAmount)} of ${formatCurrency(targetAmount)}
                          </p>
                        </>
                      );
                    })()}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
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
        <div className="relative rounded-2xl overflow-hidden flex-grow">
          <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-2xl pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-2xl pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-2xl pointer-events-none" />
          <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-2xl border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-2xl pointer-events-none" />

          <Card className="relative z-10 bg-transparent border-0 shadow-none p-6 flex-grow">
            <CardContent className="p-0">
              <div className="space-y-3 h-full flex flex-col">
                {/* Header */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 text-center">Monthly Budget</h3>
                </div>

                {/* Month Selector */}
                <div className="flex items-center justify-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-600" />
                  <button className="flex items-center gap-1 text-sm font-medium text-gray-700 hover:bg-gray-100 px-2 py-1 rounded">
                    December 2025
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
        </div>
      </motion.div>

    </div>
  );
};

export default BudgetTopRow;

