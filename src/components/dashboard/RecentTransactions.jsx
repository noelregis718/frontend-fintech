import React, { useMemo, useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { CreditCard } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { useFinancialDataContext } from "@/contexts/FinancialDataContext";
import { isCreditTransaction, getTransactionAmountAbs } from "@/utils/transactionClassification";
import { PlaidService } from "@/services/api/plaidService";

export default function RecentTransactions({ transactions }) {
  const [timeframe, setTimeframe] = useState('month');
  const [selectedAccountId, setSelectedAccountId] = useState('all');
  const { plaidAccounts } = useFinancialDataContext();

  // Get unique accounts from the transactions list for the dropdown
  // Fetch accounts directly from PlaidService to ensure name consistency with Connected Accounts page
  const [fetchedAccounts, setFetchedAccounts] = useState([]);

  useEffect(() => {
    const fetchAccounts = async () => {
      try {
        const response = await PlaidService.getItems();
        if (response.success) {
          // Flatten the items->accounts structure
          const allAccounts = [];
          const items = response.data.items || response.data.data || (Array.isArray(response.data) ? response.data : []);

          if (Array.isArray(items)) {
            items.forEach(item => {
              const institutionName = item.institutionName || item.institution?.name || item.name || 'Bank';
              if (item.accounts && Array.isArray(item.accounts)) {
                item.accounts.forEach(acc => {
                  allAccounts.push({
                    id: acc.id || acc.account_id,
                    name: acc.name || acc.officialName || acc.accountName || 'Unknown Account',
                    institution: institutionName,
                    mask: acc.mask || acc.accountNumber?.slice(-4)
                  });
                });
              }
            });
          }
          setFetchedAccounts(allAccounts);
        }
      } catch (error) {
        console.error('Failed to fetch accounts in RecentTransactions:', error);
      }
    };

    fetchAccounts();
  }, []);

  // Create account lookup map to match transaction accountId with institutionName
  const accountLookupMap = useMemo(() => {
    const map = new Map();

    // 1. Fill from fetchedAccounts (populated from Plaid items)
    if (Array.isArray(fetchedAccounts)) {
      fetchedAccounts.forEach(acc => {
        if (acc.id) {
          map.set(acc.id, {
            institutionName: acc.institution,
            accountName: acc.name
          });
        }
      });
    }

    // 2. Fallback: context data (plaidAccounts)
    const accounts = (plaidAccounts && Array.isArray(plaidAccounts)) ? plaidAccounts : [];
    accounts.forEach((account) => {
      if (!account) return;
      const accountId = account.accountId || account.id;
      if (accountId && !map.has(accountId)) {
        map.set(accountId, {
          institutionName: account.institutionName || account.institution_name || account.name || null,
          accountName: account.name || account.officialName || null
        });
      }
    });

    return map;
  }, [plaidAccounts, fetchedAccounts]);

  // Get unique accounts for the dropdown, using the directly fetched accounts
  const uniqueAccounts = useMemo(() => {
    const accountMap = new Map();

    // 1. Populate from fetchedAccounts (Primary Source)
    fetchedAccounts.forEach(acc => {
      if (acc.id) {
        accountMap.set(acc.id, acc);
      }
    });

    // 2. Fallback: Context data
    if (accountMap.size === 0 && Array.isArray(plaidAccounts)) {
      plaidAccounts.forEach(acc => {
        const id = acc.accountId || acc.id;
        if (id && !accountMap.has(id)) {
          accountMap.set(id, {
            id,
            name: acc.name || acc.accountName || acc.officialName || 'Unknown Account',
            institution: acc.institutionName || 'Bank',
          });
        }
      });
    }

    // 3. Fallback: Transactions (for orphaned accounts)
    (transactions || []).forEach(tx => {
      const accountId = tx.account_id || tx.accountId || tx.persistent_account_id || tx.account?.account_id || tx.account?.id;
      if (!accountId) return;

      if (!accountMap.has(accountId)) {
        const accountName = tx.account_name || tx.account?.name || tx.name || 'Unknown Account';
        const institutionName = tx.institution_name || tx.bank_name || 'Bank';

        accountMap.set(accountId, {
          id: accountId,
          name: accountName,
          institution: institutionName
        });
      }
    });

    const result = Array.from(accountMap.values()).sort((a, b) => a.name.localeCompare(b.name));
    return result;
  }, [fetchedAccounts, plaidAccounts, transactions]);

  const getStatusBadge = (transaction) => {
    // Determine status based on transaction data
    const isCompleted = transaction?.status === 'completed' || transaction?.status === 'posted';
    const isPending = transaction?.status === 'pending';

    if (isCompleted) {
      return <Badge className="bg-green-100 text-green-700 border-green-200">Completed</Badge>;
    } else if (isPending) {
      return <Badge className="bg-orange-100 text-orange-700 border-orange-200">Pending</Badge>;
    }
    return <Badge className="bg-gray-100 text-gray-700 border-gray-200">Completed</Badge>;
  };

  const getBankName = (transaction) => {
    // First try to get institution names from transaction itself (supporting both camelCase and snake_case)
    if (transaction?.institutionName) return transaction.institutionName;
    if (transaction?.institution_name) return transaction.institution_name;
    if (transaction?.bank_name) return transaction.bank_name;

    // Try to get from account lookup map using account_id
    const accountId = transaction?.account_id ||
      transaction?.accountId ||
      transaction?.persistent_account_id ||
      transaction?.account?.account_id ||
      transaction?.account?.id;

    if (accountId) {
      const accountInfo = accountLookupMap.get(accountId);
      if (accountInfo?.institutionName) {
        return accountInfo.institutionName;
      }
    }

    // Fallback to other possible fields
    const nameFallback = transaction?.account?.institutionName ||
      transaction?.account?.institution_name ||
      transaction?.account?.name ||
      transaction?.account_name;

    if (nameFallback) return nameFallback;

    // If we have an ID but no name, show ID's last 4 as a better fallback than generic string
    if (accountId && typeof accountId === 'string' && accountId.length > 4) {
      return `Account (...${accountId.slice(-4)})`;
    }

    return 'Bank Account';
  };

  const formatTransactionName = (name) => {
    if (!name) return 'Transaction';
    const words = name.split(' ');
    const lines = [];
    for (let i = 0; i < words.length; i += 5) {
      lines.push(words.slice(i, i + 5).join(' '));
    }
    return lines.map((line, i) => (
      <React.Fragment key={i}>
        {line}
        {i < lines.length - 1 && <br />}
      </React.Fragment>
    ));
  };

  // Filter transactions based on selected timeframe using consistent date ranges
  const filteredTransactions = useMemo(() => {
    if (!transactions || transactions.length === 0) return [];

    const now = new Date();
    let startDate;

    if (timeframe === 'week') {
      // Current week: Sunday to today (ongoing week)
      const dayOfWeek = now.getDay(); // 0 = Sunday, 6 = Saturday
      startDate = new Date(now);
      startDate.setDate(now.getDate() - dayOfWeek);
      startDate.setHours(0, 0, 0, 0);
    } else if (timeframe === 'month') {
      // Current calendar month: 1st to today
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      startDate.setHours(0, 0, 0, 0);
    } else if (timeframe === 'year') {
      // Rolling 365 days from today
      startDate = new Date(now);
      startDate.setDate(now.getDate() - 364); // 365 days including today
      startDate.setHours(0, 0, 0, 0);
    } else {
      return transactions;
    }

    return transactions.filter(tx => {
      const txDate = new Date(tx?.date || tx?.createdAt);
      const inTimeframe = txDate >= startDate && txDate <= now;

      const txAccountId = tx?.account_id || tx?.accountId || tx?.persistent_account_id || tx?.account?.account_id || tx?.account?.id;
      const matchesAccount = selectedAccountId === 'all' || txAccountId === selectedAccountId;

      return inTimeframe && matchesAccount;
    }).sort((a, b) => {
      // Sort by date descending (most recent first)
      const dateA = new Date(a?.date || a?.createdAt);
      const dateB = new Date(b?.date || b?.createdAt);
      return dateB - dateA;
    });
  }, [transactions, timeframe, selectedAccountId]);

  const recentTransactions = Array.isArray(filteredTransactions) ? filteredTransactions : [];

  if (!transactions || transactions.length === 0) {
    return (
      <div
        className="relative rounded-2xl h-full overflow-hidden flex flex-col w-full min-h-[400px] border border-slate-100 bg-white shadow-xl"
      >


        {/* Content */}
        <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col w-full">
          <CardHeader className="flex-shrink-0 pb-3 pt-6 px-6">
            <CardTitle className="text-slate-900 text-[18.5px] font-black tracking-tight">Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex items-center justify-center">
            <div className="text-center py-12">
              <CreditCard className="w-16 h-16 text-slate-800 mx-auto mb-4 opacity-40" />
              <h3 className="text-sm font-black text-slate-900 mb-2">No Transactions Yet</h3>
              <p className="text-[10px] font-bold text-slate-800 tracking-tighter opacity-60">Your transactions will appear here once connected</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div
      className="relative rounded-2xl h-full overflow-hidden flex flex-col w-full min-h-[400px] border border-slate-100 bg-white shadow-xl hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
    >


      {/* Content */}
      <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col w-full">
        <CardHeader className="flex-shrink-0 pb-3 pt-6 px-6">
          <div className="flex items-center justify-between w-full pr-4">
            <CardTitle className="text-slate-900 text-[18.5px] font-black tracking-tight mb-0">Recent Transactions</CardTitle>
            <div className="flex items-center gap-3 ml-auto">
              <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
                <SelectTrigger className="w-[180px] h-9 text-base border-gray-300 bg-white text-slate-700 font-medium">
                  <span className="truncate text-left">
                    {selectedAccountId === 'all'
                      ? 'All Accounts'
                      : (uniqueAccounts.find(a => a.id === selectedAccountId)?.name || 'All Accounts')}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Accounts</SelectItem>
                  {uniqueAccounts.map((acc) => (
                    <SelectItem key={acc.id} value={acc.id}>
                      <div className="flex flex-col items-start py-0.5">
                        <span className="font-medium text-[13px]">{acc.name}</span>
                        <span className="text-[10px] text-gray-500 leading-tight">{acc.institution}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={timeframe} onValueChange={setTimeframe}>
                <SelectTrigger className="w-[140px] h-9 text-sm border-gray-300 bg-white text-slate-700 font-medium">
                  <SelectValue placeholder="Select timeframe" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="week">This Week</SelectItem>
                  <SelectItem value="month">This Month</SelectItem>
                  <SelectItem value="year">This Year</SelectItem>
                  <SelectItem value="all">All Time</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex-1 overflow-hidden flex flex-col min-h-0 pt-0 pb-6 px-6">
          <style dangerouslySetInnerHTML={{
            __html: `
          .recent-transactions-scroll::-webkit-scrollbar {
            width: 10px;
            height: 10px;
          }
          .recent-transactions-scroll::-webkit-scrollbar-track {
            background: transparent;
            border-radius: 9999px;
            border: none;
          }
          .recent-transactions-scroll::-webkit-scrollbar-thumb {
            background: linear-gradient(180deg, #9ca3af 0%, #6b7280 100%);
            border-radius: 9999px;
            border: 2px solid #ffffff;
            transition: all 0.3s ease;
          }
          .recent-transactions-scroll::-webkit-scrollbar-thumb:hover {
            background: linear-gradient(180deg, #6b7280 0%, #4b5563 100%);
            border: 2px solid #e5e7eb;
            box-shadow: 0 2px 4px rgba(107, 114, 128, 0.3);
          }
          .recent-transactions-scroll::-webkit-scrollbar-thumb:active {
            background: linear-gradient(180deg, #4b5563 0%, #374151 100%);
          }
          .recent-transactions-scroll::-webkit-scrollbar-corner {
            background: #f9fafb;
          }
        `}} />
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col h-full">
            <div
              className="recent-transactions-scroll overflow-x-hidden overflow-y-auto flex-1 min-h-0 w-full"
              style={{
                maxHeight: '280px',
                scrollbarWidth: 'thin',
                scrollbarColor: '#9ca3af transparent',
                paddingRight: '0px'
              }}
            >
              <Table className="w-full">
                <TableHeader className="sticky top-0 z-10">
                  <TableRow className="bg-slate-100/50 border-b border-slate-200">
                    <TableHead className="text-[15px] font-black text-slate-500 tracking-tight py-2.5 px-3 whitespace-nowrap">Merchant</TableHead>
                    <TableHead className="text-[15px] font-black text-slate-500 tracking-tight py-2.5 px-2 whitespace-nowrap">Bank Name</TableHead>
                    <TableHead className="text-[15px] font-black text-slate-500 tracking-tight py-2.5 px-2 text-center whitespace-nowrap">Date</TableHead>
                    <TableHead className="text-[15px] font-black text-slate-500 tracking-tight py-2.5 px-2 text-right whitespace-nowrap">Amount</TableHead>
                    <TableHead className="text-[15px] font-black text-slate-500 tracking-tight py-2.5 pl-2 pr-10 text-right whitespace-nowrap">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentTransactions.map((transaction, index) => {
                    const txDate = new Date(transaction?.date || transaction?.createdAt);
                    const isValidDate = !isNaN(txDate.getTime());
                    const dateStr = isValidDate ? format(txDate, "dd MMM, yyyy") : '-';
                    const timeStr = isValidDate ? format(txDate, "hh:mm a") : '-';
                    const amount = getTransactionAmountAbs(transaction);
                    const isIncome = isCreditTransaction(transaction);

                    // Get merchant logo URL from transaction (Plaid sends it as merchantLogoUrl at root level)
                    const merchantLogoUrl = transaction?.merchantLogoUrl || null;

                    // Debug: Log first few transactions with full details
                    if (index < 3) {
                      const accId = transaction?.account_id || transaction?.accountId || transaction?.account?.account_id || transaction?.account?.id;
                      console.log(`🔍 RecentTransactions [LOG] - TX ${index}:`, {
                        id: transaction?.id,
                        desc: transaction?.description,
                        accId,
                        resolvedBank: getBankName(transaction),
                        txInstitution: transaction?.institutionName || transaction?.institution_name,
                        txBank: transaction?.bank_name,
                        lookupResult: accId ? accountLookupMap.get(accId) : 'N/A',
                        allKeys: Object.keys(transaction || {})
                      });
                    }

                    return (
                      <motion.tr
                        key={transaction.id || index}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2, delay: index * 0.05 }}
                        className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                      >
                        <TableCell className="font-semibold text-gray-900 py-2.5 px-3">
                          <div className="flex items-center gap-3">
                            {merchantLogoUrl ? (
                              <img
                                src={merchantLogoUrl}
                                alt={transaction?.merchant || transaction?.description || 'Merchant'}
                                className="w-8 h-8 rounded object-cover flex-shrink-0"
                                style={{
                                  minWidth: '32px',
                                  minHeight: '32px',
                                  display: 'block',
                                  visibility: 'visible'
                                }}
                                onError={(e) => {
                                  console.log('❌ Merchant logo failed to load:', merchantLogoUrl, 'Transaction ID:', transaction?.id);
                                  e.target.style.display = 'none';
                                }}
                                onLoad={() => {
                                  console.log('✅ Merchant logo loaded successfully:', merchantLogoUrl, 'Transaction ID:', transaction?.id);
                                }}
                              />
                            ) : (
                              // Default icon for all transactions without logos to maintain clean layout
                              <div className="w-8 h-8 rounded bg-gray-50 border border-gray-100 flex items-center justify-center flex-shrink-0">
                                <CreditCard className="w-4 h-4 text-gray-400" />
                              </div>
                            )}
                            <span className="text-[15px] leading-tight font-medium text-gray-900">
                              {formatTransactionName(transaction?.description || transaction?.merchant || transaction?.name)}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-gray-900 text-[14px] font-medium py-2.5 px-2 whitespace-nowrap">
                          {getBankName(transaction)}
                        </TableCell>
                        <TableCell className="text-gray-600 text-[15px] py-2.5 px-2 whitespace-nowrap text-center">
                          {dateStr}
                        </TableCell>
                        <TableCell className={`text-[15px] font-bold py-2.5 px-2 whitespace-nowrap text-right ${isIncome ? 'text-green-600' : 'text-red-600'}`}>
                          {isIncome ? '+' : '-'}${amount.toFixed(2)}
                        </TableCell>
                        <TableCell className="py-2.5 pl-2 pr-6 text-right">
                          <div className="scale-90 origin-right">
                            {getStatusBadge(transaction)}
                          </div>
                        </TableCell>
                      </motion.tr>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
