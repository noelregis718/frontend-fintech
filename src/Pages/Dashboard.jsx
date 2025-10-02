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
import { useDashboardPlaid } from "../hooks/useDashboardPlaid";

export default function Dashboard() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  console.log('🔄 Dashboard: Component rendered, isAuthenticated:', isAuthenticated, 'authLoading:', authLoading);

  // Use the same pattern as Transactions tab
  const {
    plaidAccounts,
    plaidTotalBalance,
    plaidDerivedData,
    loading: plaidLoading,
    error: plaidError,
    refetch: refetchPlaid
  } = useDashboardPlaid();

  console.log('🔄 Dashboard: Plaid data from hook:', {
    accounts: plaidAccounts?.length || 0,
    totalBalance: plaidTotalBalance || 0,
    loading: plaidLoading,
    error: plaidError,
    plaidAccounts,
    plaidDerivedData
  });

  const isLoading = authLoading || plaidLoading;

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
                <AIInsights transactions={[]} analytics={{}} />
              </div>
              <div className="lg:col-span-1">
                <SmartNudges onAdvancedSearch={() => setShowAdvancedSearch(true)} />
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
