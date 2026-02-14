import React, { useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { DollarSign } from "lucide-react";
import { Label } from "../../components/ui/label";
import { Input } from "../../components/ui/input";
import { Button } from "../../components/ui/button";
import DatePicker from "../../components/ui/date-picker";
import { categories } from "./GoalUtils";

export const GoalFormModal = ({ showForm, editingGoal, formData, setFormData, formError, onSubmit, onReset }) => {
    const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);

    if (!showForm) return null;

    return createPortal(
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
                onClick={onReset}
            >
                <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                    className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl p-6"
                    onClick={(e) => e.stopPropagation()}
                >
                    <h2 className="text-xl font-semibold mb-4">
                        {editingGoal ? 'Edit Goal' : 'Add New Goal'}
                    </h2>
                    <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div className="space-y-2">
                            <Label htmlFor="title">Goal Title</Label>
                            <Input
                                id="title"
                                value={formData.title}
                                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                placeholder="Emergency Fund"
                                required
                            />
                        </div>
                        <div className="relative space-y-2">
                            <Label>Category</Label>
                            <button
                                type="button"
                                onClick={() => setShowCategoryDropdown(prev => !prev)}
                                className="w-full flex items-center justify-between h-10 px-3 py-2 text-sm bg-white border border-gray-200 rounded-md focus:outline-none focus:border-gray-400"
                            >
                                <span className="flex items-center gap-2">
                                    {(() => {
                                        const cat = categories.find(c => c.value === formData.category) || categories[0];
                                        const IconComp = cat.icon || DollarSign;
                                        return <IconComp className={`w-4 h-4 ${cat.iconColor || 'text-gray-500'}`} />;
                                    })()}
                                    {categories.find(c => c.value === formData.category)?.label || 'Select category'}
                                </span>
                                <span className="text-gray-400 text-[10px]">▼</span>
                            </button>
                            {showCategoryDropdown && (
                                <div className="absolute z-[100] w-full mt-1 bg-white border border-gray-200 rounded-md shadow-xl max-h-60 overflow-y-auto">
                                    {categories.map((cat) => (
                                        <button
                                            key={cat.value}
                                            type="button"
                                            onClick={() => { setFormData({ ...formData, category: cat.value }); setShowCategoryDropdown(false); }}
                                            className={`w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-gray-50 ${formData.category === cat.value ? 'bg-gray-50' : ''}`}
                                        >
                                            <span className="flex items-center gap-2">
                                                {cat.label}
                                            </span>
                                            {formData.category === cat.value && (
                                                <span className="text-black font-bold">✔</span>
                                            )}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="target_amount">Target Amount</Label>
                            <Input
                                id="target_amount"
                                type="number"
                                step="0.01"
                                value={formData.target_amount}
                                onChange={(e) => setFormData({ ...formData, target_amount: e.target.value })}
                                placeholder="5000"
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="target_date">Target Date</Label>
                            <DatePicker
                                value={formData.target_date}
                                onChange={(val) => setFormData({ ...formData, target_date: val })}
                                placeholder="Select target date"
                                triggerClassName="w-full"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="monthly_contribution">Monthly Contribution</Label>
                            <Input
                                id="monthly_contribution"
                                type="number"
                                step="0.01"
                                value={formData.monthly_contribution}
                                onChange={(e) => setFormData({ ...formData, monthly_contribution: e.target.value })}
                                placeholder="500"
                                required
                            />
                        </div>
                        <div className="relative space-y-2">
                            <Label>Priority</Label>
                            {/* Simple Priority Selector */}
                            <div className="flex gap-2">
                                {['low', 'medium', 'high'].map(p => (
                                    <Button
                                        key={p}
                                        type="button"
                                        variant={formData.priority === p ? "default" : "outline"}
                                        className="flex-1 capitalize h-10"
                                        onClick={() => setFormData({ ...formData, priority: p })}
                                    >
                                        {p}
                                    </Button>
                                ))}
                            </div>
                        </div>
                        <div className="md:col-span-2 space-y-2">
                            <Label htmlFor="description">Description</Label>
                            <Input
                                id="description"
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                placeholder="What is this goal for?"
                            />
                        </div>
                        <div className="md:col-span-2 flex gap-3 pt-4">
                            <Button type="button" variant="outline" onClick={onReset} className="flex-1 h-11 font-bold">Cancel</Button>
                            <Button type="submit" variant="secondary" className="flex-1 h-11 font-bold bg-gray-200 text-gray-900">
                                {editingGoal ? 'Update Goal' : 'Create Goal'}
                            </Button>
                        </div>
                        {formError && <p className="md:col-span-2 text-red-500 text-xs font-bold mt-2">{formError}</p>}
                    </form>
                </motion.div>
            </motion.div>
        </AnimatePresence>,
        document.body
    );
};
