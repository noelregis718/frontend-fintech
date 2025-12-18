import { useState, useCallback } from 'react';
import { StripeService } from '../services/api/stripeService';

/**
 * Custom hook for managing Stripe payment operations
 * Handles payment intent creation, confirmation, and status management
 */
export function useStripePayments() {
	const [paymentIntent, setPaymentIntent] = useState(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState(null);

	/**
	 * Create a payment intent for a bill
	 * @param {string} billId - Bill ID to create payment intent for
	 * @returns {Promise<Object>} Payment intent data
	 */
	const createPaymentIntent = useCallback(async (billId) => {
		console.log('🔄 useStripePayments.createPaymentIntent - Creating payment intent for bill:', billId);
		
		setLoading(true);
		setError(null);

		try {
			const result = await StripeService.createPaymentIntent(billId);
			
			if (result.success) {
				console.log('✅ useStripePayments.createPaymentIntent - Success:', result.data);
				setPaymentIntent(result.data);
				return {
					success: true,
					data: result.data,
					message: result.message
				};
			} else {
				console.error('❌ useStripePayments.createPaymentIntent - Service error:', result.error);
				setError(result.error);
				return {
					success: false,
					error: result.error
				};
			}
		} catch (error) {
			console.error('❌ useStripePayments.createPaymentIntent - Hook error:', error);
			const errorMessage = error.message || 'Failed to create payment intent';
			setError(errorMessage);
			return {
				success: false,
				error: errorMessage
			};
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Confirm a payment intent
	 * @param {string} paymentIntentId - Payment intent ID
	 * @param {string} paymentMethodId - Payment method ID
	 * @returns {Promise<Object>} Payment confirmation result
	 */
	const confirmPayment = useCallback(async (paymentIntentId, paymentMethodId) => {
		console.log('🔄 useStripePayments.confirmPayment - Confirming payment:', { paymentIntentId, paymentMethodId });
		
		setLoading(true);
		setError(null);

		try {
			const result = await StripeService.confirmPayment({
				paymentIntentId,
				paymentMethodId,
				return_url: window.location.origin // Required for redirect-based payment methods
			});
			
			if (result.success) {
				console.log('✅ useStripePayments.confirmPayment - Success:', result.data);
				return {
					success: true,
					data: result.data,
					message: result.message
				};
			} else {
				console.error('❌ useStripePayments.confirmPayment - Service error:', result.error);
				setError(result.error);
				return {
					success: false,
					error: result.error
				};
			}
		} catch (error) {
			console.error('❌ useStripePayments.confirmPayment - Hook error:', error);
			const errorMessage = error.message || 'Failed to confirm payment';
			setError(errorMessage);
			return {
				success: false,
				error: errorMessage
			};
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Get payment status
	 * @param {string} paymentIntentId - Payment intent ID
	 * @returns {Promise<Object>} Payment status data
	 */
	const getPaymentStatus = useCallback(async (paymentIntentId) => {
		console.log('🔄 useStripePayments.getPaymentStatus - Getting payment status:', paymentIntentId);
		
		setLoading(true);
		setError(null);

		try {
			const result = await StripeService.getPaymentStatus(paymentIntentId);
			
			if (result.success) {
				console.log('✅ useStripePayments.getPaymentStatus - Success:', result.data);
				return {
					success: true,
					data: result.data,
					message: result.message
				};
			} else {
				console.error('❌ useStripePayments.getPaymentStatus - Service error:', result.error);
				setError(result.error);
				return {
					success: false,
					error: result.error
				};
			}
		} catch (error) {
			console.error('❌ useStripePayments.getPaymentStatus - Hook error:', error);
			const errorMessage = error.message || 'Failed to get payment status';
			setError(errorMessage);
			return {
				success: false,
				error: errorMessage
			};
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Get saved payment methods for user
	 * @returns {Promise<Object>} List of saved payment methods
	 */
	const getPaymentMethods = useCallback(async () => {
		console.log('🔄 useStripePayments.getPaymentMethods - Getting saved payment methods');
		
		setLoading(true);
		setError(null);

		try {
			const result = await StripeService.getPaymentMethods();
			
			if (result.success) {
				console.log('✅ useStripePayments.getPaymentMethods - Success:', result.data);
				return {
					success: true,
					data: result.data,
					message: result.message
				};
			} else {
				console.error('❌ useStripePayments.getPaymentMethods - Service error:', result.error);
				setError(result.error);
				return {
					success: false,
					error: result.error
				};
			}
		} catch (error) {
			console.error('❌ useStripePayments.getPaymentMethods - Hook error:', error);
			const errorMessage = error.message || 'Failed to get payment methods';
			setError(errorMessage);
			return {
				success: false,
				error: errorMessage
			};
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Save a payment method for future use
	 * @param {string} paymentMethodId - Payment method ID to save
	 * @param {boolean} setAsDefault - Whether to set as default payment method
	 * @returns {Promise<Object>} Save result
	 */
	const savePaymentMethod = useCallback(async (paymentMethodId, setAsDefault = false) => {
		console.log('🔄 useStripePayments.savePaymentMethod - Saving payment method:', { paymentMethodId, setAsDefault });
		
		setLoading(true);
		setError(null);

		try {
			const result = await StripeService.savePaymentMethod({
				paymentMethodId,
				setAsDefault
			});
			
			if (result.success) {
				console.log('✅ useStripePayments.savePaymentMethod - Success:', result.data);
				return {
					success: true,
					data: result.data,
					message: result.message
				};
			} else {
				console.error('❌ useStripePayments.savePaymentMethod - Service error:', result.error);
				setError(result.error);
				return {
					success: false,
					error: result.error
				};
			}
		} catch (error) {
			console.error('❌ useStripePayments.savePaymentMethod - Hook error:', error);
			const errorMessage = error.message || 'Failed to save payment method';
			setError(errorMessage);
			return {
				success: false,
				error: errorMessage
			};
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Create a subscription for recurring bill payments
	 * @param {string} billId - Bill ID for subscription
	 * @param {string} paymentMethodId - Payment method ID for subscription
	 * @returns {Promise<Object>} Subscription creation result
	 */
	const createSubscription = useCallback(async (billId, paymentMethodId) => {
		console.log('🔄 useStripePayments.createSubscription - Creating subscription:', { billId, paymentMethodId });
		
		setLoading(true);
		setError(null);

		try {
			const result = await StripeService.createSubscription({
				billId,
				paymentMethodId
			});
			
			if (result.success) {
				console.log('✅ useStripePayments.createSubscription - Success:', result.data);
				return {
					success: true,
					data: result.data,
					message: result.message
				};
			} else {
				console.error('❌ useStripePayments.createSubscription - Service error:', result.error);
				setError(result.error);
				return {
					success: false,
					error: result.error
				};
			}
		} catch (error) {
			console.error('❌ useStripePayments.createSubscription - Hook error:', error);
			const errorMessage = error.message || 'Failed to create subscription';
			setError(errorMessage);
			return {
				success: false,
				error: errorMessage
			};
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Cancel a subscription
	 * @param {string} subscriptionId - Subscription ID to cancel
	 * @returns {Promise<Object>} Cancellation result
	 */
	const cancelSubscription = useCallback(async (subscriptionId) => {
		console.log('🔄 useStripePayments.cancelSubscription - Cancelling subscription:', subscriptionId);
		
		setLoading(true);
		setError(null);

		try {
			const result = await StripeService.cancelSubscription(subscriptionId);
			
			if (result.success) {
				console.log('✅ useStripePayments.cancelSubscription - Success:', result.data);
				return {
					success: true,
					data: result.data,
					message: result.message
				};
			} else {
				console.error('❌ useStripePayments.cancelSubscription - Service error:', result.error);
				setError(result.error);
				return {
					success: false,
					error: result.error
				};
			}
		} catch (error) {
			console.error('❌ useStripePayments.cancelSubscription - Hook error:', error);
			const errorMessage = error.message || 'Failed to cancel subscription';
			setError(errorMessage);
			return {
				success: false,
				error: errorMessage
			};
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Handle Stripe webhook events
	 * @param {Object} webhookData - Webhook event data from Stripe
	 * @returns {Promise<Object>} Webhook processing result
	 */
	const handleWebhook = useCallback(async (webhookData) => {
		console.log('🔄 useStripePayments.handleWebhook - Processing webhook:', webhookData);
		
		setLoading(true);
		setError(null);

		try {
			const result = await StripeService.handleWebhook(webhookData);
			
			if (result.success) {
				console.log('✅ useStripePayments.handleWebhook - Success:', result.data);
				return {
					success: true,
					data: result.data,
					message: result.message
				};
			} else {
				console.error('❌ useStripePayments.handleWebhook - Service error:', result.error);
				setError(result.error);
				return {
					success: false,
					error: result.error
				};
			}
		} catch (error) {
			console.error('❌ useStripePayments.handleWebhook - Hook error:', error);
			const errorMessage = error.message || 'Failed to process webhook';
			setError(errorMessage);
			return {
				success: false,
				error: errorMessage
			};
		} finally {
			setLoading(false);
		}
	}, []);

	/**
	 * Clear payment intent data
	 */
	const clearPaymentIntent = useCallback(() => {
		console.log('🔄 useStripePayments.clearPaymentIntent - Clearing payment intent data');
		setPaymentIntent(null);
		setError(null);
	}, []);

	/**
	 * Check if payment intent is ready
	 * @returns {boolean} True if payment intent exists
	 */
	const isPaymentIntentReady = useCallback(() => {
		return paymentIntent && paymentIntent.clientSecret && paymentIntent.paymentIntentId;
	}, [paymentIntent]);

	/**
	 * Get client secret
	 * @returns {string|null} Client secret or null
	 */
	const getClientSecret = useCallback(() => {
		return paymentIntent?.clientSecret || null;
	}, [paymentIntent]);

	/**
	 * Get payment intent ID
	 * @returns {string|null} Payment intent ID or null
	 */
	const getPaymentIntentId = useCallback(() => {
		return paymentIntent?.paymentIntentId || null;
	}, [paymentIntent]);

	/**
	 * Get payment amount
	 * @returns {number|null} Payment amount or null
	 */
	const getPaymentAmount = useCallback(() => {
		return paymentIntent?.amount || null;
	}, [paymentIntent]);

	/**
	 * Get payment currency
	 * @returns {string|null} Payment currency or null
	 */
	const getPaymentCurrency = useCallback(() => {
		return paymentIntent?.currency || null;
	}, [paymentIntent]);

	return {
		// State
		paymentIntent,
		loading,
		error,
		
		// Actions
		createPaymentIntent,
		confirmPayment,
		getPaymentStatus,
		getPaymentMethods,
		savePaymentMethod,
		createSubscription,
		cancelSubscription,
		handleWebhook,
		clearPaymentIntent,
		
		// Utilities
		isPaymentIntentReady,
		getClientSecret,
		getPaymentIntentId,
		getPaymentAmount,
		getPaymentCurrency
	};
}
