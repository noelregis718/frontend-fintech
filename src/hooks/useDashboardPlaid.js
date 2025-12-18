import { useCallback } from 'react';
import { useApi } from './useApi';
import { BalanceService } from '../services/api/balanceService';

export function useDashboardPlaid() {
	const { data, loading, error, execute } = useApi(
		async () => {
			// Use the same pattern as transactions - direct API call
			const response = await BalanceService.getBalanceSummary();
			
			// Extract the processed data
			const summary = response.data;
			
			if (!summary || !summary.accounts) {
				return { accounts: [], totalBalance: 0, derivedData: {} };
			}
			
			return {
				accounts: summary.accounts,
				totalBalance: summary.totalBalance,
				derivedData: summary.derivedData
			};
		},
		[],
		{ 
			immediate: true, 
			cacheKey: 'dashboard-plaid-balances',
			cacheTtlMs: 30_000
		}
	);

	const refetch = useCallback(async () => {
		await execute();
	}, [execute]);

	// Transform data structure
	const plaidAccounts = data?.accounts || [];
	const plaidTotalBalance = data?.totalBalance || 0;
	const plaidDerivedData = data?.derivedData || {};

	return {
		plaidAccounts,
		plaidTotalBalance,
		plaidDerivedData,
		loading,
		error,
		refetch
	};
}

