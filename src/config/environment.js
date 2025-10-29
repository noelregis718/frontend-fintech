export const ENV = {
	nodeEnv: process.env.NODE_ENV || 'development',
	msw: 'false', // Disable MSW to use real backend API
	// Backend API Configuration - using your production API
	apiUrl: process.env.VITE_API_URL || 'https://ankfin.com/api',
	// Stripe Configuration
	stripePublishableKey: process.env.VITE_STRIPE_PUBLISHABLE_KEY,
	stripeApiVersion: process.env.VITE_STRIPE_API_VERSION || '2023-10-16',
	// Plaid Configuration
	plaidClientId: process.env.VITE_PLAID_CLIENT_ID,
	plaidEnv: process.env.VITE_PLAID_ENV || 'production',
	plaidClientName: process.env.VITE_PLAID_CLIENT_NAME || 'Ankfin',
	// Voice Agent Configuration
	voiceAgentSilenceThreshold: process.env.VITE_VOICE_AGENT_SILENCE_THRESHOLD || '0.01',
	voiceAgentSilenceFramesForCommit: process.env.VITE_VOICE_AGENT_SILENCE_FRAMES_FOR_COMMIT || '5',
	// Feature Flags
	usePostmanMock: false, // Use real backend API
	useMsw: false, // Disable MSW to use real backend API
};


