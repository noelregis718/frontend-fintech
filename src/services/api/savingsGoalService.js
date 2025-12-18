import apiClient from './apiClient';
import { transformToBackend } from '../../utils/fieldMapping';

export class SavingsGoalService {
	// Basic CRUD operations
	static async getGoals(params = {}) {
		// Ensure params is always an object
		const safeParams = params && typeof params === 'object' ? params : {};

		// Clean up parameters - remove undefined, null, and empty string values
		const cleanParams = Object.entries(safeParams).reduce((acc, [key, value]) => {
			if (value !== undefined && value !== null && value !== '') {
				acc[key] = value;
			}
			return acc;
		}, {});

		// Manually construct the URL to prevent any axios malformation
		let url = '/savings-goals';
		if (Object.keys(cleanParams).length > 0) {
			const query = new URLSearchParams(cleanParams).toString();
			url = `/savings-goals?${query}`;
		}

		console.log('🚀 SavingsGoalService.getGoals - URL:', url);
		console.log('🚀 SavingsGoalService.getGoals - Params:', cleanParams);
		console.log('🚀 SavingsGoalService.getGoals - Fetching goals...');

		// Use the manually constructed URL without any config object
		const response = await apiClient.get(url);

		console.log('✅ SavingsGoalService.getGoals - Success:', response.data);
		return response;
	}

