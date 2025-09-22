import apiClient from './apiClient';

export class TransactionService {
	// Basic CRUD operations
	static async getTransactions(params = {}) {
		const query = new URLSearchParams(params).toString();
		console.log('🚀 TransactionService.getTransactions - Calling real backend:', `/transactions${query ? `?${query}` : ''}`);
		const response = await apiClient.get(`/transactions${query ? `?${query}` : ''}`);
		console.log('✅ TransactionService.getTransactions - Response:', response.data);
		return response;
	}

	static async getTransactionById(id) {
		console.log('🚀 TransactionService.getTransactionById - Calling real backend:', id);
		const response = await apiClient.get(`/transactions/${id}`);
		console.log('✅ TransactionService.getTransactionById - Response:', response.data);
		return response;
	}

	static async createTransaction(data) {
		console.log('🚀 TransactionService.createTransaction - Calling real backend:', data);
		try {
			const response = await apiClient.post('/transactions', data);
			console.log('✅ TransactionService.createTransaction - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ TransactionService.createTransaction - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async updateTransaction(id, updates) {
		console.log('🚀 TransactionService.updateTransaction - Calling real backend:', id, updates);
		try {
			const response = await apiClient.put(`/transactions/${id}`, updates);
			console.log('✅ TransactionService.updateTransaction - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ TransactionService.updateTransaction - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async deleteTransaction(id) {
		console.log('🚀 TransactionService.deleteTransaction - Calling real backend:', id);
		try {
			const response = await apiClient.delete(`/transactions/${id}`);
			console.log('✅ TransactionService.deleteTransaction - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ TransactionService.deleteTransaction - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Analytics and Statistics
	static async getTransactionStatistics(params = {}) {
		const query = new URLSearchParams(params).toString();
		console.log('🚀 TransactionService.getTransactionStatistics - Calling real backend:', `/transactions/statistics${query ? `?${query}` : ''}`);
		const response = await apiClient.get(`/transactions/statistics${query ? `?${query}` : ''}`);
		console.log('✅ TransactionService.getTransactionStatistics - Response:', response.data);
		return response;
	}

	static async getSpendingByCategory(params = {}) {
		const query = new URLSearchParams(params).toString();
		console.log('🚀 TransactionService.getSpendingByCategory - Calling real backend:', `/transactions/spending-by-category${query ? `?${query}` : ''}`);
		const response = await apiClient.get(`/transactions/spending-by-category${query ? `?${query}` : ''}`);
		console.log('✅ TransactionService.getSpendingByCategory - Response:', response.data);
		return response;
	}

	static async getTransactionTrends(params = {}) {
		const query = new URLSearchParams(params).toString();
		console.log('🚀 TransactionService.getTransactionTrends - Calling real backend:', `/transactions/trends${query ? `?${query}` : ''}`);
		const response = await apiClient.get(`/transactions/trends${query ? `?${query}` : ''}`);
		console.log('✅ TransactionService.getTransactionTrends - Response:', response.data);
		return response;
	}

	// AI and Automation
	static async aiCategorizeTransactions() {
		console.log('🚀 TransactionService.aiCategorizeTransactions - Calling real backend');
		try {
			const response = await apiClient.post('/transactions/ai-categorize');
			console.log('✅ TransactionService.aiCategorizeTransactions - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ TransactionService.aiCategorizeTransactions - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async aiCategorizeTransaction(id) {
		console.log('🚀 TransactionService.aiCategorizeTransaction - Calling real backend:', id);
		try {
			const response = await apiClient.post(`/transactions/${id}/ai-categorize`);
			console.log('✅ TransactionService.aiCategorizeTransaction - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ TransactionService.aiCategorizeTransaction - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Bulk Operations
	static async bulkCategorize(transactionIds, category) {
		console.log('🚀 TransactionService.bulkCategorize - Calling real backend:', transactionIds, category);
		try {
			const response = await apiClient.post('/transactions/bulk-categorize', { transactionIds, category });
			console.log('✅ TransactionService.bulkCategorize - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ TransactionService.bulkCategorize - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async bulkUpdateTransactions(updates) {
		console.log('🚀 TransactionService.bulkUpdateTransactions - Calling real backend:', updates);
		try {
			const response = await apiClient.post('/transactions/bulk-update', updates);
			console.log('✅ TransactionService.bulkUpdateTransactions - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ TransactionService.bulkUpdateTransactions - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Advanced Features
	static async getDuplicateTransactions(params = {}) {
		const query = new URLSearchParams(params).toString();
		console.log('🚀 TransactionService.getDuplicateTransactions - Calling real backend:', `/transactions/duplicates${query ? `?${query}` : ''}`);
		const response = await apiClient.get(`/transactions/duplicates${query ? `?${query}` : ''}`);
		console.log('✅ TransactionService.getDuplicateTransactions - Response:', response.data);
		return response;
	}

	static async splitTransaction(id, splitData) {
		console.log('🚀 TransactionService.splitTransaction - Calling real backend:', id, splitData);
		try {
			const response = await apiClient.post(`/transactions/${id}/split`, splitData);
			console.log('✅ TransactionService.splitTransaction - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ TransactionService.splitTransaction - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async advancedSearch(searchCriteria) {
		console.log('🚀 TransactionService.advancedSearch - Calling real backend:', searchCriteria);
		try {
			const response = await apiClient.post('/transactions/search/advanced', searchCriteria);
			console.log('✅ TransactionService.advancedSearch - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ TransactionService.advancedSearch - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Export functionality
	static async exportTransactions(format = 'csv', params = {}) {
		const query = new URLSearchParams({ format, ...params }).toString();
		console.log('🚀 TransactionService.exportTransactions - Calling real backend:', `/transactions/export?${query}`);
		const response = await apiClient.get(`/transactions/export?${query}`);
		console.log('✅ TransactionService.exportTransactions - Response:', response.data);
		return response;
	}
}


