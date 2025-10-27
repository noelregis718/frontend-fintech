import apiClient from './apiClient';
import requestQueue from '../../utils/requestQueue';
import cacheManager from '../../utils/cacheManager';

export class ReceiptService {
	/**
	 * Normalize API response to consistent format
	 * @param {Object} response - Raw API response
	 * @param {string} successMessage - Success message to return
	 * @returns {Object} Normalized response { success, data, message }
	 */
	static normalizeResponse(response, successMessage = 'Operation successful') {
		// Handle axios response wrapper
		const rawData = response?.data || response;
		
		// If already in normalized format, return as-is
		if (rawData && typeof rawData === 'object' && 'success' in rawData && 'data' in rawData) {
			return rawData;
		}
		
		// Normalize to consistent format
		return {
			success: true,
			data: rawData?.data || rawData,
			message: rawData?.message || successMessage
		};
	}

	/**
	 * Normalize API error to consistent format
	 * @param {Error} error - Error object
	 * @param {string} defaultMessage - Default error message
	 * @returns {Object} Normalized error { success: false, data: null, message }
	 */
	static normalizeError(error, defaultMessage = 'Operation failed') {
		return {
			success: false,
			data: null,
			message: error?.response?.data?.message || error?.response?.data?.error || error?.message || defaultMessage
		};
	}

	// Development helper: Set token manually for testing
	static setTestToken(token) {
		if (token) {
			localStorage.setItem('ankfin_token', token);
			console.log('🔧 Test token set manually:', token.substring(0, 20) + '...');
		}
	}
	
	// Development helper: Debug token status
	static debugTokenStatus() {
		console.log('🔍 Token Debug Status:', {
			ankfin_token_localStorage: localStorage.getItem('ankfin_token') ? 'Found' : 'Not found',
			ankfin_token_sessionStorage: sessionStorage.getItem('ankfin_token') ? 'Found' : 'Not found',
			all_localStorage_keys: Object.keys(localStorage),
			all_sessionStorage_keys: Object.keys(sessionStorage)
		});
	}
	
	// Basic CRUD operations - Updated to match Swagger API endpoints
	static async uploadReceipt(file, metadata = {}) {
		console.log('🚀 ReceiptService.uploadReceipt - Uploading receipt image to POST /api/receipts/upload:', file.name);
		
		// Extract user ID from token if available
		let userId = null;
		try {
			const token = localStorage.getItem('ankfin_token') || sessionStorage.getItem('ankfin_token');
			if (token) {
				const payload = JSON.parse(atob(token.split('.')[1]));
				userId = payload.userId || payload.user_id || payload.sub;
			}
		} catch (error) {
			console.log('⚠️ Could not extract userId from token for upload:', error.message);
		}
		
		// Create FormData for file upload as per the documented endpoint
		const formData = new FormData();
		formData.append('file', file);
		
		// Add comprehensive metadata fields that match the Receipt schema
		// Based on the schema: id, userId, imageUrl, thumbnailUrl, fileSize, mimeType, 
		// vendorName, amount, taxAmount, tipAmount, date, processingStatus, currency, createdAt, updatedAt
		
		// User identification
		if (userId) {
			formData.append('userId', userId);
			formData.append('user_id', userId);
			formData.append('user', userId);
		}
		
		// Receipt data
		if (metadata.vendorName) formData.append('vendorName', metadata.vendorName);
		if (metadata.amount) formData.append('amount', metadata.amount);
		if (metadata.taxAmount) formData.append('taxAmount', metadata.taxAmount);
		if (metadata.tipAmount) formData.append('tipAmount', metadata.tipAmount);
		if (metadata.date) formData.append('date', metadata.date);
		if (metadata.currency) formData.append('currency', metadata.currency || 'USD');
		if (metadata.mimeType) formData.append('mimeType', metadata.mimeType || file.type);
		
		// File information
		if (file.size) formData.append('fileSize', file.size.toString());
		if (file.name) formData.append('fileName', file.name);
		if (file.type) formData.append('mimeType', file.type);
		
		// Additional metadata
		formData.append('processingStatus', 'pending');
		formData.append('format', 'json');
		formData.append('version', 'v1');
		formData.append('source', 'web_upload');
		formData.append('timestamp', new Date().toISOString());
		
		// Add any additional metadata
		Object.keys(metadata).forEach(key => {
			if (!formData.has(key)) {
				formData.append(key, metadata[key]);
			}
		});
		
		try {
			// Use the documented POST /api/receipts/upload endpoint with minimal headers
			const response = await apiClient.post('/receipts/upload', formData, {
				headers: {
					'Content-Type': 'multipart/form-data',
					'Accept': 'application/json'
				},
			});
			console.log('✅ Receipt uploaded successfully:', response.data);
			
			// Invalidate receipts cache after upload
			this.invalidateReceiptsCache();
			
			return this.normalizeResponse(response, 'Receipt uploaded successfully');
		} catch (error) {
			console.error('❌ ReceiptService.uploadReceipt - Error:', error.response?.data || error.message);
			return this.normalizeError(error, 'Failed to upload receipt');
		}
	}

