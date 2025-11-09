import { getToken, getRefreshToken, setToken, setRefreshToken, removeToken, removeRefreshToken } from '../storage/tokenStorage';
import { AuthService } from '../api/authService';
import { extractTokensFromResponse } from '../../utils/tokenUtils';
import cacheManager from '../../utils/cacheManager';

/**
 * Improved Token Refresh Service
 * Handles automatic token refresh with both proactive (timer-based) and reactive (401-based) refresh
 */
class TokenRefreshService {
	constructor() {
		this.refreshTimer = null;
		this.isRefreshing = false;
		this.refreshPromise = null;
		this.subscribers = [];
		this.lastRefreshTime = null;
		this.visibilityHandler = null;
		this.lastIssuedRefreshToken = null;
		
		// Refresh token 5 minutes before expiration (more conservative buffer)
		this.REFRESH_BUFFER_MS = 5 * 60 * 1000; // 5 minutes
		
		// Minimum time between refresh attempts (prevent rapid retries)
		this.MIN_REFRESH_INTERVAL_MS = 60 * 1000; // 1 minute
		
		// Fallback token lifetime if we can't parse expiration
		this.DEFAULT_TOKEN_LIFETIME_MS = 15 * 60 * 1000; // 15 minutes
		
		// Setup visibility change listener to refresh when user returns to tab
		this.setupVisibilityListener();
		
		console.log('🔄 TokenRefreshService initialized');
	}

	/**
	 * Subscribe to token refresh events
	 */
	subscribe(callback) {
		this.subscribers.push(callback);
		return () => {
			this.subscribers = this.subscribers.filter(sub => sub !== callback);
		};
	}

	/**
	 * Notify all subscribers
	 */
	notifySubscribers(tokens) {
		this.subscribers.forEach(callback => {
			try {
				callback(tokens);
			} catch (error) {
				console.error('❌ Error in token refresh subscriber:', error);
			}
		});
	}

	/**
	 * Parse JWT token expiration
	 */
	parseTokenExpiration(token) {
		try {
			if (!token) return null;
			
			const parts = token.split('.');
			if (parts.length !== 3) return null;
			
			const base64Url = parts[1];
			const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
			const jsonPayload = decodeURIComponent(
				atob(base64)
					.split('')
					.map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
					.join('')
			);
			
			const payload = JSON.parse(jsonPayload);
			return payload.exp ? payload.exp * 1000 : null;
		} catch (error) {
			console.error('❌ Error parsing token expiration:', error);
			return null;
		}
	}

	/**
	 * Check if token is expired or about to expire
	 */
	isTokenExpiringSoon(token) {
		const expirationTime = this.parseTokenExpiration(token);
		if (!expirationTime) return true; // If we can't parse, assume it needs refresh
		
		const now = Date.now();
		const timeUntilExpiration = expirationTime - now;
		return timeUntilExpiration <= this.REFRESH_BUFFER_MS;
	}

	/**
	 * Calculate refresh time based on token expiration
	 */
	calculateRefreshTime(token) {
		const expirationTime = this.parseTokenExpiration(token);
		
		if (expirationTime) {
			const now = Date.now();
			const timeUntilExpiration = expirationTime - now;
			const timeUntilRefresh = timeUntilExpiration - this.REFRESH_BUFFER_MS;
			
			// If token expires very soon, refresh immediately (but wait at least 1 second)
			if (timeUntilRefresh <= 0) {
				return 1000; // 1 second minimum
			}
			
			return timeUntilRefresh;
		}
		
		// Fallback: refresh after 10 minutes if we can't parse expiration
		return this.DEFAULT_TOKEN_LIFETIME_MS - this.REFRESH_BUFFER_MS;
	}

