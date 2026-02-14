import apiClient from './apiClient';
import { getDefaultLinkTokenPayload, getDefaultExchangePayload } from '../../config/plaid';
import { getCursor as getStoredCursor, setCursor as setStoredCursor, clearCursor as clearStoredCursor } from '../storage/plaidCursorStorage';

export class PlaidService {
	// Core Plaid Integration Functions - Backend Proxy Only
	
	// Create Link Token - Core function for bank connection initiation
	static async createLinkToken(payload = {}) {
		console.log('🚀 PlaidService.createLinkToken - Backend proxy only');
		
		try {
			// Backend handles all Plaid credentials securely
			const response = await apiClient.post('/plaid/create-link-token', payload);
			
			console.log('✅ PlaidService.createLinkToken - Success:', response.data);
			
			return {
				success: true,
				data: response.data,
				message: 'Link token created successfully'
			};
		} catch (error) {
			console.error('❌ PlaidService.createLinkToken - Error:', error.response?.data || error.message);
			
			return {
				success: false,
				data: null,
				error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to create link token'
			};
		}
	}

	// Exchange Public Token - Core function for completing bank connection
	static async exchangePublicToken(payload) {
		console.log('🚀 PlaidService.exchangePublicToken - Backend proxy only');
		
		try {
			// Backend handles all Plaid credentials securely
			const response = await apiClient.post('/plaid/exchange-public-token', payload);
			
			console.log('✅ PlaidService.exchangePublicToken - Success:', response.data);
			
			return {
				success: true,
				data: response.data,
				message: 'Public token exchanged successfully'
			};
		} catch (error) {
			console.error('❌ PlaidService.exchangePublicToken - Error:', error.response?.data || error.message);
			
			return {
				success: false,
				data: null,
				error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to exchange public token'
			};
		}
	}

	// Get All Connected Bank Accounts (Plaid Items) - Backend proxy only
	static async getItems() {
		console.log('🚀 PlaidService.getItems - Backend proxy only');
		
		try {
			const response = await apiClient.get('/plaid/items');
			
			console.log('✅ PlaidService.getItems - Success:', response.data);
			
			return {
				success: true,
				data: response.data,
				message: 'Connected bank accounts fetched successfully'
			};
		} catch (error) {
			console.error('❌ PlaidService.getItems - Error:', error.response?.data || error.message);
			
			return {
				success: false,
				data: null,
				error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to fetch connected bank accounts'
			};
		}
	}

	// Get Accounts for a Specific Connected Bank - Backend proxy only
	static async getItemAccounts(plaidItemId) {
		console.log('🚀 PlaidService.getItemAccounts - Backend proxy only');
		
		try {
			const response = await apiClient.get(`/plaid/items/${plaidItemId}/accounts`);
			
			console.log('✅ PlaidService.getItemAccounts - Success:', response.data);
			
			return {
				success: true,
				data: response.data,
				message: 'Bank accounts fetched successfully'
			};
		} catch (error) {
			console.error('❌ PlaidService.getItemAccounts - Error:', error.response?.data || error.message);
			
			return {
				success: false,
				data: null,
				error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to fetch bank accounts'
			};
		}
	}

	// Get Account Balances for a Specific Connected Bank - Backend proxy only
	static async getItemBalances(plaidItemId) {
		console.log('🚀 PlaidService.getItemBalances - Backend proxy only');
		
		try {
			const response = await apiClient.get(`/plaid/items/${plaidItemId}/balances`);
			
			console.log('✅ PlaidService.getItemBalances - Success:', response.data);
			
			return {
				success: true,
				data: response.data,
				message: 'Account balances fetched successfully'
			};
		} catch (error) {
			console.error('❌ PlaidService.getItemBalances - Error:', error.response?.data || error.message);
			
			return {
				success: false,
				data: null,
				error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to fetch account balances'
			};
		}
	}

