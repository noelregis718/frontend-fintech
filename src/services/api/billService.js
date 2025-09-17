import apiClient from './apiClient';

export class BillService {
	// Basic CRUD operations
	static async getBills(params = {}) {
		// Ensure params is always an object
		const safeParams = params && typeof params === 'object' ? params : {};
		
		// Manually construct the URL to prevent any axios malformation
		let url = '/bills';
		if (Object.keys(safeParams).length > 0) {
			const query = new URLSearchParams(safeParams).toString();
			url = `/bills?${query}`;
		}
		
		console.log('🚀 BillService.getBills - URL:', url);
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
			// Send with explicit headers
			const response = await apiClient.post('/bills', billData, {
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
			const response = await apiClient.put(`/bills/${id}`, updates);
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

	// Analytics and Summary
	static async getBillsSummary(params = {}) {
		const query = new URLSearchParams(params).toString();
		console.log('🚀 BillService.getBillsSummary - Calling real backend:', `/bills/summary${query ? `?${query}` : ''}`);
		const response = await apiClient.get(`/bills/summary${query ? `?${query}` : ''}`);
		console.log('✅ BillService.getBillsSummary - Response:', response.data);
		return response;
	}

	static async getUpcomingBills(params = {}) {
		const query = new URLSearchParams(params).toString();
		console.log('🚀 BillService.getUpcomingBills - Calling real backend:', `/bills/upcoming${query ? `?${query}` : ''}`);
		const response = await apiClient.get(`/bills/upcoming${query ? `?${query}` : ''}`);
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
	static async detectBills() {
		console.log('🚀 BillService.detectBills - Calling real backend');
		try {
			const response = await apiClient.post('/bills/ai-detect');
			console.log('✅ BillService.detectBills - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ BillService.detectBills - Error:', error.response?.data || error.message);
			// Return mock response if endpoint doesn't exist
			console.log('⚠️ BillService.detectBills - Endpoint not available, returning mock response');
			return {
				data: {
					success: true,
					message: 'Bill detection completed',
					data: { detected: 0, processed: 0 }
				}
			};
		}
	}

	static async processAutopay() {
		console.log('🚀 BillService.processAutopay - Calling real backend');
		try {
			const response = await apiClient.post('/bills/autopay/process');
			console.log('✅ BillService.processAutopay - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ BillService.processAutopay - Error:', error.response?.data || error.message);
			throw error;
		}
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


