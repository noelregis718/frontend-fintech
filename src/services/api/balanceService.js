import apiClient from './apiClient';

export class BalanceService {
	// Get account balances - same pattern as TransactionService
	static async getBalances() {
		const response = await apiClient.get('/plaid/accounts');
		return response;
	}

	// Get balance summary for dashboard
	static async getBalanceSummary() {
		try {
			const response = await apiClient.get('/plaid/accounts');
			
			// Process the response to extract balance data
			const accounts = response.data?.data || response.data || [];
			let totalBalance = 0;
			let totalAvailableBalance = 0;
			const processedAccounts = [];
			
			if (Array.isArray(accounts)) {
				accounts.forEach((account, index) => {
					// Handle different balance field names from Plaid API
					const currentBalance = (account.balances?.current ?? 
											account.current_balance ?? 
											account.balance ?? 
											account.current ?? 
											0) || 0;
					const availableBalance = (account.balances?.available ?? 
											account.available_balance ?? 
											account.available ?? 
											currentBalance) || currentBalance;
					
					const accountData = {
						account_id: account.account_id || account.id,
						account_name: account.name || account.official_name || account.account_name || `Account ${index + 1}`,
						balance: currentBalance,
						current_balance: currentBalance,
						available_balance: availableBalance,
						institution_name: account.institution_name || account.bank_name || 'Bank',
						account_type: account.type || account.account_type,
						subtype: account.subtype || account.account_subtype
					};
					
					processedAccounts.push(accountData);
					totalBalance += currentBalance;
					totalAvailableBalance += availableBalance;
				});
			}
			
			const summary = {
				accounts: processedAccounts,
				totalBalance,
				totalAvailableBalance,
				accountCount: processedAccounts.length,
				derivedData: {
					totalCurrentBalance: totalBalance,
					totalAvailableBalance,
					accountCount: processedAccounts.length
				}
			};
			
			return { data: summary };
		} catch (error) {
			throw error;
		}
	}
}
