
import React, { useState, useEffect, useCallback } from 'react';
import { usePlaidLink } from 'react-plaid-link';
import { PlaidService } from '../../services/api/plaidService';
import { toast } from 'react-hot-toast';
import { Card, CardContent } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { 
  CreditCard, 
  TrendingUp, 
  DollarSign, 
  RefreshCw, 
  Trash2, 
  AlertCircle,
  CheckCircle,
  Loader2,
  Eye,
  EyeOff,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * PlaidUpdateButton - Opens Plaid Link in update mode to grant additional product consent
 */
function PlaidUpdateButton({ itemId, institutionName, onSuccess }) {
  const [updateToken, setUpdateToken] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const onPlaidSuccess = useCallback(async (publicToken, metadata) => {
    console.log('✅ Plaid update mode completed for', institutionName);
    toast.success(`${institutionName} permissions updated successfully! Credit data will sync shortly.`);
    setUpdateToken(null);
    if (onSuccess) onSuccess(itemId);
  }, [institutionName, itemId, onSuccess]);

  const onPlaidExit = useCallback((err) => {
    if (err) {
      console.warn('⚠️ Plaid update mode exited with error:', err);
    }
    setUpdateToken(null);
    setIsLoading(false);
  }, []);

  const { open, ready } = usePlaidLink({
    token: updateToken,
    onSuccess: onPlaidSuccess,
    onExit: onPlaidExit,
  });

  // Auto-open when token is ready
  useEffect(() => {
    if (updateToken && ready) {
      open();
    }
  }, [updateToken, ready, open]);

  const handleClick = async () => {
    setIsLoading(true);
    try {
      const response = await PlaidService.createUpdateModeLinkToken(itemId);
      if (response.success && response.data?.link_token) {
        setUpdateToken(response.data.link_token);
      } else {
        toast.error('Failed to initialize permissions update');
        setIsLoading(false);
      }
    } catch (err) {
      console.error('❌ Failed to create update link token:', err);
      toast.error('Failed to initialize permissions update');
      setIsLoading(false);
    }
  };

  return (
    <Button
      onClick={handleClick}
      variant="outline"
      size="sm"
      disabled={isLoading}
      className="text-amber-600 hover:text-amber-700 hover:bg-amber-50 border-amber-200"
      title="Grant credit data access for detailed debt tracking"
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <ShieldCheck className="w-4 h-4" />
      )}
      <span className="ml-1.5 text-xs">Update Permissions</span>
    </Button>
  );
}

/**
 * ConnectedAccountsList Component - Displays connected bank accounts and their details
 * Shows account balances, transaction counts, and provides management options
 */
