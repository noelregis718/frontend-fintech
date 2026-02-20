import axios from 'axios';
import { getToken, clearAllTokens } from '../storage/tokenStorage';
import { ENV } from '../../config/environment';
import { API_CONFIG } from '../../config/api';
import tokenRefreshService from '../auth/tokenRefreshService';

axios.defaults.withCredentials = true;

// Use backend API via nginx proxy
const API_BASE_URL = ENV.apiUrl || 'https://ankfin.com/api/';

// Redundant logging removed.

// Rate limiting configuration for real backend API
const RATE_LIMIT_CONFIG = {
	maxRetries: 3,
	baseDelay: 2000, // 2 seconds
	maxDelay: 10000, // 10 seconds
	backoffMultiplier: 2,
};

// Request throttling to prevent rate limits
let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL = 1000; // 1 second between requests

// Refresh token queue management
let isRefreshing = false;
let pendingRequests = [];

// Calculate delay with exponential backoff
const calculateDelay = (attempt) => {
	const baseDelay = RATE_LIMIT_CONFIG.baseDelay * Math.pow(RATE_LIMIT_CONFIG.backoffMultiplier, attempt);
	return Math.min(baseDelay, RATE_LIMIT_CONFIG.maxDelay);
};

// Throttle requests to prevent rate limiting
const throttleRequest = async (config) => {
	const now = Date.now();
	const timeSinceLastRequest = now - lastRequestTime;

	if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
		const waitTime = MIN_REQUEST_INTERVAL - timeSinceLastRequest;
		await new Promise(resolve => setTimeout(resolve, waitTime));
	}

	lastRequestTime = Date.now();

	// Use the original axios instance with the same baseURL as apiClient
	return axios({
		...config,
		baseURL: API_BASE_URL,
		withCredentials: true
	});
};

// Retry mechanism for 429 errors only
const retryWithBackoff = async (config, attempt = 0) => {
	try {
		return await throttleRequest(config);
	} catch (error) {
		// Only retry for 429 errors, not for 400 or other errors
		if (error.response?.status === 429 && attempt < RATE_LIMIT_CONFIG.maxRetries) {
			const delay = calculateDelay(attempt);

			// Wait before retrying
			await new Promise(resolve => setTimeout(resolve, delay));
			return retryWithBackoff(config, attempt + 1);
		}
		// For all other errors (including 400), don't retry
		throw error;
	}
};

const apiClient = axios.create({
	baseURL: API_BASE_URL, // Use environment-based API URL
	timeout: 300000, // Increased timeout for real backend API (300s)
	withCredentials: true,
	headers: {
		'Content-Type': 'application/json'
	}
});

// In-flight request de-duplication to prevent duplicate concurrent calls
// Keyed by method + url + body payload (stringified)
const inFlightRequests = new Map();

const originalRequest = apiClient.request.bind(apiClient);
apiClient.request = function dedupedRequest(config) {
  // Build a stable key for the request
  const method = (config.method || 'get').toLowerCase();
  const url = `${config.baseURL || API_BASE_URL}${config.url}`;
  const data = config.data ? (typeof config.data === 'string' ? config.data : JSON.stringify(config.data)) : '';
  const params = config.params ? JSON.stringify(config.params) : '';
  const key = `${method}:${url}:${data}:${params}`;

  if (inFlightRequests.has(key)) {
    return inFlightRequests.get(key);
  }

  const promise = originalRequest(config)
    .finally(() => {
      inFlightRequests.delete(key);
    });

  inFlightRequests.set(key, promise);
  return promise;
};

// Simple request interceptor
apiClient.interceptors.request.use(
	(config) => {
		config.withCredentials = true;

		if (!config.headers) {
			config.headers = {};
		}

		if (config.skipAuthRefresh) {
			console.log(`🔄 Refresh token request detected for ${config.url} - skipping auth header injection`);
			return config;
		}

		const token = getToken();

		if (token) {
			config.headers.Authorization = `Bearer ${token}`;
		}

		return config;
	},
	(error) => {
		console.error('❌ Request Error:', error);
		return Promise.reject(error);
	}
);

