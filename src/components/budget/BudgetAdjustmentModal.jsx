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
  Plus,
  Edit,
  BarChart3,
  Info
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
  onDeleteCategory = null,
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
  const [fetchedCategories, setFetchedCategories] = useState([]);
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [showEditCategoryModal, setShowEditCategoryModal] = useState(false);
  const [isUpdatingCategory, setIsUpdatingCategory] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [showDeleteCategoryConfirm, setShowDeleteCategoryConfirm] = useState(false);
  const [deletingCategoryId, setDeletingCategoryId] = useState(null);
  const [isDeletingCategory, setIsDeletingCategory] = useState(false);
  const [showCategoryTypeDropdown, setShowCategoryTypeDropdown] = useState(false);
  const [newCategory, setNewCategory] = useState({
    name: '',
    budget: 0,
    categoryType: 'smart',
    icon: '',
    color: '',
    transactionCategory: ''
  });
  const { user } = useAuth();

  // Map category names to pre-existing category IDs
  const mapCategoryName = (categoryName) => {
    const nameLower = (categoryName || '').toLowerCase().trim();
    const categoryMap = {
      'transportation': 'transportation',
      'transport': 'transportation',
      'groceries': 'groceries',
      'grocery': 'groceries',
      'dining': 'dining',
      'dining out': 'dining',
      'restaurant': 'dining',
      'utilities': 'utilities',
      'utility': 'utilities',
      'entertainment': 'entertainment',
      'others': 'others',
      'other': 'others',
    };
    return categoryMap[nameLower] || null;
  };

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

            // Extract and process categories from the budget response
            if (budgetData.categories && Array.isArray(budgetData.categories) && budgetData.categories.length > 0) {
              console.log('✅ BudgetAdjustmentModal - Fetched categories from endpoint:', budgetData.categories);
              
              // Process categories and map them to existing category structure
              const processedCategories = budgetData.categories.map(cat => {
                const categoryName = cat.name || cat.categoryName || cat.transactionCategory || 'Unknown Category';
                const mappedId = mapCategoryName(categoryName);
                // Try multiple field names for amount
                const categoryAmount = parseFloat(
                  cat.budget || 
                  cat.amount || 
                  cat.budgetAmount || 
                  cat.totalAmount || 
                  0
                );
                
                return {
                  id: cat.id || mappedId || `category-${categoryName}`,
                  name: categoryName,
                  amount: Number.isFinite(categoryAmount) ? categoryAmount : 0,
                  originalCategory: cat,
                  mappedTo: mappedId
                };
              });
              
              console.log('✅ BudgetAdjustmentModal - Processed categories:', processedCategories);
              setFetchedCategories(processedCategories);
              
              // Update the categories state with fetched amounts if they match existing categories
              setCategories(prev => prev.map(existingCat => {
                const matchedCategory = processedCategories.find(
                  fetchedCat => fetchedCat.mappedTo === existingCat.id
                );
                if (matchedCategory) {
                  return { ...existingCat, amount: matchedCategory.amount };
                }
                return existingCat;
              }));
            } else {
              console.log('⚠️ BudgetAdjustmentModal - No categories found in budget response');
              setFetchedCategories([]);
            }
          } else {
            console.log('⚠️ BudgetAdjustmentModal - Failed to fetch budget, using prop value');
            setFetchedBudget(currentBudget ?? 0);
            setBudgetAmount(currentBudget ?? 0);
            setFetchedCategories([]);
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

  // Calculate remaining budget - include both hardcoded categories and unmatched backend categories
  const hardcodedCategoryTotal = categories.reduce((sum, cat) => sum + cat.amount, 0);
  const unmatchedCategoryTotal = fetchedCategories
    .filter(cat => !cat.mappedTo || !categories.find(c => c.id === cat.mappedTo))
    .reduce((sum, cat) => sum + cat.amount, 0);
  const totalCategoryAmount = hardcodedCategoryTotal + unmatchedCategoryTotal;
  const remainingBudget = budgetAmount - totalCategoryAmount;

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

  // Handle edit category
  const handleEditCategory = (category) => {
    console.log('📝 Editing category:', category);
    setEditingCategory({
      id: category.id || category.originalCategory?.id,
      name: category.name,
      budget: category.amount,
      icon: category.originalCategory?.icon || '',
      color: category.originalCategory?.color || '',
      transactionCategory: category.originalCategory?.transactionCategory || '',
      isActive: category.originalCategory?.isActive !== false,
      order: category.originalCategory?.order || 0
    });
    setShowEditCategoryModal(true);
  };

  // Handle delete category
  const handleDeleteCategory = (category) => {
    const categoryId = category.id || category.originalCategory?.id;
    console.log('🗑️ Deleting category:', category, 'Category ID:', categoryId);
    if (!categoryId) {
      toast.error('Category ID not found');
      return;
    }
    setDeletingCategoryId(categoryId);
    setShowDeleteCategoryConfirm(true);
  };

  // Confirm delete category
  const confirmDeleteCategory = async () => {
    if (!deletingCategoryId) {
      toast.error('Category ID not found');
      return;
    }

    setIsDeletingCategory(true);
    try {
      const result = await BudgetService.deleteCategory(deletingCategoryId);

      if (result.success) {
        toast.success(result.message || 'Category deleted successfully');
        
        // Remove the category from fetchedCategories
        setFetchedCategories(prev => prev.filter(cat => {
          const catId = cat.id || cat.originalCategory?.id;
          return catId !== deletingCategoryId;
        }));
        
        // Call parent callback to refresh page after deleting category
        if (onDeleteCategory) {
          await onDeleteCategory();
        }
        
        // Reset and close modal
        setDeletingCategoryId(null);
        setShowDeleteCategoryConfirm(false);
      } else {
        toast.error(result.error || 'Failed to delete category');
      }
    } catch (error) {
      console.error('Error deleting category:', error);
      toast.error(error.message || 'Failed to delete category');
    } finally {
      setIsDeletingCategory(false);
    }
  };

  // Handle update category
  const handleUpdateCategory = async () => {
    if (!editingCategory?.id) {
      toast.error('Category ID not found');
      return;
    }
    if (!editingCategory.name.trim()) {
      toast.error('Category name is required');
      return;
    }
    if (editingCategory.budget <= 0) {
      toast.error('Budget amount must be greater than 0');
      return;
    }

    setIsUpdatingCategory(true);
    try {
      const result = await BudgetService.updateCategory(editingCategory.id, {
        name: editingCategory.name.trim(),
        budget: parseFloat(editingCategory.budget),
        icon: editingCategory.icon || '',
        color: editingCategory.color || '',
        transactionCategory: editingCategory.transactionCategory || '',
        isActive: editingCategory.isActive !== false,
        order: editingCategory.order || 0
      });

      if (result.success) {
        toast.success(result.message || 'Category updated successfully');
        
        // Update the category in fetchedCategories
        setFetchedCategories(prev => prev.map(cat => {
          const catId = cat.id || cat.originalCategory?.id;
          if (catId === editingCategory.id) {
            return {
              ...cat,
              name: editingCategory.name.trim(),
              amount: parseFloat(editingCategory.budget),
              originalCategory: {
                ...cat.originalCategory,
                ...result.data
              }
            };
          }
          return cat;
        }));
        
        // Reset and close modal
        setEditingCategory(null);
        setShowEditCategoryModal(false);
      } else {
        toast.error(result.error || 'Failed to update category');
      }
    } catch (error) {
      console.error('Error updating category:', error);
      toast.error(error.message || 'Failed to update category');
    } finally {
      setIsUpdatingCategory(false);
    }
  };

  // Handle add category
  const handleAddCategory = async () => {
    if (!newCategory.name.trim()) {
      toast.error('Category name is required');
      return;
    }
    if (newCategory.budget <= 0) {
      toast.error('Budget amount must be greater than 0');
      return;
    }
    if (!user?.id) {
      toast.error('User ID not found');
      return;
    }

    setIsAddingCategory(true);
    try {
      const result = await BudgetService.addCategory(user.id, {
        name: newCategory.name.trim(),
        budget: parseFloat(newCategory.budget),
        categoryType: newCategory.categoryType || 'smart',
        icon: newCategory.icon || '',
        color: newCategory.color || '',
        transactionCategory: newCategory.transactionCategory || ''
      });

      if (result.success) {
        toast.success(result.message || 'Category added successfully');
        
        // Add the new category to fetchedCategories
        const addedCategory = {
          id: result.data.id,
          name: result.data.name,
          amount: parseFloat(result.data.budgetAmount || result.data.budget || 0),
          originalCategory: result.data,
          mappedTo: null // New categories won't match existing ones
        };
        
        setFetchedCategories(prev => [...prev, addedCategory]);
        
        // Call parent callback to refresh categories in the main component
        if (onAddCategory) {
          await onAddCategory();
        }
        
        // Reset form and close modal
        setNewCategory({
          name: '',
          budget: 0,
          categoryType: 'smart',
          icon: '',
          color: '',
          transactionCategory: ''
        });
        setShowAddCategoryModal(false);
      } else {
        toast.error(result.error || 'Failed to add category');
      }
    } catch (error) {
      console.error('Error adding category:', error);
      toast.error(error.message || 'Failed to add category');
    } finally {
      setIsAddingCategory(false);
    }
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
            <h2 className="text-2xl font-bold text-gray-900">Set a Budget</h2>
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
                  <Button
                    onClick={() => setShowAddCategoryModal(true)}
                    variant="outline"
                    size="sm"
                    className="border-purple-300 text-purple-600 hover:bg-purple-50"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Category
                  </Button>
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
                  
                  {/* Display all added categories from backend with edit and delete options */}
                  {fetchedCategories.length > 0 && (
                    <>
                      {fetchedCategories.map((cat, index) => {
                        const categoryType = cat.originalCategory?.categoryType || 'smart';
                        const isDiscretionary = categoryType === 'discretionary';
                        
                        return (
                          <div key={cat.id || `category-${index}`} className="flex items-center space-x-3">
                            <div className="p-2 rounded-lg bg-gray-100">
                              <DollarSign className="w-4 h-4 text-gray-600" />
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <label className="block text-sm font-medium text-gray-700">
                                  {cat.name}
                                </label>
                                {isDiscretionary ? (
                                  <span className="text-xs px-1.5 py-0.5 bg-purple-100 text-purple-700 rounded">Discretionary</span>
                                ) : (
                                  <span className="text-xs px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded">Smart</span>
                                )}
                              </div>
                            </div>
                            <div className="w-32">
                              <div className="relative">
                                <DollarSign className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <input
                                  type="number"
                                  value={cat.amount}
                                  readOnly
                                  className="w-full pl-6 pr-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm bg-gray-50"
                                  placeholder="0"
                                  min="0"
                                  step="0.01"
                                />
                              </div>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleEditCategory(cat)}
                                className="p-2 hover:bg-purple-50 rounded-lg transition-colors"
                                title="Edit category"
                              >
                                <Edit className="w-4 h-4 text-purple-600" />
                              </button>
                              <button
                                onClick={() => handleDeleteCategory(cat)}
                                className="p-2 hover:bg-red-50 rounded-lg transition-colors"
                                title="Delete category"
                              >
                                <Trash2 className="w-4 h-4 text-red-600" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </>
                  )}
                  
                  {fetchedCategories.length === 0 && categories.length === 0 && (
                    <div className="text-center py-8 text-gray-500 text-sm">
                      No budget categories yet. Click "Add Category" to create one.
                    </div>
                  )}
                </div>

                {/* Budget Summary */}
                <div className="p-4 bg-gray-50 rounded-lg space-y-2">
                  <h4 className="text-sm font-semibold text-gray-900 mb-3">Budget Summary</h4>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Total Budget:</span>
                    <span className="font-medium">${budgetAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Categories Total:</span>
                    <span className="font-medium">${totalCategoryAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-medium">
                    <span className="text-gray-600">Remaining:</span>
                    <span className={`${remainingBudget >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      ${remainingBudget.toFixed(2)}
                    </span>
                  </div>
                  {remainingBudget < 0 && (
                    <div className="flex items-center space-x-2 text-red-600 text-sm">
                      <AlertCircle className="w-4 h-4" />
                      <span>Category amounts exceed total budget</span>
                    </div>
                  )}
                </div>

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
                      Set a Budget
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

          {/* Add Category Modal */}
          {showAddCategoryModal && (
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
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Add New Category</h3>
                  <button
                    onClick={() => {
                      setShowAddCategoryModal(false);
                      setShowCategoryTypeDropdown(false);
                      setNewCategory({
                        name: '',
                        budget: 0,
                        categoryType: 'smart',
                        icon: '',
                        color: '',
                        transactionCategory: ''
                      });
                    }}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    disabled={isAddingCategory}
                  >
                    <X className="h-5 w-5 text-gray-500" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Category Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={newCategory.name}
                      onChange={(e) => setNewCategory(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      placeholder="e.g., Clothes, Gym, etc."
                      disabled={isAddingCategory}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Budget Amount <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="number"
                        value={newCategory.budget}
                        onChange={(e) => setNewCategory(prev => ({ ...prev, budget: parseFloat(e.target.value) || 0 }))}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        placeholder="0.00"
                        min="0"
                        step="0.01"
                        disabled={isAddingCategory}
                      />
                    </div>
                  </div>

                  <div className="relative">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Category Type
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowCategoryTypeDropdown(prev => !prev)}
                      className="w-full flex items-center justify-between h-10 px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent hover:bg-gray-50 transition-colors"
                      disabled={isAddingCategory}
                    >
                      <span className="flex items-center gap-2">
                        {newCategory.categoryType === 'smart' ? (
                          <>
                            <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                            <span>Smart</span>
                          </>
                        ) : (
                          <>
                            <div className="w-2 h-2 rounded-full bg-purple-500"></div>
                            <span>Discretionary</span>
                          </>
                        )}
                      </span>
                      <span className="text-gray-400">▼</span>
                    </button>
                    {showCategoryTypeDropdown && (
                      <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
                        <button
                          type="button"
                          onClick={() => { 
                            setNewCategory(prev => ({ ...prev, categoryType: 'smart' })); 
                            setShowCategoryTypeDropdown(false); 
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-gray-50 transition-colors ${
                            newCategory.categoryType === 'smart' ? 'bg-purple-50' : ''
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                            <span>Smart</span>
                          </span>
                          {newCategory.categoryType === 'smart' && (
                            <CheckCircle className="w-4 h-4 text-purple-600" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => { 
                            setNewCategory(prev => ({ ...prev, categoryType: 'discretionary' })); 
                            setShowCategoryTypeDropdown(false); 
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-gray-50 transition-colors ${
                            newCategory.categoryType === 'discretionary' ? 'bg-purple-50' : ''
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-purple-500"></div>
                            <span>Discretionary</span>
                          </span>
                          {newCategory.categoryType === 'discretionary' && (
                            <CheckCircle className="w-4 h-4 text-purple-600" />
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Icon (optional)
                    </label>
                    <input
                      type="text"
                      value={newCategory.icon}
                      onChange={(e) => setNewCategory(prev => ({ ...prev, icon: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      placeholder="Icon name"
                      disabled={isAddingCategory}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Color (optional)
                    </label>
                    <input
                      type="text"
                      value={newCategory.color}
                      onChange={(e) => setNewCategory(prev => ({ ...prev, color: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      placeholder="Color code (e.g., #FF5733)"
                      disabled={isAddingCategory}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Transaction Category (optional)
                    </label>
                    <input
                      type="text"
                      value={newCategory.transactionCategory}
                      onChange={(e) => setNewCategory(prev => ({ ...prev, transactionCategory: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      placeholder="Transaction category mapping"
                      disabled={isAddingCategory}
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 mt-6">
                  <Button
                    onClick={() => {
                      setShowAddCategoryModal(false);
                      setShowCategoryTypeDropdown(false);
                      setNewCategory({
                        name: '',
                        budget: 0,
                        categoryType: 'smart',
                        icon: '',
                        color: '',
                        transactionCategory: ''
                      });
                    }}
                    variant="outline"
                    className="border-gray-300"
                    disabled={isAddingCategory}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleAddCategory}
                    disabled={isAddingCategory || !newCategory.name.trim() || newCategory.budget <= 0}
                    className="bg-purple-600 hover:bg-purple-700 text-white disabled:opacity-50"
                  >
                    {isAddingCategory ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Adding...
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Category
                      </>
                    )}
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          )}

          {/* Edit Category Modal */}
          {showEditCategoryModal && editingCategory && (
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
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Update Category</h3>
                  <button
                    onClick={() => {
                      setShowEditCategoryModal(false);
                      setEditingCategory(null);
                    }}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    disabled={isUpdatingCategory}
                  >
                    <X className="h-5 w-5 text-gray-500" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Category Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={editingCategory.name}
                      onChange={(e) => setEditingCategory(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      placeholder="e.g., Clothes, Gym, etc."
                      disabled={isUpdatingCategory}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Budget Amount <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="number"
                        value={editingCategory.budget}
                        onChange={(e) => setEditingCategory(prev => ({ ...prev, budget: parseFloat(e.target.value) || 0 }))}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        placeholder="0.00"
                        min="0"
                        step="0.01"
                        disabled={isUpdatingCategory}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Icon (optional)
                    </label>
                    <input
                      type="text"
                      value={editingCategory.icon}
                      onChange={(e) => setEditingCategory(prev => ({ ...prev, icon: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      placeholder="Icon name"
                      disabled={isUpdatingCategory}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Color (optional)
                    </label>
                    <input
                      type="text"
                      value={editingCategory.color}
                      onChange={(e) => setEditingCategory(prev => ({ ...prev, color: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      placeholder="Color code (e.g., #FF5733)"
                      disabled={isUpdatingCategory}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Transaction Category (optional)
                    </label>
                    <input
                      type="text"
                      value={editingCategory.transactionCategory}
                      onChange={(e) => setEditingCategory(prev => ({ ...prev, transactionCategory: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      placeholder="Transaction category mapping"
                      disabled={isUpdatingCategory}
                    />
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="isActive"
                      checked={editingCategory.isActive}
                      onChange={(e) => setEditingCategory(prev => ({ ...prev, isActive: e.target.checked }))}
                      className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                      disabled={isUpdatingCategory}
                    />
                    <label htmlFor="isActive" className="ml-2 text-sm font-medium text-gray-700">
                      Active
                    </label>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Order
                    </label>
                    <input
                      type="number"
                      value={editingCategory.order}
                      onChange={(e) => setEditingCategory(prev => ({ ...prev, order: parseInt(e.target.value) || 0 }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      placeholder="0"
                      min="0"
                      disabled={isUpdatingCategory}
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 mt-6">
                  <Button
                    onClick={() => {
                      setShowEditCategoryModal(false);
                      setEditingCategory(null);
                    }}
                    variant="outline"
                    className="border-gray-300"
                    disabled={isUpdatingCategory}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleUpdateCategory}
                    disabled={isUpdatingCategory || !editingCategory.name.trim() || editingCategory.budget <= 0}
                    className="bg-purple-600 hover:bg-purple-700 text-white disabled:opacity-50"
                  >
                    {isUpdatingCategory ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Updating...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        Update Category
                      </>
                    )}
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          )}

          {/* Delete Category Confirmation Modal */}
          {showDeleteCategoryConfirm && (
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
                      Delete Category?
                    </h3>
                    <p className="text-sm text-gray-600">
                      This action cannot be undone. The category will be permanently deleted from your budget.
                    </p>
                  </div>
                </div>
                <div className="flex justify-end gap-3 mt-6">
                  <Button
                    onClick={() => {
                      setShowDeleteCategoryConfirm(false);
                      setDeletingCategoryId(null);
                    }}
                    variant="outline"
                    className="border-gray-300"
                    disabled={isDeletingCategory}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={confirmDeleteCategory}
                    disabled={isDeletingCategory}
                    className="bg-red-600 hover:bg-red-700 text-white"
                  >
                    {isDeletingCategory ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Deleting...
                      </>
                    ) : (
                      <>
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete Category
                      </>
                    )}
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          )}

          {/* Budget Summary Modal - Removed - Now in Budget.jsx Summary button */}
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
}

export default BudgetAdjustmentModal;
