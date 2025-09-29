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
			
			// Scenarios parameter - default to all three scenarios if not specified
			scenarios: safeParams.scenarios || 'base,optimistic,pessimistic',
			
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
				id: backendData.userId || '',
				userId: backendData.userId || '',
				forecastDate: backendData.generatedAt || new Date().toISOString(),
				forecastPeriod: backendData.period || 'monthly',
				predictedBalance: backendData.currentBalance || 0,
				confidenceLevel: backendData.metadata?.dataQuality || 'medium',
				incomePrediction: this.extractIncomePrediction(backendData),
				expensePrediction: this.extractExpensePrediction(backendData),
				savingsPrediction: this.extractSavingsPrediction(backendData),
				runwayDays: this.extractRunwayDays(backendData),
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
					netCashFlow: this.extractNetCashFlow(backendData),
					net_change: this.extractNetCashFlow(backendData),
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

	// Get financial runway calculation
	static async getRunway(params = {}) {
		console.log('🚀 CashFlowService.getRunway - Using documented endpoint with proper parameters');
		
		// Build query parameters for runway calculation
		const queryParams = {
			...(params.currentBalance && { currentBalance: params.currentBalance }),
			...(params.monthlyExpenses && { monthlyExpenses: params.monthlyExpenses }),
			...(params.monthlyIncome && { monthlyIncome: params.monthlyIncome }),
			...(params.includeScenarios && { includeScenarios: params.includeScenarios }),
			...(params.scenarioType && { scenarioType: params.scenarioType }),
			format: 'json'
		};

		const query = new URLSearchParams(queryParams).toString();
		const endpoint = `/cash-flow/runway?${query}`;
		
		console.log('🔍 Calling documented endpoint:', endpoint);
		console.log('🔍 Parameters:', queryParams);

		try {
			const response = await apiClient.get(endpoint);
			console.log('✅ CashFlowService.getRunway - Success:', response.data);
			
			// Handle different response formats from backend
			let runwayData = null;
			if (response.data.success && response.data.data) {
				// Format: { success: true, data: { runwayDays: 30, runwayDate: "2025-09-21", severity: "warning" } }
				runwayData = response.data.data;
			} else if (response.data.runwayDays || response.data.runway_days) {
				// Format: { runwayDays: 30, runwayDate: "2025-09-21", severity: "warning" }
				runwayData = response.data;
			}
			
			return {
				success: true,
				data: runwayData,
				message: 'Financial runway calculated successfully'
			};
		} catch (error) {
			console.error('❌ CashFlowService.getRunway - Error:', {
				status: error.response?.status,
				statusText: error.response?.statusText,
				data: error.response?.data,
				message: error.response?.data?.message || error.message
			});
			
			return {
				success: false,
				data: null,
				message: error.response?.data?.message || error.message || 'Failed to calculate financial runway'
			};
		}
	}

	// Get Financial Trends
	static async getTrends(params = {}) {
		console.log('🚀 CashFlowService.getTrends - Using documented endpoint');
		
		// Build query parameters for trends analysis
		const queryParams = {
			...(params.period && { period: params.period }),
			...(params.startDate && { startDate: params.startDate }),
			...(params.endDate && { endDate: params.endDate }),
			format: 'json'
		};

		const query = new URLSearchParams(queryParams).toString();
		const endpoint = `/cash-flow/trends?${query}`;
		
		console.log('🔍 Calling trends endpoint:', endpoint);
		console.log('🔍 Parameters:', queryParams);

		try {
			const response = await apiClient.get(endpoint);
			console.log('✅ CashFlowService.getTrends - Success:', response.data);
			
			return {
				success: true,
				data: response.data?.data || response.data,
				message: 'Financial trends analyzed successfully'
			};
		} catch (error) {
			console.error('❌ CashFlowService.getTrends - Error:', {
				status: error.response?.status,
				statusText: error.response?.statusText,
				data: error.response?.data,
				message: error.response?.data?.message || error.message
			});
			
			return {
				success: false,
				data: null,
				message: error.response?.data?.message || error.message || 'Failed to analyze financial trends'
			};
		}
	}

	// Generate scenario-based forecasts
	static async generateScenarios(payload) {
		console.log('🚀 CashFlowService.generateScenarios - Using documented endpoint:', payload);
		
		try {
			const response = await apiClient.post('/cash-flow/scenarios', payload);
			console.log('✅ CashFlowService.generateScenarios - Success:', response.data);
			
			return {
				success: true,
				data: response.data,
				message: 'Scenario-based forecasts generated successfully'
			};
		} catch (error) {
			console.error('❌ CashFlowService.generateScenarios - Error:', {
				status: error.response?.status,
				statusText: error.response?.statusText,
				data: error.response?.data,
				message: error.response?.data?.message || error.message
			});
			
			return {
				success: false,
				data: null,
				message: error.response?.data?.message || error.message || 'Failed to generate scenario-based forecasts'
			};
		}
	}

	// Get Scenario-based forecasts (for fetching existing scenarios)
	static async getScenarios(params = {}) {
		console.log('🚀 CashFlowService.getScenarios - Using documented endpoint');
		
		// Build query parameters for scenarios
		const queryParams = {
			...(params.period && { period: params.period }),
			...(params.scenarios && { scenarios: params.scenarios }),
			format: 'json'
		};

		const query = new URLSearchParams(queryParams).toString();
		const endpoint = `/cash-flow/scenarios?${query}`;
		
		console.log('🔍 Calling scenarios endpoint:', endpoint);
		console.log('🔍 Parameters:', queryParams);

		try {
			const response = await apiClient.get(endpoint);
			console.log('✅ CashFlowService.getScenarios - Success:', response.data);
			
			return {
				success: true,
				data: response.data,
				message: 'Scenario-based forecasts retrieved successfully'
			};
		} catch (error) {
			console.error('❌ CashFlowService.getScenarios - Error:', {
				status: error.response?.status,
				statusText: error.response?.statusText,
				data: error.response?.data,
				message: error.response?.data?.message || error.message
			});
			
			return {
				success: false,
				data: null,
				message: error.response?.data?.message || error.message || 'Failed to retrieve scenario-based forecasts'
			};
		}
	}

	// Legacy scenario methods (keeping for backward compatibility)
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
		let baseForecast = null;
		
		if (forecasts.base && forecasts.base.summary) {
			return forecasts.base.summary.totalIncome || 0;
		}
		
		if (forecasts.base && forecasts.base.projections && Array.isArray(forecasts.base.projections)) {
			return forecasts.base.projections.reduce((total, projection) => {
				return total + (projection.predictedIncome || 0);
			}, 0);
		}
		
		return 0;
	}

	static extractExpensePrediction(backendData) {
		const forecasts = backendData.forecasts || {};
		let baseForecast = null;
		
		if (forecasts.base && forecasts.base.summary) {
			return forecasts.base.summary.totalExpenses || 0;
		}
		
		if (forecasts.base && forecasts.base.projections && Array.isArray(forecasts.base.projections)) {
			return forecasts.base.projections.reduce((total, projection) => {
				return total + (projection.predictedExpenses || 0);
			}, 0);
		}
		
		return 0;
	}

	static extractSavingsPrediction(backendData) {
		const forecasts = backendData.forecasts || {};
		let baseForecast = null;
		
		if (forecasts.base && forecasts.base.projections && Array.isArray(forecasts.base.projections)) {
			return forecasts.base.projections.reduce((total, projection) => {
				return total + (projection.breakdown?.savingsContributions || 0);
			}, 0);
		}
		
		return 0;
	}

	static extractNetCashFlow(backendData) {
		const forecasts = backendData.forecasts || {};
		
		if (forecasts.base && forecasts.base.summary) {
			return forecasts.base.summary.netCashFlow || 0;
		}
		
		if (forecasts.base && forecasts.base.projections && Array.isArray(forecasts.base.projections)) {
			return forecasts.base.projections.reduce((total, projection) => {
				return total + (projection.netCashFlow || 0);
			}, 0);
		}
		
		return 0;
	}

	static extractRunwayDays(backendData) {
		const forecasts = backendData.forecasts || {};
		
		if (forecasts.base && forecasts.base.runway) {
			return forecasts.base.runway.runwayDays || 0;
		}
		
		return 0;
	}

	static extractForecastData(backendData) {
		const forecasts = backendData.forecasts || {};
		let baseForecast = [];
		
		if (forecasts.base && forecasts.base.projections && Array.isArray(forecasts.base.projections)) {
			baseForecast = forecasts.base.projections;
		}
		
		// Transform backend forecast data to frontend chart format
		return baseForecast.map((projection, index) => ({
			day: projection.periodNumber || index + 1,
			date: projection.date || new Date().toISOString().split('T')[0],
			balance: projection.endingBalance || projection.runningBalance || projection.startingBalance || 0,
			income: projection.predictedIncome || 0,
			expenses: projection.predictedExpenses || 0,
			savings: projection.breakdown?.savingsContributions || 0,
			billsDue: projection.breakdown?.bills || 0,
			netCashFlow: projection.netCashFlow || 0
		}));
	}

	// Get spending analytics summary
	static async getSpendingAnalytics() {
		console.log('🚀 CashFlowService.getSpendingAnalytics - Getting spending analytics summary');
		
		// Check authentication token
		const token = localStorage.getItem('ankfin_token') || sessionStorage.getItem('ankfin_token');
		if (!token) {
			console.warn('⚠️ No authentication token found');
			throw new Error('Authentication required');
		}
		
		try {
			const response = await apiClient.get('/receipts/analytics/summary');
			console.log('✅ Spending analytics summary fetched successfully:', response.data);
			
			// Return the response in the expected format
			return {
				success: true,
				data: response.data.data || response.data,
				message: response.data.message || 'Spending analytics generated successfully'
			};
		} catch (error) {
			console.error('❌ CashFlowService.getSpendingAnalytics - Error:', error.response?.data || error.message);
			
			return {
				success: false,
				data: null,
				message: error.response?.data?.message || error.message || 'Failed to fetch spending analytics'
			};
		}
	}

	// Get financial trends analytics
	static async getTrendsAnalytics(months = 6) {
		console.log('🚀 CashFlowService.getTrendsAnalytics - Getting financial trends analytics for', months, 'months');
		
		// Check authentication token
		const token = localStorage.getItem('ankfin_token') || sessionStorage.getItem('ankfin_token');
		if (!token) {
			console.warn('⚠️ No authentication token found');
			throw new Error('Authentication required');
		}
		
		try {
			const response = await apiClient.get(`/analytics/trends?months=${months}`);
			console.log('✅ Financial trends analytics fetched successfully:', response.data);
			
			// Return the response in the expected format
			return {
				success: true,
				data: response.data.data || response.data,
				message: response.data.message || 'Financial trends analytics generated successfully'
			};
		} catch (error) {
			console.error('❌ CashFlowService.getTrendsAnalytics - Error:', error.response?.data || error.message);
			
			return {
				success: false,
				data: null,
				message: error.response?.data?.message || error.message || 'Failed to fetch financial trends analytics'
			};
		}
	}
}


