import apiClient from './apiClient';

export class CashFlowService {
	// Core Cash Flow Operations
	static async getForecast(params = {}) {
		console.log('🚀 CashFlowService.getForecast - Using documented endpoint with proper parameters');
		
		// Ensure params is always an object
		const safeParams = params && typeof params === 'object' ? params : {};

		// Build proper parameters based on the backend API expectations
		const queryParams = {
			// Core forecast parameters matching backend expectations
			period: safeParams.forecastPeriod || safeParams.period || 'monthly',
			
			// Optional scenarios parameter
			...(safeParams.scenarios && { scenarios: safeParams.scenarios }),
			
			// Additional parameters that might be used by backend
			...(safeParams.forecastDate && { forecastDate: safeParams.forecastDate }),
			...(safeParams.confidenceLevel && { confidenceLevel: safeParams.confidenceLevel }),
			...(safeParams.modelVersion && { modelVersion: safeParams.modelVersion }),
			...(safeParams.runwayDays && { runwayDays: safeParams.runwayDays }),
			
			// Date range parameters
			...(safeParams.startDate && { startDate: safeParams.startDate }),
			...(safeParams.endDate && { endDate: safeParams.endDate }),
			
			// Include predictions (these might be used by backend for filtering)
			...(safeParams.includeIncomePrediction && { includeIncomePrediction: safeParams.includeIncomePrediction }),
			...(safeParams.includeExpensePrediction && { includeExpensePrediction: safeParams.includeExpensePrediction }),
			...(safeParams.includeSavingsPrediction && { includeSavingsPrediction: safeParams.includeSavingsPrediction }),
			...(safeParams.includeRunwayDays && { includeRunwayDays: safeParams.includeRunwayDays }),
			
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
			
			// The backend wraps data in response.data.data
			const backendData = response.data?.data || response.data || {};
			
			// Transform response to match expected frontend format
			const transformedData = {
				// Map backend schema to frontend format
				id: backendData.id || '',
				userId: backendData.userId || '',
				forecastDate: backendData.generatedAt || new Date().toISOString(),
				forecastPeriod: backendData.period || 'monthly',
				predictedBalance: backendData.currentBalance || 0,
				confidenceLevel: backendData.metadata?.dataQuality || 'medium',
				incomePrediction: this.extractIncomePrediction(backendData),
				expensePrediction: this.extractExpensePrediction(backendData),
				savingsPrediction: this.extractSavingsPrediction(backendData),
				runwayDays: backendData.metadata?.runwayDays || 0,
				modelVersion: '1.0',
				createdAt: backendData.generatedAt || new Date().toISOString(),
				updatedAt: backendData.generatedAt || new Date().toISOString(),
				
				// Legacy format for backward compatibility
				forecast: this.extractForecastData(backendData),
				insights: backendData.insights || [],
				recommendations: backendData.recommendations || [],
				risk_factors: backendData.risk_factors || [],
				summary: {
					totalIncome: this.extractIncomePrediction(backendData),
					totalExpenses: this.extractExpensePrediction(backendData),
					netCashFlow: this.extractIncomePrediction(backendData) - this.extractExpensePrediction(backendData),
					period: backendData.period || 'monthly'
				},
				period: backendData.period || 'monthly',
				generatedAt: backendData.generatedAt || new Date().toISOString(),
				
				// Include full backend data for advanced features
				forecasts: backendData.forecasts || {},
				currentBalance: backendData.currentBalance || 0,
				metadata: backendData.metadata || {}
			};
			
			return {
				success: true,
				data: transformedData,
				message: 'Cash flow forecast generated successfully'
			};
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
				insights: [],
				recommendations: [],
				summary: {
					totalIncome: 0,
					totalExpenses: 0,
					netCashFlow: 0,
					period: safeParams.forecastPeriod || safeParams.period || 'monthly'
				},
				period: safeParams.forecastPeriod || safeParams.period || 'monthly',
				generatedAt: new Date().toISOString(),
				
				// Include empty backend data
				forecasts: {},
				currentBalance: 0,
				metadata: {}
			};
			
			return {
				success: false,
				data: emptyData,
				message: error.response?.data?.message || error.message || 'Failed to generate cash flow forecast'
			};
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

	// Helper methods to extract data from backend forecast structure
	static extractIncomePrediction(backendData) {
		const forecasts = backendData.forecasts || {};
		let baseForecast = [];
		
		if (forecasts.base) {
			if (Array.isArray(forecasts.base)) {
				baseForecast = forecasts.base;
			} else if (forecasts.base.projections && Array.isArray(forecasts.base.projections)) {
				baseForecast = forecasts.base.projections;
			}
		}
		
		if (Array.isArray(baseForecast) && baseForecast.length > 0) {
			return baseForecast.reduce((total, projection) => {
				return total + (projection.predictedIncome || 0);
			}, 0);
		}
		
		return 0;
	}

	static extractExpensePrediction(backendData) {
		const forecasts = backendData.forecasts || {};
		let baseForecast = [];
		
		if (forecasts.base) {
			if (Array.isArray(forecasts.base)) {
				baseForecast = forecasts.base;
			} else if (forecasts.base.projections && Array.isArray(forecasts.base.projections)) {
				baseForecast = forecasts.base.projections;
			}
		}
		
		if (Array.isArray(baseForecast) && baseForecast.length > 0) {
			return baseForecast.reduce((total, projection) => {
				return total + (projection.predictedExpenses || 0);
			}, 0);
		}
		
		return 0;
	}

	static extractSavingsPrediction(backendData) {
		const forecasts = backendData.forecasts || {};
		let baseForecast = [];
		
		if (forecasts.base) {
			if (Array.isArray(forecasts.base)) {
				baseForecast = forecasts.base;
			} else if (forecasts.base.projections && Array.isArray(forecasts.base.projections)) {
				baseForecast = forecasts.base.projections;
			}
		}
		
		if (Array.isArray(baseForecast) && baseForecast.length > 0) {
			return baseForecast.reduce((total, projection) => {
				return total + (projection.breakdown?.savingsContributions || 0);
			}, 0);
		}
		
		return 0;
	}

	static extractForecastData(backendData) {
		const forecasts = backendData.forecasts || {};
		let baseForecast = [];
		
		if (forecasts.base) {
			// Handle different possible structures
			if (Array.isArray(forecasts.base)) {
				baseForecast = forecasts.base;
			} else if (forecasts.base.projections && Array.isArray(forecasts.base.projections)) {
				baseForecast = forecasts.base.projections;
			} else if (Array.isArray(forecasts.base.projections)) {
				baseForecast = forecasts.base.projections;
			}
		}
		
		// Transform backend forecast data to frontend chart format
		return baseForecast.map((projection, index) => ({
			day: projection.periodNumber || index + 1,
			date: projection.date || new Date().toISOString().split('T')[0],
			balance: projection.endingBalance || projection.runningBalance || 0,
			income: projection.predictedIncome || 0,
			expenses: projection.predictedExpenses || 0,
			savings: projection.breakdown?.savingsContributions || 0,
			billsDue: projection.breakdown?.bills || 0
		}));
	}
}


