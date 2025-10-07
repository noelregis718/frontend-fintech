import apiClient from './apiClient';
import { PlaidService } from './plaidService';

export class BalanceService {
	// Get account balances - same pattern as TransactionService
	static async getBalances() {
		// Align with working items endpoint
		return await PlaidService.getItems();
	}

	// Get balance summary for dashboard
	static async getBalanceSummary() {
		try {
			// 1) Get connected items
			const itemsResp = await PlaidService.getItems();
			const items = itemsResp?.data?.items || itemsResp?.data?.data || itemsResp?.data || [];
			
			// 2) For each item, fetch balances using the endpoint: GET /plaid/items/{plaidItemId}/balances
			const balanceResults = await Promise.allSettled(
				(items || []).map(async (item) => {
					const id = item.item_id || item.id;
					if (!id) return [];
					const res = await PlaidService.getItemBalances(id);
					return res?.data?.accounts || res?.data?.data || res?.data || [];
				})
			);
			
			// 3) Flatten and normalize accounts
			let rawAccounts = balanceResults.flatMap((r) => r.status === 'fulfilled' ? r.value : []);
			
			// Fallback: if balances returned no accounts, fetch plain accounts per item
			if (!rawAccounts || rawAccounts.length === 0) {
				const accountsResults = await Promise.allSettled(
					(items || []).map(async (item) => {
						const id = item.item_id || item.id;
						if (!id) return [];
						const res = await PlaidService.getItemAccounts(id);
						return res?.data?.accounts || res?.data?.data || res?.data || [];
					})
				);
				rawAccounts = accountsResults.flatMap((r) => r.status === 'fulfilled' ? r.value : []);
			}
			let totalBalance = 0;
			let totalAvailableBalance = 0;
			const processedAccounts = [];
			
			(rawAccounts || []).forEach((account, index) => {
				const currentBalance = (account.balances?.current ?? account.current_balance ?? account.balance ?? account.current ?? 0) || 0;
				const availableBalance = (account.balances?.available ?? account.available_balance ?? account.available ?? currentBalance) || currentBalance;
				processedAccounts.push({
					account_id: account.account_id || account.id,
					account_name: account.name || account.official_name || account.account_name || `Account ${index + 1}`,
					balance: currentBalance,
					current_balance: currentBalance,
					available_balance: availableBalance,
					institution_name: account.institution_name || account.bank_name || 'Bank',
					account_type: account.type || account.account_type,
					subtype: account.subtype || account.account_subtype
				});
				totalBalance += currentBalance;
				totalAvailableBalance += availableBalance;
			});
			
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
