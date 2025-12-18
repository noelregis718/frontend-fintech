export const API_ENDPOINTS = {
	auth: {
		login: '/auth/login',
		register: '/auth/register',
		refresh: '/auth/refresh',
	},
	users: {
		profile: '/users/profile',
	},
	transactions: {
		list: '/transactions',
	},
	goals: {
		list: '/savings-goals',
		create: '/savings-goals',
	},
	bills: {
		list: '/bills',
		create: '/bills',
		summary: '/bills/summary',
		upcoming: '/bills/upcoming',
		analytics: '/bills/analytics',
		detect: '/bills/ai-detect',
		autopay: '/bills/autopay/process',
	},
	receipts: {
		list: '/api/receipts',      // Updated to match backend design
		upload: '/api/receipts/upload',
		getById: '/api/receipts/:id',
	},
	cashflow: {
		forecast: '/cash-flow/forecast',
	},
};