	// Manually Sync Transactions for a Connected Bank Account - Backend proxy only
	static async syncItemTransactions(plaidItemId, payload = {}) {
		console.log('🚀 PlaidService.syncItemTransactions - Backend proxy only');
		
		// Validate item ID before making the request
		if (!plaidItemId || plaidItemId === 'undefined' || plaidItemId === 'null') {
			console.error('❌ PlaidService.syncItemTransactions - Invalid item ID:', plaidItemId);
			return {
				success: false,
				data: null,
				error: 'Invalid Plaid item ID. Cannot sync transactions without a valid item ID.'
			};
		}
		
		try {
			const mergedPayload = { ...payload };
			if (mergedPayload.cursor == null) {
				const storedCursor = getStoredCursor(plaidItemId);
				if (storedCursor) {
					mergedPayload.cursor = storedCursor;
					console.log(`🔁 PlaidService.syncItemTransactions - Using stored cursor for item ${plaidItemId}`);
				}
			}

			const transformedPayload = PlaidService.normalizeSyncPayload(mergedPayload);

			const response = await apiClient.post(`/plaid/items/${plaidItemId}/sync`, transformedPayload);

			const nextCursor = PlaidService.extractCursorFromResponse(response?.data);
			if (nextCursor) {
				setStoredCursor(plaidItemId, nextCursor);
			}
			
			console.log('✅ PlaidService.syncItemTransactions - Success:', response.data);
			
			return {
				success: true,
				data: response.data,
				message: 'Transactions synced successfully'
			};
		} catch (error) {
			const responseData = error.response?.data;

			if (
				responseData?.reset_cursor ||
				responseData?.requires_cursor_reset ||
				responseData?.error_code === 'INVALID_CURSOR' ||
				responseData?.error_code === 'CURSOR_RESET' ||
				error.response?.status === 409
			) {
				clearStoredCursor(plaidItemId);
			}
			if (responseData?.error_code === 'ITEM_LOGIN_REQUIRED' || responseData?.error_code === 'INVALID_CREDENTIALS') {
				clearStoredCursor(plaidItemId);
			}
			// Some backend deployments return HTTP 400 with a success payload (synced 0, etc.)
			if (responseData && responseData.success) {
				console.warn('⚠️ PlaidService.syncItemTransactions - HTTP', error.response?.status, 'but payload reports success. Treating as success.', responseData);
				return {
					success: true,
					data: responseData.data || responseData,
					message: responseData.message || 'Transactions synced successfully (non-200 response)'
				};
			}
			
			console.error('❌ PlaidService.syncItemTransactions - Error:', responseData || error.message);
			
			return {
				success: false,
				data: null,
				error: responseData?.error_message || responseData?.message || error.message || 'Failed to sync transactions',
				errorCode: responseData?.error_code
			};
		}
	}

	static normalizeSyncPayload(payload = {}) {
		const cleaned = { ...payload };

		const start = cleaned.start_date ?? cleaned.startDate;
		const end = cleaned.end_date ?? cleaned.endDate;
		const cursor = cleaned.cursor ?? cleaned.next_cursor ?? cleaned.cursor_token;

		if (!cursor && start) {
			cleaned.start_date = start;
		}
		if (!cursor && end) {
			cleaned.end_date = end;
		}

		if (cursor) {
			cleaned.cursor = cursor;
			delete cleaned.start_date;
			delete cleaned.end_date;
		}

		if (cleaned.count == null && cleaned.limit != null) {
			cleaned.count = cleaned.limit;
		}

		delete cleaned.startDate;
		delete cleaned.endDate;
		delete cleaned.limit;
		delete cleaned.next_cursor;
		delete cleaned.cursor_token;

		return cleaned;
	}

	static normalizeTransactionQueryParams(params = {}) {
		const cleaned = { ...params };

		const start = cleaned.start_date ?? cleaned.startDate;
		const end = cleaned.end_date ?? cleaned.endDate;

		if (start) {
			cleaned.start_date = start;
		}
		if (end) {
			cleaned.end_date = end;
		}

		if (cleaned.count == null && cleaned.limit != null) {
			cleaned.count = cleaned.limit;
		}

		const cursor = cleaned.cursor ?? cleaned.next_cursor ?? cleaned.cursor_token;
		if (cursor) {
			cleaned.cursor = cursor;
		}

		delete cleaned.startDate;
		delete cleaned.endDate;
		delete cleaned.limit;
		delete cleaned.next_cursor;
		delete cleaned.cursor_token;

		return cleaned;
	}

