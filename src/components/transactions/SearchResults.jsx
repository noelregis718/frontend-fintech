import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import {
  DollarSign,
  Calendar,
  Building,
  Building2,
  Tag,
  TrendingUp,
  TrendingDown,
  Loader2,
  AlertCircle,
  Search,
  Filter
} from 'lucide-react';
import { format } from 'date-fns';
import { getCategoryColor, formatCategoryName } from '@/utils/categoryUtils';

export default function SearchResults({
  searchResults,
  loading,
  error,
  onLoadMore,
  hasMore = false
}) {
  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin mr-2" />
          <span>Searching transactions...</span>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <AlertCircle className="w-6 h-6 text-red-500 mr-2" />
          <span className="text-red-600">Search failed. Please try again.</span>
        </CardContent>
      </Card>
    );
  }

  if (!searchResults) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Search className="w-6 h-6 text-gray-400 mr-2" />
          <span className="text-gray-500">Enter search criteria to find transactions</span>
        </CardContent>
      </Card>
    );
  }

  const { transactions = [], pagination = {}, searchStats = {}, searchParams = {} } = searchResults;

  if (transactions.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-8">
          <Search className="w-12 h-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-semibold text-gray-700 mb-2">No transactions found</h3>
          <p className="text-gray-500 text-center">
            No transactions match your search criteria. Try adjusting your filters.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search Stats */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Search Results
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {searchStats.totalResults || 0}
              </div>
              <div className="text-sm text-gray-600">Total Results</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                ${(searchStats.totalAmount || 0).toLocaleString()}
              </div>
              <div className="text-sm text-gray-600">Total Amount</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {searchStats.categories?.length || 0}
              </div>
              <div className="text-sm text-gray-600">Categories</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                {searchStats.merchants?.length || 0}
              </div>
              <div className="text-sm text-gray-600">Merchants</div>
            </div>
          </div>

          {/* Date Range */}
          {searchStats.dateRange && (
            <div className="mt-4 p-3 bg-gray-50 rounded-lg">
              <div className="text-sm text-gray-600 mb-1">Date Range</div>
              <div className="text-sm">
                {searchStats.dateRange.earliest ?
                  format(new Date(searchStats.dateRange.earliest), 'MMM d, yyyy') : 'N/A'
                } - {searchStats.dateRange.latest ?
                  format(new Date(searchStats.dateRange.latest), 'MMM d, yyyy') : 'N/A'
                }
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Search Parameters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Search Parameters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {searchParams.query && (
              <Badge variant="outline">Query: {searchParams.query}</Badge>
            )}
            {searchParams.category && (
              <Badge variant="outline">Category: {searchParams.category}</Badge>
            )}
            {searchParams.minAmount && (
              <Badge variant="outline">Min: ${searchParams.minAmount}</Badge>
            )}
            {searchParams.merchants?.length > 0 && (
              <Badge variant="outline">Merchants: {searchParams.merchants.join(', ')}</Badge>
            )}
            {searchParams.tags?.length > 0 && (
              <Badge variant="outline">Tags: {searchParams.tags.join(', ')}</Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Transactions List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Transactions ({transactions.length})</span>
            {pagination.hasMore && (
              <Button
                onClick={onLoadMore}
                variant="outline"
                size="sm"
              >
                Load More
              </Button>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {transactions.map((transaction) => {
              const amount = parseFloat(transaction.amount) || 0;
              const isCredit = transaction.type === 'credit' || transaction.type === 'income';

              return (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h4 className="font-semibold text-gray-900">
                        {transaction.description}
                      </h4>
                      {transaction.isSplit && (
                        <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700">
                          Split
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        <span>{format(new Date(transaction.date), 'MMM d, yyyy')}</span>
                      </div>

                      {transaction.merchant && (
                        <div className="flex items-center gap-1">
                          <Building className="w-4 h-4" />
                          <span>{transaction.merchant}</span>
                        </div>
                      )}

                      {transaction.category && (
                        <Badge
                          variant="secondary"
                          className={`text-xs ${getCategoryColor(transaction.category)}`}
                        >
                          {formatCategoryName(transaction.category)}
                        </Badge>
                      )}

                      {transaction.tags?.length > 0 && (
                        <div className="flex items-center gap-1">
                          <Tag className="w-4 h-4" />
                          <span>{transaction.tags.join(', ')}</span>
                        </div>
                      )}

                      {(transaction.institution_name || transaction.account_name) && (
                        <div className="flex items-center gap-1">
                          <Building2 className="w-4 h-4 text-blue-600" />
                          <span className="font-medium text-blue-700">
                            {transaction.institution_name || transaction.account_name}
                            {transaction.institution_name && transaction.account_name && ` • ${transaction.account_name}`}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className={`flex items-center gap-1 text-lg font-semibold ${isCredit ? 'text-green-600' : 'text-red-600'
                      }`}>
                      {isCredit ? (
                        <TrendingUp className="w-4 h-4" />
                      ) : (
                        <TrendingDown className="w-4 h-4" />
                      )}
                      <span>
                        {isCredit ? '+' : '-'}${amount.toFixed(2)}
                      </span>
                    </div>

                    {transaction.taxDeductible && (
                      <Badge variant="outline" className="text-xs bg-green-50 text-green-700">
                        Tax Deductible
                      </Badge>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination Info */}
          {pagination && (
            <div className="mt-4 pt-4 border-t border-gray-200 text-sm text-gray-600 text-center">
              Showing {transactions.length} of {pagination.total || 0} results
              {pagination.hasMore && (
                <span className="ml-2 text-blue-600">• More results available</span>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
