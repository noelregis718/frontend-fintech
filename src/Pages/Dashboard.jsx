import React, { useEffect, useState, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { InsightsService, NotificationService, AnalyticsService } from "../services/api";
import { AlertTriangle, AlertCircle, TrendingUp, CheckCircle, X, Lightbulb, ThumbsUp, Sparkles, Clock, Calendar } from "lucide-react";
import { differenceInCalendarDays, parseISO, startOfDay, isValid, isAfter, isSameMonth, endOfMonth } from 'date-fns';

// New dashboard components
import DashboardGreeting from "../components/dashboard/DashboardGreeting";
import FlaggedTransactionsWidget from "../components/dashboard/FlaggedTransactionsWidget";
import SummaryBoxes from "../components/dashboard/SummaryBoxes";
import TransactionsOverviewGraph from "../components/dashboard/TransactionsOverviewGraph";
import BudgetOverviewWidget from "../components/dashboard/BudgetOverviewWidget";
import RecentTransactions from "../components/dashboard/RecentTransactions";
import SavingGoalsOverview from "../components/dashboard/SavingGoalsOverview";
import UserAvatar from "../components/common/UserAvatar";
import NotificationDetailsModal from "../components/dashboard/NotificationDetailsModal";
import IncomeBreakdownModal from "../components/dashboard/IncomeBreakdownModal";
import { useBills } from "../hooks/useBills";

// Keep these for future use (calendar, split, goals) - not imported in main view
// import AIInsights from "../components/dashboard/AIInsights";
// import SmartNudges from "../components/dashboard/SmartNudges";

import RateLimitIndicator from "../components/common/RateLimitIndicator";
import AdvancedSearchModal from "../components/transactions/AdvancedSearchModal";
import SearchResults from "../components/transactions/SearchResults";
import { useAdvancedSearch } from "../hooks/useAdvancedSearch";
import PageWrapper from "../components/layout/PageWrapper";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
} from "../components/ui/dialog";

import { useAuth } from "../services/auth/AuthContext";
import { useFinancialDataContext } from "../contexts/FinancialDataContext";
import { useDataRefresh } from "../hooks/useDataRefresh";

