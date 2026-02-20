import React from 'react';
import { useApi } from './useApi';
import { useState, useCallback } from 'react';
import { SavingsGoalService } from '../services/api/savingsGoalService';

export function useGoals(initialParams = {}, isAuthenticated = false) {
	const [params, setParams] = useState({ ...initialParams });
	const [accessDenied, setAccessDenied] = useState(false);
	
	const { data, loading, error, execute } = useApi(
		async () => {
			if (accessDenied) {
				console.log('🚫 useGoals - Access persistent forbidden. Skipping fetch.');
				return { data: { success: true, data: [] } };
			}

			console.log('🔄 useGoals - Fetching goals with params:', params);
			try {
				const response = await SavingsGoalService.getGoals(params);
				console.log('✅ useGoals - Received response:', response);
				
				// Handle new response format with filters
				if (response.data && response.data.success) {
					return {
						...response,
						data: {
							goals: response.data.data || [],
							total: response.data.total || 0,
							filters: response.data.filters || {}
						}
					};
				}
				
				return response;
			} catch (err) {
				// Swallow 403 errors (forbidden/no access) and return empty to prevent UI noise
				if (err.response && err.response.status === 403) {
					console.warn('⚠️ useGoals - 403 Forbidden. Setting accessDenied to true.');
					setAccessDenied(true);
					return { data: { success: true, data: [] } };
				}
				throw err;
			}
		},
		[params, isAuthenticated, accessDenied],
		{ 
			immediate: isAuthenticated && !accessDenied, 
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
			// Add new fields from API response
			autoContribute: goal.autoContribute || false,
			contributionSource: goal.contributionSource || 'checking',
			progressPercentage: goal.progressPercentage || 0,
			remainingAmount: goal.remainingAmount || 0,
			isAchieved: goal.isAchieved || false,
			estimatedCompletionDate: goal.estimatedCompletionDate,
			daysUntilTargetDate: goal.daysUntilTargetDate,
			isOnTrack: goal.isOnTrack || false,
			milestoneProgress: goal.milestoneProgress || {},
			contributionHistory: goal.contributionHistory || 0,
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
			title: goalData.title,
			description: goalData.description,
			targetAmount: parseFloat(goalData.target_amount),
			currentAmount: parseFloat(goalData.current_amount || 0),
			targetDate: goalData.target_date,
			category: goalData.category,
			priority: goalData.priority,
			monthlyContribution: parseFloat(goalData.monthly_contribution),
			autoContribute: goalData.autoContribute || false,
			contributionSource: goalData.contributionSource || 'checking'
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
		const response = await SavingsGoalService.deleteGoal(id);
		await execute();
		return response;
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
			// Handle new response format with filters (prioritize this)
			if (data.data && data.data.goals && Array.isArray(data.data.goals)) {
				goalsArray = data.data.goals;
			}
			// If data is already an array
			else if (Array.isArray(data)) {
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

	// Helper functions to access new response data
	const totalCount = React.useMemo(() => {
		if (data && data.data && typeof data.data.total === 'number') {
			return data.data.total;
		}
		return transformedGoals.length;
	}, [data, transformedGoals.length]);

	const appliedFilters = React.useMemo(() => {
		if (data && data.data && data.data.filters) {
			return data.data.filters;
		}
		return {};
	}, [data]);

	// Helper functions for setting specific filters
	const setFilter = useCallback((filterName, value) => {
		setParams(prev => ({
			...prev,
			[filterName]: value
		}));
	}, []);

	const clearFilters = useCallback(() => {
		setParams({});
	}, []);

	const setActiveFilter = useCallback((isActive) => {
		setFilter('isActive', isActive);
	}, [setFilter]);

	const setCategoryFilter = useCallback((category) => {
		setFilter('category', category);
	}, [setFilter]);

	const setPriorityFilter = useCallback((priority) => {
		setFilter('priority', priority);
	}, [setFilter]);

	const setAchievedFilter = useCallback((achieved) => {
		setFilter('achieved', achieved);
	}, [setFilter]);

	return {
		goals: transformedGoals,
		totalCount,
		appliedFilters,
		loading,
		error,
		setParams,
		setFilter,
		clearFilters,
		setActiveFilter,
		setCategoryFilter,
		setPriorityFilter,
		setAchievedFilter,
		createGoal,
		updateGoal,
		deleteGoal,
		contributeToGoal,
		refetch: execute,
	};
}


