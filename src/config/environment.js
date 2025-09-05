export const ENV = {
	nodeEnv: process.env.NODE_ENV || 'development',
	msw: 'false', // Disable MSW to use real backend API
	// Real Backend API Configuration
	apiUrl: 'https://ankfin.com/api', // Force real backend API
	// Feature Flags
	usePostmanMock: false, // Use real backend API
	useMsw: false, // Disable MSW to use real backend API
};


