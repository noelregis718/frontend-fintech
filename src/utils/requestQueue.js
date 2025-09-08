/**
 * Request Queue Manager - Prevents rate limiting by queuing API requests
 */

class RequestQueue {
  constructor() {
    this.queue = [];
    this.processing = false;
    this.delay = 1500; // 1.5 seconds between requests
    this.requestCache = new Map(); // Track pending requests
  }

  /**
   * Add a request to the queue
   * @param {Function} requestFn - The API request function
   * @param {string} requestId - Unique identifier for the request
   * @param {Object} options - Request options
   */
  async enqueue(requestFn, requestId, options = {}) {
    return new Promise((resolve, reject) => {
      // Check if request is already pending
      if (this.requestCache.has(requestId)) {
        console.log(`🔄 Request ${requestId} already pending, returning cached promise`);
        return this.requestCache.get(requestId);
      }

      // Create request object
      const request = {
        id: requestId,
        fn: requestFn,
        resolve,
        reject,
        timestamp: Date.now(),
        retries: 0,
        maxRetries: options.maxRetries || 3,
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
   * Process a single request
   */
  async processRequest(request) {
    try {
      console.log(`🚀 Processing request ${request.id}`);
      const result = await request.fn();
      console.log(`✅ Request ${request.id} completed successfully`);
      return result;
    } catch (error) {
      console.error(`❌ Request ${request.id} failed:`, error.message);
      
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
      // Remove from cache
      this.requestCache.delete(request.id);
    }
  }

  /**
   * Process the request queue
   */
  async processQueue() {
    if (this.processing || this.queue.length === 0) {
      return;
    }

    this.processing = true;
    console.log(`🔄 Processing queue. ${this.queue.length} requests pending`);

    while (this.queue.length > 0) {
      const request = this.queue.shift();
      
      try {
        const result = await this.processRequest(request);
        request.resolve(result);
      } catch (error) {
        request.reject(error);
      }

      // Add delay between requests (except for the last one)
      if (this.queue.length > 0) {
        console.log(`⏳ Waiting ${this.delay}ms before next request`);
        await this.delay(this.delay);
      }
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
    this.processing = false;
    console.log(`🧹 Request queue cleared`);
  }

  /**
   * Get queue status
   */
  getStatus() {
    return {
      queueLength: this.queue.length,
      processing: this.processing,
      pendingRequests: this.requestCache.size
    };
  }
}

// Create singleton instance
const requestQueue = new RequestQueue();

export default requestQueue;
