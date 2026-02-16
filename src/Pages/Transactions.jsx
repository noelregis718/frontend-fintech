import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import Pagination from '../components/common/Pagination';
import SkeletonList from '../components/common/SkeletonList';
import { FixedSizeList as List } from 'react-window';
import { Badge } from '../components/ui/badge';
import { Checkbox } from '../components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { CreditCard, ArrowUpRight, ArrowDownRight, Filter, Scissors, Search, Building2, Landmark, Wallet } from 'lucide-react';
import { format } from 'date-fns';
import { TransactionService } from '../services/api/transactionService';
import { Input } from '../components/ui/input';
import { useDebounce } from '../hooks/useDebounce';
import { useTransactions } from '../hooks/useTransactions';
import { useDataRefresh } from '../hooks/useDataRefresh';
import SplitTransactionModal from '../components/modals/SplitTransactionModal';
import AdvancedSearchModal from '../components/transactions/AdvancedSearchModal';
import SearchResults from '../components/transactions/SearchResults';
import { useAdvancedSearch } from '../hooks/useAdvancedSearch';
import { toast } from 'react-hot-toast';
import { getCategoryColor, formatCategoryName } from '../utils/categoryUtils';
import PageWrapper from '../components/layout/PageWrapper';

export default function TransactionsPage() {
  // Read URL search params (e.g. ?accountType=credit from Bills page link)
  const [searchParams] = useSearchParams();
  const initialAccountType = searchParams.get('accountType') || '';

  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState(new Set());
  const allSelected = selectedIds.size > 0 && selectedIds.size === transactions.length;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(transactions.map(t => t.id)));
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const bulkMarkTaxDeductible = async (value) => {
    if (selectedIds.size === 0) {
      toast('Select at least one transaction');
      return;
    }
    const ids = Array.from(selectedIds);
    try {
      const payload = {
        operations: [
          {
            type: 'tax_deductible',
            transactionIds: ids,
            data: { taxDeductible: !!value }
          }
        ]
      };
      const res = await TransactionService.bulkUpdateTransactions(payload);
      const data = res?.data?.data || res?.data;
      toast.success(data?.message || `Updated ${ids.length} transactions`);
      setSelectedIds(new Set());
      await refetch();
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Bulk update failed');
    }
  };
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 400);
  const [accountTypeFilter, setAccountTypeFilter] = useState(initialAccountType);

  // Split transaction modal state
  const [showSplitModal, setShowSplitModal] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [splitLoading, setSplitLoading] = useState(false);

  // Advanced search state
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const {
    searchResults,
    searchLoading,
    searchError,
    performSearch,
    clearResults,
    loadMore
  } = useAdvancedSearch();

  // Use the hook instead of Redux
  const {
    transactions,
    loading,
    error,
    updateFilters,
    updateTransaction,
    splitTransaction,
    refetch
  } = useTransactions({
    search: debounced,
    accountType: accountTypeFilter || undefined,
    limit: 50
  });

  React.useEffect(() => {
    updateFilters({ search: debounced, accountType: accountTypeFilter || undefined });
  }, [debounced, accountTypeFilter, updateFilters]);

  // Debug logging
  React.useEffect(() => {
    console.log('🔍 Transactions Page - Current state:', {
      transactions: transactions,
      loading: loading,
      error: error,
      count: transactions.length
    });
  }, [transactions, loading, error]);

  // Subscribe to automatic data refresh (every 15 minutes or on token refresh)
  useDataRefresh(() => {
    console.log('🔄 Transactions: Auto-refreshing transactions data...');
    refetch && refetch().catch(error => {
      console.error('❌ Transactions: Error during auto-refresh:', error);
    });
  }, [refetch]);

  const handleDeductibleChange = async (tx, checked) => {
    try {
      // Use the hook method instead of direct service call
      await updateTransaction(tx.id, { taxDeductible: checked });
    } catch (error) {
      console.error('Error updating transaction:', error);
    }
  };

  const handleSplitTransaction = (transaction) => {
    setSelectedTransaction(transaction);
    setShowSplitModal(true);
  };

  const handleSplitSubmit = async (transactionId, splitData) => {
    setSplitLoading(true);
    try {
      console.log('🔄 Splitting transaction:', transactionId, splitData);
      await splitTransaction(transactionId, splitData);
      toast.success('Transaction split successfully');
      setShowSplitModal(false);
      setSelectedTransaction(null);
    } catch (error) {
      console.error('Error splitting transaction:', error);
      toast.error('Failed to split transaction. Please try again.');
    } finally {
      setSplitLoading(false);
    }
  };

  const handleCloseSplitModal = () => {
    setShowSplitModal(false);
    setSelectedTransaction(null);
  };

  // Advanced search handlers
  const handleAdvancedSearch = async (searchCriteria) => {
    try {
      await performSearch(searchCriteria);
      setShowAdvancedSearch(false);
      setShowSearchResults(true);
    } catch (error) {
      console.error('Advanced search failed:', error);
    }
  };

  const handleCloseAdvancedSearch = () => {
    setShowAdvancedSearch(false);
  };

  const handleClearSearch = () => {
    clearResults();
    setShowSearchResults(false);
  };

  const handleLoadMore = async () => {
    if (searchResults?.searchParams) {
      await loadMore(searchResults.searchParams);
    }
  };

  // Show error state
  if (error) {
    return (
      <PageWrapper contentClassName="space-y-8">
        <div className="flex flex-col items-center justify-center h-64 text-center">
          <div className="text-red-500 mb-4">
            <CreditCard className="w-12 h-12" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Unable to Load Transactions</h2>
          <p className="text-gray-600 mb-4">Failed to connect to the transactions API.</p>
          <Button onClick={refetch} variant="outline">
            Retry Connection
          </Button>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper contentClassName="space-y-8">
      <div className="flex items-end justify-between gap-4 w-full">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Transactions</h1>
          <p className="text-gray-600 mt-1">A complete history of your financial activity from backend API. Showing {transactions.length} transactions.</p>
        </div>
        <div className="w-64">
          <Input placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {/* Account Type Filter Tabs */}
      <div className="flex items-center gap-2">
        {[
          { value: '', label: 'All Accounts', icon: Wallet },
          { value: 'depository', label: 'Checking / Savings', icon: Landmark },
          { value: 'credit', label: 'Credit Cards', icon: CreditCard },
        ].map(tab => (
          <Button
            key={tab.value}
            variant={accountTypeFilter === tab.value ? 'default' : 'outline'}
            size="sm"
            onClick={() => setAccountTypeFilter(tab.value)}
            className={`flex items-center gap-1.5 ${accountTypeFilter === tab.value ? 'bg-blue-600 text-white hover:bg-blue-700' : ''}`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </Button>
        ))}
        {accountTypeFilter && (
          <span className="text-sm text-gray-500 ml-2">
            Filtering: <span className="font-medium">{accountTypeFilter === 'credit' ? 'Credit Card' : 'Bank Account'}</span> transactions
          </span>
        )}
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
              <p><strong>Transaction Count:</strong> {transactions.length}</p>
              <p><strong>Raw Data:</strong></p>
              <pre className="bg-yellow-100 p-2 rounded text-xs overflow-auto max-h-32">
                {JSON.stringify(transactions, null, 2)}
              </pre>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="bg-white shadow-sm border-0">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>All Transactions ({transactions.length})</CardTitle>
            <div className="flex items-center gap-2">
              {selectedIds.size > 0 && (
                <>
                  <Button variant="outline" onClick={() => bulkMarkTaxDeductible(true)}>
                    Mark Deductible ({selectedIds.size})
                  </Button>
                  <Button variant="outline" onClick={() => bulkMarkTaxDeductible(false)}>
                    Unmark Deductible
                  </Button>
                </>
              )}
              <Button
                variant="outline"
                onClick={() => setShowAdvancedSearch(true)}
                className="flex items-center gap-2"
              >
                <Search className="w-4 h-4" />
                Advanced Search
              </Button>
              {showSearchResults && (
                <Button
                  variant="outline"
                  onClick={handleClearSearch}
                  className="text-red-600 hover:text-red-700"
                >
                  Clear Search
                </Button>
              )}
              <Button variant="outline" onClick={refetch}>
                <Filter className="w-4 h-4 mr-2" /> Refresh
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {loading ? (
            <SkeletonList rows={8} />
          ) : transactions.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">No transactions found.</p>
            </div>
          ) : (
            <div className="min-w-full">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-8 text-center">
                      <Checkbox checked={allSelected} onCheckedChange={toggleSelectAll} />
                    </TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Bank Account</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-center">Tax Deductible</TableHead>
                    <TableHead className="text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <List height={400} itemCount={transactions.length} itemSize={72} width={'100%'}>
                    {({ index, style }) => {
                      const tx = transactions[index];
                      return (
                        <TableRow key={tx.id} style={style}>
                          <TableCell className="text-center">
                            <Checkbox checked={selectedIds.has(tx.id)} onCheckedChange={() => toggleSelectOne(tx.id)} />
                          </TableCell>
                          <TableCell>{format(new Date(tx.date), 'MMM d, yyyy')}</TableCell>
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2">
                              <span>{tx.description}</span>
                              {tx.isSplit && (
                                <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700">
                                  Split
                                </Badge>
                              )}
                              {tx.isRefund && (
                                <Badge variant="outline" className="text-xs bg-orange-50 text-orange-700">
                                  Refund
                                </Badge>
                              )}
                              {tx.incomeType && tx.type === 'credit' && (
                                <Badge variant="outline" className="text-xs bg-green-50 text-green-700">
                                  {tx.incomeType.replace(/_/g, ' ')}
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className={`${getCategoryColor(tx.category)} capitalize`}>
                              {formatCategoryName(tx.category)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {(tx.institutionName || tx.accountName) ? (
                              <div className="flex flex-col gap-0.5">
                                {tx.institutionName && (
                                  <div className="flex items-center gap-1.5 text-xs text-gray-700">
                                    <Building2 className="w-3 h-3 text-gray-500" />
                                    <span className="font-medium">{tx.institutionName}</span>
                                  </div>
                                )}
                                {tx.accountName && (
                                  <div className="text-xs text-gray-500 ml-4">
                                    {tx.accountName}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-gray-400">—</span>
                            )}
                          </TableCell>
                          <TableCell className={`text-right font-semibold ${(tx.type === 'credit') ? 'text-green-600' : 'text-gray-800'}`}>
                            {(tx.type === 'credit') ? '+' : '-'}${typeof tx.amount === 'number' ? tx.amount.toFixed(2) : parseFloat(tx.amount || 0).toFixed(2)}
                          </TableCell>
                          <TableCell className="text-center">
                            <Checkbox
                              checked={tx.tax_deductible || false}
                              onCheckedChange={(checked) => handleDeductibleChange(tx, checked)}
                            />
                          </TableCell>
                          <TableCell className="text-center">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleSplitTransaction(tx)}
                              disabled={tx.isSplit || tx.parentTransactionId}
                              className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                            >
                              <Scissors className="w-4 h-4 mr-1" />
                              Split
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    }}
                  </List>
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Search Results */}
      {showSearchResults && (
        <div className="mt-6">
          <SearchResults
            searchResults={searchResults}
            loading={searchLoading}
            error={searchError}
            onLoadMore={handleLoadMore}
            hasMore={searchResults?.pagination?.hasMore}
          />
        </div>
      )}

      {/* Advanced Search Modal */}
      <AdvancedSearchModal
        isOpen={showAdvancedSearch}
        onClose={handleCloseAdvancedSearch}
        onSearch={handleAdvancedSearch}
        loading={searchLoading}
      />

      {/* Split Transaction Modal */}
      <SplitTransactionModal
        isOpen={showSplitModal}
        onClose={handleCloseSplitModal}
        transaction={selectedTransaction}
        onSplit={handleSplitSubmit}
        loading={splitLoading}
      />
    </PageWrapper>
  );
}
