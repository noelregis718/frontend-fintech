import { useApi } from './useApi';
import { CashFlowService } from '../services/api/cashFlowService';

export function useCashFlow(initial = { period: 'monthly' }) {
	const { data, loading, error, refetch } = useApi(
		() => CashFlowService.getForecast(initial),
		[JSON.stringify(initial)],
		{ immediate: true, cacheKey: `cashflow:${JSON.stringify(initial)}`, cacheTtlMs: 120_000 }
	);

	return { 
		forecast: data?.data, 
		loading, 
		error, 
		refetch,
		// Extract specific data for easier use
		currentBalance: data?.data?.current_balance,
		projectedBalances: data?.data?.scenarios?.base?.projected_balances || [],
		insights: data?.data?.insights || [],
		riskFactors: data?.data?.risk_factors || [],
		summary: data?.data?.scenarios?.base?.summary
	};
}


