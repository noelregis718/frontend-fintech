import apiClient from './apiClient';

export class SavingsGoalService {
	static async getGoals(params = {}) {
		const query = new URLSearchParams(params).toString();
		return apiClient.get(`/savings-goals${query ? `?${query}` : ''}`);
	}

	static async createGoal(goalData) {
		return apiClient.post('/savings-goals', goalData);
	}

	static async updateGoal(id, updates) {
		return apiClient.put(`/savings-goals/${id}`, updates);
	}

	static async contributeToGoal(id, amount) {
		return apiClient.post(`/savings-goals/${id}/contribute`, { amount });
	}

	static async deleteGoal(id) {
		return apiClient.delete(`/savings-goals/${id}`);
	}
}


