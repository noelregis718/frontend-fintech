import React, { useState, useEffect, useCallback } from 'react';
import { Loader2, Building2, ShieldCheck } from 'lucide-react';
import { usePlaidLink } from 'react-plaid-link';
import PlaidLink from '../plaid/PlaidLink';
import { toast } from 'react-hot-toast';
import { PlaidService } from '../../services/api/plaidService';

/**
 * PlaidUpdatePermissionsButton - Opens Plaid Link in update mode to grant liabilities consent
 */
function PlaidUpdatePermissionsButton({ plaidItemId, institutionName, onSuccess }) {
    const [updateToken, setUpdateToken] = useState(null);
    const [isLoading, setIsLoading] = useState(false);

    const onPlaidSuccess = useCallback(async () => {
        toast.success(`${institutionName} permissions updated! Credit data will sync shortly.`);
        setUpdateToken(null);
        setIsLoading(false);
        if (onSuccess) onSuccess();
    }, [institutionName, onSuccess]);

    const onPlaidExit = useCallback((err) => {
        if (err) console.warn('Plaid update mode exited with error:', err);
        setUpdateToken(null);
        setIsLoading(false);
    }, []);

    const { open, ready } = usePlaidLink({
        token: updateToken,
        onSuccess: onPlaidSuccess,
        onExit: onPlaidExit,
    });

    useEffect(() => {
        if (updateToken && ready) open();
    }, [updateToken, ready, open]);

    const handleClick = async () => {
        if (!plaidItemId) {
            toast.error('Cannot update permissions — missing item ID');
            return;
        }
        setIsLoading(true);
        try {
            const response = await PlaidService.createUpdateModeLinkToken(plaidItemId);
            if (response.success && response.data?.link_token) {
                setUpdateToken(response.data.link_token);
            } else {
                toast.error('Failed to initialize permissions update');
                setIsLoading(false);
            }
        } catch (err) {
            console.error('Failed to create update link token:', err);
            toast.error('Failed to initialize permissions update');
            setIsLoading(false);
        }
    };

    return (
        <button
            onClick={handleClick}
            disabled={isLoading}
            className="px-3 py-2 text-xs font-medium rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 transition-colors flex items-center gap-1.5 disabled:opacity-50"
            title="Grant credit data access for detailed debt tracking (APR, minimum payments, due dates)"
        >
            {isLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
                <ShieldCheck className="w-3.5 h-3.5" />
            )}
            Update Permissions
        </button>
    );
}

