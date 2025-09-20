import { getToken, getRefreshToken, setToken, setRefreshToken, removeToken, removeRefreshToken } from '../storage/tokenStorage';
import { AuthService } from '../api/authService';
import { extractTokensFromResponse } from '../../utils/tokenUtils';
import cacheManager from '../../utils/cacheManager';

class TokenRefreshService {
	constructor() {
		this.refreshTimer = null;
		this.isRefreshing = false;
		this.refreshPromise = null;
		this.subscribers = [];
		
		// Token expiration buffer - refresh 3 minutes before expiration
		this.REFRESH_BUFFER_MS = 3 * 60 * 1000; // 3 minutes
		
		// Default token lifetime (15 minutes)
		this.TOKEN_LIFETIME_MS = 15 * 60 * 1000; // 15 minutes
		
		// Don't start automatic refresh in constructor - wait for tokens to be available
		console.log('🔄 TokenRefreshService initialized - waiting for tokens');
	}

	/**
	 * Add a subscriber to be notified when tokens are refreshed
	 * @param {Function} callback - Function to call when tokens are refreshed
	 * @returns {Function} Unsubscribe function
	 */
	subscribe(callback) {
		this.subscribers.push(callback);
		return () => {
			this.subscribers = this.subscribers.filter(sub => sub !== callback);
		};
	}

	/**
	 * Notify all subscribers that tokens have been refreshed
	 * @param {Object} tokens - New token data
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
	 * Parse JWT token to get expiration time
	 * @param {string} token - JWT token
	 * @returns {number|null} Expiration timestamp in milliseconds
	 */
	parseTokenExpiration(token) {
		try {
			if (!token) return null;
			
			const base64Url = token.split('.')[1];
			if (!base64Url) return null;
			
			const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
			const jsonPayload = decodeURIComponent(
				atob(base64)
					.split('')
					.map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
					.join('')
			);
			
			const payload = JSON.parse(jsonPayload);
			return payload.exp ? payload.exp * 1000 : null; // Convert to milliseconds
		} catch (error) {
			console.error('❌ Error parsing token expiration:', error);
			return null;
		}
	}

	/**
	 * Calculate when to refresh the token
	 * @param {string} token - JWT token
	 * @returns {number} Milliseconds until refresh should happen
	 */
	calculateRefreshTime(token) {
		const expirationTime = this.parseTokenExpiration(token);
		
		if (expirationTime) {
			const now = Date.now();
			const timeUntilExpiration = expirationTime - now;
			const timeUntilRefresh = timeUntilExpiration - this.REFRESH_BUFFER_MS;
			
			console.log('🔍 Token timing:', {
				now: new Date(now).toISOString(),
				expiration: new Date(expirationTime).toISOString(),
				timeUntilExpiration: `${Math.round(timeUntilExpiration / 1000 / 60)} minutes`,
				timeUntilRefresh: `${Math.round(timeUntilRefresh / 1000 / 60)} minutes`,
				willRefreshAt: new Date(now + timeUntilRefresh).toISOString()
			});
			
			// If token expires in less than buffer time, refresh immediately
			return Math.max(timeUntilRefresh, 1000); // At least 1 second
		}
		
		// Fallback: refresh after 12 minutes if we can't parse expiration
		const fallbackTime = this.TOKEN_LIFETIME_MS - this.REFRESH_BUFFER_MS;
		console.log('⚠️ Using fallback refresh time:', `${fallbackTime / 1000 / 60} minutes`);
		return fallbackTime;
	}

	/**
	 * Start the automatic token refresh timer
	 */
	startAutomaticRefresh() {
		console.log('🔄 Starting automatic token refresh service for infinite cycle...');
		
		const token = getToken();
		const refreshToken = getRefreshToken();
		
		if (!token) {
			console.log('❌ No access token found, cannot start automatic refresh');
			return;
		}
		
		if (!refreshToken) {
			console.log('❌ No refresh token found, cannot start automatic refresh');
			return;
		}

		// Clear any existing timer
		this.stopAutomaticRefresh();

		// Calculate when to refresh
		const refreshTime = this.calculateRefreshTime(token);
		
		console.log(`⏰ Scheduling infinite token refresh in ${Math.round(refreshTime / 1000 / 60)} minutes`);
		console.log('🔄 This will continue indefinitely until user logs out manually');
		
		this.refreshTimer = setTimeout(() => {
			console.log('🔄 Timer triggered - performing automatic refresh for infinite cycle');
			this.performTokenRefresh();
		}, refreshTime);
	}

	/**
	 * Stop the automatic token refresh timer
	 */
	stopAutomaticRefresh() {
		if (this.refreshTimer) {
			clearTimeout(this.refreshTimer);
			this.refreshTimer = null;
			console.log('🛑 Stopped automatic token refresh');
		}
	}

