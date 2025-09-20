/**
 * Enhanced Cache Manager - Implements localStorage caching with smart invalidation
 * CRITICAL: Now includes user ID in cache keys to prevent cross-user data leakage
 */

class CacheManager {
  constructor() {
    this.prefix = 'ankfin_cache_';
    this.defaultTTL = 30 * 60 * 1000; // 30 minutes
    this.memoryCache = new Map(); // In-memory cache for faster access
  }

  /**
   * Extract user ID from authentication token
   * @param {string} token - JWT token
   * @returns {string|null} - User ID or null if not found
   */
  getUserIdFromToken(token) {
    if (!token) return null;
    
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.userId || payload.user_id || payload.sub || null;
    } catch (error) {
      console.warn('⚠️ Failed to extract user ID from token:', error);
      return null;
    }
  }

  /**
   * Get current user ID from localStorage/sessionStorage
   * @returns {string|null} - Current user ID or null
   */
  getCurrentUserId() {
    const token = localStorage.getItem('ankfin_token') || sessionStorage.getItem('ankfin_token');
    return this.getUserIdFromToken(token);
  }

  /**
   * Generate user-specific cache key
   * @param {string} key - Base cache key
   * @param {string|null} userId - User ID (optional, will auto-detect if not provided)
   * @returns {string} - User-specific cache key
   */
  getCacheKey(key, userId = null) {
    const actualUserId = userId || this.getCurrentUserId();
    
    // If we have a user ID, include it in the cache key
    if (actualUserId) {
      return `${this.prefix}user_${actualUserId}_${key}`;
    } else {
      // Fallback to non-user-specific key for backward compatibility
      console.warn('⚠️ No user ID available for cache key, using non-user-specific key:', key);
      return `${this.prefix}${key}`;
    }
  }

  /**
   * Set cache with TTL
   */
  set(key, data, ttl = this.defaultTTL) {
    const cacheKey = this.getCacheKey(key);
    const cacheData = {
      data,
      timestamp: Date.now(),
      ttl,
      expires: Date.now() + ttl
    };

    try {
      // Store in localStorage
      localStorage.setItem(cacheKey, JSON.stringify(cacheData));
      
      // Store in memory cache for faster access
      this.memoryCache.set(cacheKey, cacheData);
      
      console.log(`💾 Cached data for key: ${key} (TTL: ${ttl}ms)`);
    } catch (error) {
      console.warn(`⚠️ Failed to cache data for key: ${key}`, error);
      // Fallback to memory cache only
      this.memoryCache.set(cacheKey, cacheData);
    }
  }

  /**
   * Get cached data
   */
  get(key) {
    const cacheKey = this.getCacheKey(key);
    
    // Try memory cache first
    let cacheData = this.memoryCache.get(cacheKey);
    
    // If not in memory, try localStorage
    if (!cacheData) {
      try {
        const stored = localStorage.getItem(cacheKey);
        if (stored) {
          cacheData = JSON.parse(stored);
          // Restore to memory cache
          this.memoryCache.set(cacheKey, cacheData);
        }
      } catch (error) {
        console.warn(`⚠️ Failed to read cache for key: ${key}`, error);
        return null;
      }
    }

    if (!cacheData) {
      return null;
    }

    // Check if expired
    if (Date.now() > cacheData.expires) {
      console.log(`⏰ Cache expired for key: ${key}`);
      this.delete(key);
      return null;
    }

    console.log(`📖 Cache hit for key: ${key} (${Math.round((cacheData.expires - Date.now()) / 1000)}s remaining)`);
    return cacheData.data;
  }

  /**
   * Delete cache entry
   */
  delete(key) {
    const cacheKey = this.getCacheKey(key);
    
    try {
      localStorage.removeItem(cacheKey);
    } catch (error) {
      console.warn(`⚠️ Failed to delete cache for key: ${key}`, error);
    }
    
    this.memoryCache.delete(cacheKey);
    console.log(`🗑️ Deleted cache for key: ${key}`);
  }

  /**
   * Clear all cache
   */
  clear() {
    try {
      // Clear localStorage cache
      const keys = Object.keys(localStorage);
      keys.forEach(key => {
        if (key.startsWith(this.prefix)) {
          localStorage.removeItem(key);
        }
      });
    } catch (error) {
      console.warn(`⚠️ Failed to clear localStorage cache`, error);
    }
    
    // Clear memory cache
    this.memoryCache.clear();
    console.log(`🧹 All cache cleared`);
  }

  /**
   * Clear cache for a specific user (called on logout)
   * @param {string} userId - User ID to clear cache for
   */
  clearUserCache(userId) {
    if (!userId) {
      console.warn('⚠️ No user ID provided for cache clearing');
      return;
    }

    const userPrefix = `${this.prefix}user_${userId}_`;
    let clearedCount = 0;

    try {
      // Clear localStorage cache for this user
      const keys = Object.keys(localStorage);
      keys.forEach(key => {
        if (key.startsWith(userPrefix)) {
          localStorage.removeItem(key);
          clearedCount++;
        }
      });
    } catch (error) {
      console.warn(`⚠️ Failed to clear localStorage cache for user ${userId}`, error);
    }
    
    // Clear memory cache for this user
    for (const [key, _] of this.memoryCache.entries()) {
      if (key.startsWith(userPrefix)) {
        this.memoryCache.delete(key);
        clearedCount++;
      }
    }
    
    console.log(`🧹 Cleared ${clearedCount} cache entries for user: ${userId}`);
  }

  /**
   * Clear cache for current user (convenience method)
   */
  clearCurrentUserCache() {
    const userId = this.getCurrentUserId();
    if (userId) {
      this.clearUserCache(userId);
    } else {
      console.warn('⚠️ No current user ID available for cache clearing');
    }
  }

  /**
   * Get cache statistics
   */
  getStats() {
    const memoryEntries = this.memoryCache.size;
    let localStorageEntries = 0;
    
    try {
      const keys = Object.keys(localStorage);
      localStorageEntries = keys.filter(key => key.startsWith(this.prefix)).length;
    } catch (error) {
      console.warn(`⚠️ Failed to count localStorage entries`, error);
    }

    return {
      memoryEntries,
      localStorageEntries,
      totalEntries: Math.max(memoryEntries, localStorageEntries)
    };
  }

  /**
   * Clean expired entries
   */
  cleanExpired() {
    const now = Date.now();
    let cleaned = 0;

    // Clean memory cache
    for (const [key, cacheData] of this.memoryCache.entries()) {
      if (now > cacheData.expires) {
        this.memoryCache.delete(key);
        cleaned++;
      }
    }

    // Clean localStorage cache
    try {
      const keys = Object.keys(localStorage);
      keys.forEach(key => {
        if (key.startsWith(this.prefix)) {
          try {
            const cacheData = JSON.parse(localStorage.getItem(key));
            if (now > cacheData.expires) {
              localStorage.removeItem(key);
              cleaned++;
            }
          } catch (error) {
            // Invalid cache entry, remove it
            localStorage.removeItem(key);
            cleaned++;
          }
        }
      });
    } catch (error) {
      console.warn(`⚠️ Failed to clean localStorage cache`, error);
    }

    if (cleaned > 0) {
      console.log(`🧹 Cleaned ${cleaned} expired cache entries`);
    }

    return cleaned;
  }

  /**
   * Clear old non-user-specific cache entries to prevent cross-user data leakage
   */
  clearOldNonUserSpecificCache() {
    let cleared = 0;
    
    try {
      const keys = Object.keys(localStorage);
      keys.forEach(key => {
        // Remove cache entries that start with prefix but don't have user_ in them
        if (key.startsWith(this.prefix) && !key.includes('user_')) {
          localStorage.removeItem(key);
          cleared++;
        }
      });
    } catch (error) {
      console.warn(`⚠️ Failed to clear old non-user-specific cache`, error);
    }
    
    // Also clear from memory cache
    for (const [key, _] of this.memoryCache.entries()) {
      if (key.startsWith(this.prefix) && !key.includes('user_')) {
        this.memoryCache.delete(key);
        cleared++;
      }
    }
    
    if (cleared > 0) {
      console.log(`🧹 Cleared ${cleared} old non-user-specific cache entries to prevent cross-user data leakage`);
    }
    
    return cleared;
  }
}

// Create singleton instance
const cacheManager = new CacheManager();

// Clean expired entries on startup
cacheManager.cleanExpired();

// Clear old non-user-specific cache entries to prevent cross-user data leakage
cacheManager.clearOldNonUserSpecificCache();

export default cacheManager;