	static async getReceipts(params = {}) {
		console.log('🚀 ReceiptService.getReceipts - Starting with params:', params);
		
		// Check authentication token
		const token = localStorage.getItem('ankfin_token') || sessionStorage.getItem('ankfin_token');
		if (!token) {
			console.warn('⚠️ No authentication token found');
			return { data: [] }; // Return empty data instead of failing
		}
		console.log('🔐 Authentication token found:', token.substring(0, 20) + '...');
		
		// Build query parameters (align with Swagger: limit, offset, merchant, category, startDate, endDate)
		const queryParams = new URLSearchParams();
		if (params.limit != null) queryParams.append('limit', params.limit);
		// Support both page and offset; if page provided, compute offset assuming 1-based page
		if (params.offset != null) {
			queryParams.append('offset', params.offset);
		} else if (params.page != null && params.limit != null) {
			const computedOffset = Math.max(0, (Number(params.page) - 1) * Number(params.limit));
			queryParams.append('offset', computedOffset);
		}
		// Optional status for internal filtering
		if (params.status) queryParams.append('status', params.status);
		if (params.merchant) queryParams.append('merchant', params.merchant);
		if (params.category) queryParams.append('category', params.category);
		if (params.startDate) queryParams.append('startDate', params.startDate);
		if (params.endDate) queryParams.append('endDate', params.endDate);
		
		const queryString = queryParams.toString();
		const endpoint = queryString ? `/receipts?${queryString}` : '/receipts';
        const cacheKey = `receipts_${queryString || 'default'}`;
        
        // Note: Disable cache for receipts list to avoid stale empty results
        // If you want caching, ensure backend returns non-empty lists consistently
		
		console.log('🔍 Trying endpoint:', endpoint);
		
		// Create request function
		const requestFn = async () => {
			try {
				console.log(`🔄 GET ${endpoint}`);
				const response = await apiClient.get(endpoint);
				console.log('✅ Receipts fetched successfully:', response.data);
				
				// Normalize to { success, data: { receipts, pagination } } for consumers
				let normalized = response.data;
				if (!normalized || typeof normalized !== 'object') {
					normalized = { success: true, data: { receipts: [], pagination: { page: 1, limit: Number(params?.limit) || 10, total: 0, pages: 1 } } };
				} else if (!('success' in normalized) || !normalized.data || !normalized.data.receipts) {
					// Attempt to map common shapes
					const receipts = Array.isArray(normalized.receipts) ? normalized.receipts
						: Array.isArray(normalized.data) ? normalized.data
						: Array.isArray(normalized.results) ? normalized.results
						: Array.isArray(normalized.items) ? normalized.items
						: [];
					const limit = Number(params?.limit) || 10;
					const total = typeof normalized.total === 'number' ? normalized.total : receipts.length;
					const page = Number(params?.page) || 1;
					const pages = Math.max(1, Math.ceil(total / limit));
					normalized = { success: true, data: { receipts, pagination: { page, limit, total, pages } } };
				}
				
				// Do not cache empty lists to prevent sticky "No receipts" state
                // Optionally cache only when receipts exist
                if (Array.isArray(normalized?.data?.receipts) && normalized.data.receipts.length > 0) {
                    cacheManager.set(cacheKey, normalized, 5 * 60 * 1000); // cache for 5 minutes when non-empty
                }
				return this.normalizeResponse({ data: normalized }, 'Receipts fetched successfully');
			} catch (error) {
				console.log(`❌ Request failed:`, error.response?.status, error.response?.data || error.message);
				
				// If 404, the endpoint might not exist
				if (error.response?.status === 404) {
					console.log('❌ Receipts endpoint not found (404)');
				}
				// If 401, authentication issue
				else if (error.response?.status === 401) {
					console.log('❌ Authentication failed (401)');
				}
				// If 429, rate limited
				else if (error.response?.status === 429) {
					console.log('❌ Rate limited (429)');
				}
				
				// Return empty data instead of throwing error
				return { data: [] };
			}
		};
		
        // Make request directly (avoid requestQueue to prevent timeouts here)
        // Receipts list is lightweight and safe to call directly
        return requestFn();
	}

