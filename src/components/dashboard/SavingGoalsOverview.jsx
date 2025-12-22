import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { useGoals } from '../../hooks/useGoals';
import { useAuth } from '../../services/auth/AuthContext';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function SavingGoalsOverview() {
  const { user, isAuthenticated } = useAuth();
  const { goals, loading } = useGoals({}, isAuthenticated);

  // Get top 3-5 active goals, sorted by priority or progress
  const displayGoals = useMemo(() => {
    if (!goals || goals.length === 0) return [];

    return goals
      .filter(goal => goal.is_active !== false && goal.isAchieved !== true)
      .map(goal => {
        const targetAmount = parseFloat(goal.target_amount || goal.targetAmount || 0);
        const currentAmount = parseFloat(goal.current_amount || goal.currentAmount || 0);
        const progressPercentage = targetAmount > 0 
          ? Math.min(100, (currentAmount / targetAmount) * 100) 
          : 0;

        return {
          ...goal,
          targetAmount,
          currentAmount,
          progressPercentage,
          title: goal.title || goal.name || 'Untitled Goal'
        };
      })
      .sort((a, b) => {
        // Sort by priority (high > medium > low) then by progress
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        const aPriority = priorityOrder[a.priority] || 2;
        const bPriority = priorityOrder[b.priority] || 2;
        
        if (aPriority !== bPriority) {
          return bPriority - aPriority;
        }
        return b.progressPercentage - a.progressPercentage;
      })
      .slice(0, 5); // Show top 5 goals
  }, [goals]);

  // Format amount for display
  const formatAmount = (amount) => {
    if (amount >= 100000) {
      return `${(amount / 100000).toFixed(1)} L`;
    } else if (amount >= 1000) {
      return `$${(amount / 1000).toFixed(1)}k`;
    }
    return `$${amount.toFixed(0)}`;
  };

  if (loading) {
    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4 }}
        className="h-full"
      >
        <div className="rounded-xl relative overflow-hidden h-full flex flex-col">
          {/* Darker purple background layer - visible base */}
          <div className="absolute inset-0 bg-gradient-to-br from-purple-400/60 via-purple-300/70 to-indigo-300/60 rounded-xl"></div>
          
          {/* Glossy white overlay with backdrop blur */}
          <div className="absolute inset-0 bg-white/70 backdrop-blur-lg rounded-xl border border-purple-300/50"></div>
          
          {/* Additional glossy highlight layer */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/35 via-transparent to-purple-200/30 rounded-xl pointer-events-none"></div>
          
          {/* Content */}
          <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex items-center justify-center">
            <div className="text-center">
              <p className="text-gray-500 text-sm">Loading goals...</p>
            </div>
          </Card>
        </div>
      </motion.div>
    );
  }

  if (!displayGoals || displayGoals.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4 }}
        className="h-full"
      >
        <div className="rounded-xl relative overflow-hidden h-full flex flex-col">
          {/* Darker purple background layer - visible base */}
          <div className="absolute inset-0 bg-gradient-to-br from-purple-400/60 via-purple-300/70 to-indigo-300/60 rounded-xl"></div>
          
          {/* Glossy white overlay with backdrop blur */}
          <div className="absolute inset-0 bg-white/70 backdrop-blur-lg rounded-xl border border-purple-300/50"></div>
          
          {/* Additional glossy highlight layer */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/35 via-transparent to-purple-200/30 rounded-xl pointer-events-none"></div>
          
          {/* Content */}
          <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col">
            <CardHeader className="pb-3 pt-4 px-4 flex-shrink-0">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl font-medium text-gray-600">Saving Goals</CardTitle>
                <Link to="/goals">
                  <button className="p-1.5 rounded-full hover:bg-gray-100 transition-colors">
                    <ArrowRight className="w-4 h-4 text-gray-600" />
                  </button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="flex-1 flex items-center justify-center">
              <div className="text-center px-4">
                <p className="text-gray-500 text-sm">No active goals</p>
                <p className="text-gray-400 text-xs mt-1">Create a goal to start saving</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4 }}
      className="h-full"
    >
      <div className="rounded-xl relative overflow-hidden h-full flex flex-col">
        {/* Enhanced glossy / frosted glass effect - matches AI chat and Total Balance */}
        {/* Base vertical purple fade */}
        <div className="absolute inset-0 bg-gradient-to-b from-purple-400/85 via-purple-300/65 to-white/92 rounded-xl pointer-events-none" />
        {/* Stronger top glow */}
        <div className="absolute inset-0 bg-gradient-to-b from-purple-500/80 via-transparent to-transparent rounded-xl pointer-events-none" />
        {/* Stronger bottom glow */}
        <div className="absolute inset-0 bg-gradient-to-t from-purple-300/55 via-transparent to-transparent rounded-xl pointer-events-none" />
        {/* Glass overlay */}
        <div className="absolute inset-0 bg-white/80 backdrop-blur-xl rounded-xl border border-purple-300/50 shadow-[0_18px_45px_rgba(88,28,135,0.25)] pointer-events-none" />
        {/* Highlight sheen */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/10 rounded-xl pointer-events-none" />
        
        {/* Content */}
        <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col">
          <CardHeader className="pb-3 pt-4 px-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold text-gray-900">Saving Goals</CardTitle>
            <Link to="/goals">
              <button className="p-1.5 rounded-full hover:bg-gray-100 transition-colors">
                <ArrowRight className="w-4 h-4 text-gray-600" />
              </button>
            </Link>
          </div>
        </CardHeader>
        
        <CardContent className="pt-2 pb-4 px-4 flex-1 overflow-y-auto min-h-0" style={{ maxHeight: '230px' }}>
          <div className="space-y-4">
            {displayGoals.map((goal, index) => (
              <motion.div
                key={goal.id || index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                className="space-y-2"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-gray-900">
                    {goal.title}
                  </h4>
                  <span className="text-xs font-medium text-gray-600">
                    {formatAmount(goal.targetAmount)}
                  </span>
                </div>
                
                {/* Progress Bar */}
                <div className="relative w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${goal.progressPercentage}%` }}
                    transition={{ duration: 0.8, delay: index * 0.1, ease: "easeOut" }}
                    className="absolute top-0 left-0 h-full bg-gradient-to-r from-purple-600 to-indigo-600 rounded-full"
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500">
                    {goal.progressPercentage.toFixed(0)}%
                  </span>
                  <span className="text-xs text-gray-600">
                    ${goal.currentAmount.toFixed(0)} / ${goal.targetAmount.toFixed(0)}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}

