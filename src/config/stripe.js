import { loadStripe } from '@stripe/stripe-js';

// Stripe configuration for LIVE MODE
export const STRIPE_CONFIG = {
  // LIVE MODE: Use your actual Stripe publishable key
  // Get from: https://dashboard.stripe.com/apikeys
  publishableKey: process.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_live_YOUR_LIVE_PUBLISHABLE_KEY_HERE',
  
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

// Initialize Stripe
export const stripePromise = loadStripe(STRIPE_CONFIG.publishableKey, STRIPE_CONFIG.options);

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