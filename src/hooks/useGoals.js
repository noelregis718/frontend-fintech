import React from 'react';
import { useApi } from './useApi';
import { useState, useCallback } from 'react';
import { SavingsGoalService } from '../services/api/savingsGoalService';

export function useGoals(initialParams = {}, isAuthenticated = false) {
	const [params, setParams] = useState({ ...initialParams });
	
	const { data, loading, error, execute } = useApi(
		async () => {
			console.log('🔄 useGoals - Fetching goals with params:', params);
			const response = await SavingsGoalService.getGoals(params);
			console.log('✅ useGoals - Received response:', response);
			return response;
		},
		[params, isAuthenticated],
		{ 
			immediate: isAuthenticated, 
			cacheKey: `goals:${JSON.stringify(params)}`, 
			cacheTtlMs: 60_000
		}
	);

	// Transform backend data to match frontend expectations
	const transformGoal = useCallback((goal) => {
		return {
			...goal,
			// Convert amounts from string to number if needed
			target_amount: typeof goal.targetAmount === 'string' ? parseFloat(goal.targetAmount) : (goal.target_amount || goal.targetAmount || 0),
			current_amount: typeof goal.currentAmount === 'string' ? parseFloat(goal.currentAmount) : (goal.current_amount || goal.currentAmount || 0),
			monthly_contribution: typeof goal.monthlyContribution === 'string' ? parseFloat(goal.monthlyContribution) : (goal.monthly_contribution || goal.monthlyContribution || 0),
			// Map other fields as needed
			title: goal.name || goal.title,
			description: goal.description || '',
			target_date: goal.targetDate || goal.target_date,
			category: goal.category || 'other',
			priority: goal.priority || 'medium',
			// Add any missing fields with defaults
			is_active: goal.isActive !== undefined ? goal.isActive : (goal.is_active !== undefined ? goal.is_active : true),
			created_at: goal.createdAt || goal.created_at,
			updated_at: goal.updatedAt || goal.updated_at
		};
	}, []);

	const createGoal = useCallback(async (goalData) => {
		console.log('🔄 useGoals - Creating goal:', goalData);
		// Transform frontend data to backend format
		const backendData = {
			name: goalData.title,
			description: goalData.description,
			targetAmount: parseFloat(goalData.target_amount),
			currentAmount: parseFloat(goalData.current_amount || 0),
			targetDate: goalData.target_date,
			category: goalData.category,
			priority: goalData.priority,
			monthlyContribution: parseFloat(goalData.monthly_contribution)
		};
		await SavingsGoalService.createGoal(backendData);
		await execute();
	}, [execute]);

	const updateGoal = useCallback(async (id, updates) => {
		console.log('🔄 useGoals - Updating goal:', id, updates);
		await SavingsGoalService.updateGoal(id, updates);
		await execute();
	}, [execute]);

	const deleteGoal = useCallback(async (id) => {
		console.log('🔄 useGoals - Deleting goal:', id);
		await SavingsGoalService.deleteGoal(id);
		await execute();
	}, [execute]);

	const contributeToGoal = useCallback(async (id, amount) => {
		console.log('🔄 useGoals - Contributing to goal:', id, amount);
		await SavingsGoalService.contributeToGoal(id, amount);
		await execute();
	}, [execute]);

	// Transform all goals - handle different response structures safely
	const transformedGoals = React.useMemo(() => {
		// Handle different possible response structures
		let goalsArray = [];
		
		if (data) {
			// If data is already an array
			if (Array.isArray(data)) {
				goalsArray = data;
			}
			// If data has a data property that's an array
			else if (data.data && Array.isArray(data.data)) {
				goalsArray = data.data;
			}
			// If data has a goals property that's an array
			else if (data.goals && Array.isArray(data.goals)) {
				goalsArray = data.goals;
			}
			// If data has a results property that's an array
			else if (data.results && Array.isArray(data.results)) {
				goalsArray = data.results;
			}
		}
		
		// Ensure we have an array before mapping
		if (!Array.isArray(goalsArray)) {
			console.warn('⚠️ useGoals: Expected array but got:', typeof goalsArray, goalsArray);
			goalsArray = [];
		}
		
		return goalsArray.map(transformGoal);
	}, [data, transformGoal]);

	return {
		goals: transformedGoals,
		loading,
		error,
		setParams,
		createGoal,
		updateGoal,
		deleteGoal,
		contributeToGoal,
		refetch: execute,
	};
}


