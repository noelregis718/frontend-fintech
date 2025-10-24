import axios from 'axios';
import { getToken, getRefreshToken, setToken, setRefreshToken, removeToken, removeRefreshToken, clearAllTokens } from '../storage/tokenStorage';
import { ENV } from '../../config/environment';
import { API_CONFIG } from '../../config/api';

// Use backend API via nginx proxy
const API_BASE_URL = ENV.apiUrl || 'https://ankfin.com/api/';

// Debug: Log the final API base URL
console.log('🔍 Final API Base URL:', API_BASE_URL);
console.log('🔍 ENV.useMsw:', ENV.useMsw);
console.log('🔍 API_CONFIG.baseURL:', API_CONFIG.baseURL);
console.log('🔍 ENV.apiUrl:', ENV.apiUrl);

console.log('🚀 API Client initialized with:', {
	baseURL: API_BASE_URL,
	environment: ENV.nodeEnv,
	useMsw: ENV.useMsw,
	usePostmanMock: ENV.usePostmanMock
});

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
		console.log(`⏳ Throttling request, waiting ${waitTime}ms...`);
		await new Promise(resolve => setTimeout(resolve, waitTime));
	}

	lastRequestTime = Date.now();

	console.log('🔍 ThrottleRequest config:', config);

	// Use the original axios instance with the same baseURL as apiClient
	return axios({
		...config,
		baseURL: API_BASE_URL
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
			console.log(`🔄 Rate limit hit (attempt ${attempt + 1}/${RATE_LIMIT_CONFIG.maxRetries + 1}), waiting ${Math.round(delay)}ms...`);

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
	timeout: 30000, // Increased timeout for real backend API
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
    console.log('🧊 De-duplicated in-flight request:', key);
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
		const token = getToken();

		// Enhanced debug authentication
		console.log(`🔐 Auth check for ${config.method?.toUpperCase()} ${config.url}:`, {
			token: token ? '✅ Present' : '❌ Missing',
			tokenPreview: token ? `${token.substring(0, 20)}...` : 'None',
			tokenLength: token ? token.length : 0,
			hasToken: !!token,
			url: config.url,
			method: config.method
		});

		if (token) {
			config.headers.Authorization = `Bearer ${token}`;
			console.log(`✅ Authorization header set: Bearer ${token.substring(0, 20)}...`);
		} else {
			console.warn(`⚠️ No token found for request: ${config.method?.toUpperCase()} ${config.url}`);
			console.warn(`⚠️ Available localStorage keys:`, Object.keys(localStorage));
		}

		// Add request logging for debugging
		console.log(`🚀 API Request: ${config.method?.toUpperCase()} ${config.url}`, {
			baseURL: config.baseURL,
			fullURL: `${config.baseURL}${config.url}`,
			headers: config.headers,
			data: config.data,
			method: config.method
		});

		// Log the actual request being made
		console.log(`🔍 Making ${config.method?.toUpperCase()} request to: ${config.baseURL}${config.url}`);

		// Check if URL is being modified
		if (config.url && config.url.includes(':1')) {
			console.error('🚨 MALFORMED URL DETECTED:', config.url);
			console.error('🚨 Config object:', config);
			console.error('🚨 Full URL would be:', `${config.baseURL}${config.url}`);
		}

		// Log the final request configuration with detailed headers
		console.log('🔍 Final request config:', {
			method: config.method,
			url: config.url,
			baseURL: config.baseURL,
			fullURL: `${config.baseURL}${config.url}`,
			headers: config.headers,
			authorizationHeader: config.headers.Authorization ? '✅ Present' : '❌ Missing'
		});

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
		// Add response logging for debugging
		console.log(`✅ API Response: ${response.status} ${response.config.url}`, {
			data: response.data
		});

		return response;
	},
	async (error) => {
		console.error('❌ Response Error:', {
			message: error.message,
			status: error.response?.status,
			statusText: error.response?.statusText,
			url: error.config?.url,
			baseURL: error.config?.baseURL,
			fullURL: error.config ? `${error.config.baseURL}${error.config.url}` : 'Unknown',
			data: error.response?.data,
			headers: error.response?.headers
		});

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

		// Handle 400 Bad Request errors - don't retry, just log and pass through
		if (error.response?.status === 400) {
			console.error('❌ Bad Request (400) - not retrying:', error.response?.data);
			// Don't retry 400 errors, just pass them through
		}

		// Handle 401 Unauthorized errors with proper queue pattern
		if (error.response?.status === 401 && !error.config.__isRetryRequest) {
			console.log('🔐 Unauthorized, attempting token refresh...');
			console.log('🔄 Automatic token refresh triggered for endpoint:', error.config?.url);

			// If already refreshing, queue this request
			if (isRefreshing) {
				return new Promise((resolve, reject) => {
					pendingRequests.push({ resolve, reject, config: error.config });
				});
			}

			isRefreshing = true;
			const refreshToken = getRefreshToken();

			if (refreshToken) {
				try {
					const response = await apiClient.post('/auth/refresh', { refreshToken: refreshToken });
					// Handle different response structures (supports nested tokens)
					const root = response?.data?.data || response?.data || {};
					const tokensNode = root.tokens || root.token || {};
					const access_token =
						root.access_token ||
						root.token ||
						tokensNode.access_token ||
						tokensNode.token || null;
					const refresh_token =
						root.refresh_token ||
						root.refreshToken ||
						tokensNode.refresh_token ||
						tokensNode.refreshToken ||
						refreshToken;

					if (!access_token) {
						throw new Error('No access token in refresh response');
					}

					setToken(access_token);
					if (refresh_token !== refreshToken) {
						setRefreshToken(refresh_token);
					}
					
					console.log('✅ Token refresh successful - retrying original request');
					console.log('🔄 New access token set:', access_token ? `${access_token.substring(0, 20)}...` : 'null');

					// Resolve all queued requests with retried responses
					pendingRequests.forEach(({ resolve, reject, config: queuedConfig }) => {
						queuedConfig.__isRetryRequest = true;
						queuedConfig.headers.Authorization = `Bearer ${access_token}`;
						apiClient(queuedConfig).then(resolve).catch(reject);
					});
					pendingRequests = [];

					// Retry the original request
					error.config.__isRetryRequest = true;
					error.config.headers.Authorization = `Bearer ${access_token}`;
					return apiClient(error.config);
				} catch (refreshError) {
					console.error('❌ Token refresh failed:', refreshError);

					// Reject all queued requests
					pendingRequests.forEach(({ reject }) => reject(refreshError));
					pendingRequests = [];

					clearAllTokens();

					// Redirect to sign-in tab
					if (typeof window !== 'undefined') {
						window.location.href = '/signup?tab=signin';
					}
				} finally {
					isRefreshing = false;
				}
			} else {
				isRefreshing = false;
				// No refresh token available, redirect to sign-in tab
				if (typeof window !== 'undefined') {
					window.location.href = '/signup?tab=signin';
				}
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


