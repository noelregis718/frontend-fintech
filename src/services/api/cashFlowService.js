import apiClient from './apiClient';

export class CashFlowService {
	// Core Cash Flow Operations
	static async getForecast(params = {}) {
		console.log('🚀 CashFlowService.getForecast - Using documented endpoint with proper parameters');
		
		// Ensure params is always an object
		const safeParams = params && typeof params === 'object' ? params : {};

		// Build proper parameters based on the CashFlowForecast schema
		const queryParams = {
			// Core forecast parameters
			forecastPeriod: safeParams.forecastPeriod || safeParams.period || 'monthly',
			forecastDate: safeParams.forecastDate || new Date().toISOString().split('T')[0],
			
			// Optional parameters
			...(safeParams.confidenceLevel && { confidenceLevel: safeParams.confidenceLevel }),
			...(safeParams.modelVersion && { modelVersion: safeParams.modelVersion }),
			...(safeParams.runwayDays && { runwayDays: safeParams.runwayDays }),
			
			// Date range parameters
			...(safeParams.startDate && { startDate: safeParams.startDate }),
			...(safeParams.endDate && { endDate: safeParams.endDate }),
			
			// Include predictions
			includeIncomePrediction: safeParams.includeIncomePrediction !== false,
			includeExpensePrediction: safeParams.includeExpensePrediction !== false,
			includeSavingsPrediction: safeParams.includeSavingsPrediction !== false,
			includeRunwayDays: safeParams.includeRunwayDays !== false,
			
			// Response format
			format: 'json'
		};

		// Build query string
		const query = new URLSearchParams(queryParams).toString();
		const endpoint = `/cash-flow/forecast?${query}`;
		
		console.log('🔍 Calling documented endpoint:', endpoint);
		console.log('🔍 Parameters:', queryParams);

		try {
			// Single API call to the documented endpoint
			const response = await apiClient.get(endpoint);
			console.log('✅ CashFlowService.getForecast - Success:', response.data);
			
			// Transform response to match expected frontend format
			const transformedData = {
				// Map backend schema to frontend format
				id: response.data.id || '',
				userId: response.data.userId || '',
				forecastDate: response.data.forecastDate || new Date().toISOString(),
				forecastPeriod: response.data.forecastPeriod || 'monthly',
				predictedBalance: response.data.predictedBalance || 0,
				confidenceLevel: response.data.confidenceLevel || 'medium',
				incomePrediction: response.data.incomePrediction || 0,
				expensePrediction: response.data.expensePrediction || 0,
				savingsPrediction: response.data.savingsPrediction || 0,
				runwayDays: response.data.runwayDays || 0,
				modelVersion: response.data.modelVersion || '1.0',
				createdAt: response.data.createdAt || new Date().toISOString(),
				updatedAt: response.data.updatedAt || new Date().toISOString(),
				
				// Legacy format for backward compatibility
				forecast: response.data.forecast || [],
				summary: {
					totalIncome: response.data.incomePrediction || 0,
					totalExpenses: response.data.expensePrediction || 0,
					netCashFlow: (response.data.incomePrediction || 0) - (response.data.expensePrediction || 0),
					period: response.data.forecastPeriod || 'monthly'
				},
				period: response.data.forecastPeriod || 'monthly',
				generatedAt: response.data.createdAt || new Date().toISOString()
			};
			
			return { data: transformedData };
		} catch (error) {
			console.error('❌ CashFlowService.getForecast - Error:', {
				status: error.response?.status,
				statusText: error.response?.statusText,
				data: error.response?.data,
				message: error.response?.data?.message || error.message
			});
			
			// Return empty data structure matching the schema
			const emptyData = {
				id: '',
				userId: '',
				forecastDate: new Date().toISOString(),
				forecastPeriod: safeParams.forecastPeriod || safeParams.period || 'monthly',
				predictedBalance: 0,
				confidenceLevel: 'low',
				incomePrediction: 0,
				expensePrediction: 0,
				savingsPrediction: 0,
				runwayDays: 0,
				modelVersion: '1.0',
				createdAt: new Date().toISOString(),
				updatedAt: new Date().toISOString(),
				
				// Legacy format
				forecast: [],
				summary: {
					totalIncome: 0,
					totalExpenses: 0,
					netCashFlow: 0,
					period: safeParams.forecastPeriod || safeParams.period || 'monthly'
				},
				period: safeParams.forecastPeriod || safeParams.period || 'monthly',
				generatedAt: new Date().toISOString()
			};
			
			return { data: emptyData };
		}
	}

	// Note: Removed getRunway() and getTrends() methods to prevent duplicate API calls
	// All data is now fetched through the single getForecast() method

	// Scenario Management
	static async createScenario(payload) {
		console.log('🚀 CashFlowService.createScenario - Calling real backend:', payload);
		const response = await apiClient.post('/cash-flow/scenarios', payload);
		console.log('✅ CashFlowService.createScenario - Response:', response.data);
		return response;
	}

	static async getScenarios() {
		console.log('🚀 CashFlowService.getScenarios - Calling real backend');
		const response = await apiClient.get('/cash-flow/scenarios');
		console.log('✅ CashFlowService.getScenarios - Response:', response.data);
		return response;
	}

	// Note: Removed getSpendingAnalytics() method to prevent duplicate API calls
	// All data is now fetched through the single getForecast() method
}


