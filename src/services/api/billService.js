import apiClient from './apiClient';

export class BillService {
	static async getBills(params = {}) {
		const query = new URLSearchParams(params).toString();
		return apiClient.get(`/bills${query ? `?${query}` : ''}`);
	}

	static async createBill(billData) {
		return apiClient.post('/bills', billData);
	}

	static async updateBill(id, updates) {
		return apiClient.put(`/bills/${id}`, updates);
	}

	static async detectBills() {
		return apiClient.post('/bills/ai-detect');
	}
}


