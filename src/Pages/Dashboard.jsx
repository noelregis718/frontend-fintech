import React, { useEffect, useState, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { InsightsService } from "../services/api/insightsService";
import { AlertTriangle, AlertCircle, TrendingUp, CheckCircle, X, Lightbulb, ThumbsUp, Sparkles } from "lucide-react";

// New dashboard components
import DashboardGreeting from "../components/dashboard/DashboardGreeting";
import SummaryBoxes from "../components/dashboard/SummaryBoxes";
import TransactionsOverviewGraph from "../components/dashboard/TransactionsOverviewGraph";
import Budget from "../components/dashboard/Budget";
import RecentTransactions from "../components/dashboard/RecentTransactions";
import SavingGoalsOverview from "../components/dashboard/SavingGoalsOverview";
import UserAvatar from "../components/common/UserAvatar";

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
  const [generationResult, setGenerationResult] = useState(null);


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
  const { data: notifications = [], refetch: refetchNotifications } = useQuery({
    queryKey: ['notifications', 'unread', user?.id],
    queryFn: async () => {
      try {
        const response = await InsightsService.getInsights({ status: 'active', limit: 20, offset: 0 });
        const payload = response?.data?.data || response?.data || {};
        const insights = payload.insights || (Array.isArray(payload) ? payload : []);
        return insights;
      } catch (err) {
        console.warn('⚠️ Dashboard: Failed to fetch notifications:', err);
        return [];
      }
    },
    enabled: !!isAuthenticated && !authLoading,
    staleTime: 30000,
  });

  // Fetch insights summary
  const { data: insightsSummary = null } = useQuery({
    queryKey: ['insights', 'summary', user?.id],
    queryFn: async () => {
      try {
        const response = await InsightsService.getInsightsSummary();
        return response?.data?.data || response?.data || null;
      } catch (err) {
        console.warn('⚠️ Dashboard: Failed to fetch insights summary:', err);
        return null;
      }
    },
    enabled: !!isAuthenticated && !authLoading,
    staleTime: 60000, // 1 minute
  });

  const unreadCount = insightsSummary?.unreadCount ?? notifications.length;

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

  // Automatic insight generation on mount
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      console.log('🚀 Dashboard: Triggering automatic insight generation...');
      InsightsService.generateInsights({
        categories: ['spending'],
        forceRefresh: false,
        priority: 'high'
      }).then(response => {
        if (response.data?.success) {
          console.log('✅ Dashboard: Insights generated successfully');
          setGenerationResult(response.data.data);
          // Refresh insights data
          refetchNotifications();
          // We can also refetch the summary if we had the refetch function exposed, 
          // or just rely on the query invalidation if we used useQueryClient.
          // For now, let's just log.
        }
      }).catch(err => {
        console.warn('⚠️ Dashboard: Insight generation trigger failed:', err);
      });
    }
  }, [isAuthenticated, authLoading]);

  // Notifications dropdown state
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationRef = useRef(null);

  // Close notifications when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAsRead = async (id) => {
    try {
      await InsightsService.updateInsightStatus(id, 'read');
      refetchNotifications();
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (notifications.length === 0) return;

    try {
      const insightIds = notifications.map(n => n.id);
      const response = await InsightsService.bulkUpdateInsightsStatus({
        insightIds,
        status: 'read',
        note: 'Batch update from dashboard'
      });

      if (response.data?.success) {
        console.log(`✅ Dashboard: ${response.data.message}`);
        refetchNotifications();
      }
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
    }
  };

  const handleDismissInsight = async (e, id) => {
    e.stopPropagation();
    try {
      await InsightsService.updateInsightStatus(id, 'dismissed');
      refetchNotifications();
    } catch (err) {
      console.error('Failed to dismiss notification:', err);
    }
  };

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
    <PageWrapper wrapperClassName="bg-[#F5F5FA] px-6 pt-3 pb-4" contentClassName="space-y-4">
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-1 pb-0 border-b border-gray-300 -mx-6 px-6"
      >
        <div className="flex items-center justify-between w-full">
          {/* Left Side: Greeting and Subtext */}
          <div className="flex items-center gap-6">
            <DashboardGreeting
              user={user}
              timePeriod={timePeriod}
              onTimePeriodChange={setTimePeriod}
            />
          </div>

          {/* Right Side: Search, Notifications, Profile, and Time Selector */}
          <div className="flex items-center gap-4">
            {/* Notification Bell */}
            <div className="relative" ref={notificationRef}>
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className={`relative w-9 h-9 flex-shrink-0 flex items-center justify-center rounded-lg bg-white border border-gray-200 hover:bg-gray-50 transition-all shadow-sm group ${showNotifications ? 'ring-2 ring-indigo-500/20 border-indigo-500' : ''}`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`${showNotifications ? 'text-indigo-600' : 'text-gray-500'} group-hover:text-gray-700`}>
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                  <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                </svg>
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4.5 h-4.5 bg-indigo-600 text-white text-[9px] font-bold rounded-full flex items-center justify-center border-2 border-white shadow-sm">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {showNotifications && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    className="absolute right-0 mt-2 w-80 bg-white/80 backdrop-blur-xl border border-white/40 rounded-2xl shadow-2xl z-[100] overflow-hidden origin-top-right ring-1 ring-black/5"
                  >
                    <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-white/50">
                      <div className="flex flex-col">
                        <h3 className="text-sm font-bold text-gray-900">Notifications</h3>
                        <span className="text-[10px] font-medium text-indigo-600">
                          {unreadCount} New
                        </span>
                      </div>
                      {unreadCount > 0 && (
                        <button
                          onClick={handleMarkAllAsRead}
                          className="text-[10px] font-bold text-gray-400 hover:text-indigo-600 transition-colors uppercase tracking-tight"
                        >
                          Mark all as read
                        </button>
                      )}
                    </div>

                    <div className="max-h-[420px] overflow-y-auto overflow-x-hidden py-0 no-scrollbar">
                      {/* Generation Summary Section - Show regardless of insightsSummary */}
                      {generationResult?.userFinancialSummary && (
                        <div className="p-4 bg-white border-b border-gray-100">
                          <h5 className="text-[10px] font-bold text-indigo-900 mb-2 flex items-center gap-1.5">
                            <Sparkles className="w-3 h-3 text-indigo-500" />
                            Latest Analysis
                          </h5>
                          <div className="grid grid-cols-2 gap-2 text-[10px]">
                            <div className="bg-indigo-50/50 p-2 rounded-lg">
                              <span className="text-gray-500 block">Income</span>
                              <span className="font-black text-gray-900">${generationResult.userFinancialSummary.monthlyIncome}</span>
                            </div>
                            <div className="bg-indigo-50/50 p-2 rounded-lg">
                              <span className="text-gray-500 block">Expenses</span>
                              <span className="font-black text-gray-900">${Number(generationResult.userFinancialSummary.monthlyExpenses).toFixed(0)}</span>
                            </div>
                            <div className="bg-indigo-50/50 p-2 rounded-lg">
                              <span className="text-gray-500 block">Net Flow</span>
                              <span className={`font-black ${generationResult.userFinancialSummary.netCashFlow >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                                {generationResult.userFinancialSummary.netCashFlow >= 0 ? '+' : ''}${Number(generationResult.userFinancialSummary.netCashFlow).toFixed(0)}
                              </span>
                            </div>
                            <div className="bg-indigo-50/50 p-2 rounded-lg">
                              <span className="text-gray-500 block">Trend</span>
                              <span className="font-black text-gray-900 capitalize">{generationResult.userFinancialSummary.spendingTrend}</span>
                            </div>
                            <div className="bg-indigo-50/50 p-2 rounded-lg">
                              <span className="text-gray-500 block">Savings Rate</span>
                              <span className={`font-black ${generationResult.userFinancialSummary.savingsRate >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                                {Number(generationResult.userFinancialSummary.savingsRate).toFixed(1)}%
                              </span>
                            </div>
                            <div className="bg-indigo-50/50 p-2 rounded-lg col-span-2 flex items-center justify-between">
                              <div>
                                <span className="text-gray-500 block">Data Quality</span>
                                <span className="font-black text-gray-900">{generationResult.dataQuality?.score}%</span>
                              </div>
                              <div className="text-[9px] text-gray-400 text-right">
                                {(generationResult.dataQuality?.factors || []).length} Factors
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Insights Summary Section */}
                      {insightsSummary && (
                        <div className="p-4 bg-slate-50/50 border-b border-gray-100">
                          <h4 className="text-[10px] font-black tracking-wider text-gray-400 mb-3">Insights Overview</h4>

                          {/* Generation Summary Section - Moved up */}
                          <div className="grid grid-cols-2 gap-2">
                            <div className="bg-white p-2.5 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-center hover:bg-gray-50 transition-all">
                              <div className="flex items-center gap-1.5 mb-1">
                                <AlertTriangle className="w-3 h-3 text-gray-900" />
                                <p className="text-[11px] font-bold text-gray-500 leading-none">Critical</p>
                              </div>
                              <p className="text-sm font-black text-gray-900 ml-5">{insightsSummary.criticalCount || 0}</p>
                            </div>
                            <div className="bg-white p-2.5 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-center hover:bg-gray-50 transition-all">
                              <div className="flex items-center gap-1.5 mb-1">
                                <AlertCircle className="w-3 h-3 text-gray-900" />
                                <p className="text-[11px] font-bold text-gray-500 leading-none">Warning</p>
                              </div>
                              <p className="text-sm font-black text-gray-900 ml-5">{insightsSummary.warningCount || 0}</p>
                            </div>
                            <div className="bg-white p-2.5 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-center hover:bg-gray-50 transition-all">
                              <div className="flex items-center gap-1.5 mb-1">
                                <Lightbulb className="w-3 h-3 text-gray-900" />
                                <p className="text-[11px] font-bold text-gray-500 leading-none">Opportunities</p>
                              </div>
                              <p className="text-sm font-black text-gray-900 ml-5">{insightsSummary.opportunityCount || 0}</p>
                            </div>
                            <div className="bg-white p-2.5 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-center hover:bg-gray-50 transition-all">
                              <div className="flex items-center gap-1.5 mb-1">
                                <ThumbsUp className="w-3 h-3 text-gray-900" />
                                <p className="text-[11px] font-bold text-gray-500 leading-none">Positive</p>
                              </div>
                              <p className="text-sm font-black text-gray-900 ml-5">{insightsSummary.positiveCount || 0}</p>
                            </div>
                            <div className="col-span-2 bg-white p-2.5 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-center hover:bg-gray-50 transition-all">
                              <div className="flex items-center gap-1.5 mb-1">
                                <AlertTriangle className="w-3 h-3 text-red-500" />
                                <p className="text-[11px] font-bold text-gray-500 leading-none">High Priority</p>
                              </div>
                              <p className="text-sm font-black text-gray-900 ml-5">{insightsSummary.highPriorityCount || 0}</p>
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="p-3 bg-white/30">
                        <h4 className="text-[10px] font-black tracking-wider text-gray-400 mb-2 px-1">Recent Activity</h4>
                        {notifications.length > 0 ? (
                          notifications.map((n) => (
                            <div
                              key={n.id}
                              className="px-4 py-3 hover:bg-indigo-50/50 transition-colors cursor-pointer group relative border-l-2 border-transparent hover:border-indigo-500"
                              onClick={() => handleMarkAsRead(n.id)}
                            >
                              <div className="flex gap-3">
                                <div className={`w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center ${n.type === 'alert' ? 'bg-red-50 text-red-500' : n.type === 'insight' ? 'bg-amber-50 text-amber-500' : 'bg-blue-50 text-blue-500'}`}>
                                  {n.type === 'alert' ? (
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
                                  ) : n.type === 'insight' ? (
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" /></svg>
                                  ) : (
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
                                  )}
                                </div>
                                <div className="flex flex-col min-w-0">
                                  <span className="text-[11px] font-bold text-gray-900 leading-tight mb-0.5 truncate group-hover:text-indigo-600 transition-colors">{n.title}</span>
                                  <p className="text-[10px] text-gray-500 leading-normal line-clamp-2">{n.message}</p>
                                  <span className="text-[9px] text-gray-400 mt-1 font-medium">{new Date(n.createdAt).toLocaleDateString()}</span>
                                </div>
                                <button
                                  onClick={(e) => handleDismissInsight(e, n.id)}
                                  className="absolute right-2 top-2 p-1 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <X size={12} />
                                </button>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="py-12 flex flex-col items-center justify-center text-center px-6">
                            <div className="w-12 h-12 bg-gray-50 rounded-2xl flex items-center justify-center mb-3">
                              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-gray-300">
                                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                                <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                              </svg>
                            </div>
                            <p className="text-[11px] font-bold text-gray-900">All caught up!</p>
                            <p className="text-[10px] text-gray-500 mt-1">No new notifications at the moment.</p>
                          </div>
                        )}
                      </div>
                    </div>

                    {notifications.length > 0 && (
                      <div className="p-3 border-t border-gray-100 bg-gray-50/50 text-center">
                        <button className="text-[10px] font-bold text-indigo-600 hover:text-indigo-700 transition-colors">
                          View All Activity
                        </button>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Search Bar */}
            <div className="relative w-full max-w-[160px]">
              <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400">
                  <circle cx="11" cy="11" r="8"></circle>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
              </div>
              <input
                type="text"
                placeholder="Search..."
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                onKeyPress={handleSimpleSearch}
                className="w-full bg-white border border-gray-200 rounded-lg py-2 pl-9 pr-4 text-[11px] font-medium text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all shadow-sm"
              />

              <AnimatePresence>
                {activeCommand && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8, x: 10 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.8, x: 10 }}
                    className="absolute right-2 inset-y-0 flex items-center pointer-events-none"
                  >
                    <span className="bg-purple-100 text-purple-700 text-[9px] font-bold px-1.5 py-0.5 rounded-md border border-purple-200 shadow-sm flex items-center gap-1">
                      <span className="w-1.2 h-1.2 bg-purple-500 rounded-full animate-pulse" />
                      {activeCommand.charAt(0).toUpperCase() + activeCommand.slice(1)}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Profile Pill */}
            <div
              className="flex items-center gap-3 bg-white border border-gray-100 rounded-2xl p-1 pr-4 shadow-sm hover:shadow-md transition-all cursor-pointer group"
              onClick={() => navigate('/user')}
            >
              <UserAvatar
                user={user}
                size="md"
                className="w-9 h-9 rounded-lg overflow-hidden shadow-inner group-hover:scale-105 transition-transform"
                showBorder={false}
              />
              <div className="flex flex-col hidden sm:flex">
                <span className="text-xs font-bold text-gray-900 leading-tight">
                  {user?.fullName || user?.full_name || 'User Name'}
                </span>
                <span className="text-[9px] text-gray-400 font-medium">
                  {user?.email || 'user@example.com'}
                </span>
              </div>
            </div>
          </div>
        </div>
        <div className="mt-3">
          <RateLimitIndicator showDetails={false} />
        </div>
      </motion.div>

      {/* Dashboard Page Content Container */}
      <div
        className="rounded-2xl pt-0 pb-4"
      >
        <div className="w-full space-y-6 text-[10px] leading-5 h-full flex flex-col">
          {/* Four Summary Boxes */}
          <SummaryBoxes
            plaidTotalBalance={plaidTotalBalance || 0}
            transactions={realTransactions || []}
            plaidDerivedData={plaidDerivedData || {}}
            timePeriod={timePeriod}
            onTimePeriodChange={setTimePeriod}
            plaidAccounts={plaidAccounts || []}
            user={user}
          />

          {/* Main Content Grid: Graph + Summary */}
          <div className="grid lg:grid-cols-3 gap-6 items-stretch">
            {/* Transactions Overview Graph - Reverted to 2/3 width */}
            <motion.div
              whileHover={{ y: -5 }}
              transition={{ duration: 0.3 }}
              className="lg:col-span-2 h-full min-h-[400px] hover:shadow-2xl transition-all duration-300 rounded-2xl"
            >
              <TransactionsOverviewGraph
                transactions={realTransactions || []}
                timePeriod={timePeriod}
              />
            </motion.div>

            {/* Budget - Reverted to 1/3 width */}
            <motion.div
              whileHover={{ y: -5 }}
              transition={{ duration: 0.3 }}
              className="lg:col-span-1 flex hover:shadow-2xl transition-all duration-300 rounded-2xl"
            >
              <div className="w-full h-full">
                <Budget
                  transactions={realTransactions || []}
                />
              </div>
            </motion.div>
          </div>

          {/* Recent Transactions and Saving Goals Section - Reverted to 2/3 width */}
          <div className="grid lg:grid-cols-3 gap-6 items-stretch">
            {/* Recent Transactions - Reverted to 2/3 width */}
            <motion.div
              whileHover={{ y: -5 }}
              transition={{ duration: 0.3 }}
              className="lg:col-span-2 flex w-full h-full hover:shadow-2xl transition-all duration-300 rounded-2xl"
            >
              <RecentTransactions transactions={realTransactions || []} />
            </motion.div>

            {/* Saving Goals - Reverted to 1/3 width */}
            <motion.div
              whileHover={{ y: -5 }}
              transition={{ duration: 0.3 }}
              className="lg:col-span-1 flex hover:shadow-2xl transition-all duration-300 rounded-2xl"
            >
              <div className="w-full h-full">
                <SavingGoalsOverview />
              </div>
            </motion.div>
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
