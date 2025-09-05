import apiClient from './apiClient';

export class SavingsGoalService {
	// Basic CRUD operations
	static async getGoals(params = {}) {
		// Ensure params is always an object
		const safeParams = params && typeof params === 'object' ? params : {};
		
		// Manually construct the URL to prevent any axios malformation
		let url = '/savings-goals';
		if (Object.keys(safeParams).length > 0) {
			const query = new URLSearchParams(safeParams).toString();
			url = `/savings-goals?${query}`;
		}
		
		console.log('🚀 SavingsGoalService.getGoals - URL:', url);
		console.log('🚀 SavingsGoalService.getGoals - Fetching goals...');
		
		// Use the manually constructed URL without any config object
		const response = await apiClient.get(url);
		
		console.log('✅ SavingsGoalService.getGoals - Success:', response.data);
		return response;
	}

	static async getGoalById(id) {
		console.log('🚀 SavingsGoalService.getGoalById - Calling real backend:', id);
		const response = await apiClient.get(`/savings-goals/${id}`);
		console.log('✅ SavingsGoalService.getGoalById - Response:', response.data);
		return response;
	}

	static async createGoal(goalData) {
		console.log('🚀 SavingsGoalService.createGoal - Calling real backend:', goalData);
		try {
			const response = await apiClient.post('/savings-goals', goalData);
			console.log('✅ SavingsGoalService.createGoal - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ SavingsGoalService.createGoal - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async updateGoal(id, updates) {
		console.log('🚀 SavingsGoalService.updateGoal - Calling real backend:', id, updates);
		try {
			const response = await apiClient.put(`/savings-goals/${id}`, updates);
			console.log('✅ SavingsGoalService.updateGoal - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ SavingsGoalService.updateGoal - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async deleteGoal(id) {
		console.log('🚀 SavingsGoalService.deleteGoal - Calling real backend:', id);
		try {
			const response = await apiClient.delete(`/savings-goals/${id}`);
			console.log('✅ SavingsGoalService.deleteGoal - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ SavingsGoalService.deleteGoal - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Goal Management
	static async contributeToGoal(id, amount) {
		console.log('🚀 SavingsGoalService.contributeToGoal - Calling real backend:', id, amount);
		try {
			const response = await apiClient.post(`/savings-goals/${id}/contribute`, { amount });
			console.log('✅ SavingsGoalService.contributeToGoal - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ SavingsGoalService.contributeToGoal - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async withdrawFromGoal(id, amount) {
		console.log('🚀 SavingsGoalService.withdrawFromGoal - Calling real backend:', id, amount);
		try {
			const response = await apiClient.post(`/savings-goals/${id}/withdraw`, { amount });
			console.log('✅ SavingsGoalService.withdrawFromGoal - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ SavingsGoalService.withdrawFromGoal - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async getGoalHistory(id, params = {}) {
		const query = new URLSearchParams(params).toString();
		console.log('🚀 SavingsGoalService.getGoalHistory - Calling real backend:', `/savings-goals/${id}/history${query ? `?${query}` : ''}`);
		const response = await apiClient.get(`/savings-goals/${id}/history${query ? `?${query}` : ''}`);
		console.log('✅ SavingsGoalService.getGoalHistory - Response:', response.data);
		return response;
	}

	// Analytics and Insights
	static async getSavingsAnalytics(params = {}) {
		const query = new URLSearchParams(params).toString();
		console.log('🚀 SavingsGoalService.getSavingsAnalytics - Calling real backend:', `/savings-goals/analytics/summary${query ? `?${query}` : ''}`);
		const response = await apiClient.get(`/savings-goals/analytics/summary${query ? `?${query}` : ''}`);
		console.log('✅ SavingsGoalService.getSavingsAnalytics - Response:', response.data);
		return response;
	}

	static async getAISuggestions(params = {}) {
		const query = new URLSearchParams(params).toString();
		console.log('🚀 SavingsGoalService.getAISuggestions - Calling real backend:', `/savings-goals/ai/suggestions${query ? `?${query}` : ''}`);
		const response = await apiClient.get(`/savings-goals/ai/suggestions${query ? `?${query}` : ''}`);
		console.log('✅ SavingsGoalService.getAISuggestions - Response:', response.data);
		return response;
	}

	// Automation
	static async processAutoContributions() {
		console.log('🚀 SavingsGoalService.processAutoContributions - Calling real backend');
		try {
			const response = await apiClient.post('/savings-goals/automation/process');
			console.log('✅ SavingsGoalService.processAutoContributions - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ SavingsGoalService.processAutoContributions - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Categories and Bulk Operations
	static async getCategories() {
		console.log('🚀 SavingsGoalService.getCategories - Calling real backend');
		const response = await apiClient.get('/savings-goals/categories');
		console.log('✅ SavingsGoalService.getCategories - Response:', response.data);
		return response;
	}

	static async bulkUpdateGoals(updates) {
		console.log('🚀 SavingsGoalService.bulkUpdateGoals - Calling real backend:', updates);
		try {
			const response = await apiClient.put('/savings-goals/bulk-update', updates);
			console.log('✅ SavingsGoalService.bulkUpdateGoals - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ SavingsGoalService.bulkUpdateGoals - Error:', error.response?.data || error.message);
			throw error;
		}
	}
}


