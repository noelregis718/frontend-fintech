import apiClient from './apiClient';

/**
 * Stripe Service
 * Handles all Stripe payment processing API calls
 */
export class StripeService {
	/**
	 * Get the correct return URL for the production environment
	 * In production on EC2, use the configured domain instead of window.location.origin
	 * @returns {string} Return URL for payment redirects
	 */
	static getReturnUrl() {
		// For production, use the configured API domain
		if (process.env.NODE_ENV === 'production' && process.env.VITE_API_URL) {
			// Extract domain from API URL
			const apiUrl = new URL(process.env.VITE_API_URL);
			return apiUrl.origin;
		}
		// For development, use window.location.origin
		return window.location.origin;
	}
	/**
	 * Create or retrieve Stripe customer for current user
	 * @returns {Promise<Object>} Customer data with customerId, email, and name
	 */
	static async createOrRetrieveCustomer() {
		console.log('🚀 StripeService.createOrRetrieveCustomer - Creating/retrieving Stripe customer');

		try {
			const response = await apiClient.post('/stripe/customer');

			console.log('✅ StripeService.createOrRetrieveCustomer - Success:', response.data);

			return {
				success: true,
				data: response.data,
				message: 'Stripe customer created/retrieved successfully'
			};
		} catch (error) {
			console.error('❌ StripeService.createOrRetrieveCustomer - Error:', error.response?.data || error.message);

			return {
				success: false,
				data: null,
				error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to create/retrieve Stripe customer'
			};
		}
	}

	/**
	 * Create a payment intent for a bill
	 * @param {string} billId - Bill ID to create payment intent for
	 * @returns {Promise<Object>} Payment intent data with clientSecret, paymentIntentId, amount, and currency
	 */
	static async createPaymentIntent(billId) {
		// Create Stripe payment intent for this bill

		try {
			const returnUrl = this.getReturnUrl();

			console.log('🚀 StripeService.createPaymentIntent - Request:', { billId, returnUrl });

			const response = await apiClient.post('/stripe/payments/create-intent', {
				billId: billId,
				return_url: returnUrl
			});

			console.log('📦 StripeService.createPaymentIntent - Raw response:', JSON.stringify(response.data, null, 2));

			// Validate response data
			if (!response.data) {
				throw new Error('No data received from server');
			}

			// Backend returns { success: true, data: { clientSecret, ... } }
			// So we need to access response.data.data.clientSecret
			const paymentData = response.data.data || response.data;

			console.log('🚀 StripeService.createPaymentIntent - Payment data:', paymentData);

			if (!paymentData.clientSecret) {
				console.error('❌ Missing clientSecret in payment data:', {
					responseData: response.data,
					paymentData: paymentData,
					keys: Object.keys(paymentData)
				});
				throw new Error('Missing client secret in response');
			}

			// Validate client secret format
			// Stripe client secrets should be in format: pi_xxx_secret_yyy
			const clientSecretPattern = /^pi_[a-zA-Z0-9]+_secret_[a-zA-Z0-9]+$/;
			if (!clientSecretPattern.test(paymentData.clientSecret)) {
				console.error('❌ Invalid client secret format:', paymentData.clientSecret);
				console.error('❌ Expected format: pi_xxx_secret_yyy');
				console.error('❌ Full payment data:', JSON.stringify(paymentData, null, 2));
				throw new Error('Invalid client secret format received from server');
			}

			console.log('✅ StripeService.createPaymentIntent - Client secret format validated');

			return {
				success: true,
				data: paymentData,
				message: 'Payment intent created successfully'
			};
		} catch (error) {
			// Extract meaningful error message
			let errorMessage = 'Failed to create payment intent';

			if (error.response) {
				// Server responded with error status
				const serverError = error.response.data?.error_message ||
					error.response.data?.message ||
					error.response.data?.error ||
					`Server error: ${error.response.status}`;
				errorMessage = serverError;
			} else if (error.request) {
				// Request was made but no response received
				errorMessage = 'No response from server. Please check your backend connection.';
			} else {
				// Something else happened
				errorMessage = error.message || 'Failed to create payment intent';
			}

			return {
				success: false,
				data: null,
				error: errorMessage
			};
		}
	}

	/**
	 * Confirm a payment intent
	 * @param {Object} confirmationData - Payment confirmation details
	 * @param {string} confirmationData.paymentIntentId - Payment intent ID
	 * @param {string} confirmationData.paymentMethodId - Payment method ID
	 * @returns {Promise<Object>} Payment confirmation result
	 */
	static async confirmPayment(confirmationData) {
		console.log('🚀 StripeService.confirmPayment - Confirming payment:', confirmationData);

		try {
			const returnUrl = this.getReturnUrl();
			console.log('📍 StripeService.confirmPayment - Using return URL:', returnUrl);

			// Include return_url for redirect-based payment methods
			const requestData = {
				paymentIntentId: confirmationData.paymentIntentId,
				paymentMethodId: confirmationData.paymentMethodId,
				return_url: returnUrl
			};

			console.log('🔄 StripeService.confirmPayment - Request data with return_url:', requestData);

			const response = await apiClient.post('/stripe/payments/confirm', requestData);

			console.log('✅ StripeService.confirmPayment - Success:', response.data);

			return {
				success: true,
				data: response.data,
				message: 'Payment confirmed successfully'
			};
		} catch (error) {
			console.error('❌ StripeService.confirmPayment - Error:', error.response?.data || error.message);

			return {
				success: false,
				data: null,
				error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to confirm payment'
			};
		}
	}

