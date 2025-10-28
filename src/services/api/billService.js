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
			if (value !== undefined && value !== null && value !== '') {
				cleanParams[key] = value;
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

		// Use the manually constructed URL without any config object
		const response = await apiClient.get(url);

		console.log('✅ BillService.getBills - Success:', response.data);
		return response;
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
			// Transform frontend data to backend format using mapping utility
			const backendData = transformToBackend(billData, 'bill', { priority: 'medium' });

			console.log('🚀 BillService.createBill - Transformed data:', backendData);

			// Send with explicit headers
			const response = await apiClient.post('/bills', backendData, {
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
			// Transform frontend data to backend format using mapping utility
			const backendData = transformToBackend(updates, 'bill', { priority: 'medium' });

			console.log('🚀 BillService.updateBill - Transformed data:', backendData);

			const response = await apiClient.put(`/bills/${id}`, backendData);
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

			const response = await apiClient.post('/bills/ai-detect', backendData, {
				headers: {
					'Content-Type': 'application/json',
					'Accept': 'application/json'
				}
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


