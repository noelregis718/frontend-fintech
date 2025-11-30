import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import { 
  X, 
  DollarSign, 
  Calendar, 
  TrendingUp, 
  ShoppingBag, 
  Car, 
  Utensils, 
  Wifi, 
  Coffee,
  Save,
  RotateCcw,
  AlertCircle,
  CheckCircle,
  Loader2,
  Trash2,
  Plus
} from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { toast } from 'react-hot-toast';
import { BudgetService } from '../../services/api/budgetService';
import { useAuth } from '../../services/auth/AuthContext';

/**
 * Budget Adjustment Modal Component
 * Allows users to adjust their budget amount and categories
 */
export function BudgetAdjustmentModal({ 
  isOpen, 
  onClose, 
  currentBudget = null, 
  onSaveBudget,
  onDeleteBudget,
  budgetId = null,
  onAddCategory = null,
  className = "" 
}) {
  const [budgetAmount, setBudgetAmount] = useState(currentBudget ?? 0);
  const [budgetPeriod, setBudgetPeriod] = useState('monthly');
  const [categories, setCategories] = useState([
    { id: 'groceries', name: 'Groceries', amount: 0, icon: ShoppingBag, color: 'bg-green-100 text-green-700' },
    { id: 'transportation', name: 'Transportation', amount: 0, icon: Car, color: 'bg-blue-100 text-blue-700' },
    { id: 'dining', name: 'Dining Out', amount: 0, icon: Utensils, color: 'bg-orange-100 text-orange-700' },
    { id: 'utilities', name: 'Utilities', amount: 0, icon: Wifi, color: 'bg-purple-100 text-purple-700' },
    { id: 'entertainment', name: 'Entertainment', amount: 0, icon: Coffee, color: 'bg-pink-100 text-pink-700' },
    { id: 'others', name: 'Others', amount: 0, icon: DollarSign, color: 'bg-gray-100 text-gray-700' },
  ]);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [fetchedBudget, setFetchedBudget] = useState(null);
  const [isLoadingBudget, setIsLoadingBudget] = useState(false);
  const { user } = useAuth();

  // Fetch budget from GET /api/budgets/{userId} endpoint when modal opens
  useEffect(() => {
    if (isOpen && user?.id) {
      setIsLoadingBudget(true);
      console.log('🔄 BudgetAdjustmentModal - Fetching budget from GET /api/budgets/{userId} for user:', user.id);
      
      BudgetService.getBudget(user.id)
        .then((result) => {
          if (result.success && result.data) {
            const budgetData = result.data;
            const budgetAmount = parseFloat(
              budgetData.totalAmount || 
              budgetData.amount || 
              budgetData.totalBudget || 
              budgetData.budgetAmount || 
              0
            );
            
            if (Number.isFinite(budgetAmount) && budgetAmount >= 0) {
              console.log('✅ BudgetAdjustmentModal - Fetched budget from endpoint:', budgetAmount);
              setFetchedBudget(budgetAmount);
              setBudgetAmount(budgetAmount);
            } else {
              console.log('⚠️ BudgetAdjustmentModal - Invalid budget amount from endpoint, using prop value');
              setFetchedBudget(currentBudget ?? 0);
              setBudgetAmount(currentBudget ?? 0);
            }
          } else {
            console.log('⚠️ BudgetAdjustmentModal - Failed to fetch budget, using prop value');
            setFetchedBudget(currentBudget ?? 0);
            setBudgetAmount(currentBudget ?? 0);
          }
        })
        .catch((error) => {
          console.error('❌ BudgetAdjustmentModal - Error fetching budget:', error);
          setFetchedBudget(currentBudget ?? 0);
          setBudgetAmount(currentBudget ?? 0);
        })
        .finally(() => {
          setIsLoadingBudget(false);
        });
    }
  }, [isOpen, user?.id]);

  // Sync budget amount when currentBudget prop changes (fallback)
  useEffect(() => {
    if (isOpen && currentBudget !== undefined && !fetchedBudget) {
      setBudgetAmount(currentBudget);
    }
  }, [isOpen, currentBudget, fetchedBudget]);

  // Update hasChanges when budget or categories change
  useEffect(() => {
    const totalCategoryAmount = categories.reduce((sum, cat) => sum + cat.amount, 0);
    const hasBudgetChanged = budgetAmount !== currentBudget;
    const hasCategoriesChanged = totalCategoryAmount > 0;
    setHasChanges(hasBudgetChanged || hasCategoriesChanged);
  }, [budgetAmount, categories, currentBudget]);

  // Handle budget amount change
  const handleBudgetChange = (value) => {
    const numValue = parseFloat(value) || 0;
    setBudgetAmount(numValue);
  };

  // Handle category amount change
  const handleCategoryChange = (categoryId, amount) => {
    const numAmount = parseFloat(amount) || 0;
    setCategories(prev => 
      prev.map(cat => 
        cat.id === categoryId 
          ? { ...cat, amount: numAmount }
          : cat
      )
    );
  };

  // Calculate remaining budget
  const totalCategoryAmount = categories.reduce((sum, cat) => sum + cat.amount, 0);
  const remainingBudget = budgetAmount - totalCategoryAmount;
  const allocatedCategories = categories.filter(cat => cat.amount > 0);

  // Handle save
  const handleSave = async () => {
    if (budgetAmount <= 0) {
      toast.error('Budget amount must be greater than 0');
      return;
    }

    if (totalCategoryAmount > budgetAmount) {
      toast.error('Category amounts cannot exceed total budget');
      return;
    }

    setIsSaving(true);
    
    try {
      // Call parent save function which makes the API call
      if (onSaveBudget) {
        await onSaveBudget({
          amount: budgetAmount,
          period: budgetPeriod,
          startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          endDate: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0),
          autoRollover: true,
          notes: null,
          categories: categories.filter(cat => cat.amount > 0)
        });
      }
      
      toast.success('Budget updated successfully!');
      onClose();
    } catch (error) {
      console.error('Budget save error:', error);
      toast.error(error.message || 'Failed to save budget');
    } finally {
      setIsSaving(false);
    }
  };

  // Handle reset
  const handleReset = () => {
    setBudgetAmount(currentBudget);
    setCategories(prev => prev.map(cat => ({ ...cat, amount: 0 })));
    toast.info('Budget reset to original values');
  };

  // Handle delete
  const handleDelete = async () => {
    if (!budgetId || !onDeleteBudget) {
      toast.error('Cannot delete budget: No budget ID available');
      return;
    }

    setIsDeleting(true);
    try {
      await onDeleteBudget();
      toast.success('Budget deleted successfully!');
      onClose();
    } catch (error) {
      console.error('Budget delete error:', error);
      toast.error(error.message || 'Failed to delete budget');
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  // Quick budget presets
  const budgetPresets = [100, 200, 500, 1000, 1500];

  if (!isOpen) return null;

  return createPortal(
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-2xl font-bold text-gray-900">Adjust Budget</h2>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Budget Amount Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <DollarSign className="w-5 h-5 text-purple-600" />
                  <span>Budget Amount</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Current Budget Display - Prominent Card */}
                <div className="bg-white border border-gray-200 rounded-xl p-6 text-center shadow-sm">
                  <p className="text-sm text-gray-500 mb-2">Current Budget</p>
                  {isLoadingBudget ? (
                    <div className="flex items-center justify-center py-4">
                      <Loader2 className="w-6 h-6 animate-spin text-purple-600" />
                    </div>
                  ) : (
                    <p className="text-4xl font-bold text-gray-900">
                      ${(() => {
                        // Use fetched budget from endpoint first, then fallback to prop
                        const value = fetchedBudget !== null 
                          ? fetchedBudget 
                          : (typeof currentBudget === 'number' ? currentBudget : parseFloat(currentBudget ?? 0));
                        return Number.isFinite(value) ? value.toFixed(2) : '0.00';
                      })()}
                    </p>
                  )}
                </div>

                {/* Budget Input */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    New Budget Amount
                  </label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="number"
                      value={budgetAmount}
                      onChange={(e) => handleBudgetChange(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-lg font-medium"
                      placeholder="Enter budget amount"
                      min="0"
                      step="0.01"
                    />
                  </div>
                </div>

                {/* Quick Presets */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Quick Presets
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {budgetPresets.map((preset) => (
                      <Button
                        key={preset}
                        variant="outline"
                        size="sm"
                        onClick={() => setBudgetAmount(preset)}
                        className={`${
                          budgetAmount === preset 
                            ? 'bg-purple-100 border-purple-300 text-purple-700' 
                            : 'border-gray-300 text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        ${preset}
                      </Button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Budget Period Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Calendar className="w-5 h-5 text-purple-600" />
                  <span>Budget Period</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { id: 'weekly', label: 'Weekly', icon: Calendar },
                    { id: 'monthly', label: 'Monthly', icon: TrendingUp },
                  ].map((period) => (
                    <Button
                      key={period.id}
                      variant={budgetPeriod === period.id ? 'default' : 'outline'}
                      onClick={() => setBudgetPeriod(period.id)}
                      className={`${
                        budgetPeriod === period.id
                          ? 'bg-purple-600 hover:bg-purple-700 text-white'
                          : 'border-gray-300 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <period.icon className="w-4 h-4 mr-2" />
                      {period.label}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Budget Categories Section */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center space-x-2">
                    <ShoppingBag className="w-5 h-5 text-purple-600" />
                    <span>Budget Categories</span>
                  </CardTitle>
                  {onAddCategory && (
                    <Button
                      onClick={onAddCategory}
                      variant="outline"
                      size="sm"
                      className="border-purple-300 text-purple-600 hover:bg-purple-50"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Category
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-gray-600">
                  Allocate your budget across different categories (optional)
                </p>
                
                <div className="space-y-3">
                  {categories.map((category) => (
                    <div key={category.id} className="flex items-center space-x-3">
                      <div className={`p-2 rounded-lg ${category.color}`}>
                        <category.icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700">
                          {category.name}
                        </label>
                      </div>
                      <div className="w-32">
                        <div className="relative">
                          <DollarSign className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                          <input
                            type="number"
                            value={category.amount}
                            onChange={(e) => handleCategoryChange(category.id, e.target.value)}
                            className="w-full pl-6 pr-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                            placeholder="0"
                            min="0"
                            step="0.01"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Budget Summary */}
                <div className="p-4 bg-gray-50 rounded-lg space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Total Budget:</span>
                    <span className="font-medium">${budgetAmount}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Categories Total:</span>
                    <span className="font-medium">${totalCategoryAmount}</span>
                  </div>
                  <div className="flex justify-between text-sm font-medium">
                    <span className="text-gray-600">Remaining:</span>
                    <span className={`${remainingBudget >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      ${remainingBudget}
                    </span>
                  </div>
                  {remainingBudget < 0 && (
                    <div className="flex items-center space-x-2 text-red-600 text-sm">
                      <AlertCircle className="w-4 h-4" />
                      <span>Category amounts exceed total budget</span>
                    </div>
                  )}
                </div>

                {allocatedCategories.length > 0 && (
                  <div className="pt-4 space-y-3 border-t border-gray-200">
                    <div>
                      <h4 className="text-sm font-semibold text-gray-800">Allocated Categories</h4>
                      <p className="text-xs text-gray-500 mt-1">
                        These categories have funds assigned and will be saved with your budget.
                      </p>
                    </div>
                    <div className="space-y-2">
                      {allocatedCategories.map(category => (
                        <div key={`allocated-${category.id}`} className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg ${category.color}`}>
                              <category.icon className="w-4 h-4" />
                            </div>
                            <span className="text-sm font-medium text-gray-700">{category.name}</span>
                          </div>
                          <span className="text-sm font-semibold text-gray-900">
                            ${category.amount.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-gray-200 bg-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Button
                  onClick={onClose}
                  variant="outline"
                  className="border-gray-300 text-gray-600 hover:bg-gray-50 bg-white"
                  disabled={isSaving || isDeleting}
                >
                  Cancel
                </Button>
                {budgetId && onDeleteBudget && (
                  <Button
                    onClick={() => setShowDeleteConfirm(true)}
                    variant="outline"
                    className="border-red-300 text-red-600 hover:bg-red-50 bg-white"
                    disabled={isSaving || isDeleting}
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete
                  </Button>
                )}
              </div>
              
              <div className="flex space-x-3">
                <Button
                  onClick={handleReset}
                  variant="outline"
                  className="border-gray-300 text-gray-600 hover:bg-gray-50 bg-white"
                  disabled={isSaving || isDeleting}
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Reset
                </Button>
                <Button
                  onClick={handleSave}
                  disabled={!hasChanges || isSaving || isDeleting || remainingBudget < 0}
                  className="bg-gray-900 hover:bg-gray-800 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Submit
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          {/* Delete Confirmation Dialog */}
          {showDeleteConfirm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 bg-black/50 flex items-center justify-center z-10 rounded-lg"
              onClick={(e) => e.stopPropagation()}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full mx-4"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex flex-col items-center text-center space-y-4">
                  <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
                    <Trash2 className="h-8 w-8 text-red-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      Delete Budget?
                    </h3>
                    <p className="text-sm text-gray-600">
                      This action cannot be undone. All budget data and categories will be permanently deleted.
                    </p>
                  </div>
                </div>
                <div className="flex justify-end gap-3 mt-6">
                  <Button
                    onClick={() => setShowDeleteConfirm(false)}
                    variant="outline"
                    className="border-gray-300"
                    disabled={isDeleting}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleDelete}
                    disabled={isDeleting}
                    className="bg-red-600 hover:bg-red-700 text-white"
                  >
                    {isDeleting ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Deleting...
                      </>
                    ) : (
                      <>
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete Budget
                      </>
                    )}
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
}

export default BudgetAdjustmentModal;
