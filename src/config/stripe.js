import { loadStripe } from '@stripe/stripe-js';
import { ENV } from './environment';

// Validate Stripe configuration
const validateStripeKey = (key) => {
  console.log('🔍 Stripe Key Validation:', {
    key: key ? `${key.substring(0, 20)}...` : 'null',
    keyLength: key ? key.length : 0,
    envVar: process.env.VITE_STRIPE_PUBLISHABLE_KEY ? `${process.env.VITE_STRIPE_PUBLISHABLE_KEY.substring(0, 20)}...` : 'null',
    envVarLength: process.env.VITE_STRIPE_PUBLISHABLE_KEY ? process.env.VITE_STRIPE_PUBLISHABLE_KEY.length : 0
  });

  // If we have a valid key (including fallback), it's good
  if (key && (key.startsWith('pk_test_') || key.startsWith('pk_live_'))) {
    console.log('✅ Stripe key validation passed');
    return true;
  }

  // Only show error if we truly don't have a valid key
  if (!key || key.includes('YOUR_STRIPE_PUBLISHABLE_KEY_HERE')) {
    console.error('❌ Stripe Configuration Error: Invalid or missing publishable key');
    console.error('Key received:', key);
    console.error('Environment variable:', process.env.VITE_STRIPE_PUBLISHABLE_KEY);
    return false;
  }
  
  if (!key.startsWith('pk_test_') && !key.startsWith('pk_live_')) {
    console.error('❌ Stripe Configuration Error: Invalid key format');
    console.error('Key received:', key);
    console.error('Key must start with pk_test_ or pk_live_');
    return false;
  }
  
  console.log('✅ Stripe key validation passed');
  return true;
};

// Your actual Stripe test key as fallback
const FALLBACK_STRIPE_KEY = 'pk_test_51SK727Sukunm5XWOcjSkVpm57QoaHOf40VVM0nJynxOgk3RmzsWp9SdKSEwQMqQF00D0wEQOrkuWXrAkIi5RD5CA00oIwVuBPn';

// Stripe configuration
export const STRIPE_CONFIG = {
  // Use environment variable for Stripe publishable key, with fallback to your actual key
  // Get from: https://dashboard.stripe.com/apikeys
  publishableKey: process.env.VITE_STRIPE_PUBLISHABLE_KEY || ENV.stripePublishableKey || FALLBACK_STRIPE_KEY,
  
  // Stripe options - REMOVED apiVersion to fix VersionError
  options: {
    // apiVersion removed - let Stripe use default
    locale: 'en',
    appearance: {
      theme: 'stripe',
      variables: {
        colorPrimary: '#7c3aed', // Purple theme to match your app
        colorBackground: '#ffffff',
        colorText: '#1f2937',
        colorDanger: '#ef4444',
        fontFamily: 'Inter, system-ui, sans-serif',
        spacingUnit: '4px',
        borderRadius: '8px',
      },
      rules: {
        '.Input': {
          border: '1px solid #d1d5db',
          borderRadius: '8px',
          padding: '12px',
          fontSize: '14px',
        },
        '.Input:focus': {
          borderColor: '#7c3aed',
          boxShadow: '0 0 0 3px rgba(124, 58, 237, 0.1)',
        },
        '.Label': {
          fontSize: '14px',
          fontWeight: '500',
          color: '#374151',
          marginBottom: '6px',
        },
        '.Tab': {
          borderRadius: '8px',
          padding: '12px 16px',
        },
        '.Tab--selected': {
          backgroundColor: '#7c3aed',
          color: '#ffffff',
        },
      },
    },
  },
};

// Debug environment variables
console.log('🔍 Environment Debug:', {
  NODE_ENV: process.env.NODE_ENV,
  VITE_STRIPE_PUBLISHABLE_KEY: process.env.VITE_STRIPE_PUBLISHABLE_KEY ? `${process.env.VITE_STRIPE_PUBLISHABLE_KEY.substring(0, 20)}...` : 'undefined',
  ENV_stripePublishableKey: ENV.stripePublishableKey ? `${ENV.stripePublishableKey.substring(0, 20)}...` : 'undefined',
  finalKey: STRIPE_CONFIG.publishableKey ? `${STRIPE_CONFIG.publishableKey.substring(0, 20)}...` : 'undefined'
});

// Validate the Stripe key before initializing
const isValidKey = validateStripeKey(STRIPE_CONFIG.publishableKey);

// Initialize Stripe with validation
export const stripePromise = isValidKey 
  ? loadStripe(STRIPE_CONFIG.publishableKey, STRIPE_CONFIG.options)
  : null;

// Export validation status for components to check
export const isStripeConfigured = isValidKey;

console.log('🔍 Stripe Configuration Status:', {
  isValidKey,
  stripePromise: stripePromise ? 'Initialized' : 'Failed',
  isStripeConfigured
});

// Payment Element options
export const PAYMENT_ELEMENT_OPTIONS = {
  layout: 'tabs',
  paymentMethodOrder: ['card', 'apple_pay', 'google_pay', 'link'],
  fields: {
    billingDetails: {
      name: 'auto',
      email: 'auto',
      phone: 'auto',
      address: {
        country: 'auto',
        line1: 'auto',
        line2: 'auto',
        city: 'auto',
        state: 'auto',
        postalCode: 'auto',
      },
    },
  },
  wallets: {
    applePay: 'auto',
    googlePay: 'auto',
  },
};

export default stripePromise;