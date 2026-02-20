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
		const response = await apiClient.get(`/analytics/spending?${query}`);
		return response;
	}

	// Financial Trends
	static async getTrends(params = {}) {
		const query = new URLSearchParams(params).toString();
		const response = await apiClient.get(`/analytics/trends${query ? `?${query}` : ''}`);
		return response;
	}

	// Net Worth Analysis
	static async getNetWorth(params = {}) {
		const query = new URLSearchParams(params).toString();
		const response = await apiClient.get(`/analytics/net-worth${query ? `?${query}` : ''}`);
		return response;
	}
	// Analytics Summary (KPIs)
	static async getAnalyticsSummary() {
		const response = await apiClient.get('/analytics/summary');
		return response;
	}
	// Spending Habits Analysis
	static async getSpendingHabits() {
		const response = await apiClient.get('/analytics/habits');
		return response;
	}

	// Health Score Analysis
	static async getHealthScore() {
		const response = await apiClient.get('/analytics/health-score');
		return response;
	}

	// Spending Pace Analysis
	static async getSpendingPace() {
		const response = await apiClient.get('/analytics/spending-pace');
		return response;
	}

	// Weekly Insights Analysis
	static async getWeeklyInsights() {
		const response = await apiClient.get('/analytics/weekly-insights');
		return response;
	}

	// Savings Rate Analysis
	static async getSavingsRate() {
		const response = await apiClient.get('/analytics/savings-rate');
		return response;
	}

	// Refunds Summary
	static async getRefundsSummary() {
		const response = await apiClient.get('/analytics/refunds-summary');
		return response;
	}

	// Income Breakdown
	static async getIncomeBreakdown(params = { period: 'monthly' }) {
		const query = new URLSearchParams({
			period: params.period || 'monthly'
		}).toString();
		const response = await apiClient.get(`/analytics/income-breakdown?${query}`);
		return response;
	}

	// Budget Trend Summary
	static async getBudgetTrendSummary() {
		const response = await apiClient.get('/budget/trend-summary');
		return response;
	}

	// Credit Health Analysis
	static async getCreditHealth() {
		const response = await apiClient.get('/analytics/credit-health');
		return response;
	}
}


