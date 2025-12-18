import userService from './api/userService';
import tokenRefreshService from './auth/tokenRefreshService';
import { getToken } from './storage/tokenStorage';

/**
 * Global Data Refresh Service
 * Automatically refreshes user profile and financial data across all pages
 * - Refreshes every 15 minutes
 * - Refreshes when token is refreshed
 * - Provides hooks for pages to subscribe to refresh events
 */
class DataRefreshService {
	constructor() {
		this.refreshTimer = null;
		this.subscribers = [];
		this.isRefreshing = false;
		this.lastRefreshTime = null;
		
		// Refresh interval: 15 minutes
		this.REFRESH_INTERVAL_MS = 15 * 60 * 1000; // 15 minutes
		
		// Minimum time between refresh attempts (prevent rapid retries)
		this.MIN_REFRESH_INTERVAL_MS = 30 * 1000; // 30 seconds
		
		console.log('🔄 DataRefreshService initialized');
		
		// Subscribe to token refresh events
		this.setupTokenRefreshListener();
	}

	/**
	 * Subscribe to data refresh events
	 * @param {Function} callback - Callback function to call when data is refreshed
	 * @returns {Function} Unsubscribe function
	 */
	subscribe(callback) {
		this.subscribers.push(callback);
		return () => {
			this.subscribers = this.subscribers.filter(sub => sub !== callback);
		};
	}

	/**
	 * Notify all subscribers of a refresh event
	 */
	notifySubscribers(refreshType = 'scheduled') {
		console.log(`🔄 DataRefreshService: Notifying ${this.subscribers.length} subscribers (${refreshType} refresh)`);
		this.subscribers.forEach(callback => {
			try {
				callback(refreshType);
			} catch (error) {
				console.error('❌ Error in data refresh subscriber:', error);
			}
		});
	}

	/**
	 * Refresh user profile data
	 */
	async refreshUserProfile() {
		const token = getToken();
		if (!token) {
			console.log('⚠️ DataRefreshService: No token, skipping user profile refresh');
			return null;
		}

		try {
			console.log('🔄 DataRefreshService: Refreshing user profile...');
			const response = await userService.getProfile();
			
			if (response.success && response.data) {
				console.log('✅ DataRefreshService: User profile refreshed successfully');
				return response.data;
			} else {
				console.warn('⚠️ DataRefreshService: User profile refresh returned no data');
				return null;
			}
		} catch (error) {
			console.error('❌ DataRefreshService: Error refreshing user profile:', error);
			return null;
		}
	}

	/**
	 * Perform a full data refresh
	 * @param {string} refreshType - Type of refresh ('scheduled', 'token', 'manual')
	 */
	async performRefresh(refreshType = 'scheduled') {
		// Prevent rapid successive refresh attempts
		const now = Date.now();
		if (this.lastRefreshTime && (now - this.lastRefreshTime) < this.MIN_REFRESH_INTERVAL_MS) {
			console.log('⏳ DataRefreshService: Refresh too soon, skipping...');
			return;
		}

		// If already refreshing, skip
		if (this.isRefreshing) {
			console.log('🔄 DataRefreshService: Refresh already in progress, skipping...');
			return;
		}

		this.isRefreshing = true;
		this.lastRefreshTime = now;

		try {
			console.log(`🔄 DataRefreshService: Starting ${refreshType} refresh...`);
			
			// Refresh user profile
			const userProfile = await this.refreshUserProfile();
			
			// Notify all subscribers (pages/components) to refresh their data
			this.notifySubscribers(refreshType);
			
			console.log(`✅ DataRefreshService: ${refreshType} refresh completed`);
			
			return {
				userProfile,
				refreshType,
				timestamp: now
			};
		} catch (error) {
			console.error('❌ DataRefreshService: Error during refresh:', error);
			return null;
		} finally {
			this.isRefreshing = false;
		}
	}

	/**
	 * Start automatic refresh timer
	 */
	startAutomaticRefresh() {
		const token = getToken();
		
		if (!token) {
			console.log('⚠️ DataRefreshService: No token, cannot start automatic refresh');
			return;
		}

		// Clear any existing timer
		this.stopAutomaticRefresh();

		console.log(`⏰ DataRefreshService: Starting automatic refresh (every ${this.REFRESH_INTERVAL_MS / 1000 / 60} minutes)`);
		
		// Perform initial refresh
		this.performRefresh('scheduled');
		
		// Set up interval for subsequent refreshes
		this.refreshTimer = setInterval(() => {
			console.log('⏰ DataRefreshService: Scheduled refresh triggered');
			this.performRefresh('scheduled');
		}, this.REFRESH_INTERVAL_MS);
	}

	/**
	 * Stop automatic refresh timer
	 */
	stopAutomaticRefresh() {
		if (this.refreshTimer) {
			clearInterval(this.refreshTimer);
			this.refreshTimer = null;
			console.log('🛑 DataRefreshService: Stopped automatic refresh');
		}
	}

	/**
	 * Setup listener for token refresh events
	 */
	setupTokenRefreshListener() {
		// Subscribe to token refresh events
		tokenRefreshService.subscribe((tokenData) => {
			if (tokenData.logout) {
				// Token refresh failed, stop automatic refresh
				console.log('🚪 DataRefreshService: Token refresh failed, stopping automatic refresh');
				this.stopAutomaticRefresh();
			} else if (tokenData.access_token) {
				// Token refreshed successfully, refresh data
				console.log('🔄 DataRefreshService: Token refreshed, refreshing data...');
				this.performRefresh('token');
			}
		});
	}

	/**
	 * Manually trigger refresh
	 */
	async refreshNow() {
		console.log('🔄 DataRefreshService: Manual refresh requested');
		return this.performRefresh('manual');
	}

	/**
	 * Get refresh status
	 */
	getRefreshStatus() {
		return {
			isTimerActive: !!this.refreshTimer,
			isRefreshing: this.isRefreshing,
			lastRefreshTime: this.lastRefreshTime ? new Date(this.lastRefreshTime).toISOString() : null,
			refreshInterval: this.REFRESH_INTERVAL_MS,
			subscribersCount: this.subscribers.length
		};
	}

	/**
	 * Cleanup
	 */
	destroy() {
		this.stopAutomaticRefresh();
		this.subscribers = [];
		this.isRefreshing = false;
		this.lastRefreshTime = null;
		console.log('🗑️ DataRefreshService destroyed');
	}
}

// Singleton instance
const dataRefreshService = new DataRefreshService();

export default dataRefreshService;

