import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { SavingsGoalService } from '../../services/api/savingsGoalService';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { 
  X, 
  Clock, 
  DollarSign, 
  TrendingUp, 
  TrendingDown,
  Plus,
  Minus,
  Target,
  Calendar,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'react-hot-toast';

export default function ProgressHistoryModal({ isOpen, onClose }) {
  const [historyData, setHistoryData] = useState(null);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen) {
      fetchAllGoalsHistory();
    }
  }, [isOpen]);

  const fetchAllGoalsHistory = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Fetch both history and analytics data in parallel
      const [goalsResponse, analyticsResponse] = await Promise.all([
        SavingsGoalService.getGoals(),
        SavingsGoalService.getSavingsAnalytics()
      ]);
      
      const goals = goalsResponse.data?.data || [];
      
      if (goals.length === 0) {
        setHistoryData({ goals: [], totalEntries: 0 });
        setAnalyticsData(null);
        setLoading(false);
        return;
      }

      // Fetch history for each goal
      const historyPromises = goals.map(async (goal) => {
        try {
          const historyResponse = await SavingsGoalService.getGoalHistory(goal.id);
          return {
            goal,
            history: historyResponse.data?.data?.history || [],
            totalEntries: historyResponse.data?.data?.totalEntries || 0
          };
        } catch (error) {
          console.error(`Error fetching history for goal ${goal.id}:`, error);
          return {
            goal,
            history: [],
            totalEntries: 0
          };
        }
      });

      const allHistory = await Promise.all(historyPromises);
      setHistoryData({ goals: allHistory, totalEntries: allHistory.reduce((sum, item) => sum + item.totalEntries, 0) });
      
      // Set analytics data
      if (analyticsResponse.data?.success) {
        setAnalyticsData(analyticsResponse.data.data);
      }
    } catch (error) {
      console.error('Error fetching goals history:', error);
      setError('Failed to load progress history');
      toast.error('Failed to load progress history');
    } finally {
      setLoading(false);
    }
  };

  const getActionIcon = (action) => {
    switch (action) {
      case 'contribution_made':
        return <Plus className="w-4 h-4 text-green-600" />;
      case 'withdrawal_made':
        return <Minus className="w-4 h-4 text-red-600" />;
      case 'goal_created':
        return <Target className="w-4 h-4 text-blue-600" />;
      default:
        return <Clock className="w-4 h-4 text-gray-600" />;
    }
  };

  const getActionColor = (action) => {
    switch (action) {
      case 'contribution_made':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'withdrawal_made':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'goal_created':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getActionLabel = (action) => {
    switch (action) {
      case 'contribution_made':
        return 'Contribution';
      case 'withdrawal_made':
        return 'Withdrawal';
      case 'goal_created':
        return 'Goal Created';
      default:
        return 'Action';
    }
  };

  if (!isOpen) return null;

  return typeof document !== 'undefined' && createPortal(
    <AnimatePresence mode="wait">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <Clock className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Progress History</h2>
                  <p className="text-sm text-gray-600">Track all your savings goal activities</p>
                </div>
              </div>
              <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
            {loading ? (
              <div className="flex items-center justify-center h-64">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto mb-4"></div>
                  <p className="text-gray-600">Loading progress history...</p>
                </div>
              </div>
            ) : error ? (
              <div className="text-center py-12">
                <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                <p className="text-red-600 mb-4">{error}</p>
                <Button onClick={fetchAllGoalsHistory} variant="outline">
                  Try Again
                </Button>
              </div>
            ) : historyData && historyData.goals.length > 0 ? (
              <div className="space-y-6">
                {/* Summary */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-gray-900">Total Activities</h3>
                      <p className="text-2xl font-bold text-green-600">{historyData.totalEntries}</p>
                    </div>
                    <div className="text-right">
                      <h3 className="font-semibold text-gray-900">Active Goals</h3>
                      <p className="text-2xl font-bold text-blue-600">{historyData.goals.length}</p>
                    </div>
                  </div>
                </div>

                {/* Analytics Section */}
                {analyticsData && (
                  <div className="space-y-6">
                    <div className="flex items-center gap-2 mb-4">
                      <TrendingUp className="w-5 h-5 text-blue-600" />
                      <h3 className="text-lg font-semibold text-gray-900">Savings Analytics</h3>
                    </div>

                    {/* Key Metrics */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <Card className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-gray-600">Total Goals</p>
                            <p className="text-2xl font-bold text-blue-600">{analyticsData.totalGoals}</p>
                          </div>
                          <Target className="w-8 h-8 text-blue-500" />
                        </div>
                      </Card>

                      <Card className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-gray-600">Active Goals</p>
                            <p className="text-2xl font-bold text-green-600">{analyticsData.activeGoals}</p>
                          </div>
                          <CheckCircle className="w-8 h-8 text-green-500" />
                        </div>
                      </Card>

                      <Card className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-gray-600">Total Saved</p>
                            <p className="text-2xl font-bold text-purple-600">${analyticsData.totalCurrentAmount?.toLocaleString() || 0}</p>
                          </div>
                          <DollarSign className="w-8 h-8 text-purple-500" />
                        </div>
                      </Card>

                      <Card className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-gray-600">Target Amount</p>
                            <p className="text-2xl font-bold text-orange-600">${analyticsData.totalTargetAmount?.toLocaleString() || 0}</p>
                          </div>
                          <Target className="w-8 h-8 text-orange-500" />
                        </div>
                      </Card>
                    </div>

                    {/* Progress Overview */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <Card className="p-6">
                        <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                          <TrendingUp className="w-4 h-4 text-blue-600" />
                          Overall Progress
                        </h4>
                        <div className="space-y-4">
                          <div>
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-sm text-gray-600">Average Progress</span>
                              <span className="text-sm font-semibold text-gray-900">{Number(analyticsData.averageProgress).toFixed(2)}%</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div 
                                className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
                                style={{ width: `${analyticsData.averageProgress}%` }}
                              ></div>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-4 pt-2">
                            <div className="text-center">
                              <p className="text-xs text-gray-500">Monthly Contributions</p>
                              <p className="text-lg font-bold text-green-600">${analyticsData.totalMonthlyContributions?.toLocaleString() || 0}</p>
                            </div>
                            <div className="text-center">
                              <p className="text-xs text-gray-500">Achieved Goals</p>
                              <p className="text-lg font-bold text-purple-600">{analyticsData.achievedGoals || 0}</p>
                            </div>
                          </div>
                        </div>
                      </Card>

                      <Card className="p-6">
                        <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-green-600" />
                          Priority Breakdown
                        </h4>
                        <div className="space-y-3">
                          {Object.entries(analyticsData.priorityBreakdown || {}).map(([priority, count]) => (
                            <div key={priority} className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <div className={`w-3 h-3 rounded-full ${
                                  priority === 'high' ? 'bg-red-500' : 
                                  priority === 'medium' ? 'bg-yellow-500' : 'bg-gray-500'
                                }`}></div>
                                <span className="text-sm text-gray-600 capitalize">{priority} Priority</span>
                              </div>
                              <span className="text-sm font-semibold text-gray-900">{count}</span>
                            </div>
                          ))}
                        </div>
                      </Card>
                    </div>

                    {/* Category Breakdown */}
                    {analyticsData.categoryBreakdown && Object.keys(analyticsData.categoryBreakdown).length > 0 && (
                      <Card className="p-6">
                        <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                          <Target className="w-4 h-4 text-purple-600" />
                          Category Breakdown
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {Object.entries(analyticsData.categoryBreakdown).map(([category, data]) => (
                            <div key={category} className="bg-gray-50 rounded-lg p-4">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium text-gray-900 capitalize">{category}</span>
                                <Badge variant="outline" className="text-xs">
                                  {data.count} goal{data.count !== 1 ? 's' : ''}
                                </Badge>
                              </div>
                              <div className="space-y-2">
                                <div className="flex justify-between text-sm">
                                  <span className="text-gray-600">Target:</span>
                                  <span className="font-semibold">${data.totalTarget?.toLocaleString() || 0}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                  <span className="text-gray-600">Current:</span>
                                  <span className="font-semibold text-green-600">${data.totalCurrent?.toLocaleString() || 0}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                  <span className="text-gray-600">Progress:</span>
                                  <span className="font-semibold text-blue-600">{Number(data.averageProgress).toFixed(2)}%</span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </Card>
                    )}

                    {/* Upcoming Target Dates */}
                    {analyticsData.upcomingTargetDates && analyticsData.upcomingTargetDates.length > 0 && (
                      <Card className="p-6">
                        <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-orange-600" />
                          Upcoming Target Dates
                        </h4>
                        <div className="space-y-3">
                          {analyticsData.upcomingTargetDates.map((goal) => (
                            <div key={goal.id} className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                                  <Calendar className="w-4 h-4 text-orange-600" />
                                </div>
                                <div>
                                  <p className="font-medium text-gray-900">{goal.title}</p>
                                  <p className="text-sm text-gray-600">
                                    {format(new Date(goal.targetDate), 'MMM d, yyyy')} ({goal.daysRemaining} days)
                                  </p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-sm font-semibold text-gray-900">{Number(goal.progress).toFixed(2)}%</p>
                                <p className="text-xs text-gray-600">${goal.remainingAmount?.toLocaleString() || 0} remaining</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </Card>
                    )}
                  </div>
                )}

                {/* Goals History */}
                {historyData.goals.map(({ goal, history, totalEntries }) => (
                  <Card key={goal.id} className="border border-gray-200">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                            <Target className="w-4 h-4 text-purple-600" />
                          </div>
                          <div>
                            <CardTitle className="text-lg">{goal.title}</CardTitle>
                            <p className="text-sm text-gray-600">{goal.description}</p>
                          </div>
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {totalEntries} activities
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      {history.length > 0 ? (
                        <div className="space-y-3">
                          {history.map((entry, index) => (
                            <div key={index} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                              <div className="flex-shrink-0 mt-1">
                                {getActionIcon(entry.action)}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between mb-1">
                                  <Badge className={`text-xs ${getActionColor(entry.action)}`}>
                                    {getActionLabel(entry.action)}
                                  </Badge>
                                  <span className="text-xs text-gray-500">
                                    {format(new Date(entry.date), 'MMM d, yyyy h:mm a')}
                                  </span>
                                </div>
                                <p className="text-sm font-medium text-gray-900 mb-1">
                                  {entry.note}
                                </p>
                                {entry.amount !== undefined && (
                                  <div className="flex items-center gap-2 text-sm">
                                    <span className="text-gray-600">Amount:</span>
                                    <span className={`font-semibold ${
                                      entry.action === 'contribution_made' ? 'text-green-600' : 
                                      entry.action === 'withdrawal_made' ? 'text-red-600' : 'text-gray-600'
                                    }`}>
                                      ${entry.amount.toLocaleString()}
                                    </span>
                                  </div>
                                )}
                                {entry.balanceBefore !== undefined && (
                                  <div className="flex items-center gap-2 text-sm text-gray-600">
                                    <span>Balance Before:</span>
                                    <span>${entry.balanceBefore.toLocaleString()}</span>
                                  </div>
                                )}
                                {entry.source && (
                                  <div className="flex items-center gap-2 text-sm text-gray-600">
                                    <span>Source:</span>
                                    <span className="capitalize">{entry.source.replace('_', ' ')}</span>
                                  </div>
                                )}
                                {entry.reason && (
                                  <div className="flex items-center gap-2 text-sm text-gray-600">
                                    <span>Reason:</span>
                                    <span className="capitalize">{entry.reason}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-6 text-gray-500">
                          <Clock className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                          <p>No activities recorded for this goal yet.</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Target className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 mb-4">No goals found</p>
                <p className="text-sm text-gray-500">Create your first savings goal to start tracking progress.</p>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
}
