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
<<<<<<< Updated upstream
=======
	// Analytics Summary (KPIs)
	static async getAnalyticsSummary() {
		console.log('🚀 AnalyticsService.getAnalyticsSummary - Calling real backend');
		const response = await apiClient.get('/analytics/summary');
		console.log('✅ AnalyticsService.getAnalyticsSummary - Response:', response.data);
		return response;
	}
	// Spending Habits Analysis
	static async getSpendingHabits() {
		console.log('🚀 AnalyticsService.getSpendingHabits - Calling real backend');
		const response = await apiClient.get('/analytics/habits');
		console.log('✅ AnalyticsService.getSpendingHabits - Response:', response.data);
		return response;
	}

	// Health Score Analysis
	static async getHealthScore() {
		console.log('🚀 AnalyticsService.getHealthScore - Calling real backend');
		const response = await apiClient.get('/analytics/health-score');
		console.log('✅ AnalyticsService.getHealthScore - Response:', response.data);
		return response;
	}

	// Spending Pace Analysis
	static async getSpendingPace() {
		console.log('🚀 AnalyticsService.getSpendingPace - Calling real backend');
		const response = await apiClient.get('/analytics/spending-pace');
		console.log('✅ AnalyticsService.getSpendingPace - Response:', response.data);
		return response;
	}

	// Weekly Insights Analysis
	static async getWeeklyInsights() {
		console.log('🚀 AnalyticsService.getWeeklyInsights - Calling real backend');
		const response = await apiClient.get('/analytics/weekly-insights');
		console.log('✅ AnalyticsService.getWeeklyInsights - Response:', response.data);
		return response;
	}

	// Savings Rate Analysis
	static async getSavingsRate() {
		console.log('🚀 AnalyticsService.getSavingsRate - Calling real backend');
		const response = await apiClient.get('/analytics/savings-rate');
		console.log('✅ AnalyticsService.getSavingsRate - Response:', response.data);
		return response;
	}

	// Refunds Summary
	static async getRefundsSummary() {
		console.log('🚀 AnalyticsService.getRefundsSummary - Calling real backend');
		const response = await apiClient.get('/analytics/refunds-summary');
		console.log('✅ AnalyticsService.getRefundsSummary - Response:', response.data);
		return response;
	}

	// Income Breakdown
	static async getIncomeBreakdown(params = { period: 'monthly' }) {
		const query = new URLSearchParams({
			period: params.period || 'monthly'
		}).toString();
		console.log('🚀 AnalyticsService.getIncomeBreakdown - Calling real backend:', `/analytics/income-breakdown?${query}`);
		const response = await apiClient.get(`/analytics/income-breakdown?${query}`);
		console.log('✅ AnalyticsService.getIncomeBreakdown - Response:', response.data);
		return response;
	}

	// Budget Trend Summary
	static async getBudgetTrendSummary() {
		console.log('🚀 AnalyticsService.getBudgetTrendSummary - Calling real backend');
		const response = await apiClient.get('/budget/trend-summary');
		console.log('✅ AnalyticsService.getBudgetTrendSummary - Response:', response.data);
		return response;
	}

	// Credit Health Analysis
	static async getCreditHealth() {
		console.log('🚀 AnalyticsService.getCreditHealth - Calling real backend');
		const response = await apiClient.get('/analytics/credit-health');
		console.log('✅ AnalyticsService.getCreditHealth - Response:', response.data);
		return response;
	}
>>>>>>> Stashed changes
}


