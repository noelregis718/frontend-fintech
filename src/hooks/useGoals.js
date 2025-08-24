import { useApi } from './useApi';
import { useState, useCallback } from 'react';
import { SavingsGoalService } from '../services/api/savingsGoalService';

export function useGoals(initialParams = {}) {
	const [params, setParams] = useState({ ...initialParams });
	const { data, loading, error, execute } = useApi(
		() => SavingsGoalService.getGoals(params),
		[params],
		{ 
			immediate: true, 
			cacheKey: `goals:${JSON.stringify(params)}`, 
			cacheTtlMs: 60_000
		}
	);

	const createGoal = useCallback(async (goalData) => {
		await SavingsGoalService.createGoal(goalData);
		await execute();
	}, [execute]);

	return {
		goals: data?.data || [],
		loading,
		error,
		setParams,
		createGoal,
		refetch: execute,
	};
}


