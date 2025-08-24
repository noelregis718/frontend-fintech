import { useApi } from './useApi';
import { useState, useCallback } from 'react';
import { ReceiptService } from '../services/api/receiptService';

export function useReceipts(initialParams = {}) {
	const [params, setParams] = useState({ ...initialParams });
	const { data, loading, error, execute } = useApi(
		() => ReceiptService.getReceipts(params),
		[params],
		{ 
			immediate: true, 
			cacheKey: `receipts:${JSON.stringify(params)}`, 
			cacheTtlMs: 300_000 // 5 minutes cache
		}
	);

	const uploadReceipt = useCallback(async (receiptData) => {
		await ReceiptService.uploadReceipt(receiptData);
		await execute();
	}, [execute]);

	const createTransactionFromReceipt = useCallback(async (receiptId, transactionData) => {
		await ReceiptService.createTransactionFromReceipt(receiptId, transactionData);
		await execute();
	}, [execute]);

	return {
		receipts: data?.data || [],
		loading,
		error,
		setParams,
		uploadReceipt,
		createTransactionFromReceipt,
		refetch: execute,
	};
}
