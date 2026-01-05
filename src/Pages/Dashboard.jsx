import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";

// New dashboard components
import DashboardGreeting from "../components/dashboard/DashboardGreeting";
import SummaryBoxes from "../components/dashboard/SummaryBoxes";
import TransactionsOverviewGraph from "../components/dashboard/TransactionsOverviewGraph";
import Budget from "../components/dashboard/Budget";
import RecentTransactions from "../components/dashboard/RecentTransactions";
import SavingGoalsOverview from "../components/dashboard/SavingGoalsOverview";

// Keep these for future use (calendar, split, goals) - not imported in main view
// import AIInsights from "../components/dashboard/AIInsights";
// import SmartNudges from "../components/dashboard/SmartNudges";

import RateLimitIndicator from "../components/common/RateLimitIndicator";
import AdvancedSearchModal from "../components/transactions/AdvancedSearchModal";
import SearchResults from "../components/transactions/SearchResults";
import { useAdvancedSearch } from "../hooks/useAdvancedSearch";
import PageWrapper from "../components/layout/PageWrapper";

import { useAuth } from "../services/auth/AuthContext";
import { useFinancialDataContext } from "../contexts/FinancialDataContext";
import { useDataRefresh } from "../hooks/useDataRefresh";

export default function Dashboard() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [timePeriod, setTimePeriod] = useState('month');

  console.log('🔄 Dashboard: Component rendered, isAuthenticated:', isAuthenticated, 'authLoading:', authLoading);

  // Use centralized financial data context
  const {
    plaidAccounts,
    plaidTotalBalance,
    plaidDerivedData,
    plaidLoading,
    plaidError,
    plaidItems,
    plaidItemsLoading,
    plaidItemsError,
    transactions: realTransactions,
    transactionsLoading,
    transactionsError,
    refetchPlaid,
    refetchPlaidItems,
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

  // Subscribe to automatic data refresh (every 15 minutes or on token refresh)
  useDataRefresh(() => {
    if (isAuthenticated) {
      console.log('🔄 Dashboard: Auto-refreshing financial data...');
      refetchAll && refetchAll().catch(error => {
        console.error('❌ Dashboard: Error during auto-refresh:', error);
      });
    }
  }, [isAuthenticated, refetchAll]);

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
    <PageWrapper wrapperClassName="overflow-hidden" contentClassName="space-y-6">
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-0"
      >
        <div className="flex items-start justify-between w-full mb-0">
          <DashboardGreeting 
            user={user}
            timePeriod={timePeriod}
            onTimePeriodChange={setTimePeriod}
          />
          <div className="flex items-center gap-4">
            {/* Time Period Selector */}
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg p-1 shadow-sm"
            >
              {['week', 'month', 'year'].map((period) => (
                <button
                  key={period}
                  onClick={() => setTimePeriod(period)}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-all capitalize ${
                    timePeriod === period
                      ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-sm'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {period}
                </button>
              ))}
            </motion.div>
            {/* Rate Limit Indicator */}
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.05 }}
              className="flex justify-end items-center"
            >
              <RateLimitIndicator showDetails={false} />
            </motion.div>
          </div>
        </div>
      </motion.div>

      {/* Dashboard Page Content Container */}
      <div 
        className="rounded-[24px] border border-gray-200 p-6 shadow-sm"
        style={{
          backgroundColor: 'rgba(107, 114, 128, 0.05)' // Grey with 5% opacity
        }}
      >
        <div className="w-full space-y-6 text-[13px] leading-5 h-full flex flex-col">
          {/* Four Summary Boxes */}
          <SummaryBoxes
            plaidTotalBalance={plaidTotalBalance || 0}
            transactions={realTransactions || []}
            plaidDerivedData={plaidDerivedData || {}}
            timePeriod={timePeriod}
          />

          {/* Main Content Grid: Graph + Summary */}
          <div className="grid lg:grid-cols-3 gap-6 items-stretch">
            {/* Transactions Overview Graph - Takes 2 columns */}
            <div className="lg:col-span-2 h-full min-h-[400px]">
              <TransactionsOverviewGraph
                transactions={realTransactions || []}
                timePeriod={timePeriod}
              />
            </div>

            {/* Budget - Takes 1 column, same height as Transactions Overview */}
            <div className="lg:col-span-1 flex">
              <div className="w-full">
                <Budget
                  transactions={realTransactions || []}
                />
              </div>
            </div>
          </div>

          {/* Recent Transactions and Saving Goals Section - Matching sizes above */}
          <div className="mt-6 grid lg:grid-cols-3 gap-6 items-stretch">
            {/* Recent Transactions - Takes 2 columns, same size as Transactions Overview */}
            <div className="lg:col-span-2 flex">
              <RecentTransactions transactions={realTransactions || []} />
            </div>

            {/* Saving Goals - Takes 1 column, same size as Budget */}
            <div className="lg:col-span-1 flex">
              <div className="w-full">
                <SavingGoalsOverview />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search Results */}
      {showSearchResults && (
        <div className="mt-2">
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
    </PageWrapper>
  );
}
