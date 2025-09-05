import apiClient from './apiClient';

export class InsightsService {
	// AI-Powered Insights Generation
	static async generateInsights(payload) {
		console.log('🚀 InsightsService.generateInsights - Calling real backend:', payload);
		try {
			const response = await apiClient.post('/insights/generate', payload);
			console.log('✅ InsightsService.generateInsights - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ InsightsService.generateInsights - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Insights Management
	static async getInsights(params = {}) {
		const query = new URLSearchParams(params).toString();
		console.log('🚀 InsightsService.getInsights - Calling real backend:', `/insights${query ? `?${query}` : ''}`);
		const response = await apiClient.get(`/insights${query ? `?${query}` : ''}`);
		console.log('✅ InsightsService.getInsights - Response:', response.data);
		return response;
	}

	static async getInsightsSummary(params = {}) {
		const query = new URLSearchParams(params).toString();
		console.log('🚀 InsightsService.getInsightsSummary - Calling real backend:', `/insights/summary${query ? `?${query}` : ''}`);
		const response = await apiClient.get(`/insights/summary${query ? `?${query}` : ''}`);
		console.log('✅ InsightsService.getInsightsSummary - Response:', response.data);
		return response;
	}

	// Insights Status Management
	static async updateInsightStatus(id, status) {
		console.log('🚀 InsightsService.updateInsightStatus - Calling real backend:', id, status);
		try {
			const response = await apiClient.put(`/insights/${id}/status`, { status });
			console.log('✅ InsightsService.updateInsightStatus - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ InsightsService.updateInsightStatus - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async bulkUpdateInsightsStatus(updates) {
		console.log('🚀 InsightsService.bulkUpdateInsightsStatus - Calling real backend:', updates);
		try {
			const response = await apiClient.put('/insights/bulk-update', updates);
			console.log('✅ InsightsService.bulkUpdateInsightsStatus - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ InsightsService.bulkUpdateInsightsStatus - Error:', error.response?.data || error.message);
			throw error;
		}
	}
}