export default function Dashboard() {
  const { user, isAuthenticated, logout, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [timePeriod, setTimePeriod] = useState('month');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [generationResult, setGenerationResult] = useState(null);
  const [isNotificationModalOpen, setIsNotificationModalOpen] = useState(false);
  const [isIncomeModalOpen, setIsIncomeModalOpen] = useState(false);
  const [incomeData, setIncomeData] = useState(null);
  const [incomeLoading, setIncomeLoading] = useState(false);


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

  console.log('🔄 Dashboard: Component rendered, isAuthenticated:', isAuthenticated, 'authLoading:', authLoading, 'isNotificationModalOpen:', isNotificationModalOpen);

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

  // Use specialized endpoint for strictly upcoming notifications
  // This respects backend logic for what constitutes "upcoming"
  // Reverting to standard useBills as upcoming endpoint might be empty for some users
  const { bills } = useBills({ limit: 100 }, isAuthenticated);

  // Fetch real unread notifications from /api/notifications
  const { data: realNotifications = [], refetch: refetchNotifications } = useQuery({
    queryKey: ['notifications', 'all', user?.id],
    queryFn: async () => {
      try {
        const response = await NotificationService.getNotifications({ limit: 50, offset: 0 });
        const payload = response?.data?.data || response?.data || {};
        const items = payload.notifications || (Array.isArray(payload) ? payload : []);
        return items;
      } catch (err) {
        console.warn('⚠️ Dashboard: Failed to fetch notifications:', err);
        return [];
      }
    },
    enabled: !!isAuthenticated && !authLoading,
    staleTime: 30000,
  });

  // Extract the first flagged notification for the widget (more aggressive search)
  const flaggedNotification = useMemo(() => {
    if (!Array.isArray(realNotifications) || realNotifications.length === 0) return null;

    // Log all types to help debug
    console.log('🔔 Dashboard: Notification types available:', realNotifications.map(n => n.type));

    const flag = realNotifications.find(n =>
      (n.type?.toLowerCase().includes('flag') ||
        n.type === 'income_flag' ||
        n.flagType) &&
      n.status === 'unread'
    );

    if (flag) {
      console.log('🚩 Dashboard: Found flagged notification matching criteria:', flag);
    } else {
      console.warn('⚠️ Dashboard: No unread flagged notifications found in:', realNotifications.length, 'items');
    }
    return flag;
  }, [realNotifications]);

  console.log('🔔 Dashboard: All unread notifications:', realNotifications.filter(n => n.status === 'unread'));
  console.log('🔔 Dashboard: Notifications state:', {
    total: realNotifications?.length,
    unread: realNotifications?.filter(n => n.status === 'unread').length,
    hasFlag: !!flaggedNotification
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

  // Calculate bill notifications
  const billNotifications = useMemo(() => {
    // Log the raw data to debug
    console.log('🔄 Dashboard: Raw bills from hook:', bills?.length);

    if (!bills || bills.length === 0) return [];

    // Normalize bills to ensure consistent field access (camelCase vs snake_case)
    const normalizedBills = bills.map(bill => ({
      ...bill,
      name: bill.name || bill.merchant,
      amount: typeof bill.amount === 'string' ? parseFloat(bill.amount) : bill.amount,
      dueDate: bill.dueDate || bill.due_date || bill.nextDueDate || bill.next_due_date,
      // notificationDaysBefore is no longer used for strict filtering, but kept for reference
      notificationDaysBefore: bill.notificationDaysBefore || bill.notification_days_before || bill.notifications_days_before || 3
    }));

    const today = startOfDay(new Date());

    return normalizedBills.filter(bill => {
      // Basic validity check only
      if (!bill.dueDate) return false;
      const dueDate = parseISO(bill.dueDate);
      if (!isValid(dueDate)) return false;

      // Filter out paid bills
      if (bill.status === 'paid') return false;

      // Filter: Show bills in the current month but *after* today's date (strictly future pending)
      // This excludes today and overdue bills, as requested ("after today's date")
      const isFutureInMonth = isAfter(dueDate, today) && isSameMonth(dueDate, today);

      return isFutureInMonth;
    }).map(bill => {
      const dueDate = parseISO(bill.dueDate);
      const daysUntilDue = differenceInCalendarDays(dueDate, today);

      let message = '';
      let type = 'alert';
      let badgeText = '';

      if (daysUntilDue < 0) {
        message = `Overdue by ${Math.abs(daysUntilDue)} day${Math.abs(daysUntilDue) === 1 ? '' : 's'}`;
        type = 'critical';
      } else if (daysUntilDue === 0) {
        message = 'Due today';
        badgeText = 'Today';
      } else if (daysUntilDue === 1) {
        message = 'Due tomorrow';
        badgeText = '1 day';
        type = 'warning';
      } else {
        message = `Due in ${daysUntilDue} days`;
        badgeText = `${daysUntilDue} days`;
      }

      return {
        id: `bill-${bill.id || bill._id}`,
        type: type,
        title: bill.name,
        message: `${message} - $${bill.amount}`,
        dueDate: bill.dueDate, // Pass explicit due date
        createdAt: new Date().toISOString(),
        isBill: true,
        data: bill,
        daysUntilDue: daysUntilDue,
        badgeText: badgeText
      };
    });
  }, [bills]);

  // Merge notifications
  const allNotifications = useMemo(() => {
    // Combine bill notifications and API notifications
    const combined = [...billNotifications, ...realNotifications];
    // Sort: Bills first (urgent ones), then insights by date
    return combined.sort((a, b) => {
      // If both are bills, sort by daysUntilDue
      if (a.isBill && b.isBill) {
        return a.daysUntilDue - b.daysUntilDue;
      }
      // If one is bill and distinctively urgent (<= 1 day), prioritize it
      if (a.isBill && a.daysUntilDue <= 1) return -1;
      if (b.isBill && b.daysUntilDue <= 1) return 1;

      // Fallback to createdAt
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [billNotifications, realNotifications]);

  const unreadCount = (insightsSummary?.unreadCount ?? (Array.isArray(realNotifications) ? realNotifications.filter(n => n.status === 'unread').length : 0)) + billNotifications.length;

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
      refetchAll && refetchAll();
      refetchNotifications && refetchNotifications();
    }
  }, [isAuthenticated, refetchAll, refetchNotifications]);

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

  // Fetch income breakdown data
  const handleOpenIncomeModal = async () => {
    setIsIncomeModalOpen(true);
    setIncomeLoading(true);
    try {
      const response = await AnalyticsService.getIncomeBreakdown({ period: 'monthly' });
      const payload = response?.data?.data || response?.data || {};
      if (payload && typeof payload === 'object') {
        setIncomeData(payload);
      }
    } catch (err) {
      console.warn('⚠️ Dashboard: Failed to fetch income breakdown:', err);
    } finally {
      setIncomeLoading(false);
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      // Check if it's a notification from the new service or an old insight
      const isNotification = realNotifications.some(n => n.id === id);
      if (isNotification) {
        await NotificationService.updateStatus(id, 'read');
      } else {
        await InsightsService.updateInsightStatus(id, 'read');
      }
      refetchNotifications();
    } catch (err) {
      console.error('Failed to mark as read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (realNotifications.length === 0) return;

    try {
      const insightIds = realNotifications.filter(n => n.status === 'unread').map(n => n.id);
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
    if (e && e.stopPropagation) e.stopPropagation();
    try {
      const isNotification = realNotifications.some(n => n.id === id);
      if (isNotification) {
        await NotificationService.updateStatus(id, 'dismissed');
      } else {
        await InsightsService.updateInsightStatus(id, 'dismissed');
      }
      refetchNotifications();
    } catch (err) {
      console.error('Failed to dismiss:', err);
    }
  };

  const handleNotificationClick = (notification) => {
    if (notification.isBill) {
      navigate('/bills');
    } else {
      handleMarkAsRead(notification.id);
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
          <div className="flex items-center gap-11">
            <DashboardGreeting
              user={user}
              timePeriod={timePeriod}
              onTimePeriodChange={setTimePeriod}
            />
            <FlaggedTransactionsWidget
              notification={flaggedNotification}
              onConfirm={() => flaggedNotification && handleMarkAsRead(flaggedNotification.id)}
              onDismiss={() => flaggedNotification && handleDismissInsight({ stopPropagation: () => { } }, flaggedNotification.id)}
              onViewAll={() => {
                console.log('🚀 Dashboard: Widget triggered onViewAll');
                setIsNotificationModalOpen(true);
              }}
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
                  <span className="absolute -top-1 -right-1 text-black text-[10px] font-extrabold flex items-center justify-center leading-none">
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
                        {allNotifications.length > 0 ? (
                          allNotifications.map((n) => (
                            <div
                              key={n.id}
                              className="px-4 py-3 hover:bg-indigo-50/50 transition-colors cursor-pointer group relative border-l-2 border-transparent hover:border-indigo-500"
                              onClick={() => handleNotificationClick(n)}
                            >
                              <div className="flex gap-3">
                                <div className="flex flex-col min-w-0 flex-1">
                                  <div className="flex justify-between items-start">
                                    <span className="text-[11px] font-bold text-gray-900 leading-tight mb-0.5 truncate group-hover:text-indigo-600 transition-colors">{n.title}</span>
                                    {n.isBill && n.badgeText && (
                                      <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-md ${n.daysUntilDue <= 1 ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}`}>
                                        {n.badgeText}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[10px] text-gray-500 leading-normal line-clamp-2">{n.message}</p>
                                  <span className="text-[9px] text-gray-400 mt-1 font-medium">
                                    {n.isBill && n.dueDate ? new Date(n.dueDate).toLocaleDateString() : new Date(n.createdAt).toLocaleDateString()}
                                  </span>
                                </div>
                                {!n.isBill && (
                                  <button
                                    onClick={(e) => handleDismissInsight(e, n.id)}
                                    className="absolute right-2 top-2 p-1 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                  >
                                    <X size={12} />
                                  </button>
                                )}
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

                    {allNotifications.length > 0 && (
                      <div className="p-3 border-t border-gray-100 bg-gray-50/50 text-center hidden">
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
            onIncomeClick={handleOpenIncomeModal}
          />

          {/* Main Content Grid: Graph + Summary */}
          <div className="grid lg:grid-cols-3 gap-6 items-start">
            {/* Transactions Overview Graph - 2/3 width */}
            <motion.div
              whileHover={{ y: -5 }}
              transition={{ duration: 0.3 }}
              className="lg:col-span-2 hover:shadow-2xl transition-all duration-300 rounded-2xl"
            >
              <TransactionsOverviewGraph
                transactions={realTransactions || []}
                timePeriod={timePeriod}
              />
            </motion.div>

            {/* Budget Widget - 1/3 width */}
            <motion.div
              whileHover={{ y: -5 }}
              transition={{ duration: 0.3 }}
              className="lg:col-span-1 hover:shadow-2xl transition-all duration-300 rounded-2xl"
            >
              <BudgetOverviewWidget transactions={realTransactions || []} />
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

      {/* Notification Details Modal */}
      <NotificationDetailsModal
        isOpen={isNotificationModalOpen}
        onOpenChange={setIsNotificationModalOpen}
        notifications={allNotifications}
        onMarkRead={handleMarkAsRead}
        onDismiss={handleDismissInsight}
      />

      {/* Income Breakdown Modal */}
      <IncomeBreakdownModal
        isOpen={isIncomeModalOpen}
        onOpenChange={setIsIncomeModalOpen}
        data={incomeData}
        loading={incomeLoading}
      />
    </PageWrapper>
  );
}
