import { useApi } from './useApi';
import { CashFlowService } from '../services/api/cashFlowService';

export function useCashFlow(initial = { period: 'monthly' }) {
	const { data, loading, error, refetch } = useApi(
		() => CashFlowService.getForecast(initial),
		[JSON.stringify(initial)],
		{ immediate: true, cacheKey: `cashflow:${JSON.stringify(initial)}`, cacheTtlMs: 120_000 }
	);

	return { forecast: data?.data, loading, error, refetch };
}


