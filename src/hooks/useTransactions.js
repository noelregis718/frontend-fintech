import { useState, useCallback } from 'react';
import { useApi } from './useApi';
import { TransactionService } from '../services/api/transactionService';

export function useTransactions(initialParams = {}) {
	const [params, setParams] = useState({ page: 1, limit: 20, ...initialParams });

	const { data, loading, error, execute } = useApi(
		async () => {
			return await TransactionService.getTransactions(params);
		},
		[params],
		{ 
			immediate: true, 
			cacheKey: `transactions:${JSON.stringify(params)}`, 
			cacheTtlMs: 30_000
		}
	);

	const updateFilters = useCallback((newFilters) => {
		setParams(prev => ({ ...prev, ...newFilters, page: 1 }));
	}, []);

	const loadMore = useCallback(() => {
		setParams(prev => ({ ...prev, page: prev.page + 1 }));
	}, []);

	const createTransaction = useCallback(async (transactionData) => {
		await TransactionService.createTransaction(transactionData);
		await execute();
	}, [execute]);

	return {
		transactions: data?.data || [],
		pagination: data?.pagination || {},
		loading,
		error,
		params,
		updateFilters,
		loadMore,
		createTransaction,
		refetch: execute,
	};
}


