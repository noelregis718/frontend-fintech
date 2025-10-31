import apiClient from './apiClient';

/**
 * Budget Service
 * Handles all budget management API calls
 */
export class BudgetService {
    /**
     * Get user's current budget
     * @param {string} userId - User ID
     * @returns {Promise<Object>} Budget data with categories
     */
    static async getBudget(userId) {
        console.log('🚀 BudgetService.getBudget - Fetching budget for user:', userId);

        try {
            const response = await apiClient.get(`/budgets/${userId}`);

            console.log('✅ BudgetService.getBudget - Success:', response.data);

            return {
                success: true,
                data: response.data,
                message: 'Budget retrieved successfully'
            };
        } catch (error) {
            console.error('❌ BudgetService.getBudget - Error:', error.response?.data || error.message);

            return {
                success: false,
                data: null,
                error: error.response?.data?.error || error.message || 'Failed to fetch budget'
            };
        }
    }

    /**
     * Create or update budget
     * @param {Object} budgetData - Budget configuration
     * @param {number} budgetData.amount - Total budget amount
     * @param {string} budgetData.period - Budget period (monthly, weekly, yearly)
     * @param {Date} budgetData.startDate - Budget start date
     * @param {Date} budgetData.endDate - Budget end date
     * @param {Array} budgetData.categories - Initial categories (optional)
     * @returns {Promise<Object>} Created/updated budget
     */
    static async createOrUpdateBudget(budgetData) {
        console.log('🚀 BudgetService.createOrUpdateBudget - Creating/updating budget:', budgetData);

        try {
            const response = await apiClient.post('/budgets', budgetData);

            console.log('✅ BudgetService.createOrUpdateBudget - Success:', response.data);

            return {
                success: true,
                data: response.data,
                message: 'Budget saved successfully'
            };
        } catch (error) {
            console.error('❌ BudgetService.createOrUpdateBudget - Error:', error.response?.data || error.message);

            return {
                success: false,
                data: null,
                error: error.response?.data?.error || error.message || 'Failed to save budget'
            };
        }
    }

    /**
     * Update existing budget
     * @param {string} budgetId - Budget ID
     * @param {Object} updates - Fields to update
     * @returns {Promise<Object>} Updated budget
     */
    static async updateBudget(budgetId, updates) {
        console.log('🚀 BudgetService.updateBudget - Updating budget:', { budgetId, updates });

        try {
            const response = await apiClient.put(`/budgets/${budgetId}`, updates);

            console.log('✅ BudgetService.updateBudget - Success:', response.data);

            return {
                success: true,
                data: response.data,
                message: 'Budget updated successfully'
            };
        } catch (error) {
            console.error('❌ BudgetService.updateBudget - Error:', error.response?.data || error.message);

            return {
                success: false,
                data: null,
                error: error.response?.data?.error || error.message || 'Failed to update budget'
            };
        }
    }

    /**
     * Delete budget
     * @param {string} budgetId - Budget ID
     * @returns {Promise<Object>} Deletion result
     */
    static async deleteBudget(budgetId) {
        console.log('🚀 BudgetService.deleteBudget - Deleting budget:', budgetId);

        try {
            const response = await apiClient.delete(`/budgets/${budgetId}`);

            console.log('✅ BudgetService.deleteBudget - Success:', response.data);

            return {
                success: true,
                data: response.data,
                message: 'Budget deleted successfully'
            };
        } catch (error) {
            console.error('❌ BudgetService.deleteBudget - Error:', error.response?.data || error.message);

            return {
                success: false,
                data: null,
                error: error.response?.data?.error || error.message || 'Failed to delete budget'
            };
        }
    }

    /**
     * Get budget categories
     * @param {string} userId - User ID
     * @returns {Promise<Object>} List of categories
     */
    static async getCategories(userId) {
        console.log('🚀 BudgetService.getCategories - Fetching categories for user:', userId);

        try {
            const response = await apiClient.get(`/budgets/${userId}/categories`);

            console.log('✅ BudgetService.getCategories - Success:', response.data);

            return {
                success: true,
                data: response.data,
                message: 'Categories retrieved successfully'
            };
        } catch (error) {
            console.error('❌ BudgetService.getCategories - Error:', error.response?.data || error.message);

            return {
                success: false,
                data: null,
                error: error.response?.data?.error || error.message || 'Failed to fetch categories'
            };
        }
    }

