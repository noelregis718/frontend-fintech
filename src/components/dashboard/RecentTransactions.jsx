import React, { useMemo, useState } from 'react';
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

export default function RecentTransactions({ transactions }) {
  const [timeframe, setTimeframe] = useState('month');
  const { plaidAccounts } = useFinancialDataContext();

  // Create account lookup map to match transaction accountId with institutionName
  const accountLookupMap = useMemo(() => {
    const map = new Map();
    (plaidAccounts || []).forEach((account) => {
      const accountId = account.accountId || account.id;
      if (accountId) {
        map.set(accountId, {
          institutionName: account.institutionName || account.name || null,
          accountName: account.name || account.officialName || null
        });
      }
    });
    return map;
  }, [plaidAccounts]);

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
    // First try to get institution_name from transaction itself
    if (transaction?.institution_name) {
      return transaction.institution_name;
    }

    // Try to get from account lookup map using account_id
    const accountId = transaction?.account_id || transaction?.accountId || transaction?.account?.account_id || transaction?.account?.id;
    if (accountId) {
      const accountInfo = accountLookupMap.get(accountId);
      if (accountInfo?.institution_name) {
        return accountInfo.institution_name;
      }
    }

    // Fallback to other possible fields
    return transaction?.bank_name ||
      transaction?.account?.institution_name ||
      transaction?.account?.name ||
      transaction?.account_name ||
      'Bank Account';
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
      return txDate >= startDate && txDate <= now;
    }).sort((a, b) => {
      // Sort by date descending (most recent first)
      const dateA = new Date(a?.date || a?.createdAt);
      const dateB = new Date(b?.date || b?.createdAt);
      return dateB - dateA;
    });
  }, [transactions, timeframe]);

  const recentTransactions = Array.isArray(filteredTransactions) ? filteredTransactions : [];

  if (!transactions || transactions.length === 0) {
    return (
      <div
        className="rounded-[24px] relative overflow-hidden h-full flex flex-col"
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.5)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          border: '1px solid rgba(255, 255, 255, 0.3)',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
        }}
      >
        {/* Shiny effect overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

        {/* Content */}
        <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col">
          <CardHeader className="flex-shrink-0">
            <CardTitle className="text-gray-600 text-sm font-medium">Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex items-center justify-center">
            <div className="text-center py-12">
              <CreditCard className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-sm font-semibold text-gray-600 mb-2">No Transactions Yet</h3>
              <p className="text-gray-500">Your transactions will appear here once connected</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div
      className="rounded-[24px] relative overflow-hidden h-full flex flex-col"
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        border: '1px solid rgba(255, 255, 255, 0.3)',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
      }}
    >
      {/* Shiny effect overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

      {/* Content */}
      <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col">
        <CardHeader className="flex-shrink-0">
          <div className="flex items-center justify-between w-full">
            <CardTitle className="text-gray-600 text-sm font-medium">Recent Transactions</CardTitle>
            <div className="ml-auto">
              <Select value={timeframe} onValueChange={setTimeframe}>
                <SelectTrigger className="w-[140px] h-9 text-sm border-gray-300">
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
        <CardContent className="flex-1 overflow-hidden flex flex-col min-h-0">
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
          <div
            className="recent-transactions-scroll overflow-x-hidden overflow-y-auto flex-1 min-h-0 w-full"
            style={{
              maxHeight: '230px',
              scrollbarWidth: 'thin',
              scrollbarColor: '#9ca3af transparent',
              // Let the scrollbar sit in the right padding so content width stays constant
              marginRight: '-12px',
              paddingRight: '12px'
            }}
          >
            <Table>
              <TableHeader className="sticky top-0 z-10">
                <TableRow className="bg-gray-50 rounded-lg">
                  <TableHead className="text-sm font-semibold text-gray-900 bg-gray-50 rounded-tl-lg py-3">Merchant</TableHead>
                  <TableHead className="text-sm font-semibold text-gray-900 bg-gray-50 py-3">Bank Name</TableHead>
                  <TableHead className="text-sm font-semibold text-gray-900 bg-gray-50 py-3">Date</TableHead>
                  <TableHead className="text-sm font-semibold text-gray-900 bg-gray-50 py-3">Amount</TableHead>
                  <TableHead className="text-sm font-semibold text-gray-900 bg-gray-50 rounded-tr-lg py-3">Status</TableHead>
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

                  // Debug: Log first few transactions to verify merchantLogoUrl is present
                  if (index < 3) {
                    console.log(`🔍 RecentTransactions - Transaction ${index}:`, {
                      id: transaction?.id,
                      description: transaction?.description,
                      merchant: transaction?.merchant,
                      merchantLogoUrl: transaction?.merchantLogoUrl,
                      hasLogo: !!transaction?.merchantLogoUrl,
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
                      <TableCell className="font-medium text-gray-900">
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
                            // Temporary debug: Show indicator when logo URL is missing
                            index < 3 && (
                              <div className="w-8 h-8 rounded bg-red-100 border border-red-300 flex items-center justify-center flex-shrink-0" title="No logo URL">
                                <span className="text-xs text-red-600">!</span>
                              </div>
                            )
                          )}
                          <span>{transaction?.description || transaction?.merchant || transaction?.name || 'Transaction'}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-gray-600 text-sm">
                        {getBankName(transaction)}
                      </TableCell>
                      <TableCell className="text-gray-600 text-sm">
                        {dateStr}
                      </TableCell>
                      <TableCell className={`text-sm font-bold ${isIncome ? 'text-green-600' : 'text-red-600'}`}>
                        {isIncome ? '+' : '-'}${amount.toFixed(2)}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(transaction)}
                      </TableCell>
                    </motion.tr>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
