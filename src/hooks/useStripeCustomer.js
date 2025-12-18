import { useState, useCallback } from 'react';
import { StripeService } from '../services/api/stripeService';

/**
 * Custom hook for managing Stripe customer operations
 * Handles customer creation, retrieval, and state management
 */
export function useStripeCustomer() {
	const [customer, setCustomer] = useState(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState(null);

	/**
	 * Create or retrieve Stripe customer
	 * @returns {Promise<Object>} Customer data
	 */
	const createOrRetrieveCustomer = useCallback(async () => {
		console.log('🔄 useStripeCustomer.createOrRetrieveCustomer - Starting customer creation/retrieval');
		
		setLoading(true);
		setError(null);

		try {
			const result = await StripeService.createOrRetrieveCustomer();
			
			if (result.success) {
				console.log('✅ useStripeCustomer.createOrRetrieveCustomer - Success:', result.data);
				setCustomer(result.data);
				return {
					success: true,
					data: result.data,
					message: result.message
				};
			} else {
				console.error('❌ useStripeCustomer.createOrRetrieveCustomer - Service error:', result.error);
				setError(result.error);
				return {
					success: false,
					error: result.error
				};
			}
		} catch (error) {
			console.error('❌ useStripeCustomer.createOrRetrieveCustomer - Hook error:', error);
			const errorMessage = error.message || 'Failed to create/retrieve Stripe customer';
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
	 * Clear customer data
	 */
	const clearCustomer = useCallback(() => {
		console.log('🔄 useStripeCustomer.clearCustomer - Clearing customer data');
		setCustomer(null);
		setError(null);
	}, []);

	/**
	 * Check if customer is set up
	 * @returns {boolean} True if customer exists
	 */
	const isCustomerSetUp = useCallback(() => {
		return customer && customer.customerId;
	}, [customer]);

	/**
	 * Get customer ID
	 * @returns {string|null} Customer ID or null
	 */
	const getCustomerId = useCallback(() => {
		return customer?.customerId || null;
	}, [customer]);

	/**
	 * Get customer email
	 * @returns {string|null} Customer email or null
	 */
	const getCustomerEmail = useCallback(() => {
		return customer?.email || null;
	}, [customer]);

	/**
	 * Get customer name
	 * @returns {string|null} Customer name or null
	 */
	const getCustomerName = useCallback(() => {
		return customer?.name || null;
	}, [customer]);

	return {
		// State
		customer,
		loading,
		error,
		
		// Actions
		createOrRetrieveCustomer,
		clearCustomer,
		
		// Utilities
		isCustomerSetUp,
		getCustomerId,
		getCustomerEmail,
		getCustomerName
	};
}
