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
		console.log('🔄 Transforming receipt:', receipt);
		
		const transformed = {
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
			// Backend returns `uploadDate` - map this to date field
			date: receipt.uploadDate || receipt.date || receipt.createdAt || receipt.created_at || receipt.upload_date,
			processingStatus: receipt.processingStatus || 'pending',
			currency: receipt.currency || 'USD',
			createdAt: receipt.uploadDate || receipt.createdAt || receipt.created_at || '',
			updatedAt: receipt.processedDate || receipt.updatedAt || receipt.updated_at || '',
			// Additional backend fields helpful for UI
			processingErrors: receipt.processingErrors || receipt.error || null,
			ocrConfidence: typeof receipt.ocrConfidence === 'number' ? receipt.ocrConfidence : (receipt.confidence || null),
			// Additional fields from backend
			matchedTransactionId: receipt.matchedTransactionId || null,
			extractedData: receipt.extractedData || null,
			confidenceBreakdown: receipt.confidenceBreakdown || null,
			// Legacy field mappings for backward compatibility with existing UI
			vendor_name: receipt.vendorName || receipt.vendor_name || '',
			image_url: receipt.imageUrl || receipt.image_url || '',
			status: receipt.processingStatus || receipt.status || 'pending',
			created_at: receipt.uploadDate || receipt.createdAt || receipt.created_at,
			updated_at: receipt.processedDate || receipt.updatedAt || receipt.updated_at
		};
		
		console.log('✅ Transformed receipt:', transformed);
		return transformed;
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

		console.log('🔍 useReceipts - Processing data structure:', data);

		if (data) {
			// Backend returns: { success: true, data: { receipts: [...], pagination: {...} } }
			// So the actual receipts are in data.data.receipts
			if (data.data && data.data.receipts && Array.isArray(data.data.receipts)) {
				console.log('✅ Found receipts in data.data.receipts:', data.data.receipts.length);
				receiptsArray = data.data.receipts;
			}
			// Fallback: If data has receipts property directly
			else if (data.receipts && Array.isArray(data.receipts)) {
				console.log('✅ Found receipts in data.receipts:', data.receipts.length);
				receiptsArray = data.receipts;
			}
			// Fallback: If data is already an array
			else if (Array.isArray(data)) {
				console.log('✅ Data is already an array:', data.length);
				receiptsArray = data;
			}
			// Fallback: If data has a data property that's an array
			else if (data.data && Array.isArray(data.data)) {
				console.log('✅ Found array in data.data:', data.data.length);
				receiptsArray = data.data;
			}
			// Fallback: If data has a results property that's an array
			else if (data.results && Array.isArray(data.results)) {
				console.log('✅ Found receipts in data.results:', data.results.length);
				receiptsArray = data.results;
			}
		}

		// Ensure we have an array before mapping
		if (!Array.isArray(receiptsArray)) {
			console.warn('⚠️ useReceipts: Expected array but got:', typeof receiptsArray, receiptsArray);
			receiptsArray = [];
		}

		console.log('🔄 useReceipts - Transforming receipts:', receiptsArray.length);
		const transformed = receiptsArray.map(transformReceipt);
		console.log('✅ useReceipts - Transformed receipts:', transformed);
		return transformed;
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
