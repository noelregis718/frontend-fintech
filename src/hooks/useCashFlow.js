import { useApi } from './useApi';
import { CashFlowService } from '../services/api/cashFlowService';

export function useCashFlow(initial = { period: 'monthly' }) {
	const { data, loading, error, refetch } = useApi(
		() => CashFlowService.getForecast(initial),
		[initial.period, initial.months_ahead], // Only depend on actual values, not the whole object
		{ 
			immediate: true, 
			cacheKey: `cashflow:${initial.period}:${initial.months_ahead}`, 
			cacheTtlMs: 300_000 // 5 minutes cache
		}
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


