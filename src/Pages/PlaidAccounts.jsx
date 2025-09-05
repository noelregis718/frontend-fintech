import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { PlaidService } from '../services/api/plaidService';
import { CheckCircle, AlertCircle, Building2, CreditCard, Loader2 } from 'lucide-react';
import { toast } from 'react-hot-toast';

export default function PlaidAccounts() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const openLink = async () => {
    try {
      console.log('🔄 Creating Plaid link token...');
      const res = await PlaidService.createLinkToken({ products: ['transactions'], country_codes: ['US'] });
      console.log('✅ Link token response:', res);
      const token = res?.data?.link_token;
      if (!token || !window.Plaid) return alert('Plaid unavailable');
      window.Plaid.create({ token, onSuccess: async (public_token, metadata) => {
        try {
          console.log('🔄 Exchanging public token...');
          await PlaidService.exchangePublicToken({ public_token, institution_id: metadata.institution?.institution_id, account_ids: metadata.accounts?.map(a => a.id) });
          toast.success('Account linked successfully!');
          loadAccounts();
        } catch (err) { 
          console.error('❌ Failed to exchange token:', err);
          toast.error('Failed to link account'); 
        }
      }}).open();
    } catch (err) {
      console.error('❌ Failed to create link token:', err);
      toast.error('Failed to create link token');
    }
  };

  const loadAccounts = async () => {
    setLoading(true);
    setError(null);
    try { 
      console.log('🔄 Loading Plaid accounts...');
      const res = await PlaidService.getAccounts(); 
      console.log('✅ Accounts response:', res);
      setAccounts(res?.data || []); 
    } catch (err) { 
      console.error('❌ Failed to load accounts:', err);
      setError(err);
      toast.error('Failed to load accounts'); 
    } finally {
      setLoading(false);
    }
  };

  const syncTransactions = async () => {
    try {
      console.log('🔄 Syncing transactions...');
      await PlaidService.syncTransactions({ item_id: accounts?.[0]?.item_id });
      toast.success('Sync started successfully!');
    } catch (err) { 
      console.error('❌ Sync failed:', err);
      toast.error('Sync failed'); 
    }
  };

  useEffect(() => { 
    loadAccounts(); 
  }, []);

  // Debug logging
  useEffect(() => {
    console.log('🔍 Plaid Accounts Page - Current state:', {
      accounts: accounts,
      loading: loading,
      error: error,
      accountsCount: accounts.length
    });
  }, [accounts, loading, error]);

  return (
    <div className="min-h-screen p-6 bg-slate-50">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-end justify-between gap-4 w-full">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Linked Accounts</h1>
            <p className="text-gray-600 mt-1">Connect your bank accounts via Plaid integration.</p>
            {/* Status indicator */}
            <div className="flex items-center gap-2 mt-2">
              <div className={`w-2 h-2 rounded-full ${loading ? 'bg-yellow-500' : error ? 'bg-red-500' : 'bg-green-500'}`}></div>
              <span className="text-xs text-gray-500">
                {loading ? 'Loading accounts...' : error ? 'Error loading accounts' : 'Accounts loaded successfully'}
              </span>
              {!loading && !error && accounts.length > 0 && (
                <Badge variant="secondary" className="bg-green-100 text-green-800 border-green-200 ml-2">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  {accounts.length} Account{accounts.length !== 1 ? 's' : ''} Connected
                </Badge>
              )}
            </div>
          </div>
          <div className="flex gap-3 items-center">
            <Button 
              variant="outline" 
              onClick={syncTransactions}
              disabled={accounts.length === 0}
              className="bg-gray-100 hover:bg-gray-200 text-black border-gray-200"
            >
              <Loader2 className="w-4 h-4 mr-2" />
              Sync Transactions
            </Button>
            <Button 
              onClick={openLink}
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              <Building2 className="w-4 h-4 mr-2" />
              Link Account
            </Button>
          </div>
        </div>

        {/* Debug Info */}
        {process.env.NODE_ENV === 'development' && (
          <Card className="bg-yellow-50 border-yellow-200">
            <CardHeader>
              <CardTitle className="text-yellow-800">Debug Info</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-yellow-700">
                <p><strong>Loading:</strong> {loading ? 'Yes' : 'No'}</p>
                <p><strong>Error:</strong> {error ? error.message : 'None'}</p>
                <p><strong>Account Count:</strong> {accounts.length}</p>
                <p><strong>Token Status:</strong> {localStorage.getItem('ankfin_token') ? '✅ Present' : '❌ Missing'}</p>
                <p><strong>Raw Data:</strong></p>
                <pre className="bg-yellow-100 p-2 rounded text-xs overflow-auto max-h-32">
                  {JSON.stringify(accounts, null, 2)}
                </pre>
                <div className="mt-4 space-y-2">
                  <Button 
                    onClick={() => {
                      console.log('🔄 Manual refresh triggered');
                      loadAccounts();
                    }}
                    size="sm"
                    variant="outline"
                    className="mr-2"
                  >
                    Refresh Data
                  </Button>
                  <Button 
                    onClick={() => {
                      console.log('🔐 Setting fresh token...');
                      const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI0YzdjZGI3Ni03YzU1LTQwNDMtODc5NC03Mjk5YzliNDBlNTQiLCJpYXQiOjE3NTY2NDk5MDcsImV4cCI6MTc1NjY1MDgwN30.mjIFD9f_kSVbr3Z-GILUs_rfYs44v6p6fpdHr4SOZ7Q";
                      const refreshToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI0YzdjZGI3Ni03YzU1LTQwNDMtODc5NC03Mjk5YzliNDBlNTQiLCJpYXQiOjE3NTY2NDk5MDcsImV4cCI6MTc1NzI1NDcwN30.LJo3piUk1PL4E-jS6kZJSAYvdkHOq7rPpzC5Bd2duY0";
                      localStorage.setItem('ankfin_token', token);
                      localStorage.setItem('ankfin_refresh_token', refreshToken);
                      toast.success('Token updated! Refreshing data...');
                      setTimeout(() => loadAccounts(), 1000);
                    }}
                    size="sm"
                    variant="outline"
                  >
                    Set Fresh Token
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Accounts Content */}
        <Card className="border-0 shadow-sm bg-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-indigo-600" />
              Connected Bank Accounts
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto mb-2" />
                  <p className="text-gray-500">Loading accounts...</p>
                </div>
              </div>
            ) : error ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                  <p className="text-gray-600 mb-4">Failed to load accounts</p>
                  <Button onClick={loadAccounts} variant="outline">
                    Retry
                  </Button>
                </div>
              </div>
            ) : accounts.length === 0 ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <Building2 className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500 mb-4">No accounts linked yet</p>
                  <Button onClick={openLink} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                    <Building2 className="w-4 h-4 mr-2" />
                    Link Your First Account
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {accounts.map(account => (
                  <div key={account.account_id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
                        <Building2 className="w-5 h-5 text-indigo-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{account.name}</p>
                        <p className="text-sm text-gray-500">
                          ••••{account.mask} • {account.subtype} • {account.type}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {account.balances && (
                        <div className="text-right">
                          <p className="font-medium text-gray-900">
                            ${(account.balances.current || 0).toLocaleString()}
                          </p>
                          <p className="text-xs text-gray-500">Available</p>
                        </div>
                      )}
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => PlaidService.unlinkAccount(account.item_id).then(() => { 
                          toast.success('Account unlinked successfully'); 
                          loadAccounts(); 
                        }).catch(() => toast.error('Failed to unlink account'))}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        Unlink
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}


