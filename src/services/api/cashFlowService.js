import apiClient from './apiClient';

export class CashFlowService {
	// Core Cash Flow Operations
	static async getForecast(params = { period: 'monthly' }) {
		// Ensure params is always an object
		const safeParams = params && typeof params === 'object' ? params : {};
		
		// Manually construct the URL to prevent any axios malformation
		const queryParams = {
			period: safeParams.period || 'monthly',
			months_ahead: safeParams.months_ahead || 1,
			include_goals: safeParams.include_goals || true
		};
		
		const query = new URLSearchParams(queryParams).toString();
		const url = `/cash-flow/forecast?${query}`;
		
		console.log('🚀 CashFlowService.getForecast - URL:', url);
		console.log('🚀 CashFlowService.getForecast - Fetching forecast...');
		
		// Use the manually constructed URL without any config object
		const response = await apiClient.get(url);
		
		console.log('✅ CashFlowService.getForecast - Success:', response.data);
		return response;
	}

	static async getRunway(params = {}) {
		// Ensure params is always an object
		const safeParams = params && typeof params === 'object' ? params : {};
		
		// Manually construct the URL to prevent any axios malformation
		let url = '/cash-flow/runway';
		if (Object.keys(safeParams).length > 0) {
			const query = new URLSearchParams(safeParams).toString();
			url = `/cash-flow/runway?${query}`;
		}
		
		console.log('🚀 CashFlowService.getRunway - URL:', url);
		console.log('🚀 CashFlowService.getRunway - Fetching runway...');
		
		// Use the manually constructed URL without any config object
		const response = await apiClient.get(url);
		
		console.log('✅ CashFlowService.getRunway - Success:', response.data);
		return response;
	}

	static async getTrends(params = {}) {
		// Ensure params is always an object
		const safeParams = params && typeof params === 'object' ? params : {};
		
		// Manually construct the URL to prevent any axios malformation
		let url = '/cash-flow/trends';
		if (Object.keys(safeParams).length > 0) {
			const query = new URLSearchParams(safeParams).toString();
			url = `/cash-flow/trends?${query}`;
		}
		
		console.log('🚀 CashFlowService.getTrends - URL:', url);
		console.log('🚀 CashFlowService.getTrends - Fetching trends...');
		
		// Use the manually constructed URL without any config object
		const response = await apiClient.get(url);
		
		console.log('✅ CashFlowService.getTrends - Success:', response.data);
		return response;
	}

	// Scenario Management
	static async createScenario(payload) {
		console.log('🚀 CashFlowService.createScenario - Calling real backend:', payload);
		const response = await apiClient.post('/cash-flow/scenarios', payload);
		console.log('✅ CashFlowService.createScenario - Response:', response.data);
		return response;
	}

	static async getScenarios() {
		console.log('🚀 CashFlowService.getScenarios - Calling real backend');
		const response = await apiClient.get('/cash-flow/scenarios');
		console.log('✅ CashFlowService.getScenarios - Response:', response.data);
		return response;
	}

	// Analytics (legacy method for backward compatibility)
	static async getSpendingAnalytics(params = { period: 'monthly' }) {
		// Ensure params is always an object
		const safeParams = params && typeof params === 'object' ? params : {};
		
		// Manually construct the URL to prevent any axios malformation
		const queryParams = {
			period: safeParams.period || 'monthly'
		};
		
		const query = new URLSearchParams(queryParams).toString();
		const url = `/analytics/spending?${query}`;
		
		console.log('🚀 CashFlowService.getSpendingAnalytics - URL:', url);
		console.log('🚀 CashFlowService.getSpendingAnalytics - Fetching analytics...');
		
		// Use the manually constructed URL without any config object
		const response = await apiClient.get(url);
		
		console.log('✅ CashFlowService.getSpendingAnalytics - Success:', response.data);
		return response;
	}
}


