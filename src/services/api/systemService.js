import apiClient from './apiClient';

export class SystemService {
	// System Information
	static async getRootInfo() {
		console.log('🚀 SystemService.getRootInfo - Calling real backend');
		const response = await apiClient.get('/');
		console.log('✅ SystemService.getRootInfo - Response:', response.data);
		return response;
	}

	static async getApiStatus() {
		console.log('🚀 SystemService.getApiStatus - Calling real backend');
		const response = await apiClient.get('/api/status');
		console.log('✅ SystemService.getApiStatus - Response:', response.data);
		return response;
	}

	// Health Checks
	static async getHealthCheck() {
		console.log('🚀 SystemService.getHealthCheck - Calling real backend');
		const response = await apiClient.get('/health');
		console.log('✅ SystemService.getHealthCheck - Response:', response.data);
		return response;
	}

	static async getDetailedHealthCheck() {
		console.log('🚀 SystemService.getDetailedHealthCheck - Calling real backend');
		const response = await apiClient.get('/health/detailed');
		console.log('✅ SystemService.getDetailedHealthCheck - Response:', response.data);
		return response;
	}

	// Documentation
	static async getApiDocs() {
		console.log('🚀 SystemService.getApiDocs - Calling real backend');
		const response = await apiClient.get('/api-docs');
		console.log('✅ SystemService.getApiDocs - Response:', response.data);
		return response;
	}
}
