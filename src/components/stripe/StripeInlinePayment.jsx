import React, { useState, useEffect } from 'react';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { stripePromise, isStripeConfigured } from '../../config/stripe';
import { useStripePayments } from '../../hooks/useStripePayments';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { 
  CreditCard, 
  Loader2, 
  CheckCircle, 
  AlertCircle, 
  X,
  DollarSign,
  Calendar,
  Building2
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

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
  const [error, setError] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState(null);

  /**
   * Handle payment submission
   */
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!stripe || !elements) {
      console.error('❌ StripeInlinePayment.handleSubmit - Stripe not ready');
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      console.log('🔄 StripeInlinePayment.handleSubmit - Processing payment...');

      // Submit payment
      const { error: submitError } = await elements.submit();
      
      if (submitError) {
        console.error('❌ StripeInlinePayment.handleSubmit - Submit error:', submitError);
        setError(submitError.message);
        setIsProcessing(false);
        toast.error(submitError.message);
        return;
      }

      // Confirm payment
      const { error: confirmError, paymentIntent: confirmedPaymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/bills`,
        },
        redirect: 'if_required',
      });

      if (confirmError) {
        console.error('❌ StripeInlinePayment.handleSubmit - Confirm error:', confirmError);
        setError(confirmError.message);
        setIsProcessing(false);
        toast.error(confirmError.message);
        return;
      }

      if (confirmedPaymentIntent.status === 'succeeded') {
        console.log('✅ StripeInlinePayment.handleSubmit - Payment succeeded:', confirmedPaymentIntent);
        setPaymentStatus('succeeded');
        toast.success('Payment successful!');
        
        // Notify parent component
        if (onPaymentSuccess) {
          onPaymentSuccess({
            billId: bill.id,
            paymentIntentId: confirmedPaymentIntent.id,
            amount: confirmedPaymentIntent.amount,
            currency: confirmedPaymentIntent.currency,
            status: confirmedPaymentIntent.status
          });
        }
      } else if (confirmedPaymentIntent.status === 'requires_action') {
        console.log('🔄 StripeInlinePayment.handleSubmit - Payment requires action');
        setPaymentStatus('requires_action');
        toast.info('Payment requires additional verification');
      } else {
        console.log('🔄 StripeInlinePayment.handleSubmit - Payment status:', confirmedPaymentIntent.status);
        setPaymentStatus(confirmedPaymentIntent.status);
      }

      setIsProcessing(false);
    } catch (error) {
      console.error('❌ StripeInlinePayment.handleSubmit - Error:', error);
      setError('Payment failed. Please try again.');
      setIsProcessing(false);
      toast.error('Payment failed. Please try again.');
    }
  };

  if (paymentStatus === 'succeeded') {
    return (
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        exit={{ opacity: 0, height: 0 }}
        className={`bg-green-50 border border-green-200 rounded-lg p-4 ${className}`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <CheckCircle className="w-5 h-5 text-green-600" />
            <span className="text-green-800 font-medium">Payment successful!</span>
          </div>
          <Button
            onClick={onCancel}
            size="sm"
            variant="outline"
            className="border-green-300 text-green-600 hover:bg-green-50"
          >
            Close
          </Button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className={`bg-white border border-gray-200 rounded-lg shadow-sm ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <CreditCard className="w-5 h-5 text-purple-600" />
          <h3 className="text-lg font-semibold text-gray-900">Pay with Stripe</h3>
        </div>
        <Button
          onClick={onCancel}
          variant="ghost"
          size="sm"
          className="text-gray-400 hover:text-gray-600"
        >
          <X className="w-4 h-4" />
        </Button>
      </div>

      {/* Bill Information */}
      <div className="p-4 border-b border-gray-200">
        <Card className="bg-gray-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{bill.name}</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="flex items-center space-x-2">
                <Building2 className="w-4 h-4 text-gray-500" />
                <span className="text-gray-600">Vendor:</span>
                <span className="font-medium">{bill.vendor}</span>
              </div>
              <div className="flex items-center space-x-2">
                <DollarSign className="w-4 h-4 text-gray-500" />
                <span className="text-gray-600">Amount:</span>
                <span className="font-medium text-lg">${bill.amount}</span>
              </div>
              <div className="flex items-center space-x-2 col-span-2">
                <Calendar className="w-4 h-4 text-gray-500" />
                <span className="text-gray-600">Due Date:</span>
                <span className="font-medium">{bill.due_date || bill.dueDate}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Payment Form */}
      <div className="p-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Payment Element */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              Payment Method
            </label>
            <div className="border border-gray-300 rounded-lg p-3 min-h-[120px]">
              <PaymentElement 
                options={{
                  layout: 'tabs',
                  paymentMethodOrder: ['card', 'apple_pay', 'google_pay', 'link'],
                }}
              />
            </div>
          </div>

          {/* Error Display */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <div className="flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-red-600" />
                <span className="text-red-800 text-sm">{error}</span>
              </div>
            </div>
          )}

          {/* Payment Status */}
          {paymentStatus && paymentStatus !== 'succeeded' && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <div className="flex items-center space-x-2">
                <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
                <span className="text-blue-800 text-sm">
                  Payment status: {paymentStatus}
                </span>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex space-x-3 pt-2">
            <Button
              type="submit"
              disabled={!stripe || !elements || isProcessing}
              className="flex-1 bg-purple-600 hover:bg-purple-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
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
  const [error, setError] = useState(null);
  const { createPaymentIntent } = useStripePayments();

  // Create payment intent and get client secret
  useEffect(() => {
    if (bill && !clientSecret) {
      handleCreatePaymentIntent();
    }
  }, [bill]);

  const handleCreatePaymentIntent = async () => {
    console.log('🔄 StripeInlinePayment.handleCreatePaymentIntent - Creating payment intent for bill:', bill);
    
    setIsLoading(true);
    setError(null);

    try {
      const result = await createPaymentIntent(bill.id);
      
      console.log('🔄 StripeInlinePayment.handleCreatePaymentIntent - Result:', result);
      
      if (result && result.success && result.data && result.data.clientSecret) {
        console.log('✅ StripeInlinePayment.handleCreatePaymentIntent - Payment intent created:', result.data);
        setClientSecret(result.data.clientSecret);
        setIsLoading(false);
        toast.success('Payment form ready!');
      } else {
        console.error('❌ StripeInlinePayment.handleCreatePaymentIntent - Failed:', result);
        
        // Handle different error scenarios
        let errorMessage = 'Failed to create payment intent';
        
        if (!result) {
          errorMessage = 'No response from server. Please check your backend connection.';
        } else if (!result.success) {
          errorMessage = result.error || 'Payment intent creation failed';
        } else if (!result.data) {
          errorMessage = 'Invalid response data from server';
        } else if (!result.data.clientSecret) {
          errorMessage = 'Missing client secret in response';
        }
        
        setError(errorMessage);
        setIsLoading(false);
        toast.error(errorMessage);
      }
    } catch (error) {
      console.error('❌ StripeInlinePayment.handleCreatePaymentIntent - Error:', error);
      const errorMessage = error.message || 'Failed to create payment intent';
      setError(errorMessage);
      setIsLoading(false);
      toast.error(errorMessage);
    }
  };

  if (!bill) {
    return null;
  }

  // Check if Stripe is properly configured
  if (!isStripeConfigured) {
    return (
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        exit={{ opacity: 0, height: 0 }}
        className={`bg-red-50 border border-red-200 rounded-lg p-4 ${className}`}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <span className="text-red-800 font-medium">Stripe Configuration Error</span>
            </div>
          </div>
          
          <div className="text-sm text-red-700">
            <p className="mb-2">Stripe is not properly configured. Please check:</p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>VITE_STRIPE_PUBLISHABLE_KEY is set in your environment variables</li>
              <li>The key is valid and starts with pk_test_ or pk_live_</li>
              <li>You have restarted your development server after adding the key</li>
            </ul>
            <p className="mt-2 font-medium">Get your key from: https://dashboard.stripe.com/apikeys</p>
          </div>
          
          <div className="flex space-x-2">
            <Button
              onClick={() => window.open('https://dashboard.stripe.com/apikeys', '_blank')}
              size="sm"
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              Get Stripe Keys
            </Button>
            <Button
              onClick={onCancel}
              size="sm"
              variant="outline"
              className="border-gray-300 text-gray-600 hover:bg-gray-50"
            >
              Cancel
            </Button>
          </div>
        </div>
      </motion.div>
    );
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

  if (!clientSecret) {
    return (
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        exit={{ opacity: 0, height: 0 }}
        className={`bg-red-50 border border-red-200 rounded-lg p-4 ${className}`}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <span className="text-red-800">{error || 'Failed to initialize payment form'}</span>
            </div>
          </div>
          
          <div className="text-sm text-red-700">
            <p className="mb-2">LIVE MODE ERROR - This usually means:</p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Backend API is not running</li>
              <li>Stripe endpoint is not configured</li>
              <li>Missing Stripe secret key on backend</li>
              <li>Invalid Stripe publishable key</li>
              <li>Network connection issues</li>
            </ul>
            <p className="mt-2 font-medium">⚠️ This is LIVE MODE - No mock payments allowed!</p>
          </div>
          
          <div className="flex space-x-2">
            <Button
              onClick={handleCreatePaymentIntent}
              size="sm"
              variant="outline"
              className="border-red-300 text-red-600 hover:bg-red-50"
            >
              Retry
            </Button>
            <Button
              onClick={() => window.open('https://dashboard.stripe.com/apikeys', '_blank')}
              size="sm"
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              Check Stripe Keys
            </Button>
            <Button
              onClick={onCancel}
              size="sm"
              variant="outline"
              className="border-gray-300 text-gray-600 hover:bg-gray-50"
            >
              Cancel
            </Button>
          </div>
        </div>
      </motion.div>
    );
  }

  const options = {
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

  // Final safety check
  if (!stripePromise) {
    return (
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        exit={{ opacity: 0, height: 0 }}
        className={`bg-red-50 border border-red-200 rounded-lg p-4 ${className}`}
      >
        <div className="flex items-center justify-center space-x-3">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <span className="text-red-800">Stripe failed to initialize. Please check your configuration.</span>
        </div>
      </motion.div>
    );
  }

  return (
    <Elements stripe={stripePromise} options={options}>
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