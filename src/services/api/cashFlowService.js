import apiClient from './apiClient';

export class CashFlowService {
	static async getForecast(params = { period: 'monthly' }) {
		const query = new URLSearchParams(params).toString();
		return apiClient.get(`/cash-flow/forecast?${query}`);
	}

	static async createScenario(payload) {
		return apiClient.post('/cash-flow/scenarios', payload);
	}
}


