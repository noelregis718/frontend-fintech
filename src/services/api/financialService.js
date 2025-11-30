import { getToken } from '../storage/tokenStorage';
import { ENV } from '../../config/environment';

// API base URL - ensure trailing slash
const API_BASE_URL = ENV.apiUrl.endsWith('/') ? ENV.apiUrl : `${ENV.apiUrl}/`;


// Request cache and rate limiting
const requestCache = new Map();
const requestQueue = new Map();
const activeRequests = new Map(); // Track active requests for deduplication
const circuitBreaker = new Map(); // Circuit breaker for failing endpoints
const requestStats = new Map(); // Track request statistics
const RATE_LIMIT_DELAY = 500; // Reduced to 500ms between requests
const CACHE_DURATION = 300000; // Increased to 5 minutes cache
const REQUEST_TIMEOUT = 60000; // Increased to 60 seconds timeout
const QUEUE_TIMEOUT = 90000; // Increased to 90 seconds queue timeout
const MAX_CONCURRENT_REQUESTS = 2; // Reduced to 2 concurrent requests
const CIRCUIT_BREAKER_THRESHOLD = 3; // Circuit breaker after 3 failures
const CIRCUIT_BREAKER_TIMEOUT = 300000; // 5 minutes circuit breaker timeout

class FinancialService {
  // Enhanced rate limiting with deduplication, circuit breaker, and smart caching
  static async rateLimitedRequest(url, options, signal = null) {
    const cacheKey = `${url}_${JSON.stringify(options)}`;
    const now = Date.now();

    // Check circuit breaker first
    if (this.isCircuitBreakerOpen(url)) {
      console.log('🔴 FinancialService: Circuit breaker open for', url, '- using cached data');
      const cached = requestCache.get(cacheKey);
      if (cached) {
        return cached.response.clone();
      }
      throw new Error(`Circuit breaker open for ${url}`);
    }

    // Check cache first (extended duration)
    if (requestCache.has(cacheKey)) {
      const cached = requestCache.get(cacheKey);
      if (now - cached.timestamp < CACHE_DURATION) {
        console.log('🔄 FinancialService: Using cached response for', url);
        return cached.response.clone();
      }
    }

    // Check if request is already in progress (deduplication)
    if (activeRequests.has(cacheKey)) {
      console.log('🔄 FinancialService: Request already in progress, deduplicating...', url);
      const existingPromise = activeRequests.get(cacheKey);

      // Wait for existing request with extended timeout
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => {
          console.warn('⚠️ FinancialService: Request deduplication timeout for', url);
          reject(new Error('Request deduplication timeout'));
        }, QUEUE_TIMEOUT);
      });

      return Promise.race([existingPromise, timeoutPromise]);
    }

    // Check concurrent request limit
    if (activeRequests.size >= MAX_CONCURRENT_REQUESTS) {
      console.log('🔄 FinancialService: Max concurrent requests reached, queuing...', url);
      await new Promise(resolve => setTimeout(resolve, RATE_LIMIT_DELAY * 3));
    }

    // Create new request promise with cancellation support
    const requestPromise = this.makeRequest(url, options, signal);
    activeRequests.set(cacheKey, requestPromise);

    try {
      const response = await requestPromise;

      // Update request statistics
      this.updateRequestStats(url, true);

      // Cache successful responses
      if (response.ok) {
        requestCache.set(cacheKey, {
          response: response.clone(),
          timestamp: now
        });
      }

      return response;
    } catch (error) {
      // Update request statistics
      this.updateRequestStats(url, false);

      // Check if circuit breaker should be opened
      if (this.shouldOpenCircuitBreaker(url)) {
        this.openCircuitBreaker(url);
      }

      console.error('❌ FinancialService: Request failed for', url, error.message);
      throw error;
    } finally {
      // Clean up active requests
      activeRequests.delete(cacheKey);
    }
  }

  // Make actual HTTP request with enhanced timeout and cancellation
  static async makeRequest(url, options, signal = null) {
    // Add delay to prevent rate limiting
    await new Promise(resolve => setTimeout(resolve, RATE_LIMIT_DELAY));

    // Create abort controller for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      console.warn('⚠️ FinancialService: Request timeout for', url);
      controller.abort();
    }, REQUEST_TIMEOUT);

    // Combine signals if provided
    const combinedSignal = signal ? this.combineSignals([signal, controller.signal]) : controller.signal;

    try {
      const response = await fetch(url, {
        ...options,
        signal: combinedSignal
      });
      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        console.warn('⚠️ FinancialService: Request aborted for', url);
        throw new Error('Request aborted');
      }
      throw error;
    }
  }

  // Helper to combine multiple abort signals
  static combineSignals(signals) {
    const controller = new AbortController();

    signals.forEach(signal => {
      if (signal.aborted) {
        controller.abort();
      } else {
        signal.addEventListener('abort', () => controller.abort());
      }
    });

    return controller.signal;
  }

  // Circuit breaker methods
  static isCircuitBreakerOpen(url) {
    const breaker = circuitBreaker.get(url);
    if (!breaker) return false;

    const now = Date.now();
    if (now - breaker.lastFailure > CIRCUIT_BREAKER_TIMEOUT) {
      // Circuit breaker timeout expired, reset it
      circuitBreaker.delete(url);
      return false;
    }

    return breaker.isOpen;
  }

  static shouldOpenCircuitBreaker(url) {
    const stats = requestStats.get(url);
    if (!stats) return false;

    // Open circuit breaker if failure rate is high
    const failureRate = stats.failures / (stats.successes + stats.failures);
    return stats.failures >= CIRCUIT_BREAKER_THRESHOLD && failureRate > 0.5;
  }

  static openCircuitBreaker(url) {
    console.log('🔴 FinancialService: Opening circuit breaker for', url);
    circuitBreaker.set(url, {
      isOpen: true,
      lastFailure: Date.now(),
      failureCount: 0
    });
  }

  static updateRequestStats(url, success) {
    const stats = requestStats.get(url) || { successes: 0, failures: 0 };

    if (success) {
      stats.successes++;
    } else {
      stats.failures++;
    }

    requestStats.set(url, stats);
  }

  // Clear cache method
  static clearCache() {
    requestCache.clear();
    requestQueue.clear();
    activeRequests.clear();
    circuitBreaker.clear();
    requestStats.clear();
    console.log('🔄 FinancialService: Cache, active requests, and circuit breakers cleared');
  }

  // Force clear stuck requests
  static clearStuckRequests() {
    console.log('🔄 FinancialService: Clearing stuck requests...');
    requestQueue.clear();
    activeRequests.clear();
    circuitBreaker.clear();
    console.log('✅ FinancialService: Stuck requests cleared');
  }

  // Cancel all active requests
  static cancelAllRequests() {
    console.log('🔄 FinancialService: Cancelling all active requests...');
    activeRequests.forEach((promise, key) => {
      console.log('🔄 FinancialService: Cancelling request for', key);
    });
    activeRequests.clear();
    console.log('✅ FinancialService: All active requests cancelled');
  }

  // Reset circuit breaker for specific URL
  static resetCircuitBreaker(url) {
    circuitBreaker.delete(url);
    requestStats.delete(url);
    console.log('🔄 FinancialService: Circuit breaker reset for', url);
  }

  // Get request statistics
  static getRequestStats() {
    return {
      activeRequests: activeRequests.size,
      cachedRequests: requestCache.size,
      queuedRequests: requestQueue.size,
      circuitBreakers: circuitBreaker.size,
      requestStats: Object.fromEntries(requestStats)
    };
  }
  /**
   * Get financial summary data for dashboard
   * @returns {Promise<Object>} Financial summary data
   */
  async getFinancialSummary() {
    try {
      console.log('🔍 FinancialService: Fetching financial summary...');

      const token = getToken();
      console.log('🔍 FinancialService: Token status:', token ? 'Found' : 'Not found');

      if (!token) {
        console.log('❌ FinancialService: No token found, returning error');
        return {
          success: false,
          data: null,
          error: 'Authentication token not found. Please log in again.',
          requiresLogin: true
        };
      }

      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      };

      // Fetch user profile for monthly income (with rate limiting)
      console.log('🔍 FinancialService: Fetching user profile...');
      const profileResponse = await FinancialService.rateLimitedRequest(`${API_BASE_URL}users/profile`, {
        method: 'GET',
        headers
      });

      let monthlyIncome = 0;
      if (profileResponse.ok) {
        try {
          const profileData = await profileResponse.json();
          // Support both camelCase (new) and snake_case (legacy) field names
          const profile = profileData.data || profileData;
          monthlyIncome = profile.monthlyIncome || 
                         profile.financial_profile?.monthlyIncome ||
                         profile.financial_profile?.monthly_income || 
                         0;
          console.log('✅ FinancialService: Profile fetched, monthly income:', monthlyIncome);
        } catch (jsonError) {
          console.error('❌ FinancialService: Error parsing profile JSON:', jsonError);
          monthlyIncome = 0;
        }
      } else if (profileResponse.status === 429) {
        console.warn('⚠️ FinancialService: Rate limited on profile fetch, using cached/default data');
        // Use cached data if available, otherwise continue with defaults
      } else {
        console.warn('⚠️ FinancialService: Profile fetch failed:', profileResponse.status);
        // Continue with default values instead of throwing error
      }

      // Fetch recent transactions for calculations (with rate limiting)
      console.log('🔍 FinancialService: Fetching transactions...');
      const transactionsResponse = await FinancialService.rateLimitedRequest(`${API_BASE_URL}transactions?limit=50&page=1`, {
        method: 'GET',
        headers
      });

      let transactions = [];
      if (transactionsResponse.ok) {
        try {
          const transactionsData = await transactionsResponse.json();
          console.log('🔍 FinancialService: Transactions response structure:', Object.keys(transactionsData));

          // Handle different response structures
          if (Array.isArray(transactionsData)) {
            transactions = transactionsData;
          } else if (transactionsData.data && Array.isArray(transactionsData.data)) {
            transactions = transactionsData.data;
          } else if (transactionsData.transactions && Array.isArray(transactionsData.transactions)) {
            transactions = transactionsData.transactions;
          } else {
            console.warn('⚠️ FinancialService: Unexpected transactions response structure:', transactionsData);
            transactions = [];
          }
          console.log('✅ FinancialService: Transactions processed, count:', transactions.length);
        } catch (jsonError) {
          console.error('❌ FinancialService: Error parsing transactions JSON:', jsonError);
          transactions = [];
        }
      } else if (transactionsResponse.status === 429) {
        console.warn('⚠️ FinancialService: Rate limited on transactions fetch, using empty array');
        // Continue with empty transactions array
      } else {
        console.warn('⚠️ FinancialService: Failed to fetch transactions:', transactionsResponse.status);
        // Continue with empty transactions array
      }

      // Ensure transactions is always an array
      if (!Array.isArray(transactions)) {
        console.warn('⚠️ FinancialService: Transactions is not an array, defaulting to empty array');
        transactions = [];
      }

      // Calculate current month totals
      const currentDate = new Date();
      const currentMonth = currentDate.getMonth();
      const currentYear = currentDate.getFullYear();

      const currentMonthTransactions = transactions.filter(txn => {
        if (!txn || !txn.date) return false;
        const txnDate = new Date(txn.date);
        return txnDate.getMonth() === currentMonth && txnDate.getFullYear() === currentYear;
      });

      const totalIncome = currentMonthTransactions
        .filter(txn => txn.type === 'income' || txn.type === 'credit')
        .reduce((sum, txn) => sum + (txn.amount || 0), 0);

      const totalExpenses = currentMonthTransactions
        .filter(txn => txn.type === 'expense' || txn.type === 'debit')
        .reduce((sum, txn) => sum + (txn.amount || 0), 0);

      // Calculate current balance (use monthly income as base if no transactions)
      const currentBalance = monthlyIncome > 0 ? monthlyIncome - totalExpenses : totalIncome - totalExpenses;
      const savingsThisMonth = totalIncome - totalExpenses;

      // Calculate previous month for comparison
      const previousMonth = currentMonth === 0 ? 11 : currentMonth - 1;
      const previousYear = currentMonth === 0 ? currentYear - 1 : currentYear;

      const previousMonthTransactions = transactions.filter(txn => {
        if (!txn || !txn.date) return false;
        const txnDate = new Date(txn.date);
        return txnDate.getMonth() === previousMonth && txnDate.getFullYear() === previousYear;
      });

      const previousMonthIncome = previousMonthTransactions
        .filter(txn => txn.type === 'income' || txn.type === 'credit')
        .reduce((sum, txn) => sum + (txn.amount || 0), 0);

      const previousMonthExpenses = previousMonthTransactions
        .filter(txn => txn.type === 'expense' || txn.type === 'debit')
        .reduce((sum, txn) => sum + (txn.amount || 0), 0);

      // Calculate percentage changes
      const getChangePercentage = (current, previous) => {
        if (previous === 0) return current > 0 ? '+100%' : '0%';
        const change = ((current - previous) / previous) * 100;
        return change >= 0 ? `+${change.toFixed(1)}%` : `${change.toFixed(1)}%`;
      };

      const financialSummary = {
        currentBalance: Math.max(0, currentBalance),
        totalIncome: totalIncome || monthlyIncome,
        totalExpenses: totalExpenses,
        savingsThisMonth: Math.max(0, savingsThisMonth),
        monthlyIncome: monthlyIncome,
        changes: {
          balance: getChangePercentage(currentBalance, previousMonthIncome - previousMonthExpenses),
          income: getChangePercentage(totalIncome, previousMonthIncome),
          expenses: getChangePercentage(totalExpenses, previousMonthExpenses),
          savings: getChangePercentage(savingsThisMonth, previousMonthIncome - previousMonthExpenses)
        },
        lastUpdated: new Date().toISOString()
      };

      console.log('✅ FinancialService: Financial summary calculated:', financialSummary);

      return {
        success: true,
        data: financialSummary
      };

    } catch (error) {
      console.error('❌ FinancialService: Error fetching financial summary:', error);
      return {
        success: false,
        data: null,
        error: error.message || 'Failed to fetch financial summary'
      };
    }
  }

  /**
   * Get analytics data for spending insights
   * @returns {Promise<Object>} Analytics data
   */
  async getAnalytics() {
    try {
      console.log('🔍 FinancialService: Fetching analytics data...');

      const token = getToken();
      if (!token) {
        return {
          success: false,
          data: null,
          error: 'Authentication token not found. Please log in again.',
          requiresLogin: true
        };
      }

      // Try to fetch analytics from dedicated endpoint (with rate limiting)
      const response = await FinancialService.rateLimitedRequest(`${API_BASE_URL}analytics/spending`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        try {
          const analyticsData = await response.json();
          console.log('✅ FinancialService: Analytics fetched successfully:', analyticsData);
          return {
            success: true,
            data: analyticsData.data
          };
        } catch (jsonError) {
          console.error('❌ FinancialService: Error parsing analytics JSON:', jsonError);
          return {
            success: true,
            data: {
              insights: [],
              categoryBreakdown: {},
              monthlyComparison: {}
            }
          };
        }
      } else {
        // Fallback to basic calculations if analytics endpoint not available
        console.log('⚠️ FinancialService: Analytics endpoint not available, using fallback');
        return {
          success: true,
          data: {
            insights: [],
            categoryBreakdown: {},
            monthlyComparison: {}
          }
        };
      }

    } catch (error) {
      console.error('❌ FinancialService: Error fetching analytics:', error);
      return {
        success: false,
        data: null,
        error: error.message || 'Failed to fetch analytics'
      };
    }
  }

  /**
   * Get goals data for dashboard
   * @returns {Promise<Object>} Goals data
   */
  async getGoals() {
    try {
      console.log('🔍 FinancialService: Fetching goals...');

      const token = getToken();
      if (!token) {
        return {
          success: false,
          data: null,
          error: 'Authentication token not found. Please log in again.',
          requiresLogin: true
        };
      }

      // Try to fetch goals (with rate limiting)
      const response = await FinancialService.rateLimitedRequest(`${API_BASE_URL}savings-goals?is_active=true&limit=5`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        try {
          const goalsData = await response.json();
          console.log('✅ FinancialService: Goals fetched successfully:', goalsData);
          return {
            success: true,
            data: goalsData.data || goalsData || []
          };
        } catch (jsonError) {
          console.error('❌ FinancialService: Error parsing goals JSON:', jsonError);
          return {
            success: true,
            data: []
          };
        }
      } else if (response.status === 429) {
        console.warn('⚠️ FinancialService: Rate limited on goals fetch, using empty array');
        return {
          success: true,
          data: []
        };
      } else {
        console.warn('⚠️ FinancialService: Goals fetch failed:', response.status);
        return {
          success: true,
          data: []
        };
      }

    } catch (error) {
      console.error('❌ FinancialService: Error fetching goals:', error);
      return {
        success: false,
        data: null,
        error: error.message || 'Failed to fetch goals'
      };
    }
  }

  /**
   * Get bills data for dashboard
   * @returns {Promise<Object>} Bills data
   */
  async getBills() {
    try {
      console.log('🔍 FinancialService: Fetching bills...');

      const token = getToken();
      if (!token) {
        return {
          success: false,
          data: null,
          error: 'Authentication token not found. Please log in again.',
          requiresLogin: true
        };
      }

      // Try to fetch bills (with rate limiting)
      const response = await FinancialService.rateLimitedRequest(`${API_BASE_URL}bills?status=upcoming&limit=5`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        try {
          const billsData = await response.json();
          console.log('✅ FinancialService: Bills fetched successfully:', billsData);
          return {
            success: true,
            data: billsData.data || billsData || []
          };
        } catch (jsonError) {
          console.error('❌ FinancialService: Error parsing bills JSON:', jsonError);
          return {
            success: true,
            data: []
          };
        }
      } else if (response.status === 429) {
        console.warn('⚠️ FinancialService: Rate limited on bills fetch, using empty array');
        return {
          success: true,
          data: []
        };
      } else {
        console.warn('⚠️ FinancialService: Bills fetch failed:', response.status);
        return {
          success: true,
          data: []
        };
      }

    } catch (error) {
      console.error('❌ FinancialService: Error fetching bills:', error);
      return {
        success: false,
        data: null,
        error: error.message || 'Failed to fetch bills'
      };
    }
  }

  /**
   * Get cash flow forecast for dashboard
   * @returns {Promise<Object>} Cash flow forecast data
   */
  async getCashFlowForecast() {
    try {
      console.log('🔍 FinancialService: Fetching cash flow forecast...');

      const token = getToken();
      if (!token) {
        return {
          success: false,
          data: null,
          error: 'Authentication token not found. Please log in again.',
          requiresLogin: true
        };
      }

      // Try to fetch cash flow forecast (with rate limiting)
      const response = await FinancialService.rateLimitedRequest(`${API_BASE_URL}cash-flow/forecast?period=monthly&months_ahead=1`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        try {
          const forecastData = await response.json();
          console.log('✅ FinancialService: Cash flow forecast fetched successfully:', forecastData);
          return {
            success: true,
            data: forecastData.data || forecastData
          };
        } catch (jsonError) {
          console.error('❌ FinancialService: Error parsing forecast JSON:', jsonError);
          return {
            success: true,
            data: null
          };
        }
      } else if (response.status === 429) {
        console.warn('⚠️ FinancialService: Rate limited on forecast fetch, using null');
        return {
          success: true,
          data: null
        };
      } else {
        console.warn('⚠️ FinancialService: Forecast fetch failed:', response.status);
        return {
          success: true,
          data: null
        };
      }

    } catch (error) {
      console.error('❌ FinancialService: Error fetching cash flow forecast:', error);
      return {
        success: false,
        data: null,
        error: error.message || 'Failed to fetch cash flow forecast'
      };
    }
  }

  /**
   * Get Plaid account balances if available
   * @returns {Promise<Object>} Account balances
   */
  async getAccountBalances() {
    try {
      console.log('🔍 FinancialService: Fetching account balances...');

      const token = getToken();
      if (!token) {
        return {
          success: false,
          data: null,
          error: 'Authentication token not found. Please log in again.',
          requiresLogin: true
        };
      }

      // Try to fetch Plaid accounts (with rate limiting)
      const response = await FinancialService.rateLimitedRequest(`${API_BASE_URL}plaid/items`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        try {
          const accountsData = await response.json();
          const accounts = Array.isArray(accountsData?.data)
            ? accountsData.data.flatMap((item) => item.accounts || [])
            : [];
          console.log('✅ FinancialService: Account balances fetched successfully:', accounts);
          return {
            success: true,
            data: accounts
          };
        } catch (jsonError) {
          console.error('❌ FinancialService: Error parsing account balances JSON:', jsonError);
          return {
            success: true,
            data: []
          };
        }
      } else {
        console.log('⚠️ FinancialService: No Plaid accounts connected');
        return {
          success: true,
          data: []
        };
      }

    } catch (error) {
      console.error('❌ FinancialService: Error fetching account balances:', error);
      return {
        success: false,
        data: null,
        error: error.message || 'Failed to fetch account balances'
      };
    }
  }
}

export const financialService = new FinancialService();
