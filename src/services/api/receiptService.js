import apiClient from './apiClient';

export class ReceiptService {
	static async uploadReceipt(payload) {
		return apiClient.post('/receipts/upload', payload);
	}

	static async listReceipts(params = {}) {
		const query = new URLSearchParams(params).toString();
		return apiClient.get(`/receipts${query ? `?${query}` : ''}`);
	}

	static async createTransactionFromReceipt(id, data) {
		return apiClient.post(`/receipts/${id}/create-transaction`, data);
	}
}


