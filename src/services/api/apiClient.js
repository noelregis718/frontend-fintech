import axios from 'axios';
import { getToken, getRefreshToken, setToken, setRefreshToken, removeToken, removeRefreshToken } from '../storage/tokenStorage';

const API_BASE_URL = process.env.REACT_APP_API_URL || '/api';

const apiClient = axios.create({
	baseURL: API_BASE_URL,
	timeout: 10000,
	headers: { 'Content-Type': 'application/json' }
});

apiClient.interceptors.request.use(
	(config) => {
		const token = getToken();
		if (token) {
			config.headers.Authorization = `Bearer ${token}`;
		}
		return config;
	},
	(error) => Promise.reject(error)
);

let isRefreshing = false;
let pendingRequests = [];

apiClient.interceptors.response.use(
	(response) => response,
	(error) => {
		const { status, config } = error.response || {};
		if (status) {
			// Dev visibility for failing requests
			// eslint-disable-next-line no-console
			console.warn('[api] error', status, config?.url, error?.response?.data);
		}
		if (status === 401 && !config.__isRetryRequest) {
			if (isRefreshing) {
				return new Promise((resolve, reject) => {
					pendingRequests.push({ resolve, reject });
				});
			}
			isRefreshing = true;
			const refreshToken = getRefreshToken();
			if (!refreshToken) {
				removeToken();
				removeRefreshToken();
				if (!(process.env.NODE_ENV === 'development' && process.env.REACT_APP_MSW !== 'false')) {
					window.location.href = '/login';
				}
				return Promise.reject(error);
			}
			return axios.post(`${API_BASE_URL}/auth/refresh`, { refresh_token: refreshToken })
				.then((res) => {
					const newAccess = res?.data?.tokens?.access_token;
					const newRefresh = res?.data?.tokens?.refresh_token;
					if (newAccess) setToken(newAccess);
					if (newRefresh) setRefreshToken(newRefresh);
					pendingRequests.forEach(pr => pr.resolve());
					pendingRequests = [];
					config.__isRetryRequest = true;
					return apiClient(config);
				})
				.catch((e) => {
					pendingRequests.forEach(pr => pr.reject(e));
					pendingRequests = [];
					removeToken();
					removeRefreshToken();
					if (!(process.env.NODE_ENV === 'development' && process.env.REACT_APP_MSW !== 'false')) {
						window.location.href = '/login';
					}
					return Promise.reject(e);
				})
				.finally(() => { isRefreshing = false; });
		}
		return Promise.reject(error);
	}
);

export default apiClient;


