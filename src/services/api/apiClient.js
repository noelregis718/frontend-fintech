import axios from 'axios';
import { getToken, getRefreshToken, setToken, setRefreshToken, removeToken, removeRefreshToken } from '../storage/tokenStorage';
import { ENV } from '../../config/environment';
import { API_CONFIG } from '../../config/api';

// Use relative URL when MSW is enabled, otherwise use real backend
const API_BASE_URL = ENV.useMsw ? '/api' : (API_CONFIG.baseURL || ENV.apiUrl || 'http://3.83.201.164:3003/api');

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
  return axios(config);
};

// Retry mechanism for 429 errors
const retryWithBackoff = async (config, attempt = 0) => {
  try {
    return await throttleRequest(config);
  } catch (error) {
    if (error.response?.status === 429 && attempt < RATE_LIMIT_CONFIG.maxRetries) {
      const delay = calculateDelay(attempt);
      console.log(`🔄 Rate limit hit (attempt ${attempt + 1}/${RATE_LIMIT_CONFIG.maxRetries + 1}), waiting ${Math.round(delay)}ms...`);
      
      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, delay));
      return retryWithBackoff(config, attempt + 1);
    }
    throw error;
  }
};

const apiClient = axios.create({
	baseURL: API_BASE_URL,
	timeout: 30000, // Increased timeout for real backend API
	headers: { 
		'Content-Type': 'application/json'
	}
});

// Simple request interceptor
apiClient.interceptors.request.use(
	(config) => {
		const token = getToken();
		
		// Debug authentication
		if (ENV.nodeEnv === 'development') {
			console.log(`🔐 Auth check for ${config.method?.toUpperCase()} ${config.url}:`, {
				token: token ? '✅ Present' : '❌ Missing',
				tokenPreview: token ? `${token.substring(0, 20)}...` : 'None'
			});
		}
		
		if (token) {
			config.headers.Authorization = `Bearer ${token}`;
		} else {
			console.warn(`⚠️ No token found for request: ${config.method?.toUpperCase()} ${config.url}`);
		}

		// Add request logging for debugging
		console.log(`🚀 API Request: ${config.method?.toUpperCase()} ${config.url}`, {
			baseURL: config.baseURL,
			headers: config.headers,
			data: config.data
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
		console.error('❌ Response Error:', error);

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

		// Handle 401 Unauthorized errors with proper queue pattern
		if (error.response?.status === 401 && !error.config.__isRetryRequest) {
			console.log('🔐 Unauthorized, attempting token refresh...');
			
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
					const response = await apiClient.post('/auth/refresh', { refresh_token: refreshToken });
					const { access_token, refresh_token } = response.data;
					
					setToken(access_token);
					setRefreshToken(refresh_token);
					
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
					
					removeToken();
					removeRefreshToken();
					
					// Simple redirect to login
					if (typeof window !== 'undefined') {
						window.location.href = '/login';
					}
				} finally {
					isRefreshing = false;
				}
			} else {
				isRefreshing = false;
				// No refresh token available, redirect to login
				if (typeof window !== 'undefined') {
					window.location.href = '/login';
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

// Override axios methods to use throttling
apiClient.get = (url, config) => throttleRequest({ ...config, method: 'GET', url });
apiClient.post = (url, data, config) => throttleRequest({ ...config, method: 'POST', url, data });
apiClient.put = (url, data, config) => throttleRequest({ ...config, method: 'PUT', url, data });
apiClient.delete = (url, config) => throttleRequest({ ...config, method: 'DELETE', url });

export default apiClient;


