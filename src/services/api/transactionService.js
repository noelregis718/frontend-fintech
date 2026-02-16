import apiClient from './apiClient';
import { transformToBackend } from '../../utils/fieldMapping';
import { normalizeDateParam } from '../../utils/dateParams';

class Transformers {
	static normalizeTransactionsQuery(params = {}) {
		const normalized = {};
		const safe = params && typeof params === 'object' ? params : {};

		const limit = safe.limit != null ? Number(safe.limit) : undefined;
		const page = safe.page != null ? Number(safe.page) : undefined;
		const offset = safe.offset != null ? Number(safe.offset) : undefined;

		if (limit != null && !Number.isNaN(limit)) normalized.limit = String(limit);
		if (offset != null && !Number.isNaN(offset)) normalized.offset = String(offset);
		// Back-compat: some UI uses page-based pagination.
		if ((normalized.offset == null || normalized.offset === '') && page != null && !Number.isNaN(page) && limit != null && !Number.isNaN(limit)) {
			normalized.offset = String(Math.max(0, (page - 1) * limit));
		}

		const sortBy = safe.sortBy || safe.sort_by;
		const sortOrder = safe.sortOrder || safe.sort_order;
		if (sortBy) normalized.sortBy = String(sortBy);
		if (sortOrder) normalized.sortOrder = String(sortOrder);

		const startRaw = safe.startDate ?? safe.start_date;
		const endRaw = safe.endDate ?? safe.end_date;
		const startDate = normalizeDateParam(startRaw);
		const endDate = normalizeDateParam(endRaw);
		if (startDate) normalized.startDate = startDate;
		if (endDate) normalized.endDate = endDate;

		if (safe.type) normalized.type = String(safe.type);
		if (safe.category) normalized.category = String(safe.category);
		if (safe.search) normalized.search = String(safe.search);
		if (safe.accountType) normalized.accountType = String(safe.accountType);

		// These are not documented in Swagger for list(), but keep them if backend supports them.
		if (safe.accountId) normalized.accountId = String(safe.accountId);
		if (safe.itemId) normalized.itemId = String(safe.itemId);

		if (safe.filters && typeof safe.filters === 'object') {
			Object.assign(normalized, safe.filters);
		}

		return normalized;
	}
}

export class TransactionService {
	// Basic CRUD operations
	static async getTransactions(params = {}) {
		const normalized = Transformers.normalizeTransactionsQuery(params);
		const query = new URLSearchParams();

		Object.entries(normalized).forEach(([key, value]) => {
			if (value !== undefined && value !== null && value !== '') {
				query.append(key, value);
			}
		});

		const queryString = query.toString();
		const url = `/transactions${queryString ? `?${queryString}` : ''}`;

		console.log('🚀 TransactionService.getTransactions - Calling real backend:', url);
		const response = await apiClient.get(url);
		console.log('✅ TransactionService.getTransactions - Response:', response.data);

		// Return response.data which contains { success: true, data: { transactions: [], pagination: {} } }
		return response.data;
	}

	static async getTransactionById(id) {
		console.log('🚀 TransactionService.getTransactionById - Calling real backend:', id);
		const response = await apiClient.get(`/transactions/${id}`);
		console.log('✅ TransactionService.getTransactionById - Response:', response.data);
		return response.data;
	}

