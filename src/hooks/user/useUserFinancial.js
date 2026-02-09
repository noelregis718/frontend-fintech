import { useState, useCallback, useRef, useEffect } from 'react';
import { PlaidService } from '../../services/api/plaidService';
import userService from '../../services/api/userService';
import { useFinancialDataContext } from '../../contexts/FinancialDataContext';
import { toast } from 'react-hot-toast';

export const useUserFinancial = (isAuthenticated, setRecentActivity) => {
    const [connectedAccounts, setConnectedAccounts] = useState([]);
    const [isInstitutionSearchOpen, setIsInstitutionSearchOpen] = useState(false);
    const [showBankConnectionModal, setShowBankConnectionModal] = useState(false);
    const [shouldOpenPlaid, setShouldOpenPlaid] = useState(false);
    const plaidLinkRef = useRef(null);

    const [mortgageData, setMortgageData] = useState(null);
    const [recurringData, setRecurringData] = useState(null);
    const [mortgageLoading, setMortgageLoading] = useState(false);
    const [recurringLoading, setRecurringLoading] = useState(false);
    const [showMortgageModal, setShowMortgageModal] = useState(false);
    const [showRecurringModal, setShowRecurringModal] = useState(false);
    const [isClearingMemory, setIsClearingMemory] = useState(false);

    // Context-based data
    let userPlaidAccounts = [];
    let userPlaidTotal = 0;
    let userPlaidLoading = false;
    let userPlaidError = null;
    let refetchUserPlaid = () => { };
    let refetchUserTransactions = () => { };
    let refetchAllFinancialData = () => { };

    try {
        const financialContext = useFinancialDataContext();
        userPlaidAccounts = financialContext.plaidAccounts || [];
        userPlaidTotal = financialContext.plaidTotalBalance || 0;
        userPlaidLoading = financialContext.plaidLoading || false;
        userPlaidError = financialContext.plaidError || null;
        refetchUserPlaid = financialContext.refetchPlaid || (() => { });
        refetchUserTransactions = financialContext.refetchTransactions || (() => { });
        refetchAllFinancialData = financialContext.refetchAll || (() => { });
    } catch (error) {
        console.log('FinancialDataContext not available in hook');
    }

    // Fetch Recent Activity (as Transactions)
    useEffect(() => {
        if (!isAuthenticated || !setRecentActivity) return;

        const fetchActivity = async () => {
            try {
                // Use getAllTransactions to get activity data across all accounts
                const response = await PlaidService.getAllTransactions();
                
                if (response.success && response.data?.data) {
                    const accounts = response.data.data;
                    let allTransactions = [];

                    // Aggregate transactions from all accounts if available (currently structure might be just accounts)
                    // If endpoints returned transactions, we'd map them here.
                    // Since getAllTransactions currently returns accounts, we might need to fetch individual item transactions 
                    // or if the backend proxy handles it.
                    // For now, let's try to get transactions if they exist in the account objects, 
                    // otherwise we might need to wait for a specific transaction endpoint.
                    
                    // Fallback: Use connected accounts as "Activity" if no transactions yet
                    // Creating "Account Connected" activity items
                    const accountActivity = accounts.map(acc => ({
                        id: `acc-${acc.id}`,
                        title: 'Bank Account Connected',
                        description: `Connected ${acc.name} (${acc.mask || '****'})`,
                        timestamp: new Date(acc.connectedAt || Date.now()).toLocaleDateString(),
                        fullTimestamp: new Date(acc.connectedAt || Date.now()).toLocaleString(),
                        details: {
                            Type: acc.subtype || acc.type || 'Bank',
                            Status: 'Active'
                        }
                    }));

                    // If we had real transactions, we'd add them here:
                    // const txActivity = transactions.map(tx => ({ ... }));

                    // Sort by newest
                    const sortedActivity = [...accountActivity].sort((a, b) => 
                        new Date(b.fullTimestamp) - new Date(a.fullTimestamp)
                    );

                    setRecentActivity(prev => {
                        // Merge with existing local activity (e.g. security changes), deduping by ID/content
                        const existingIds = new Set(prev.map(p => p.id));
                        const newItems = sortedActivity.filter(i => !existingIds.has(i.id));
                        return [...newItems, ...prev].sort((a, b) => new Date(b.fullTimestamp) - new Date(a.fullTimestamp));
                    });
                }
            } catch (error) {
                console.error('Failed to fetch financial activity:', error);
            }
        };

        fetchActivity();
    }, [isAuthenticated, setRecentActivity]);

    useEffect(() => {
        if (shouldOpenPlaid) {
            const timer = setTimeout(() => {
                const plaidButton = plaidLinkRef.current?.querySelector('button');
                if (plaidButton) plaidButton.click();
            }, 100);
            return () => clearTimeout(timer);
        }
    }, [shouldOpenPlaid]);

    const handlePlaidSuccess = useCallback(async (publicToken, metadata) => {
        console.log('✅ Plaid Link successful:', metadata);
        try {
            const exchangeResponse = await PlaidService.exchangePublicToken({
                public_token: publicToken,
                metadata: metadata
            });

            if (!exchangeResponse.success) throw new Error(exchangeResponse.error || 'Failed to exchange public token');

            const itemsResponse = await PlaidService.getItems();
            if (itemsResponse.success && itemsResponse.data && itemsResponse.data.length > 0) {
                await PlaidService.getItemBalances(itemsResponse.data[0].item_id || itemsResponse.data[0].id);
            }

            const newAccount = {
                id: metadata.institution?.institution_id || 'unknown',
                name: metadata.institution?.name || 'Connected Bank',
                type: 'bank',
                connectedAt: new Date().toISOString(),
                accounts: metadata.accounts || []
            };

            setConnectedAccounts(prev => [...prev, newAccount]);
            
            // Add to recent activity locally
            if (setRecentActivity) {
                setRecentActivity(prev => [{
                    id: `connect-${Date.now()}`,
                    title: 'New Bank Connection',
                    description: `Connected ${metadata.institution?.name}`,
                    timestamp: new Date().toLocaleDateString(),
                    fullTimestamp: new Date().toLocaleString(),
                    details: { Institution: metadata.institution?.name }
                }, ...prev]);
            }

            toast.success(`Successfully connected ${metadata.institution?.name || 'bank account'}`);

            try {
                refetchUserTransactions();
                refetchAllFinancialData();
            } catch (refreshError) {
                console.warn('⚠️ Failed to refresh financial data:', refreshError);
            }
        } catch (error) {
            console.error('❌ Error in handlePlaidSuccess:', error);
        }
    }, [refetchUserTransactions, refetchAllFinancialData, setRecentActivity]);

    const handlePlaidError = useCallback((error) => {
        console.error('❌ Plaid error:', error);
    }, []);

    const handlePlaidExit = useCallback((error, metadata) => {
        console.log('🔗 Plaid Link exited:', error, metadata);
    }, []);

    const handleAccountRemoved = useCallback((itemId) => {
        toast.success('Account disconnected successfully');
        if (setRecentActivity) {
            setRecentActivity(prev => [{
                id: `disconnect-${Date.now()}`,
                title: 'Bank Account Disconnected',
                description: 'Removed a connected bank account',
                timestamp: new Date().toLocaleDateString(),
                fullTimestamp: new Date().toLocaleString()
            }, ...prev]);
        }
        try { refetchUserPlaid(); } catch { }
    }, [refetchUserPlaid, setRecentActivity]);

    const handleAccountRefreshed = useCallback((itemId) => {
        try { refetchUserPlaid(); } catch { }
    }, [refetchUserPlaid]);

    const fetchMortgageData = useCallback(async () => {
        setMortgageLoading(true);
        try {
            const itemsResponse = await PlaidService.getItems();
            const items = itemsResponse.data?.items || itemsResponse.data?.data || itemsResponse.data || [];
            if (items.length === 0) throw new Error('No connected Plaid accounts found.');

            const plaidItemId = items[0].item_id || items[0].id;
            const response = await PlaidService.getLiabilities(plaidItemId);

            if (response.success) {
                setMortgageData({ ...response.data, available: true, plaidItemId });
                toast.success('Mortgage data loaded successfully');
            } else {
                setMortgageData({ message: 'Mortgage data coming soon', available: false });
            }
        } catch (error) {
            console.error('❌ Error fetching mortgage data:', error);
            toast.error(error.message || 'Failed to fetch mortgage data');
        } finally {
            setMortgageLoading(false);
        }
    }, []);

    const fetchRecurringData = useCallback(async () => {
        setRecurringLoading(true);
        try {
            setRecurringData({
                message: 'Recurring transactions feature is coming soon',
                available: false
            });
        } finally {
            setRecurringLoading(false);
        }
    }, []);

    const [memoryEnabled, setMemoryEnabled] = useState(true);
    const [memoryLoading, setMemoryLoading] = useState(false);

    // ... existing context code ...

    const loadMemorySettings = useCallback(async () => {
        setMemoryLoading(true);
        try {
            const response = await userService.getMemorySettings();
            if (response.success) {
                setMemoryEnabled(response.data.enabled);
            }
        } catch (error) {
            console.error('Failed to load memory settings:', error);
        } finally {
            setMemoryLoading(false);
        }
    }, []);

    const handleToggleMemory = useCallback(async () => {
        setMemoryLoading(true);
        try {
            const newState = !memoryEnabled;
            const response = await userService.updateMemorySettings({ enabled: newState });
            if (response.success) {
                setMemoryEnabled(newState);
                toast.success(newState ? 'AI Memory enabled' : 'AI Memory disabled');
                if (setRecentActivity) {
                    setRecentActivity(prev => [{
                        id: `mem-${Date.now()}`,
                        title: 'Memory Settings Updated',
                        description: newState ? 'Enabled AI Memory' : 'Disabled AI Memory',
                        timestamp: new Date().toLocaleDateString(),
                        fullTimestamp: new Date().toLocaleString()
                    }, ...prev]);
                }
            } else {
                toast.error('Failed to update memory settings');
            }
        } catch (error) {
            toast.error('Failed to update memory settings');
        } finally {
            setMemoryLoading(false);
        }
    }, [memoryEnabled, setRecentActivity]);

    const handleClearMemory = useCallback(async () => {
        if (!window.confirm('Are you sure you want to clear all AI memory data?')) return;
        setIsClearingMemory(true);
        try {
            const response = await userService.clearUserMemory();
            if (response.success) {
                toast.success('AI memory cleared successfully');
                await loadMemorySettings();
                if (setRecentActivity) {
                    setRecentActivity(prev => [{
                        id: `mem-clear-${Date.now()}`,
                        title: 'AI Memory Cleared',
                        description: 'Cleared all memorized user preferences',
                        timestamp: new Date().toLocaleDateString(),
                        fullTimestamp: new Date().toLocaleString()
                    }, ...prev]);
                }
            } else {
                throw new Error(response.error);
            }
        } catch (error) {
            toast.error(error.message || 'Failed to clear AI memory');
        } finally {
            setIsClearingMemory(false);
        }
    }, [loadMemorySettings, setRecentActivity]);

    return {
        connectedAccounts,
        isInstitutionSearchOpen,
        setIsInstitutionSearchOpen,
        showBankConnectionModal,
        setShowBankConnectionModal,
        shouldOpenPlaid,
        setShouldOpenPlaid,
        plaidLinkRef,
        mortgageData,
        recurringData,
        mortgageLoading,
        recurringLoading,
        showMortgageModal,
        setShowMortgageModal,
        showRecurringModal,
        setShowRecurringModal,
        isClearingMemory,
        memoryEnabled,
        memoryLoading,
        loadMemorySettings,
        handleToggleMemory,
        userPlaidAccounts,
        userPlaidTotal,
        userPlaidLoading,
        userPlaidError,
        refetchUserPlaid,
        handlePlaidSuccess,
        handlePlaidError,
        handlePlaidExit,
        handleAccountRemoved,
        handleAccountRefreshed,
        fetchMortgageData,
        fetchRecurringData,
        handleClearMemory
    };
};
