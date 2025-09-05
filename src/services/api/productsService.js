import apiClient from './apiClient';

export class ProductsService {
	// Product Management
	static async getProducts(params = {}) {
		const query = new URLSearchParams(params).toString();
		console.log('🚀 ProductsService.getProducts - Calling real backend:', `/products${query ? `?${query}` : ''}`);
		const response = await apiClient.get(`/products${query ? `?${query}` : ''}`);
		console.log('✅ ProductsService.getProducts - Response:', response.data);
		return response;
	}

	static async getProduct(id) {
		console.log('🚀 ProductsService.getProduct - Calling real backend:', id);
		const response = await apiClient.get(`/products/${id}`);
		console.log('✅ ProductsService.getProduct - Response:', response.data);
		return response;
	}

	// Product Applications
	static async applyInterest(id, payload) {
		console.log('🚀 ProductsService.applyInterest - Calling real backend:', id, payload);
		try {
			const response = await apiClient.post(`/products/${id}`, payload);
			console.log('✅ ProductsService.applyInterest - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ ProductsService.applyInterest - Error:', error.response?.data || error.message);
			throw error;
		}
	}
}


