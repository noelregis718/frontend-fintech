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
		return {
			...bill,
			// Convert amount from string to number if needed
			amount: typeof bill.amount === 'string' ? parseFloat(bill.amount) : bill.amount,
			// Map dueDate to due_date for frontend compatibility
			due_date: bill.dueDate || bill.due_date,
			// Map other fields as needed
			vendor: bill.merchant || bill.vendor || bill.name,
			// Add any missing fields with defaults
			status: bill.status || 'upcoming',
			autopay_enabled: bill.autopayEnabled || bill.autopay_enabled || false,
			frequency: bill.recurringFrequency || bill.frequency || 'monthly',
			category: bill.category || 'utilities',
			notes: bill.notes || null,
			last_paid_date: bill.lastPaidDate || bill.last_paid_date || null,
			isRecurring: bill.isRecurring || false,
			recurringPattern: bill.recurringPattern || null
		};
	}, []);

	const createBill = useCallback(async (billData) => {
		console.log('🔄 useBills - Creating bill:', billData);
		// Transform frontend data to backend format
		const backendData = {
			name: billData.name,
			merchant: billData.vendor,
			amount: billData.amount,
			dueDate: billData.due_date,
			category: billData.category,
			recurringFrequency: billData.frequency,
			isRecurring: true,
			notes: billData.notes || null
		};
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
		await BillService.markBillAsPaid(id, paymentData);
		await execute();
	}, [execute]);

	// Transform all bills - handle different response structures safely
	const transformedBills = React.useMemo(() => {
		// Handle different possible response structures
		let billsArray = [];
		
		if (data) {
			// If data is already an array
			if (Array.isArray(data)) {
				billsArray = data;
			}
			// If data has a data property that's an array
			else if (data.data && Array.isArray(data.data)) {
				billsArray = data.data;
			}
			// If data has a bills property that's an array
			else if (data.bills && Array.isArray(data.bills)) {
				billsArray = data.bills;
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

	return {
		bills: transformedBills,
		loading,
		error,
		setParams,
		createBill,
		updateBill,
		deleteBill,
		markBillAsPaid,
		detectBills: BillService.detectBills,
		refetch: execute,
	};
}


