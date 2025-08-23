import { useState, useEffect, useCallback } from 'react';
import { getCachedValue, setCachedValue } from '../services/storage/cacheStorage';
import { handleApiError } from '../utils/api/errorHandler';

export function useApi(serviceMethod, dependencies = [], options = {}) {
	const [data, setData] = useState(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);

	const { immediate = true, cacheKey = null, cacheTtlMs = 60_000 } = options;

	// Only depend on the caller-provided dependencies so callers control
	// when the fetch should re-run. Avoid depending on the inline
	// `serviceMethod` identity which is often re-created each render.
	const execute = useCallback(async (...args) => {
		try {
			setLoading(true);
			setError(null);
			// Serve cached value if present while we fetch fresh data
			if (cacheKey) {
				const cached = getCachedValue(cacheKey);
				if (cached != null) setData(cached);
			}
			const result = await serviceMethod(...args);
			setData(result.data ?? result);
			if (cacheKey) setCachedValue(cacheKey, result.data ?? result, cacheTtlMs);
			return result;
		} catch (err) {
			const apiErr = handleApiError(err);
			setError(apiErr);
			throw apiErr;
		} finally {
			setLoading(false);
		}
	}, [...dependencies]);

	useEffect(() => {
		if (immediate) {
			execute();
		}
	// Depend only on immediate and the stable `execute` function. The
	// caller controls re-fetches by passing `dependencies` which are
	// already included in the `execute` callback deps.
	}, [immediate, execute]);

	return { data, loading, error, execute, refetch: execute };
}