	static extractCursorFromResponse(data) {
		if (!data) return null;
		return (
			data.next_cursor ||
			data.cursor ||
			data.last_cursor ||
			data?.data?.next_cursor ||
			data?.data?.cursor ||
			null
		);
	}

	// Get Status and Health Information for a Connected Bank Account - Backend proxy only
	static async getItemStatus(plaidItemId) {
		console.log('🚀 PlaidService.getItemStatus - Backend proxy only');
		
		try {
			const response = await apiClient.get(`/plaid/items/${plaidItemId}/status`);
			
			console.log('✅ PlaidService.getItemStatus - Success:', response.data);
			
			return {
				success: true,
				data: response.data,
				message: 'Account status fetched successfully'
			};
		} catch (error) {
			console.error('❌ PlaidService.getItemStatus - Error:', error.response?.data || error.message);
			
			return {
				success: false,
				data: null,
				error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to fetch account status'
			};
		}
	}

	// Disconnect and Remove a Bank Account Connection - Backend proxy only
	static async removeItem(plaidItemId) {
		console.log('🚀 PlaidService.removeItem - Backend proxy only');
		
		try {
			const response = await apiClient.delete(`/plaid/items/${plaidItemId}`);
			
			console.log('✅ PlaidService.removeItem - Success:', response.data);
			
			return {
				success: true,
				data: response.data,
				message: 'Bank account disconnected successfully'
			};
		} catch (error) {
			console.error('❌ PlaidService.removeItem - Error:', error.response?.data || error.message);
			
			return {
				success: false,
				data: null,
				error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to disconnect bank account'
			};
		}
	}

	// Get Information About a Specific Financial Institution - Backend proxy only
	static async getInstitution(institutionId) {
		console.log('🚀 PlaidService.getInstitution - Backend proxy only');
		
		try {
			const response = await apiClient.get(`/plaid/institutions/${institutionId}`);
			
			console.log('✅ PlaidService.getInstitution - Success:', response.data);
			
			return {
				success: true,
				data: response.data,
				message: 'Institution information fetched successfully'
			};
		} catch (error) {
			console.error('❌ PlaidService.getInstitution - Error:', error.response?.data || error.message);
			
			return {
				success: false,
				data: null,
				error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to fetch institution information'
			};
		}
	}

	// Search for Financial Institutions - Backend proxy only
	static async searchInstitutions(query, options = {}) {
		console.log('🚀 PlaidService.searchInstitutions - Backend proxy only');
		
		try {
			// Build query parameters according to API specification
			const params = new URLSearchParams();
			params.append('query', query);
			
			// Add optional parameters if provided
			if (options.products) {
				params.append('products', options.products);
			}
			if (options.country_codes) {
				params.append('country_codes', options.country_codes);
			}
			
			const response = await apiClient.get(`/plaid/institutions/search?${params.toString()}`);
			
			console.log('✅ PlaidService.searchInstitutions - Success:', response.data);
			
			return {
				success: true,
				data: response.data,
				message: 'Institutions search completed successfully'
			};
		} catch (error) {
			console.error('❌ PlaidService.searchInstitutions - Error:', error.response?.data || error.message);
			
			return {
				success: false,
				data: null,
				error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to search institutions'
			};
		}
	}

	// Get Liabilities Data (Credit Cards, Mortgages, Student Loans) - Backend proxy only
	static async getLiabilities(plaidItemId = null) {
		console.log('🚀 PlaidService.getLiabilities - Backend proxy only');
		
		try {
			const endpoint = plaidItemId 
				? `/plaid/liabilities/${plaidItemId}`
				: '/plaid/liabilities';
			const response = await apiClient.get(endpoint);
			
			console.log('✅ PlaidService.getLiabilities - Success:', response.data);
			
			return {
				success: true,
				data: response.data,
				message: 'Liabilities data fetched successfully'
			};
		} catch (error) {
			console.error('❌ PlaidService.getLiabilities - Error:', error.response?.data || error.message);
			
			// Check if it's a 404 error (endpoint doesn't exist)
			if (error.response?.status === 404) {
				return {
					success: false,
					data: null,
					error: 'The route GET /api/plaid/liabilities does not exist'
				};
			}
			
			return {
				success: false,
				data: null,
				error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to fetch liabilities data'
			};
		}
	}