	// Update receipt data
	static async updateReceipt(receiptId, updateData) {
		console.log('🚀 ReceiptService.updateReceipt - Updating receipt:', receiptId, updateData);
		
		// Check authentication token
		const token = localStorage.getItem('ankfin_token') || sessionStorage.getItem('ankfin_token');
		if (!token) {
			console.warn('⚠️ No authentication token found');
			throw new Error('Authentication required');
		}
		
		try {
			// Primary attempt: PUT /receipts/:id
			const response = await apiClient.put(`/receipts/${receiptId}`, updateData, {
				headers: {
					'Content-Type': 'application/json',
					'Accept': 'application/json'
				}
			});
			console.log('✅ Receipt updated successfully (PUT):', response.data);
			this.invalidateReceiptsCache();
			return response.data;
		} catch (error) {
			// Fallback attempt: PATCH if PUT is not supported (404/405)
			const status = error.response?.status;
			if (status === 404 || status === 405) {
				try {
					const patchResp = await apiClient.patch(`/receipts/${receiptId}`, updateData, {
						headers: {
							'Content-Type': 'application/json',
							'Accept': 'application/json'
						}
					});
					console.log('✅ Receipt updated successfully (PATCH fallback):', patchResp.data);
					this.invalidateReceiptsCache();
					return patchResp.data;
				} catch (patchErr) {
					console.error('❌ ReceiptService.updateReceipt - PATCH fallback failed:', patchErr.response?.data || patchErr.message);
					throw patchErr;
				}
			}
			console.error('❌ ReceiptService.updateReceipt - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Note: Using the documented endpoints:
	// 1. GET /api/receipts - List receipts
	// 2. POST /api/receipts/upload - Upload receipt image
	// 3. PUT /api/receipts/:id - Update receipt data

	// Cache Management
	static invalidateReceiptsCache() {
		console.log('🗑️ Invalidating receipts cache');
		// Clear all receipts-related cache entries
		const keys = Object.keys(localStorage);
		keys.forEach(key => {
			if (key.includes('ankfin_cache_receipts')) {
				localStorage.removeItem(key);
			}
		});
	}

	// Get receipt by ID for polling OCR status
	static async getReceiptById(receiptId) {
		console.log('🚀 ReceiptService.getReceiptById - Fetching receipt:', receiptId);
		
		// Check authentication token
		const token = localStorage.getItem('ankfin_token') || sessionStorage.getItem('ankfin_token');
		if (!token) {
			console.warn('⚠️ No authentication token found');
			return null;
		}
		
		try {
			const response = await apiClient.get(`/receipts/${receiptId}`);
			console.log('✅ Receipt fetched successfully:', response.data);
			return response.data;
		} catch (error) {
			console.log(`❌ Failed to fetch receipt:`, error.response?.status, error.response?.data || error.message);
			return null;
		}
	}

	static getCacheStats() {
		return cacheManager.getStats();
	}

	static clearAllCache() {
		cacheManager.clear();
	}

	// Delete receipt
	static async deleteReceipt(receiptId) {
		console.log('🚀 ReceiptService.deleteReceipt - Deleting receipt:', receiptId);
		
		// Check authentication token
		const token = localStorage.getItem('ankfin_token') || sessionStorage.getItem('ankfin_token');
		if (!token) {
			console.warn('⚠️ No authentication token found');
			throw new Error('Authentication required');
		}
		
		try {
			const response = await apiClient.delete(`/receipts/${receiptId}`);
			console.log('✅ Receipt deleted successfully:', response.data);
			
			// Invalidate receipts cache after deletion
			this.invalidateReceiptsCache();
			
			return response.data;
		} catch (error) {
			console.error('❌ ReceiptService.deleteReceipt - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Update receipt metadata (PATCH)
	static async patchReceipt(receiptId, patchData) {
		console.log('🚀 ReceiptService.patchReceipt - Patching receipt:', receiptId, patchData);
		
		// Check authentication token
		const token = localStorage.getItem('ankfin_token') || sessionStorage.getItem('ankfin_token');
		if (!token) {
			console.warn('⚠️ No authentication token found');
			throw new Error('Authentication required');
		}
		
		try {
			const response = await apiClient.patch(`/receipts/${receiptId}`, patchData, {
				headers: {
					'Content-Type': 'application/json',
					'Accept': 'application/json'
				}
			});
			console.log('✅ Receipt patched successfully:', response.data);
			
			// Invalidate receipts cache after patch
			this.invalidateReceiptsCache();
			
			return response.data;
		} catch (error) {
			console.error('❌ ReceiptService.patchReceipt - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Get signed URL for receipt image
	static async getReceiptSignedUrl(receiptId) {
		console.log('🚀 ReceiptService.getReceiptSignedUrl - Getting signed URL for receipt:', receiptId);
		
		// Check authentication token
		const token = localStorage.getItem('ankfin_token') || sessionStorage.getItem('ankfin_token');
		if (!token) {
			console.warn('⚠️ No authentication token found');
			throw new Error('Authentication required');
		}
		
		try {
			const response = await apiClient.get(`/receipts/${receiptId}/signed-url`);
			console.log('✅ Receipt signed URL fetched successfully:', response.data);
			return response.data;
		} catch (error) {
			console.error('❌ ReceiptService.getReceiptSignedUrl - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Get signed URLs for multiple receipts
	static async getReceiptsSignedUrls(receiptIds) {
		console.log('🚀 ReceiptService.getReceiptsSignedUrls - Getting signed URLs for receipts:', receiptIds);
		
		// Check authentication token
		const token = localStorage.getItem('ankfin_token') || sessionStorage.getItem('ankfin_token');
		if (!token) {
			console.warn('⚠️ No authentication token found');
			throw new Error('Authentication required');
		}
		
		try {
			const response = await apiClient.post('/receipts/signed-urls', {
				receiptIds: receiptIds
			}, {
				headers: {
					'Content-Type': 'application/json',
					'Accept': 'application/json'
				}
			});
			console.log('✅ Receipts signed URLs fetched successfully:', response.data);
			return response.data;
		} catch (error) {
			console.error('❌ ReceiptService.getReceiptsSignedUrls - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Get OCR data for receipt
	static async getReceiptOcr(receiptId) {
		console.log('🚀 ReceiptService.getReceiptOcr - Getting OCR data for receipt:', receiptId);
		
		// Check authentication token
		const token = localStorage.getItem('ankfin_token') || sessionStorage.getItem('ankfin_token');
		if (!token) {
			console.warn('⚠️ No authentication token found');
			throw new Error('Authentication required');
		}
		
		try {
			const response = await apiClient.get(`/receipts/${receiptId}/ocr`);
			console.log('✅ Receipt OCR data fetched successfully:', response.data);
			return response.data;
		} catch (error) {
			console.error('❌ ReceiptService.getReceiptOcr - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Get structured extract from receipt
	static async getReceiptExtract(receiptId) {
		console.log('🚀 ReceiptService.getReceiptExtract - Getting structured extract for receipt:', receiptId);
		
		// Check authentication token
		const token = localStorage.getItem('ankfin_token') || sessionStorage.getItem('ankfin_token');
		if (!token) {
			console.warn('⚠️ No authentication token found');
			throw new Error('Authentication required');
		}
		
		try {
			const response = await apiClient.get(`/receipts/${receiptId}/extract`);
			console.log('✅ Receipt structured extract fetched successfully:', response.data);
			return response.data;
		} catch (error) {
			console.error('❌ ReceiptService.getReceiptExtract - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Manually trigger OCR processing
	static async processReceiptOcr(receiptId) {
		console.log('🚀 ReceiptService.processReceiptOcr - Triggering OCR processing for receipt:', receiptId);
		
		// Check authentication token
		const token = localStorage.getItem('ankfin_token') || sessionStorage.getItem('ankfin_token');
		if (!token) {
			console.warn('⚠️ No authentication token found');
			throw new Error('Authentication required');
		}
		
		try {
			const response = await apiClient.post(`/receipts/${receiptId}/process-ocr`, {}, {
				headers: {
					'Content-Type': 'application/json',
					'Accept': 'application/json'
				}
			});
			console.log('✅ Receipt OCR processing triggered successfully:', response.data);
			
			// Invalidate receipts cache after OCR processing
			this.invalidateReceiptsCache();
			
			return response.data;
		} catch (error) {
			console.error('❌ ReceiptService.processReceiptOcr - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Search receipts by content
	static async searchReceiptsContent(searchParams = {}) {
		console.log('🚀 ReceiptService.searchReceiptsContent - Searching receipts by content:', searchParams);
		
		// Check authentication token
		const token = localStorage.getItem('ankfin_token') || sessionStorage.getItem('ankfin_token');
		if (!token) {
			console.warn('⚠️ No authentication token found');
			throw new Error('Authentication required');
		}
		
		// Build query parameters
		const queryParams = new URLSearchParams();
		if (searchParams.query) queryParams.append('query', searchParams.query);
		if (searchParams.limit) queryParams.append('limit', searchParams.limit);
		if (searchParams.offset) queryParams.append('offset', searchParams.offset);
		if (searchParams.startDate) queryParams.append('startDate', searchParams.startDate);
		if (searchParams.endDate) queryParams.append('endDate', searchParams.endDate);
		if (searchParams.vendorName) queryParams.append('vendorName', searchParams.vendorName);
		if (searchParams.minAmount) queryParams.append('minAmount', searchParams.minAmount);
		if (searchParams.maxAmount) queryParams.append('maxAmount', searchParams.maxAmount);
		
		const queryString = queryParams.toString();
		const endpoint = `/receipts/search/content${queryString ? `?${queryString}` : ''}`;
		
		try {
			const response = await apiClient.get(endpoint);
			console.log('✅ Receipts content search completed successfully:', response.data);
			return response.data;
		} catch (error) {
			console.error('❌ ReceiptService.searchReceiptsContent - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Get receipt analytics summary
	static async getReceiptsAnalytics() {
		console.log('🚀 ReceiptService.getReceiptsAnalytics - Getting receipt analytics summary');
		
		// Check authentication token
		const token = localStorage.getItem('ankfin_token') || sessionStorage.getItem('ankfin_token');
		if (!token) {
			console.warn('⚠️ No authentication token found');
			throw new Error('Authentication required');
		}
		
		try {
			const response = await apiClient.get('/receipts/analytics/summary');
			console.log('✅ Receipt analytics summary fetched successfully:', response.data);
			
			// Return the response in the expected format
			return {
				success: true,
				data: response.data.data || response.data,
				message: response.data.message || 'Receipt analytics generated successfully'
			};
		} catch (error) {
			console.error('❌ ReceiptService.getReceiptsAnalytics - Error:', error.response?.data || error.message);
			
			return {
				success: false,
				data: null,
				message: error.response?.data?.message || error.message || 'Failed to fetch receipt analytics'
			};
		}
	}

	// Search receipts by vendor name
	static async searchReceipts(searchParams = {}) {
		console.log('🚀 ReceiptService.searchReceipts - Searching receipts by vendor name:', searchParams);
		
		// Check authentication token
		const token = localStorage.getItem('ankfin_token') || sessionStorage.getItem('ankfin_token');
		if (!token) {
			console.warn('⚠️ No authentication token found');
			throw new Error('Authentication required');
		}
		
		// Build query parameters - use the existing receipts endpoint with vendor filter
		const queryParams = new URLSearchParams();
		if (searchParams.vendorName) queryParams.append('merchant', searchParams.vendorName);
		if (searchParams.limit) queryParams.append('limit', searchParams.limit);
		if (searchParams.offset) queryParams.append('offset', searchParams.offset);
		if (searchParams.startDate) queryParams.append('startDate', searchParams.startDate);
		if (searchParams.endDate) queryParams.append('endDate', searchParams.endDate);
		
		const queryString = queryParams.toString();
		const endpoint = `/receipts${queryString ? `?${queryString}` : ''}`;
		
		try {
			const response = await apiClient.get(endpoint);
			console.log('✅ Receipts search completed successfully:', response.data);
			
			// Filter results by vendor name on the client side if needed
			let receipts = response.data.data?.receipts || response.data.receipts || response.data || [];
			
			// If we have a vendor name filter, apply it client-side
			if (searchParams.vendorName && Array.isArray(receipts)) {
				const vendorName = searchParams.vendorName.toLowerCase();
				receipts = receipts.filter(receipt => 
					receipt.vendorName && receipt.vendorName.toLowerCase().includes(vendorName)
				);
			}
			
			// Return the response in the expected format
			return {
				success: true,
				data: receipts,
				message: `Found ${receipts.length} receipts matching "${searchParams.vendorName || 'search criteria'}"`
			};
		} catch (error) {
			console.error('❌ ReceiptService.searchReceipts - Error:', error.response?.data || error.message);
			
			return {
				success: false,
				data: [],
				message: error.response?.data?.message || error.message || 'Failed to search receipts'
			};
		}
	}
}


