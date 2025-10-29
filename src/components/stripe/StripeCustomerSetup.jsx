import React, { useState, useEffect } from 'react';
import { useStripeCustomer } from '../../hooks/useStripeCustomer';
import { isStripeConfigured } from '../../config/stripe';
import { toast } from 'react-hot-toast';

/**
 * StripeCustomerSetup Component
 * Handles Stripe customer creation and setup for payment processing
 */
export function StripeCustomerSetup({ onCustomerReady, onError, className = "" }) {
	const { 
		customer, 
		loading, 
		error, 
		createOrRetrieveCustomer, 
		isCustomerSetUp,
		getCustomerId,
		getCustomerEmail,
		getCustomerName
	} = useStripeCustomer();

	const [isInitializing, setIsInitializing] = useState(false);

	// Auto-initialize customer on component mount
	useEffect(() => {
		if (!isCustomerSetUp() && !loading && !isInitializing) {
			handleInitializeCustomer();
		}
	}, []);

	// Notify parent when customer is ready
	useEffect(() => {
		if (isCustomerSetUp() && onCustomerReady) {
			onCustomerReady({
				customerId: getCustomerId(),
				email: getCustomerEmail(),
				name: getCustomerName()
			});
		}
	}, [customer, onCustomerReady, getCustomerId, getCustomerEmail, getCustomerName]);

	// Notify parent of errors
	useEffect(() => {
		if (error && onError) {
			onError(error);
		}
	}, [error, onError]);

	/**
	 * Initialize Stripe customer
	 */
	const handleInitializeCustomer = async () => {
		console.log('🔄 StripeCustomerSetup.handleInitializeCustomer - Initializing customer');
		
		setIsInitializing(true);
		
		try {
			const result = await createOrRetrieveCustomer();
			
			if (result.success) {
				console.log('✅ StripeCustomerSetup.handleInitializeCustomer - Customer ready:', result.data);
				toast.success('Payment setup ready!');
			} else {
				console.error('❌ StripeCustomerSetup.handleInitializeCustomer - Failed:', result.error);
				toast.error(result.error || 'Failed to setup payment processing');
			}
		} catch (error) {
			console.error('❌ StripeCustomerSetup.handleInitializeCustomer - Error:', error);
			toast.error('Failed to setup payment processing');
		} finally {
			setIsInitializing(false);
		}
	};

	/**
	 * Retry customer setup
	 */
	const handleRetry = () => {
		console.log('🔄 StripeCustomerSetup.handleRetry - Retrying customer setup');
		handleInitializeCustomer();
	};

	// Check if Stripe is properly configured
	if (!isStripeConfigured) {
		return (
			<div className={`flex flex-col items-center justify-center p-4 ${className}`}>
				<div className="text-center">
					<div className="text-red-500 mb-2">
						<svg className="w-8 h-8 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
						</svg>
					</div>
					<h3 className="text-lg font-medium text-gray-900 mb-2">Stripe Configuration Error</h3>
					<p className="text-sm text-gray-600 mb-4">
						Stripe is not properly configured. Please check your environment variables.
					</p>
					<div className="text-xs text-gray-500 mb-4">
						<p>Make sure VITE_STRIPE_PUBLISHABLE_KEY is set in your environment variables.</p>
						<p>Get your key from: https://dashboard.stripe.com/apikeys</p>
					</div>
				</div>
			</div>
		);
	}

	// Show loading state
	if (loading || isInitializing) {
		return (
			<div className={`flex items-center justify-center p-4 ${className}`}>
				<div className="flex items-center space-x-3">
					<div className="animate-spin rounded-full h-5 w-5 border-b-2 border-purple-600"></div>
					<span className="text-sm text-gray-600">Setting up payment processing...</span>
				</div>
			</div>
		);
	}

	// Show error state
	if (error && !isCustomerSetUp()) {
		return (
			<div className={`flex flex-col items-center justify-center p-4 ${className}`}>
				<div className="text-center">
					<div className="text-red-500 mb-2">
						<svg className="w-8 h-8 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
						</svg>
					</div>
					<h3 className="text-lg font-medium text-gray-900 mb-2">Payment Setup Failed</h3>
					<p className="text-sm text-gray-600 mb-4">{error}</p>
					<button
						onClick={handleRetry}
						className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
					>
						Try Again
					</button>
				</div>
			</div>
		);
	}

	// Show success state
	if (isCustomerSetUp()) {
		return (
			<div className={`flex items-center justify-center p-4 ${className}`}>
				<div className="flex items-center space-x-3">
					<div className="text-green-500">
						<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
						</svg>
					</div>
					<span className="text-sm text-gray-600">Payment processing ready</span>
				</div>
			</div>
		);
	}

	// Default state - should not reach here
	return null;
}

export default StripeCustomerSetup;
