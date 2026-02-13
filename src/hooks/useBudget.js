import { useState, useEffect, useCallback } from 'react';
import { BudgetService } from '../services/api/budgetService';
import { useAuth } from '../services/auth/AuthContext';

/**
 * Custom hook for budget management
 * @param {Object} options - Hook options
 * @param {boolean} options.autoFetch - Auto-fetch budget on mount
 * @returns {Object} Budget state and methods
 */
export const useBudget = (options = {}) => {
    const { autoFetch = true } = options;
    const { user } = useAuth();
    const userId = user?.id;

    const [budget, setBudget] = useState(null);
    const [categories, setCategories] = useState([]);
    const [summary, setSummary] = useState(null);
    const [spending, setSpending] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    /**
     * Fetch budget
     */
    const fetchBudget = useCallback(async () => {
        if (!userId) return;

        console.log('🔄 useBudget.fetchBudget - Fetching budget for user:', userId);
        setLoading(true);
        setError(null);

        try {
            const result = await BudgetService.getBudget(userId);

            if (result.success) {
                setBudget(result.data);
                
                // Check for locally saved demo categories first
                const savedCategories = localStorage.getItem(`budget_categories_${userId}`);
                if (savedCategories) {
                    try {
                        const parsed = JSON.parse(savedCategories);
                        if (Array.isArray(parsed) && parsed.length > 0) {
                            console.log('📦 useBudget.fetchBudget - Using locally cached categories');
                            setCategories(parsed);
                        } else if (result.data.categories) {
                             setCategories(result.data.categories);
                        }
                    } catch (e) {
                        if (result.data.categories) setCategories(result.data.categories);
                    }
                } else if (result.data.categories) {
                    setCategories(result.data.categories);
                }
            } else {
                setError(result.error);
                console.error('Failed to fetch budget:', result.error);
            }
        } catch (err) {
            setError(err.message);
            console.error('Error fetching budget:', err);
        } finally {
            setLoading(false);
        }
    }, [userId]);

    /**
     * Create or update budget
     */
    const saveBudget = useCallback(async (budgetData) => {
        if (!userId) return { success: false, error: 'User not authenticated' };

        console.log('💾 useBudget.saveBudget - Saving budget:', budgetData);
        setLoading(true);
        setError(null);

        // OPTIMISTIC UPDATE: Update state immediately to reflect changes in UI
        if (budgetData.categories && Array.isArray(budgetData.categories)) {
            console.log('⚡ useBudget.saveBudget - Optimistically updating categories');
            setCategories(budgetData.categories);
            // PERSIST LOCALLY
            localStorage.setItem(`budget_categories_${userId}`, JSON.stringify(budgetData.categories));
        }
        if (budgetData.amount) {
            setBudget(prev => ({ ...prev, amount: budgetData.amount }));
        }

        try {
            const result = await BudgetService.createOrUpdateBudget(budgetData);

            if (result.success) {
                setBudget(result.data);
                // Keep the categories we just set and saved locally
                if (result.data.categories && Array.isArray(result.data.categories) && result.data.categories.length > 0) {
                     // Only update if backend actually returned categories, otherwise trust our local version
                    setCategories(result.data.categories);
                    localStorage.setItem(`budget_categories_${userId}`, JSON.stringify(result.data.categories));
                }
                return { success: true, data: result.data };
            } else {
                // Keep optimistic data even on error for demo purposes
                return { success: false, error: result.error };
            }
        } catch (err) {
            // Keep optimistic data even on error
            return { success: false, error: err.message };
        } finally {
            setLoading(false);
        }
    }, [userId]);

    /**
     * Update budget
     */
    const updateBudget = useCallback(async (budgetId, updates) => {
        console.log('✏️ useBudget.updateBudget - Updating budget:', { budgetId, updates });
        setLoading(true);
        setError(null);

        try {
            const result = await BudgetService.updateBudget(budgetId, updates);

            if (result.success) {
                setBudget(result.data);
                if (result.data.categories) {
                    setCategories(result.data.categories);
                }
                return { success: true, data: result.data };
            } else {
                setError(result.error);
                return { success: false, error: result.error };
            }
        } catch (err) {
            setError(err.message);
            return { success: false, error: err.message };
        } finally {
            setLoading(false);
        }
    }, []);

    /**
     * Delete budget
     */
    const deleteBudget = useCallback(async (budgetId) => {
        console.log('🗑️ useBudget.deleteBudget - Deleting budget:', budgetId);
        setLoading(true);
        setError(null);

        try {
            const result = await BudgetService.deleteBudget(budgetId);

            if (result.success) {
                setBudget(null);
                setCategories([]);
                return { success: true };
            } else {
                setError(result.error);
                return { success: false, error: result.error };
            }
        } catch (err) {
            setError(err.message);
            return { success: false, error: err.message };
        } finally {
            setLoading(false);
        }
    }, []);

    /**
     * Fetch categories
     */
    const fetchCategories = useCallback(async () => {
        if (!userId) return;

        console.log('📋 useBudget.fetchCategories - Fetching categories for user:', userId);
        setLoading(true);
        setError(null);

        try {
            const result = await BudgetService.getCategories(userId);

            if (result.success) {
                setCategories(result.data);
            } else {
                setError(result.error);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [userId]);

    /**
     * Add category
     */
    const addCategory = useCallback(async (categoryData) => {
        if (!userId) return { success: false, error: 'User not authenticated' };

        console.log('➕ useBudget.addCategory - Adding category:', categoryData);
        setLoading(true);
        setError(null);

        try {
            const result = await BudgetService.addCategory(userId, categoryData);

            if (result.success) {
                // result.data is already extracted from nested response in BudgetService
                const categoryData = result.data;
                setCategories(prev => [...prev, categoryData]);
                return { success: true, data: categoryData };
            } else {
                setError(result.error);
                return { success: false, error: result.error };
            }
        } catch (err) {
            setError(err.message);
            return { success: false, error: err.message };
        } finally {
            setLoading(false);
        }
    }, [userId]);

    /**
     * Update category
     */
    const updateCategory = useCallback(async (categoryId, updates) => {
        console.log('✏️ useBudget.updateCategory - Updating category:', { categoryId, updates });
        setLoading(true);
        setError(null);

        try {
            const result = await BudgetService.updateCategory(categoryId, updates);

            if (result.success) {
                // result.data is already extracted from nested response in BudgetService
                const categoryData = result.data;
                setCategories(prev =>
                    prev.map(cat => cat.id === categoryId ? categoryData : cat)
                );
                // Refresh categories to ensure we have the latest list
                await fetchCategories();
                return { success: true, data: categoryData };
            } else {
                setError(result.error);
                return { success: false, error: result.error };
            }
        } catch (err) {
            setError(err.message);
            return { success: false, error: err.message };
        } finally {
            setLoading(false);
        }
    }, [fetchCategories]);

    /**
     * Delete category
     */
    const deleteCategory = useCallback(async (categoryId) => {
        console.log('🗑️ useBudget.deleteCategory - Deleting category:', categoryId);
        setLoading(true);
        setError(null);

        try {
            const result = await BudgetService.deleteCategory(categoryId);

            if (result.success) {
                setCategories(prev => prev.filter(cat => cat.id !== categoryId));
                // Refresh categories to ensure we have the latest list
                await fetchCategories();
                return { success: true, message: result.message };
            } else {
                setError(result.error);
                return { success: false, error: result.error };
            }
        } catch (err) {
            setError(err.message);
            return { success: false, error: err.message };
        } finally {
            setLoading(false);
        }
    }, [fetchCategories]);

    /**
     * Fetch budget summary
     */
    const fetchSummary = useCallback(async () => {
        if (!userId) return;

        console.log('📊 useBudget.fetchSummary - Fetching summary for user:', userId);
        setLoading(true);
        setError(null);

        try {
            const result = await BudgetService.getBudgetSummary(userId);

            if (result.success) {
                setSummary(result.data);
            } else {
                setError(result.error);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [userId]);

    /**
     * Fetch spending by category
     */
    const fetchSpending = useCallback(async (options = {}) => {
        if (!userId) return;

        console.log('💰 useBudget.fetchSpending - Fetching spending:', { userId, options });
        setLoading(true);
        setError(null);

        try {
            const result = await BudgetService.getSpendingByCategory(userId, options);

            if (result.success) {
                setSpending(result.data);
            } else {
                setError(result.error);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [userId]);

    /**
     * Refresh all budget data
     */
    const refresh = useCallback(async () => {
        console.log('🔄 useBudget.refresh - Refreshing all budget data');
        await Promise.all([
            fetchBudget(),
            fetchSummary(),
            fetchSpending()
        ]);
    }, [fetchBudget, fetchSummary, fetchSpending]);

    // Auto-fetch on mount
    useEffect(() => {
        if (autoFetch && userId) {
            fetchBudget();
        }
    }, [autoFetch, userId, fetchBudget]);

    return {
        // State
        budget,
        categories,
        summary,
        spending,
        loading,
        error,

        // Methods
        fetchBudget,
        saveBudget,
        updateBudget,
        deleteBudget,
        fetchCategories,
        addCategory,
        updateCategory,
        deleteCategory,
        fetchSummary,
        fetchSpending,
        refresh
    };
};

export default useBudget;
