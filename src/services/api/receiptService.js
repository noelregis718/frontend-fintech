import apiClient from './apiClient';
import requestQueue from '../../utils/requestQueue';
import cacheManager from '../../utils/cacheManager';

export class ReceiptService {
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
			
			return response.data; // Return just the data, not the full axios response
		} catch (error) {
			console.error('❌ ReceiptService.uploadReceipt - Error:', error.response?.data || error.message);
			throw error;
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
		
		// Build query parameters
		const queryParams = new URLSearchParams();
		if (params.limit) queryParams.append('limit', params.limit);
		if (params.page) queryParams.append('page', params.page);
		if (params.status) queryParams.append('status', params.status);
		
		const queryString = queryParams.toString();
		const endpoint = queryString ? `/receipts?${queryString}` : '/receipts';
		const cacheKey = `receipts_${queryString || 'default'}`;
		
		// Check cache first
		const cachedData = cacheManager.get(cacheKey);
		if (cachedData) {
			console.log('📖 Returning cached receipts data');
			return { data: cachedData };
		}
		
		console.log('🔍 Trying endpoint:', endpoint);
		
		// Create request function
		const requestFn = async () => {
			try {
				console.log(`🔄 GET ${endpoint}`);
				const response = await apiClient.get(endpoint);
				console.log('✅ Receipts fetched successfully:', response.data);
				
				// Cache the successful response
				cacheManager.set(cacheKey, response.data, 30 * 60 * 1000);
				return response;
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
		
		// Queue the request to prevent rate limiting
		const requestId = `receipts_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
		return requestQueue.enqueue(requestFn, requestId, {
			maxRetries: 2,
			priority: 'normal'
		});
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
			const response = await apiClient.put(`/receipts/${receiptId}`, updateData, {
				headers: {
					'Content-Type': 'application/json',
					'Accept': 'application/json'
				}
			});
			console.log('✅ Receipt updated successfully:', response.data);
			
			// Invalidate receipts cache after update
			this.invalidateReceiptsCache();
			
			return response.data;
		} catch (error) {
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
}


