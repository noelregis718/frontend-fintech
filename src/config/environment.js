export const ENV = {
	nodeEnv: process.env.NODE_ENV || 'development',
	msw: 'true', // Enable MSW for development
	// Real Backend API Configuration
	apiUrl: process.env.REACT_APP_API_URL || 'http://3.83.201.164:3003/api',
	// Feature Flags
	usePostmanMock: false, // Use MSW instead of Postman mock
	useMsw: true, // Enable MSW for development
};


