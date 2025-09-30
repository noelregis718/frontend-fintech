import React, { useState, useCallback, useEffect } from 'react';
import { useApi } from './useApi';
import { ReceiptService } from '../services/api/receiptService';
import cacheManager from '../utils/cacheManager';

export function useReceipts(initialParams = {}, isAuthenticated = false) {
	try {
		// Set sensible default parameters that the backend expects
		const defaultParams = {
			limit: 10, // Changed to 10 receipts per page as requested
			page: 1,
			...initialParams
		};

		const [params, setParams] = useState(defaultParams);
		const [currentPage, setCurrentPage] = useState(1);
		const [totalPages, setTotalPages] = useState(1);
		const [initialDelay, setInitialDelay] = useState(true);
		const isUpdatingRef = React.useRef(false);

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

	// Get current user ID for cache isolation
	const getCurrentUserId = useCallback(() => {
		const token = localStorage.getItem('ankfin_token') || sessionStorage.getItem('ankfin_token');
		if (!token) return null;
		
		try {
			const payload = JSON.parse(atob(token.split('.')[1]));
			return payload.userId || payload.user_id || payload.sub || null;
		} catch (error) {
			console.warn('⚠️ Failed to extract user ID from token:', error);
			return null;
		}
	}, []);

	const { data, loading, error, execute } = useApi(
		async () => {
			// Don't execute if still in initial delay period
			if (initialDelay) {
				console.log('⏳ Still in initial delay period, skipping API call');
				return { data: [] };
			}

			// Get user-specific cache key using cacheManager's built-in method
			const userId = getCurrentUserId();
			const cacheKey = 'receipts:all';
			
			// Check cache first
            // Disable cache read for initial fetch to avoid stale empty state

			// Always fetch ALL receipts, not just current page
			// This ensures we get the complete list for client-side pagination
			const fetchParams = { limit: 1000, page: 1 }; // Fetch a large number to get all receipts
			console.log('🔄 useReceipts - Fetching ALL receipts with params:', fetchParams);
			const response = await ReceiptService.getReceipts(fetchParams);

			// Handle case where API call returns null (due to error handling)
			if (!response) {
				console.log('⚠️ useReceipts - API call returned null, likely due to error');
				return { data: [] }; // Return empty array as fallback
			}

			// Cache the response with user-specific key
            if (response.data && userId && Array.isArray(response.data?.data?.receipts) && response.data.data.receipts.length > 0) {
                cacheManager.set(cacheKey, response.data, 5 * 60 * 1000); // cache only non-empty for 5 minutes
                console.log('💾 Cached non-empty receipts data for user:', userId);
            }

			console.log('✅ useReceipts - ALL receipts fetched successfully:', response.data);
			return response;
		},
		[isAuthenticated, initialDelay, getCurrentUserId], // Include getCurrentUserId dependency
		{
			immediate: isAuthenticated && !initialDelay, // Only execute when authenticated and delay is complete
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
		
		// Clear user-specific cache to force fresh data fetch
		const userId = getCurrentUserId();
		if (userId) {
			const cacheKey = 'receipts:all';
			cacheManager.delete(cacheKey);
			console.log('🗑️ Cleared user-specific receipts cache after upload');
		}
		
		// Refresh the receipts list to get the updated count
		console.log('🔄 Refreshing receipts list after upload...');
		await execute();
		
		// The pagination effect will automatically handle page adjustment
		// No need to manually navigate - let the effect handle it
		
		return response;
	}, [execute, getCurrentUserId]);

	// Note: Only supporting the two documented endpoints:
	// 1. getReceipts - List receipts
	// 2. uploadReceipt - Upload receipt image
	// Other methods removed as they are not part of the documented API

	// Transform all receipts - handle different response structures safely
	const transformedReceipts = React.useMemo(() => {
		try {
			// Handle different possible response structures
			let receiptsArray = [];
			let paginationInfo = {};

			console.log('🔍 useReceipts - Processing data structure:', data);

			if (data) {
				// Backend returns: { success: true, data: { receipts: [...], pagination: {...} } }
				// So the actual receipts are in data.data.receipts
				if (data.data && data.data.receipts && Array.isArray(data.data.receipts)) {
					console.log('✅ Found receipts in data.data.receipts:', data.data.receipts.length);
					receiptsArray = data.data.receipts;
					paginationInfo = data.data.pagination || {};
				}
				// Fallback: If data has receipts property directly
				else if (data.receipts && Array.isArray(data.receipts)) {
					console.log('✅ Found receipts in data.receipts:', data.receipts.length);
					receiptsArray = data.receipts;
					paginationInfo = data.pagination || {};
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
			return { receipts: transformed, paginationInfo };
		} catch (error) {
			console.error('❌ Error in transformedReceipts useMemo:', error);
			return { receipts: [], paginationInfo: {} };
		}
	}, [data, transformReceipt]);

	// Separate effect to update pagination state
	React.useEffect(() => {
		// Prevent infinite loops
		if (isUpdatingRef.current) {
			return;
		}
		
		try {
			const allReceipts = transformedReceipts?.receipts || [];
			const paginationInfo = transformedReceipts?.paginationInfo || {};
			const limit = params.limit || 10;
			
			// Calculate total pages based on actual receipts count
			const totalItems = allReceipts.length;
			const calculatedTotalPages = Math.max(1, Math.ceil(totalItems / limit));
			
			// Get current page from params, but ensure it's within bounds
			let newCurrentPage = params.page || 1;
			let needsPageAdjustment = false;
			
			// If current page exceeds total pages, adjust it to the last valid page
			if (newCurrentPage > calculatedTotalPages) {
				newCurrentPage = calculatedTotalPages;
				needsPageAdjustment = true;
				console.log('⚠️ Current page adjusted from', params.page, 'to', newCurrentPage, 'as it exceeded total pages');
			}
			
			// Ensure current page is at least 1
			if (newCurrentPage < 1) {
				newCurrentPage = 1;
				needsPageAdjustment = true;
				console.log('⚠️ Current page adjusted to 1 as it was less than 1');
			}
			
			// Update state
			setTotalPages(calculatedTotalPages);
			setCurrentPage(newCurrentPage);
			
			// Only update params if we actually need to adjust the page
			// This prevents infinite loops
			if (needsPageAdjustment) {
				isUpdatingRef.current = true;
				setParams(prev => ({ ...prev, page: newCurrentPage }));
				// Reset the flag after a short delay
				setTimeout(() => {
					isUpdatingRef.current = false;
				}, 100);
			}
			
			console.log('📄 Pagination updated:', {
				totalItems,
				calculatedTotalPages,
				originalPage: params.page,
				adjustedPage: newCurrentPage,
				limit,
				allReceiptsCount: allReceipts.length,
				needsPageAdjustment,
				// Show which receipts are on current page
				receiptsOnCurrentPage: allReceipts.slice((newCurrentPage - 1) * limit, newCurrentPage * limit).length
			});
		} catch (error) {
			console.error('❌ Error in pagination effect:', error);
			// Set safe defaults
			setTotalPages(1);
			setCurrentPage(1);
		}
	}, [transformedReceipts?.receipts, params.limit]); // Removed params.page to prevent infinite loop

	// Separate effect to handle user-initiated page changes
	React.useEffect(() => {
		// This effect only runs when params.page changes due to user navigation
		// It doesn't cause infinite loops because it doesn't update params
		console.log('📄 User navigated to page:', params.page);
	}, [params.page]);

	// Pagination functions
	const goToNextPage = useCallback(() => {
		if (currentPage < totalPages && totalPages > 1) {
			const newPage = currentPage + 1;
			setCurrentPage(newPage);
			setParams(prev => ({ ...prev, page: newPage }));
			console.log('📄 Going to next page:', newPage, 'of', totalPages);
		} else {
			console.log('⚠️ Cannot go to next page - already on last page or no pages available');
		}
	}, [currentPage, totalPages]);

	const goToPrevPage = useCallback(() => {
		if (currentPage > 1) {
			const newPage = currentPage - 1;
			setCurrentPage(newPage);
			setParams(prev => ({ ...prev, page: newPage }));
			console.log('📄 Going to previous page:', newPage, 'of', totalPages);
		} else {
			console.log('⚠️ Cannot go to previous page - already on first page');
		}
	}, [currentPage, totalPages]);

	const goToPage = useCallback((page) => {
		if (page >= 1 && page <= totalPages && totalPages > 0) {
			setCurrentPage(page);
			setParams(prev => ({ ...prev, page }));
			console.log('📄 Going to page:', page, 'of', totalPages);
		} else {
			console.log('⚠️ Cannot go to page', page, '- out of bounds (1 to', totalPages, ')');
		}
	}, [totalPages]);

	// Client-side pagination: slice the receipts array based on current page
	const paginatedReceipts = React.useMemo(() => {
		try {
			const allReceipts = transformedReceipts?.receipts || [];
			const limit = params.limit || 10;
			const startIndex = (currentPage - 1) * limit;
			const endIndex = startIndex + limit;
			const paginated = allReceipts.slice(startIndex, endIndex);
			
			console.log('📄 Client-side pagination:', {
				totalReceipts: allReceipts.length,
				currentPage,
				limit,
				startIndex,
				endIndex,
				paginatedCount: paginated.length
			});
			
			return paginated;
		} catch (error) {
			console.error('❌ Error in paginatedReceipts calculation:', error);
			return [];
		}
	}, [transformedReceipts?.receipts, currentPage, params.limit]);

	// Function to refresh and recalculate pagination
	const refreshPagination = useCallback(() => {
		console.log('🔄 Refreshing pagination...');
		execute(); // This will trigger the pagination effect to recalculate
	}, [execute]);

	return {
		receipts: paginatedReceipts, // Return paginated receipts instead of all receipts
		allReceipts: transformedReceipts.receipts || [], // Return all receipts for total count
		loading,
		error,
		setParams,
		uploadReceipt,
		refetch: execute,
		refreshPagination, // New function to refresh pagination
		// Pagination state and functions
		currentPage,
		totalPages,
		goToNextPage,
		goToPrevPage,
		goToPage,
		hasNextPage: currentPage < totalPages && totalPages > 1,
		hasPrevPage: currentPage > 1,
	};
	} catch (error) {
		console.error('❌ Error in useReceipts hook:', error);
		// Return safe fallback values
		return {
			receipts: [],
			allReceipts: [],
			loading: false,
			error: error.message || 'An error occurred',
			uploadReceipt: () => Promise.reject(error),
			refetch: () => Promise.reject(error),
			refreshPagination: () => {},
			currentPage: 1,
			totalPages: 1,
			goToNextPage: () => {},
			goToPrevPage: () => {},
			goToPage: () => {},
			hasNextPage: false,
			hasPrevPage: false,
		};
	}
}
