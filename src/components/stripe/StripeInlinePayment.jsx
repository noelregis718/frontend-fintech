import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { stripePromise, isStripeConfigured } from '../../config/stripe';
import { useStripePayments } from '../../hooks/useStripePayments';
import { Button } from '../ui/button';
import { 
  CreditCard, 
  Loader2, 
  Calendar,
  CheckCircle
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'react-hot-toast';

/**
 * StripeInlinePaymentContent Component
 * Handles the actual payment form with Stripe Payment Element
 */
function StripeInlinePaymentContent({ 
  bill, 
  onPaymentSuccess, 
  onCancel,
  paymentIntentId: propPaymentIntentId,
  className = "" 
}) {
  const stripe = useStripe();
  const elements = useElements();
  const { getPaymentStatus, confirmPayment } = useStripePayments();
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [isElementReady, setIsElementReady] = useState(false);
  const [elementError, setElementError] = useState(null);
  
  // Debug: Log stripe and elements status
  useEffect(() => {
    console.log('🔍 StripeInlinePaymentContent - Stripe/Elements status:', {
      stripe: !!stripe,
      elements: !!elements,
      stripeReady: stripe !== null,
      elementsReady: elements !== null,
      timestamp: new Date().toISOString()
    });
  }, [stripe, elements]);
  
  // Debug: Log stripe and elements status
  useEffect(() => {
    console.log('🔍 StripeInlinePaymentContent - Stripe/Elements status:', {
      stripe: !!stripe,
      elements: !!elements,
      stripeReady: stripe !== null,
      elementsReady: elements !== null
    });
  }, [stripe, elements]);

  /**
   * Handle payment submission
   */
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!stripe || !elements) return;

    if (!isElementReady) return;

    setIsProcessing(true);

    try {
      // Wait a small moment to ensure elements are fully ready
      await new Promise(resolve => setTimeout(resolve, 100));

      // Submit payment to validate form
      const { error: submitError } = await elements.submit();
      
      if (submitError) {
        console.error('❌ PaymentElement submit error:', submitError);
        setIsProcessing(false);
        return;
      }

      // Get payment method from PaymentElement
      const { error: pmError, paymentMethod } = await stripe.createPaymentMethod({
        elements,
      });

      if (pmError || !paymentMethod) {
        console.error('❌ Failed to create payment method:', pmError);
        setIsProcessing(false);
        return;
      }

      console.log('✅ Payment method created:', paymentMethod.id);

      // Get payment intent ID - try multiple sources
      let intentId = propPaymentIntentId;
      
      // If not provided as prop, try to extract from client secret
      // Client secret format: pi_xxx_secret_yyy
      if (!intentId) {
        // Try to get from Elements context (if available)
        const paymentElement = elements?.getElement?.('payment');
        if (paymentElement?._clientSecret) {
          const clientSecret = paymentElement._clientSecret;
          intentId = clientSecret.split('_secret_')[0];
        }
      }

      // If still not found, try to get it from the bill
      if (!intentId && bill.paymentIntentId) {
        intentId = bill.paymentIntentId;
      }

      if (!intentId) {
        console.error('❌ Payment intent ID not found. Cannot confirm payment.');
        console.error('Available sources:', {
          propPaymentIntentId,
          billPaymentIntentId: bill.paymentIntentId,
          bill: bill
        });
        setIsProcessing(false);
        return;
      }

      console.log('✅ Using payment intent ID:', intentId);

      console.log('🔄 Confirming payment with backend:', {
        paymentIntentId: intentId,
        paymentMethodId: paymentMethod.id
      });

      // Call backend endpoint to confirm payment
      const result = await confirmPayment(intentId, paymentMethod.id);

      if (result.success) {
        console.log('✅ Payment confirmed successfully:', result.data);
        
        if (onPaymentSuccess) {
          onPaymentSuccess({
            billId: bill.id,
            paymentIntentId: intentId,
            paymentMethodId: paymentMethod.id,
            amount: result.data.amount || bill.amount * 100, // Convert to cents
            currency: result.data.currency || 'usd',
            status: result.data.status || 'succeeded'
          });
        }
      } else {
        console.error('❌ Payment confirmation failed:', result.error);
        setIsProcessing(false);
      }
    } catch (error) {
      console.error('❌ Payment submission error:', error);
      setIsProcessing(false);
    }
  };

  // Minimal UI – no extra success banners

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className={`bg-white border border-gray-200 rounded-lg shadow-sm ${className}`}
    >
      {/* Bill Information - Top Section */}
      <div className="p-4 border-b border-gray-200">
        <h3 className="text-lg font-bold text-gray-900 mb-3">{bill.name}</h3>
        <div className="space-y-2 text-sm">
          <div className="flex items-center space-x-2">
            <span className="text-gray-600">Vendor:</span>
            <span className="font-medium">{bill.vendor || bill.merchant || 'N/A'}</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-gray-600">Amount:</span>
            <span className="font-medium text-lg">${bill.amount}</span>
          </div>
          <div className="flex items-center space-x-2">
            <Calendar className="w-4 h-4 text-gray-500" />
            <span className="text-gray-600">Due Date:</span>
            <span className="font-medium">
              {(() => {
                const dueDateValue = bill.nextDueDate || bill.next_due_date || bill.dueDate || bill.due_date;
                if (dueDateValue) {
                  try {
                    const date = new Date(dueDateValue);
                    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
                  } catch (e) {
                    return dueDateValue;
                  }
                }
                return 'Not set';
              })()}
            </span>
          </div>
        </div>
      </div>

      {/* Payment Form */}
      <div className="p-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Payment Element */}
          <div className="space-y-2">
            <h3 className="text-base font-semibold text-gray-900 mb-3">Payment Method</h3>
            <div className="border-2 border-gray-200 rounded-lg p-5 bg-white" style={{ minHeight: '280px' }}>
              {(() => {
                console.log('🔍 PaymentElement render check:', { 
                  stripe: !!stripe, 
                  elements: !!elements,
                  isElementReady 
                });
                
                if (!stripe || !elements) {
                  return (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-5 h-5 animate-spin text-purple-600 mr-2" />
                      <span className="text-gray-600">
                        {!stripe ? 'Loading Stripe...' : !elements ? 'Loading payment form...' : 'Preparing payment form...'}
                      </span>
                    </div>
                  );
                }
                
                // Show error if PaymentElement failed to load
                if (elementError) {
                  const isClientSecretMismatch = elementError?.type === 'invalid_request_error' && 
                                                 elementError?.param === 'client_secret' &&
                                                 elementError?.message?.includes('does not match');
                  const isMockError = elementError?.type === 'validation_error' || 
                                     elementError?.code === 'resource_missing' ||
                                     elementError?.message?.includes('400');
                  
                  return (
                    <div className="flex flex-col items-center justify-center py-8 px-4">
                      <div className="text-red-600 mb-2">
                        <svg className="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <p className="text-red-600 font-medium text-center mb-1">
                        Payment form failed to load
                      </p>
                      <p className="text-gray-600 text-sm text-center">
                        {isClientSecretMismatch 
                          ? 'The payment intent from the server is invalid. Please contact support or try again.'
                          : isMockError 
                            ? 'Mock payment intents are not supported. Please use a real backend that creates actual Stripe payment intents.'
                            : 'Please try refreshing the page or contact support if the issue persists.'}
                      </p>
                      {elementError?.message && (
                        <p className="text-gray-500 text-xs text-center mt-2 max-w-md">
                          Error: {elementError.message}
                        </p>
                      )}
                      {isClientSecretMismatch && (
                        <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-800 max-w-md">
                          <p className="font-semibold mb-1">Possible causes:</p>
                          <ul className="list-disc list-inside space-y-1">
                            <li>Backend returned an invalid client secret</li>
                            <li>Payment intent was created with a different Stripe account</li>
                            <li>Payment intent was deleted or expired</li>
                          </ul>
                        </div>
                      )}
                    </div>
                  );
                }
                
                console.log('✅ Rendering PaymentElement - stripe and elements are ready');
                console.log('🔍 PaymentElement render details:', {
                  stripe: !!stripe,
                  elements: !!elements,
                  paymentIntentId: propPaymentIntentId
                });
                
                return (
                  <div id="stripe-payment-element-container" className="w-full">
                    <PaymentElement
                      key={`payment-element-${propPaymentIntentId || 'default'}`}
                      options={{
                        paymentMethodOrder: ['card'],
                        layout: 'tabs',
                        fields: {
                          billingDetails: {
                            name: 'never',
                            email: 'never',
                            phone: 'never',
                            address: {
                              country: 'auto'
                            }
                          }
                        },
                        defaultValues: {
                          billingDetails: {
                            address: {
                              country: 'IN'
                            }
                          }
                        }
                      }}
                      onReady={() => { 
                        console.log('✅ PaymentElement is ready and rendered');
                        setIsElementReady(true); 
                      }}
                      onLoaderStart={() => {
                        console.log('🔄 PaymentElement loader started');
                      }}
                      onChange={(event) => {
                        console.log('🔄 PaymentElement onChange:', event);
                      }}
                      onError={(error) => {
                        console.error('❌ PaymentElement error:', error);
                        console.error('❌ PaymentElement error details:', {
                          type: error?.type,
                          code: error?.code,
                          message: error?.message,
                          param: error?.param,
                          status: error?.status
                        });
                        setElementError(error);
                        
                        // Check for client secret mismatch error
                        if (error?.type === 'invalid_request_error' && 
                            error?.param === 'client_secret' &&
                            error?.message?.includes('client_secret') &&
                            error?.message?.includes('does not match')) {
                          console.error('❌ CRITICAL: Client secret mismatch - The client secret does not match any PaymentIntent in Stripe');
                          console.error('❌ This usually means:');
                          console.error('   1. The backend returned an invalid client secret');
                          console.error('   2. The payment intent was created with a different Stripe account');
                          console.error('   3. The payment intent was deleted or expired');
                          console.error('   4. The client secret format is incorrect');
                        }
                      }}
                    />
                  </div>
                );
              })()}
            </div>
          </div>

          {/* No extra error/status UI */}

          {/* Action Buttons */}
          <div className="flex space-x-3 pt-2">
            <Button
              type="submit"
              disabled={!stripe || !elements || !isElementReady || isProcessing}
              className="flex-1 bg-purple-600 hover:bg-purple-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={(e) => { if (!stripe || !elements || !isElementReady) e.preventDefault(); }}
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4 mr-2" />
                  Pay ${bill.amount}
                </>
              )}
            </Button>
            
            <Button
              type="button"
              onClick={onCancel}
              variant="outline"
              className="border-gray-300 text-gray-600 hover:bg-gray-50"
            >
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </motion.div>
  );
}

