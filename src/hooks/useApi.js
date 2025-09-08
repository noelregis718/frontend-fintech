import { useState, useEffect, useCallback, useRef } from 'react';
import { handleApiError } from '../utils/api/errorHandler';

export function useApi(serviceMethod, dependencies = [], options = {}) {
	const [data, setData] = useState(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);
	const abortControllerRef = useRef(null);

	const { immediate = true } = options;

	// Only depend on the caller-provided dependencies so callers control
	// when the fetch should re-run. Avoid depending on the inline
	// `serviceMethod` identity which is often re-created each render.
	const execute = useCallback(async (...args) => {
		// Cancel any existing request
		if (abortControllerRef.current) {
			abortControllerRef.current.abort();
		}

		// Create new AbortController for this request
		abortControllerRef.current = new AbortController();

		try {
			setLoading(true);
			setError(null);
			
			// Call the service method with the provided arguments
			const result = await serviceMethod(...args);
			const responseData = result.data ?? result;
			
			// Only update state if the request wasn't cancelled
			if (!abortControllerRef.current.signal.aborted) {
				setData(responseData);
			}
			
			// No caching - always fetch fresh data
			
			return result;
		} catch (err) {
			// Don't update state if the request was cancelled
			if (abortControllerRef.current?.signal.aborted) {
				console.log('🔄 Request was cancelled');
				return;
			}

			const apiErr = handleApiError(err);
			setError(apiErr);
			
			// Log the error but don't throw to prevent uncaught promise rejections
			console.log('❌ API Error - no fallback data available:', apiErr.message);
			
			// Return null instead of throwing to prevent uncaught promise rejections
			return null;
		} finally {
			// Only update loading state if the request wasn't cancelled
			if (!abortControllerRef.current?.signal.aborted) {
				setLoading(false);
			}
		}
	}, dependencies);

	useEffect(() => {
		if (immediate) {
			execute();
		}

		// Cleanup function to cancel any in-flight requests when component unmounts
		// or dependencies change
		return () => {
			if (abortControllerRef.current) {
				abortControllerRef.current.abort();
			}
		};
	}, [immediate, ...dependencies]); // Depend on dependencies directly, not execute

	return { data, loading, error, execute };
}


