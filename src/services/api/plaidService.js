import apiClient from './apiClient';

export class PlaidService {
	static async createLinkToken(payload) {
		return apiClient.post('/plaid/create-link-token', payload);
	}

	static async exchangePublicToken(payload) {
		return apiClient.post('/plaid/exchange-public-token', payload);
	}

	static async getAccounts() {
		return apiClient.get('/plaid/accounts');
	}

	static async syncTransactions(payload) {
		return apiClient.post('/plaid/sync-transactions', payload);
	}

	static async removeAccount(itemId) {
		return apiClient.delete(`/plaid/accounts/${itemId}`);
	}
}


