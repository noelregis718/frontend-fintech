import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";

import HeroSection from "../components/dashboard/HeroSection";
import AIInsights from "../components/dashboard/AIInsights";
 
import SmartNudges from "../components/dashboard/SmartNudges";
import AuthTest from "../components/dashboard/AuthTest";
import DebugDashboard from "../components/dashboard/DebugDashboard";
import RateLimitIndicator from "../components/common/RateLimitIndicator";
import AdvancedSearchModal from "../components/transactions/AdvancedSearchModal";
import SearchResults from "../components/transactions/SearchResults";
import { useAdvancedSearch } from "../hooks/useAdvancedSearch";
import FloatingChatButton from "../components/chat/FloatingChatButton";

import { useAuth } from "../services/auth/AuthContext";
import { useFinancialDataContext } from "../contexts/FinancialDataContext";

export default function Dashboard() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  console.log('🔄 Dashboard: Component rendered, isAuthenticated:', isAuthenticated, 'authLoading:', authLoading);

  // Use centralized financial data context
  const {
    plaidAccounts,
    plaidTotalBalance,
    plaidDerivedData,
    plaidLoading,
    plaidError,
    transactions: realTransactions,
    transactionsLoading,
    transactionsError,
    refetchPlaid,
    refetchTransactions,
    refetchAll
  } = useFinancialDataContext();

  console.log('🔄 Dashboard: Financial data from context:', {
    accounts: plaidAccounts?.length || 0,
    totalBalance: plaidTotalBalance || 0,
    transactionsCount: realTransactions?.length || 0,
    plaidLoading,
    transactionsLoading,
    plaidError,
    transactionsError
  });

  const isLoading = authLoading || plaidLoading || transactionsLoading;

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

  return (
    <div className="min-h-screen p-4 space-y-4 bg-slate-50 overflow-x-hidden">
      <div className="max-w-7xl mx-auto space-y-6">


        {/* Rate Limit Indicator */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.05 }}
          className="flex justify-end items-center"
        >
          <RateLimitIndicator showDetails={false} />
        </motion.div>




        
        {/* Hero Section with real Plaid data - same pattern as Transactions */}
        <HeroSection 
          user={user} 
          plaidAccounts={plaidAccounts || []}
          plaidTotalBalance={plaidTotalBalance || 0}
          plaidDerivedData={plaidDerivedData || {}}
          loading={plaidLoading}
          error={plaidError}
        />


        <div className="space-y-4">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <div className="grid lg:grid-cols-3 gap-3">
              <div className="lg:col-span-2">
                <AIInsights 
                  transactions={realTransactions || []} 
                  analytics={{
                    totalTransactions: realTransactions?.length || 0,
                    totalIncome: realTransactions?.filter(tx => (tx.type || '').toLowerCase().includes('income') || (tx.type || '').toLowerCase().includes('credit')).reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0) || 0,
                    totalExpenses: realTransactions?.filter(tx => !(tx.type || '').toLowerCase().includes('income') && !(tx.type || '').toLowerCase().includes('credit')).reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0) || 0
                  }} 
                />
              </div>
              <div className="lg:col-span-1">
                <SmartNudges 
                  onAdvancedSearch={() => setShowAdvancedSearch(true)} 
                  transactions={realTransactions || []}
                  loading={transactionsLoading}
                  error={transactionsError}
                />
              </div>
            </div>
          </motion.div>
          

        </div>
      </div>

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

      {/* Floating AI Chat */}
      <FloatingChatButton />
    </div>
  );
}
