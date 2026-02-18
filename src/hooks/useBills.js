import React from 'react';
import { useApi } from './useApi';
import { useState, useCallback } from 'react';
import { BillService } from '../services/api/billService';

export function useBills(initialParams = {}, isAuthenticated = false) {
	const [params, setParams] = useState({ ...initialParams });
	
	const { data, loading, error, execute } = useApi(
		async () => {
			console.log('🔄 useBills - Fetching bills with params:', params);
			const response = await BillService.getBills(params);
			console.log('✅ useBills - Received response:', response);
			
			// Handle the new response format with pagination
			if (response.data && response.data.success) {
				return {
					bills: response.data.data.bills || [],
					pagination: response.data.data.pagination || {}
				};
			}
			
			return response;
		},
		[params, isAuthenticated],
		{ 
			immediate: isAuthenticated, 
			cacheKey: `bills:${JSON.stringify(params)}`, 
			cacheTtlMs: 60_000
		}
	);

	// Transform backend data to match frontend expectations
	const transformBill = useCallback((bill) => {
		// Normalize backend bill (per Swagger) to our UI fields
		const backendId = bill.id || bill.bill_id || bill._id;
		console.log('🔄 transformBill - Processing bill:', backendId, 'Status from API:', bill.status);

		const transformedBill = {
			// Ensure we always have the real backend identifier that works with /bills/:id
			id: backendId,
			backendId,
			isPersisted: true, // Mark as persisted since it came from the backend
			accountId: bill.accountId || bill.account_id || bill.plaidAccountId || bill.plaid_account_id || bill.paymentHistory?.accountId || null,
			paymentAccountId: bill.paymentAccountId || bill.payment_account_id || null,
			paymentHistory: bill.paymentHistory || null,
			autopayAccount: bill.autopayAccount || null,
			userId: bill.userId,
			name: bill.name,
			vendor: bill.vendor || bill.merchant,
			vendorLogoUrl: bill.vendorLogoUrl,
			amount: typeof bill.amount === 'string' ? parseFloat(bill.amount) : bill.amount,
			dueDate: bill.dueDate || bill.due_date,
			category: bill.category || 'utilities',
			frequency: bill.frequency || bill.recurringFrequency || 'monthly',
			autopayEnabled: bill.autopayEnabled ?? false,
			status: bill.status || 'pending',
			lastPaidDate: bill.lastPaidDate || bill.last_paid_date || null,
			lastPaidAmount: bill.lastPaidAmount || bill.last_paid_amount || null,
			notificationDaysBefore: bill.notificationDaysBefore || bill.notification_days_before || bill.notifications_days_before || null,
			lateFeeAmount: bill.lateFeeAmount || bill.late_fee_amount || null,
			notes: bill.notes || null,
			createdAt: bill.createdAt || bill.created_at,
			updatedAt: bill.updatedAt || bill.updated_at,
			nextDueDate: bill.nextDueDate || bill.next_due_date || bill.dueDate || bill.due_date
		};

		console.log('✅ transformBill - Transformed bill:', transformedBill.id, 'Final status:', transformedBill.status);
		return transformedBill;
	}, []);

	const createBill = useCallback(async (billData, userId = null) => {
		console.log('🔄 useBills - Creating bill with frontend data:', billData);
		
		// Prepare data - backend expects exactly these fields:
		// { name, vendor, amount, dueDate, category, frequency, isRecurring }
		// Format dueDate properly
		let dueDate = billData.dueDate || billData.nextDueDate || '';
		if (dueDate) {
			// Convert to ISO string if it's a Date object or string
			if (dueDate instanceof Date) {
				dueDate = dueDate.toISOString();
			} else if (typeof dueDate === 'string') {
				// Ensure it's a valid ISO string
				const date = new Date(dueDate);
				if (!isNaN(date.getTime())) {
					dueDate = date.toISOString();
				}
			}
		}

		const backendData = {
			name: billData.name?.trim() || '',
			vendor: billData.vendor?.trim() || '',
			amount: typeof billData.amount === 'number' ? billData.amount : parseFloat(billData.amount) || 0,
			dueDate: dueDate,
			category: billData.category?.trim() || 'Utilities',
			frequency: billData.frequency || 'monthly',
			isRecurring: billData.isRecurring !== undefined ? billData.isRecurring : true
		};
		
		// Remove empty strings, undefined, and null values
		Object.keys(backendData).forEach(key => {
			if (backendData[key] === '' || backendData[key] === undefined || backendData[key] === null) {
				delete backendData[key];
			}
		});
		
		console.log('🔄 useBills - Prepared backend data:', backendData);
		
		// Validate required fields
		if (!backendData.name || !backendData.vendor || !backendData.dueDate) {
			throw new Error('Missing required fields: name, vendor, and dueDate are required');
		}
		
		if (backendData.amount <= 0) {
			throw new Error('Amount must be greater than 0');
		}
		
		console.log('🔄 useBills - Sending to BillService:', backendData);
		await BillService.createBill(backendData);
		await execute();
	}, [execute]);

	const updateBill = useCallback(async (id, updates) => {
		console.log('🔄 useBills - Updating bill:', id, updates);
		await BillService.updateBill(id, updates);
		await execute();
	}, [execute]);

	const deleteBill = useCallback(async (id) => {
		console.log('🔄 useBills - Deleting bill:', id);
		await BillService.deleteBill(id);
		await execute();
	}, [execute]);

	const markBillAsPaid = useCallback(async (id, paymentData = {}) => {
		console.log('🔄 useBills - Marking bill as paid:', id, paymentData);
		const response = await BillService.markBillAsPaid(id, paymentData);
		console.log('✅ useBills - Mark bill as paid response:', response.data);
		await execute();
		console.log('✅ useBills - Data refreshed after marking as paid');
	}, [execute]);

	// Transform all bills - handle different response structures safely
	const transformedBills = React.useMemo(() => {
		// Handle different possible response structures
		let billsArray = [];
		
		if (data) {
			// Handle new response format with pagination
			if (data.bills && Array.isArray(data.bills)) {
				billsArray = data.bills;
			}
			// If data is already an array
			else if (Array.isArray(data)) {
				billsArray = data;
			}
			// If data has a data property that's an array
			else if (data.data && Array.isArray(data.data)) {
				billsArray = data.data;
			}
			// If data has a results property that's an array
			else if (data.results && Array.isArray(data.results)) {
				billsArray = data.results;
			}
		}
		
		// Ensure we have an array before mapping
		if (!Array.isArray(billsArray)) {
			console.warn('⚠️ useBills: Expected array but got:', typeof billsArray, billsArray);
			billsArray = [];
		}
		
		return billsArray.map(transformBill);
	}, [data, transformBill]);

	// Extract pagination data
	const pagination = React.useMemo(() => {
		if (data && data.pagination) {
			return data.pagination;
		}
		return {};
	}, [data]);

	const detectBills = useCallback(async (params = {}) => {
		console.log('🔄 useBills.detectBills - Calling BillService with params:', params);
		try {
			const response = await BillService.detectBills(params);
			console.log('✅ useBills.detectBills - Response:', response);
			return response;
		} catch (error) {
			console.error('❌ useBills.detectBills - Error:', error);
			throw error;
		}
	}, []);

	const getBillById = useCallback(async (id) => {
		console.log('🔄 useBills.getBillById - Calling BillService with id:', id);
		try {
			const response = await BillService.getBillById(id);
			console.log('✅ useBills.getBillById - Response:', response);
			return response;
		} catch (error) {
			console.error('❌ useBills.getBillById - Error:', error);
			throw error;
		}
	}, []);

	const processAutopay = useCallback(async (params = {}) => {
		console.log('🔄 useBills.processAutopay - Calling BillService with params:', params);
		try {
			const response = await BillService.processAutopay(params);
			console.log('✅ useBills.processAutopay - Response:', response);
			return response;
		} catch (error) {
			console.error('❌ useBills.processAutopay - Error:', error);
			throw error;
		}
	}, []);

	return {
		bills: transformedBills,
		pagination,
		loading,
		error,
		setParams,
		createBill,
		updateBill,
		deleteBill,
		markBillAsPaid,
		detectBills,
		getBillById,
		processAutopay,
		refetch: execute,
	};
}



