import apiClient from './apiClient';

export class TransactionService {
	static async getTransactions(params = {}) {
		const query = new URLSearchParams(params).toString();
		return await apiClient.get(`/transactions${query ? `?${query}` : ''}`);
	}

	static async createTransaction(data) {
		return apiClient.post('/transactions', data);
	}

	static async updateTransaction(id, updates) {
		return apiClient.put(`/transactions/${id}`, updates);
	}

	static async bulkCategorize(transactionIds, category) {
		return apiClient.post('/transactions/bulk-categorize', { transactionIds, category });
	}
}