	static async getGoalById(id) {
		console.log('🚀 SavingsGoalService.getGoalById - Calling real backend:', id);
		try {
			const response = await apiClient.get(`/savings-goals/${id}`);
			console.log('✅ SavingsGoalService.getGoalById - Response:', response.data);

			// Handle new response format with success wrapper
			if (response.data && response.data.success && response.data.data) {
				return {
					...response,
					data: response.data.data
				};
			}

			return response;
		} catch (error) {
			console.error('❌ SavingsGoalService.getGoalById - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async createGoal(goalData) {
		console.log('🚀 SavingsGoalService.createGoal - Calling real backend:', goalData);
		try {
			// Transform frontend data to backend format using mapping utility
			const backendData = transformToBackend(
				{
					...goalData,
					// Ensure numeric fields are properly typed
					targetAmount: parseFloat(goalData.target_amount || goalData.targetAmount || 0),
					currentAmount: parseFloat(goalData.current_amount || goalData.currentAmount || 0),
					monthlyContribution: parseFloat(goalData.monthly_contribution || goalData.monthlyContribution || 0),
				},
				'savingsGoal',
				{
					// Add defaults for fields not in input
					priority: goalData.priority || 'medium',
					category: goalData.category || 'general',
					autoContribute: goalData.autoContribute !== undefined ? goalData.autoContribute : false,
					contributionSource: goalData.contributionSource || 'checking'
				}
			);

			console.log('🚀 SavingsGoalService.createGoal - Transformed data:', backendData);
			const response = await apiClient.post('/savings-goals', backendData);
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
			// Transform frontend data to backend format using mapping utility
			const backendData = transformToBackend(
				{
					...updates,
					// Ensure numeric fields are properly typed
					targetAmount: typeof updates.target_amount !== 'undefined'
						? parseFloat(updates.target_amount)
						: (updates.targetAmount !== undefined ? parseFloat(updates.targetAmount) : undefined),
					monthlyContribution: typeof updates.monthly_contribution !== 'undefined'
						? parseFloat(updates.monthly_contribution)
						: (updates.monthlyContribution !== undefined ? parseFloat(updates.monthlyContribution) : undefined),
				},
				'savingsGoal'
			);

			// Add priority and category defaults if not provided
			if (!backendData.priority) backendData.priority = 'medium';
			if (!backendData.category) backendData.category = 'general';
			if (backendData.isActive === undefined) backendData.isActive = true;

			// Remove undefined values
			const cleanData = Object.entries(backendData).reduce((acc, [key, value]) => {
				if (value !== undefined && value !== null) {
					acc[key] = value;
				}
				return acc;
			}, {});

			console.log('🚀 SavingsGoalService.updateGoal - Transformed data:', cleanData);

			const response = await apiClient.put(`/savings-goals/${id}`, cleanData);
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

			// Handle new response format with success wrapper
			if (response.data && response.data.success) {
				return {
					...response,
					data: response.data.data,
					message: response.data.message
				};
			}

			return response;
		} catch (error) {
			console.error('❌ SavingsGoalService.deleteGoal - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Goal Management
	static async contributeToGoal(id, amount, note = '', source = 'checking_account') {
		console.log('🚀 SavingsGoalService.contributeToGoal - Calling real backend:', id, amount, note, source);
		try {
			// Transform frontend data to backend format using mapping utility
			const requestData = transformToBackend({
				amount: parseFloat(amount),
				note: note || 'Manual contribution',
				source: source,
				timestamp: new Date().toISOString(),
				contribution_type: 'manual'
			}, 'savingsGoal', { priority: 'medium' });

			console.log('🚀 SavingsGoalService.contributeToGoal - Request body:', requestData);

			const response = await apiClient.post(`/savings-goals/${id}/contribute`, requestData);
			console.log('✅ SavingsGoalService.contributeToGoal - Response:', response.data);

			// Handle new response format with success wrapper
			if (response.data && response.data.success) {
				return {
					...response,
					data: response.data.data,
					message: response.data.message
				};
			}

			return response;
		} catch (error) {
			console.error('❌ SavingsGoalService.contributeToGoal - Error:', error.response?.data || error.message);

			// If the backend has the currentHistory error, we can try to work around it
			// by updating the goal directly through the update endpoint
			const errorMessage = typeof error.response?.data?.error === 'string' 
				? error.response.data.error 
				: String(error.response?.data?.error || error.message || '');
			
			if (errorMessage.includes('currentHistory is not defined')) {
				console.log('🔄 Attempting workaround for currentHistory error...');
				try {
					// Get current goal data first
					const currentGoal = await this.getGoalById(id);
					const currentAmount = currentGoal.data?.current_amount || 0;
					const newAmount = currentAmount + parseFloat(amount);

					// Update the goal with the new amount
					const updateResponse = await this.updateGoal(id, {
						current_amount: newAmount
					});

					console.log('✅ Workaround successful:', updateResponse);
					return {
						...updateResponse,
						message: `Successfully contributed $${amount} to your goal!`
					};
				} catch (workaroundError) {
					console.error('❌ Workaround failed:', workaroundError);
					throw error; // Throw original error if workaround fails
				}
			}

			throw error;
		}
	}

	static async withdrawFromGoal(id, amount, note = '', reason = 'general') {
		console.log('🚀 SavingsGoalService.withdrawFromGoal - Calling real backend:', id, amount, note, reason);
		try {
			const requestBody = {
				amount: parseFloat(amount),
				note: note || 'Manual withdrawal',
				reason: reason
			};

			console.log('🚀 SavingsGoalService.withdrawFromGoal - Request body:', requestBody);

			const response = await apiClient.post(`/savings-goals/${id}/withdraw`, requestBody);
			console.log('✅ SavingsGoalService.withdrawFromGoal - Response:', response.data);

			// Handle new response format with success wrapper
			if (response.data && response.data.success) {
				return {
					...response,
					data: response.data.data,
					message: response.data.message
				};
			}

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
		console.log('✅ SavingsGoalService.getAISuggestions - Raw Response:', response.data);
		// Normalize various backend shapes into a consistent one for the UI
		const root = response?.data || {};
		const normalized = root.data || root.suggestions || root.result || root;
		return { success: true, data: normalized };
	}

	static async getUnitAccountInfo(goalId) {
		console.log('🚀 SavingsGoalService.getUnitAccountInfo - Calling backend:', goalId);
		const response = await apiClient.get(`/savings-goals/${goalId}/unit-account`);
		console.log('✅ SavingsGoalService.getUnitAccountInfo - Response:', response.data);
		return response;
	}

	static async createUnitAccount(goalId) {
		console.log('🚀 SavingsGoalService.createUnitAccount - Creating Unit account for goal:', goalId);
		const response = await apiClient.post(`/savings-goals/${goalId}/unit-account`);
		console.log('✅ SavingsGoalService.createUnitAccount - Response:', response.data);
		return response;
	}

	static async getFundingAccounts() {
		console.log('🚀 SavingsGoalService.getFundingAccounts - Fetching Plaid funding sources');
		const response = await apiClient.get('/savings-goals/funding-accounts');
		console.log('✅ SavingsGoalService.getFundingAccounts - Response:', response.data);
		return response;
	}

	static async fundGoalViaAch(goalId, { plaidAccountId, amount, description }) {
		console.log('🚀 SavingsGoalService.fundGoalViaAch - Initiating ACH transfer:', {
			goalId,
			plaidAccountId,
			amount,
			description
		});

		const payload = {
			plaidAccountId,
			amount: parseFloat(amount),
			description
		};

		const response = await apiClient.post(`/savings-goals/${goalId}/fund-ach`, payload);
		console.log('✅ SavingsGoalService.fundGoalViaAch - Response:', response.data);
		return response;
	}

	static async getAchTransferStatus(paymentId) {
		console.log('🚀 SavingsGoalService.getAchTransferStatus - Checking status:', paymentId);
		const response = await apiClient.get(`/savings-goals/ach-status/${paymentId}`);
		console.log('✅ SavingsGoalService.getAchTransferStatus - Response:', response.data);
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

	// Process automatic contributions for eligible goals
	static async processAutomation() {
		try {
			const response = await apiClient.post('/savings-goals/automation/process');
			return response.data;
		} catch (error) {
			console.error('Error processing automation:', error);
			throw error;
		}
	}
}


