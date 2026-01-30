import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Progress } from '../ui/progress';
import { useGoals } from '../../hooks/useGoals';
import { useAuth } from '../../services/auth/AuthContext';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function SavingGoalsOverview() {
  const { user, isAuthenticated } = useAuth();
  const { goals, loading } = useGoals({}, isAuthenticated);

  // Helper to resolve color based on category or title
  const getGoalColor = (goal) => {
    const title = (goal.title || goal.name || '').toLowerCase();
    const category = (goal.category || '').toLowerCase();

    if (category === 'emergency' || title.includes('emergency')) return 'bg-rose-500';
    if (category === 'house' || title.includes('house') || title.includes('home')) return 'bg-emerald-500';
    if (category === 'car' || title.includes('car')) return 'bg-orange-500';
    if (category === 'vacation' || title.includes('travel') || title.includes('vacation')) return 'bg-sky-500';
    if (category === 'education' || title.includes('learn') || title.includes('college')) return 'bg-indigo-500';
    if (category === 'retirement' || title.includes('retirement')) return 'bg-purple-500';

    return 'bg-slate-400'; // Default
  };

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
          title: goal.title || goal.name || 'Untitled Goal',
          colorClass: getGoalColor(goal)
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

  if (loading) {
    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4 }}
        className="h-full"
      >
        <div className="relative rounded-2xl h-full overflow-hidden border border-slate-100 shadow-2xl bg-white">
          <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex items-center justify-center">
            <div className="text-center">
              <p className="text-slate-800 text-sm font-bold tracking-tight">Loading goals...</p>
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
        <div className="relative rounded-2xl h-full overflow-hidden border border-slate-100 shadow-2xl bg-white">
          <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col">
            <CardHeader className="pb-3 pt-6 px-6 flex-shrink-0">
              <div className="flex items-center justify-between">
                <CardTitle className="text-slate-900 text-[18.5px] font-black tracking-tight">Saving Goals</CardTitle>
                <Link to="/goals">
                  <button className="p-1.5 rounded-full hover:bg-white/20 transition-colors">
                    <ArrowRight className="w-4 h-4 text-slate-900" />
                  </button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="flex-1 flex items-center justify-center">
              <div className="text-center px-4">
                <p className="text-slate-900 text-sm font-bold tracking-tight">No active goals</p>
                <p className="text-slate-800 text-[10px] font-bold tracking-tighter mt-1 opacity-60">Create a goal to start saving</p>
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
      <div className="relative rounded-2xl h-full overflow-hidden border border-slate-100 shadow-2xl bg-white hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
        <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col">
          <CardHeader className="pb-3 pt-6 px-6 flex-shrink-0">
            <div className="flex items-center justify-between">
              <CardTitle className="text-slate-900 text-[18.5px] font-black tracking-tight mb-0">Saving Goals</CardTitle>
              <Link to="/goals">
                <button className="p-1.5 rounded-full hover:bg-slate-50 transition-colors group">
                  <ArrowRight className="w-4 h-4 text-slate-900 group-hover:scale-110 transition-transform" />
                </button>
              </Link>
            </div>
          </CardHeader>

          <CardContent className="pt-2 pb-6 px-6 flex-1 overflow-y-auto min-h-0" style={{ maxHeight: '310px' }}>
            <div className="space-y-3">
              {displayGoals.map((goal, index) => (
                <motion.div
                  key={goal.id || index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  className="relative pl-4 pr-4 py-4 rounded-xl bg-slate-50 border border-slate-100 shadow-sm transition-all duration-300 hover:shadow-md group overflow-hidden"
                >
                  {/* Vertical Accent Strip */}
                  <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${goal.colorClass}`} />

                  <div className="flex flex-col gap-3">
                    {/* Header: Title and Percentage */}
                    <div className="flex items-center justify-between">
                      <h4 className="text-[15px] font-bold text-slate-900 tracking-tight truncate pr-2">
                        {goal.title}
                      </h4>
                      <span className="text-[11px] font-black text-slate-900 bg-white border border-slate-200 px-2 py-0.5 rounded-full shadow-sm">
                        {Math.round(goal.progressPercentage)}%
                      </span>
                    </div>

                    {/* Progress Bar Area */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                        <span>Progress</span>
                        <div className="text-slate-900 space-x-1">
                          <span className="text-indigo-600">${Math.round(goal.currentAmount).toLocaleString()}</span>
                          <span className="text-slate-300 font-normal">/</span>
                          <span>${Math.round(goal.targetAmount).toLocaleString()}</span>
                        </div>
                      </div>
                      <Progress
                        value={goal.progressPercentage}
                        className="h-1.5 bg-slate-200"
                        indicatorClassName={goal.colorClass}
                      />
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

