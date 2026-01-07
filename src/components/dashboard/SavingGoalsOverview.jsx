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
        <div 
          className="rounded-[24px] relative overflow-hidden h-full flex flex-col"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.5)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            border: '1px solid rgba(255, 255, 255, 0.3)',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
          }}
        >
          {/* Shiny effect overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />
          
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
        <div 
          className="rounded-[24px] relative overflow-hidden h-full flex flex-col"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.5)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            border: '1px solid rgba(255, 255, 255, 0.3)',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
          }}
        >
          {/* Shiny effect overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />
          
          {/* Content */}
          <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col">
            <CardHeader className="pb-3 pt-4 px-4 flex-shrink-0">
              <div className="flex items-center justify-between">
                <CardTitle className="text-gray-600 text-sm font-medium">Saving Goals</CardTitle>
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
      <div
        className="rounded-[24px] relative overflow-hidden h-full flex flex-col"
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.5)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          border: '1px solid rgba(255, 255, 255, 0.3)',
          boxShadow:
            '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
        }}
      >
        {/* Shiny effect overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />
        
        {/* Content */}
        <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col">
          <CardHeader className="pb-3 pt-4 px-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <CardTitle className="text-gray-600 text-sm font-medium">Saving Goals</CardTitle>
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
                className="space-y-2 group"
              >
                {/* Big-percent scorecard row (no bars/rings) */}
                <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3">
                  {/* Big percent anchor */}
                  <div className="relative">
                    <span className="text-2xl md:text-3xl font-extrabold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent leading-none">
                      {Math.round(goal.progressPercentage)}%
                    </span>
                    <div className="absolute -inset-1 -z-10 rounded-full opacity-10 group-hover:opacity-20 transition-opacity bg-gradient-to-r from-purple-600 to-indigo-600 blur"></div>
                  </div>

                  {/* Title and label */}
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold text-gray-900 truncate group-hover:text-gray-800">
                      {goal.title}
                    </h4>
                    <p className="text-[11px] text-gray-500">Saved / Target</p>
                  </div>

                  {/* Amounts */}
                  <div className="text-right">
                    <div className="text-sm font-bold text-gray-900">
                      <span className="bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
                        ${goal.currentAmount.toFixed(0)}
                      </span>
                      <span className="text-gray-500"> / </span>
                      ${goal.targetAmount.toFixed(0)}
                    </div>
                  </div>
                </div>

                {/* Soft divider */}
                {index < displayGoals.length - 1 && (
                  <div className="h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent"></div>
                )}
              </motion.div>
            ))}
          </div>
        </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}

