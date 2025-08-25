import { useState, useEffect, useCallback } from 'react';
import { handleApiError } from '../utils/api/errorHandler';

export function useApi(serviceMethod, dependencies = [], options = {}) {
	const [data, setData] = useState(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);

	const { immediate = true } = options;

	// Only depend on the caller-provided dependencies so callers control
	// when the fetch should re-run. Avoid depending on the inline
	// `serviceMethod` identity which is often re-created each render.
	const execute = useCallback(async (...args) => {
		try {
			setLoading(true);
			setError(null);
			
			// No memory cache - always fetch fresh data
			
			// Don't serve cached data - only use fresh API data
			
			const result = await serviceMethod(...args);
			const responseData = result.data ?? result;
			setData(responseData);
			
			// No caching - always fetch fresh data
			
			return result;
		} catch (err) {
			const apiErr = handleApiError(err);
			setError(apiErr);
			
			// No fallback data - let the error propagate
			console.log('❌ API Error - no fallback data available');
			
			throw apiErr;
		} finally {
			setLoading(false);
		}
	}, dependencies);

	useEffect(() => {
		if (immediate) {
			execute();
		}
	}, dependencies); // Only depend on the actual dependencies, not execute

	return { data, loading, error, execute };
}