	// Get All Transactions from All Connected Bank Accounts - Backend proxy only
	static async getAllTransactions(payload = {}) {
		console.log('🚀 PlaidService.getAllTransactions - Backend proxy only');
		
		try {
			// First get all Plaid items
			const itemsResponse = await PlaidService.getItems();
			if (!itemsResponse.success || !itemsResponse.data) {
				return {
					success: false,
					data: null,
					error: 'No Plaid items found'
				};
			}

			const items = itemsResponse.data.items || itemsResponse.data.data || itemsResponse.data || [];
			if (items.length === 0) {
				return {
					success: true,
					data: { data: [] },
					message: 'No Plaid items found'
				};
			}

			// For each item, get its accounts (without transactions for now)
			const allAccounts = [];
			
			for (const item of items) {
				const itemId = item.item_id || item.id;
				if (!itemId) continue;

				try {
					// Get accounts for this item
					const accountsResponse = await PlaidService.getItemAccounts(itemId);
					if (accountsResponse.success && accountsResponse.data) {
						const accounts = accountsResponse.data.accounts || accountsResponse.data.data || accountsResponse.data || [];
						
						// Add item_id to each account and empty transactions array for now
						const accountsWithItemId = accounts.map(account => ({
							...account,
							item_id: itemId,
							transactions: [] // Empty for now since transaction endpoints don't exist
						}));

						allAccounts.push(...accountsWithItemId);
					}
				} catch (itemError) {
					console.warn(`⚠️ Failed to fetch accounts for item ${itemId}:`, itemError);
				}
			}

			console.log('✅ PlaidService.getAllTransactions - Success:', { data: allAccounts });
			
			return {
				success: true,
				data: { data: allAccounts },
				message: 'All accounts fetched successfully (transactions not available yet)'
			};
		} catch (error) {
			console.error('❌ PlaidService.getAllTransactions - Error:', error.response?.data || error.message);
			
			return {
				success: false,
				data: null,
				error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to fetch all transactions'
			};
		}
	}

	// Get Transactions for a Specific Connected Bank Account - Backend proxy only
	static async getItemTransactions(plaidItemId, payload = {}) {
		console.log('🚀 PlaidService.getItemTransactions - Backend proxy only');
		
		try {
			const params = PlaidService.normalizeTransactionQueryParams(payload);
			const response = await apiClient.get(`/plaid/items/${plaidItemId}/transactions`, {
				params
			});

			const nextCursor = PlaidService.extractCursorFromResponse(response?.data);
			if (nextCursor) {
				setStoredCursor(plaidItemId, nextCursor);
			}
			
			console.log('✅ PlaidService.getItemTransactions - Success:', response.data);
			
			return {
				success: true,
				data: response.data,
				message: 'Transactions fetched successfully'
			};
		} catch (error) {
			console.error('❌ PlaidService.getItemTransactions - Error:', error.response?.data || error.message);
			
			const responseData = error.response?.data;
			if (
				responseData?.reset_cursor ||
				responseData?.requires_cursor_reset ||
				responseData?.error_code === 'INVALID_CURSOR' ||
				responseData?.error_code === 'CURSOR_RESET' ||
				error.response?.status === 409
			) {
				clearStoredCursor(plaidItemId);
			}
			if (responseData?.error_code === 'ITEM_LOGIN_REQUIRED' || responseData?.error_code === 'INVALID_CREDENTIALS') {
				clearStoredCursor(plaidItemId);
			}
			
			return {
				success: false,
				data: null,
				error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to fetch transactions',
				errorCode: responseData?.error_code
			};
		}
	}

