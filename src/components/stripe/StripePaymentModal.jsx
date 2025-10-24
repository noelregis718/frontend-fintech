import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useStripePayments } from '../../hooks/useStripePayments';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { X, CreditCard, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { toast } from 'react-hot-toast';

/**
 * StripePaymentModal Component
 * Handles payment intent creation and payment processing for bills
 */
export function StripePaymentModal({ 
	isOpen, 
	onClose, 
	bill, 
	onPaymentSuccess,
	className = "" 
}) {
	const { 
		paymentIntent, 
		loading, 
		error, 
		createPaymentIntent, 
		confirmPayment,
		getPaymentStatus,
		getPaymentMethods,
		savePaymentMethod,
		createSubscription,
		cancelSubscription,
		handleWebhook,
		clearPaymentIntent,
		isPaymentIntentReady,
		getClientSecret,
		getPaymentIntentId,
		getPaymentAmount,
		getPaymentCurrency
	} = useStripePayments();

	const [paymentStep, setPaymentStep] = useState('create'); // 'create', 'processing', 'success', 'error'
	const [paymentMethodId, setPaymentMethodId] = useState(null);
	const [paymentStatus, setPaymentStatus] = useState(null);
	const [savedPaymentMethods, setSavedPaymentMethods] = useState([]);
	const [loadingPaymentMethods, setLoadingPaymentMethods] = useState(false);

	// Create payment intent when modal opens
	useEffect(() => {
		if (isOpen && bill && !paymentIntent) {
			handleCreatePaymentIntent();
		}
	}, [isOpen, bill]);

	// Lock body scroll when modal is open
	useEffect(() => {
		if (isOpen) {
			document.body.style.overflow = 'hidden';
		} else {
			document.body.style.overflow = 'unset';
		}
		
		// Cleanup on unmount
		return () => {
			document.body.style.overflow = 'unset';
		};
	}, [isOpen]);


	// Reset state when modal closes
	useEffect(() => {
		if (!isOpen) {
			setPaymentStep('create');
			setPaymentMethodId(null);
			clearPaymentIntent();
		}
	}, [isOpen, clearPaymentIntent]);

	/**
	 * Create payment intent for the bill
	 */
	const handleCreatePaymentIntent = async () => {
		console.log('🔄 StripePaymentModal.handleCreatePaymentIntent - Creating payment intent for bill:', bill);
		
		setPaymentStep('create');
		
		try {
			const result = await createPaymentIntent(bill.id);
			
			if (result.success) {
				console.log('✅ StripePaymentModal.handleCreatePaymentIntent - Payment intent created:', result.data);
				setPaymentStep('processing');
				toast.success('Payment intent created! Ready to process payment.');
			} else {
				console.error('❌ StripePaymentModal.handleCreatePaymentIntent - Failed:', result.error);
				setPaymentStep('error');
				toast.error(result.error || 'Failed to create payment intent');
			}
		} catch (error) {
			console.error('❌ StripePaymentModal.handleCreatePaymentIntent - Error:', error);
			setPaymentStep('error');
			toast.error('Failed to create payment intent');
		}
	};

	/**
	 * Handle payment confirmation
	 * Supports redirect-based payment methods with return_url
	 */
	const handleConfirmPayment = async () => {
		console.log('🔄 StripePaymentModal.handleConfirmPayment - Confirming payment with return_url:', window.location.origin);
		
		if (!paymentMethodId) {
			toast.error('Please select a payment method');
			return;
		}

		setPaymentStep('processing');
		
		try {
			const result = await confirmPayment(getPaymentIntentId(), paymentMethodId);
			
			if (result.success) {
				console.log('✅ StripePaymentModal.handleConfirmPayment - Payment confirmed:', result.data);
				setPaymentStep('success');
				toast.success('Payment processed successfully!');
				
				// Notify parent component
				if (onPaymentSuccess) {
					onPaymentSuccess({
						billId: bill.id,
						paymentIntentId: getPaymentIntentId(),
						amount: getPaymentAmount(),
						currency: getPaymentCurrency()
					});
				}
			} else {
				console.error('❌ StripePaymentModal.handleConfirmPayment - Failed:', result.error);
				setPaymentStep('error');
				toast.error(result.error || 'Failed to confirm payment');
			}
		} catch (error) {
			console.error('❌ StripePaymentModal.handleConfirmPayment - Error:', error);
			setPaymentStep('error');
			toast.error('Failed to confirm payment');
		}
	};

	/**
	 * Handle redirect-based payment methods
	 */
	const handleRedirectPayment = async () => {
		console.log('🔄 StripePaymentModal.handleRedirectPayment - Handling redirect payment');
		
		setPaymentStep('processing');
		
		try {
			// Import StripeService for redirect handling
			const { StripeService } = await import('../../services/api/stripeService');
			
			const result = await StripeService.handleRedirectPayment(getPaymentIntentId());
			
			if (result.success && result.data.redirect_url) {
				console.log('✅ StripePaymentModal.handleRedirectPayment - Redirecting to:', result.data.redirect_url);
				// Redirect user to Stripe's hosted payment page
				window.location.href = result.data.redirect_url;
			} else {
				console.error('❌ StripePaymentModal.handleRedirectPayment - Failed:', result.error);
				setPaymentStep('error');
				toast.error(result.error || 'Failed to initiate redirect payment');
			}
		} catch (error) {
			console.error('❌ StripePaymentModal.handleRedirectPayment - Error:', error);
			setPaymentStep('error');
			toast.error('Failed to initiate redirect payment');
		}
	};

	/**
	 * Check payment status
	 */
	const handleCheckPaymentStatus = async () => {
		console.log('🔄 StripePaymentModal.handleCheckPaymentStatus - Checking payment status');
		
		try {
			const result = await getPaymentStatus(getPaymentIntentId());
			
			if (result.success) {
				console.log('✅ StripePaymentModal.handleCheckPaymentStatus - Status:', result.data);
				setPaymentStatus(result.data);
				
				// Handle different payment statuses
				if (result.data.status === 'succeeded') {
					setPaymentStep('success');
					toast.success('Payment completed successfully!');
					
					// Notify parent component
					if (onPaymentSuccess) {
						onPaymentSuccess({
							billId: bill.id,
							paymentIntentId: getPaymentIntentId(),
							amount: getPaymentAmount(),
							currency: getPaymentCurrency()
						});
					}
				} else if (result.data.status === 'requires_action') {
					toast.info('Payment requires additional action');
				} else if (result.data.status === 'processing') {
					toast.info('Payment is being processed');
				} else if (result.data.status === 'failed') {
					setPaymentStep('error');
					toast.error('Payment failed');
				}
			} else {
				console.error('❌ StripePaymentModal.handleCheckPaymentStatus - Failed:', result.error);
				toast.error(result.error || 'Failed to check payment status');
			}
		} catch (error) {
			console.error('❌ StripePaymentModal.handleCheckPaymentStatus - Error:', error);
			toast.error('Failed to check payment status');
		}
	};

	/**
	 * Load saved payment methods
	 */
	const handleLoadPaymentMethods = async () => {
		console.log('🔄 StripePaymentModal.handleLoadPaymentMethods - Loading saved payment methods');
		
		setLoadingPaymentMethods(true);
		
		try {
			const result = await getPaymentMethods();
			
			if (result.success) {
				console.log('✅ StripePaymentModal.handleLoadPaymentMethods - Success:', result.data);
				setSavedPaymentMethods(result.data.paymentMethods || []);
				toast.success('Payment methods loaded successfully');
			} else {
				console.error('❌ StripePaymentModal.handleLoadPaymentMethods - Failed:', result.error);
				toast.error(result.error || 'Failed to load payment methods');
			}
		} catch (error) {
			console.error('❌ StripePaymentModal.handleLoadPaymentMethods - Error:', error);
			toast.error('Failed to load payment methods');
		} finally {
			setLoadingPaymentMethods(false);
		}
	};

	/**
	 * Save current payment method
	 */
	const handleSavePaymentMethod = async () => {
		console.log('🔄 StripePaymentModal.handleSavePaymentMethod - Saving payment method:', paymentMethodId);
		
		if (!paymentMethodId || paymentMethodId === 'redirect') {
			toast.error('Please select a valid payment method to save');
			return;
		}
		
		try {
			const result = await savePaymentMethod(paymentMethodId, false);
			
			if (result.success) {
				console.log('✅ StripePaymentModal.handleSavePaymentMethod - Success:', result.data);
				toast.success('Payment method saved successfully!');
				
				// Refresh saved payment methods
				handleLoadPaymentMethods();
			} else {
				console.error('❌ StripePaymentModal.handleSavePaymentMethod - Failed:', result.error);
				toast.error(result.error || 'Failed to save payment method');
			}
		} catch (error) {
			console.error('❌ StripePaymentModal.handleSavePaymentMethod - Error:', error);
			toast.error('Failed to save payment method');
		}
	};

	/**
	 * Create subscription for recurring payments
	 */
	const handleCreateSubscription = async () => {
		console.log('🔄 StripePaymentModal.handleCreateSubscription - Creating subscription for bill:', bill.id);
		
		if (!paymentMethodId || paymentMethodId === 'redirect') {
			toast.error('Please select a valid payment method for subscription');
			return;
		}
		
		try {
			const result = await createSubscription(bill.id, paymentMethodId);
			
			if (result.success) {
				console.log('✅ StripePaymentModal.handleCreateSubscription - Success:', result.data);
				toast.success('Subscription created successfully! Bill will be paid automatically.');
				
				// Notify parent component
				if (onPaymentSuccess) {
					onPaymentSuccess({
						billId: bill.id,
						subscriptionId: result.data.subscriptionId,
						amount: getPaymentAmount(),
						currency: getPaymentCurrency(),
						type: 'subscription'
					});
				}
				
				// Close modal
				handleClose();
			} else {
				console.error('❌ StripePaymentModal.handleCreateSubscription - Failed:', result.error);
				toast.error(result.error || 'Failed to create subscription');
			}
		} catch (error) {
			console.error('❌ StripePaymentModal.handleCreateSubscription - Error:', error);
			toast.error('Failed to create subscription');
		}
	};

	/**
	 * Cancel a subscription
	 */
	const handleCancelSubscription = async (subscriptionId) => {
		console.log('🔄 StripePaymentModal.handleCancelSubscription - Cancelling subscription:', subscriptionId);
		
		try {
			const result = await cancelSubscription(subscriptionId);
			
			if (result.success) {
				console.log('✅ StripePaymentModal.handleCancelSubscription - Success:', result.data);
				toast.success('Subscription cancelled successfully!');
				
				// Refresh saved payment methods to update subscription status
				handleLoadPaymentMethods();
			} else {
				console.error('❌ StripePaymentModal.handleCancelSubscription - Failed:', result.error);
				toast.error(result.error || 'Failed to cancel subscription');
			}
		} catch (error) {
			console.error('❌ StripePaymentModal.handleCancelSubscription - Error:', error);
			toast.error('Failed to cancel subscription');
		}
	};

	/**
	 * Retry payment intent creation
	 */
	const handleRetry = () => {
		console.log('🔄 StripePaymentModal.handleRetry - Retrying payment intent creation');
		handleCreatePaymentIntent();
	};

	/**
	 * Close modal and reset state
	 */
	const handleClose = () => {
		console.log('🔄 StripePaymentModal.handleClose - Closing modal');
		clearPaymentIntent();
		onClose();
	};

	if (!isOpen) return null;

	const modalContent = (
		<div 
			className={`fixed top-0 left-0 right-0 bottom-0 w-full h-full z-[9999] bg-black/80 backdrop-blur-sm ${className}`}
			onClick={handleClose}
			style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
		>
			<div className="absolute inset-0 flex items-center justify-center p-4" onClick={(e) => e.stopPropagation()}>
				<div 
					className="bg-white rounded-lg shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto relative z-10"
				>
				{/* Header */}
				<div className="flex items-center justify-between px-3 py-1 border-b">
					<div className="flex items-center space-x-3">
						<CreditCard className="w-6 h-6 text-purple-600" />
						<h2 className="text-xl font-semibold text-gray-900">
							Pay Bill
						</h2>
					</div>
					<Button
						variant="ghost"
						size="sm"
						onClick={handleClose}
						className="text-gray-400 hover:text-gray-600"
					>
						<X className="w-5 h-5" />
					</Button>
				</div>

				{/* Content */}
				<div className="px-3 pt-1 pb-2">
					{/* Bill Information */}
					{bill && (
						<Card className="mb-1">
							<CardHeader className="p-0">
								<CardTitle className="text-lg">{bill.name}</CardTitle>
							</CardHeader>
						<CardContent className="pt-1 px-0">
							<div className="space-y-2">
								<div className="flex justify-between">
									<span className="text-gray-600">Vendor:</span>
									<span className="font-medium">{bill.vendor}</span>
								</div>
								<div className="flex justify-between">
									<span className="text-gray-600">Amount:</span>
									<span className="font-medium text-lg">${bill.amount}</span>
								</div>
								<div className="flex justify-between">
									<span className="text-gray-600">Due Date:</span>
									<span className="font-medium">{bill.due_date || bill.dueDate}</span>
								</div>
							</div>
						</CardContent>
						</Card>
					)}

					{/* Payment Step Content */}
					{paymentStep === 'create' && (
						<div className="text-center">
							<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-4"></div>
							<p className="text-gray-600">Creating payment intent...</p>
						</div>
					)}

					{paymentStep === 'processing' && isPaymentIntentReady() && (
						<div className="space-y-1">
							<div className="text-center">
								<CheckCircle className="w-6 h-6 text-green-500 mx-auto mb-1" />
								<p className="text-gray-600 mb-2">Payment intent created successfully!</p>
							</div>
							
							<div className="bg-gray-50 p-1 rounded-lg">
								<div className="space-y-1 text-sm">
									<div className="flex justify-between">
										<span className="text-gray-600">Payment Intent ID:</span>
										<span className="font-mono text-xs">{getPaymentIntentId()}</span>
									</div>
									<div className="flex justify-between">
										<span className="text-gray-600">Amount:</span>
										<span className="font-medium">${(getPaymentAmount() / 100).toFixed(2)} {getPaymentCurrency().toUpperCase()}</span>
									</div>
									<div className="flex justify-between">
										<span className="text-gray-600">Return URL:</span>
										<span className="font-mono text-xs">{window.location.origin}</span>
									</div>
									<div className="flex justify-between">
										<span className="text-gray-600">Payment Type:</span>
										<span className="text-xs text-blue-600">Redirect-Based Methods Supported</span>
									</div>
								</div>
							</div>

							<div className="space-y-1">
								<label className="block text-xs font-medium text-gray-700">
									Payment Method
								</label>
								<select
									value={paymentMethodId || ''}
									onChange={(e) => setPaymentMethodId(e.target.value)}
									className="w-full p-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
								>
									<option value="">Select a payment method</option>
									<option value="pm_card_visa">Visa Card (Test)</option>
									<option value="pm_card_mastercard">Mastercard (Test)</option>
									<option value="pm_card_amex">American Express (Test)</option>
									<option value="redirect">Bank Transfer / Digital Wallet (Redirect)</option>
								</select>
							</div>

							<div className="space-y-3">
								{paymentMethodId === 'redirect' ? (
									<Button
										onClick={handleRedirectPayment}
										className="w-full bg-blue-600 hover:bg-blue-700 text-white"
									>
										<CreditCard className="w-4 h-4 mr-2" />
										Pay with Redirect Method
									</Button>
								) : (
									<Button
										onClick={handleConfirmPayment}
										disabled={!paymentMethodId}
										className="w-full bg-purple-600 hover:bg-purple-700 text-white"
									>
										<CreditCard className="w-4 h-4 mr-2" />
										Process Payment
									</Button>
								)}
								
								{/* Payment Status Check Button */}
								<Button
									onClick={handleCheckPaymentStatus}
									variant="outline"
									className="w-full border-gray-300 text-gray-600 hover:bg-gray-50"
								>
									<CheckCircle className="w-4 h-4 mr-2" />
									Check Payment Status
								</Button>
								
								{/* Load Saved Payment Methods Button */}
								<Button
									onClick={handleLoadPaymentMethods}
									disabled={loadingPaymentMethods}
									variant="outline"
									className="w-full border-blue-300 text-blue-600 hover:bg-blue-50"
								>
									{loadingPaymentMethods ? (
										<Loader2 className="w-4 h-4 mr-2 animate-spin" />
									) : (
										<CreditCard className="w-4 h-4 mr-2" />
									)}
									{loadingPaymentMethods ? 'Loading...' : 'Load Saved Payment Methods'}
								</Button>
								
								{/* Save Current Payment Method Button */}
								{paymentMethodId && paymentMethodId !== 'redirect' && (
									<Button
										onClick={handleSavePaymentMethod}
										disabled={loading}
										variant="outline"
										className="w-full border-green-300 text-green-600 hover:bg-green-50"
									>
										{loading ? (
											<Loader2 className="w-4 h-4 mr-2 animate-spin" />
										) : (
											<CheckCircle className="w-4 h-4 mr-2" />
										)}
										{loading ? 'Saving...' : 'Save This Payment Method'}
									</Button>
								)}
								
								{/* Create Subscription Button */}
								{paymentMethodId && paymentMethodId !== 'redirect' && (
									<Button
										onClick={handleCreateSubscription}
										disabled={loading}
										variant="outline"
										className="w-full border-purple-300 text-purple-600 hover:bg-purple-50"
									>
										{loading ? (
											<Loader2 className="w-4 h-4 mr-2 animate-spin" />
										) : (
											<CreditCard className="w-4 h-4 mr-2" />
										)}
										{loading ? 'Creating...' : 'Create Recurring Subscription'}
									</Button>
								)}
								
								{/* Cancel Subscription Button */}
								{bill?.subscriptionId && (
									<Button
										onClick={() => handleCancelSubscription(bill.subscriptionId)}
										disabled={loading}
										variant="outline"
										className="w-full border-red-300 text-red-600 hover:bg-red-50"
									>
										{loading ? (
											<Loader2 className="w-4 h-4 mr-2 animate-spin" />
										) : (
											<X className="w-4 h-4 mr-2" />
										)}
										{loading ? 'Cancelling...' : 'Cancel Subscription'}
									</Button>
								)}
								
								{/* Payment Status Display */}
								{paymentStatus && (
									<div className="bg-gray-50 p-3 rounded-lg">
										<div className="text-sm">
											<div className="flex justify-between mb-1">
												<span className="text-gray-600">Status:</span>
												<span className={`font-medium ${
													paymentStatus.status === 'succeeded' ? 'text-green-600' :
													paymentStatus.status === 'processing' ? 'text-blue-600' :
													paymentStatus.status === 'failed' ? 'text-red-600' :
													'text-yellow-600'
												}`}>
													{paymentStatus.status}
												</span>
											</div>
											{paymentStatus.last_payment_error && (
												<div className="text-xs text-red-600 mt-1">
													Error: {paymentStatus.last_payment_error.message}
												</div>
											)}
										</div>
									</div>
								)}
								
								{/* Saved Payment Methods Display */}
								{savedPaymentMethods.length > 0 && (
									<div className="bg-blue-50 p-3 rounded-lg">
										<div className="text-sm font-medium text-blue-800 mb-2">
											Saved Payment Methods ({savedPaymentMethods.length})
										</div>
										<div className="space-y-2">
											{savedPaymentMethods.map((method, index) => (
												<div key={index} className="flex items-center justify-between text-xs text-blue-700">
													<span>Payment Method {index + 1}</span>
													<span className="font-mono">{method.id || 'N/A'}</span>
												</div>
											))}
										</div>
									</div>
								)}
								
								{savedPaymentMethods.length === 0 && !loadingPaymentMethods && (
									<div className="bg-gray-50 p-3 rounded-lg text-center">
										<div className="text-sm text-gray-600">
											No saved payment methods found
										</div>
									</div>
								)}
							</div>
						</div>
					)}

					{paymentStep === 'success' && (
						<div className="text-center">
							<CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
							<h3 className="text-lg font-semibold text-gray-900 mb-2">Payment Successful!</h3>
							<p className="text-gray-600 mb-4">Your bill has been paid successfully.</p>
							<Button
								onClick={handleClose}
								className="bg-green-600 hover:bg-green-700 text-white"
							>
								Close
							</Button>
						</div>
					)}

					{paymentStep === 'error' && (
						<div className="text-center">
							<AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
							<h3 className="text-lg font-semibold text-gray-900 mb-2">Payment Failed</h3>
							<p className="text-gray-600 mb-4">{error || 'An error occurred while processing your payment.'}</p>
							<div className="space-x-3">
								<Button
									onClick={handleRetry}
									variant="outline"
									className="border-purple-600 text-purple-600 hover:bg-purple-50"
								>
									Try Again
								</Button>
								<Button
									onClick={handleClose}
									variant="outline"
									className="border-gray-300 text-gray-600 hover:bg-gray-50"
								>
									Cancel
								</Button>
							</div>
						</div>
					)}
				</div>
			</div>
			</div>
		</div>
	);

	return createPortal(modalContent, document.body);
}

export default StripePaymentModal;
