import apiClient from './apiClient';

export class CashFlowService {
	static async getForecast(params = { period: 'monthly' }) {
		const query = new URLSearchParams({
			period: params.period || 'monthly',
			months_ahead: params.months_ahead || 3,
			scenario: params.scenario || 'base',
			include_goals: params.include_goals || true
		}).toString();
		
		return apiClient.get(`/cash-flow/forecast?${query}`);
	}

	static async createScenario(payload) {
		return apiClient.post('/cash-flow/scenarios', payload);
	}

	// New method for getting different scenarios
	static async getScenarios() {
		return apiClient.get('/cash-flow/scenarios');
	}
}


