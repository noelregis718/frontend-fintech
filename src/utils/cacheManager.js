/**
 * Enhanced Cache Manager - Implements localStorage caching with smart invalidation
 */

class CacheManager {
  constructor() {
    this.prefix = 'ankfin_cache_';
    this.defaultTTL = 30 * 60 * 1000; // 30 minutes
    this.memoryCache = new Map(); // In-memory cache for faster access
  }

  /**
   * Generate cache key
   */
  getCacheKey(key) {
    return `${this.prefix}${key}`;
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
}

// Create singleton instance
const cacheManager = new CacheManager();

// Clean expired entries on startup
cacheManager.cleanExpired();

export default cacheManager;
