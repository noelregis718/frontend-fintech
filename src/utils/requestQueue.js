/**
 * Request Queue Manager - Prevents rate limiting by queuing API requests
 */

class RequestQueue {
  constructor() {
    this.queue = [];
    this.processing = false;
    this.delay = 1200; // Increased to 1200ms between requests
    this.requestCache = new Map(); // Track pending requests
    this.activeRequests = new Map(); // Track active requests for deduplication
    this.maxConcurrent = 2; // Reduced to 2 maximum concurrent requests
    this.requestTimeout = 60000; // Increased to 60 second timeout
    this.circuitBreaker = new Map(); // Circuit breaker for failing requests
    this.requestStats = new Map(); // Track request statistics
  }

  /**
   * Add a request to the queue with enhanced deduplication and circuit breaker
   * @param {Function} requestFn - The API request function
   * @param {string} requestId - Unique identifier for the request
   * @param {Object} options - Request options
   */
  async enqueue(requestFn, requestId, options = {}) {
    return new Promise((resolve, reject) => {
      // Check circuit breaker first
      if (this.isCircuitBreakerOpen(requestId)) {
        console.log(`🔴 Request ${requestId} blocked by circuit breaker`);
        reject(new Error(`Circuit breaker open for ${requestId}`));
        return;
      }

      // Check if request is already pending (deduplication)
      if (this.requestCache.has(requestId)) {
        console.log(`🔄 Request ${requestId} already pending, returning cached promise`);
        return this.requestCache.get(requestId);
      }

      // Check if request is already active
      if (this.activeRequests.has(requestId)) {
        console.log(`🔄 Request ${requestId} already active, returning active promise`);
        return this.activeRequests.get(requestId);
      }

      // Create request object
      const request = {
        id: requestId,
        fn: requestFn,
        resolve,
        reject,
        timestamp: Date.now(),
        retries: 0,
        maxRetries: options.maxRetries || 2, // Reduced retries
        timeout: options.timeout || this.requestTimeout,
        ...options
      };

      // Add to cache to prevent duplicates
      const promise = this.processRequest(request);
      this.requestCache.set(requestId, promise);

      // Add to queue
      this.queue.push(request);
      console.log(`📝 Request ${requestId} queued. Queue length: ${this.queue.length}`);

      // Start processing if not already running
      if (!this.processing) {
        this.processQueue();
      }
    });
  }

  /**
   * Process a single request with timeout, cancellation, and circuit breaker
   */
  async processRequest(request) {
    // Add to active requests
    this.activeRequests.set(request.id, this.processRequest(request));
    
    try {
      console.log(`🚀 Processing request ${request.id}`);
      
      // Create timeout promise
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => {
          reject(new Error(`Request ${request.id} timeout after ${request.timeout}ms`));
        }, request.timeout);
      });
      
      // Race between request and timeout
      const result = await Promise.race([
        request.fn(),
        timeoutPromise
      ]);
      
      // Update request statistics
      this.updateRequestStats(request.id, true);
      
      console.log(`✅ Request ${request.id} completed successfully`);
      return result;
    } catch (error) {
      // Update request statistics
      this.updateRequestStats(request.id, false);
      
      console.error(`❌ Request ${request.id} failed:`, error.message);
      
      // Check if circuit breaker should be opened
      if (this.shouldOpenCircuitBreaker(request.id)) {
        this.openCircuitBreaker(request.id);
      }
      
      // Handle rate limiting with exponential backoff
      if (error.response?.status === 429 && request.retries < request.maxRetries) {
        const backoffDelay = Math.pow(2, request.retries) * 2000; // 2s, 4s, 8s
        console.log(`⏳ Rate limited. Retrying ${request.id} in ${backoffDelay}ms (attempt ${request.retries + 1}/${request.maxRetries})`);
        
        request.retries++;
        await this.delay(backoffDelay);
        return this.processRequest(request);
      }
      
      throw error;
    } finally {
      // Remove from cache and active requests
      this.requestCache.delete(request.id);
      this.activeRequests.delete(request.id);
    }
  }

  /**
   * Process the request queue with concurrency control
   */
  async processQueue() {
    if (this.processing || this.queue.length === 0) {
      return;
    }

    this.processing = true;
    console.log(`🔄 Processing queue. ${this.queue.length} requests pending`);

    while (this.queue.length > 0) {
      // Check concurrent request limit
      if (this.activeRequests.size >= this.maxConcurrent) {
        console.log(`⏳ Max concurrent requests (${this.maxConcurrent}) reached, waiting...`);
        await this.delay(this.delay);
        continue;
      }

      const request = this.queue.shift();
      
      // Process request asynchronously to allow concurrency
      this.processRequest(request)
        .then(result => request.resolve(result))
        .catch(error => request.reject(error));

      // Add delay between starting requests
      if (this.queue.length > 0) {
        console.log(`⏳ Waiting ${this.delay}ms before next request`);
        await this.delay(this.delay);
      }
    }

    // Wait for all active requests to complete
    while (this.activeRequests.size > 0) {
      console.log(`⏳ Waiting for ${this.activeRequests.size} active requests to complete...`);
      await this.delay(1000);
    }

    this.processing = false;
    console.log(`✅ Queue processing complete`);
  }

  /**
   * Utility delay function
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Clear the queue and cache
   */
  clear() {
    this.queue = [];
    this.requestCache.clear();
    this.activeRequests.clear();
    this.circuitBreaker.clear();
    this.requestStats.clear();
    this.processing = false;
    console.log(`🧹 Request queue cleared`);
  }

  /**
   * Cancel all active requests
   */
  cancelAll() {
    console.log(`🔄 Cancelling ${this.activeRequests.size} active requests...`);
    this.activeRequests.clear();
    this.requestCache.clear();
    console.log(`✅ All active requests cancelled`);
  }

  /**
   * Circuit breaker methods
   */
  isCircuitBreakerOpen(requestId) {
    const breaker = this.circuitBreaker.get(requestId);
    if (!breaker) return false;
    
    const now = Date.now();
    if (now - breaker.lastFailure > 300000) { // 5 minutes
      this.circuitBreaker.delete(requestId);
      return false;
    }
    
    return breaker.isOpen;
  }

  shouldOpenCircuitBreaker(requestId) {
    const stats = this.requestStats.get(requestId);
    if (!stats) return false;
    
    const failureRate = stats.failures / (stats.successes + stats.failures);
    return stats.failures >= 3 && failureRate > 0.5;
  }

  openCircuitBreaker(requestId) {
    console.log(`🔴 Opening circuit breaker for ${requestId}`);
    this.circuitBreaker.set(requestId, {
      isOpen: true,
      lastFailure: Date.now()
    });
  }

  updateRequestStats(requestId, success) {
    const stats = this.requestStats.get(requestId) || { successes: 0, failures: 0 };
    
    if (success) {
      stats.successes++;
    } else {
      stats.failures++;
    }
    
    this.requestStats.set(requestId, stats);
  }

  /**
   * Get queue status
   */
  getStatus() {
    return {
      queueLength: this.queue.length,
      processing: this.processing,
      pendingRequests: this.requestCache.size,
      activeRequests: this.activeRequests.size,
      maxConcurrent: this.maxConcurrent,
      circuitBreakers: this.circuitBreaker.size,
      requestStats: Object.fromEntries(this.requestStats)
    };
  }
}

// Create singleton instance
const requestQueue = new RequestQueue();

export default requestQueue;
