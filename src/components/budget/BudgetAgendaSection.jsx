import React from 'react';
import { motion } from 'framer-motion';
import { CheckSquare, Square, Trash2, Plus } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/card';

const BudgetAgendaSection = ({
    agendaItems,
    toggleTodo,
    deleteTodo,
    newTodo,
    setNewTodo,
    addTodo,
    budgetStatusSummary,
    setShowAgendaModal
}) => {
    return (
        <motion.div
            whileHover={{ y: -5 }}
            transition={{ duration: 0.3 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative rounded-2xl overflow-hidden bg-white border border-slate-100 shadow-xl hover:shadow-2xl transition-all duration-300 w-full"
            style={{ minHeight: '390px', height: '390px', maxHeight: '390px' }}
        >
            <Card className="relative z-10 bg-transparent border-0 shadow-none h-auto">
                <CardHeader className="flex flex-row items-baseline justify-between pb-0">
                    <CardTitle className="text-slate-900 text-[18.5px] font-black tracking-tight">Agenda</CardTitle>
                    <button
                        onClick={() => setShowAgendaModal(true)}
                        className="px-3 py-1 bg-slate-50 rounded-md border border-slate-200 shadow-none text-sm font-black text-slate-500 hover:text-slate-700 hover:bg-slate-100 hover:border-slate-300 transition-all tracking-tight"
                    >
                        View all details
                    </button>
                </CardHeader>
                <CardContent className="space-y-1 pt-6" style={{ maxHeight: '390px', overflowY: 'auto' }}>
                    <div className="flex items-start gap-1">
                        <div className="w-52 flex-shrink-0 space-y-4">
                            <div className="space-y-3">
                                {agendaItems.map((item) => (
                                    <div key={item.id} className="flex items-center justify-between group">
                                        <div className="flex items-center gap-3 cursor-pointer flex-1" onClick={() => toggleTodo(item.id)}>
                                            <div className="flex-shrink-0">
                                                {item.completed ? (
                                                    <CheckSquare className="w-5 h-5 text-indigo-600" />
                                                ) : (
                                                    <Square className="w-5 h-5 text-slate-300 group-hover:text-indigo-400" />
                                                )}
                                            </div>
                                            <span className={`text-sm font-black text-slate-800 select-none ${item.completed ? 'line-through text-slate-400' : ''}`}>
                                                {item.text}
                                            </span>
                                        </div>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); deleteTodo(item.id); }}
                                            className="opacity-0 group-hover:opacity-100 p-1.5 text-slate-400 hover:text-red-500 transition-all rounded-lg hover:bg-red-50"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>

                            <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                                <Plus className="w-4 h-4 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="ADD TASK..."
                                    className="text-sm font-black text-slate-500 bg-transparent border-none outline-none focus:ring-0 placeholder:text-slate-300 w-full tracking-widest"
                                    value={newTodo}
                                    onChange={(e) => setNewTodo(e.target.value)}
                                    onKeyDown={addTodo}
                                />
                            </div>
                        </div>

                        <div className="flex-1 min-w-0 pl-4 border-l border-slate-100">
                            <div className="flex items-start gap-0 mb-0.5">
                                <div className="flex-1">
                                    <div className="text-sm font-black text-slate-500 tracking-tighter mb-4">Status Summary</div>
                                    {budgetStatusSummary.total > 0 ? (
                                        <div className="space-y-2 mb-4">
                                            {budgetStatusSummary.overBudget > 0 && (
                                                <div className="px-3 py-1.5 bg-red-500/10 border border-red-500/20 rounded-lg">
                                                    <div className="text-sm font-black text-red-700 tracking-tight">{budgetStatusSummary.overBudget} Over Budget</div>
                                                </div>
                                            )}
                                            {budgetStatusSummary.onTrack > 0 && (
                                                <div className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                                                    <div className="text-sm font-black text-amber-700 tracking-tight">{budgetStatusSummary.onTrack} Approaching Limit</div>
                                                </div>
                                            )}
                                            {budgetStatusSummary.underBudget > 0 && (
                                                <div className="px-3 py-1.5 bg-green-500/10 border border-green-500/20 rounded-lg">
                                                    <div className="text-sm font-black text-green-700 tracking-tight">{budgetStatusSummary.underBudget} Under Budget</div>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="text-sm font-black text-slate-400 py-4 text-center">No budget data available</div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
};

export default BudgetAgendaSection;