const BankAccountsSection = ({
    userPlaidAccounts,
    userPlaidLoading,
    userPlaidTotal,
    userPlaidError,
    handlePlaidSuccess,
    handlePlaidError,
    refetchUserPlaid,
    refetchUserTransactions,
    refetchAllFinancialData
}) => {
    // Load Plaid items to get lastLiabilitiesSync and item IDs for update-mode flow
    const [plaidItems, setPlaidItems] = useState([]);

    useEffect(() => {
        (async () => {
            try {
                const res = await PlaidService.getItems();
                let items = [];
                const raw = res?.data;
                if (Array.isArray(raw)) items = raw;
                else if (Array.isArray(raw?.items)) items = raw.items;
                else if (Array.isArray(raw?.data)) items = raw.data;
                setPlaidItems(items);
            } catch { }
        })();
    }, [userPlaidAccounts]);

    // Helper: find the Plaid item for an account
    const getItemForAccount = (account) => {
        const instName = account.institution_name || account.institutionName || account.institution?.name || '';
        const accountId = account.account_id || account.accountId || account.id || '';
        const itemId = account.item_id || account.itemId || '';

        return plaidItems.find(it => {
            // Match by item_id first (most reliable)
            if (itemId && (it.id === itemId || it.itemId === itemId || it.item_id === itemId)) return true;
            // Match by institution name (handle both camelCase and snake_case)
            const itemInst = it.institutionName || it.institution_name || it.name || '';
            if (instName && instName !== 'Bank' && itemInst === instName) return true;
            // Match by account_id within the item's accounts array
            if (accountId && Array.isArray(it.accounts)) {
                return it.accounts.some(a => (a.account_id || a.id) === accountId);
            }
            return false;
        });
    };

    const needsLiabilitiesConsent = (account) => {
        const type = (account.type || '').toLowerCase();
        // Plaid liabilities covers: credit cards, student loans, auto loans, mortgages
        if (type !== 'credit' && type !== 'loan') return false;
        const item = getItemForAccount(account);
        if (!item) return false;
        return !item.lastLiabilitiesSync && !item.last_liabilities_sync;
    };

    const getPlaidItemId = (account) => {
        const item = getItemForAccount(account);
        return item?.id || item?.item_id || null;
    };

    return (
        <div className="space-y-6">
            <p className="text-gray-600 mb-4">Connect your bank account securely via Plaid.</p>
            <div className="space-y-4">
                {/* Direct PlaidLink button - no modal confirmation needed */}
                <PlaidLink
                    buttonText="Connect Bank Account"
                    className="w-full"
                    onSuccess={async (...args) => {
                        await handlePlaidSuccess(...args);
                        try { await refetchUserPlaid(); } catch { }
                        try { await refetchUserTransactions(); } catch { }
                        try { await refetchAllFinancialData(); } catch { }
                    }}
                    onError={(error) => {
                        handlePlaidError(error);
                    }}
                />

                {/* Connected Accounts Summary */}
                <div className="mt-4">
                    <div className="flex items-center justify-between p-4 bg-slate-50 border border-slate-200 rounded-lg mb-4">
                        <div className="text-base text-gray-600">
                            {userPlaidLoading ? 'Loading accounts…' : `${userPlaidAccounts?.length || 0} bank account${(userPlaidAccounts?.length || 0) !== 1 ? 's' : ''} connected`}
                        </div>
                        <div className="text-base font-semibold text-gray-900">
                            Total Balance: ${(userPlaidTotal || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </div>
                    </div>

                    {userPlaidError && (
                        <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                            <div className="text-sm text-red-600">Failed to load accounts: {userPlaidError}</div>
                        </div>
                    )}

                    {userPlaidAccounts && userPlaidAccounts.length > 0 ? (
                        <div className="space-y-3">
                            {userPlaidAccounts.map((account, idx) => (
                                <div key={account.account_id || account.id || idx} className="bg-slate-50 border border-slate-200 rounded-lg p-4 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                                    <div className="flex items-start justify-between">
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-3 mb-2">
                                                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                                                    <Building2 className="w-5 h-5 text-blue-600" />
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <div className="font-semibold text-gray-900 truncate">
                                                        {account.institution_name || account.institution?.name || 'Bank'}
                                                    </div>
                                                    <div className="text-base text-gray-600 truncate">
                                                        {account.name || account.account_name || 'Account'}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-4 mt-3">
                                                <div>
                                                    <div className="text-sm text-gray-500 uppercase tracking-wide">Account Type</div>
                                                    <div className="text-base font-medium text-gray-900 capitalize">
                                                        {account.type || 'Unknown'} {account.subtype ? `• ${account.subtype}` : ''}
                                                    </div>
                                                </div>
                                                <div>
                                                    <div className="text-sm text-gray-500 uppercase tracking-wide">Account Number</div>
                                                    <div className="text-base font-medium text-gray-900">
                                                        {(() => {
                                                            const isNumeric = (str) => str && /^\d+$/.test(str.toString());
                                                            const extractLastFourDigits = (str) => {
                                                                if (!str) return null;
                                                                const digits = str.toString().match(/\d/g);
                                                                if (digits && digits.length >= 4) {
                                                                    return digits.slice(-4).join('');
                                                                }
                                                                return null;
                                                            };
                                                            let lastFour = null;
                                                            if (account.mask && isNumeric(account.mask)) {
                                                                lastFour = account.mask.toString().slice(-4);
                                                            } else if (account.account_number) {
                                                                lastFour = extractLastFourDigits(account.account_number.toString());
                                                            } else if (account.account_id) {
                                                                lastFour = extractLastFourDigits(account.account_id.toString());
                                                            }
                                                            if (lastFour) {
                                                                return `**** ${lastFour}`;
                                                            }
                                                            return '**** 0000';
                                                        })()}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-4 mt-3">
                                                <div>
                                                    <div className="text-sm text-gray-500 uppercase tracking-wide">Current Balance</div>
                                                    <div className="text-xl font-bold text-gray-900">
                                                        ${(account.balances?.current || account.current_balance || account.balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                                    </div>
                                                </div>
                                                <div>
                                                    <div className="text-sm text-gray-500 uppercase tracking-wide">Available Balance</div>
                                                    <div className="text-xl font-bold text-green-600">
                                                        ${(account.balances?.available || account.available_balance || account.balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                                    </div>
                                                </div>
                                            </div>

                                            {account.is_active !== undefined && (
                                                <div className="mt-3">
                                                    <div className="text-sm text-gray-500 uppercase tracking-wide">Status</div>
                                                    <div className="flex items-center gap-2">
                                                        <div className={`w-2 h-2 rounded-full ${account.is_active ? 'bg-green-500' : 'bg-red-500'}`}></div>
                                                        <span className="text-base font-medium text-gray-900">
                                                            {account.is_active ? 'Active' : 'Inactive'}
                                                        </span>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        <div className="ml-4 flex flex-col gap-2">
                                            {needsLiabilitiesConsent(account) && (
                                                <PlaidUpdatePermissionsButton
                                                    plaidItemId={getPlaidItemId(account)}
                                                    institutionName={account.institution_name || account.institution?.name || 'Bank'}
                                                    onSuccess={async () => {
                                                        try { await refetchUserPlaid(); } catch { }
                                                        try { await refetchAllFinancialData?.(); } catch { }
                                                    }}
                                                />
                                            )}
                                            <button
                                                onClick={async () => {
                                                    if (!window.confirm(`Are you sure you want to disconnect ${account.institution_name || account.institution?.name || 'this bank account'}?`)) return;
                                                    try {
                                                        let plaidItemId = account.item_id || null;
                                                        if (!plaidItemId) {
                                                            const itemsRes = await PlaidService.getItems();
                                                            let items = [];
                                                            const raw = itemsRes?.data;
                                                            if (Array.isArray(raw)) items = raw;
                                                            else if (Array.isArray(raw?.items)) items = raw.items;
                                                            else if (Array.isArray(raw?.data)) items = raw.data;
                                                            else if (Array.isArray(itemsRes?.items)) items = itemsRes.items;
                                                            else items = [];

                                                            const instName = account.institution_name || account.institution?.name || '';
                                                            let match = Array.isArray(items) ? items.find(it => (it.institution_name || it.name || it.institution?.name) === instName) : null;
                                                            if (!match && Array.isArray(items)) {
                                                                const targetAccountId = account.account_id || account.id || '';
                                                                match = items.find(it => Array.isArray(it.accounts) && it.accounts.some(a => (a.account_id || a.id) === targetAccountId));
                                                            }
                                                            plaidItemId = match?.item_id || match?.id || null;
                                                        }

                                                        if (!plaidItemId) {
                                                            return toast.error('Missing Plaid item id for this connection. Please refresh and try again.');
                                                        }

                                                        const res = await PlaidService.removeItem(plaidItemId);
                                                        if (res.success) {
                                                            toast.success('Bank account disconnected successfully');
                                                            try { await refetchUserPlaid(); } catch { }
                                                            try { window.dispatchEvent(new CustomEvent('ankfin:transactions:refresh')); } catch { }
                                                        } else {
                                                            toast.error(res.error || 'Failed to disconnect account');
                                                        }
                                                    } catch (e) {
                                                        toast.error(e?.response?.data?.message || e?.message || 'Failed to disconnect account');
                                                    }
                                                }}
                                                className="px-3 py-2 text-xs font-medium rounded-lg bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 transition-colors"
                                            >
                                                Disconnect
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : !userPlaidLoading ? (
                        <div className="mt-4 p-6 text-center bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
                            <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                            <div className="text-sm text-gray-500">No bank accounts connected yet</div>
                            <div className="text-xs text-gray-400 mt-1">Connect your first bank account to get started</div>
                        </div>
                    ) : (
                        <div className="text-center py-6">
                            <Loader2 className="w-6 h-6 animate-spin text-gray-400 mx-auto" />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default BankAccountsSection;
