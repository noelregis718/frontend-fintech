import { useApi } from './useApi';
import { AnalyticsService } from '../services/api/analyticsService';

export function useAnalytics(initial = { period: 'monthly' }) {
	const { data, loading, error, refetch } = useApi(
		() => AnalyticsService.getSpendingAnalytics(initial),
		[initial.period],
		{ 
			immediate: true, 
			cacheKey: `analytics:${initial.period}`, 
			cacheTtlMs: 300_000 // 5 minutes cache
		}
	);

	return { 
		spendingData: data?.data, 
		loading, 
		error, 
		refetch,
		// Extract specific data for easier use
		spendingBreakdown: data?.data?.breakdown || [],
		totalSpending: data?.data?.total || 0,
		categories: data?.data?.categories || [],
		trends: data?.data?.trends || []
	};
}
