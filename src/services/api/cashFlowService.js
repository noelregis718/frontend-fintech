import apiClient from './apiClient';

export class CashFlowService {
	static async getForecast(params = { period: 'monthly' }) {
		const query = new URLSearchParams({
			period: params.period || 'monthly',
			months: params.months || 6,
			include_goals: params.include_goals || true
		}).toString();

		return await apiClient.get(`/cash-flow/forecast?${query}`);
	}

	static async createScenario(payload) {
		return await apiClient.post('/cash-flow/scenarios', payload);
	}

	static async getScenarios() {
		return await apiClient.get('/cash-flow/scenarios');
	}
}


