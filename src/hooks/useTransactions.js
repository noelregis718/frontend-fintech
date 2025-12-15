import React, { useState, useCallback } from 'react';
import { useApi } from './useApi';
import { TransactionService } from '../services/api/transactionService';

export function useTransactions(initialParams = {}) {
	const [params, setParams] = useState({ page: 1, limit: 20, ...initialParams });

	// Fetch all transactions from /api/transactions endpoint
	// This endpoint already includes Plaid-synced transactions from the database
	const { data, loading, error, execute } = useApi(
		async () => {
			console.log('🔄 useTransactions - Fetching transactions from /api/transactions with params:', params);
			const response = await TransactionService.getTransactions(params);
			console.log('✅ useTransactions - Received response from /api/transactions:', response);
			return response;
		},
		[params],
		{
			immediate: true,
			cacheKey: `transactions:${JSON.stringify(params)}`,
			cacheTtlMs: 30_000
		}
	);

	// Transform backend data to match frontend expectations
	const transformTransaction = useCallback((transaction) => {
		return {
			...transaction,
			// Convert amount from string to number
			amount: parseFloat(transaction.amount) || 0,
			// Map taxDeductible to tax_deductible for frontend compatibility
			tax_deductible: transaction.taxDeductible || false,
			// Ensure date is properly formatted
			date: transaction.date || transaction.createdAt,
			// Map other fields as needed
			merchant: transaction.merchant || null,
			notes: transaction.notes || null,
			// Add any missing fields with defaults
			subcategory: transaction.subcategory || null,
			location: transaction.location || null,
			tags: transaction.tags || [],
			confidenceScore: transaction.confidenceScore || null,
			isRecurring: transaction.isRecurring || false,
			recurringPattern: transaction.recurringPattern || null,
			receiptId: transaction.receiptId || null,
			merchantLogoUrl: transaction.merchantLogoUrl || null
		};
	}, []);

	const updateFilters = useCallback((newFilters) => {
		setParams(prev => ({ ...prev, ...newFilters, page: 1 }));
	}, []);

	const loadMore = useCallback(() => {
		setParams(prev => ({ ...prev, page: prev.page + 1 }));
	}, []);

	const createTransaction = useCallback(async (transactionData) => {
		console.log('🔄 useTransactions - Creating transaction:', transactionData);
		await TransactionService.createTransaction(transactionData);
		await execute();
	}, [execute]);

	const updateTransaction = useCallback(async (id, updates) => {
		console.log('🔄 useTransactions - Updating transaction:', id, updates);
		await TransactionService.updateTransaction(id, updates);
		await execute();
	}, [execute]);

	const deleteTransaction = useCallback(async (id) => {
		console.log('🔄 useTransactions - Deleting transaction:', id);
		await TransactionService.deleteTransaction(id);
		await execute();
	}, [execute]);

	const splitTransaction = useCallback(async (id, splitData) => {
		console.log('🔄 useTransactions - Splitting transaction:', id, splitData);
		await TransactionService.splitTransaction(id, splitData);
		await execute();
	}, [execute]);

	// Transform all transactions - handle different response structures safely
	const transformedTransactions = React.useMemo(() => {
		// Handle different possible response structures
		let transactionsArray = [];

		if (data) {
			// Backend standard shape: { success: true, data: { transactions: [...], pagination: {...} } }
			if (data.data && Array.isArray(data.data.transactions)) {
				transactionsArray = data.data.transactions;
			}
			// If data is already an array
			else if (Array.isArray(data)) {
				transactionsArray = data;
			}
			// If data has a data property that's an array
			else if (data.data && Array.isArray(data.data)) {
				transactionsArray = data.data;
			}
			// If data has a transactions property that's an array
			else if (data.transactions && Array.isArray(data.transactions)) {
				transactionsArray = data.transactions;
			}
			// If data has a results property that's an array
			else if (data.results && Array.isArray(data.results)) {
				transactionsArray = data.results;
			}
		}

		// Ensure we have an array before mapping
		if (!Array.isArray(transactionsArray)) {
			console.warn('⚠️ useTransactions: Expected array but got:', typeof transactionsArray, transactionsArray);
			transactionsArray = [];
		}

		return transactionsArray.map(transformTransaction);
	}, [data, transformTransaction]);

	return {
		transactions: transformedTransactions,
		pagination: data?.data?.pagination || data?.pagination || {},
		loading,
		error,
		params,
		updateFilters,
		loadMore,
		createTransaction,
		updateTransaction,
		deleteTransaction,
		splitTransaction,
		refetch: execute,
	};
}

