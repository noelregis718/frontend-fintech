import React from 'react';
import { useApi } from './useApi';
import { useState, useCallback } from 'react';
import { ReceiptService } from '../services/api/receiptService';

export function useReceipts(initialParams = {}, isAuthenticated = false) {
	const [params, setParams] = useState({ ...initialParams });
	
	const { data, loading, error, execute } = useApi(
		async () => {
			try {
				console.log('🔄 useReceipts - Fetching receipts with params:', params);
				const response = await ReceiptService.getReceipts(params);
				console.log('✅ useReceipts - Receipts fetched successfully:', response.data);
				return response;
			} catch (error) {
				console.error('❌ useReceipts - Failed to fetch receipts:', {
					message: error.message,
					status: error.response?.status,
					statusText: error.response?.statusText,
					data: error.response?.data,
					url: error.config?.url,
					params: params
				});
				
				// Provide more user-friendly error messages
				if (error.response?.status === 400) {
					throw new Error('Invalid request parameters. Please check your input and try again.');
				} else if (error.response?.status === 401) {
					throw new Error('Authentication required. Please log in again.');
				} else if (error.response?.status === 403) {
					throw new Error('Access denied. You may not have permission to view receipts.');
				} else if (error.response?.status === 404) {
					throw new Error('Receipts endpoint not found. Please contact support.');
				} else if (error.response?.status >= 500) {
					throw new Error('Server error. Please try again later.');
				} else {
					throw new Error(`Failed to load receipts: ${error.message}`);
				}
			}
		},
		[params, isAuthenticated], // Add isAuthenticated as dependency
		{ 
			immediate: isAuthenticated, // Only execute immediately if authenticated
			cacheKey: `receipts:${JSON.stringify(params)}`, 
			cacheTtlMs: 300_000 // 5 minutes cache
		}
	);

	// Transform backend data to match frontend expectations
	const transformReceipt = useCallback((receipt) => {
		return {
			...receipt,
			// Convert amount from string to number if needed
			amount: typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0),
			// Map other fields as needed
			vendor_name: receipt.vendorName || receipt.vendor_name || receipt.merchant || '',
			date: receipt.date || receipt.createdAt,
			category: receipt.category || 'other',
			payment_method: receipt.paymentMethod || receipt.payment_method || 'cash',
			image_url: receipt.imageUrl || receipt.image_url || '',
			ocr_confidence: receipt.ocrConfidence || receipt.ocr_confidence || receipt.confidence_score || 0.8,
			// Add any missing fields with defaults
			status: receipt.status || 'processed',
			created_at: receipt.createdAt || receipt.created_at,
			updated_at: receipt.updatedAt || receipt.updated_at
		};
	}, []);

	const uploadReceipt = useCallback(async (receiptData) => {
		console.log('🔄 useReceipts - Uploading receipt:', receiptData);
		await ReceiptService.uploadReceipt(receiptData);
		await execute();
	}, [execute]);

	const updateReceipt = useCallback(async (id, updates) => {
		console.log('🔄 useReceipts - Updating receipt:', id, updates);
		await ReceiptService.updateReceipt(id, updates);
		await execute();
	}, [execute]);

	const deleteReceipt = useCallback(async (id) => {
		console.log('🔄 useReceipts - Deleting receipt:', id);
		await ReceiptService.deleteReceipt(id);
		await execute();
	}, [execute]);

	const createTransactionFromReceipt = useCallback(async (receiptId, transactionData) => {
		console.log('🔄 useReceipts - Creating transaction from receipt:', receiptId, transactionData);
		await ReceiptService.createTransactionFromReceipt(receiptId, transactionData);
		await execute();
	}, [execute]);

	// Transform all receipts - handle different response structures safely
	const transformedReceipts = React.useMemo(() => {
		// Handle different possible response structures
		let receiptsArray = [];
		
		if (data) {
			// If data is already an array
			if (Array.isArray(data)) {
				receiptsArray = data;
			}
			// If data has a data property that's an array
			else if (data.data && Array.isArray(data.data)) {
				receiptsArray = data.data;
			}
			// If data has a receipts property that's an array
			else if (data.receipts && Array.isArray(data.receipts)) {
				receiptsArray = data.receipts;
			}
			// If data has a results property that's an array
			else if (data.results && Array.isArray(data.results)) {
				receiptsArray = data.results;
			}
		}
		
		// Ensure we have an array before mapping
		if (!Array.isArray(receiptsArray)) {
			console.warn('⚠️ useReceipts: Expected array but got:', typeof receiptsArray, receiptsArray);
			receiptsArray = [];
		}
		
		return receiptsArray.map(transformReceipt);
	}, [data, transformReceipt]);

	return {
		receipts: transformedReceipts,
		loading,
		error,
		setParams,
		uploadReceipt,
		updateReceipt,
		deleteReceipt,
		createTransactionFromReceipt,
		refetch: execute,
	};
}