	/**
	 * Get payment status
	 * @param {string} paymentIntentId - Payment intent ID
	 * @returns {Promise<Object>} Payment status data
	 */
	static async getPaymentStatus(paymentIntentId) {
		console.log('🚀 StripeService.getPaymentStatus - Getting payment status:', paymentIntentId);

		try {
			const response = await apiClient.get(`/stripe/payments/${paymentIntentId}/status`);

			console.log('✅ StripeService.getPaymentStatus - Success:', response.data);

			return {
				success: true,
				data: response.data,
				message: 'Payment status retrieved successfully'
			};
		} catch (error) {
			console.error('❌ StripeService.getPaymentStatus - Error:', error.response?.data || error.message);

			return {
				success: false,
				data: null,
				error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to get payment status'
			};
		}
	}

	/**
	 * Handle redirect-based payment methods
	 * @param {string} paymentIntentId - Payment intent ID
	 * @returns {Promise<Object>} Redirect URL or confirmation result
	 */
	static async handleRedirectPayment(paymentIntentId) {
		console.log('🚀 StripeService.handleRedirectPayment - Handling redirect payment:', paymentIntentId);

		try {
			const returnUrl = this.getReturnUrl();
			console.log('📍 StripeService.handleRedirectPayment - Using return URL:', returnUrl);

			const response = await apiClient.post('/stripe/payments/redirect', {
				paymentIntentId: paymentIntentId,
				return_url: returnUrl
			});

			console.log('✅ StripeService.handleRedirectPayment - Success:', response.data);

			return {
				success: true,
				data: response.data,
				message: 'Redirect payment handled successfully'
			};
		} catch (error) {
			console.error('❌ StripeService.handleRedirectPayment - Error:', error.response?.data || error.message);

			return {
				success: false,
				data: null,
				error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to handle redirect payment'
			};
		}
	}

	/**
	 * Get saved payment methods for user
	 * @returns {Promise<Object>} List of saved payment methods
	 */
	static async getPaymentMethods() {
		console.log('🚀 StripeService.getPaymentMethods - Getting saved payment methods');

		try {
			const response = await apiClient.get('/stripe/payment-methods');

			console.log('✅ StripeService.getPaymentMethods - Success:', response.data);

			return {
				success: true,
				data: response.data,
				message: 'Payment methods retrieved successfully'
			};
		} catch (error) {
			console.error('❌ StripeService.getPaymentMethods - Error:', error.response?.data || error.message);

			return {
				success: false,
				data: null,
				error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to get payment methods'
			};
		}
	}

	/**
	 * Save a payment method for future use
	 * @param {Object} paymentMethodData - Payment method details
	 * @param {string} paymentMethodData.paymentMethodId - Payment method ID to save
	 * @param {boolean} paymentMethodData.setAsDefault - Whether to set as default payment method
	 * @returns {Promise<Object>} Saved payment method data
	 */
	static async savePaymentMethod(paymentMethodData) {
		console.log('🚀 StripeService.savePaymentMethod - Saving payment method:', paymentMethodData);

		try {
			const response = await apiClient.post('/stripe/payment-methods/save', paymentMethodData);

			console.log('✅ StripeService.savePaymentMethod - Success:', response.data);

			return {
				success: true,
				data: response.data,
				message: 'Payment method saved successfully'
			};
		} catch (error) {
			console.error('❌ StripeService.savePaymentMethod - Error:', error.response?.data || error.message);

			return {
				success: false,
				data: null,
				error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to save payment method'
			};
		}
	}

	/**
	 * Create a subscription for recurring bill payments
	 * @param {Object} subscriptionData - Subscription details
	 * @param {string} subscriptionData.billId - Bill ID
	 * @param {string} subscriptionData.paymentMethodId - Payment method ID for subscription
	 * @returns {Promise<Object>} Subscription data
	 */
	static async createSubscription(subscriptionData) {
		console.log('🚀 StripeService.createSubscription - Creating subscription:', subscriptionData);

		try {
			const response = await apiClient.post('/stripe/subscriptions/create', subscriptionData);

			console.log('✅ StripeService.createSubscription - Success:', response.data);

			return {
				success: true,
				data: response.data,
				message: 'Subscription created successfully'
			};
		} catch (error) {
			console.error('❌ StripeService.createSubscription - Error:', error.response?.data || error.message);

			return {
				success: false,
				data: null,
				error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to create subscription'
			};
		}
	}

	/**
	 * Cancel a subscription
	 * @param {string} subscriptionId - Subscription ID
	 * @returns {Promise<Object>} Cancellation result
	 */
	static async cancelSubscription(subscriptionId) {
		console.log('🚀 StripeService.cancelSubscription - Cancelling subscription:', subscriptionId);

		try {
			const response = await apiClient.post(`/stripe/subscriptions/${subscriptionId}/cancel`);

			console.log('✅ StripeService.cancelSubscription - Success:', response.data);

			return {
				success: true,
				data: response.data,
				message: 'Subscription cancelled successfully'
			};
		} catch (error) {
			console.error('❌ StripeService.cancelSubscription - Error:', error.response?.data || error.message);

			return {
				success: false,
				data: null,
				error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to cancel subscription'
			};
		}
	}
}
