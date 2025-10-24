import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { X, Target, Calendar, Users, TrendingUp, CheckCircle, DollarSign, Clock, FileText, BarChart3, Star, Zap, Plane, Home, Car, GraduationCap, Umbrella, AlertTriangle } from 'lucide-react';
import { useGoals } from '../../hooks/useGoals';
import { useAuth } from '../../services/auth/AuthContext';

// Goal category icons mapping
const categoryIcons = {
  emergency: AlertTriangle,
  vacation: Plane,
  house: Home,
  car: Car,
  education: GraduationCap,
  retirement: Umbrella,
  general: DollarSign,
  other: Target
};

const categoryColors = {
  emergency: 'bg-red-100 text-red-700 border-red-200',
  vacation: 'bg-blue-100 text-blue-700 border-blue-200',
  house: 'bg-green-100 text-green-700 border-green-200',
  car: 'bg-orange-100 text-orange-700 border-orange-200',
  education: 'bg-purple-100 text-purple-700 border-purple-200',
  retirement: 'bg-pink-100 text-pink-700 border-pink-200',
  general: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  other: 'bg-gray-100 text-gray-700 border-gray-200'
};

export default function GoalAchievementRoadmap({ isOpen, onClose }) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { goals, loading: goalsLoading } = useGoals({}, isAuthenticated);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [hoveredStageId, setHoveredStageId] = useState(null);

  // Derived headline stats shown beside the title
  const headlineStats = React.useMemo(() => {
    if (!goals || goals.length === 0) {
      return {
        goalsOnTrack: 0,
        savedThisMonth: 0,
        onBudget: null
      };
    }

    // Helper to safely parse dates
    const parseDate = (d) => (d ? new Date(d) : new Date());

    // Compute goals on track across all goals
    const goalsOnTrack = goals.reduce((count, goal) => {
      try {
        const today = new Date();
        const targetDate = parseDate(goal.target_date);
        const startDate = parseDate(goal.created_at);
        const totalDays = Math.max(1, Math.ceil((targetDate - startDate) / (1000 * 60 * 60 * 24)));
        const daysElapsed = Math.max(0, Math.ceil((today - startDate) / (1000 * 60 * 60 * 24)));
        const expectedProgress = Math.min(1, Math.max(0, daysElapsed / totalDays));
        const actualProgress = Math.min(1, Math.max(0, (Number(goal.current_amount) || 0) / (Number(goal.target_amount) || 1)));
        return count + (actualProgress + 0.05 >= expectedProgress ? 1 : 0); // small tolerance
      } catch {
        return count;
      }
    }, 0);

    // Saved this month — use the selected goal's configured monthly contribution as a proxy
    const savedThisMonth = Number(selectedGoal?.monthly_contribution) || 0;

    // On budget — whether the selected goal's monthly contribution meets the required pace
    let onBudget = null;
    if (selectedGoal) {
      try {
        const today = new Date();
        const targetDate = parseDate(selectedGoal.target_date);
        const remaining = Math.max(0, (Number(selectedGoal.target_amount) || 0) - (Number(selectedGoal.current_amount) || 0));
        const monthsLeftRaw = (targetDate.getFullYear() - today.getFullYear()) * 12 + (targetDate.getMonth() - today.getMonth());
        const monthsLeft = Math.max(1, monthsLeftRaw);
        const requiredMonthly = remaining / monthsLeft;
        const pledged = Number(selectedGoal.monthly_contribution) || 0;
        onBudget = pledged + 1 >= requiredMonthly; // small tolerance
      } catch {
        onBudget = null;
      }
    }

    return { goalsOnTrack, savedThisMonth, onBudget };
  }, [goals, selectedGoal]);

  // Goal achievement stages
  const getGoalStages = (goal) => {
    const today = new Date();
    const targetDate = new Date(goal.target_date);
    const startDate = new Date(goal.created_at || today);
    const totalDays = Math.ceil((targetDate - startDate) / (1000 * 60 * 60 * 24));
    const daysElapsed = Math.ceil((today - startDate) / (1000 * 60 * 60 * 24));
    
    // Calculate overall goal progress based on current amount vs target
    const overallProgress = Math.min(100, Math.max(0, (goal.current_amount / goal.target_amount) * 100));
    
    // Calculate expected progress based on time elapsed vs total timeline
    const timeBasedProgress = Math.min(100, Math.max(0, (daysElapsed / totalDays) * 100));
    
    // Calculate planning phase progress based on goal allocation and current deposits
    // Planning is considered complete when user has allocated monthly contributions AND started saving
    const hasAllocatedMonthly = (goal.monthly_contribution || 0) > 0;
    const hasStartedSaving = (goal.current_amount || 0) > 0;
    const planningProgress = hasAllocatedMonthly && hasStartedSaving ? Math.min(100, overallProgress * 1.2) : 
                           hasAllocatedMonthly ? 50 : 
                           hasStartedSaving ? 25 : 0;
    
    // Calculate resource allocation progress based on current vs expected monthly contributions
    const expectedContributions = Math.max(1, Math.ceil(daysElapsed / 30)) * (goal.monthly_contribution || 0);
    const resourceAllocationProgress = expectedContributions > 0 ? 
      Math.min(100, ((goal.current_amount || 0) / expectedContributions) * 100) : 0;
    
    // Calculate remaining amount and timeline info
    const remainingAmount = Math.max(0, goal.target_amount - (goal.current_amount || 0));
    const remainingMonths = Math.max(1, Math.ceil((targetDate - today) / (1000 * 60 * 60 * 24 * 30)));
    const monthlyTarget = goal.monthly_contribution || 0;
    const isOnTrack = monthlyTarget > 0 && remainingAmount <= (remainingMonths * monthlyTarget);
    
    return [
      {
        id: 1,
        title: "Goal Setting",
        description: `Successfully defined your ${goal.title} target: $${goal.target_amount?.toLocaleString()} by ${new Date(goal.target_date).toLocaleDateString()}.`,
        icon: Target,
        color: "blue",
        completed: true,
        progress: 100,
        details: `Target: $${goal.target_amount?.toLocaleString()} | Deadline: ${new Date(goal.target_date).toLocaleDateString()}`
      },
      {
        id: 2,
        title: "Planning Phase",
        description: hasAllocatedMonthly && hasStartedSaving 
          ? `Strategic plan created with $${monthlyTarget.toLocaleString()}/month contributions. Progress: ${Math.round(planningProgress)}%`
          : hasAllocatedMonthly 
            ? `Monthly contribution set to $${monthlyTarget.toLocaleString()}. Start making deposits to complete planning.`
            : hasStartedSaving
              ? `Started saving $${(goal.current_amount || 0).toLocaleString()}. Set up monthly contributions to complete planning.`
              : `Create a strategic plan for achieving your ${goal.title} goal within the timeline.`,
        icon: Calendar,
        color: "red",
        completed: hasAllocatedMonthly && hasStartedSaving,
        progress: Math.round(planningProgress),
        details: `Monthly Target: $${monthlyTarget.toLocaleString()} | Current: $${(goal.current_amount || 0).toLocaleString()}`
      },
      {
        id: 3,
        title: "Resource Allocation",
        description: goal.current_amount > 0 
          ? `Allocated $${monthlyTarget.toLocaleString()}/month. Current deposits: $${(goal.current_amount || 0).toLocaleString()} (${Math.round(resourceAllocationProgress)}% of expected)`
          : `Set up monthly contributions of $${monthlyTarget.toLocaleString()} towards your goal.`,
        icon: DollarSign,
        color: "red",
        completed: goal.current_amount > 0,
        progress: Math.round(resourceAllocationProgress),
        details: `Expected: $${expectedContributions.toLocaleString()} | Actual: $${(goal.current_amount || 0).toLocaleString()}`
      },
      {
        id: 4,
        title: "Progress Tracking",
        description: overallProgress > 25 
          ? `Excellent progress! $${(goal.current_amount || 0).toLocaleString()} saved (${Math.round(overallProgress)}% complete). ${isOnTrack ? 'On track!' : 'Consider increasing contributions.'}`
          : `Monitor your progress: $${(goal.current_amount || 0).toLocaleString()} towards $${goal.target_amount.toLocaleString()} (${Math.round(overallProgress)}% complete).`,
        icon: BarChart3,
        color: "green",
        completed: overallProgress > 25,
        progress: Math.round(overallProgress),
        details: `Progress: ${Math.round(overallProgress)}% | Remaining: $${remainingAmount.toLocaleString()}`
      },
      {
        id: 5,
        title: "Goal Achievement",
        description: overallProgress >= 100 
          ? `🎉 Congratulations! You've achieved your ${goal.title} goal! Total saved: $${(goal.current_amount || 0).toLocaleString()}`
          : `Complete your ${goal.title} goal and celebrate your financial success! ${remainingAmount > 0 ? `$${remainingAmount.toLocaleString()} remaining.` : ''}`,
        icon: CheckCircle,
        color: "yellow",
        completed: overallProgress >= 100,
        progress: Math.round(overallProgress),
        details: overallProgress >= 100 
          ? `🎉 Goal Achieved! $${(goal.current_amount || 0).toLocaleString()} saved`
          : `Remaining: $${remainingAmount.toLocaleString()} | ${remainingMonths} months left`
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

  const getBaseCampPosition = (index, total) => {
    // Position base camps along the mountain climbing path
    const positions = [
      { left: "5%", top: "95%" },   // Base Camp - Start
      { left: "25%", top: "75%" },  // Camp 1 - Planning
      { left: "50%", top: "45%" },  // Camp 2 - Resource Allocation  
      { left: "80%", top: "20%" },  // Camp 3 - Progress Tracking
      { left: "95%", top: "15%" }   // Summit - Goal Achievement
    ];
    return positions[index] || positions[0];
  };

  const getMountainPath = () => {
    // Create mountain climbing path from base camp to summit
    return "M 5% 95% L 15% 80% L 25% 75% L 35% 60% L 50% 45% L 65% 30% L 80% 20% L 95% 15%";
  };

  useEffect(() => {
    if (goals && goals.length > 0 && !selectedGoal) {
      setSelectedGoal(goals[0]);
    }
  }, [goals, selectedGoal]);

  if (goalsLoading) {
    return createPortal(
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed top-0 left-0 right-0 bottom-0 w-full h-full z-[9999] bg-black/80 backdrop-blur-sm"
            style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
          >
            <div className="absolute inset-0 flex items-center justify-center p-4" onClick={(e) => e.stopPropagation()}>
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl mx-4 p-8 relative z-10">
                <div className="flex items-center justify-center h-64">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                  <span className="ml-3 text-gray-600">Loading goal data...</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>,
      document.body
    );
  }

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed top-0 left-0 right-0 bottom-0 w-full h-full z-[9999] bg-black/80 backdrop-blur-sm"
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
        >
          <div className="absolute inset-0 flex items-center justify-center p-4" onClick={(e) => e.stopPropagation()}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden z-10"
            >
            {/* Header */}
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Target className="w-8 h-8 text-indigo-600" />
                  <div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <h2 className="text-2xl font-bold text-gray-900">Goal Achievement Roadmap</h2>
                      {/* Compact Smart Nudges points and streak - keep Smart Nudges box unchanged elsewhere */}
                      <div className="flex items-center gap-2">
                        <Badge className="bg-purple-100 text-purple-700 text-xs font-medium whitespace-nowrap">
                          <Star className="w-3 h-3 mr-1" />
                          0 pts
                        </Badge>
                        <Badge className="bg-yellow-100 text-yellow-700 text-xs font-medium whitespace-nowrap">
                          <Zap className="w-3 h-3 mr-1" />
                          0 day streak
                        </Badge>
                      </div>
                      {/* Snapshot stats */}
                      <div className="flex items-center gap-2">
                        <Badge className="bg-green-100 text-green-700 text-xs font-medium whitespace-nowrap">
                          {headlineStats.goalsOnTrack} goals on track
                        </Badge>
                        <Badge className="bg-blue-100 text-blue-700 text-xs font-medium whitespace-nowrap">
                          Saved this month: ${headlineStats.savedThisMonth}
                        </Badge>
                        {headlineStats.onBudget !== null && (
                          <Badge className={`${headlineStats.onBudget ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'} text-xs font-medium whitespace-nowrap`}>
                            {headlineStats.onBudget ? 'On budget' : 'Off budget'}
                          </Badge>
                        )}
                      </div>
                    </div>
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
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)] overflow-x-visible">
              {goals && goals.length > 0 ? (
                <div className="space-y-6">
                  {/* Goal Selection */}
                  <div className="flex gap-3 flex-wrap">
                    {goals.map((goal) => {
                      const isActive = selectedGoal?.id === goal.id;
                      const goalCategory = goal.category || 'other';
                      const CategoryIcon = categoryIcons[goalCategory] || Target;
                      const categoryColor = categoryColors[goalCategory] || categoryColors.other;
                      
                      return (
                        <motion.div
                          key={goal.id}
                          whileHover={{ scale: 1.03 }}
                          whileTap={{ scale: 0.98 }}
                          transition={{ duration: 0.15, ease: 'easeOut' }}
                        >
                          <Button
                            variant={isActive ? "default" : "outline"}
                            onClick={() => setSelectedGoal(goal)}
                            className={`flex items-center gap-2 transition-transform duration-150 shadow-sm hover:shadow-md focus-visible:ring-0 focus:outline-none ${
                              isActive
                                ? 'hover:bg-primary hover:text-white'
                                : 'hover:bg-transparent hover:text-current hover:border-current'
                            }`}
                          >
                            <CategoryIcon className="w-4 h-4" />
                            {goal.title}
                          </Button>
                        </motion.div>
                      );
                    })}
                  </div>

                  {selectedGoal && (
                    <>
                      {/* Goal Info */}
                      <div className="bg-gray-50 rounded-lg p-4 mb-6">
                        <div className="flex items-center gap-3 mb-3">
                          {(() => {
                            const goalCategory = selectedGoal.category || 'other';
                            const CategoryIcon = categoryIcons[goalCategory] || Target;
                            const categoryColor = categoryColors[goalCategory] || categoryColors.other;
                            
                            return (
                              <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border ${categoryColor}`}>
                                <CategoryIcon className="w-3 h-3" />
                                {goalCategory.charAt(0).toUpperCase() + goalCategory.slice(1)}
                              </div>
                            );
                          })()}
                          <h3 className="text-lg font-semibold text-gray-900">
                          {selectedGoal.title}
                        </h3>
                        </div>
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
                        
                        {/* Mountain Climbing Goal Achievement */}
                        <div className="relative h-[600px] mb-8 bg-gradient-to-b from-blue-200 via-blue-100 to-green-100 rounded-xl p-6 shadow-inner overflow-visible">
                          <div className="relative w-full h-full">
                            {/* Sky Background with Clouds */}
                            <div className="absolute inset-0">
                              {/* Clouds */}
                              <div className="absolute top-8 left-1/4 w-20 h-12 bg-white rounded-full opacity-70 animate-pulse"></div>
                              <div className="absolute top-12 right-1/3 w-16 h-8 bg-white rounded-full opacity-60 animate-pulse" style={{ animationDelay: '1s' }}></div>
                              <div className="absolute top-6 right-1/4 w-12 h-6 bg-white rounded-full opacity-50 animate-pulse" style={{ animationDelay: '2s' }}></div>
                              
                              {/* Sun */}
                              <div className="absolute top-4 right-4 w-12 h-12 bg-yellow-400 rounded-full shadow-lg animate-pulse" style={{ animationDelay: '0.5s' }}>
                                <div className="absolute inset-0 bg-yellow-300 rounded-full animate-ping opacity-20"></div>
                              </div>
                            </div>

                            {/* Mountain Silhouette */}
                          <svg className="w-full h-full absolute inset-0">
                              {/* Mountain Background */}
                              <polygon
                                points="0,400 200,300 400,250 600,200 800,150 1000,100 1200,400 0,400"
                                fill="url(#mountainGradient)"
                                opacity="0.3"
                              />
                              <polygon
                                points="0,450 150,350 300,300 450,250 600,200 750,180 900,450 0,450"
                                fill="url(#mountainGradient2)"
                                opacity="0.4"
                              />
                              
                              {/* Gradient Definitions */}
                              <defs>
                                <linearGradient id="mountainGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                                  <stop offset="0%" style={{ stopColor: '#6b7280', stopOpacity: 1 }} />
                                  <stop offset="100%" style={{ stopColor: '#374151', stopOpacity: 1 }} />
                                </linearGradient>
                                <linearGradient id="mountainGradient2" x1="0%" y1="0%" x2="0%" y2="100%">
                                  <stop offset="0%" style={{ stopColor: '#4b5563', stopOpacity: 1 }} />
                                  <stop offset="100%" style={{ stopColor: '#1f2937', stopOpacity: 1 }} />
                                </linearGradient>
                              </defs>
                              
                              {/* Climbing Path */}
                            <path
                                d={getMountainPath()}
                                stroke="#8b5cf6"
                              strokeWidth="4"
                              fill="none"
                                strokeLinecap="round"
                              strokeDasharray="8,4"
                                className="drop-shadow-lg"
                              />
                              
                              {/* Progress Path - Shows how far you've climbed */}
                              {(() => {
                                const progress = Math.min(100, Math.max(0, (selectedGoal.current_amount / selectedGoal.target_amount) * 100));
                                const progressLength = progress / 100 * 100;
                                
                                return (
                                  <path
                                    d={getMountainPath()}
                                    stroke="#10b981"
                                    strokeWidth="6"
                                    fill="none"
                                    strokeLinecap="round"
                                    strokeDasharray={`${progressLength} 1000`}
                                    className="drop-shadow-lg"
                                  />
                                );
                              })()}
                          </svg>

                            {/* Elevation Progress Stats */}
                            <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm rounded-lg p-4 shadow-lg border">
                              <div className="text-sm text-gray-600 mb-1">🏔️ Elevation Progress</div>
                              <div className="text-2xl font-bold text-gray-900">
                                {Math.round((selectedGoal.current_amount / selectedGoal.target_amount) * 100)}%
                              </div>
                              <div className="text-xs text-gray-500">
                                ${selectedGoal.current_amount?.toLocaleString()} / ${selectedGoal.target_amount?.toLocaleString()}
                              </div>
                              <div className="mt-2 text-xs text-blue-600">
                                🎯 {selectedGoal.title}
                              </div>
                              <div className="mt-2 w-32 bg-gray-200 rounded-full h-3 relative">
                                <div 
                                  className="bg-gradient-to-r from-green-400 to-green-600 h-3 rounded-full transition-all duration-1000 relative overflow-hidden"
                                  style={{ width: `${Math.min(100, (selectedGoal.current_amount / selectedGoal.target_amount) * 100)}%` }}
                                >
                                  <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
                                </div>
                              </div>
                            </div>

                            {/* Base Camps and Summit */}
                            <div className="absolute inset-0">
                          {getGoalStages(selectedGoal).map((stage, index) => {
                                const position = getBaseCampPosition(index, getGoalStages(selectedGoal).length);
                                const isBaseCamp = index === 0;
                                const isSummit = index === getGoalStages(selectedGoal).length - 1;
                                const isLeft = index % 2 === 0; // Alternate left/right positioning
                                
                            return (
                                  <React.Fragment key={stage.id}>
                                    {/* Enlarged hover target area around each camp */}
                                    <div
                                      className="absolute z-25"
                                      style={{
                                        left: position.left,
                                        top: position.top,
                                        transform: 'translate(-50%, -50%)',
                                        width: '160px',
                                        height: '160px'
                                      }}
                                      onMouseEnter={() => setHoveredStageId(stage.id)}
                                      onMouseLeave={() => setHoveredStageId(null)}
                                    ></div>
                                    {/* Hover target overlapping the tooltip card area */}
                                    <div
                                      className="absolute z-25"
                                      style={{
                                        left: position.left,
                                        top: `${parseFloat(position.top) - 10}%`,
                                        transform: `translateX(${isSummit ? '0' : (isLeft ? '-100%' : '0')}) translateY(-120px)`,
                                        width: '230px',
                                        height: '140px'
                                      }}
                                      onMouseEnter={() => setHoveredStageId(stage.id)}
                                      onMouseLeave={() => setHoveredStageId(null)}
                                    ></div>
                                    {/* Climbing Path Marker */}
                              <motion.div
                                      className={`absolute w-3 h-3 rounded-full border-2 border-white shadow-lg z-20 ${
                                        isBaseCamp ? 'bg-green-500' :
                                        isSummit ? 'bg-yellow-500' :
                                        stage.completed ? 'bg-purple-500' : 'bg-gray-400'
                                      }`}
                                style={{
                                  left: position.left,
                                  top: position.top,
                                  transform: 'translate(-50%, -50%)'
                                }}
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                      transition={{ delay: index * 0.2 }}
                                      onMouseEnter={() => setHoveredStageId(stage.id)}
                                      onMouseLeave={() => setHoveredStageId(null)}
                                    />
                                    
                                    {/* Flag/Marker Line */}
                                    <motion.div
                                      className={`absolute w-0.5 z-10 ${
                                        stage.completed ? 'bg-purple-500' : 'bg-gray-300'
                                      }`}
                                      style={{
                                        left: position.left,
                                        top: `${parseFloat(position.top)}%`,
                                        height: '60px',
                                        transform: `translateX(${isLeft ? '-50%' : '-50%'}) translateY(-60px)`
                                      }}
                                      initial={{ height: 0 }}
                                      animate={{ height: '60px' }}
                                      transition={{ delay: index * 0.2 + 0.3 }}
                                    />
                                    
                                    {/* Base Camp/Summit Tent */}
                                    <motion.div
                                      className={`absolute w-8 h-8 flex items-center justify-center shadow-md z-15 ${
                                        isBaseCamp ? 'bg-green-500 border border-green-600' :
                                        isSummit ? 'bg-yellow-500 border border-yellow-600' :
                                        stage.completed ? 'bg-purple-500 border border-purple-600' : 'bg-gray-300 border border-gray-400'
                                      } rounded-t-full`}
                                      style={{
                                        left: position.left,
                                        top: `${parseFloat(position.top) - 10}%`,
                                        transform: `translateX(${isLeft ? '-70%' : '-30%'}) translateY(-40px)`,
                                        clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)'
                                      }}
                                      initial={{ scale: 0, y: 15 }}
                                      animate={{ scale: 1, y: 0 }}
                                      transition={{ delay: index * 0.2 + 0.5, type: "spring", stiffness: 150 }}
                                      onMouseEnter={() => setHoveredStageId(stage.id)}
                                      onMouseLeave={() => setHoveredStageId(null)}
                                    >
                                      <div className={`${stage.completed || isBaseCamp || isSummit ? 'text-white' : 'text-gray-600'}`}>
                                        <stage.icon className="w-3 h-3" />
                                      </div>
                                    </motion.div>
                                    
                                    {/* Hover Tooltip for Stage Details */}
                                    <AnimatePresence>
                                      {hoveredStageId === stage.id && (
                                        <motion.div
                                          initial={{ opacity: 0, y: 6 }}
                                          animate={{ opacity: 1, y: 0 }}
                                          exit={{ opacity: 0, y: 6 }}
                                      className="absolute z-30"
                                          style={{
                                            left: position.left,
                                            top: `${parseFloat(position.top) - 10}%`,
                                        transform: `translateX(${isSummit ? '0' : (isLeft ? '-100%' : '0')}) translateY(-120px)`
                                          }}
                                        >
                                          <div className="bg-white/95 backdrop-blur-sm border shadow-lg rounded-lg p-3 w-56">
                                            <div className="flex items-center gap-2 mb-1">
                                              <stage.icon className={`w-4 h-4 ${
                                                isBaseCamp ? 'text-green-600' : isSummit ? 'text-yellow-600' : 'text-indigo-600'
                                              }`} />
                                              <div className="text-xs font-semibold text-gray-900">
                                                {isBaseCamp ? 'Base Camp • Goal Setting' : isSummit ? 'Summit • Goal Achievement' : stage.title}
                                              </div>
                                            </div>
                                            <div className="text-[11px] text-gray-700 leading-snug mb-2">
                                              {isBaseCamp 
                                                ? `Set up your goal: target, amount, and timeline for ${selectedGoal.title}.` 
                                                : isSummit 
                                                  ? `You've reached your ${selectedGoal.title} target. Celebrate and review learnings.`
                                                  : stage.description}
                                            </div>
                                            <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                                              <div
                                                className={`${stage.completed ? 'bg-green-500' : 'bg-indigo-400'} h-1.5`}
                                                style={{ width: `${Math.round(stage.progress)}%` }}
                                              ></div>
                                            </div>
                                            <div className="mt-1 text-[10px] text-gray-600">
                                              {Math.round(stage.progress)}% complete
                                            </div>
                                          </div>
                                        </motion.div>
                                      )}
                                    </AnimatePresence>
                                    
                                    {/* Camp Label */}
                                    <motion.div
                                      className="absolute text-center max-w-[80px]"
                                      style={{
                                        left: position.left,
                                        top: `${parseFloat(position.top) - 10}%`,
                                        transform: `translateX(${isLeft ? '-70%' : '-30%'}) translateY(-70px)`
                                      }}
                                      initial={{ opacity: 0, y: 10 }}
                                      animate={{ opacity: 1, y: 0 }}
                                      transition={{ delay: index * 0.2 + 0.7 }}
                                      onMouseEnter={() => setHoveredStageId(stage.id)}
                                      onMouseLeave={() => setHoveredStageId(null)}
                                    >
                                      <div className="bg-white/95 backdrop-blur-sm px-1.5 py-1 rounded shadow-sm border text-center">
                                        <div className="text-[9px] font-bold text-gray-800 leading-tight">
                                          {isBaseCamp ? '🏕️ BASE CAMP' : 
                                           isSummit ? '🏔️ SUMMIT' : 
                                           `⛺ CAMP ${index}`}
                                        </div>
                                        <div className="text-[8px] text-gray-700 font-medium leading-tight">
                                          {stage.title.toUpperCase()}
                                        </div>
                                        <div className="text-[8px] text-gray-600">
                                          {Math.round(stage.progress)}% Complete
                                        </div>
                                        {stage.completed && (
                                          <div className="text-[7px] text-green-600 font-semibold">
                                            ✅ Reached!
                                          </div>
                                        )}
                                        {isSummit && stage.completed && (
                                          <div className="text-[7px] text-yellow-600 font-bold">
                                            🎉 ACHIEVED!
                                          </div>
                                        )}
                                      </div>
                              </motion.div>
                                  </React.Fragment>
                            );
                          })}
                            </div>
                            

                            {/* Weather Effects */}
                            {(() => {
                              const progress = Math.min(100, Math.max(0, (selectedGoal.current_amount / selectedGoal.target_amount) * 100));
                              return progress > 75 ? (
                                <div className="absolute top-0 left-0 w-full h-1/3 pointer-events-none">
                                  {[...Array(20)].map((_, i) => (
                                    <div
                                      key={i}
                                      className="absolute w-1 h-1 bg-white rounded-full animate-ping opacity-60"
                                      style={{
                                        left: `${Math.random() * 100}%`,
                                        top: `${Math.random() * 100}%`,
                                        animationDelay: `${Math.random() * 2}s`,
                                        animationDuration: `${1 + Math.random()}s`
                                      }}
                                    />
                                  ))}
                                </div>
                              ) : null;
                            })()}
                          </div>
                        </div>

                        {/* Stage Descriptions removed as the graph now shows these details */}
                      </div>
                    </>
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
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