// Enhanced response interceptor with proper refresh token queue handling
apiClient.interceptors.response.use(
	(response) => {
		return response;
	},
	async (error) => {
		if (error.config?.skipAuthRefresh) {
			console.warn('⚠️ Refresh token request failed, skipping automatic retry to prevent loop.');
			return Promise.reject(error);
		}

		// Handle 429 Rate Limit errors
		if (error.response?.status === 429) {
			const retryAfter = error.response.headers['retry-after'];
			console.log(`🔄 Rate limit exceeded. Retry after: ${retryAfter}s`);

			// Use retry-after header if available, otherwise use exponential backoff
			const delay = retryAfter ? parseInt(retryAfter) * 1000 : calculateDelay(0);

			await new Promise(resolve => setTimeout(resolve, delay));

			// Retry the request
			return retryWithBackoff(error.config);
		}

		// Handle 400 Bad Request errors - pass through
		if (error.response?.status === 400) {
			// Don't retry 400 errors, just pass them through
		}

		// Handle 401 Unauthorized errors - use tokenRefreshService for coordination
		if (error.response?.status === 401 && !error.config.__isRetryRequest) {

			// If already refreshing, queue this request
			if (isRefreshing) {
				return new Promise((resolve, reject) => {
					pendingRequests.push({ resolve, reject, config: error.config });
				});
			}

			isRefreshing = true;

			try {
				// Use tokenRefreshService to perform refresh (it handles all the logic)
				const refreshResult = await tokenRefreshService.performTokenRefresh();
				
				if (!refreshResult || !refreshResult.access_token) {
					throw new Error('Token refresh failed - no new access token');
				}

				const newAccessToken = refreshResult.access_token;
				
				console.log('✅ Token refresh successful via service - retrying original request');
				
				// Resolve all queued requests with new token
				pendingRequests.forEach(({ resolve, reject, config: queuedConfig }) => {
					queuedConfig.__isRetryRequest = true;
					if (!queuedConfig.headers) {
						queuedConfig.headers = {};
					}
					queuedConfig.headers.Authorization = `Bearer ${newAccessToken}`;
					apiClient(queuedConfig).then(resolve).catch(reject);
				});
				pendingRequests = [];

				// Retry the original request with new token
				error.config.__isRetryRequest = true;
				if (!error.config.headers) {
					error.config.headers = {};
				}
				error.config.headers.Authorization = `Bearer ${newAccessToken}`;
				return apiClient(error.config);
				
			} catch (refreshError) {
				console.error('❌ Token refresh failed in interceptor:', refreshError);

				// Reject all queued requests
				pendingRequests.forEach(({ reject }) => reject(refreshError));
				pendingRequests = [];

				// Clear tokens and redirect (tokenRefreshService already handles this, but ensure it happens)
				clearAllTokens();
				
				if (typeof window !== 'undefined') {
					window.location.href = '/signup?tab=signin';
				}
			} finally {
				isRefreshing = false;
			}
		}

		if (error.response) {
			const status = error.response.status;
			const possibleMessage = [
				error.response?.data?.code,
				error.response?.data?.error,
				error.response?.data?.message
			].find(value => typeof value === 'string');

			if ([401, 403].includes(status) && possibleMessage && possibleMessage.toLowerCase().includes('revok')) {
				console.warn('🚪 Token revocation detected. Clearing credentials and redirecting to login.');
				clearAllTokens();
				if (typeof window !== 'undefined') {
					window.location.href = '/signup?tab=signin';
				}
				return Promise.reject(error);
			}
		}

		// Handle network errors
		if (!error.response) {
			console.error('🌐 Network error - no response received');
		}

		return Promise.reject(error);
	}
);

// Remove throttling override to prevent URL malformation
// The apiClient will use the standard axios methods with the configured baseURL

export default apiClient;


