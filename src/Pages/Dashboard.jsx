import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { InsightsService } from "../services/api/insightsService";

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
  const { user, isAuthenticated, logout, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [timePeriod, setTimePeriod] = useState('month');
  const [searchKeyword, setSearchKeyword] = useState('');

  // Command Palette Mappings
  const commands = useMemo(() => ({
    'bills': () => navigate('/bills'),
    'goals': () => navigate('/goals'),
    'budget': () => navigate('/budget'),
    'analytics': () => navigate('/analytics'),
    'logout': () => logout && logout(),
    'home': () => navigate('/app'),
    'profile': () => navigate('/user'),
    'chat': () => navigate('/chat'),
    'receipts': () => navigate('/receipts'),
    'taxes': () => navigate('/taxes'),
  }), [navigate, logout]);

  const activeCommand = useMemo(() => {
    const kw = searchKeyword.trim().toLowerCase();
    return commands[kw] ? kw : null;
  }, [searchKeyword, commands]);

  const handleSimpleSearch = (e) => {
    if (e.key === 'Enter' && searchKeyword.trim()) {
      const kw = searchKeyword.trim().toLowerCase();
      if (commands[kw]) {
        console.log(`🚀 Command Palette: Executing command "${kw}"`);
        commands[kw]();
        setSearchKeyword('');
        return;
      }
      handleAdvancedSearch({ search: searchKeyword.trim() });
    }
  };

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

  // Fetch real unread notifications (insights)
  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', 'unread'],
    queryFn: async () => {
      try {
        const response = await InsightsService.getInsights({ status: 'unread' });
        // Handle different API response shapes
        const data = response?.data?.data || response?.data || [];
        return Array.isArray(data) ? data : [];
      } catch (err) {
        console.warn('⚠️ Dashboard: Failed to fetch notifications:', err);
        return [];
      }
    },
    enabled: !!isAuthenticated && !authLoading,
    staleTime: 30000, // 30 seconds
  });

  const unreadCount = notifications.length;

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
        className="mb-2"
      >
        <div className="flex flex-col gap-4 w-full">
          {/* Top Row: Greeting and Profile Pill */}
          <div className="flex items-center justify-between w-full">
            <DashboardGreeting
              user={user}
              timePeriod={timePeriod}
              onTimePeriodChange={setTimePeriod}
            />

            {/* Top Row: Profile Pill */}
            <div className="flex items-center gap-3">
              {/* Profile Pill */}
              <div className="flex items-center gap-3 bg-white border border-gray-100 rounded-xl p-1 pr-6 shadow-sm hover:shadow-md transition-all cursor-pointer group">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-r from-purple-500 to-indigo-500 flex items-center justify-center text-white font-bold text-base overflow-hidden shadow-inner group-hover:scale-105 transition-transform">
                  {user?.profilePicture || user?.avatarUrl || user?.avatar ? (
                    <img src={user.profilePicture || user.avatarUrl || user.avatar} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    user?.firstName ? user.firstName[0].toUpperCase() : 'U'
                  )}
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-gray-900 leading-tight">
                    {user?.fullName || user?.full_name || 'User Name'}
                  </span>
                  <span className="text-[10px] text-gray-400 font-medium">
                    {user?.email || 'user@example.com'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Row: Search, Notifications (Left) and Time Period Selector (Right) */}
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-4 flex-1">
              {/* Search Bar */}
              <div className="relative w-full max-w-[320px]">
                <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400">
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                  </svg>
                </div>
                <input
                  type="text"
                  placeholder="Type 'Bills', 'Goals' or search..."
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  onKeyPress={handleSimpleSearch}
                  className="w-full bg-white border border-gray-200 rounded-xl py-2 pl-10 pr-4 text-xs font-medium text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all shadow-sm"
                />

                {/* Command Feedback Badge */}
                <AnimatePresence>
                  {activeCommand && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8, x: 10 }}
                      animate={{ opacity: 1, scale: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.8, x: 10 }}
                      className="absolute right-3 inset-y-0 flex items-center pointer-events-none"
                    >
                      <span className="bg-purple-100 text-purple-700 text-[10px] font-bold px-2 py-1 rounded-md border border-purple-200 shadow-sm flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-pulse" />
                        Command: {activeCommand.charAt(0).toUpperCase() + activeCommand.slice(1)}
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Notification Bell */}
              <button className="relative w-9 h-9 flex items-center justify-center rounded-xl bg-white border border-gray-200 hover:bg-gray-50 transition-all shadow-sm group">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-500 group-hover:text-gray-700">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                  <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                </svg>
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4.5 h-4.5 bg-indigo-600 text-white text-[9px] font-bold rounded-full flex items-center justify-center border-2 border-white shadow-sm">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>
            </div>

            {/* Compact Time Period Selector (Right) */}
            <div className="flex items-center gap-1 bg-gray-100/30 backdrop-blur-sm p-1 rounded-xl border border-gray-200/50 shadow-sm">
              {['week', 'month', 'year'].map((period) => (
                <button
                  key={period}
                  onClick={() => setTimePeriod(period)}
                  className={`px-4 py-1.5 rounded-lg text-[11px] font-bold transition-all capitalize ${timePeriod === period
                    ? 'bg-white text-gray-900 shadow-sm border border-gray-100'
                    : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                  {period}
                </button>
              ))}
            </div>
          </div>
          <RateLimitIndicator showDetails={false} />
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
            <div className="lg:col-span-2 flex w-full">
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
