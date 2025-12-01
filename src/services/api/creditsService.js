import apiClient from './apiClient';

// Clarity Credits (C2) service for AnkFin AI usage
export class CreditsService {
  /**
   * Compute the return URL for credit purchases.
   * Mirrors StripeService.getReturnUrl to stay consistent with backend expectations.
   */
  static getReturnUrl() {
    try {
      // In production, prefer the configured API domain if available
      if (process.env.NODE_ENV === 'production' && process.env.VITE_API_URL) {
        const apiUrl = new URL(process.env.VITE_API_URL);
        return apiUrl.origin;
      }
    } catch (_e) {
      // Fallback below
    }
    // For development or if config is missing, use current origin
    if (typeof window !== 'undefined' && window.location?.origin) {
      return window.location.origin;
    }
    return '';
  }

  /**
   * Get the current Clarity credit balance for the authenticated user.
   * Uses the backend endpoint: GET /credits/balance
   */
  static async getBalance() {
    return apiClient.get('/credits/balance');
  }

  /**
   * Get available Clarity credit packages for purchase.
   * Uses the backend endpoint: GET /credits/packages
   */
  static async getPackages() {
    return apiClient.get('/credits/packages');
  }

  /**
   * Initiate a credit package purchase.
   * Uses the backend endpoint: POST /credits/purchase
   * Body: { packageId, confirm }
   */
  static async purchasePackage(packageId) {
    const returnUrl = this.getReturnUrl();
    console.log('🧾 CreditsService.purchasePackage - Using return URL (frontend hint only):', returnUrl);
    console.log('🧾 CreditsService.purchasePackage - Package ID:', packageId);

    return apiClient.post('/credits/purchase', {
      packageId,
      // Do not send return_url directly to Stripe via backend until it is wired with confirm=true.
      // Backend should apply the correct return URL; we pass confirm as a hint if used.
      confirm: true
    });
  }

  /**
   * Confirm a credit purchase after successful payment.
   * Uses the backend endpoint: POST /credits/confirm
   * Body: { paymentIntentId }
   */
  static async confirmPurchase(paymentIntentId) {
    console.log('🧾 CreditsService.confirmPurchase - PaymentIntentId:', paymentIntentId);
    return apiClient.post('/credits/confirm', { paymentIntentId });
  }

  /**
   * Get user's Clarity credit transaction history.
   * Uses the backend endpoint: GET /credits/history
   * Query params: { page, limit, type }
   */
  static async getHistory({ page = 1, limit = 20, type } = {}) {
    const params = { page, limit };
    if (type) params.type = type;

    console.log('🧾 CreditsService.getHistory - Params:', params);
    return apiClient.get('/credits/history', { params });
  }

  /**
   * Get user's Clarity credit usage analytics.
   * Uses the backend endpoint: GET /credits/analytics
   */
  static async getAnalytics() {
    console.log('🧾 CreditsService.getAnalytics - Fetching analytics');
    return apiClient.get('/credits/analytics');
  }

  /**
   * Get credit status for a specific conversation (exchanges used/remaining).
   * Uses the backend endpoint: GET /credits/conversation/{conversationId}
   */
  static async getConversationStatus(conversationId) {
    if (!conversationId) {
      throw new Error('conversationId is required for getConversationStatus');
    }
    console.log('🧾 CreditsService.getConversationStatus - ConversationId:', conversationId);
    return apiClient.get(`/credits/conversation/${conversationId}`);
  }

  /**
   * Initialize credits for the current user.
   * Uses the backend endpoint: POST /credits/initialize
   * Body: { initialBalance }
   */
  static async initializeCredits(initialBalance = 0) {
    console.log('🧾 CreditsService.initializeCredits - Initial balance:', initialBalance);
    return apiClient.post('/credits/initialize', { initialBalance });
  }

  /**
   * Add bonus credits to a user (admin-only endpoint).
   * Uses the backend endpoint: POST /credits/bonus
   * Body: { userId, amount, reason }
   */
  static async addBonusCredits({ userId, amount, reason }) {
    console.log('🧾 CreditsService.addBonusCredits - Payload:', { userId, amount, reason });
    return apiClient.post('/credits/bonus', { userId, amount, reason });
  }
}




