import apiClient from './apiClient';

export class ProductsService {
	static async list(params = {}) {
		const query = new URLSearchParams(params).toString();
		return apiClient.get(`/products${query ? `?${query}` : ''}`);
	}

	static async getById(id) {
		return apiClient.get(`/products/${id}`);
	}

	static async applyInterest(id, payload) {
		return apiClient.post(`/products/${id}/apply-interest`, payload);
	}
}


