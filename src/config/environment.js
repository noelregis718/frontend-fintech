export const ENV = {
	nodeEnv: process.env.NODE_ENV || 'development',
	msw: 'false', // Disable MSW to use real backend API
	// Real Backend API Configuration
	apiUrl: process.env.REACT_APP_API_URL || 'http://3.83.201.164:3003/api',
	// Feature Flags
	usePostmanMock: false, // Use real backend API
	useMsw: false, // Disable MSW
};


