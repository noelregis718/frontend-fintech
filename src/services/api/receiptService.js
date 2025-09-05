import apiClient from './apiClient';

export class ReceiptService {
	// Basic CRUD operations
	static async uploadReceipt(payload) {
		console.log('🚀 ReceiptService.uploadReceipt - Calling real backend:', payload);
		const response = await apiClient.post('/receipts/upload', payload);
		console.log('✅ Receipt uploaded successfully');
		return response;
	}

	static async getReceipts(params = {}) {
		console.log('🚀 ReceiptService.getReceipts - Fetching receipts...');
		console.log('🔍 Parameters being sent:', params);
		
		// Use minimal parameters that most backends expect
		const minimalParams = {
			limit: 10,                    // Small limit to avoid overwhelming
			...params                     // Override with any provided params
		};
		
		// Also try with no parameters at all
		const noParams = {};
		
		// Check if we have authentication token
		const token = localStorage.getItem('ankfin_token') || sessionStorage.getItem('ankfin_token');
		if (!token) {
			console.warn('⚠️ No authentication token found for receipts request');
		} else {
			console.log('🔐 Authentication token found:', token.substring(0, 20) + '...');
		}
		
		console.log('🔍 Minimal parameters being used:', minimalParams);
		
		const endpointsToTry = [
			'/receipts'
		];
		for (const endpoint of endpointsToTry) {
			try {
				console.log(`🔄 Trying receipt endpoint: ${endpoint} with minimal params:`, minimalParams);
				
				// Try with different parameter structures - simplified approach
				const paramVariations = [
					{ params: minimalParams },                    // With minimal params
					{ params: noParams },                         // No params at all
					{ params: { limit: 5 } },                     // Just limit
					{ params: { page: 1 } }                       // Just page
				];
				
				for (const paramConfig of paramVariations) {
					try {
						console.log(`🔄 Trying param variation:`, paramConfig);
						const response = await apiClient.get(endpoint, paramConfig);
						console.log(`✅ Receipts fetched successfully with endpoint: ${endpoint} and params:`, paramConfig);
						return response;
					} catch (paramError) {
						console.log(`❌ Param variation failed:`, {
							endpoint,
							params: paramConfig,
							status: paramError.response?.status,
							statusText: paramError.response?.statusText,
							data: paramError.response?.data,
							message: paramError.response?.data?.message || paramError.message
						});
						
						// If it's a 400 error, try next param variation
						if (paramError.response?.status === 400) {
							console.log(`🔄 400 Bad Request - trying next parameter variation...`);
							continue;
						}
						
						// If it's not a 400, throw the error
						throw paramError;
					}
				}
				
			} catch (error) {
				console.log(`❌ Endpoint ${endpoint} failed:`, {
					status: error.response?.status,
					statusText: error.response?.statusText,
					data: error.response?.data
				});
				
				// If this is the last endpoint and it's not a 404, throw the error
				if (endpoint === endpointsToTry[endpointsToTry.length - 1] || 
					(error.response?.status && error.response.status !== 404)) {
					throw error;
				}
			}
		}
		
		// If we get here, all endpoints failed
		console.error('❌ All receipt endpoints and parameter variations failed');
		
		throw new Error('Receipt listing failed');
	}

	static async getReceiptById(id) {
		console.log('🚀 ReceiptService.getReceiptById - Calling real backend:', id);
		
		// Try multiple endpoint variations
		const endpointsToTry = [
			`/api/receipts/${id}`,      // Full path
			`/receipts/${id}`,          // Simple path
			`/user/receipts/${id}`,     // Alternative structure
		];
		
		for (const endpoint of endpointsToTry) {
			try {
				console.log(`🔄 Trying receipt by ID endpoint: ${endpoint}`);
				const response = await apiClient.get(endpoint);
				console.log(`✅ Receipt by ID fetched successfully with endpoint: ${endpoint}`);
				return response;
			} catch (error) {
				if (error.response?.status === 404) {
					console.log(`❌ Endpoint ${endpoint} returned 404, trying next...`);
					continue;
				}
				throw error;
			}
		}
		
		throw new Error('All receipt by ID endpoints failed');
	}

	static async updateReceipt(id, updates) {
		console.log('🚀 ReceiptService.updateReceipt - Calling real backend:', id, updates);
		try {
			const response = await apiClient.patch(`/receipts/${id}`, updates);
			console.log('✅ ReceiptService.updateReceipt - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ ReceiptService.updateReceipt - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async deleteReceipt(id) {
		console.log('🚀 ReceiptService.deleteReceipt - Calling real backend:', id);
		try {
			const response = await apiClient.delete(`/receipts/${id}`);
			console.log('✅ ReceiptService.deleteReceipt - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ ReceiptService.deleteReceipt - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// File Management
	static async getSignedUrl(id) {
		console.log('🚀 ReceiptService.getSignedUrl - Calling real backend:', id);
		const response = await apiClient.get(`/receipts/${id}/signed-url`);
		console.log('✅ ReceiptService.getSignedUrl - Response:', response.data);
		return response;
	}

	static async getSignedUrls(receiptIds) {
		console.log('🚀 ReceiptService.getSignedUrls - Calling real backend:', receiptIds);
		try {
			const response = await apiClient.post('/receipts/signed-urls', { receiptIds });
			console.log('✅ ReceiptService.getSignedUrls - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ ReceiptService.getSignedUrls - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// OCR and Data Extraction
	static async getOCRData(id) {
		console.log('🚀 ReceiptService.getOCRData - Calling real backend:', id);
		const response = await apiClient.get(`/receipts/${id}/ocr`);
		console.log('✅ ReceiptService.getOCRData - Response:', response.data);
		return response;
	}

	static async getStructuredExtract(id) {
		console.log('🚀 ReceiptService.getStructuredExtract - Calling real backend:', id);
		const response = await apiClient.get(`/receipts/${id}/extract`);
		console.log('✅ ReceiptService.getStructuredExtract - Response:', response.data);
		return response;
	}

	static async processOCR(id) {
		console.log('🚀 ReceiptService.processOCR - Calling real backend:', id);
		try {
			const response = await apiClient.post(`/receipts/${id}/process-ocr`);
			console.log('✅ ReceiptService.processOCR - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ ReceiptService.processOCR - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Search and Analytics
	static async searchReceipts(searchCriteria) {
		console.log('🚀 ReceiptService.searchReceipts - Calling real backend:', searchCriteria);
		try {
			const response = await apiClient.get('/receipts/search/content', { params: searchCriteria });
			console.log('✅ ReceiptService.searchReceipts - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ ReceiptService.searchReceipts - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async getReceiptAnalytics(params = {}) {
		const query = new URLSearchParams(params).toString();
		console.log('🚀 ReceiptService.getReceiptAnalytics - Calling real backend:', `/receipts/analytics/summary${query ? `?${query}` : ''}`);
		const response = await apiClient.get(`/receipts/analytics/summary${query ? `?${query}` : ''}`);
		console.log('✅ ReceiptService.getReceiptAnalytics - Response:', response.data);
		return response;
	}

	// Transaction Creation (legacy method for backward compatibility)
	static async createTransactionFromReceipt(id, data) {
		console.log('🚀 ReceiptService.createTransactionFromReceipt - Calling real backend:', id, data);
		try {
			const response = await apiClient.post(`/receipts/${id}/create-transaction`, data);
			console.log('✅ ReceiptService.createTransactionFromReceipt - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ ReceiptService.createTransactionFromReceipt - Error:', error.response?.data || error.message);
			throw error;
		}
	}
}


