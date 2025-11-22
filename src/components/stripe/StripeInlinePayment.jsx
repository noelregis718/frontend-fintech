import React, { useState, useEffect, useMemo } from 'react';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { stripePromise, isStripeConfigured } from '../../config/stripe';
import { useStripePayments } from '../../hooks/useStripePayments';
import { Button } from '../ui/button';
import { 
  CreditCard, 
  Loader2, 
  Calendar
} from 'lucide-react';
import { motion } from 'framer-motion';

/**
 * StripeInlinePaymentContent Component
 * Handles the actual payment form with Stripe Payment Element
 */
function StripeInlinePaymentContent({ 
  bill, 
  onPaymentSuccess, 
  onCancel,
  className = "" 
}) {
  const stripe = useStripe();
  const elements = useElements();
  const { getPaymentStatus } = useStripePayments();
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [isElementReady, setIsElementReady] = useState(false);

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

      // Submit payment
      const { error: submitError } = await elements.submit();
      
      if (submitError) { setIsProcessing(false); return; }

      // Confirm payment
      const { error: confirmError, paymentIntent: confirmedPaymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/bills`,
        },
        redirect: 'if_required',
      });

      if (confirmError) { setIsProcessing(false); return; }

      if (confirmedPaymentIntent && confirmedPaymentIntent.status === 'succeeded') {
        if (onPaymentSuccess) {
          onPaymentSuccess({
            billId: bill.id,
            paymentIntentId: confirmedPaymentIntent.id,
            amount: confirmedPaymentIntent.amount,
            currency: confirmedPaymentIntent.currency,
            status: confirmedPaymentIntent.status
          });
        }
      }

      setIsProcessing(false);
    } catch (_) { setIsProcessing(false); }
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
            <div className="border-2 border-gray-200 rounded-lg p-5 bg-gray-50" style={{ minHeight: '280px' }}>
              {stripe && elements ? (
                <PaymentElement
                  options={{
                    paymentMethodOrder: ['card'],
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
                    console.log('✅ Stripe PaymentElement is ready');
                    setIsElementReady(true); 
                  }}
                  onLoadError={(error) => {
                    console.error('❌ Stripe PaymentElement load error:', error);
                  }}
                />
              ) : (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-5 h-5 animate-spin text-purple-600 mr-2" />
                  <span className="text-gray-600">Loading payment form...</span>
                  {/* Debug info */}
                  {process.env.NODE_ENV === 'development' && (
                    <div className="text-xs text-gray-400 mt-2">
                      Stripe: {stripe ? '✅' : '❌'} | Elements: {elements ? '✅' : '❌'}
                    </div>
                  )}
                </div>
              )}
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
  const [isLoading, setIsLoading] = useState(true);
  const { createPaymentIntent } = useStripePayments();

  // Create payment intent and get client secret
  useEffect(() => {
    if (bill && bill.id && !clientSecret) {
      handleCreatePaymentIntent();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bill?.id, clientSecret]);

  const handleCreatePaymentIntent = async () => {
    if (!bill || !bill.id) { 
      console.warn('⚠️ No bill or bill.id provided');
      setIsLoading(false); 
      return; 
    }

    console.log('🔄 Creating payment intent for bill:', bill.id);
    setIsLoading(true);

    try {
      const result = await createPaymentIntent(bill.id);
      console.log('📦 Payment intent result:', result);
      
      if (result && result.success && result.data && result.data.clientSecret) {
        console.log('✅ Client secret received:', result.data.clientSecret.substring(0, 20) + '...');
        setClientSecret(result.data.clientSecret);
        setIsLoading(false);
      } else {
        console.error('❌ Invalid payment intent response:', result);
        setIsLoading(false);
      }
    } catch (error) {
      console.error('❌ Error creating payment intent:', error);
      setIsLoading(false);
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
    return null;
  }

  return (
    <Elements stripe={stripePromise} options={options} key={clientSecret}>
      <StripeInlinePaymentContent
        bill={bill}
        onPaymentSuccess={onPaymentSuccess}
        onCancel={onCancel}
        className={className}
      />
    </Elements>
  );
}

export default StripeInlinePayment;