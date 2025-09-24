import { useState, useCallback } from 'react';
import { TransactionService } from '../services/api/transactionService';
import { toast } from 'react-hot-toast';

export function useAdvancedSearch() {
  const [searchResults, setSearchResults] = useState(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(null);

  const performSearch = useCallback(async (searchCriteria) => {
    setSearchLoading(true);
    setSearchError(null);

    try {
      console.log('🔄 useAdvancedSearch: Performing search with criteria:', searchCriteria);
      
      const response = await TransactionService.advancedSearch(searchCriteria);
      const data = response?.data?.data || response?.data;
      
      console.log('✅ useAdvancedSearch: Search completed:', data);
      
      setSearchResults(data);
      
      // Show success message with results count
      const resultCount = data?.transactions?.length || 0;
      const totalResults = data?.searchStats?.totalResults || 0;
      
      if (resultCount > 0) {
        toast.success(`Found ${resultCount} transactions (${totalResults} total matches)`);
      } else {
        // Some setups of react-hot-toast don't expose toast.info; use a neutral toast
        toast('No transactions found matching your criteria');
      }
      
      return data;
    } catch (error) {
      console.error('❌ useAdvancedSearch: Search failed:', error);
      setSearchError(error);
      toast.error('Search failed. Please try again.');
      throw error;
    } finally {
      setSearchLoading(false);
    }
  }, []);

  const clearResults = useCallback(() => {
    setSearchResults(null);
    setSearchError(null);
  }, []);

  const loadMore = useCallback(async (searchCriteria) => {
    if (!searchResults?.pagination?.hasMore) {
      return;
    }

    const nextOffset = searchResults.pagination.offset + searchResults.pagination.limit;
    const newCriteria = {
      ...searchCriteria,
      offset: nextOffset
    };

    try {
      const response = await TransactionService.advancedSearch(newCriteria);
      const data = response?.data?.data || response?.data;
      
      if (data?.transactions) {
        setSearchResults(prev => ({
          ...data,
          transactions: [...(prev?.transactions || []), ...data.transactions]
        }));
      }
    } catch (error) {
      console.error('❌ useAdvancedSearch: Load more failed:', error);
      toast.error('Failed to load more results');
    }
  }, [searchResults]);

  return {
    searchResults,
    searchLoading,
    searchError,
    performSearch,
    clearResults,
    loadMore
  };
}
