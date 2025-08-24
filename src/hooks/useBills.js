import { useApi } from './useApi';
import { useState, useCallback } from 'react';
import { BillService } from '../services/api/billService';

export function useBills(initialParams = {}) {
	const [params, setParams] = useState({ ...initialParams });
	const { data, loading, error, execute } = useApi(
		() => BillService.getBills(params),
		[params],
		{ 
			immediate: true, 
			cacheKey: `bills:${JSON.stringify(params)}`, 
			cacheTtlMs: 60_000
		}
	);

	const createBill = useCallback(async (billData) => {
		await BillService.createBill(billData);
		await execute();
	}, [execute]);

	return {
		bills: data?.data || [],
		loading,
		error,
		setParams,
		createBill,
		detectBills: BillService.detectBills,
		refetch: execute,
	};
}


