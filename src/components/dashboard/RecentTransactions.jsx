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

export default function RecentTransactions({ transactions }) {
  const [timeframe, setTimeframe] = useState('month');
  const { plaidAccounts } = useFinancialDataContext();

  // Create account lookup map to match transaction account_id with institution_name
  const accountLookupMap = useMemo(() => {
    const map = new Map();
    (plaidAccounts || []).forEach((account) => {
      const accountId = account.account_id || account.id;
      if (accountId) {
        map.set(accountId, {
          institution_name: account.institution_name || account.institutionName || account.name || null,
          account_name: account.name || account.account_name || account.official_name || null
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

  // Filter transactions based on selected timeframe
  const filteredTransactions = useMemo(() => {
    if (!transactions || transactions.length === 0) return [];
    
    const now = new Date();
    let startDate;
    
    if (timeframe === 'week') {
      startDate = new Date(now);
      startDate.setDate(now.getDate() - 7);
      startDate.setHours(0, 0, 0, 0);
    } else if (timeframe === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      startDate.setHours(0, 0, 0, 0);
    } else if (timeframe === 'year') {
      startDate = new Date(now.getFullYear(), 0, 1);
      startDate.setHours(0, 0, 0, 0);
    } else {
      return transactions;
    }
    
    return transactions.filter(tx => {
      const txDate = new Date(tx?.date || tx?.createdAt || tx?.transaction_date);
      return txDate >= startDate && txDate <= now;
    });
  }, [transactions, timeframe]);

  const recentTransactions = Array.isArray(filteredTransactions) ? filteredTransactions : [];

  if (!transactions || transactions.length === 0) {
    return (
      <Card className="border border-gray-200 shadow-sm h-full flex flex-col">
        <CardHeader className="flex-shrink-0">
          <CardTitle className="text-lg font-semibold text-gray-900">Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent className="flex-1 flex items-center justify-center">
          <div className="text-center py-12">
            <CreditCard className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-600 mb-2">No Transactions Yet</h3>
            <p className="text-gray-500">Your transactions will appear here once connected</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border border-gray-200 shadow-sm h-full flex flex-col">
      <CardHeader className="flex-shrink-0">
        <div className="flex items-center justify-between w-full">
          <CardTitle className="text-lg font-semibold text-gray-900">Recent Transactions</CardTitle>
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
        <style dangerouslySetInnerHTML={{__html: `
          .recent-transactions-scroll::-webkit-scrollbar {
            width: 12px;
            height: 12px;
          }
          .recent-transactions-scroll::-webkit-scrollbar-track {
            background: #f9fafb;
            border-radius: 10px;
            border: 1px solid #e5e7eb;
          }
          .recent-transactions-scroll::-webkit-scrollbar-thumb {
            background: linear-gradient(180deg, #9ca3af 0%, #6b7280 100%);
            border-radius: 10px;
            border: 2px solid #f9fafb;
            transition: all 0.3s ease;
          }
          .recent-transactions-scroll::-webkit-scrollbar-thumb:hover {
            background: linear-gradient(180deg, #6b7280 0%, #4b5563 100%);
            border: 2px solid #f3f4f6;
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
          className="recent-transactions-scroll overflow-x-auto overflow-y-auto flex-1 min-h-0"
          style={{
            maxHeight: '230px',
            scrollbarWidth: 'thin',
            scrollbarColor: '#9ca3af #f9fafb'
          }}
        >
          <Table>
            <TableHeader className="sticky top-0 z-10">
              <TableRow className="bg-gray-50 rounded-lg">
                <TableHead className="font-semibold text-gray-900 bg-gray-50 rounded-tl-lg py-3">Merchant</TableHead>
                <TableHead className="font-semibold text-gray-900 bg-gray-50 py-3">Bank Name</TableHead>
                <TableHead className="font-semibold text-gray-900 bg-gray-50 py-3">Date</TableHead>
                <TableHead className="font-semibold text-gray-900 bg-gray-50 py-3">Amount</TableHead>
                <TableHead className="font-semibold text-gray-900 bg-gray-50 rounded-tr-lg py-3">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentTransactions.map((transaction, index) => {
                const txDate = new Date(transaction?.date || transaction?.createdAt || transaction?.transaction_date);
                const isValidDate = !isNaN(txDate.getTime());
                const dateStr = isValidDate ? format(txDate, "dd MMM, yyyy") : '-';
                const timeStr = isValidDate ? format(txDate, "hh:mm a") : '-';
                const amount = Math.abs(Number(transaction?.amount || 0));
                const isIncome = (transaction?.type || '').toLowerCase().includes('income') || 
                                (transaction?.type || '').toLowerCase().includes('credit') ||
                                Number(transaction?.amount || 0) > 0;

                return (
                  <motion.tr
                    key={transaction.id || index}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: index * 0.05 }}
                    className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                  >
                    <TableCell className="font-medium text-gray-900">
                      {transaction?.description || transaction?.merchant || transaction?.name || 'Transaction'}
                    </TableCell>
                    <TableCell className="text-gray-600 text-sm">
                      {getBankName(transaction)}
                    </TableCell>
                    <TableCell className="text-gray-600 text-sm">
                      {dateStr}
                    </TableCell>
                    <TableCell className="font-semibold text-gray-900">
                      ${amount.toFixed(2)}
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
  );
}
