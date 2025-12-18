import React, { useState } from 'react';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { stripePromise, isStripeConfigured } from '../../config/stripe';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { toast } from 'react-hot-toast';

/**
 * StripeTestComponent - For testing Stripe integration without backend
 */
export function StripeTestComponent({ bill, onClose }) {
  const [clientSecret, setClientSecret] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const createMockPaymentIntent = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Create a mock client secret for testing
      const mockClientSecret = `pi_test_${Date.now()}_secret_${Math.random().toString(36).substr(2, 9)}`;
      
      setClientSecret(mockClientSecret);
      setIsLoading(false);
      toast.success('Mock payment intent created for testing!');
    } catch (error) {
      setError('Failed to create mock payment intent');
      setIsLoading(false);
      toast.error('Failed to create mock payment intent');
    }
  };

  // Check if Stripe is properly configured
  if (!isStripeConfigured) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="text-center space-y-4">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Stripe Configuration Error</h3>
            <p className="text-gray-600 mt-2">
              Stripe is not properly configured. Please check your environment variables.
            </p>
            <div className="text-sm text-gray-500 mt-2">
              <p>Make sure VITE_STRIPE_PUBLISHABLE_KEY is set in your environment variables.</p>
              <p>Get your key from: https://dashboard.stripe.com/apikeys</p>
            </div>
          </div>
          <Button
            onClick={onClose}
            variant="outline"
            className="border-gray-300 text-gray-600 hover:bg-gray-50"
          >
            Close
          </Button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <div className="flex items-center justify-center space-x-3">
          <Loader2 className="w-5 h-5 animate-spin text-purple-600" />
          <span className="text-gray-600">Creating mock payment intent...</span>
        </div>
      </div>
    );
  }

  if (!clientSecret) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="text-center space-y-4">
          <AlertCircle className="w-8 h-8 text-orange-500 mx-auto" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Backend Not Available</h3>
            <p className="text-gray-600 mt-2">
              The backend payment intent creation is failing. You can test the Stripe UI with a mock payment intent.
            </p>
          </div>
          <div className="space-x-3">
            <Button
              onClick={createMockPaymentIntent}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              Create Mock Payment Intent
            </Button>
            <Button
              onClick={onClose}
              variant="outline"
              className="border-gray-300 text-gray-600 hover:bg-gray-50"
            >
              Cancel
            </Button>
          </div>
        </div>
      </div>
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

  return (
    <Elements stripe={stripePromise} options={options}>
      <StripeTestContent bill={bill} onClose={onClose} />
    </Elements>
  );
}

function StripeTestContent({ bill, onClose }) {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      const { error: submitError } = await elements.submit();
      
      if (submitError) {
        setError(submitError.message);
        setIsProcessing(false);
        return;
      }

      // For testing, just show success
      toast.success('Mock payment successful! (This is just a test)');
      setIsProcessing(false);
    } catch (error) {
      setError('Payment failed');
      setIsProcessing(false);
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <CheckCircle className="w-5 h-5 text-green-600" />
          <h3 className="text-lg font-semibold text-gray-900">Test Payment Form</h3>
        </div>
      </div>

      {/* Bill Information */}
      <div className="p-4 border-b border-gray-200">
        <Card className="bg-gray-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{bill.name}</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Amount:</span>
                <span className="font-medium">${bill.amount}</span>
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
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Test Pay ${bill.amount}
                </>
              )}
            </Button>
            
            <Button
              type="button"
              onClick={onClose}
              variant="outline"
              className="border-gray-300 text-gray-600 hover:bg-gray-50"
            >
              Close
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default StripeTestComponent;
