import apiClient from './apiClient';
import { transformToBackend } from '../../utils/fieldMapping';

export class BillService {
	// Basic CRUD operations
	static async getBills(params = {}) {
		// Ensure params is always an object
		const safeParams = params && typeof params === 'object' ? params : {};

		// Clean up parameters - remove undefined, null, empty strings
		const cleanParams = {};
		Object.keys(safeParams).forEach(key => {
			const value = safeParams[key];
			// Only include non-empty values
			if (value !== undefined && value !== null && value !== '') {
				// Convert to string for URLSearchParams
				cleanParams[key] = String(value);
			}
		});

		// Manually construct the URL to prevent any axios malformation
		let url = '/bills';
		if (Object.keys(cleanParams).length > 0) {
			const query = new URLSearchParams(cleanParams).toString();
			url = `/bills?${query}`;
		}

		console.log('🚀 BillService.getBills - URL:', url);
		console.log('🚀 BillService.getBills - Params:', cleanParams);
		console.log('🚀 BillService.getBills - Fetching bills...');

		try {
			// Use the manually constructed URL without any config object
			const response = await apiClient.get(url);
			console.log('✅ BillService.getBills - Success:', response.data);
			return response;
		} catch (error) {
			console.error('❌ BillService.getBills - Error:', error);
			console.error('❌ BillService.getBills - Error response:', error.response?.data);
			console.error('❌ BillService.getBills - Request URL:', url);
			throw error;
		}
	}

	static async getBillById(id) {
		console.log('🚀 BillService.getBillById - Calling real backend:', id);
		const response = await apiClient.get(`/bills/${id}`);
		console.log('✅ BillService.getBillById - Response:', response.data);
		return response;
	}

	static async createBill(billData) {
		console.log('🚀 BillService.createBill - Calling real backend:', billData);
		try {
			// Backend expects exactly these fields: { name, vendor, amount, dueDate, category, frequency, isRecurring }
			// Format dueDate to ISO string if it's a Date object or string
			let formattedDueDate = billData.dueDate;
			if (formattedDueDate) {
				// If it's already an ISO string, use it; otherwise convert
				if (typeof formattedDueDate === 'string') {
					// Ensure it's a valid ISO string
					const date = new Date(formattedDueDate);
					if (!isNaN(date.getTime())) {
						formattedDueDate = date.toISOString();
					}
				} else if (formattedDueDate instanceof Date) {
					formattedDueDate = formattedDueDate.toISOString();
				}
			}

			const cleanedData = {
				name: billData.name?.trim() || '',
				vendor: billData.vendor?.trim() || '',
				amount: typeof billData.amount === 'number' ? billData.amount : parseFloat(billData.amount) || 0,
				dueDate: formattedDueDate,
				category: billData.category?.trim() || 'Utilities',
				frequency: billData.frequency || 'monthly',
				isRecurring: billData.isRecurring !== undefined ? billData.isRecurring : true
			};

			// Remove any undefined, null, or empty string values
			Object.keys(cleanedData).forEach(key => {
				if (cleanedData[key] === undefined || cleanedData[key] === null || cleanedData[key] === '') {
					delete cleanedData[key];
				}
			});

			// Ensure all required fields are present
			if (!cleanedData.name || !cleanedData.vendor || !cleanedData.dueDate) {
				throw new Error('Missing required fields: name, vendor, and dueDate are required');
			}

			if (cleanedData.amount <= 0) {
				throw new Error('Amount must be greater than 0');
			}

			console.log('🚀 BillService.createBill - Sending data:', cleanedData);

			// Send with explicit headers
			const response = await apiClient.post('/bills', cleanedData, {
				headers: {
					'Content-Type': 'application/json',
					'Accept': 'application/json'
				}
			});
			console.log('✅ BillService.createBill - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ BillService.createBill - Full Error Object:', error);
			console.error('❌ BillService.createBill - Error Response:', error.response);
			console.error('❌ BillService.createBill - Error Data:', error.response?.data);
			console.error('❌ BillService.createBill - Error Status:', error.response?.status);
			console.error('❌ BillService.createBill - Error Headers:', error.response?.headers);

			// Log the detailed error data to see what the backend is rejecting
			if (error.response?.data) {
				console.error('❌ Backend Error Details:', JSON.stringify(error.response.data, null, 2));
			}

			throw error;
		}
	}

