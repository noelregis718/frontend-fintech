import apiClient from './apiClient';

export class AnalyticsService {
	static async getSpendingAnalytics(params = { period: 'monthly' }) {
		const query = new URLSearchParams({
			period: params.period || 'monthly'
		}).toString();
		return apiClient.get(`/analytics/spending?${query}`);
	}
}


