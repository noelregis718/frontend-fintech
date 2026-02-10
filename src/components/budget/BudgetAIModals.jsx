import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Input } from '../ui/input';
import { Plus, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const BudgetAIModals = ({
    showAIModal,
    setShowAIModal,
    aiRecommendations,
    showAIConfig,
    setShowAIConfig,
    aiConfig,
    setAiConfig,
    handleGenerateAIBudget,
    isAIGenerating,
    formatCurrency,
    setEditingRecommendation,
    setIsEditRecModalOpen,
    saveBudget,
    isEditRecModalOpen,
    editingRecommendation,
    handleSaveRecommendation
}) => {
    return (
        <>
            <Dialog open={showAIModal} onOpenChange={setShowAIModal}>
                <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Budget Assistant</DialogTitle>
                        <DialogDescription className="text-sm font-black text-slate-500">
                            {aiRecommendations && !showAIConfig
                                ? `Based on your ${aiConfig.method === 'ai-powered' ? 'spending patterns' : 'financial goals'}, we recommend the following monthly allocations.`
                                : "Configure how you want the system to generate your budget recommendations."}
                        </DialogDescription>
                    </DialogHeader>

                    {showAIConfig || !aiRecommendations ? (
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label className="text-sm font-black">Generation Method</Label>
                                <div className="grid grid-cols-1 gap-2">
                                    {[
                                        { id: 'ai-powered', label: 'Smart Analysis', desc: 'Intelligent optimization based on your deep spending patterns' },
                                        { id: '50/30/20', label: '50/30/20 Rule', desc: 'The gold standard of budgeting: 50% Needs, 30% Wants, 20% Savings' },
                                        { id: 'zero-based', label: 'Zero-Based', desc: 'Every dollar has a job: meticulous allocation based on historical trends' }
                                    ].map((m) => (
                                        <button
                                            key={m.id}
                                            onClick={() => setAiConfig({ ...aiConfig, method: m.id })}
                                            className={`text-left p-3 rounded-lg border transition-all ${aiConfig.method === m.id
                                                ? 'border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600'
                                                : 'border-gray-200 hover:border-indigo-300 hover:bg-gray-50'
                                                }`}
                                        >
                                            <div className="font-black text-sm text-gray-900">{m.label}</div>
                                            <div className="text-sm font-black text-gray-500">{m.desc}</div>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label className="text-sm font-black">Lookback Period (Days)</Label>
                                <div className="flex items-center gap-4">
                                    <input
                                        type="range" min="30" max="180" step="30"
                                        value={aiConfig.lookbackDays}
                                        onChange={(e) => setAiConfig({ ...aiConfig, lookbackDays: parseInt(e.target.value) })}
                                        className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                                    />
                                    <span className="text-sm font-black text-indigo-600 w-12 text-right">{aiConfig.lookbackDays}d</span>
                                </div>
                            </div>

                            <Button
                                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white mt-4 h-11"
                                onClick={handleGenerateAIBudget}
                                disabled={isAIGenerating}
                            >
                                {isAIGenerating ? "Analyzing Patterns..." : "Generate Budget"}
                            </Button>
                        </div>
                    ) : (
                        <div className="space-y-6 py-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-3 bg-indigo-50 rounded-lg border border-indigo-100">
                                    <div className="text-xs font-black text-indigo-600 uppercase">Method</div>
                                    <div className="text-sm font-black text-indigo-900 uppercase">
                                        {(aiRecommendations.method?.replace(/-/g, ' ') || 'Smart Analysis')}
                                    </div>
                                </div>
                                <div className="p-3 bg-green-50 rounded-lg border border-green-100">
                                    <div className="text-xs font-black text-green-600 uppercase">Total</div>
                                    <div className="text-sm font-black text-green-900">{formatCurrency(Math.abs(aiRecommendations.totalBudget))}</div>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <div className="flex items-center justify-between border-b pb-1">
                                    <h3 className="text-sm font-semibold text-gray-700">Recommendations</h3>
                                    <button onClick={() => setShowAIConfig(true)} className="text-sm font-black text-indigo-600 hover:underline">Adjust Settings</button>
                                </div>
                                <div className="space-y-2">
                                    {aiRecommendations.categories?.map((cat, idx) => (
                                        <div
                                            key={idx}
                                            className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-md transition-colors border border-transparent hover:border-gray-200 cursor-pointer"
                                            onClick={() => {
                                                setEditingRecommendation({ ...cat, originalIndex: idx });
                                                setIsEditRecModalOpen(true);
                                            }}
                                        >
                                            <div className="flex flex-col">
                                                <span className="text-sm font-black text-gray-900">{cat.name}</span>
                                                {cat.description && <span className="text-xs font-black text-gray-500 italic">{cat.description}</span>}
                                            </div>
                                            <div className="text-right">
                                                <div className="text-sm font-black text-gray-900">{formatCurrency(Math.abs(cat.budgetAmount))}</div>
                                                {cat.confidenceScore && <div className="text-[10px] font-black text-gray-400">conf: {Math.round(cat.confidenceScore * 100)}%</div>}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 pt-4 border-t">
                                <Button variant="outline" onClick={() => setShowAIModal(false)}>Close</Button>
                                <Button
                                    className="bg-indigo-600 hover:bg-indigo-700 text-white"
                                    onClick={() => {
                                        if (aiRecommendations.categories) {
                                            const updatedCategories = aiRecommendations.categories.map(c => ({
                                                name: c.name,
                                                budget: Math.abs(c.budgetAmount),
                                                categoryType: 'discretionary'
                                            }));
                                            saveBudget({
                                                amount: Math.abs(aiRecommendations.totalBudget),
                                                categories: updatedCategories,
                                                generationMethod: aiRecommendations.method
                                            });
                                            setShowAIModal(false);
                                            toast.success("Budget updated");
                                        }
                                    }}
                                >
                                    Apply
                                </Button>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            <Dialog open={isEditRecModalOpen} onOpenChange={setIsEditRecModalOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Edit Recommendation</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label className="text-right">Category</Label>
                            <Input
                                value={editingRecommendation?.name || ''}
                                onChange={(e) => setEditingRecommendation({ ...editingRecommendation, name: e.target.value })}
                                className="col-span-3"
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label className="text-right">Budget</Label>
                            <Input
                                type="number"
                                value={editingRecommendation?.budgetAmount || ''}
                                onChange={(e) => setEditingRecommendation({ ...editingRecommendation, budgetAmount: e.target.value })}
                                className="col-span-3"
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label className="text-right">Desc</Label>
                            <Input
                                value={editingRecommendation?.description || ''}
                                onChange={(e) => setEditingRecommendation({ ...editingRecommendation, description: e.target.value })}
                                className="col-span-3"
                            />
                        </div>
                    </div>
                    <div className="flex justify-end gap-3">
                        <Button variant="outline" onClick={() => setIsEditRecModalOpen(false)}>Cancel</Button>
                        <Button onClick={handleSaveRecommendation}>Save</Button>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
};

export default BudgetAIModals;
