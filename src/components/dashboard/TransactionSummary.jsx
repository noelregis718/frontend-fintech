import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { FileText, Download } from 'lucide-react';
import { format } from 'date-fns';

export default function TransactionSummary({ transactions = [] }) {
  // Calculate summary statistics
  const summaryStats = useMemo(() => {
    if (!transactions || transactions.length === 0) {
      return {
        totalTransactions: 0,
        largestTransaction: 0,
        averageTransaction: 0,
        totalSpending: 0,
        firstTransactionDate: null,
        lastTransactionDate: null
      };
    }

    // Filter for spending transactions (expenses only)
    const expenses = transactions.filter(tx => {
      const amount = Math.abs(Number(tx.amount || 0));
      const type = (tx.type || tx.transaction_type || '').toLowerCase();
      
      // Determine if it's an expense
      const isExpense = 
        type.includes('expense') || 
        type.includes('debit') || 
        type.includes('payment') ||
        (!type.includes('income') && !type.includes('credit') && amount > 0);
      
      return isExpense && amount > 0;
    });

    const totalTransactions = expenses.length;
    
    // Calculate amounts
    const amounts = expenses.map(tx => Math.abs(Number(tx.amount || 0)));
    const totalSpending = amounts.reduce((sum, amount) => sum + amount, 0);
    const largestTransaction = amounts.length > 0 ? Math.max(...amounts) : 0;
    const averageTransaction = totalTransactions > 0 ? totalSpending / totalTransactions : 0;

    // Get transaction dates
    const dates = expenses
      .map(tx => {
        const dateStr = tx.date || tx.createdAt || tx.transaction_date || tx.posted_at || tx.created_at;
        if (!dateStr) return null;
        const date = new Date(dateStr);
        return isNaN(date.getTime()) ? null : date;
      })
      .filter(date => date !== null)
      .sort((a, b) => a - b);

    const firstTransactionDate = dates.length > 0 ? dates[0] : null;
    const lastTransactionDate = dates.length > 0 ? dates[dates.length - 1] : null;

    return {
      totalTransactions,
      largestTransaction,
      averageTransaction,
      totalSpending,
      firstTransactionDate,
      lastTransactionDate
    };
  }, [transactions]);

  // Download CSV function
  const handleDownloadCSV = () => {
    if (!transactions || transactions.length === 0) {
      alert('No transactions to download');
      return;
    }

    // Create CSV content
    const headers = ['Date', 'Merchant', 'Amount', 'Category', 'Account'];
    const csvRows = [headers.join(',')];

    transactions.forEach(tx => {
      const date = tx.date || tx.createdAt || tx.transaction_date || '';
      const merchant = (tx.merchant_name || tx.name || 'Unknown').replace(/,/g, ';');
      const amount = Math.abs(Number(tx.amount || 0)).toFixed(2);
      const category = (tx.category?.[0] || tx.personal_finance_category?.primary || 'Uncategorized').replace(/,/g, ';');
      const account = (tx.account_id || '').replace(/,/g, ';');
      
      csvRows.push([date, merchant, amount, category, account].join(','));
    });

    // Create and download file
    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transactions_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const summaryItems = [
    { label: 'Total transactions', value: summaryStats.totalTransactions },
    { label: 'Largest transaction', value: `$${summaryStats.largestTransaction.toFixed(2)}` },
    { label: 'Average transaction', value: `$${summaryStats.averageTransaction.toFixed(2)}` },
    { label: 'Total spending', value: `$${summaryStats.totalSpending.toFixed(2)}` },
    { 
      label: 'First transaction', 
      value: summaryStats.firstTransactionDate 
        ? format(summaryStats.firstTransactionDate, 'MMM d, yyyy') 
        : 'N/A'
    },
    { 
      label: 'Last transaction', 
      value: summaryStats.lastTransactionDate 
        ? format(summaryStats.lastTransactionDate, 'MMM d, yyyy') 
        : 'N/A'
    }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4 }}
      className="h-full"
    >
      <Card className="border border-gray-200 shadow-sm h-full overflow-hidden flex flex-col">
        <CardHeader className="pb-3 pt-4 px-4 flex-shrink-0">
          <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-purple-600" />
            Summary
          </CardTitle>
        </CardHeader>
        
        <CardContent className="pt-2 pb-4 px-4 flex-1 overflow-hidden flex flex-col min-h-0">
          {/* Summary Items */}
          <div className="space-y-3 flex-1 overflow-y-auto min-h-0">
            {summaryItems.map((item, index) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                className="flex items-center justify-between py-1.5 border-b border-gray-100 last:border-0"
              >
                <p className="text-sm text-gray-600 font-medium">
                  {item.label}
                </p>
                <p className="text-base font-semibold text-gray-900">
                  {item.value}
                </p>
              </motion.div>
            ))}
          </div>

          {/* Download CSV Button */}
          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.4 }}
            onClick={handleDownloadCSV}
            disabled={summaryStats.totalTransactions === 0}
            className="mt-4 w-full flex items-center justify-center gap-2 py-2 px-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs font-medium rounded-lg hover:from-purple-700 hover:to-indigo-700 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Download CSV
          </motion.button>
        </CardContent>
      </Card>
    </motion.div>
  );
}

