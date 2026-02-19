import React, { useEffect, useState, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { InsightsService, NotificationService, AnalyticsService } from "../services/api";
import { toast } from "react-hot-toast";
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
import NotificationsPanel from "../components/dashboard/NotificationsPanel";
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
  const [dismissedNotificationIds, setDismissedNotificationIds] = useState(() => {
    try {
      const saved = localStorage.getItem('ankfin_dismissed_notifications');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  // Persist dismissed IDs to localStorage
  useEffect(() => {
    localStorage.setItem('ankfin_dismissed_notifications', JSON.stringify(dismissedNotificationIds));
  }, [dismissedNotificationIds]);


  // Command Palette Mappings
  const commands = useMemo(() => ({
    'bills': () => navigate('/bills'),
    'goals': () => navigate('/goals'),
    'budget': () => navigate('/budget'),
    'analytics': () => navigate('/analytics'),
    'logout': () => {
      localStorage.removeItem('ankfin_dismissed_notifications');
      logout && logout();
    },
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

  // Fetch unread count from API
  const { data: apiUnreadCount = 0, refetch: refetchUnreadCount } = useQuery({
    queryKey: ['notifications', 'unread-count', user?.id],
    queryFn: async () => {
      try {
        const response = await NotificationService.getUnreadCount();
        return response?.data?.data?.count || 0;
      } catch (err) {
        return 0;
      }
    },
    enabled: !!isAuthenticated && !authLoading,
    staleTime: 30000,
  });

  // Extract the first flagged notification for the widget (more aggressive search)
  const flaggedNotification = useMemo(() => {
    if (!Array.isArray(realNotifications) || realNotifications.length === 0) return null;

    // Filter out locally dismissed notifications first
    const activeNotifications = realNotifications.filter(n => !dismissedNotificationIds.includes(n.id));

    // Specifically target the types from /api/notifications provided by user
    // Priority: unread income_flag > unread income_updated > any active income_flag > any active income_updated
    const prioritizedMatch =
      activeNotifications.find(n => n.type === 'income_flag' && n.status === 'unread') ||
      activeNotifications.find(n => n.type === 'income_updated' && n.status === 'unread') ||
      activeNotifications.find(n => n.type === 'income_flag') ||
      activeNotifications.find(n => n.type === 'income_updated') ||
      activeNotifications.find(n => n.type?.toLowerCase().includes('flag'));

    return prioritizedMatch;
  }, [realNotifications, dismissedNotificationIds]);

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

  // Fetch financial health score
  const { data: healthScoreData = null } = useQuery({
    queryKey: ['financial-health', user?.id],
    queryFn: async () => {
      try {
        const response = await AnalyticsService.getHealthScore();
        return response?.data?.data || null;
      } catch (err) {
        console.warn('⚠️ Dashboard: Failed to fetch health score:', err);
        return null;
      }
    },
    enabled: !!isAuthenticated && !authLoading,
    staleTime: 300000, // 5 minutes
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
        status: 'unread', // Explicitly mark as unread for UI actions
        data: bill,
        daysUntilDue: daysUntilDue,
        badgeText: badgeText
      };
    });
  }, [bills]);

  // Merge notifications for the dropdown
  const allNotifications = useMemo(() => {
    // Combine bill notifications and API notifications
    const combined = [...billNotifications, ...realNotifications];

    // Filter out:
    // 1. Locally dismissed notifications
    // 2. Notifications with status 'read' or 'dismissed' from backend
    const filtered = combined.filter(n =>
      !dismissedNotificationIds.includes(n.id) &&
      n.status !== 'read' &&
      n.status !== 'dismissed'
    );

    // Sort: Bills first (urgent ones), then insights by date
    return filtered.sort((a, b) => {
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
  }, [billNotifications, realNotifications, dismissedNotificationIds]);

  // Notifications specifically for the "Flagged Transactions" modal
  const flaggedNotifications = useMemo(() => {
    if (!Array.isArray(realNotifications)) return [];

    return realNotifications.filter(n =>
      !dismissedNotificationIds.includes(n.id) &&
      (n.type === 'income_flag' ||
        n.type === 'income_updated' ||
        n.type?.toLowerCase().includes('flag'))
    ).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [realNotifications, dismissedNotificationIds]);

  const unreadCount = useMemo(() => {
    // We want the count of notifications that are:
    // 1. Not in the dismissed list
    // 2. Have status 'unread' (or its a bill)
    // 3. Are not already read/dismissed in the backend
    const visibleUnread = allNotifications.filter(n =>
      n.status === 'unread' || n.isBill
    );
    return visibleUnread.length;
  }, [allNotifications]);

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
      refetchAll && refetchAll();
      refetchNotifications && refetchNotifications();
      refetchUnreadCount && refetchUnreadCount();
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
          refetchUnreadCount();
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
    // Optimistically remove/mark in UI if it's a bill
    const isBill = id.startsWith('bill-');
    if (isBill) {
      setDismissedNotificationIds(prev => [...prev, id]);
    }

    try {
      const isNotification = (realNotifications || []).some(n => n.id === id);
      let response;
      if (isNotification) {
        response = await NotificationService.markAsRead(id);
      } else if (!isBill) {
        response = await InsightsService.updateInsightStatus(id, 'read');
      }

      if (response?.data?.success) {
        toast.success(response.data.message || 'Notification marked as read');
      }

      refetchNotifications();
      refetchUnreadCount();
    } catch (err) {
      console.error('Failed to mark as read:', err);
      toast.error(err.response?.data?.message || 'Failed to mark as read');
    }
  };

  const handleMarkAllAsRead = async () => {
    // Also mark all bill notifications as read locally
    const billIds = (billNotifications || []).map(n => n.id);
    if (billIds.length > 0) {
      setDismissedNotificationIds(prev => {
        const newIds = [...prev];
        billIds.forEach(id => {
          if (!newIds.includes(id)) newIds.push(id);
        });
        return newIds;
      });
    }

    if ((realNotifications || []).length === 0) {
      if (billIds.length > 0) {
        toast.success('All notifications marked as read');
        refetchNotifications();
        refetchUnreadCount();
      }
      return;
    }

    try {
      const response = await NotificationService.markAllAsRead();

      if (response?.data?.success) {
        toast.success(response.data.message || 'All notifications marked as read');
        refetchNotifications();
        refetchUnreadCount();
      }
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
      toast.error(err.response?.data?.message || 'Failed to mark all as read');
    }
  };

  const handleDismissInsight = async (e, id) => {
    if (e && e.stopPropagation) e.stopPropagation();

    // Optimistically remove from UI
    setDismissedNotificationIds(prev => [...prev, id]);

    try {
      const isNotification = (realNotifications || []).some(n => n.id === id);
      const isBill = id.startsWith('bill-');
      let response;

      if (isNotification) {
        response = await NotificationService.dismissNotification(id);
      } else if (!isBill) {
        // Only call InsightsService if it's not a virtual bill notification
        response = await InsightsService.updateInsightStatus(id, 'dismissed');
      }

      if (response?.data?.success) {
        toast.success(response.data.message || 'Notification dismissed');
      }

      refetchNotifications();
      refetchUnreadCount();
    } catch (err) {
      console.error('Failed to dismiss:', err);
      toast.error(err.response?.data?.message || 'Failed to dismiss notification');
      // On error, we could remove it from dismissedIds to show it again, 
      // but usually users prefer it stays hidden if they clicked dismiss.
    }
  };

  const handleConfirmFlag = async (notification) => {
    if (!notification) return;

    // Optimistically remove from UI
    setDismissedNotificationIds(prev => [...prev, notification.id]);

    try {
      // Determine action based on notification type
      let action = 'confirmed_transfer'; // Default
      if (notification.type === 'income_flag' || notification.title?.toLowerCase().includes('income')) {
        action = 'confirmed_income';
      }

      console.log('🚀 Dashboard: Confirming flag with action:', action);
      await NotificationService.performAction(notification.id, action);

      // Refresh data
      refetchNotifications();
      refetchUnreadCount();
    } catch (err) {
      console.error('Failed to confirm flag:', err);
    }
  };

  const handleNotificationClick = (notification) => {
    if (!notification) return;

    // For any notification, mark it as read in the UI/backend
    handleMarkAsRead(notification.id);

    // If it's a bill, navigate to the bills page
    if (notification.isBill) {
      navigate('/bills');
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
        <div className="relative flex items-center justify-between w-full">
          <div className="flex items-center flex-1 max-w-[70%]">
            <div className="flex-shrink-0">
              <DashboardGreeting
                user={user}
                timePeriod={timePeriod}
                onTimePeriodChange={setTimePeriod}
              />
            </div>

            <AnimatePresence>
              {flaggedNotification && (
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="ml-8"
                >
                  <FlaggedTransactionsWidget
                    notification={flaggedNotification}
                    onConfirm={() => handleConfirmFlag(flaggedNotification)}
                    onDismiss={() => handleDismissInsight({ stopPropagation: () => { } }, flaggedNotification.id)}
                    onViewAll={() => setIsNotificationModalOpen(true)}
                  />
                </motion.div>
              )}
            </AnimatePresence>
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
                    className="absolute right-0 mt-2 z-[100] origin-top-right"
                  >
                    <NotificationsPanel
                      unreadCount={unreadCount}
                      onMarkAllAsRead={handleMarkAllAsRead}
                      allNotifications={allNotifications}
                      onNotificationClick={handleNotificationClick}
                      onDismissInsight={handleDismissInsight}
                    />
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
                  {user?.fullName || user?.full_name || ''}
                </span>
                <span className="text-[9px] text-gray-400 font-medium">
                  {user?.email || ''}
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
            healthScoreData={healthScoreData}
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
        notifications={flaggedNotifications}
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