	/**
	 * Start automatic token refresh timer
	 */
	startAutomaticRefresh() {
		const token = getToken();
		
		if (!token) {
			console.log('❌ Missing access token, cannot start automatic refresh');
			return;
		}

		// Clear any existing timer
		this.stopAutomaticRefresh();

		// Check if token needs immediate refresh
		if (this.isTokenExpiringSoon(token)) {
			console.log('🔄 Token expiring soon, refreshing immediately...');
			this.performTokenRefresh();
			return;
		}

		// Calculate when to refresh
		const refreshTime = this.calculateRefreshTime(token);
		
		console.log(`⏰ Scheduling token refresh in ${Math.round(refreshTime / 1000 / 60)} minutes`);
		
		this.refreshTimer = setTimeout(() => {
			console.log('⏰ Timer triggered - refreshing token...');
			this.performTokenRefresh();
		}, refreshTime);
	}

	/**
	 * Stop automatic refresh timer
	 */
	stopAutomaticRefresh() {
		if (this.refreshTimer) {
			clearTimeout(this.refreshTimer);
			this.refreshTimer = null;
			console.log('🛑 Stopped automatic token refresh');
		}
	}

	/**
	 * Perform token refresh (with rate limiting protection)
	 */
	async performTokenRefresh() {
		// Prevent rapid successive refresh attempts
		const now = Date.now();
		if (this.lastRefreshTime && (now - this.lastRefreshTime) < this.MIN_REFRESH_INTERVAL_MS) {
			console.log('⏳ Refresh too soon, skipping...');
			// Reschedule for later
			setTimeout(() => this.startAutomaticRefresh(), this.MIN_REFRESH_INTERVAL_MS);
			return null;
		}

		// If already refreshing, return the existing promise
		if (this.isRefreshing) {
			console.log('🔄 Refresh already in progress, waiting...');
			return this.refreshPromise;
		}

		this.isRefreshing = true;
		this.lastRefreshTime = now;
		
		this.refreshPromise = this._doTokenRefresh();
		
		try {
			const result = await this.refreshPromise;
			return result;
		} finally {
			this.isRefreshing = false;
			this.refreshPromise = null;
		}
	}

	/**
	 * Internal method to perform actual token refresh
	 */
	async _doTokenRefresh() {
		const refreshToken = getRefreshToken();
		
		if (!refreshToken) {
			console.log('ℹ️ No client-stored refresh token found. Assuming secure cookie/session-based flow.');
		}
		
		try {
			console.log('🔄 Calling refresh token API...');
			const response = await AuthService.refreshToken(refreshToken);
			
			// Extract tokens
			const { accessToken: newAccessToken, refreshToken: newRefreshToken, user } = extractTokensFromResponse(response);
			
			if (!newAccessToken) {
				throw new Error('No access token in refresh response');
			}
			
			console.log('✅ Token refresh successful');
			
			// Update tokens
			setToken(newAccessToken);
			if (newRefreshToken) {
				if (this.lastIssuedRefreshToken && this.lastIssuedRefreshToken === newRefreshToken) {
					console.warn('⚠️ Refresh token reused by backend. Consider enabling rotation on server to mitigate replay risk.');
				}
				setRefreshToken(newRefreshToken);
				this.lastIssuedRefreshToken = newRefreshToken;
			} else {
				console.log('ℹ️ No refresh token returned; relying on secure cookie rotation.');
				this.lastIssuedRefreshToken = null;
			}
			
			// Notify subscribers
			this.notifySubscribers({
				access_token: newAccessToken,
				refresh_token: newRefreshToken || refreshToken || null,
				user: user || null
			});
			
			// Schedule next refresh
			this.startAutomaticRefresh();
			
			return {
				access_token: newAccessToken,
				refresh_token: newRefreshToken || refreshToken || null,
				user: user || null
			};
			
		} catch (error) {
			console.error('❌ Token refresh failed:', error);
			
			const status = error.response?.status;
			
			if (status === 401) {
				// Refresh token expired
				this.handleRefreshFailure('Refresh token expired');
			} else if (status === 429) {
				// Rate limited - retry later
				console.log('⚠️ Rate limited, retrying in 5 minutes...');
				setTimeout(() => {
					this.startAutomaticRefresh();
				}, 5 * 60 * 1000);
			} else {
				// Network or other error - retry after a delay
				console.log('⚠️ Refresh error, retrying in 2 minutes...');
				setTimeout(() => {
					this.startAutomaticRefresh();
				}, 2 * 60 * 1000);
			}
			
			return null;
		}
	}

