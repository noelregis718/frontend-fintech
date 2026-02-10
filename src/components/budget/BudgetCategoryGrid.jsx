import React from 'react';
import { motion } from 'framer-motion';
import { Laptop, ArrowRight, LayoutGrid, ShoppingBag, Home, Star } from 'lucide-react';
import { Card, CardContent } from '../ui/card';
import { Button } from '../ui/button';
import { Progress } from '../ui/progress';

const BudgetCategoryGrid = ({
    budgetCategoriesData,
    setShowAIConfig,
    setShowAIModal,
    setShowBudgetModal,
    formatCurrency,
    formatCategoryName,
    setShowGoalForm
}) => {
    return (
        <motion.div
            whileHover={{ y: -5 }}
            transition={{ duration: 0.3 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative rounded-2xl overflow-hidden bg-white border border-slate-100 shadow-xl hover:shadow-2xl transition-all duration-300 w-full h-full"
            style={{ minHeight: '450px' }}
        >
            <Card className="relative z-10 bg-transparent border-0 shadow-none h-full">
                <CardContent className="px-6 pt-4 pb-5 flex flex-col h-full">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-6 flex-shrink-0">
                        <div className="text-slate-900 text-[18.5px] font-black tracking-tight">Budget Categories</div>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                className="relative bg-slate-50 border-slate-200 text-slate-900 hover:bg-slate-100 hover:border-slate-300 transition-all rounded-md px-3 py-1.5 text-xs font-black tracking-tighter shadow-none flex items-center gap-2 group overflow-hidden"
                                onClick={() => {
                                    setShowAIConfig(true);
                                    setShowAIModal(true);
                                }}>
                                <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                                <span className="relative z-10">Create Budget</span>
                            </Button>
                            <Button
                                className="bg-slate-50 hover:bg-slate-100 text-slate-900 border border-slate-200 rounded-md px-3 py-1.5 text-xs font-black tracking-tighter shadow-none transition-all active:scale-95 flex items-center gap-2"
                                onClick={() => setShowBudgetModal(true)}
                            >
                                <span>Edit Budget</span>
                            </Button>
                        </div>
                    </div>

                    <style dangerouslySetInnerHTML={{
                        __html: `
              .budget-categories-scroll::-webkit-scrollbar { width: 10px; height: 10px; }
              .budget-categories-scroll::-webkit-scrollbar-track { background: transparent; border-radius: 9999px; }
              .budget-categories-scroll::-webkit-scrollbar-thumb { background: linear-gradient(180deg, #9ca3af 0%, #6b7280 100%); border-radius: 9999px; border: 2px solid #ffffff; transition: all 0.3s ease; }
              .budget-categories-scroll::-webkit-scrollbar-thumb:hover { background: linear-gradient(180deg, #6b7280 0%, #4b5563 100%); border: 2px solid #e5e7eb; box-shadow: 0 2px 4px rgba(107, 114, 128, 0.3); }
              .budget-categories-scroll::-webkit-scrollbar-thumb:active { background: linear-gradient(180deg, #4b5563 0%, #374151 100%); }
          `}} />

                    <div
                        className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 overflow-y-auto pr-2 budget-categories-scroll flex-grow relative"
                        style={{ maxHeight: '420px', scrollbarWidth: 'thin', scrollbarColor: '#CBD5E1 transparent' }}
                    >
                        {(!budgetCategoriesData.allDashBudges?.length && !budgetCategoriesData.allTrakletCategories?.length) ? (
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-8">
                                <h3 className="text-lg font-black text-slate-900 mb-2">No categories yet</h3>
                                <p className="text-sm font-medium text-slate-500 max-w-[240px]">
                                    Create your first budget category to start tracking your spending goals!
                                </p>
                            </div>
                        ) : (
                            <>
                                {/* Left Column */}
                                <div className="space-y-4">
                                    {budgetCategoriesData.allDashBudges?.map((cat, index) => {
                                        const colors = ['bg-indigo-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500', 'bg-sky-500', 'bg-purple-500'];
                                        return (
                                            <div key={index} className="relative bg-white pl-5 pr-4 py-4 rounded-xl border border-slate-200 shadow-sm transition-all hover:scale-[1.01] overflow-hidden">
                                                <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${colors[index % colors.length]}`} />
                                                <div className="flex items-center justify-between mb-2">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-[15px] font-black text-slate-900 tracking-tight">{formatCategoryName(cat.name)}</span>
                                                        {cat.categoryType === 'discretionary' && (
                                                            <span className="text-[10px] px-2 py-0.5 bg-purple-500/10 text-purple-700 rounded-full font-black tracking-tighter">Discretionary</span>
                                                        )}
                                                    </div>
                                                    <span className="text-[15px] font-black text-slate-900">{cat.percentage}%</span>
                                                </div>
                                                <div className="text-sm font-black text-slate-500 mb-2">
                                                    {formatCurrency(cat.spent)} <span className="text-slate-300">/</span> {formatCurrency(cat.budget)}
                                                </div>
                                                <Progress
                                                    value={cat.percentage}
                                                    className="h-1.5 bg-slate-100"
                                                    indicatorClassName={cat.percentage >= 100 ? 'bg-rose-500' : (cat.percentage > 90 ? 'bg-amber-500' : 'bg-indigo-600')}
                                                />
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Right Column */}
                                <div className="space-y-4">
                                    {budgetCategoriesData.allTrakletCategories?.map((cat, index) => {
                                        const colors = ['bg-indigo-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500', 'bg-sky-500', 'bg-purple-500'];
                                        const isLaptop = cat.name.toLowerCase().includes('laptop') || cat.name.toLowerCase().includes('computer');
                                        return (
                                            <div key={index} className="relative bg-white pl-5 pr-4 py-4 rounded-xl border border-slate-200 shadow-sm transition-all hover:scale-[1.01] overflow-hidden">
                                                <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${colors[(index + (budgetCategoriesData.allDashBudges?.length || 0)) % colors.length]}`} />
                                                <div className="flex items-center justify-between mb-2">
                                                    <div className="flex items-center gap-2">
                                                        {isLaptop ? (
                                                            <>
                                                                <Laptop className="w-4 h-4 text-pink-500" />
                                                                <div className="flex flex-col">
                                                                    <span className="text-[15px] font-black text-slate-900 tracking-tight">{formatCategoryName(cat.name)}</span>
                                                                    <span className="text-sm font-black text-slate-400 tracking-widest">Laptop Fund</span>
                                                                </div>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <span className="text-[15px] font-black text-slate-900 tracking-tight">{formatCategoryName(cat.name)}</span>
                                                                {cat.categoryType === 'discretionary' && (
                                                                    <span className="text-[10px] px-2 py-0.5 bg-purple-500/10 text-purple-700 rounded-full font-black tracking-tighter">Discretionary</span>
                                                                )}
                                                            </>
                                                        )}
                                                    </div>
                                                    <span className="text-[15px] font-black text-slate-900">{cat.percentage}%</span>
                                                </div>
                                                {isLaptop ? (
                                                    <>
                                                        <div className="flex items-center justify-between mb-2">
                                                            <Button size="sm" className="bg-white hover:bg-slate-50 text-slate-900 border border-slate-200 text-sm font-black px-3 py-1 h-auto rounded-lg tracking-wider" onClick={() => setShowGoalForm(true)}>+ Set Goal</Button>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <Progress value={cat.percentage} className="h-1.5 bg-slate-100 flex-1" />
                                                            <div className="flex items-center gap-1 opacity-60">
                                                                <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                                                                <span className="text-sm font-black text-slate-600">Details</span>
                                                                <ArrowRight className="w-3 h-3 text-slate-600" />
                                                            </div>
                                                        </div>
                                                    </>
                                                ) : (
                                                    <>
                                                        <div className="text-sm font-black text-slate-500 mb-2">
                                                            {formatCurrency(cat.spent)} <span className="text-slate-300">/</span> {formatCurrency(cat.budget)}
                                                        </div>
                                                        <Progress value={cat.percentage} className="h-1.5 bg-slate-100" />
                                                    </>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </>
                        )}
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
};

export default BudgetCategoryGrid;