export default function ConnectedAccountsList({ 
  onAccountRemoved,
  onAccountRefreshed,
  className = '' 
}) {
  const [connectedAccounts, setConnectedAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshingAccounts, setRefreshingAccounts] = useState(new Set());
  const [showBalances, setShowBalances] = useState(true);

  // Load connected accounts on component mount
  useEffect(() => {
    loadConnectedAccounts();
  }, []);

  const loadConnectedAccounts = async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('🔄 Loading connected Plaid accounts...');
      const response = await PlaidService.getItems();
      
      console.log('🔍 PlaidService.getItems response:', response);
      console.log('🔍 Response type:', typeof response);
      console.log('🔍 Response keys:', Object.keys(response));
      console.log('🔍 Response.success:', response.success);
      console.log('🔍 Response.data:', response.data);
      console.log('🔍 Response.data type:', typeof response.data);
      if (response.data) {
        console.log('🔍 Response.data keys:', Object.keys(response.data));
      }
      
      if (response.success) {
        // Handle different response formats
        let accountsData = null;
        
        if (response.data) {
          // Check if data is an array or has items property
          if (Array.isArray(response.data)) {
            accountsData = response.data;
          } else if (response.data.items && Array.isArray(response.data.items)) {
            accountsData = response.data.items;
          } else if (response.data.data && Array.isArray(response.data.data)) {
            accountsData = response.data.data;
          } else if (response.data.accounts && Array.isArray(response.data.accounts)) {
            accountsData = response.data.accounts;
          } else {
            // If data is an object, wrap it in an array
            accountsData = [response.data];
          }
        } else {
          // If no data property, check if response itself is the data
          if (Array.isArray(response)) {
            accountsData = response;
          } else if (response.items && Array.isArray(response.items)) {
            accountsData = response.items;
          } else {
            accountsData = [];
          }
        }
        
        console.log('✅ Processed accounts data:', accountsData);
        setConnectedAccounts(accountsData || []);
      } else {
        console.warn('⚠️ Failed to load connected accounts:', response.error);
        setError(response.error || response.message || 'Failed to load connected accounts');
      }
    } catch (error) {
      console.error('❌ Error loading connected accounts:', error);
      console.error('❌ Error details:', {
        message: error.message,
        stack: error.stack,
        response: error.response?.data
      });
      setError(error.message || 'Failed to load connected accounts');
    } finally {
      setLoading(false);
    }
  };

  const refreshAccount = async (itemId) => {
    setRefreshingAccounts(prev => new Set(prev).add(itemId));
    
    try {
      console.log('🔄 Refreshing account:', itemId);
      const response = await PlaidService.updateItem(itemId);
      
      if (response.success) {
        console.log('✅ Account refreshed successfully');
        toast.success('Account data refreshed successfully');
        
        // Reload accounts to get updated data
        await loadConnectedAccounts();
        
        if (onAccountRefreshed) {
          onAccountRefreshed(itemId);
        }
      } else {
        console.error('❌ Failed to refresh account:', response.error);
        toast.error('Failed to refresh account data');
      }
    } catch (error) {
      console.error('❌ Error refreshing account:', error);
      toast.error('Failed to refresh account data');
    } finally {
      setRefreshingAccounts(prev => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        return newSet;
      });
    }
  };

  const removeAccount = async (itemId, institutionName) => {
    if (!window.confirm(`Are you sure you want to disconnect ${institutionName}? This will stop syncing data from this account.`)) {
      return;
    }

    try {
      console.log('🗑️ Removing account:', itemId);
      const response = await PlaidService.removeItem(itemId);
      
      if (response.success) {
        console.log('✅ Account removed successfully');
        toast.success(`${institutionName} disconnected successfully`);
        
        // Remove from local state
        setConnectedAccounts(prev => prev.filter(account => account.id !== itemId));
        
        if (onAccountRemoved) {
          onAccountRemoved(itemId);
        }
      } else {
        console.error('❌ Failed to remove account:', response.error);
        toast.error('Failed to disconnect account');
      }
    } catch (error) {
      console.error('❌ Error removing account:', error);
      toast.error('Failed to disconnect account');
    }
  };

  const formatBalance = (balance) => {
    if (balance === null || balance === undefined) return 'N/A';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(balance);
  };

  const getAccountTypeColor = (type) => {
    switch (type?.toLowerCase()) {
      case 'depository':
        return 'bg-blue-100 text-blue-800';
      case 'credit':
        return 'bg-red-100 text-red-800';
      case 'loan':
        return 'bg-purple-100 text-purple-800';
      case 'investment':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getAccountStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'good':
        return 'bg-green-100 text-green-800';
      case 'warning':
        return 'bg-yellow-100 text-yellow-800';
      case 'error':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <Card className={className}>
        <CardContent className="p-6">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            <span className="ml-3 text-gray-600">Loading connected accounts...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={className}>
        <CardContent className="p-6">
          <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
            <AlertCircle className="w-6 h-6 text-red-500" />
            <div>
              <p className="text-sm text-red-600">{error}</p>
            </div>
            <Button 
              onClick={loadConnectedAccounts}
              variant="outline"
              size="sm"
              className="ml-auto"
            >
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (connectedAccounts.length === 0) {
    return (
      <Card className={className}>
        <CardContent className="p-6">
          <div className="text-center py-8">
            <CreditCard className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Connected Accounts</h3>
            <p className="text-gray-600 mb-4">
              Connect your bank accounts to start tracking your finances automatically.
            </p>
            <Button
              onClick={loadConnectedAccounts}
              variant="outline"
              size="sm"
              className="mt-2"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Connected Accounts</h3>
            <p className="text-sm text-gray-600">{connectedAccounts.length} account{connectedAccounts.length !== 1 ? 's' : ''} connected</p>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              onClick={() => setShowBalances(!showBalances)}
              variant="outline"
              size="sm"
            >
              {showBalances ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              {showBalances ? 'Hide' : 'Show'} Balances
            </Button>
            
            <Button
              onClick={loadConnectedAccounts}
              variant="outline"
              size="sm"
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        <AnimatePresence>
          <div className="space-y-4">
            {connectedAccounts.map((account) => (
              <motion.div
                key={account.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="p-4 bg-gray-50 rounded-xl border border-gray-200"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center">
                      <CreditCard className="w-5 h-5 text-white" />
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold text-gray-900">
                          {account.institutionName || account.institution?.name || account.name || 'Unknown Bank'}
                        </h4>
                        <Badge className={getAccountStatusColor(account.status || account.itemStatus)}>
                          {account.status || account.item_status || 'Unknown'}
                        </Badge>
                      </div>
                      
                      <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                        <span>{account.accounts?.length || 0} account{account.accounts?.length !== 1 ? 's' : ''}</span>
                        <span>•</span>
                        <span>Last updated: {account.last_successful_update ? new Date(account.last_successful_update).toLocaleDateString() : 'Never'}</span>
                      </div>
                      
                      {/* Account Details */}
                      <div className="space-y-2">
                        {account.accounts?.map((acc, index) => (
                          <div key={index} className="flex items-center justify-between p-2 bg-white rounded-lg border">
                            <div className="flex items-center gap-3">
                              <div>
                                <p className="font-medium text-gray-900">{acc.name || acc.officialName || acc.accountName || 'Account'}</p>
                                <div className="flex items-center gap-2 text-xs text-gray-500">
                                  <Badge className={getAccountTypeColor(acc.type || acc.accountType)}>
                                    {acc.type || acc.account_type || acc.subtype || 'Unknown'}
                                  </Badge>
                                  {acc.mask && (
                                    <span>****{acc.mask}</span>
                                  )}
                                  {acc.accountNumber && !acc.mask && (
                                    <span>****{acc.accountNumber.slice(-4)}</span>
                                  )}
                                </div>
                              </div>
                            </div>
                            
                            <div className="text-right">
                              {showBalances ? (
                                <p className="font-semibold text-gray-900">
                                  {formatBalance(acc.current_balance || acc.balance || acc.available_balance)}
                                </p>
                              ) : (
                                <p className="font-semibold text-gray-900">••••••</p>
                              )}
                              <p className="text-xs text-gray-500">
                                {acc.subtype || acc.account_type || acc.type || 'Account'}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 ml-4">
                    {/* Show Update Permissions button for items with credit accounts that haven't synced liabilities */}
                    {!account.lastLiabilitiesSync && !account.last_liabilities_sync && 
                     account.accounts?.some(acc => (acc.type || '').toLowerCase() === 'credit') && (
                      <PlaidUpdateButton
                        itemId={account.id}
                        institutionName={account.institutionName || account.institution?.name || 'Bank'}
                        onSuccess={() => {
                          loadConnectedAccounts();
                          if (onAccountRefreshed) onAccountRefreshed(account.id);
                        }}
                      />
                    )}

                    <Button
                      onClick={() => refreshAccount(account.id)}
                      variant="outline"
                      size="sm"
                      disabled={refreshingAccounts.has(account.id)}
                    >
                      {refreshingAccounts.has(account.id) ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <RefreshCw className="w-4 h-4" />
                      )}
                    </Button>
                    
                    <Button
                      onClick={() => removeAccount(account.id, account.institutionName)}
                      variant="outline"
                      size="sm"
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}