	/**
	 * Handle refresh failure
	 */
	handleRefreshFailure(reason) {
		console.log('🚪 Token refresh failed:', reason);
		
		// Clear cache
		const currentUserId = cacheManager.getCurrentUserId();
		if (currentUserId) {
			cacheManager.clearUserCache(currentUserId);
		}
		
		// Clear tokens
		removeToken();
		removeRefreshToken();
		this.lastIssuedRefreshToken = null;
		
		// Stop refresh
		this.stopAutomaticRefresh();
		
		// Notify subscribers
		this.notifySubscribers({ logout: true, reason });
		
		// Redirect to login
		if (typeof window !== 'undefined') {
			window.location.href = '/signup?tab=signin';
		}
	}

	/**
	 * Manually trigger refresh
	 */
	async refreshNow() {
		console.log('🔄 Manual token refresh requested');
		return this.performTokenRefresh();
	}

	/**
	 * Check if refresh token is valid
	 */
	isRefreshTokenValid() {
		const refreshToken = getRefreshToken();
		if (!refreshToken) return true;
		
		const expirationTime = this.parseTokenExpiration(refreshToken);
		if (!expirationTime) return true; // Can't parse, assume valid
		
		return expirationTime > Date.now();
	}

	/**
	 * Get refresh status
	 */
	getRefreshStatus() {
		const token = getToken();
		const refreshToken = getRefreshToken();
		const tokenExpiration = this.parseTokenExpiration(token);
		
		return {
			hasAccessToken: !!token,
			hasRefreshToken: !!refreshToken,
			isRefreshTokenValid: this.isRefreshTokenValid(),
			accessTokenExpiration: tokenExpiration ? new Date(tokenExpiration).toISOString() : null,
			isTimerActive: !!this.refreshTimer,
			isRefreshing: this.isRefreshing,
			lastRefreshTime: this.lastRefreshTime ? new Date(this.lastRefreshTime).toISOString() : null
		};
	}

	/**
	 * Reset timer (call when tokens updated externally)
	 */
	resetTimer() {
		console.log('🔄 Resetting token refresh timer');
		this.stopAutomaticRefresh();
		this.startAutomaticRefresh();
	}

	/**
	 * Setup visibility change listener to refresh token when user returns to tab
	 */
	setupVisibilityListener() {
		if (typeof document === 'undefined') return;
		
		this.visibilityHandler = () => {
			if (!document.hidden) {
				// User returned to tab - check if token needs refresh
				const token = getToken();
				if (token && this.isTokenExpiringSoon(token)) {
					console.log('👁️ User returned to tab, token expiring soon - refreshing...');
					this.performTokenRefresh();
				} else {
					// Reset timer to ensure it's still running
					this.startAutomaticRefresh();
				}
			}
		};
		
		document.addEventListener('visibilitychange', this.visibilityHandler);
	}

	/**
	 * Remove visibility listener
	 */
	removeVisibilityListener() {
		if (this.visibilityHandler && typeof document !== 'undefined') {
			document.removeEventListener('visibilitychange', this.visibilityHandler);
			this.visibilityHandler = null;
		}
	}

	/**
	 * Cleanup
	 */
	destroy() {
		this.stopAutomaticRefresh();
		this.removeVisibilityListener();
		this.subscribers = [];
		this.isRefreshing = false;
		this.refreshPromise = null;
		console.log('🗑️ Token refresh service destroyed');
	}
}

// Singleton instance
const tokenRefreshService = new TokenRefreshService();

export default tokenRefreshService;
