import React from 'react';
import { useApi } from './useApi';
import { useState, useCallback, useEffect } from 'react';
import { ReceiptService } from '../services/api/receiptService';
import cacheManager from '../utils/cacheManager';

export function useReceipts(initialParams = {}, isAuthenticated = false) {
	// Set sensible default parameters that the backend expects
	const defaultParams = {
		limit: 50,
		page: 1,
		...initialParams
	};
	
	const [params, setParams] = useState(defaultParams);
	const [initialDelay, setInitialDelay] = useState(true);
	
	// Add initial delay to prevent immediate API calls
	useEffect(() => {
		if (isAuthenticated && initialDelay) {
			console.log('⏳ Adding initial delay to prevent rate limiting...');
			const timer = setTimeout(() => {
				setInitialDelay(false);
				console.log('✅ Initial delay complete, ready for API calls');
			}, 2500); // 2.5 second delay
			
			return () => clearTimeout(timer);
		}
	}, [isAuthenticated, initialDelay]);
	
	const { data, loading, error, execute } = useApi(
		async () => {
			// Don't execute if still in initial delay period
			if (initialDelay) {
				console.log('⏳ Still in initial delay period, skipping API call');
				return { data: [] };
			}
			
			console.log('🔄 useReceipts - Fetching receipts with params:', params);
			const response = await ReceiptService.getReceipts(params);
			
			// Handle case where API call returns null (due to error handling)
			if (!response) {
				console.log('⚠️ useReceipts - API call returned null, likely due to error');
				return { data: [] }; // Return empty array as fallback
			}
			
			console.log('✅ useReceipts - Receipts fetched successfully:', response.data);
			return response;
		},
		[params, isAuthenticated, initialDelay], // Add initialDelay as dependency
		{ 
			immediate: isAuthenticated && !initialDelay, // Only execute when authenticated and delay is complete
			cacheKey: `receipts:${JSON.stringify(params)}`, 
			cacheTtlMs: 30 * 60 * 1000 // 30 minutes cache (increased from 5 minutes)
		}
	);

	// Transform backend data to match the exact Receipt schema from documentation
	const transformReceipt = useCallback((receipt) => {
		return {
			// Map all 15 fields from the documented Receipt schema exactly:
			// id, userId, imageUrl, thumbnailUrl, fileSize, mimeType, vendorName, 
			// amount, taxAmount, tipAmount, date, processingStatus, currency, createdAt, updatedAt
			id: receipt.id || '',
			userId: receipt.userId || '',
			imageUrl: receipt.imageUrl || '',
			thumbnailUrl: receipt.thumbnailUrl || '',
			fileSize: receipt.fileSize || 0,
			mimeType: receipt.mimeType || 'image/jpeg',
			vendorName: receipt.vendorName || '',
			amount: typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0),
			taxAmount: typeof receipt.taxAmount === 'string' ? parseFloat(receipt.taxAmount) : (receipt.taxAmount || 0),
			tipAmount: typeof receipt.tipAmount === 'string' ? parseFloat(receipt.tipAmount) : (receipt.tipAmount || 0),
			date: receipt.date || receipt.createdAt,
			processingStatus: receipt.processingStatus || 'pending',
			currency: receipt.currency || 'USD',
			createdAt: receipt.createdAt || '',
			updatedAt: receipt.updatedAt || '',
			// Legacy field mappings for backward compatibility with existing UI
			vendor_name: receipt.vendorName || receipt.vendor_name || '',
			image_url: receipt.imageUrl || receipt.image_url || '',
			status: receipt.processingStatus || receipt.status || 'pending',
			created_at: receipt.createdAt || receipt.created_at,
			updated_at: receipt.updatedAt || receipt.updated_at
		};
	}, []);

	const uploadReceipt = useCallback(async (file, metadata = {}) => {
		console.log('🔄 useReceipts - Uploading receipt file:', file.name);
		const response = await ReceiptService.uploadReceipt(file, metadata);
		await execute(); // Refresh the receipts list
		return response;
	}, [execute]);

	// Note: Only supporting the two documented endpoints:
	// 1. getReceipts - List receipts
	// 2. uploadReceipt - Upload receipt image
	// Other methods removed as they are not part of the documented API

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
		refetch: execute,
	};
}
