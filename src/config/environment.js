export const ENV = {
	nodeEnv: (typeof import.meta !== 'undefined' ? import.meta.env.MODE : undefined) || process.env.NODE_ENV || 'development',
	msw: 'false', // Disable MSW to use real backend API
	// Backend API Configuration - prefer Vite env
	apiUrl:
		(typeof import.meta !== 'undefined' ? import.meta.env.VITE_API_URL : undefined) ||
		process.env.VITE_API_URL ||
		'https://ankfin.com/api',
	// Stripe Configuration
	stripePublishableKey:
		(typeof import.meta !== 'undefined' ? import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY : undefined) ||
		process.env.VITE_STRIPE_PUBLISHABLE_KEY,
	stripeApiVersion:
		(typeof import.meta !== 'undefined' ? import.meta.env.VITE_STRIPE_API_VERSION : undefined) ||
		process.env.VITE_STRIPE_API_VERSION ||
		'2023-10-16',
	// Plaid Configuration
	plaidClientId:
		(typeof import.meta !== 'undefined' ? import.meta.env.VITE_PLAID_CLIENT_ID : undefined) ||
		process.env.VITE_PLAID_CLIENT_ID,
	plaidEnv:
		(typeof import.meta !== 'undefined' ? import.meta.env.VITE_PLAID_ENV : undefined) ||
		process.env.VITE_PLAID_ENV ||
		'production',
	plaidClientName:
		(typeof import.meta !== 'undefined' ? import.meta.env.VITE_PLAID_CLIENT_NAME : undefined) ||
		process.env.VITE_PLAID_CLIENT_NAME ||
		'Ankfin',
	// Voice Agent Configuration
	voiceAgentSilenceThreshold:
		(typeof import.meta !== 'undefined' ? import.meta.env.VITE_VOICE_AGENT_SILENCE_THRESHOLD : undefined) ||
		process.env.VITE_VOICE_AGENT_SILENCE_THRESHOLD ||
		'0.01',
	voiceAgentSilenceFramesForCommit:
		(typeof import.meta !== 'undefined' ? import.meta.env.VITE_VOICE_AGENT_SILENCE_FRAMES_FOR_COMMIT : undefined) ||
		process.env.VITE_VOICE_AGENT_SILENCE_FRAMES_FOR_COMMIT ||
		'5',
	// Feature Flags
	usePostmanMock: false, // Use real backend API
	useMsw: false, // Disable MSW to use real backend API
};


