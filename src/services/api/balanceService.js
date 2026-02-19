import apiClient from './apiClient';
import { PlaidService } from './plaidService';

export class BalanceService {
	// Get account balances - same pattern as TransactionService
	static async getBalances() {
		// Align with working items endpoint
		return await PlaidService.getItems();
	}

	// Get balance summary for dashboard - simplified to avoid multiple API calls
	static async getBalanceSummary() {
		try {
			console.log('🔄 BalanceService.getBalanceSummary: Fetching Plaid items...');
			// Use only the working getItems endpoint that returns all needed data
			const itemsResp = await PlaidService.getItems();
			// PlaidService wraps response: { success, data: backendResponse }
			// Backend returns: { success, data: plaidItems, total }
			// So items are at: itemsResp.data.data (the backend's data property)
			const items = itemsResp?.data?.data || itemsResp?.data?.items || itemsResp?.data || [];
			console.log('✅ BalanceService.getBalanceSummary: Items response:', {
				rawResponse: itemsResp,
				extractedItems: items,
				itemCount: Array.isArray(items) ? items.length : 0
			});

			// Extract accounts from items response directly (avoid additional API calls)
			let rawAccounts = [];
				items.forEach(item => {
				if (item.accounts && Array.isArray(item.accounts)) {
					// Add institution info and item ID from parent item to each account
					const institutionName = item.institutionName || item.institution_name || item.name || 'Bank';
					const parentItemId = item.id || item.item_id || item.itemId || null;
					item.accounts.forEach(account => {
						rawAccounts.push({
							...account,
							institutionName: account.institutionName || institutionName,
							institution_name: account.institution_name || institutionName,
							item_id: account.item_id || parentItemId,
                            institution_id: item.institution_id || item.institutionId || account.institution_id || account.institutionId || null, // Added this field
						});
					});
				}
			});

			console.log('🔍 BalanceService.getBalanceSummary: Raw accounts:', { rawAccounts, count: rawAccounts.length });

			// If no accounts in items, create a simple account from the items data
			if (!rawAccounts || rawAccounts.length === 0) {
				console.warn('⚠️ BalanceService.getBalanceSummary: No accounts found in items, creating from items data');
				// Create a basic account entry from the items data
				rawAccounts = items.map((item, index) => ({
					accountId: item.itemId || item.id || `item_${index}`,
					name: item.institutionName || item.name || 'Bank Account',
					type: 'depository',
					subtype: 'checking',
					balances: {
						current: item.balance || 0,
						available: item.availableBalance || item.balance || 0
					}
				}));
			}
			let totalBalance = 0;
			let totalAvailableBalance = 0;
			const processedAccounts = [];

			(rawAccounts || []).forEach((account, index) => {
				const currentBalance = (account.balances?.current ?? account.currentBalance ?? account.balance ?? account.current ?? 0) || 0;
				const availableBalance = (account.balances?.available ?? account.availableBalance ?? account.available ?? currentBalance) || currentBalance;
				const instName = account.institutionName || account.institution_name || account.bankName || 'Bank';
				processedAccounts.push({
					accountId: account.accountId || account.account_id || account.id,
					account_id: account.account_id || account.accountId || account.id,
					item_id: account.item_id || null,
					accountName: account.name || account.officialName || account.accountName || `Account ${index + 1}`,
					name: account.name || account.officialName || account.accountName || `Account ${index + 1}`,
					mask: account.mask || null,
					balance: currentBalance,
					currentBalance: currentBalance,
					availableBalance: availableBalance,
					institutionName: instName,
					institution_name: instName,
					accountType: account.type || account.accountType,
					type: account.type || account.accountType,
					subtype: account.subtype || account.accountSubtype,
					balances: account.balances || {
						current: currentBalance,
						available: availableBalance
					},
                    owners: account.owners,
                    institution_id: account.institution_id || null,
                    institutionId: account.institution_id || null
				});
				totalBalance += currentBalance;
				totalAvailableBalance += availableBalance;
			});

			// Use available balance as the primary balance (what's actually available to spend)
			const summary = {
				accounts: processedAccounts,
				totalBalance: totalAvailableBalance, // Use available balance as primary
				totalAvailableBalance,
				totalCurrentBalance: totalBalance, // Keep current balance for reference
				accountCount: processedAccounts.length,
				derivedData: {
					totalCurrentBalance: totalBalance,
					totalAvailableBalance,
					accountCount: processedAccounts.length
				}
			};
			console.log('✅ BalanceService.getBalanceSummary: Summary calculated:', summary);
			return { data: summary };
		} catch (error) {
			console.error('❌ BalanceService.getBalanceSummary: Error:', error);
			throw error;
		}
	}
}