    /**
     * Add category to budget
     * @param {string} userId - User ID
     * @param {Object} categoryData - Category details
     * @param {string} categoryData.name - Category name
     * @param {number} categoryData.budget - Category budget amount
     * @param {string} categoryData.categoryType - Type (smart/discretionary)
     * @param {string} categoryData.icon - Icon name
     * @param {string} categoryData.color - Color code
     * @param {string} categoryData.transactionCategory - Transaction category mapping
     * @returns {Promise<Object>} Created category
     */
    static async addCategory(userId, categoryData) {
        console.log('🚀 BudgetService.addCategory - Adding category:', { userId, categoryData });

        try {
            const response = await apiClient.post(`/budgets/${userId}/categories`, categoryData);

            console.log('✅ BudgetService.addCategory - Success:', response.data);

            return {
                success: true,
                data: response.data,
                message: 'Category added successfully'
            };
        } catch (error) {
            console.error('❌ BudgetService.addCategory - Error:', error.response?.data || error.message);

            return {
                success: false,
                data: null,
                error: error.response?.data?.error || error.message || 'Failed to add category'
            };
        }
    }

    /**
     * Update category
     * @param {string} categoryId - Category ID
     * @param {Object} updates - Fields to update
     * @returns {Promise<Object>} Updated category
     */
    static async updateCategory(categoryId, updates) {
        console.log('🚀 BudgetService.updateCategory - Updating category:', { categoryId, updates });

        try {
            const response = await apiClient.put(`/budgets/categories/${categoryId}`, updates);

            console.log('✅ BudgetService.updateCategory - Success:', response.data);

            return {
                success: true,
                data: response.data,
                message: 'Category updated successfully'
            };
        } catch (error) {
            console.error('❌ BudgetService.updateCategory - Error:', error.response?.data || error.message);

            return {
                success: false,
                data: null,
                error: error.response?.data?.error || error.message || 'Failed to update category'
            };
        }
    }

    /**
     * Delete category
     * @param {string} categoryId - Category ID
     * @returns {Promise<Object>} Deletion result
     */
    static async deleteCategory(categoryId) {
        console.log('🚀 BudgetService.deleteCategory - Deleting category:', categoryId);

        try {
            const response = await apiClient.delete(`/budgets/categories/${categoryId}`);

            console.log('✅ BudgetService.deleteCategory - Success:', response.data);

            return {
                success: true,
                data: response.data,
                message: 'Category deleted successfully'
            };
        } catch (error) {
            console.error('❌ BudgetService.deleteCategory - Error:', error.response?.data || error.message);

            return {
                success: false,
                data: null,
                error: error.response?.data?.error || error.message || 'Failed to delete category'
            };
        }
    }

    /**
     * Get budget summary with analytics
     * @param {string} userId - User ID
     * @returns {Promise<Object>} Budget summary with spending analytics
     */
    static async getBudgetSummary(userId) {
        console.log('🚀 BudgetService.getBudgetSummary - Fetching summary for user:', userId);

        try {
            const response = await apiClient.get(`/budgets/${userId}/summary`);

            console.log('✅ BudgetService.getBudgetSummary - Success:', response.data);

            return {
                success: true,
                data: response.data,
                message: 'Budget summary retrieved successfully'
            };
        } catch (error) {
            console.error('❌ BudgetService.getBudgetSummary - Error:', error.response?.data || error.message);

            return {
                success: false,
                data: null,
                error: error.response?.data?.error || error.message || 'Failed to fetch budget summary'
            };
        }
    }

    /**
     * Get spending breakdown by category
     * @param {string} userId - User ID
     * @param {Object} options - Query options
     * @param {Date} options.startDate - Start date for analysis
     * @param {Date} options.endDate - End date for analysis
     * @returns {Promise<Object>} Category spending breakdown
     */
    static async getSpendingByCategory(userId, options = {}) {
        console.log('🚀 BudgetService.getSpendingByCategory - Fetching spending:', { userId, options });

        try {
            const params = new URLSearchParams();
            if (options.startDate) params.append('startDate', options.startDate);
            if (options.endDate) params.append('endDate', options.endDate);

            const queryString = params.toString() ? `?${params.toString()}` : '';
            const response = await apiClient.get(`/budgets/${userId}/spending-by-category${queryString}`);

            console.log('✅ BudgetService.getSpendingByCategory - Success:', response.data);

            return {
                success: true,
                data: response.data,
                message: 'Spending breakdown retrieved successfully'
            };
        } catch (error) {
            console.error('❌ BudgetService.getSpendingByCategory - Error:', error.response?.data || error.message);

            return {
                success: false,
                data: null,
                error: error.response?.data?.error || error.message || 'Failed to fetch spending breakdown'
            };
        }
    }
}

export default BudgetService;
