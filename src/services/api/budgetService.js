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

            // Handle nested response structure: { success: true, data: {...} }
            let budgetData = response.data;
            if (response.data && response.data.success && response.data.data) {
                budgetData = response.data.data;
            }

            // Normalize field names for backward compatibility
            // Map totalAmount to amount if totalAmount exists
            if (budgetData && budgetData.totalAmount !== undefined && !budgetData.amount) {
                budgetData.amount = parseFloat(budgetData.totalAmount) || 0;
            }

            return {
                success: true,
                data: budgetData,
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
            // Format dates to ISO string if they are Date objects
            const formattedData = {
                amount: budgetData.amount,
                period: budgetData.period || 'monthly',
                startDate: budgetData.startDate instanceof Date 
                    ? budgetData.startDate.toISOString().split('T')[0]
                    : budgetData.startDate,
                endDate: budgetData.endDate instanceof Date
                    ? budgetData.endDate.toISOString().split('T')[0]
                    : budgetData.endDate,
                autoRollover: budgetData.autoRollover !== undefined ? budgetData.autoRollover : true,
                notes: budgetData.notes || null,
                categories: budgetData.categories || undefined
            };

            const response = await apiClient.post('/budgets', formattedData);

            console.log('✅ BudgetService.createOrUpdateBudget - Success:', response.data);

            // Handle nested response structure: { success: true, data: {...}, message: "..." }
            let budgetResponseData = response.data;
            if (response.data && response.data.success && response.data.data) {
                budgetResponseData = response.data.data;
            }

            // Normalize field names for backward compatibility
            // Map totalAmount to amount if totalAmount exists
            if (budgetResponseData && budgetResponseData.totalAmount !== undefined && !budgetResponseData.amount) {
                budgetResponseData.amount = parseFloat(budgetResponseData.totalAmount) || 0;
            }

            return {
                success: true,
                data: budgetResponseData,
                message: response.data?.message || 'Budget saved successfully'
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
     * Update budget recommendations
     * @param {Object} data - Recommendations and metadata
     * @returns {Promise<Object>} Updated recommendations
     */
    static async updateBudgetRecommendations(data) {
        console.log('🚀 BudgetService.updateBudgetRecommendations - Sending update:', data);
        const response = await apiClient.put('/budgets/recommendations', data);
        console.log('✅ BudgetService.updateBudgetRecommendations - Success:', response.data);
        return response;
    }

    /**
     * Update existing budget
     * @param {string} budgetId - Budget ID
     * @param {Object} updates - Fields to update (amount, autoRollover, notes, isActive)
     * @returns {Promise<Object>} Updated budget
     */
    static async updateBudget(budgetId, updates) {
        console.log('🚀 BudgetService.updateBudget - Updating budget:', { budgetId, updates });

        try {
            // Format update data - only include fields that can be updated
            const formattedUpdates = {};
            if (updates.amount !== undefined) {
                formattedUpdates.amount = updates.amount;
            }
            if (updates.autoRollover !== undefined) {
                formattedUpdates.autoRollover = updates.autoRollover;
            }
            if (updates.notes !== undefined) {
                formattedUpdates.notes = updates.notes;
            }
            if (updates.isActive !== undefined) {
                formattedUpdates.isActive = updates.isActive;
            }

            const response = await apiClient.put(`/budgets/${budgetId}`, formattedUpdates);

            console.log('✅ BudgetService.updateBudget - Success:', response.data);

            // Handle nested response structure: { success: true, data: {...}, message: "..." }
            let budgetResponseData = response.data;
            if (response.data && response.data.success && response.data.data) {
                budgetResponseData = response.data.data;
            }

            // Normalize field names for backward compatibility
            // Map totalAmount to amount if totalAmount exists
            if (budgetResponseData && budgetResponseData.totalAmount !== undefined && !budgetResponseData.amount) {
                budgetResponseData.amount = parseFloat(budgetResponseData.totalAmount) || 0;
            }

            return {
                success: true,
                data: budgetResponseData,
                message: response.data?.message || 'Budget updated successfully'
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

            // Handle nested response structure: { success: true, message: "..." }
            const responseData = response.data;
            const message = responseData?.message || 'Budget deleted successfully';

            return {
                success: true,
                data: responseData,
                message: message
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

            // Handle nested response structure: { success: true, data: [] }
            let categoriesData = response.data;
            if (response.data && response.data.success && response.data.data !== undefined) {
                categoriesData = response.data.data;
            }

            return {
                success: true,
                data: Array.isArray(categoriesData) ? categoriesData : [],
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

            // Handle nested response structure: { success: true, data: {...}, message: "..." }
            let categoryResponseData = response.data;
            if (response.data && response.data.success && response.data.data) {
                categoryResponseData = response.data.data;
            }

            return {
                success: true,
                data: categoryResponseData,
                message: response.data?.message || 'Category added successfully'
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
     * @param {Object} updates - Fields to update (name, budget, icon, color, transactionCategory, isActive, order)
     * @returns {Promise<Object>} Updated category
     */
    static async updateCategory(categoryId, updates) {
        console.log('🚀 BudgetService.updateCategory - Updating category:', { categoryId, updates });

        try {
            // Format the update data according to the API structure
            const formattedUpdates = {};
            if (updates.name !== undefined) { formattedUpdates.name = updates.name; }
            if (updates.budget !== undefined) { formattedUpdates.budget = parseFloat(updates.budget) || 0; }
            if (updates.icon !== undefined) { formattedUpdates.icon = updates.icon; }
            if (updates.color !== undefined) { formattedUpdates.color = updates.color; }
            if (updates.transactionCategory !== undefined) { formattedUpdates.transactionCategory = updates.transactionCategory; }
            if (updates.isActive !== undefined) { formattedUpdates.isActive = updates.isActive; }
            if (updates.order !== undefined) { formattedUpdates.order = updates.order; }

            const response = await apiClient.put(`/budgets/categories/${categoryId}`, formattedUpdates);

            console.log('✅ BudgetService.updateCategory - Success:', response.data);

            // Handle nested response structure: { success: true, data: {...}, message: "..." }
            let categoryResponseData = response.data;
            if (response.data && response.data.success && response.data.data) {
                categoryResponseData = response.data.data;
            }

            return {
                success: true,
                data: categoryResponseData,
                message: response.data?.message || 'Category updated successfully'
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
     * @param {string} categoryId - Category ID (UUID string)
     * @returns {Promise<Object>} Deletion result
     */
    static async deleteCategory(categoryId) {
        // Ensure categoryId is a string and valid UUID format
        const id = String(categoryId).trim();
        
        if (!id || id === 'undefined' || id === 'null') {
            console.error('❌ BudgetService.deleteCategory - Invalid category ID:', categoryId);
            return {
                success: false,
                data: null,
                error: 'Invalid category ID'
            };
        }

        console.log('🚀 BudgetService.deleteCategory - Deleting category:', id);

        try {
            const response = await apiClient.delete(`/budgets/categories/${id}`);

            console.log('✅ BudgetService.deleteCategory - Success:', response.data);

            // Handle nested response structure: { success: true, message: "..." }
            const responseData = response.data;
            const message = responseData?.message || 'Category deleted successfully';

            return {
                success: true,
                data: responseData,
                message: message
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

            // Handle nested response structure: { success: true, data: {...} }
            let summaryData = response.data;
            if (response.data && response.data.success && response.data.data) {
                summaryData = response.data.data;
            }

            return {
                success: true,
                data: summaryData,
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
     * Get budget period summary (week/month/year)
     * @param {string} userId - User ID
     * @param {string} period - Time period (week, month, year)
     * @param {string} year - Target date/year (optional)
     * @returns {Promise<Object>} Budget summary for period
     */
    static async getPeriodSummary(userId, period = 'month', year = null) {
        console.log('🚀 BudgetService.getPeriodSummary - Fetching summary:', { userId, period, year });

        try {
            const params = new URLSearchParams();
            if (period) params.append('period', period);
            if (year) params.append('year', year);

            const response = await apiClient.get(`/budgets/${userId}/period-summary?${params.toString()}`);

            console.log('✅ BudgetService.getPeriodSummary - Success:', response.data);

            // Handle nested response structure: { success: true, data: {...} }
            let summaryData = response.data;
            if (response.data && response.data.success && response.data.data) {
                summaryData = response.data.data;
            }

            return {
                success: true,
                data: summaryData,
                message: 'Budget period summary retrieved successfully'
            };
        } catch (error) {
            console.error('❌ BudgetService.getPeriodSummary - Error:', error.response?.data || error.message);

            return {
                success: false,
                data: null,
                error: error.response?.data?.error || error.message || 'Failed to fetch budget period summary'
            };
        }
    }

    /**
     * Generate AI-powered budget recommendations
     * @param {string} userId - User ID
     * @param {Object} options - Generation options
     * @param {string} options.method - Method (ai-powered, 50/30/20, zero-based)
     * @param {number} options.transactionDays - Lookback period (e.g., 90)
     * @param {boolean} options.useOnboardingAllocations - Whether to use saved preferences
     * @param {boolean} options.autoCreate - Whether to directly create the budget
     * @returns {Promise<Object>} Budget recommendations or created budget
     */
    static async generateAIBudget(userId, options = {}) {
        console.log('🚀 BudgetService.generateAIBudget - Generating budget for user:', userId);

        try {
            const response = await apiClient.post(`/budgets/${userId}/ai-generate`, options);

            console.log('✅ BudgetService.generateAIBudget - Success:', response.data);

            return {
                success: true,
                data: response.data.recommendations,
                message: response.data?.message || 'Budget recommendations generated successfully'
            };
        } catch (error) {
            console.error('❌ BudgetService.generateAIBudget - Error:', error.response?.data || error.message);

            return {
                success: false,
                data: null,
                error: error.response?.data?.error || error.message || 'Failed to generate AI budget'
            };
        }
    }

    /**
     * Get spending breakdown by category
     * @param {string} userId - User ID
     * @param {Object} options - Query options
     * @param {string} options.startDate - Start date (ISO format)
     * @param {string} options.endDate - End date (ISO format)
     * @returns {Promise<Object>} Spending breakdown by category
     */
    static async getSpendingByCategory(userId, options = {}) {
        console.log('🚀 BudgetService.getSpendingByCategory - Fetching spending for user:', userId, options);

        try {
            const params = new URLSearchParams();
            if (options.startDate) params.append('startDate', options.startDate);
            if (options.endDate) params.append('endDate', options.endDate);

            const response = await apiClient.get(`/budgets/${userId}/spending-by-category?${params.toString()}`);

            console.log('✅ BudgetService.getSpendingByCategory - Success:', response.data);

            // Handle nested response structure: { success: true, data: {...} }
            let spendingData = response.data;
            if (response.data && response.data.success && response.data.data) {
                spendingData = response.data.data;
            }

            return {
                success: true,
                data: spendingData,
                message: 'Spending by category retrieved successfully'
            };
        } catch (error) {
            console.error('❌ BudgetService.getSpendingByCategory - Error:', error.response?.data || error.message);

            return {
                success: false,
                data: null,
                error: error.response?.data?.error || error.message || 'Failed to fetch spending by category'
            };
        }
    }

    /**
     * Get budget agenda items
     * @param {string} userId - User ID
     * @returns {Promise<Object>} Agenda items
     */
    static async getBudgetAgenda(userId) {
        console.log('🚀 BudgetService.getBudgetAgenda - Fetching agenda for user:', userId);

        try {
            const response = await apiClient.get(`/budgets/${userId}/agenda`);

            console.log('✅ BudgetService.getBudgetAgenda - Success:', response.data);

            // Handle nested response structure: { success: true, data: [] }
            let agendaData = response.data;
            if (response.data && response.data.success && response.data.data) {
                agendaData = response.data.data;
            }

            return {
                success: true,
                data: Array.isArray(agendaData) ? agendaData : [],
                message: 'Agenda retrieved successfully'
            };
        } catch (error) {
            console.error('❌ BudgetService.getBudgetAgenda - Error:', error.response?.data || error.message);

            return {
                success: false,
                data: [],
                error: error.response?.data?.error || error.message || 'Failed to fetch agenda'
            };
        }
    }

    /**
     * Create agenda item
     * @param {string} userId - User ID
     * @param {Object} agendaData - Agenda item details
     * @param {string} agendaData.text - Task description
     * @param {string} agendaData.dueDate - Due date (ISO format)
     * @param {string} agendaData.priority - Priority (low, medium, high)
     * @param {string} agendaData.category - Category (optional)
     * @returns {Promise<Object>} Created agenda item
     */
    static async createAgendaItem(userId, agendaData) {
        console.log('🚀 BudgetService.createAgendaItem - Creating agenda item:', { userId, agendaData });

        try {
            const response = await apiClient.post(`/budgets/${userId}/agenda`, agendaData);

            console.log('✅ BudgetService.createAgendaItem - Success:', response.data);

            // Handle nested response structure: { success: true, data: {...}, message: "..." }
            let itemData = response.data;
            if (response.data && response.data.success && response.data.data) {
                itemData = response.data.data;
            }

            return {
                success: true,
                data: itemData,
                message: response.data?.message || 'Agenda item created successfully'
            };
        } catch (error) {
            console.error('❌ BudgetService.createAgendaItem - Error:', error.response?.data || error.message);

            return {
                success: false,
                data: null,
                error: error.response?.data?.error || error.message || 'Failed to create agenda item'
            };
        }
    }

    /**
     * Update agenda item
     * @param {string} itemId - Agenda item ID
     * @param {Object} updates - Fields to update (text, completed, etc.)
     * @returns {Promise<Object>} Updated agenda item
     */
    static async updateAgendaItem(itemId, updates) {
        console.log('🚀 BudgetService.updateAgendaItem - Updating agenda item:', { itemId, updates });

        try {
            const response = await apiClient.patch(`/budgets/agenda/${itemId}`, updates);

            console.log('✅ BudgetService.updateAgendaItem - Success:', response.data);

            // Handle nested response structure: { success: true, data: {...}, message: "..." }
            let itemData = response.data;
            if (response.data && response.data.success && response.data.data) {
                itemData = response.data.data;
            }

            return {
                success: true,
                data: itemData,
                message: response.data?.message || 'Agenda item updated successfully'
            };
        } catch (error) {
            console.error('❌ BudgetService.updateAgendaItem - Error:', error.response?.data || error.message);

            return {
                success: false,
                data: null,
                error: error.response?.data?.error || error.message || 'Failed to update agenda item'
            };
        }
    }

    /**
     * Delete agenda item
     * @param {string} itemId - Agenda item ID
     * @returns {Promise<Object>} Deletion result
     */
    static async deleteAgendaItem(itemId) {
        console.log('🚀 BudgetService.deleteAgendaItem - Deleting agenda item:', itemId);

        try {
            const response = await apiClient.delete(`/budgets/agenda/${itemId}`);

            console.log('✅ BudgetService.deleteAgendaItem - Success:', response.data);

            return {
                success: true,
                data: response.data,
                message: response.data?.message || 'Agenda item deleted successfully'
            };
        } catch (error) {
            console.error('❌ BudgetService.deleteAgendaItem - Error:', error.response?.data || error.message);

            return {
                success: false,
                data: null,
                error: error.response?.data?.error || error.message || 'Failed to delete agenda item'
            };
        }
    }
    /**
     * Get budget trend summary
     * @returns {Promise<Object>} Trend summary
     */
    static async getTrendSummary() {
        console.log('🚀 BudgetService.getTrendSummary - Fetching trend summary');
        try {
            const response = await apiClient.get('/budget/trend-summary');
            console.log('✅ BudgetService.getTrendSummary - Success:', response.data);
            return {
                success: true,
                data: response.data.data || response.data,
                message: 'Trend summary retrieved successfully'
            };
        } catch (error) {
            console.error('❌ BudgetService.getTrendSummary - Error:', error);
            return {
                success: false,
                data: null,
                error: error.message || 'Failed to fetch trend summary'
            };
        }
    }

    /**
     * Get financial health summary
     * @returns {Promise<Object>} Financial health summary
     */
    static async getFinancialHealthSummary() {
        console.log('🚀 BudgetService.getFinancialHealthSummary - Fetching health summary');
        try {
            const response = await apiClient.get('/budget/financial-health-summary');
            console.log('✅ BudgetService.getFinancialHealthSummary - Success:', response.data);
            return {
                success: true,
                data: response.data.data || response.data,
                message: 'Financial health summary retrieved successfully'
            };
        } catch (error) {
            console.error('❌ BudgetService.getFinancialHealthSummary - Error:', error);
            return {
                success: false,
                data: null,
                error: error.message || 'Failed to fetch financial health summary'
            };
        }
    }
}

export default BudgetService;
