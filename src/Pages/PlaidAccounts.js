import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { PlaidService } from '../services/api/plaidService';
import { toast } from 'react-hot-toast';

export default function PlaidAccounts() {
  const [accounts, setAccounts] = useState([]);

  const openLink = async () => {
    const res = await PlaidService.createLinkToken({ products: ['transactions'], country_codes: ['US'] });
    const token = res?.data?.link_token;
    if (!token || !window.Plaid) return alert('Plaid unavailable');
    window.Plaid.create({ token, onSuccess: async (public_token, metadata) => {
      try {
        await PlaidService.exchangePublicToken({ public_token, institution_id: metadata.institution?.institution_id, account_ids: metadata.accounts?.map(a => a.id) });
        toast.success('Account linked');
        loadAccounts();
      } catch { toast.error('Failed to link account'); }
    }}).open();
  };

  const loadAccounts = async () => {
    try { const res = await PlaidService.getAccounts(); setAccounts(res?.data || []); }
    catch { toast.error('Failed to load accounts'); }
  };

  const syncTransactions = async () => {
    try {
      await PlaidService.syncTransactions({ item_id: accounts?.[0]?.item_id });
      toast.success('Sync started');
    } catch { toast.error('Sync failed'); }
  };

  useEffect(() => { loadAccounts(); }, []);

  return (
    <div className="min-h-screen p-6 bg-slate-50">
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold">Linked Accounts</h1>
          <div className="space-x-2">
            <Button variant="outline" onClick={syncTransactions}>Sync Transactions</Button>
            <Button onClick={openLink}>Link Account</Button>
          </div>
        </div>
        <Card className="border-0 shadow-sm bg-white">
          <CardHeader><CardTitle>Accounts</CardTitle></CardHeader>
          <CardContent>
            {accounts.length === 0 ? 'No accounts linked.' : (
              <ul className="space-y-2">
                {accounts.map(a => (
                  <li key={a.account_id} className="flex justify-between border p-2 rounded">
                    <span>{a.name} ••••{a.mask} ({a.subtype})</span>
                    <Button variant="outline" onClick={() => PlaidService.unlinkAccount(a.item_id).then(() => { toast.success('Unlinked'); loadAccounts(); }).catch(() => toast.error('Unlink failed'))}>Unlink</Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}


