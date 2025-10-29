import React from 'react';
import { stripePromise, isStripeConfigured, STRIPE_CONFIG } from '../../config/stripe';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { CheckCircle, XCircle, AlertCircle, ExternalLink } from 'lucide-react';

/**
 * StripeConfigTest Component
 * Displays Stripe configuration status and allows testing
 */
export function StripeConfigTest() {
  const handleTestStripe = async () => {
    if (!stripePromise) {
      console.error('❌ Stripe not initialized');
      return;
    }

    try {
      console.log('🔄 Testing Stripe initialization...');
      const stripe = await stripePromise;
      console.log('✅ Stripe initialized successfully:', stripe);
      
      // Test if we can create a payment element
      if (stripe && typeof stripe.elements === 'function') {
        console.log('✅ Stripe Elements API available');
      }
    } catch (error) {
      console.error('❌ Stripe test failed:', error);
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <AlertCircle className="w-5 h-5" />
          <span>Stripe Configuration Test</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Configuration Status */}
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span className="font-medium">Configuration Status:</span>
            <div className="flex items-center space-x-2">
              {isStripeConfigured ? (
                <>
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <span className="text-green-600 font-medium">Configured</span>
                </>
              ) : (
                <>
                  <XCircle className="w-5 h-5 text-red-600" />
                  <span className="text-red-600 font-medium">Not Configured</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <span className="font-medium">Stripe Promise:</span>
            <div className="flex items-center space-x-2">
              {stripePromise ? (
                <>
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <span className="text-green-600 font-medium">Initialized</span>
                </>
              ) : (
                <>
                  <XCircle className="w-5 h-5 text-red-600" />
                  <span className="text-red-600 font-medium">Failed</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Key Information */}
        <div className="space-y-2">
          <h4 className="font-medium text-gray-900">Configuration Details:</h4>
          <div className="p-3 bg-gray-50 rounded-lg space-y-2 text-sm">
            <div>
              <span className="font-medium">Publishable Key:</span>
              <div className="mt-1 font-mono text-xs break-all">
                {STRIPE_CONFIG.publishableKey}
              </div>
            </div>
            <div>
              <span className="font-medium">Key Type:</span>
              <span className="ml-2">
                {STRIPE_CONFIG.publishableKey.startsWith('pk_live_') ? 'Live' : 
                 STRIPE_CONFIG.publishableKey.startsWith('pk_test_') ? 'Test' : 'Invalid'}
              </span>
            </div>
            <div>
              <span className="font-medium">Environment Variable:</span>
              <div className="mt-1 font-mono text-xs break-all">
                {process.env.VITE_STRIPE_PUBLISHABLE_KEY || 'Not set'}
              </div>
            </div>
            <div>
              <span className="font-medium">Environment:</span>
              <span className="ml-2">{process.env.NODE_ENV || 'development'}</span>
            </div>
            <div>
              <span className="font-medium">Using Fallback:</span>
              <span className="ml-2">
                {!process.env.VITE_STRIPE_PUBLISHABLE_KEY ? 'Yes (Environment variable not set)' : 'No (Using environment variable)'}
              </span>
            </div>
          </div>
        </div>

        {/* Test Button */}
        <div className="flex space-x-3">
          <Button
            onClick={handleTestStripe}
            disabled={!isStripeConfigured}
            className="bg-purple-600 hover:bg-purple-700 text-white disabled:opacity-50"
          >
            Test Stripe Initialization
          </Button>
          
          <Button
            onClick={() => window.open('https://dashboard.stripe.com/apikeys', '_blank')}
            variant="outline"
            className="flex items-center space-x-2"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Open Stripe Dashboard</span>
          </Button>
        </div>

        {/* Instructions */}
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="font-medium text-blue-900 mb-2">Setup Instructions:</h4>
          <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
            <li>Get your Stripe publishable key from the Stripe Dashboard</li>
            <li>Add it to your environment variables as VITE_STRIPE_PUBLISHABLE_KEY</li>
            <li>Restart your development server</li>
            <li>Test the configuration using the button above</li>
          </ol>
        </div>
      </CardContent>
    </Card>
  );
}

export default StripeConfigTest;
