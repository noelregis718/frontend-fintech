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
          className="relative rounded-[32px] h-full overflow-hidden border border-white/20 shadow-2xl bg-white/10 backdrop-blur-2xl"
        >
          {/* 1. Vibrant Backdrop (Gradient Blobs) */}
          <div className="absolute top-[-20%] left-[-20%] w-[80%] h-[80%] rounded-full bg-purple-500/30 blur-[80px]" />
          <div className="absolute bottom-[-20%] right-[-20%] w-[80%] h-[80%] rounded-full bg-blue-500/30 blur-[80px]" />
          <div className="absolute top-[20%] right-[10%] w-[40%] h-[40%] rounded-full bg-pink-500/30 blur-[60px]" />

          {/* 2. Frosted Glass Texture (Noise/Sheen) */}
          <div className="absolute inset-0 bg-white/5" />
          <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent pointer-events-none" />

          {/* Content */}
          <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex items-center justify-center">
            <div className="text-center">
              <p className="text-slate-800 text-sm font-bold uppercase tracking-tight">Loading goals...</p>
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
          className="relative rounded-[32px] h-full overflow-hidden border border-white/20 shadow-2xl bg-white/10 backdrop-blur-2xl"
        >
          {/* 1. Vibrant Backdrop (Gradient Blobs) */}
          <div className="absolute top-[-20%] left-[-20%] w-[80%] h-[80%] rounded-full bg-purple-500/30 blur-[80px]" />
          <div className="absolute bottom-[-20%] right-[-20%] w-[80%] h-[80%] rounded-full bg-blue-500/30 blur-[80px]" />
          <div className="absolute top-[20%] right-[10%] w-[40%] h-[40%] rounded-full bg-pink-500/30 blur-[60px]" />

          {/* 2. Frosted Glass Texture (Noise/Sheen) */}
          <div className="absolute inset-0 bg-white/5" />
          <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent pointer-events-none" />

          {/* Content */}
          <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col">
            <CardHeader className="pb-3 pt-6 px-6 flex-shrink-0">
              <div className="flex items-center justify-between">
                <CardTitle className="text-slate-900 text-sm font-black uppercase tracking-tight">Saving Goals</CardTitle>
                <Link to="/goals">
                  <button className="p-1.5 rounded-full hover:bg-white/20 transition-colors">
                    <ArrowRight className="w-4 h-4 text-slate-900" />
                  </button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="flex-1 flex items-center justify-center">
              <div className="text-center px-4">
                <p className="text-slate-900 text-sm font-bold uppercase tracking-tight">No active goals</p>
                <p className="text-slate-800 text-[10px] font-bold uppercase tracking-tighter mt-1 opacity-60">Create a goal to start saving</p>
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
        className="relative rounded-[32px] h-full overflow-hidden border border-white/20 shadow-2xl bg-white/10 backdrop-blur-2xl"
      >
        {/* 1. Vibrant Backdrop (Gradient Blobs) */}
        <div className="absolute top-[-20%] left-[-20%] w-[80%] h-[80%] rounded-full bg-purple-500/30 blur-[80px]" />
        <div className="absolute bottom-[-20%] right-[-20%] w-[80%] h-[80%] rounded-full bg-blue-500/30 blur-[80px]" />
        <div className="absolute top-[20%] right-[10%] w-[40%] h-[40%] rounded-full bg-pink-500/30 blur-[60px]" />

        {/* 2. Frosted Glass Texture (Noise/Sheen) */}
        <div className="absolute inset-0 bg-white/5" />
        <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent pointer-events-none" />

        {/* Content */}
        <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col">
          <CardHeader className="pb-3 pt-6 px-6 flex-shrink-0">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-slate-900 text-[16px] font-black uppercase tracking-tight mb-0">Saving Goals</CardTitle>
                <p className="text-[10px] font-bold text-slate-800 uppercase tracking-tighter mt-0 opacity-60">Track your progress</p>
              </div>
              <Link to="/goals">
                <button className="p-1.5 rounded-full hover:bg-white/20 transition-colors group">
                  <ArrowRight className="w-4 h-4 text-slate-900 group-hover:scale-110 transition-transform" />
                </button>
              </Link>
            </div>
          </CardHeader>

          <CardContent className="pt-2 pb-6 px-6 flex-1 overflow-y-auto min-h-0" style={{ maxHeight: '280px' }}>
            <div className="space-y-4">
              {displayGoals.map((goal, index) => (
                <motion.div
                  key={goal.id || index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  className="p-4 rounded-2xl bg-white/80 border border-white shadow-sm transition-all duration-300 hover:bg-white group"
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
                      <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight truncate group-hover:text-slate-800">
                        {goal.title}
                      </h4>
                      <p className="text-[10px] font-bold text-slate-800 uppercase tracking-tighter opacity-60">Saved / Target</p>
                    </div>

                    {/* Amounts */}
                    <div className="text-right">
                      <div className="text-sm font-black text-slate-900">
                        <span className="bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
                          ${goal.currentAmount.toFixed(0)}
                        </span>
                        <span className="text-slate-800 opacity-40"> / </span>
                        ${goal.targetAmount.toFixed(0)}
                      </div>
                    </div>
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