	static async updateBill(id, updates) {
		console.log('🚀 BillService.updateBill - Calling real backend:', id, updates);
		try {
			// Backend expects exactly these fields: { name, amount, category, frequency, nextDueDate }
			// Format nextDueDate to ISO string if it's a Date object or string
			let formattedNextDueDate = updates.nextDueDate || updates.dueDate;
			if (formattedNextDueDate) {
				// If it's already an ISO string, use it; otherwise convert
				if (typeof formattedNextDueDate === 'string') {
					// Ensure it's a valid ISO string
					const date = new Date(formattedNextDueDate);
					if (!isNaN(date.getTime())) {
						formattedNextDueDate = date.toISOString();
					}
				} else if (formattedNextDueDate instanceof Date) {
					formattedNextDueDate = formattedNextDueDate.toISOString();
				}
			}

			// Build request body matching API spec: { name, amount, category, frequency, nextDueDate }
			const requestBody = {};

			if (updates.name !== undefined) {
				requestBody.name = updates.name.trim();
			}

			if (updates.amount !== undefined) {
				requestBody.amount = typeof updates.amount === 'number' ? updates.amount : parseFloat(updates.amount) || 0;
			}

			if (updates.category !== undefined) {
				requestBody.category = updates.category.trim();
			}

			if (updates.frequency !== undefined) {
				requestBody.frequency = updates.frequency;
			}

			if (formattedNextDueDate) {
				requestBody.nextDueDate = formattedNextDueDate;
			}

			// Remove any undefined, null, or empty string values
			Object.keys(requestBody).forEach(key => {
				if (requestBody[key] === undefined || requestBody[key] === null || requestBody[key] === '') {
					delete requestBody[key];
				}
			});

			console.log('🚀 BillService.updateBill - Request body:', requestBody);

			const response = await apiClient.put(`/bills/${id}`, requestBody, {
				headers: {
					'Content-Type': 'application/json',
					'Accept': 'application/json'
				}
			});
			console.log('✅ BillService.updateBill - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ BillService.updateBill - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async deleteBill(id) {
		console.log('🚀 BillService.deleteBill - Calling real backend:', id);
		try {
			const response = await apiClient.delete(`/bills/${id}`);
			console.log('✅ BillService.deleteBill - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ BillService.deleteBill - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Bill Management
	static async markBillAsPaid(id, paymentData = {}) {
		console.log('🚀 BillService.markBillAsPaid - Calling real backend:', id, paymentData);
		try {
			const response = await apiClient.post(`/bills/${id}/mark-paid`, paymentData);
			console.log('✅ BillService.markBillAsPaid - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ BillService.markBillAsPaid - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Payment History and Information
	static async getBillPaymentHistory(id) {
		console.log('🚀 BillService.getBillPaymentHistory - Calling real backend:', id);
		try {
			const response = await apiClient.get(`/bills/${id}/payments`);
			console.log('✅ BillService.getBillPaymentHistory - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ BillService.getBillPaymentHistory - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async getBillPaymentMethods(id) {
		console.log('🚀 BillService.getBillPaymentMethods - Calling real backend:', id);
		try {
			const response = await apiClient.get(`/bills/${id}/payment-methods`);
			console.log('✅ BillService.getBillPaymentMethods - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ BillService.getBillPaymentMethods - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async getBillPaymentStatus(id) {
		console.log('🚀 BillService.getBillPaymentStatus - Calling real backend:', id);
		try {
			const response = await apiClient.get(`/bills/${id}/payment-status`);
			console.log('✅ BillService.getBillPaymentStatus - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ BillService.getBillPaymentStatus - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Analytics and Summary
	static async getBillsSummary(params = {}) {
		const query = new URLSearchParams(params).toString();
		console.log('🚀 BillService.getBillsSummary - Calling real backend:', `/bills/summary${query ? `?${query}` : ''}`);
		const response = await apiClient.get(`/bills/summary${query ? `?${query}` : ''}`);
		console.log('✅ BillService.getBillsSummary - Response:', response.data);
		return response;
	}

	static async getUpcomingBills(params = {}) {
		// Ensure days parameter is properly formatted
		const cleanParams = {};
		if (params.days) {
			cleanParams.days = parseInt(params.days) || 30;
		}

		const query = new URLSearchParams(cleanParams).toString();
		const url = `/bills/upcoming${query ? `?${query}` : ''}`;

		console.log('🚀 BillService.getUpcomingBills - Calling real backend:', url);
		console.log('🚀 BillService.getUpcomingBills - Params:', cleanParams);

		const response = await apiClient.get(url);
		console.log('✅ BillService.getUpcomingBills - Response:', response.data);
		return response;
	}

	static async getBillAnalytics(params = {}) {
		const query = new URLSearchParams(params).toString();
		console.log('🚀 BillService.getBillAnalytics - Calling real backend:', `/bills/analytics${query ? `?${query}` : ''}`);
		const response = await apiClient.get(`/bills/analytics${query ? `?${query}` : ''}`);
		console.log('✅ BillService.getBillAnalytics - Response:', response.data);
		return response;
	}

	static async getBillPredictions(params = {}) {
		const query = new URLSearchParams(params).toString();
		console.log('🚀 BillService.getBillPredictions - Calling real backend:', `/bills/predictions${query ? `?${query}` : ''}`);
		const response = await apiClient.get(`/bills/predictions${query ? `?${query}` : ''}`);
		console.log('✅ BillService.getBillPredictions - Response:', response.data);
		return response;
	}

	// AI and Automation
	static async detectBills(params = {}) {
		console.log('🚀 BillService.detectBills - Calling real backend with params:', params);
		try {
			// Default parameters based on the API documentation
			const requestData = {
				lookbackMonths: parseInt(params.lookbackMonths) || 6,
				minOccurrences: parseInt(params.minOccurrences) || 2,
				confidenceThreshold: parseInt(params.confidenceThreshold) || 70
			};

			// Transform frontend data to backend format using mapping utility
			const backendData = transformToBackend(requestData, 'bill', { priority: 'medium' });

			console.log('🚀 BillService.detectBills - Request body:', backendData);
			console.log('🚀 BillService.detectBills - Calling POST /bills/ai-detect');

			// Extended timeout for AI bill detection (processes multiple merchants with AI)
			const response = await apiClient.post('/bills/ai-detect', backendData, {
				headers: {
					'Content-Type': 'application/json',
					'Accept': 'application/json'
				},
				timeout: 120000 // 2 minutes for AI processing
			});

			console.log('✅ BillService.detectBills - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ BillService.detectBills - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async processAutopay(params = {}) {
		// Temporarily disabled; keep implementation commented for future use
		/*
		console.log('🚀 BillService.processAutopay - Calling real backend with params:', params);
		try {
			const requestBody = {
				dryRun: params.dryRun || false,
				maxAmount: params.maxAmount || 0
			};
			const response = await apiClient.post('/bills/autopay/process', requestBody);
			return response;
		} catch (error) {
			throw error;
		}
		*/
		throw new Error('processAutopay is temporarily disabled');
	}

	static async processLateFees() {
		console.log('🚀 BillService.processLateFees - Calling real backend');
		try {
			const response = await apiClient.post('/bills/late-fees/process');
			console.log('✅ BillService.processLateFees - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ BillService.processLateFees - Error:', error.response?.data || error.message);
			throw error;
		}
	}
}


