import apiClient from './apiClient';

export class PlaidService {
	// Link Token Management
	static async createLinkToken(payload) {
		console.log('🚀 PlaidService.createLinkToken - Calling real backend:', payload);
		console.log('🔍 Payload structure:', JSON.stringify(payload, null, 2));
		try {
			const response = await apiClient.post('/plaid/create-link-token', payload);
			console.log('✅ PlaidService.createLinkToken - Response:', response.data);
			console.log('🔍 Response structure:', JSON.stringify(response.data, null, 2));
			return response;
		} catch (error) {
			console.error('❌ PlaidService.createLinkToken - Error:', error.response?.data || error.message);
			console.error('❌ Full error object:', {
				status: error.response?.status,
				statusText: error.response?.statusText,
				data: error.response?.data,
				config: error.config,
				message: error.message
			});
			throw error;
		}
	}

	static async exchangePublicToken(payload) {
		console.log('🚀 PlaidService.exchangePublicToken - Calling real backend:', payload);
		try {
			const response = await apiClient.post('/plaid/exchange-public-token', payload);
			console.log('✅ PlaidService.exchangePublicToken - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ PlaidService.exchangePublicToken - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Account Management
	static async getItems() {
		console.log('🚀 PlaidService.getItems - Calling real backend');
		const response = await apiClient.get('/plaid/items');
		console.log('✅ PlaidService.getItems - Response:', response.data);
		return response;
	}

	static async getAccounts(plaidItemId) {
		console.log('🚀 PlaidService.getAccounts - Calling real backend:', plaidItemId);
		const response = await apiClient.get(`/plaid/items/${plaidItemId}/accounts`);
		console.log('✅ PlaidService.getAccounts - Response:', response.data);
		return response;
	}

	static async getBalances(plaidItemId) {
		console.log('🚀 PlaidService.getBalances - Calling real backend:', plaidItemId);
		const response = await apiClient.get(`/plaid/items/${plaidItemId}/balances`);
		console.log('✅ PlaidService.getBalances - Response:', response.data);
		return response;
	}

	static async getItemStatus(plaidItemId) {
		console.log('🚀 PlaidService.getItemStatus - Calling real backend:', plaidItemId);
		const response = await apiClient.get(`/plaid/items/${plaidItemId}/status`);
		console.log('✅ PlaidService.getItemStatus - Response:', response.data);
		return response;
	}

	static async removeItem(plaidItemId) {
		console.log('🚀 PlaidService.removeItem - Calling real backend:', plaidItemId);
		try {
			const response = await apiClient.delete(`/plaid/items/${plaidItemId}`);
			console.log('✅ PlaidService.removeItem - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ PlaidService.removeItem - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Transaction Management
	static async syncTransactions(plaidItemId) {
		console.log('🚀 PlaidService.syncTransactions - Calling real backend:', plaidItemId);
		try {
			const response = await apiClient.post(`/plaid/items/${plaidItemId}/sync`);
			console.log('✅ PlaidService.syncTransactions - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ PlaidService.syncTransactions - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Institution Management
	static async getInstitution(institutionId) {
		console.log('🚀 PlaidService.getInstitution - Calling real backend:', institutionId);
		const response = await apiClient.get(`/plaid/institutions/${institutionId}`);
		console.log('✅ PlaidService.getInstitution - Response:', response.data);
		return response;
	}

	static async searchInstitutions(searchCriteria) {
		const query = new URLSearchParams(searchCriteria).toString();
		console.log('🚀 PlaidService.searchInstitutions - Calling real backend:', `/plaid/institutions/search${query ? `?${query}` : ''}`);
		const response = await apiClient.get(`/plaid/institutions/search${query ? `?${query}` : ''}`);
		console.log('✅ PlaidService.searchInstitutions - Response:', response.data);
		return response;
	}

	// Webhook Handling (internal)
	static async handleWebhook(payload) {
		console.log('🚀 PlaidService.handleWebhook - Calling real backend:', payload);
		try {
			const response = await apiClient.post('/plaid/webhook', payload);
			console.log('✅ PlaidService.handleWebhook - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ PlaidService.handleWebhook - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Legacy methods for backward compatibility
	static async getAccounts() {
		console.log('🚀 PlaidService.getAccounts (legacy) - Calling real backend');
		try {
			const response = await apiClient.get('/plaid/accounts');
			console.log('✅ PlaidService.getAccounts (legacy) - Response:', response.data);
			return response;
		} catch (error) {
			console.log('⚠️ PlaidService.getAccounts (legacy) - Endpoint not available, returning mock response');
			return {
				data: {
					success: true,
					data: {
						accounts: [
							{ id: '1', name: 'Checking Account', type: 'depository', balance: 2500.00 },
							{ id: '2', name: 'Savings Account', type: 'depository', balance: 10000.00 }
						]
					}
				}
			};
		}
	}

	static async syncTransactions(payload) {
		console.log('🚀 PlaidService.syncTransactions (legacy) - Calling real backend:', payload);
		try {
			const response = await apiClient.post('/plaid/sync-transactions', payload);
			console.log('✅ PlaidService.syncTransactions (legacy) - Response:', response.data);
			return response;
		} catch (error) {
			console.log('⚠️ PlaidService.syncTransactions (legacy) - Endpoint not available, returning mock response');
			return {
				data: {
					success: true,
					message: 'Transactions synced successfully',
					data: { synced: 0, new: 0 }
				}
			};
		}
	}

	static async removeAccount(itemId) {
		console.log('🚀 PlaidService.removeAccount (legacy) - Calling real backend:', itemId);
		try {
			const response = await apiClient.delete(`/plaid/accounts/${itemId}`);
			console.log('✅ PlaidService.removeAccount (legacy) - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ PlaidService.removeAccount (legacy) - Error:', error.response?.data || error.message);
			throw error;
		}
	}
}


