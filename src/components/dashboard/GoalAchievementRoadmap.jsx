import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { X, Target, Calendar, Users, TrendingUp, CheckCircle, DollarSign, Clock, FileText, BarChart3 } from 'lucide-react';
import { useGoals } from '../../hooks/useGoals';
import { useAuth } from '../../services/auth/AuthContext';

export default function GoalAchievementRoadmap({ isOpen, onClose }) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { goals, loading: goalsLoading } = useGoals({}, isAuthenticated);
  const [selectedGoal, setSelectedGoal] = useState(null);

  // Goal achievement stages
  const getGoalStages = (goal) => {
    const today = new Date();
    const targetDate = new Date(goal.target_date);
    const startDate = new Date(goal.created_at || today);
    const totalDays = Math.ceil((targetDate - startDate) / (1000 * 60 * 60 * 24));
    const daysElapsed = Math.ceil((today - startDate) / (1000 * 60 * 60 * 24));
    const progress = Math.min(100, Math.max(0, (goal.current_amount / goal.target_amount) * 100));
    
    return [
      {
        id: 1,
        title: "Goal Setting",
        description: `Define your ${goal.title} target with clear objectives and timeline.`,
        icon: Target,
        color: "blue",
        completed: true,
        progress: 100
      },
      {
        id: 2,
        title: "Planning Phase",
        description: `Create a strategic plan for achieving your ${goal.title} goal within the timeline.`,
        icon: Calendar,
        color: "red",
        completed: daysElapsed > 0,
        progress: Math.min(100, (daysElapsed / totalDays) * 100)
      },
      {
        id: 3,
        title: "Resource Allocation",
        description: `Allocate monthly contributions of $${goal.monthly_contribution || 0} towards your goal.`,
        icon: DollarSign,
        color: "red",
        completed: goal.current_amount > 0,
        progress: progress
      },
      {
        id: 4,
        title: "Progress Tracking",
        description: `Monitor your progress with current amount of $${goal.current_amount || 0} towards $${goal.target_amount}.`,
        icon: BarChart3,
        color: "green",
        completed: progress > 25,
        progress: progress
      },
      {
        id: 5,
        title: "Goal Achievement",
        description: `Complete your ${goal.title} goal and celebrate your financial success!`,
        icon: CheckCircle,
        color: "yellow",
        completed: progress >= 100,
        progress: progress
      }
    ];
  };

  const getColorClasses = (color, completed) => {
    const colorMap = {
      blue: completed ? "bg-blue-500 text-white" : "bg-blue-100 text-blue-600",
      red: completed ? "bg-red-500 text-white" : "bg-red-100 text-red-600",
      green: completed ? "bg-green-500 text-white" : "bg-green-100 text-green-600",
      yellow: completed ? "bg-yellow-500 text-white" : "bg-yellow-100 text-yellow-600"
    };
    return colorMap[color] || "bg-gray-100 text-gray-600";
  };

  const getMarkerPosition = (index, total) => {
    const positions = [
      { left: "10%", top: "20%" },
      { left: "30%", top: "10%" },
      { left: "50%", top: "70%" },
      { left: "70%", top: "20%" },
      { left: "90%", top: "60%" }
    ];
    return positions[index] || positions[0];
  };

  const getPathPoints = () => {
    return "M 10% 20% Q 20% 10% 30% 10% Q 40% 5% 50% 70% Q 60% 90% 70% 20% Q 80% 15% 90% 60%";
  };

  useEffect(() => {
    if (goals && goals.length > 0 && !selectedGoal) {
      setSelectedGoal(goals[0]);
    }
  }, [goals, selectedGoal]);

  if (goalsLoading) {
    return (
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl mx-4 p-8">
              <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                <span className="ml-3 text-gray-600">Loading goal data...</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden"
          >
            {/* Header */}
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Target className="w-8 h-8 text-indigo-600" />
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">Goal Achievement Roadmap</h2>
                    <p className="text-sm text-gray-600">
                      Track your progress through the journey to financial success
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  className="p-2"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              {goals && goals.length > 0 ? (
                <div className="space-y-6">
                  {/* Goal Selection */}
                  <div className="flex gap-3 flex-wrap">
                    {goals.map((goal) => (
                      <Button
                        key={goal.id}
                        variant={selectedGoal?.id === goal.id ? "default" : "outline"}
                        onClick={() => setSelectedGoal(goal)}
                        className="flex items-center gap-2"
                      >
                        <Target className="w-4 h-4" />
                        {goal.title}
                      </Button>
                    ))}
                  </div>

                  {selectedGoal && (
                    <div className="space-y-6">
                      {/* Goal Info */}
                      <div className="bg-gray-50 rounded-lg p-4">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                          {selectedGoal.title}
                        </h3>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <span className="text-gray-600">Target Amount:</span>
                            <p className="font-semibold">${selectedGoal.target_amount?.toLocaleString() || '0'}</p>
                          </div>
                          <div>
                            <span className="text-gray-600">Current Amount:</span>
                            <p className="font-semibold">${selectedGoal.current_amount?.toLocaleString() || '0'}</p>
                          </div>
                          <div>
                            <span className="text-gray-600">Monthly Contribution:</span>
                            <p className="font-semibold">${selectedGoal.monthly_contribution?.toLocaleString() || '0'}</p>
                          </div>
                          <div>
                            <span className="text-gray-600">Target Date:</span>
                            <p className="font-semibold">
                              {selectedGoal.target_date ? new Date(selectedGoal.target_date).toLocaleDateString() : 'Not set'}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Roadmap Visualization */}
                      <div className="relative">
                        <h4 className="text-lg font-semibold text-gray-900 mb-4 text-center">
                          Progress Roadmap
                        </h4>
                        
                        {/* Road Path */}
                        <div className="relative h-64 mb-8">
                          <svg className="w-full h-full absolute inset-0">
                            <path
                              d={getPathPoints()}
                              stroke="#6B7280"
                              strokeWidth="4"
                              fill="none"
                              strokeDasharray="8,4"
                            />
                          </svg>

                          {/* Stage Markers */}
                          {getGoalStages(selectedGoal).map((stage, index) => {
                            const position = getMarkerPosition(index, getGoalStages(selectedGoal).length);
                            return (
                              <motion.div
                                key={stage.id}
                                className={`absolute w-12 h-12 rounded-full flex items-center justify-center shadow-lg ${getColorClasses(stage.color, stage.completed)}`}
                                style={{
                                  left: position.left,
                                  top: position.top,
                                  transform: 'translate(-50%, -50%)'
                                }}
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ delay: index * 0.1 }}
                              >
                                <stage.icon className="w-6 h-6" />
                              </motion.div>
                            );
                          })}
                        </div>

                        {/* Stage Descriptions */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {getGoalStages(selectedGoal).map((stage, index) => (
                            <motion.div
                              key={stage.id}
                              className={`p-4 rounded-lg border-2 ${
                                stage.completed 
                                  ? 'border-green-200 bg-green-50' 
                                  : 'border-gray-200 bg-gray-50'
                              }`}
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: index * 0.1 }}
                            >
                              <div className="flex items-center gap-3 mb-2">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${getColorClasses(stage.color, stage.completed)}`}>
                                  <span className="text-sm font-bold">{stage.id}</span>
                                </div>
                                <h5 className="font-semibold text-gray-900">{stage.title}</h5>
                              </div>
                              <p className="text-sm text-gray-600">{stage.description}</p>
                              <div className="mt-2">
                                <div className="w-full bg-gray-200 rounded-full h-2">
                                  <div 
                                    className={`h-2 rounded-full transition-all duration-500 ${
                                      stage.completed ? 'bg-green-500' : 'bg-gray-400'
                                    }`}
                                    style={{ width: `${stage.progress}%` }}
                                  ></div>
                                </div>
                                <p className="text-xs text-gray-500 mt-1">{Math.round(stage.progress)}% complete</p>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Target className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No Goals Found</h3>
                  <p className="text-gray-600">Create your first goal to see the achievement roadmap.</p>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
