import { loadStripe } from '@stripe/stripe-js';
import { ENV } from './environment';

const keyFromVite = typeof import.meta !== 'undefined' ? import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY : undefined;
const publishableKey = keyFromVite || ENV.stripePublishableKey;

const isValidKey = !!publishableKey && (publishableKey.startsWith('pk_test_') || publishableKey.startsWith('pk_live_'));

console.log('🔑 Stripe Configuration:', {
	hasKey: !!publishableKey,
	keyPrefix: publishableKey ? publishableKey.substring(0, 10) + '...' : 'none',
	isValid: isValidKey
});

export const STRIPE_CONFIG = {
	publishableKey,
	options: {
		locale: 'en',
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
	},
};

export const stripePromise = isValidKey ? loadStripe(publishableKey, STRIPE_CONFIG.options) : null;
export const isStripeConfigured = isValidKey;

export const PAYMENT_ELEMENT_OPTIONS = {
	layout: 'tabs',
	paymentMethodOrder: ['card', 'apple_pay', 'google_pay', 'link'],
};

export default stripePromise;
