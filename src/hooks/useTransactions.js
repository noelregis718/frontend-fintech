import React, { useState, useCallback } from 'react';
import { useApi } from './useApi';
import { TransactionService } from '../services/api/transactionService';
import { PlaidService } from '../services/api/plaidService';

export function useTransactions(initialParams = {}) {
	const [params, setParams] = useState({ page: 1, limit: 20, ...initialParams });

	// Fetch transactions from /api/transactions endpoint (manual + receipts)
	const { data: apiTransactionsData, loading: apiLoading, error: apiError, execute: refetchApi } = useApi(
		async () => {
			console.log('🔄 useTransactions - Fetching transactions from /api/transactions with params:', params);
			const response = await TransactionService.getTransactions(params);
			console.log('✅ useTransactions - Received response from /api/transactions:', response);
			return response;
		},
		[params],
		{ 
			immediate: true, 
			cacheKey: `transactions-api:${JSON.stringify(params)}`, 
			cacheTtlMs: 30_000
		}
	);

	// Fetch Plaid transactions from all connected bank accounts
	const { data: plaidTransactionsData, loading: plaidLoading, error: plaidError, execute: refetchPlaid } = useApi(
		async () => {
			console.log('🔄 useTransactions - Fetching Plaid transactions from all connected accounts');
			
			try {
				// Get all Plaid items
				const itemsResponse = await PlaidService.getItems();
				if (!itemsResponse?.success || !itemsResponse.data) {
					console.log('⚠️ useTransactions - No Plaid items found');
					return { data: [] };
				}

				const items = itemsResponse.data.items || itemsResponse.data.data || itemsResponse.data || [];
				const validItems = items.filter(item => {
					const itemId = item.item_id || item.id;
					return itemId && itemId !== 'undefined' && itemId !== 'null' && String(itemId).trim() !== '';
				});

				if (validItems.length === 0) {
					console.log('⚠️ useTransactions - No valid Plaid items found');
					return { data: [] };
				}

				// Calculate date range (last 90 days or use params if provided)
				const today = new Date();
				const startDate = params.startDate || (() => {
					const date = new Date(today);
					date.setDate(today.getDate() - 90);
					return date.toISOString().split('T')[0];
				})();
				const endDate = params.endDate || today.toISOString().split('T')[0];
				const count = params.limit || 500;

				// Fetch transactions from each Plaid item
				const transactionPromises = validItems.map(item => {
					const itemId = item.item_id || item.id;
					return PlaidService.getItemTransactions(itemId, { 
						startDate, 
						endDate, 
						count 
					}).then(result => ({ result, itemId }))
					.catch(error => {
						console.warn(`⚠️ useTransactions - Failed to fetch transactions for item ${itemId}:`, error);
						return { result: { success: false, data: [] }, itemId };
					});
				});

				const transactionResults = await Promise.all(transactionPromises);
				
				// Extract and merge all Plaid transactions
				const allPlaidTransactions = [];
				transactionResults.forEach(({ result, itemId }) => {
					if (result?.success && result.data) {
						// Handle different response structures
						let transactions = [];
						const data = result.data;
						
						if (Array.isArray(data)) {
							transactions = data;
						} else if (data.transactions && Array.isArray(data.transactions)) {
							transactions = data.transactions;
						} else if (data.data && Array.isArray(data.data)) {
							transactions = data.data;
						} else if (data.data?.transactions && Array.isArray(data.data.transactions)) {
							transactions = data.data.transactions;
						}

						// Mark transactions with Plaid source
						transactions.forEach(tx => {
							allPlaidTransactions.push({
								...tx,
								source: 'plaid',
								plaid_item_id: itemId,
								item_id: itemId
							});
						});
					}
				});

				console.log('✅ useTransactions - Fetched Plaid transactions:', allPlaidTransactions.length);
				return { data: allPlaidTransactions };
			} catch (error) {
				console.error('❌ useTransactions - Error fetching Plaid transactions:', error);
				return { data: [] };
			}
		},
		[params],
		{ 
			immediate: true, 
			cacheKey: `transactions-plaid:${JSON.stringify(params)}`, 
			cacheTtlMs: 30_000
		}
	);

	// Combine loading states
	const loading = apiLoading || plaidLoading;
	const error = apiError || plaidError;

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
		await refetchApi();
	}, [refetchApi]);

	const updateTransaction = useCallback(async (id, updates) => {
		console.log('🔄 useTransactions - Updating transaction:', id, updates);
		await TransactionService.updateTransaction(id, updates);
		await refetchApi();
	}, [refetchApi]);

	const deleteTransaction = useCallback(async (id) => {
		console.log('🔄 useTransactions - Deleting transaction:', id);
		await TransactionService.deleteTransaction(id);
		await refetchApi();
	}, [refetchApi]);

	const splitTransaction = useCallback(async (id, splitData) => {
		console.log('🔄 useTransactions - Splitting transaction:', id, splitData);
		await TransactionService.splitTransaction(id, splitData);
		await refetchApi();
		await refetchPlaid();
	}, [refetchApi, refetchPlaid]);

	// Refetch both sources
	const refetch = useCallback(async () => {
		console.log('🔄 useTransactions - Refetching both API and Plaid transactions');
		await Promise.all([refetchApi(), refetchPlaid()]);
	}, [refetchApi, refetchPlaid]);

	// Extract API transactions (manual + receipts)
	const apiTransactions = React.useMemo(() => {
		let transactionsArray = [];
		
		if (apiTransactionsData) {
			const data = apiTransactionsData.data || apiTransactionsData;
			
			if (Array.isArray(data)) {
				transactionsArray = data;
			} else if (data.data && Array.isArray(data.data)) {
				transactionsArray = data.data;
			} else if (data.transactions && Array.isArray(data.transactions)) {
				transactionsArray = data.transactions;
			} else if (data.results && Array.isArray(data.results)) {
				transactionsArray = data.results;
			}
		}
		
		if (!Array.isArray(transactionsArray)) {
			transactionsArray = [];
		}
		
		return transactionsArray.map(transformTransaction);
	}, [apiTransactionsData, transformTransaction]);

	// Extract Plaid transactions
	const plaidTransactions = React.useMemo(() => {
		let transactionsArray = [];
		
		if (plaidTransactionsData) {
			const data = plaidTransactionsData.data || plaidTransactionsData;
			
			if (Array.isArray(data)) {
				transactionsArray = data;
			} else if (data.data && Array.isArray(data.data)) {
				transactionsArray = data.data;
			} else if (data.transactions && Array.isArray(data.transactions)) {
				transactionsArray = data.transactions;
			}
		}
		
		if (!Array.isArray(transactionsArray)) {
			transactionsArray = [];
		}
		
		return transactionsArray.map(transformTransaction);
	}, [plaidTransactionsData, transformTransaction]);

	// Merge both transaction sources and remove duplicates
	const transformedTransactions = React.useMemo(() => {
		const allTransactions = [...apiTransactions, ...plaidTransactions];
		
		// Remove duplicates based on transaction ID or unique identifier
		const uniqueTransactions = allTransactions.filter((tx, index, self) => {
			const txId = tx.id || tx.transaction_id || tx._id;
			if (!txId) {
				// If no ID, use date + amount + merchant as unique key
				const uniqueKey = `${tx.date || ''}-${tx.amount || 0}-${tx.merchant || ''}`;
				return index === self.findIndex(t => {
					const otherId = t.id || t.transaction_id || t._id;
					if (!otherId) {
						const otherKey = `${t.date || ''}-${t.amount || 0}-${t.merchant || ''}`;
						return otherKey === uniqueKey;
					}
					return false;
				});
			}
			return index === self.findIndex(t => {
				const otherId = t.id || t.transaction_id || t._id;
				return otherId === txId;
			});
		});
		
		// Sort by date (newest first)
		uniqueTransactions.sort((a, b) => {
			const dateA = new Date(a.date || a.createdAt || a.transaction_date || 0);
			const dateB = new Date(b.date || b.createdAt || b.transaction_date || 0);
			return dateB - dateA;
		});
		
		console.log('📊 useTransactions - Merged transactions:', {
			apiTransactions: apiTransactions.length,
			plaidTransactions: plaidTransactions.length,
			total: uniqueTransactions.length
		});
		
		return uniqueTransactions;
	}, [apiTransactions, plaidTransactions]);

	return {
		transactions: transformedTransactions,
		pagination: apiTransactionsData?.pagination || {},
		loading,
		error,
		params,
		updateFilters,
		loadMore,
		createTransaction,
		updateTransaction,
		deleteTransaction,
		splitTransaction,
		refetch,
		// Expose individual sources for debugging
		apiTransactions,
		plaidTransactions,
	};
}


