import { useState, useEffect, useCallback } from 'react';
import { getCachedValue, setCachedValue } from '../services/storage/cacheStorage';
import { handleApiError } from '../utils/api/errorHandler';

// Simple in-memory cache to reduce API calls
const memoryCache = new Map();
const CACHE_TTL = 30000; // 30 seconds

// Fallback data for when API fails
const getFallbackData = (endpoint) => {
  switch (endpoint) {
    case 'transactions':
      return [
        {
          id: '1',
          amount: 1250.00,
          description: 'Salary Deposit',
          category: 'income',
          date: new Date().toISOString(),
          type: 'credit'
        },
        {
          id: '2',
          amount: 85.50,
          description: 'Grocery Store',
          category: 'food',
          date: new Date().toISOString(),
          type: 'debit'
        }
      ];
    case 'goals':
      return [
        {
          id: '1',
          name: 'Emergency Fund',
          target_amount: 10000,
          current_amount: 6500,
          progress: 65
        }
      ];
    case 'bills':
      return [
        {
          id: '1',
          name: 'Electric Bill',
          amount: 125.00,
          due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          status: 'upcoming'
        }
      ];
    case 'cashflow':
      return {
        current_balance: 5247.85,
        forecast: [
          {
            date: '2024-02-01',
            projected_balance: 5247.85,
            income: 5000,
            expenses: 2152.15,
            net_change: 2847.85
          }
        ],
        summary: {
          total_income: 10000,
          total_expenses: 6299.85,
          net_cash_flow: 3700.15
        }
      };
    default:
      return null;
  }
};

export function useApi(serviceMethod, dependencies = [], options = {}) {
	const [data, setData] = useState(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);

	const { immediate = true, cacheKey = null, cacheTtlMs = CACHE_TTL } = options;

	// Only depend on the caller-provided dependencies so callers control
	// when the fetch should re-run. Avoid depending on the inline
	// `serviceMethod` identity which is often re-created each render.
	const execute = useCallback(async (...args) => {
		try {
			setLoading(true);
			setError(null);
			
			// Check memory cache first
			if (cacheKey && memoryCache.has(cacheKey)) {
				const cached = memoryCache.get(cacheKey);
				if (Date.now() - cached.timestamp < cacheTtlMs) {
					setData(cached.data);
					setLoading(false);
					return cached.data;
				} else {
					memoryCache.delete(cacheKey);
				}
			}
			
			// Serve cached value if present while we fetch fresh data
			if (cacheKey) {
				const cached = getCachedValue(cacheKey);
				if (cached != null) setData(cached);
			}
			
			const result = await serviceMethod(...args);
			const responseData = result.data ?? result;
			setData(responseData);
			
			// Cache the result
			if (cacheKey) {
				setCachedValue(cacheKey, responseData, cacheTtlMs);
				memoryCache.set(cacheKey, {
					data: responseData,
					timestamp: Date.now()
				});
			}
			
			return result;
		} catch (err) {
			const apiErr = handleApiError(err);
			setError(apiErr);
			
			// If it's a rate limit error, try to serve cached data
			if (apiErr.isRateLimit && cacheKey) {
				const cached = getCachedValue(cacheKey);
				if (cached != null) {
					setData(cached);
					console.log('📦 Serving cached data due to rate limit');
				}
			}
			
			throw apiErr;
		} finally {
			setLoading(false);
		}
	}, dependencies);

	useEffect(() => {
		if (immediate) {
			execute();
		}
	}, [execute, immediate]);

	return { data, loading, error, execute };
}


