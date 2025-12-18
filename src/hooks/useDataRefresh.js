import { useEffect, useRef } from 'react';
import { useAuth } from '../services/auth/AuthContext';
import dataRefreshService from '../services/dataRefreshService';

/**
 * Hook to subscribe to automatic data refresh events
 * Pages can use this to refresh their data when the global refresh service triggers
 * 
 * @param {Function} onRefresh - Callback function to call when refresh is triggered
 * @param {Array} dependencies - Dependencies array for the refresh callback (optional)
 * 
 * @example
 * ```jsx
 * function BudgetPage() {
 *   const { fetchBudget, fetchCategories } = useBudget();
 *   
 *   useDataRefresh(() => {
 *     fetchBudget();
 *     fetchCategories();
 *   });
 *   
 *   return <div>Budget Page</div>;
 * }
 * ```
 */
export function useDataRefresh(onRefresh, dependencies = []) {
	const { isAuthenticated } = useAuth();
	const unsubscribeRef = useRef(null);
	const onRefreshRef = useRef(onRefresh);

	// Keep the callback ref updated
	useEffect(() => {
		onRefreshRef.current = onRefresh;
	}, [onRefresh, ...dependencies]);

	useEffect(() => {
		if (!isAuthenticated) {
			return;
		}

		// Subscribe to data refresh events
		unsubscribeRef.current = dataRefreshService.subscribe((refreshType) => {
			console.log(`🔄 useDataRefresh: Refresh triggered (${refreshType}), calling refresh callback`);
			if (onRefreshRef.current) {
				try {
					onRefreshRef.current(refreshType);
				} catch (error) {
					console.error('❌ useDataRefresh: Error in refresh callback:', error);
				}
			}
		});

		// Cleanup on unmount
		return () => {
			if (unsubscribeRef.current) {
				unsubscribeRef.current();
				unsubscribeRef.current = null;
			}
		};
	}, [isAuthenticated]);

	return {
		refreshNow: () => dataRefreshService.refreshNow(),
		getStatus: () => dataRefreshService.getRefreshStatus()
	};
}

export default useDataRefresh;

