import React from "react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { Plus } from "lucide-react";
import { Progress } from "../../components/ui/progress";
import { Button } from "../../components/ui/button";
import SkeletonList from "../../components/common/SkeletonList";
import { resolveCategoryInfo } from "./GoalUtils";

export const GoalList = ({ goalList, loading, onOpenGoal, onEdit, onDelete, onShowForm, accessError }) => {
    if (loading) return <SkeletonList rows={6} />;

    if (goalList.length === 0) {
        return (
            <div className="bg-white/95 rounded-2xl p-8 text-center shadow-xl border border-white/20">
                <h3 className="text-lg font-black text-slate-900 mb-2 uppercase tracking-tight">No goals found</h3>
                <p className="text-slate-500 mb-4 font-medium text-sm">Get started by creating your first savings goal.</p>
                <Button
                    onClick={onShowForm}
                    variant="outline"
                    className="bg-white text-gray-800 border-gray-300 hover:bg-gray-50 rounded-lg px-6 font-medium text-xs"
                    disabled={Boolean(accessError)}
                >
                    <Plus className="w-3 h-3 mr-2" />
                    Create Your First Goal
                </Button>
            </div>
        );
    }

    return (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {goalList.map((goal) => {
                const progress = (goal.current_amount / goal.target_amount) * 100;
                const daysRemaining = Math.ceil((new Date(goal.target_date) - new Date()) / (1000 * 60 * 60 * 24));
                const categoryInfo = resolveCategoryInfo(goal);

                return (
                    <motion.div
                        key={goal.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        whileHover={{ y: -5 }}
                        transition={{ duration: 0.3 }}
                        className="cursor-pointer group"
                        onClick={() => onOpenGoal(goal)}
                    >
                        <div className="bg-white/95 rounded-[16px] p-6 shadow-lg hover:shadow-2xl border border-white/20 transition-all duration-300 h-full flex flex-col">
                            <div className="flex items-start justify-between gap-3 mb-4">
                                <h3 className="text-[22px] font-black text-slate-900 tracking-tight leading-tight line-clamp-2">
                                    {goal.title}
                                </h3>
                            </div>

                            {goal.description && (
                                <p className="text-[15px] text-slate-500 font-medium mb-3 line-clamp-2">{goal.description}</p>
                            )}
                            {!goal.description && <div className="mb-2"></div>}

                            <div className="mt-auto space-y-3">
                                <div>
                                    <div className="flex items-center justify-between text-[13px] font-bold text-slate-500 uppercase tracking-wide mb-1.5">
                                        <span>Progress</span>
                                        <span className="text-slate-900 tracking-tight">${goal.current_amount.toLocaleString()} / ${goal.target_amount.toLocaleString()}</span>
                                    </div>
                                    <Progress value={progress} className="h-2 bg-slate-100" indicatorClassName="bg-slate-900" />
                                    <div className="text-[13px] text-slate-400 font-medium text-center mt-1.5">
                                        {progress.toFixed(2)}% complete
                                    </div>
                                </div>

                                <div className="space-y-2 pt-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[13px] text-slate-500 font-medium">Monthly Contribution</span>
                                        <span className="text-[15px] font-black text-slate-900">${goal.monthly_contribution.toLocaleString()}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-[13px] text-slate-500 font-medium">Target Date</span>
                                        <span className="text-[15px] font-black text-slate-900">{format(new Date(goal.target_date), 'MMM d, yyyy')}</span>
                                    </div>
                                    {daysRemaining > 0 && (
                                        <div className="flex items-center justify-between">
                                            <span className="text-[13px] text-slate-500 font-medium">Days Remaining</span>
                                            <span className="text-[15px] font-black text-slate-900">{daysRemaining} days</span>
                                        </div>
                                    )}
                                </div>

                                <div className="flex gap-2 pt-1">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="flex-1 bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-bold text-[11px] h-8 rounded-lg"
                                        onClick={(e) => { e.stopPropagation(); onEdit(goal); }}
                                    >
                                        Edit
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="flex-1 bg-rose-50 border-rose-100 text-rose-600 hover:bg-rose-100 hover:text-rose-700 font-bold text-[11px] h-8 rounded-lg"
                                        onClick={(e) => { e.stopPropagation(); onDelete(goal.id); }}
                                    >
                                        Delete
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                );
            })}
        </div>
    );
};
