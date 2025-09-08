export const ENV = {
	nodeEnv: process.env.NODE_ENV || 'development',
	msw: 'false', // Disable MSW to use real backend API
	// Backend API Configuration via nginx proxy
	apiUrl: process.env.VITE_API_URL || 'https://ankfin.com/api/',
	// Feature Flags
	usePostmanMock: false, // Use real backend API
	useMsw: false, // Disable MSW to use real backend API
};


