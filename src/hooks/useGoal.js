import React, { useState, useCallback } from 'react';
import { useApi } from './useApi';
import { SavingsGoalService } from '../services/api/savingsGoalService';

export function useGoal(goalId, isAuthenticated = false) {
	const [goalIdState, setGoalIdState] = useState(goalId);
	
	const { data, loading, error, execute } = useApi(
		async () => {
			if (!goalIdState) {
				console.log('🔄 useGoal - No goal ID provided');
				return null;
			}
			
			console.log('🔄 useGoal - Fetching goal with ID:', goalIdState);
			const response = await SavingsGoalService.getGoalById(goalIdState);
			console.log('✅ useGoal - Received response:', response);
			return response;
		},
		[goalIdState, isAuthenticated],
		{ 
			immediate: isAuthenticated && !!goalIdState, 
			cacheKey: `goal:${goalIdState}`, 
			cacheTtlMs: 60_000
		}
	);

	// Transform backend data to match frontend expectations
	const transformGoal = useCallback((goal) => {
		if (!goal) return null;
		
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
			progressHistory: goal.progressHistory || [],
			// Add any missing fields with defaults
			is_active: goal.isActive !== undefined ? goal.isActive : (goal.is_active !== undefined ? goal.is_active : true),
			is_locked: goal.isLocked !== undefined ? goal.isLocked : (goal.is_locked !== undefined ? goal.is_locked : false),
			created_at: goal.createdAt || goal.created_at,
			updated_at: goal.updatedAt || goal.updated_at,
			achieved_at: goal.achievedAt || goal.achieved_at
		};
	}, []);

	// Transform the goal data
	const transformedGoal = React.useMemo(() => {
		if (!data) return null;
		return transformGoal(data);
	}, [data, transformGoal]);

	// Helper functions
	const fetchGoal = useCallback((id) => {
		setGoalIdState(id);
	}, []);

	const refetch = useCallback(() => {
		execute();
	}, [execute]);

	// Goal management functions
	const updateGoal = useCallback(async (updates) => {
		if (!goalIdState) return;
		console.log('🔄 useGoal - Updating goal:', goalIdState, updates);
		await SavingsGoalService.updateGoal(goalIdState, updates);
		await execute();
	}, [goalIdState, execute]);

	const deleteGoal = useCallback(async () => {
		if (!goalIdState) return;
		console.log('🔄 useGoal - Deleting goal:', goalIdState);
		const response = await SavingsGoalService.deleteGoal(goalIdState);
		return response;
	}, [goalIdState]);

	const contributeToGoal = useCallback(async (amount) => {
		if (!goalIdState) return;
		console.log('🔄 useGoal - Contributing to goal:', goalIdState, amount);
		await SavingsGoalService.contributeToGoal(goalIdState, amount);
		await execute();
	}, [goalIdState, execute]);

	const withdrawFromGoal = useCallback(async (amount) => {
		if (!goalIdState) return;
		console.log('🔄 useGoal - Withdrawing from goal:', goalIdState, amount);
		await SavingsGoalService.withdrawFromGoal(goalIdState, amount);
		await execute();
	}, [goalIdState, execute]);

	return {
		goal: transformedGoal,
		loading,
		error,
		fetchGoal,
		refetch,
		updateGoal,
		deleteGoal,
		contributeToGoal,
		withdrawFromGoal
	};
}