	// Get Recurring Transactions (Bills/Subscriptions) - Backend proxy only
	static async getRecurringTransactions(plaidItemId = null) {
		console.log('🚀 PlaidService.getRecurringTransactions - Backend proxy only');
		
		try {
			const endpoint = plaidItemId 
				? `/plaid/recurring/${plaidItemId}`
				: '/plaid/recurring';
			const response = await apiClient.get(endpoint);
			
			console.log('✅ PlaidService.getRecurringTransactions - Success:', response.data);
			
			return {
				success: true,
				data: response.data,
				message: 'Recurring transactions fetched successfully'
			};
		} catch (error) {
			console.error('❌ PlaidService.getRecurringTransactions - Error:', error.response?.data || error.message);
			
			// Check if it's a 404 error (endpoint doesn't exist)
			if (error.response?.status === 404) {
				return {
					success: false,
					data: null,
					error: 'The route GET /api/plaid/recurring does not exist'
				};
			}
			
			return {
				success: false,
				data: null,
				error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to fetch recurring transactions'
			};
		}
	}

	// Create Update Mode Link Token - Backend proxy only
	// Used to add additional product consent (e.g., liabilities) to existing Plaid items
	static async createUpdateModeLinkToken(plaidItemId, additionalProducts = ['liabilities']) {
		console.log('🚀 PlaidService.createUpdateModeLinkToken - Backend proxy only');
		
		try {
			const response = await apiClient.post(`/plaid/items/${plaidItemId}/update-link-token`, {
				additionalProducts
			});
			
			console.log('✅ PlaidService.createUpdateModeLinkToken - Success:', response.data);
			
			return {
				success: true,
				data: response.data?.data || response.data,
				message: 'Update mode link token created successfully'
			};
		} catch (error) {
			console.error('❌ PlaidService.createUpdateModeLinkToken - Error:', error.response?.data || error.message);
			
			return {
				success: false,
				data: null,
				error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to create update mode link token'
			};
		}
	}

	// Get Auth Data (Routing/Account Numbers) for ACH Transfers - Backend proxy only
	static async getItemAuth(plaidItemId) {
		console.log('🚀 PlaidService.getItemAuth - Backend proxy only');
		
		try {
			const response = await apiClient.get(`/plaid/items/${plaidItemId}/auth`);
			
			console.log('✅ PlaidService.getItemAuth - Success:', response.data);
			
			return {
				success: true,
				data: response.data,
				message: 'Auth data fetched successfully'
			};
		} catch (error) {
			console.error('❌ PlaidService.getItemAuth - Error:', error.response?.data || error.message);
			
			return {
				success: false,
				data: null,
				error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to fetch auth data'
			};
		}
	}

	// Handle Plaid Webhooks - Backend proxy only
	static async handleWebhook(payload) {
		console.log('🚀 PlaidService.handleWebhook - Backend proxy only');
		
		try {
			const response = await apiClient.post('/plaid/webhook', payload);
			
			console.log('✅ PlaidService.handleWebhook - Success:', response.data);
			
			return {
				success: true,
				data: response.data,
				message: 'Webhook handled successfully'
			};
		} catch (error) {
			console.error('❌ PlaidService.handleWebhook - Error:', error.response?.data || error.message);
			
			return {
				success: false,
				data: null,
				error: error.response?.data?.error_message || error.response?.data?.message || error.message || 'Failed to handle webhook'
			};
		}
	}

	// Get Liabilities as Bills - transforms Plaid liabilities into bill-shaped objects
	static async getLiabilitiesAsBills() {
		try {
			const response = await apiClient.get('/plaid/liabilities-as-bills');
			return {
				success: true,
				data: response.data?.data || response.data,
				message: 'Liabilities as bills fetched successfully'
			};
		} catch (error) {
			console.error('❌ PlaidService.getLiabilitiesAsBills - Error:', error.response?.data || error.message);
			return {
				success: false,
				data: null,
				error: error.response?.data?.message || error.message || 'Failed to fetch liabilities as bills'
			};
		}
	}
}

// Note: All Plaid API credentials are handled securely by the backend
// Frontend only sends minimal payload to backend proxy endpoints
// No direct Plaid API calls from frontend - all go through backend proxy