	/**
	 * Perform the actual token refresh
	 * @returns {Promise<Object|null>} New token data or null if failed
	 */
	async performTokenRefresh() {
		console.log('🔄 Performing automatic token refresh...');
		
		// Prevent multiple simultaneous refresh attempts
		if (this.isRefreshing) {
			console.log('🔄 Token refresh already in progress, waiting...');
			return this.refreshPromise;
		}

		this.isRefreshing = true;
		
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
	 * Internal method to perform token refresh
	 * @private
	 */
	async _doTokenRefresh() {
		const refreshToken = getRefreshToken();
		
		if (!refreshToken) {
			console.error('❌ No refresh token available');
			this.handleRefreshFailure('No refresh token available');
			return null;
		}

		try {
			console.log('🔄 Calling refresh token API...');
			const response = await AuthService.refreshToken(refreshToken);
			
			// Extract tokens using standardized utility
			const { accessToken: newAccessToken, refreshToken: newRefreshToken, user } = extractTokensFromResponse(response);
			
			if (!newAccessToken) {
				throw new Error('No access token in refresh response');
			}
			
			console.log('✅ Token refresh successful - infinite cycle continues');
			
			// ALWAYS update both tokens to ensure infinite refresh
			setToken(newAccessToken);
			
			// Always store the new refresh token (even if same) to extend its expiration
			if (newRefreshToken) {
				console.log('🔄 Storing new refresh token for infinite refresh cycle');
				setRefreshToken(newRefreshToken);
			} else {
				console.log('⚠️ No new refresh token received, keeping existing one');
			}
			
			// Notify subscribers (like AuthContext)
			this.notifySubscribers({
				access_token: newAccessToken,
				refresh_token: newRefreshToken || refreshToken, // Use new or keep existing
				user: user || null
			});
			
			// Schedule the next refresh - this creates the infinite loop
			console.log('🔄 Scheduling next refresh for infinite cycle...');
			this.startAutomaticRefresh();
			
			return {
				access_token: newAccessToken,
				refresh_token: newRefreshToken || refreshToken,
				user: user || null
			};
			
		} catch (error) {
			console.error('❌ Token refresh failed:', error);
			
			// Enhanced error handling for different failure scenarios
			if (error.response?.status === 401 || error.message?.includes('401')) {
				console.log('🚪 Refresh token expired - user needs to log in again');
				this.handleRefreshFailure('Refresh token expired - please log in again');
			} else if (error.response?.status === 429) {
				console.log('⚠️ Rate limited - will retry in a few minutes');
				// Don't logout on rate limit, just retry later
				setTimeout(() => {
					console.log('🔄 Retrying token refresh after rate limit...');
					this.startAutomaticRefresh();
				}, 5 * 60 * 1000); // Retry after 5 minutes
			} else {
				console.log('🚪 Network or other error - logging out user');
				this.handleRefreshFailure(error.message);
			}
			
			return null;
		}
	}

	/**
	 * Handle refresh failure by logging out the user
	 * @param {string} reason - Reason for failure
	 */
	handleRefreshFailure(reason) {
		console.log('🚪 Token refresh failed, logging out user:', reason);
		console.log('🔄 Infinite refresh cycle ended - user must log in again');
		
		// Get user ID before clearing tokens for cache cleanup
		const currentUserId = cacheManager.getCurrentUserId();
		console.log('🔍 Current user ID for cache cleanup:', currentUserId);
		
		// Clear user-specific cache BEFORE clearing tokens
		if (currentUserId) {
			console.log('🧹 Clearing user-specific cache for user:', currentUserId);
			cacheManager.clearUserCache(currentUserId);
		}
		
		// Clear all tokens
		removeToken();
		removeRefreshToken();
		
		// Stop automatic refresh
		this.stopAutomaticRefresh();
		
		// Notify subscribers about logout
		this.notifySubscribers({ logout: true, reason });
		
		// Redirect to login page
		if (typeof window !== 'undefined') {
			window.location.href = '/login';
		}
	}

	/**
	 * Manually trigger a token refresh
	 * @returns {Promise<Object|null>}
	 */
	async refreshNow() {
		console.log('🔄 Manual token refresh requested');
		return this.performTokenRefresh();
	}

	/**
	 * Check if refresh token is still valid (not expired)
	 * @returns {boolean} True if refresh token is valid
	 */
	isRefreshTokenValid() {
		const refreshToken = getRefreshToken();
		if (!refreshToken) return false;
		
		const expirationTime = this.parseTokenExpiration(refreshToken);
		if (!expirationTime) return true; // If we can't parse, assume it's valid
		
		const now = Date.now();
		const isValid = expirationTime > now;
		
		console.log('🔍 Refresh token validity check:', {
			expiration: new Date(expirationTime).toISOString(),
			now: new Date(now).toISOString(),
			isValid: isValid,
			timeUntilExpiration: isValid ? `${Math.round((expirationTime - now) / 1000 / 60 / 60)} hours` : 'expired'
		});
		
		return isValid;
	}

	/**
	 * Get the status of the infinite refresh system
	 * @returns {Object} Status information
	 */
	getRefreshStatus() {
		const token = getToken();
		const refreshToken = getRefreshToken();
		const tokenExpiration = this.parseTokenExpiration(token);
		const refreshTokenExpiration = this.parseTokenExpiration(refreshToken);
		
		return {
			hasAccessToken: !!token,
			hasRefreshToken: !!refreshToken,
			isRefreshTokenValid: this.isRefreshTokenValid(),
			accessTokenExpiration: tokenExpiration ? new Date(tokenExpiration).toISOString() : null,
			refreshTokenExpiration: refreshTokenExpiration ? new Date(refreshTokenExpiration).toISOString() : null,
			isTimerActive: !!this.refreshTimer,
			isRefreshing: this.isRefreshing,
			nextRefreshIn: tokenExpiration ? Math.max(0, tokenExpiration - Date.now() - this.REFRESH_BUFFER_MS) : null
		};
	}

	/**
	 * Reset the refresh timer (call this when tokens are updated externally)
	 */
	resetTimer() {
		console.log('🔄 Resetting token refresh timer');
		this.startAutomaticRefresh();
	}

	/**
	 * Clean up the service
	 */
	destroy() {
		this.stopAutomaticRefresh();
		this.subscribers = [];
		console.log('🗑️ Token refresh service destroyed');
	}
}

// Create a singleton instance
const tokenRefreshService = new TokenRefreshService();

export default tokenRefreshService;