/**
 * StripeInlinePayment Component
 * Wraps the payment content with Stripe Elements provider
 */
export function StripeInlinePayment({ 
  bill, 
  onPaymentSuccess, 
  onCancel,
  className = "" 
}) {
  const [clientSecret, setClientSecret] = useState(null);
  const [paymentIntentId, setPaymentIntentId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreatingIntent, setIsCreatingIntent] = useState(false);
  const hasShownToast = useRef(false);
  const { createPaymentIntent } = useStripePayments();

  // Reset toast flag when bill changes
  useEffect(() => {
    hasShownToast.current = false;
  }, [bill?.id]);

  // Create payment intent and get client secret - only once per bill
  useEffect(() => {
    if (bill && bill.id && !clientSecret && !isCreatingIntent) {
      handleCreatePaymentIntent();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bill?.id]); // Removed clientSecret from dependencies to prevent re-runs

  const handleCreatePaymentIntent = async () => {
    if (!bill || !bill.id) { 
      console.log('⚠️ StripeInlinePayment: No bill or bill.id provided');
      setIsLoading(false); 
      return; 
    }

    // Prevent duplicate calls
    if (isCreatingIntent || clientSecret) {
      console.log('⚠️ StripeInlinePayment: Payment intent already being created or exists');
      return;
    }

    setIsCreatingIntent(true);
    setIsLoading(true);
    console.log('🔄 StripeInlinePayment: Creating payment intent for bill:', bill.id);

    try {
      const result = await createPaymentIntent(bill.id);
      console.log('📦 StripeInlinePayment: Payment intent result:', JSON.stringify(result, null, 2));
      
      // stripeService.createPaymentIntent returns: { success: true, data: paymentData }
      // where paymentData = response.data.data || response.data (from stripeService)
      // So result.data should contain the paymentData with clientSecret
      let clientSecretValue = null;
      let intentId = null;
      
      if (result && result.success && result.data) {
        // result.data should directly contain clientSecret (already extracted by stripeService)
        clientSecretValue = result.data.clientSecret;
        
        // Also extract payment intent ID
        intentId = result.data.paymentIntentId || 
                   result.data.payment_intent_id ||
                   result.data.id ||
                   (clientSecretValue ? clientSecretValue.split('_secret_')[0] : null);
        
        console.log('🔍 StripeInlinePayment: Extracted values:', {
          clientSecret: clientSecretValue ? clientSecretValue.substring(0, 20) + '...' : 'NOT FOUND',
          intentId: intentId || 'NOT FOUND',
          resultDataKeys: Object.keys(result.data || {})
        });
        
        if (clientSecretValue) {
          // Validate client secret format before using it
          // Stripe client secrets should be in format: pi_xxx_secret_yyy
          const isValidFormat = /^pi_[a-zA-Z0-9]+_secret_[a-zA-Z0-9]+$/.test(clientSecretValue);
          
          if (!isValidFormat) {
            console.error('❌ StripeInlinePayment: Invalid client secret format:', clientSecretValue);
            console.error('❌ Expected format: pi_xxx_secret_yyy');
            setIsLoading(false);
            setIsCreatingIntent(false);
            toast.error('Invalid payment intent format received from server');
            return;
          }
          
          console.log('✅ StripeInlinePayment: Client secret found and validated:', clientSecretValue.substring(0, 20) + '...');
          console.log('✅ StripeInlinePayment: Payment intent ID:', intentId);
          console.log('✅ StripeInlinePayment: Full client secret length:', clientSecretValue.length);
          setClientSecret(clientSecretValue);
          if (intentId) {
            setPaymentIntentId(intentId);
          }
          setIsLoading(false);
          setIsCreatingIntent(false);
          // Show success toast only once
          if (!hasShownToast.current) {
            hasShownToast.current = true;
            toast.success('Payment intent created successfully!', {
              icon: '✅',
              duration: 3000
            });
          }
        } else {
          console.error('❌ StripeInlinePayment: Client secret not found in result.data');
          console.error('❌ Full result:', result);
          console.error('❌ Available keys in result.data:', Object.keys(result.data || {}));
          console.error('❌ result.data content:', JSON.stringify(result.data, null, 2));
          setIsLoading(false);
          setIsCreatingIntent(false);
          toast.error('Failed to get payment details from server');
        }
      } else {
        console.error('❌ StripeInlinePayment: Payment intent creation failed:', result);
        setIsLoading(false);
        setIsCreatingIntent(false);
        toast.error('Failed to create payment intent');
      }
    } catch (error) {
      console.error('❌ StripeInlinePayment: Error creating payment intent:', error);
      console.error('❌ Error details:', {
        message: error?.message,
        response: error?.response?.data,
        status: error?.response?.status
      });
      setIsLoading(false);
      setIsCreatingIntent(false);
    }
  };

  // All hooks must be called before any conditional returns
  // Only create options when clientSecret is available and stable
  // Use useMemo to prevent recreating options object unnecessarily
  const options = useMemo(() => {
    if (!clientSecret) {
      return null;
    }
    return {
      clientSecret,
      appearance: {
        theme: 'stripe',
        variables: {
          colorPrimary: '#7c3aed',
          colorBackground: '#ffffff',
          colorText: '#1f2937',
          colorDanger: '#ef4444',
          fontFamily: 'Inter, system-ui, sans-serif',
          spacingUnit: '4px',
          borderRadius: '8px',
        },
      },
    };
  }, [clientSecret]);

  // Now we can do conditional returns after all hooks
  if (!bill) {
    return null;
  }

  // Check if Stripe is properly configured
  if (!isStripeConfigured) {
    return null;
  }

  // Final safety check
  if (!stripePromise) {
    return null;
  }

  if (isLoading) {
    return (
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        exit={{ opacity: 0, height: 0 }}
        className={`bg-gray-50 border border-gray-200 rounded-lg p-4 ${className}`}
      >
        <div className="flex items-center justify-center space-x-3">
          <Loader2 className="w-5 h-5 animate-spin text-purple-600" />
          <span className="text-gray-600">Preparing payment form...</span>
        </div>
      </motion.div>
    );
  }

  if (!clientSecret || !options) {
    console.error('❌ StripeInlinePayment: Missing clientSecret or options', { clientSecret, options });
    return (
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        exit={{ opacity: 0, height: 0 }}
        className={`bg-red-50 border border-red-200 rounded-lg p-4 ${className}`}
      >
        <div className="text-center">
          <p className="text-red-600 font-medium mb-2">Failed to initialize payment form</p>
          <p className="text-red-500 text-sm">
            {!clientSecret ? 'Client secret not received from server' : 'Payment options not configured'}
          </p>
        </div>
      </motion.div>
    );
  }

  console.log('✅ StripeInlinePayment: Rendering Elements with clientSecret:', clientSecret.substring(0, 20) + '...');
  console.log('✅ StripeInlinePayment: Options:', JSON.stringify(options, null, 2));

  return (
    <Elements stripe={stripePromise} options={options} key={`elements-${clientSecret.substring(0, 20)}`}>
      <StripeInlinePaymentContent
        bill={bill}
        onPaymentSuccess={onPaymentSuccess}
        onCancel={onCancel}
        paymentIntentId={paymentIntentId}
        className={className}
      />
    </Elements>
  );
}

export default StripeInlinePayment;