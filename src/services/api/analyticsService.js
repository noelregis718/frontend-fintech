import apiClient from './apiClient';

export class AnalyticsService {
	// Spending Analytics (alias for backwards compatibility)
	static async spending(params = {}) {
		return this.getSpendingAnalytics(params);
	}

	// Spending Analytics
	static async getSpendingAnalytics(params = { period: 'monthly' }) {
		const query = new URLSearchParams({
			period: params.period || 'monthly'
		}).toString();
		console.log('🚀 AnalyticsService.getSpendingAnalytics - Calling real backend:', `/analytics/spending?${query}`);
		const response = await apiClient.get(`/analytics/spending?${query}`);
		console.log('✅ AnalyticsService.getSpendingAnalytics - Response:', response.data);
		return response;
	}

	// Financial Trends
	static async getTrends(params = {}) {
		const query = new URLSearchParams(params).toString();
		console.log('🚀 AnalyticsService.getTrends - Calling real backend:', `/analytics/trends${query ? `?${query}` : ''}`);
		const response = await apiClient.get(`/analytics/trends${query ? `?${query}` : ''}`);
		console.log('✅ AnalyticsService.getTrends - Response:', response.data);
		return response;
	}

	// Net Worth Analysis
	static async getNetWorth(params = {}) {
		const query = new URLSearchParams(params).toString();
		console.log('🚀 AnalyticsService.getNetWorth - Calling real backend:', `/analytics/net-worth${query ? `?${query}` : ''}`);
		const response = await apiClient.get(`/analytics/net-worth${query ? `?${query}` : ''}`);
		console.log('✅ AnalyticsService.getNetWorth - Response:', response.data);
		return response;
	}
}


