import { useCallback } from 'react';
import { useApi } from './useApi';
import { PlaidService } from '../services/api/plaidService';

export function useDashboardPlaid() {
	const { data, loading, error, execute } = useApi(
		async () => {
			console.log('🔄 useDashboardPlaid - Fetching Plaid data...');
			
			// Get Plaid items
			const itemsResponse = await PlaidService.getItems();
			console.log('✅ useDashboardPlaid - Items response:', itemsResponse);
			
			if (!itemsResponse.success) {
				console.log('⚠️ useDashboardPlaid - Items request failed');
				return { accounts: [], totalBalance: 0, derivedData: {} };
			}
			
			// Extract items from response - handle different response structures
			let items = [];
			const ir = itemsResponse.data;
			if (Array.isArray(ir)) {
				items = ir;
			} else if (ir && Array.isArray(ir.items)) {
				items = ir.items;
			} else if (ir && Array.isArray(ir.data)) {
				// Backend often wraps arrays under `data`
				items = ir.data;
			} else if (ir) {
				items = [ir];
			}
			
			if (items.length === 0) {
				console.log('⚠️ useDashboardPlaid - No items in response');
				return { accounts: [], totalBalance: 0, derivedData: {} };
			}
			console.log('✅ useDashboardPlaid - Processing items:', items.length);
			
			let allAccounts = [];
			let totalBalance = 0;
			
			// Fetch balances for each item
			for (const item of items) {
				const itemId = item.id || item.item_id;
				if (!itemId) continue;
				
				const balancesResponse = await PlaidService.getItemBalances(itemId);
				console.log('✅ useDashboardPlaid - Balances raw response:', balancesResponse);
				
				if (balancesResponse.success && balancesResponse.data) {
					// Handle different response structures
					let accounts = [];
					const br = balancesResponse.data;
					if (Array.isArray(br)) {
						accounts = br;
					} else if (br && Array.isArray(br.accounts)) {
						accounts = br.accounts;
					} else if (br && Array.isArray(br.data)) {
						// Backend often returns { success, data: [...] }
						accounts = br.data;
					}
					
					console.log('✅ useDashboardPlaid - Extracted accounts:', accounts.length, accounts);
					
					accounts.forEach((account, index) => {
						const currentBalance = (account.balances?.current ?? account.current_balance ?? account.balance ?? 0) || 0;
						const availableBalance = (account.balances?.available ?? account.available_balance ?? currentBalance) || currentBalance;
						
						const accountData = {
							account_id: account.account_id,
							account_name: account.name || account.official_name || `Account ${index + 1}`,
							balance: currentBalance,
							current_balance: currentBalance,
							available_balance: availableBalance,
							institution_name: item.institution_name || item.name || 'Bank'
						};
						
						console.log('✅ useDashboardPlaid - Processing account:', accountData);
						allAccounts.push(accountData);
						totalBalance += currentBalance;
					});
				} else {
					console.log('⚠️ useDashboardPlaid - No balances data for item:', itemId);
				}
			}
			
			const derivedData = {
				totalCurrentBalance: totalBalance,
				totalAvailableBalance: allAccounts.reduce((sum, acc) => sum + (acc.available_balance || 0), 0),
				accountCount: allAccounts.length,
				itemCount: items.length
			};
			
			const finalData = { accounts: allAccounts, totalBalance, derivedData };
			
			console.log('✅ useDashboardPlaid - FINAL DATA TO RETURN:', {
				accountsCount: allAccounts.length,
				totalBalance,
				derivedData,
				allAccounts: allAccounts.map(acc => ({
					name: acc.account_name,
					balance: acc.balance
				}))
			});
			
			return finalData;
		},
		[],
		{ 
			immediate: true, 
			cacheKey: 'dashboard-plaid',
			cacheTtlMs: 30_000
		}
	);

	const refetch = useCallback(async () => {
		console.log('🔄 useDashboardPlaid - Manual refetch');
		await execute();
	}, [execute]);

	// Transform data structure
	const plaidAccounts = data?.accounts || [];
	const plaidTotalBalance = data?.totalBalance || 0;
	const plaidDerivedData = data?.derivedData || {};

	console.log('✅ useDashboardPlaid - HOOK RETURNING:', {
		plaidAccounts: plaidAccounts.length,
		plaidTotalBalance,
		plaidDerivedData,
		loading,
		error,
		rawData: data
	});

	return {
		plaidAccounts,
		plaidTotalBalance,
		plaidDerivedData,
		loading,
		error,
		refetch
	};
}

