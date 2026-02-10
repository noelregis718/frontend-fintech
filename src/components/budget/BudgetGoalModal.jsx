import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle, DollarSign } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { DatePickerComponent } from "../ui/date-picker";

const BudgetGoalModal = ({
    isOpen,
    onClose,
    goalFormData,
    setGoalFormData,
    handleGoalSubmit,
    goalFormError,
    goalCategories,
    showCategoryDropdown,
    setShowCategoryDropdown,
    showPriorityDropdown,
    setShowPriorityDropdown,
    resetGoalForm
}) => {
    if (!isOpen || typeof document === 'undefined') return null;

    return createPortal(
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
                onClick={resetGoalForm}
            >
                <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                    className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl p-6"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-sm font-semibold">Add New Goal</h2>
                        <button onClick={resetGoalForm} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {goalFormError && (
                        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                            {goalFormError}
                        </div>
                    )}

                    <form onSubmit={handleGoalSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                            <Label htmlFor="goal-title">Goal Title</Label>
                            <Input
                                id="goal-title"
                                value={goalFormData.title}
                                onChange={(e) => setGoalFormData({ ...goalFormData, title: e.target.value })}
                                placeholder="Emergency Fund"
                                required
                            />
                        </div>
                        <div className="relative">
                            <Label>Category</Label>
                            <button
                                type="button"
                                onClick={() => setShowCategoryDropdown(prev => !prev)}
                                className="w-full flex items-center justify-between h-10 px-3 py-2 text-sm bg-white border border-gray-200 rounded-md focus:outline-none focus:border-gray-400"
                            >
                                <span className="flex items-center gap-2">
                                    {(() => {
                                        const cat = goalCategories.find(c => c.value === goalFormData.category) || goalCategories[0];
                                        const IconComp = cat.icon || DollarSign;
                                        return <IconComp className={`w-4 h-4 ${cat.iconColor || 'text-gray-500'}`} />;
                                    })()}
                                    {goalCategories.find(c => c.value === goalFormData.category)?.label || 'Select category'}
                                </span>
                                <span className="text-gray-400">▼</span>
                            </button>
                            {showCategoryDropdown && (
                                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg">
                                    {goalCategories.map((cat) => (
                                        <button
                                            key={cat.value}
                                            type="button"
                                            onClick={() => { setGoalFormData({ ...goalFormData, category: cat.value }); setShowCategoryDropdown(false); }}
                                            className={`w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-gray-50 ${goalFormData.category === cat.value ? 'bg-gray-50' : ''}`}
                                        >
                                            <span className="flex items-center gap-2">
                                                {React.createElement(cat.icon || DollarSign, { className: `w-4 h-4 ${cat.iconColor || 'text-gray-500'}` })}
                                                {cat.label}
                                            </span>
                                            {goalFormData.category === cat.value && <CheckCircle className="w-4 h-4 text-black" />}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div>
                            <Label htmlFor="goal-target-amount">Target Amount</Label>
                            <Input
                                id="goal-target-amount"
                                type="number"
                                step="0.01"
                                value={goalFormData.target_amount}
                                onChange={(e) => setGoalFormData({ ...goalFormData, target_amount: e.target.value })}
                                placeholder="5000"
                                required
                            />
                        </div>
                        <div>
                            <Label htmlFor="goal-target-date">Target Date</Label>
                            <DatePickerComponent
                                value={goalFormData.target_date}
                                onChange={(val) => setGoalFormData({ ...goalFormData, target_date: val })}
                                placeholder="Select target date"
                                triggerClassName="w-full"
                            />
                        </div>
                        <div>
                            <Label htmlFor="goal-monthly-contribution">Monthly Contribution</Label>
                            <Input
                                id="goal-monthly-contribution"
                                type="number"
                                step="0.01"
                                value={goalFormData.monthly_contribution}
                                onChange={(e) => setGoalFormData({ ...goalFormData, monthly_contribution: e.target.value })}
                                placeholder="500"
                                required
                            />
                        </div>
                        <div className="relative">
                            <Label>Priority</Label>
                            <button
                                type="button"
                                onClick={() => setShowPriorityDropdown(prev => !prev)}
                                className="w-full flex items-center justify-between h-10 px-3 py-2 text-sm bg-white border border-gray-200 rounded-md focus:outline-none focus:border-gray-400"
                            >
                                <span className="flex items-center gap-2">
                                    <span className={`w-2.5 h-2.5 rounded-full ${goalFormData.priority === 'high' ? 'bg-red-500' : goalFormData.priority === 'medium' ? 'bg-yellow-500' : 'bg-green-500'}`}></span>
                                    {goalFormData.priority.charAt(0).toUpperCase() + goalFormData.priority.slice(1)}
                                </span>
                                <span className="text-gray-400">▼</span>
                            </button>
                            {showPriorityDropdown && (
                                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg">
                                    {['low', 'medium', 'high'].map((p) => (
                                        <button
                                            key={p}
                                            type="button"
                                            onClick={() => { setGoalFormData({ ...goalFormData, priority: p }); setShowPriorityDropdown(false); }}
                                            className={`w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-gray-50 ${goalFormData.priority === p ? 'bg-gray-50' : ''}`}
                                        >
                                            <span className="flex items-center gap-2">
                                                <span className={`w-2.5 h-2.5 rounded-full ${p === 'high' ? 'bg-red-500' : p === 'medium' ? 'bg-yellow-500' : 'bg-green-500'}`}></span>
                                                {p.charAt(0).toUpperCase() + p.slice(1)}
                                            </span>
                                            {goalFormData.priority === p && <CheckCircle className="w-4 h-4 text-black" />}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="md:col-span-2">
                            <Label htmlFor="goal-description">Description (Optional)</Label>
                            <textarea
                                id="goal-description"
                                value={goalFormData.description || ''}
                                onChange={(e) => setGoalFormData({ ...goalFormData, description: e.target.value })}
                                placeholder="Add a description for your goal"
                                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:border-gray-400 resize-none"
                                rows={3}
                            />
                        </div>
                        <div className="md:col-span-2 flex gap-3 justify-end pt-4 border-t border-gray-200">
                            <Button type="button" variant="outline" onClick={resetGoalForm} className="flex-1 md:flex-initial">Cancel</Button>
                            <Button type="submit" className="flex-1 md:flex-initial bg-purple-600 hover:bg-purple-700 text-white">Create Goal</Button>
                        </div>
                    </form>
                </motion.div>
            </motion.div>
        </AnimatePresence>,
        document.body
    );
};

export default BudgetGoalModal;