	static async createTransaction(data) {
		console.log('🚀 TransactionService.createTransaction - Calling real backend:', data);
		try {
			// Transform frontend data to backend format using mapping utility
			const backendData = transformToBackend(data, 'transaction', { priority: 'medium' });

			// Ensure required fields have proper types
			const payload = {
				description: backendData.description?.toString() || '',
				amount: typeof backendData.amount === 'number' ? String(backendData.amount) : (backendData.amount ?? ''),
				merchant: backendData.merchant ?? null,
				category: backendData.category ?? null,
				type: (backendData.type || 'credit').toString(),
				date: (() => {
					if (!backendData.date) return new Date().toISOString();
					// If date is yyyy-MM-dd, convert to ISO start-of-day
					if (/^\d{4}-\d{2}-\d{2}$/.test(backendData.date)) {
						return new Date(backendData.date + 'T00:00:00.000Z').toISOString();
					}
					try { return new Date(backendData.date).toISOString(); } catch { return new Date().toISOString(); }
				})(),
				// Optional fields aligned to backend
				isRecurring: !!backendData.isRecurring || false,
				taxDeductible: !!backendData.taxDeductible || false,
				tags: Array.isArray(backendData.tags) ? backendData.tags : [],
				notes: backendData.notes ?? null,
				metadata: backendData.metadata ?? null,
			};

			console.log('🚀 TransactionService.createTransaction - Transformed payload:', payload);

			const response = await apiClient.post('/transactions', payload);
			console.log('✅ TransactionService.createTransaction - Response:', response.data);
			return response.data;
		} catch (error) {
			console.error('❌ TransactionService.createTransaction - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async updateTransaction(id, updates) {
		console.log('🚀 TransactionService.updateTransaction - Calling real backend:', id, updates);
		try {
			// Transform frontend data to backend format using mapping utility
			const backendData = transformToBackend(updates, 'transaction', { priority: 'medium' });

			console.log('🚀 TransactionService.updateTransaction - Transformed data:', backendData);

			const response = await apiClient.put(`/transactions/${id}`, backendData);
			console.log('✅ TransactionService.updateTransaction - Response:', response.data);
			return response.data;
		} catch (error) {
			console.error('❌ TransactionService.updateTransaction - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Analytics summary for transactions
	static async getAnalytics(period = 'month') {
		try {
			// NOTE: Backend provides /statistics endpoint, not /analytics
			// Updated to match backend route at /transactions/statistics
			const response = await apiClient.get(`/transactions/statistics?period=${encodeURIComponent(period)}`);
			console.log('🚀 TransactionService.getAnalytics - Called backend at /transactions/statistics');
			return response.data; // expect { success, data: { statistics... } }
		} catch (error) {
			// Handle 404 gracefully - analytics endpoint may not be implemented yet
			if (error.response?.status === 404) {
				console.log('📊 Analytics endpoint not available yet');
				throw new Error('Analytics endpoint not implemented');
			}
			console.error('❌ TransactionService.getAnalytics - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Spending by category analytics
	static async getSpendingByCategory({ period = 'month', startDate, endDate } = {}) {
		try {
			const params = new URLSearchParams();
			// Backend validates period; default to 'month' to avoid 400 on 'week'
			params.set('period', period || 'month');
			if (startDate) params.set('startDate', startDate);
			if (endDate) params.set('endDate', endDate);
			const qs = params.toString();
			const response = await apiClient.get(`/transactions/spending-by-category${qs ? `?${qs}` : ''}`);
			return response.data; // { success, data: { totalSpending, period:{start,end,type}, categories, summary } }
		} catch (error) {
			console.error('❌ TransactionService.getSpendingByCategory - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Detect duplicate transactions
	static async getDuplicates({ days = 3, amountTolerance = 0.01 } = {}) {
		try {
			const params = new URLSearchParams();
			if (typeof days === 'number') params.set('days', String(days));
			if (typeof amountTolerance === 'number') params.set('amountTolerance', String(amountTolerance));
			const qs = params.toString();
			const response = await apiClient.get(`/transactions/duplicates${qs ? `?${qs}` : ''}`);
			return response.data; // { success, data: { duplicates: [...], count, options } }
		} catch (error) {
			console.error('❌ TransactionService.getDuplicates - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Bulk categorize transactions
	static async bulkCategorize(transactionIds = [], category) {
		try {
			const payload = { transactionIds, category };
			const response = await apiClient.post('/transactions/bulk-categorize', payload, {
				headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }
			});
			return response.data; // { success, data: { count } }
		} catch (error) {
			console.error('❌ TransactionService.bulkCategorize - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Bulk AI categorize uncategorized transactions
	static async aiCategorize({ limit = 50, forceRecategorize = false } = {}) {
		try {
			const payload = { limit, forceRecategorize };
			const response = await apiClient.post('/transactions/ai-categorize', payload, {
				headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }
			});
			return response.data; // { success, data: { processed, successful, failed, details: [...] } }
		} catch (error) {
			console.error('❌ TransactionService.aiCategorize - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async deleteTransaction(id) {
		console.log('🚀 TransactionService.deleteTransaction - Calling real backend:', id);
		try {
			const response = await apiClient.delete(`/transactions/${id}`);
			console.log('✅ TransactionService.deleteTransaction - Response:', response.data);
			return response.data;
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
		return response.data;
	}

	static async getSpendingByCategory(params = {}) {
		const query = new URLSearchParams(params).toString();
		console.log('🚀 TransactionService.getSpendingByCategory - Calling real backend:', `/transactions/spending-by-category${query ? `?${query}` : ''}`);
		const response = await apiClient.get(`/transactions/spending-by-category${query ? `?${query}` : ''}`);
		console.log('✅ TransactionService.getSpendingByCategory - Response:', response.data);
		return response.data;
	}

	static async getTransactionTrends(params = {}) {
		const query = new URLSearchParams(params).toString();
		console.log('🚀 TransactionService.getTransactionTrends - Calling real backend:', `/transactions/trends${query ? `?${query}` : ''}`);
		const response = await apiClient.get(`/transactions/trends${query ? `?${query}` : ''}`);
		console.log('✅ TransactionService.getTransactionTrends - Response:', response.data);
		return response.data;
	}

	// AI and Automation
	static async aiCategorizeTransactions() {
		console.log('🚀 TransactionService.aiCategorizeTransactions - Calling real backend');
		try {
			const response = await apiClient.post('/transactions/ai-categorize');
			console.log('✅ TransactionService.aiCategorizeTransactions - Response:', response.data);
			return response.data;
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
			return response.data;
		} catch (error) {
			console.error('❌ TransactionService.aiCategorizeTransaction - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Bulk Operations
	static async bulkCategorize(transactionIds, category) {
		console.log('🚀 TransactionService.bulkCategorize - Calling real backend:', transactionIds, category);
		try {
			// Transform frontend data to backend format using mapping utility
			const backendData = transformToBackend({
				transactionIds,
				category
			}, 'transaction', { priority: 'medium' });

			console.log('🚀 TransactionService.bulkCategorize - Transformed data:', backendData);

			const response = await apiClient.post('/transactions/bulk-categorize', backendData);
			console.log('✅ TransactionService.bulkCategorize - Response:', response.data);
			return response.data;
		} catch (error) {
			console.error('❌ TransactionService.bulkCategorize - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async bulkUpdateTransactions(updates) {
		console.log('🚀 TransactionService.bulkUpdateTransactions - Calling real backend:', updates);
		try {
			// Transform frontend data to backend format using mapping utility
			const backendData = transformToBackend(updates, 'transaction', { priority: 'medium' });

			console.log('🚀 TransactionService.bulkUpdateTransactions - Transformed data:', backendData);

			const response = await apiClient.post('/transactions/bulk-update', backendData);
			console.log('✅ TransactionService.bulkUpdateTransactions - Response:', response.data);
			return response.data;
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
		return response.data;
	}

	static async splitTransaction(id, splitData) {
		console.log('🚀 TransactionService.splitTransaction - Calling real backend:', id, splitData);
		try {
			// Transform frontend data to backend format using mapping utility
			const backendData = transformToBackend(splitData, 'transaction', { priority: 'medium' });

			console.log('🚀 TransactionService.splitTransaction - Transformed data:', backendData);

			const response = await apiClient.post(`/transactions/${id}/split`, backendData);
			console.log('✅ TransactionService.splitTransaction - Response:', response.data);
			return response.data;
		} catch (error) {
			console.error('❌ TransactionService.splitTransaction - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async advancedSearch(searchCriteria) {
		console.log('🚀 TransactionService.advancedSearch - Calling real backend:', searchCriteria);
		try {
			// Transform frontend data to backend format using mapping utility
			const backendData = transformToBackend(searchCriteria, 'transaction', { priority: 'medium' });

			console.log('🚀 TransactionService.advancedSearch - Transformed data:', backendData);

			const response = await apiClient.post('/transactions/search/advanced', backendData);
			console.log('✅ TransactionService.advancedSearch - Response:', response.data);
			return response.data;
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
		return response.data;
	}
}


