import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { ChevronLeft, ChevronRight, X, Calendar, DollarSign, RefreshCw, CreditCard, Target, TrendingUp, Receipt } from 'lucide-react';
import { CashFlowService } from '../../services/api/cashFlowService';
import { useBills } from '../../hooks/useBills';
import { useGoals } from '../../hooks/useGoals';
// Remove component-level transactions fetch; use context to avoid duplicate requests
// Removed useFinancialData import - using centralized context instead
import { useAuth } from '../../services/auth/AuthContext';
import { useDashboardData } from '../../hooks/useDashboardData';
import { useFinancialDataContext } from '../../contexts/FinancialDataContext';
import apiClient from '../../services/api/apiClient';
import userService from '../../services/api/userService';
import { BillService } from '../../services/api/billService';

const CalendarPopup = React.memo(function CalendarPopup({ 
  isOpen, 
  onClose, 
  currentBalance = 0,
  plaidAccounts: propsPlaidAccounts,
  plaidTotalBalance: propsPlaidTotalBalance,
  plaidDerivedData: propsPlaidDerivedData,
  plaidLoading: propsPlaidLoading,
  plaidError: propsPlaidError
}) {
  // Refs to prevent multiple executions
  const hasInitialized = useRef(false);
  const isFetchingData = useRef(false);
  const lastFetchTime = useRef(0);
  const fetchTimeoutRef = useRef(null);
  
  const [currentDate, setCurrentDate] = useState(new Date());
  const [jumpMonth, setJumpMonth] = useState(new Date().getMonth());
  const [jumpYear, setJumpYear] = useState(new Date().getFullYear());
  const [forecastData, setForecastData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedDay, setSelectedDay] = useState(null);
  const [showDayDetailsModal, setShowDayDetailsModal] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [upcomingBills, setUpcomingBills] = useState([]);
  const [upcomingBillsLoading, setUpcomingBillsLoading] = useState(false);
  
  // Real data hooks (same pattern as CashFlow page)
  const { isAuthenticated } = useAuth();
  const { bills: directBills, loading: directBillsLoading } = useBills({}, isAuthenticated);
  const { data: billsDataRaw, loading: billsLoading } = useBills({}, isAuthenticated);
  const { goals, loading: goalsLoading } = useGoals({}, isAuthenticated);
  // Use centralized financial data instead of separate API calls
  const {
    plaidAccounts: calendarPlaidAccounts,
    plaidTotalBalance: calendarPlaidTotalBalance,
    plaidDerivedData: calendarPlaidDerivedData,
    plaidLoading: calendarPlaidLoading,
    plaidError: calendarPlaidError,
    receipts: contextReceipts,
    transactions: contextTransactions,
    transactionsLoading
  } = useFinancialDataContext();

  // Use centralized financial data instead of separate hook
  const financialSummary = calendarPlaidDerivedData;
  const derivedData = calendarPlaidDerivedData;
  const financialLoading = calendarPlaidLoading;
  
  // Use empty defaults for missing data
  const realAnalytics = {};
  const financialGoals = [];
  const financialBills = [];
  const { 
    financialSummary: dashboardSummary, 
    transactions: dashboardTransactions, 
    analytics: dashboardAnalytics,
    isLoading: dashboardLoading 
  } = useDashboardData();

  // Also load Plaid time-bound transactions for the displayed month using TransactionService params
  const monthRange = React.useMemo(() => {
    const start = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const end = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
    return {
      startDate: start.toISOString().split('T')[0],
      endDate: end.toISOString().split('T')[0]
    };
  }, [currentDate]);

  // When accounts change or a disconnect occurs, trigger a reload of month transactions
  const [txRefreshTick, setTxRefreshTick] = React.useState(0);
  React.useEffect(() => {
    const handler = () => setTxRefreshTick(prev => prev + 1);
    window.addEventListener('ankfin:transactions:refresh', handler);
    return () => window.removeEventListener('ankfin:transactions:refresh', handler);
  }, []);

  // Fetch Plaid-backed transactions directly like SmartNudges does
  const [plaidMonthTransactions, setPlaidMonthTransactions] = React.useState([]);
  const [monthTxLoading, setMonthTxLoading] = React.useState(false);
  React.useEffect(() => {
    if (!isAuthenticated) return;
    let isCancelled = false;
    (async () => {
      setMonthTxLoading(true);
      try {
        console.log('🔄 CalendarPopup: Fetching month transactions for:', monthRange);
        let endpoint = `/transactions?limit=1000&offset=0&startDate=${encodeURIComponent(monthRange.startDate)}&endDate=${encodeURIComponent(monthRange.endDate)}&sortBy=date&sortOrder=desc`;
        let res;
        try {
          res = await apiClient.get(endpoint);
        } catch (err) {
          // Fallback without start/end if server rejects
          endpoint = `/transactions?limit=1000&offset=0&sortBy=date&sortOrder=desc`;
          res = await apiClient.get(endpoint);
        }
        const list = res?.data?.data?.transactions || res?.data?.transactions || res?.data?.data || [];
        console.log('✅ CalendarPopup: Fetched month transactions:', Array.isArray(list) ? list.length : 0, list);
        if (!isCancelled) setPlaidMonthTransactions(Array.isArray(list) ? list : []);
      } catch (e) {
        console.error('❌ CalendarPopup: Error fetching month transactions:', e);
        if (!isCancelled) setPlaidMonthTransactions([]);
      } finally {
        if (!isCancelled) setMonthTxLoading(false);
      }
    })();
    return () => { isCancelled = true; };
  }, [monthRange.startDate, monthRange.endDate, isAuthenticated, txRefreshTick]);

  // Prefer props (from Dashboard) over local hook to keep parity with tiles
  const effectivePlaidAccounts = propsPlaidAccounts ?? calendarPlaidAccounts;
  const effectivePlaidTotalBalance = propsPlaidTotalBalance ?? calendarPlaidTotalBalance;
  const effectivePlaidDerivedData = propsPlaidDerivedData ?? calendarPlaidDerivedData;
  const effectivePlaidLoading = propsPlaidLoading ?? calendarPlaidLoading;
  const effectivePlaidError = propsPlaidError ?? calendarPlaidError;

  // Build quick lookup sets for active accounts to filter transactions
  const allowedAccountIds = React.useMemo(() => new Set((effectivePlaidAccounts || []).map(a => a.account_id || a.id).filter(Boolean)), [effectivePlaidAccounts]);
  const allowedItemIds = React.useMemo(() => new Set((effectivePlaidAccounts || []).map(a => a.item_id || a.plaid_item_id || a.itemId).filter(Boolean)), [effectivePlaidAccounts]);

  // Combine and normalize all data sources (same as Split Engine)
  const allBills = useMemo(() => {
    const combined = [];
    
    // Add bills from direct useBills hook (primary source)
    if (Array.isArray(directBills)) {
      console.log('🔍 CalendarPopup: directBills from useBills:', directBills);
      combined.push(...directBills);
    }
    
    // Add bills from secondary useBills hook
    if (billsDataRaw) {
      console.log('🔍 CalendarPopup: billsDataRaw:', billsDataRaw);
      if (Array.isArray(billsDataRaw)) combined.push(...billsDataRaw);
      else if (Array.isArray(billsDataRaw?.bills)) combined.push(...billsDataRaw.bills);
      else if (Array.isArray(billsDataRaw?.data)) combined.push(...billsDataRaw.data);
      else if (Array.isArray(billsDataRaw?.results)) combined.push(...billsDataRaw.results);
    }
    
    // Add bills from financial data
    if (Array.isArray(financialBills)) {
      console.log('🔍 CalendarPopup: financialBills:', financialBills);
      combined.push(...financialBills);
    }
    
    // Add upcoming bills for current month only (compute current month locally)
    const todayLocal = new Date();
    const isCurrentMonthLocal =
      currentDate.getMonth() === todayLocal.getMonth() &&
      currentDate.getFullYear() === todayLocal.getFullYear();
    if (isCurrentMonthLocal && Array.isArray(upcomingBills) && upcomingBills.length > 0) {
      console.log('🔍 CalendarPopup: Adding upcoming bills for current month:', upcomingBills);
      combined.push(...upcomingBills);
    }
    
    // Remove duplicates based on id
    const unique = combined.filter((bill, index, self) => 
      index === self.findIndex(b => b.id === bill.id)
    );
    
    console.log('🔍 CalendarPopup: Final allBills array:', unique.length, 'bills:', unique);
    return unique;
  }, [directBills, billsDataRaw, financialBills, upcomingBills, currentDate]);

  const allGoals = useMemo(() => {
    const combined = [
      ...(Array.isArray(goals) ? goals : []),
      ...(Array.isArray(financialGoals) ? financialGoals : [])
    ];
    // Remove duplicates based on id
    const unique = combined.filter((goal, index, self) => 
      index === self.findIndex(g => g.id === goal.id)
    );
    return unique;
  }, [goals, financialGoals]);

  const allTransactions = useMemo(() => {
    console.log('🔍 CalendarPopup: Transaction data sources:');
    console.log('  - contextTransactions:', Array.isArray(contextTransactions) ? contextTransactions.length : 0);
    console.log('  - dashboardTransactions:', dashboardTransactions?.length || 0, dashboardTransactions);
    console.log('  - transactionsLoading:', transactionsLoading);
    console.log('  - isAuthenticated:', isAuthenticated);
    
    // Try to get transactions from multiple sources
    let transactions = [];
    
    // Primary source: context transactions (already de-duped and merged)
    if (Array.isArray(contextTransactions) && contextTransactions.length > 0) {
      // Use only context transactions as the primary unified source
      transactions = contextTransactions;
    }
    
    // Secondary source: dashboardTransactions
    if (Array.isArray(dashboardTransactions) && dashboardTransactions.length > 0) {
      transactions = [...transactions, ...dashboardTransactions];
    }

    // Tertiary source: transactions fetched directly for viewed month
    if (Array.isArray(plaidMonthTransactions) && plaidMonthTransactions.length > 0) {
      const start = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      const end = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0, 23, 59, 59);
      const monthPlaid = plaidMonthTransactions.filter(tx => {
        const d = new Date(tx.date || tx.createdAt || tx.transaction_date);
        return d >= start && d <= end;
      });
      transactions = [...transactions, ...monthPlaid];
    }
    
    // Tertiary source: check if transactions are nested in other data
    if (transactions.length === 0) {
      console.log('🔍 CalendarPopup: No transactions found, checking nested data...');
      // Check if transactions are in the response data structure
      if (contextTransactions && typeof contextTransactions === 'object' && contextTransactions.data) {
        console.log('🔍 CalendarPopup: Found nested transactions in realTransactions.data');
        transactions = Array.isArray(contextTransactions.data) ? contextTransactions.data : [];
      }
    }
    
    console.log('🔍 CalendarPopup: Combined transactions before deduplication:', transactions.length);
    
    // Filter by active accounts (account_id or item_id) to drop removed connections if sets are provided
    if (allowedAccountIds.size > 0 || allowedItemIds.size > 0) {
      transactions = transactions.filter(tx => {
        const txAccountId = tx.account_id || tx.accountId || tx.account?.account_id || tx.account?.id || null;
        const txItemId = tx.item_id || tx.plaid_item_id || tx.itemId || tx.account?.item_id || null;
        if (txAccountId && allowedAccountIds.size > 0) return allowedAccountIds.has(txAccountId);
        if (txItemId && allowedItemIds.size > 0) return allowedItemIds.has(txItemId);
        return false;
      });
    }
    
    // Remove duplicates based on id
    const unique = transactions.filter((tx, index, self) => {
      const key = tx.id || `${tx.date || tx.createdAt || tx.transaction_date}-${tx.amount}-${tx.description || tx.merchant || ''}`;
      return index === self.findIndex(t => (t.id || `${t.date || t.createdAt || t.transaction_date}-${t.amount}-${t.description || t.merchant || ''}`) === key);
    });
    
    console.log('🔍 CalendarPopup: Final allTransactions array:', unique.length, 'transactions');
    if (unique.length > 0) {
      console.log('🔍 CalendarPopup: Sample transactions:', unique.slice(0, 1));
    } else {
      console.log('⚠️ CalendarPopup: No transactions found from any source!');
    }
    
    return unique;
  }, [contextTransactions, dashboardTransactions, transactionsLoading, isAuthenticated, currentDate, plaidMonthTransactions, allowedAccountIds, allowedItemIds]);

  const allAnalytics = useMemo(() => {
    return {
      ...realAnalytics,
      ...dashboardAnalytics,
      ...derivedData
    };
  }, [realAnalytics, dashboardAnalytics, derivedData]);

  // Fetch user profile data
  const fetchUserProfile = useCallback(async () => {
    if (!isAuthenticated) return;
    
    try {
      console.log('🔍 CalendarPopup: Fetching user profile...');
      const response = await userService.getProfile();
      if (response.success && response.data) {
        console.log('✅ CalendarPopup: User profile loaded:', response.data);
        setUserProfile(response.data);
      } else {
        console.warn('⚠️ CalendarPopup: User profile response missing data');
      }
    } catch (error) {
      console.error('❌ CalendarPopup: Error fetching user profile:', error);
    }
  }, [isAuthenticated]);

  const fetchForecastData = useCallback(async () => {
    // Prevent multiple simultaneous fetches
    if (isFetchingData.current) {
      console.log('🚫 CalendarPopup: Already fetching forecast data, skipping...');
      return;
    }
    
    // Rate limiting: prevent fetching more than once per 5 seconds
    const now = Date.now();
    if (now - lastFetchTime.current < 5000) {
      console.log('🚫 CalendarPopup: Rate limited, skipping forecast fetch...');
      return;
    }
    
    isFetchingData.current = true;
    lastFetchTime.current = now;
    setLoading(true);
    
    try {
      console.log('🚀 CalendarPopup: Fetching live forecast data for month:', currentDate.getMonth() + 1, currentDate.getFullYear());
      
      // Fetch daily forecast data for the current month
      const response = await CashFlowService.getForecast({
        forecastPeriod: 'daily',
        period: 'monthly',
        startDate: new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).toISOString().split('T')[0],
        endDate: new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).toISOString().split('T')[0],
        includeIncomePrediction: true,
        includeExpensePrediction: true,
        includeRunwayDays: true
      });
      
      console.log('✅ CalendarPopup: Live forecast response:', response.data);
      // Override/augment balances with live Plaid when present
      const liveBalance = (effectivePlaidTotalBalance && effectivePlaidTotalBalance > 0)
        ? effectivePlaidTotalBalance
        : (response.data?.currentBalance ?? currentBalance);
      setForecastData({ 
        ...response.data, 
        currentBalance: liveBalance,
        plaid: {
          accounts: effectivePlaidAccounts || [],
          totalBalance: effectivePlaidTotalBalance || 0,
          derived: effectivePlaidDerivedData || {},
          loading: effectivePlaidLoading,
          error: effectivePlaidError
        }
      });
      setLastUpdated(new Date());
    } catch (error) {
      console.error('❌ CalendarPopup: Error fetching live forecast data:', error);
      // Set fallback data with current balance
      setForecastData({
        forecast: [],
        currentBalance: (effectivePlaidTotalBalance && effectivePlaidTotalBalance > 0) ? effectivePlaidTotalBalance : currentBalance,
        predictedBalance: currentBalance
      });
      setLastUpdated(new Date());
    } finally {
      setLoading(false);
      isFetchingData.current = false;
    }
  }, [currentDate]);

  // Optimized data fetching with comprehensive guards
  useEffect(() => {
    // Only run if popup is open and not already initialized
    if (!isOpen || hasInitialized.current) {
      return;
    }
    
    // Clear any existing timeout
    if (fetchTimeoutRef.current) {
      clearTimeout(fetchTimeoutRef.current);
    }
    
    // Debounce the fetch to prevent rapid successive calls
    fetchTimeoutRef.current = setTimeout(() => {
      if (!isFetchingData.current && !loading) {
        console.log('🚀 CalendarPopup: Initializing data fetch...');
        hasInitialized.current = true;
        fetchForecastData();
        fetchUserProfile();
      }
    }, 100);
    
    // Cleanup function
    return () => {
      if (fetchTimeoutRef.current) {
        clearTimeout(fetchTimeoutRef.current);
      }
    };
  }, [isOpen, fetchForecastData, fetchUserProfile]);
  
  // Reset initialization when popup closes
  useEffect(() => {
    if (!isOpen) {
      hasInitialized.current = false;
      isFetchingData.current = false;
    }
  }, [isOpen]);

  const navigateMonth = (direction) => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(prev.getMonth() + direction);
      return newDate;
    });
  };


  const handleMonthYearApply = () => {
    const safeYear = Number(jumpYear);
    const safeMonth = Number(jumpMonth);
    if (Number.isNaN(safeYear) || Number.isNaN(safeMonth)) return;
    setCurrentDate(new Date(safeYear, safeMonth, 1));
  };

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    
    // Add all days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(day);
    }
    
    return days;
  };

  // NEW: Build event list for a single day (no per-day averaging)
  const getEventsForDay = (day) => {
    const events = [];
    const dayStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    const dayEnd = new Date(currentDate.getFullYear(), currentDate.getMonth(), day, 23, 59, 59);
    
    // Bills due exactly on this day
      allBills.forEach(bill => {
        const due = new Date(bill.due_date || bill.dueDate || bill.nextDueDate);
        if (due >= dayStart && due <= dayEnd) {
          const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
          events.push({ kind: 'bill', label: bill.name || 'Bill', amount: amount, color: 'red' });
        }
      });

    // Goal autopay/contribution on its configured day of month
      allGoals.forEach(goal => {
        const contributionDay = goal.contribution_day || goal.contributionDay || 1;
        const isContributionToday = day === contributionDay;
        const targetDate = goal.target_date ? new Date(goal.target_date) : null;
        const isActive = !targetDate || targetDate >= dayStart;
        if (isContributionToday && isActive) {
          const amount = goal.monthly_contribution || goal.monthlyContribution || 0;
          if (amount > 0) events.push({ kind: 'goal', label: goal.title || goal.name || 'Goal', amount, color: 'red' });
        }
      });

    // Transactions on this day (credit = green, debit/expense = red)
    // Always show transactions for the viewed month, regardless of past/current/future
      const txs = allTransactions.filter(tx => {
        const t = new Date(tx.date || tx.createdAt || tx.transaction_date);
        return t >= dayStart && t <= dayEnd;
      });
      txs.forEach(tx => {
        const raw = Number(tx.amount || 0) || 0;
        const type = String(tx.type || tx.transaction_type || tx.tx_type || '').toLowerCase();
        // Normalize sign by type; fallback to sign of amount
        let signed = raw;
        if (type === 'credit' || type === 'income' || type === 'deposit') signed = Math.abs(raw);
        else if (type === 'debit' || type === 'expense' || type === 'payment' || type === 'withdrawal') signed = -Math.abs(raw);
        const isCredit = signed >= 0;
        events.push({ kind: 'transaction', label: tx.description || tx.merchant || 'Transaction', amount: Math.abs(signed), color: isCredit ? 'green' : 'red', direction: isCredit ? 'in' : 'out' });
      });

    // Receipts captured on this day (from FinancialDataContext)
    // Always show receipts for the viewed month
      const receipts = (contextReceipts || []).filter(r => {
        const d = new Date(r.date || r.uploadDate || r.createdAt);
        return d >= dayStart && d <= dayEnd;
      });
      receipts.forEach(r => {
        const amount = typeof r.amount === 'string' ? parseFloat(r.amount) : (r.amount || 0);
        if (amount) events.push({ 
          kind: 'receipt', 
          label: r.vendorName || r.merchant || 'Receipt Captured', 
          amount: Math.abs(amount), 
          color: 'blue', // Blue color to distinguish from transactions
          icon: 'receipt' // Add icon identifier
        });
      });

    return events;
  };

  // Debug function to log real data
  const debugRealData = () => {
    console.log('🔍 CalendarPopup Debug - Real Data:');
    console.log('📊 Financial Summary:', financialSummary);
    console.log('💰 Derived Data:', derivedData);
    console.log('📈 Analytics:', realAnalytics);
    console.log('💳 Bills:', allBills);
    console.log('🎯 Goals:', allGoals);
    console.log('💸 Transactions:', allTransactions);
  };

  // Call debug function when component mounts
  React.useEffect(() => {
    if (isOpen) {
      debugRealData();
      console.log('🔍 CalendarPopup: Receipt data from context:', {
        receiptsCount: contextReceipts?.length || 0,
        receipts: contextReceipts?.slice(0, 3) || [] // Show first 3 receipts for debugging
      });
    }
  }, [isOpen, allBills, allGoals, allTransactions, financialSummary, contextReceipts]);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const days = getDaysInMonth(currentDate);
  const today = new Date();
  const isCurrentMonth = currentDate.getMonth() === today.getMonth() && 
                        currentDate.getFullYear() === today.getFullYear();

  // Fetch upcoming bills for current month only
  React.useEffect(() => {
    if (!isAuthenticated || !isOpen) return;
    
    // Only fetch upcoming bills if viewing the current month
    if (isCurrentMonth) {
      const fetchUpcomingBills = async () => {
        setUpcomingBillsLoading(true);
        try {
          console.log('🔄 CalendarPopup: Fetching upcoming bills for current month...');
          const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
          const daysRemaining = daysInMonth - today.getDate() + 1;
          const response = await BillService.getUpcomingBills({ days: Math.max(daysRemaining, 30) });
          
          let bills = [];
          if (response.data && response.data.success) {
            if (Array.isArray(response.data.data)) {
              bills = response.data.data;
            } else if (Array.isArray(response.data.data.bills)) {
              bills = response.data.data.bills;
            } else if (Array.isArray(response.data.data.results)) {
              bills = response.data.data.results;
            }
          }
          
          // Filter to only include bills within the current month
          const monthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
          const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0, 23, 59, 59);
          bills = bills.filter(bill => {
            const due = new Date(bill.due_date || bill.dueDate || bill.nextDueDate);
            return due >= monthStart && due <= monthEnd;
          });
          
          console.log('✅ CalendarPopup: Processed upcoming bills for current month:', bills.length, bills);
          setUpcomingBills(bills);
        } catch (error) {
          console.error('❌ CalendarPopup: Error fetching upcoming bills:', error);
          setUpcomingBills([]);
        } finally {
          setUpcomingBillsLoading(false);
        }
      };
      
      fetchUpcomingBills();
    } else {
      // Clear upcoming bills when viewing other months
      setUpcomingBills([]);
    }
  }, [isAuthenticated, isOpen, isCurrentMonth, currentDate]);

  // Helper function to calculate filtered counts for the current month
  const getFilteredMonthCounts = React.useMemo(() => {
    const viewingMonth = currentDate.getMonth();
    const viewingYear = currentDate.getFullYear();
      const monthStart = new Date(viewingYear, viewingMonth, 1);
      const monthEnd = new Date(viewingYear, viewingMonth + 1, 0, 23, 59, 59);
      
        // Count bills due in this month
    const billsCount = allBills.filter(bill => {
          const due = new Date(bill.due_date || bill.dueDate || bill.nextDueDate);
          return due >= monthStart && due <= monthEnd;
        }).length;
        
        // Count goals with contributions in this month
    const goalsCount = allGoals.filter(goal => {
          const targetDate = goal.target_date ? new Date(goal.target_date) : null;
          const isActive = !targetDate || targetDate >= monthStart;
          return isActive;
        }).length;
        
    // Count transactions in this month (always show for all months)
        const monthTransactions = allTransactions.filter(tx => {
          const t = new Date(tx.date || tx.createdAt || tx.transaction_date);
          return t >= monthStart && t <= monthEnd;
        });
    const transactionsCount = monthTransactions.length;
        
        // Count receipts in this month
    const receiptsCount = (contextReceipts || []).filter(r => {
          const d = new Date(r.date || r.uploadDate || r.createdAt);
          return d >= monthStart && d <= monthEnd;
        }).length;
    
    return { billsCount, goalsCount, transactionsCount, receiptsCount };
  }, [currentDate, allBills, allGoals, allTransactions, contextReceipts]);

  // Build dayEvents map for the month (used to render colored badges in cells)
  const dayEvents = React.useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const result = {};
    for (let d = 1; d <= daysInMonth; d++) {
      result[d] = getEventsForDay(d);
    }
    return result;
  }, [currentDate, allBills, allGoals, allTransactions, derivedData]);

  // Helper to determine if a transaction is income (matches CashFlow detection)
  const isIncomeTransaction = (tx) => {
    const raw = Number(tx.amount || 0) || 0;
    const type = String(tx.type || tx.transaction_type || tx.tx_type || '').toLowerCase();
    const description = String(tx.description || tx.merchant || tx.name || '').toLowerCase();

    // Strong income signals from type
    if (type === 'income' || type === 'credit' || type === 'deposit' || type === 'refund') {
      return true;
    }
    // Strong expense signals from type
    if (type === 'debit' || type === 'expense' || type === 'payment' || type === 'purchase' || type === 'withdrawal') {
      return false;
    }

    // Look for income keywords
    if (
      description.includes('deposit') ||
      description.includes('salary') ||
      description.includes('payroll') ||
      description.includes('paycheck') ||
      description.includes('income') ||
      description.includes('refund') ||
      description.includes('interest') ||
      description.includes('dividend') ||
      description.includes('transfer in') ||
      description.includes('credit')
    ) {
      return true;
    }

    // Look for expense keywords
    if (
      description.includes('purchase') ||
      description.includes('payment') ||
      description.includes('bill') ||
      description.includes('fee') ||
      description.includes('charge') ||
      description.includes('withdrawal') ||
      description.includes('debit')
    ) {
      return false;
    }

    // Fallback: Plaid often represents income as negative amounts
    if (raw < 0) return true;

    // Default to expense if uncertain
    return false;
  };

  // Helper to fetch full, typed details for the selected day (for modal)
  const getDetailedEventsForSelectedDay = React.useCallback(() => {
    if (!selectedDay) return { bills: [], goals: [], transactions: [], receipts: [], creditsTotal: 0, debitsTotal: 0 };
    const events = dayEvents[selectedDay] || [];
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const dayStart = new Date(year, month, selectedDay);
    const dayEnd = new Date(year, month, selectedDay, 23, 59, 59);

    const billsForDay = allBills.filter(bill => {
      const due = new Date(bill.due_date || bill.dueDate || bill.nextDueDate);
      return due >= dayStart && due <= dayEnd;
    });
    const goalsForDay = allGoals.filter(goal => {
      const contributionDay = goal.contribution_day || goal.contributionDay || 1;
      const targetDate = goal.target_date ? new Date(goal.target_date) : null;
      const isActive = !targetDate || targetDate >= dayStart;
      return isActive && contributionDay === selectedDay;
    });
    const transactionsForDay = allTransactions.filter(tx => {
      const d = new Date(tx.date || tx.createdAt || tx.transaction_date);
      return d >= dayStart && d <= dayEnd;
    });
    const receiptsForDay = (contextReceipts || []).filter(r => {
      const d = new Date(r.date || r.uploadDate || r.createdAt);
      return d >= dayStart && d <= dayEnd;
    });

    // Totals by credit/debit using normalized sign and improved classification
    let creditsTotal = 0;
    let debitsTotal = 0;
    transactionsForDay.forEach(tx => {
      const raw = Number(tx.amount || 0) || 0;
      if (isIncomeTransaction(tx)) {
        creditsTotal += Math.abs(raw);
      } else {
        debitsTotal += Math.abs(raw);
      }
    });
    // Bills, goals, receipts treated as debits
    const addAmount = (n) => { if (n > 0) debitsTotal += n; };
    billsForDay.forEach(b => addAmount(typeof b.amount === 'string' ? parseFloat(b.amount) : (b.amount || 0)));
    goalsForDay.forEach(g => addAmount(g.monthly_contribution || g.monthlyContribution || 0));
    receiptsForDay.forEach(r => addAmount(typeof r.amount === 'string' ? parseFloat(r.amount) : (r.amount || 0)));

    return { bills: billsForDay, goals: goalsForDay, transactions: transactionsForDay, receipts: receiptsForDay, creditsTotal, debitsTotal, events };
  }, [selectedDay, currentDate, dayEvents, allBills, allGoals, allTransactions, contextReceipts]);

  return (
    <>
      {createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
          onClick={(e) => {
            if (e.target === e.currentTarget && typeof onClose === 'function') onClose();
          }}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[95vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top-right close button */}
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="absolute top-3 right-3 p-2 rounded-full hover:bg-gray-100"
              aria-label="Close"
              title="Close"
            >
              <X className="w-4 h-4" />
            </Button>
            {/* Header */}
          <div className="p-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                      <Calendar className="w-6 h-6 text-indigo-600" />
                      {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
                    </h2>
                    <p className="text-sm text-gray-600">
                      Your live financial forecast. Click any day for details.
                    </p>
                    {lastUpdated && (
                      <p className="text-xs text-gray-500 mt-1">
                        Last updated: {lastUpdated.toLocaleTimeString()}
                      </p>
                    )}
                    {/* Controls toolbar: moved to sit below title and above summary */}
                    <div className="mt-3">
                      <div className="flex items-center gap-2 md:gap-2.5 bg-white/70 backdrop-blur-sm ring-1 ring-gray-200 rounded-xl px-3 py-2 shadow-sm hover:shadow-md transition w-full flex-wrap md:flex-nowrap">
                        {/* Quick month/year selectors */}
                        <select
                          className="bg-white rounded-full text-sm px-3 py-1.5 ring-1 ring-gray-300 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                          value={jumpMonth}
                          onChange={(e) => setJumpMonth(Number(e.target.value))}
                          aria-label="Select month"
                        >
                          {monthNames.map((m, idx) => (
                            <option key={m} value={idx}>{m}</option>
                          ))}
                        </select>
                        <select
                          className="bg-white rounded-full text-sm px-3 py-1.5 ring-1 ring-gray-300 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                          value={jumpYear}
                          onChange={(e) => setJumpYear(Number(e.target.value))}
                          aria-label="Select year"
                        >
                          {(() => {
                            const years = [];
                            const base = new Date().getFullYear();
                            for (let y = base - 10; y <= base + 10; y++) years.push(y);
                            return years.map(y => <option key={y} value={y}>{y}</option>);
                          })()}
                        </select>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleMonthYearApply}
                          className="px-3 py-1.5 rounded-full shadow-sm text-sm bg-white hover:bg-gray-50 ring-1 ring-indigo-200 text-indigo-700"
                          title="Go to month/year"
                        >
                          Go
                        </Button>

                        <span className="hidden md:block w-px h-6 bg-gray-200" />

                        {/* Toolbar actions on the right */}
                        <div className="ml-auto shrink-0 flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={fetchForecastData}
                            disabled={loading}
                            className="p-2 rounded-full shadow-sm bg-white hover:bg-gray-50 ring-1 ring-gray-200"
                            title="Refresh live data"
                          >
                            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigateMonth(-1)}
                            className="p-2 rounded-full shadow-sm bg-white hover:bg-gray-50 ring-1 ring-gray-200"
                            title="Previous month"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigateMonth(1)}
                            className="p-2 rounded-full shadow-sm bg-white hover:bg-gray-50 ring-1 ring-gray-200"
                            title="Next month"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </Button>
                          {/* Close button moved to top-right of modal */}
                        </div>
                      </div>
                    </div>
                    
                    {/* Real Data Summary */}
                    <div className="mt-3 flex flex-wrap gap-4 text-xs">
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                        <span className="text-gray-600">{getFilteredMonthCounts.billsCount} bills</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span className="text-gray-600">{getFilteredMonthCounts.goalsCount} goals</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <span className="text-gray-600">
                          {getFilteredMonthCounts.transactionsCount} transactions
                        </span>
                        {(() => {
                          // Use filtered transaction data for income/expense breakdown
                          if (getFilteredMonthCounts.transactionsCount > 0) {
                            const viewingMonth = currentDate.getMonth();
                            const viewingYear = currentDate.getFullYear();
                              const monthStart = new Date(viewingYear, viewingMonth, 1);
                              const monthEnd = new Date(viewingYear, viewingMonth + 1, 0, 23, 59, 59);
                              
                            // Always include all transactions for the viewed month
                            const monthTransactions = allTransactions.filter(tx => {
                                  const t = new Date(tx.date || tx.createdAt || tx.transaction_date);
                                  return t >= monthStart && t <= monthEnd;
                                });
                            
                            const incomeCount = monthTransactions.filter(tx => (Number(tx.amount) || 0) > 0 || String(tx.type || tx.transaction_type || '').toLowerCase() === 'credit').length;
                            const expenseCount = monthTransactions.filter(tx => (Number(tx.amount) || 0) < 0 || String(tx.type || tx.transaction_type || '').toLowerCase() === 'debit').length;
                            
                            return (
                              <span className="text-xs text-gray-500">
                                ({incomeCount} income, {expenseCount} expenses)
                              </span>
                            );
                          }
                          return null;
                        })()}
                      </div>
                      {/* Plaid summary chips */}
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 bg-indigo-500 rounded-full"></div>
                        <span className="text-gray-600">
                          {(calendarPlaidAccounts?.length || 0)} account{(calendarPlaidAccounts?.length || 0) === 1 ? '' : 's'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                        <span className="text-gray-600">
                          Total: {formatCurrency(calendarPlaidTotalBalance || 0)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
                
              </div>
            </div>

            {/* Calendar Content */}
            <div className="p-6 flex-1 overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Day Headers */}
                  <div className="grid grid-cols-7 gap-1 mb-2">
                    {dayNames.map(day => (
                      <div key={day} className="p-2 text-center text-sm font-medium text-gray-500">
                        {day}
                      </div>
                    ))}
                  </div>

                  {/* Calendar Grid */}
                  <div className="grid grid-cols-7 gap-1 mb-6 min-h-[400px]">
                    {days.map((day, index) => {
                      if (!day) {
                        return <div key={index} className="h-20" />;
                      }

                      const events = dayEvents[day] || [];
                      const hasDebit = events.some(e => e.color === 'red');
                      const hasCredit = events.some(e => e.color === 'green');
                      const hasReceipt = events.some(e => e.kind === 'receipt');
                      const isToday = isCurrentMonth && day === today.getDate();
                      const isSelected = selectedDay === day;
                      
                      return (
                        <motion.div
                          key={day}
                          className={`relative h-20 p-2 rounded-lg border-2 cursor-pointer transition-all duration-200 hover:shadow-md ${
                            isToday 
                              ? 'border-indigo-500 bg-indigo-50' 
                              : isSelected 
                                ? 'border-purple-500 bg-purple-50' 
                                : 'border-gray-200'
                          } ${
                            hasCredit ? 'hover:bg-green-50 hover:border-green-300' : hasDebit ? 'hover:bg-red-50 hover:border-red-300' : 'hover:bg-gray-50 hover:border-gray-300'
                          }`}
                          onClick={() => {
                            setSelectedDay(day);
                            setShowDayDetailsModal(true);
                          }}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                        >
                          <div className="flex flex-col h-full">
                            <div className={`text-sm font-medium ${
                              isToday ? 'text-indigo-700' : 'text-gray-900'
                            }`}>
                              {day}
                            </div>
                            {/* Event markers from dayEvents */}
                            {events.length > 0 ? (
                                <div className="absolute top-1 right-1 flex items-center gap-1">
                                {events.filter(e => e.color === 'red').length > 0 && (
                                  <span className="inline-block w-2 h-2 rounded-full bg-red-500" title={`${events.filter(e => e.color === 'red').length} debits`} />
                                )}
                                {events.filter(e => e.color === 'green').length > 0 && (
                                  <span className="inline-block w-2 h-2 rounded-full bg-green-500" title={`${events.filter(e => e.color === 'green').length} credits`} />
                                )}
                                {events.filter(e => e.kind === 'receipt').length > 0 && (
                                  <Receipt className="w-3 h-3 text-blue-500" title={`${events.filter(e => e.kind === 'receipt').length} receipts captured`} />
                                )}
                                </div>
                            ) : null}
                            <div className="flex-1 flex items-end">
                              {events.length > 0 && (
                                <div className="space-y-0.5">
                                  {events.slice(0,2).map((e, idx) => (
                                    <div key={idx} className={`text-xs ${
                                      e.color === 'green' ? 'text-green-700' : 
                                      e.color === 'blue' ? 'text-blue-700' : 
                                      'text-red-700'
                                    }`}>
                                      {e.kind === 'receipt' ? '📄' : e.color === 'green' ? '+' : '-'}{formatCurrency(e.amount)}
                                    </div>
                                  ))}
                                  {events.length > 2 && (
                                    <div className="text-[10px] text-gray-500">+{events.length - 2} more</div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>

                          <div className="flex items-center justify-between p-4 border-b flex-shrink-0">
                            <div className="flex items-center gap-2">
                              <DollarSign className="w-5 h-5 text-indigo-600" />
                              <h3 className="text-base font-semibold text-gray-900">
                                {monthNames[currentDate.getMonth()]} {selectedDay}, {currentDate.getFullYear()}
                              </h3>
                            </div>
                            <Button variant="ghost" size="sm" className="p-2" onClick={() => setShowDayDetailsModal(false)}>
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                          <div className="flex-1 overflow-y-auto p-4" style={{
                            scrollbarWidth: 'thin',
                            scrollbarColor: '#d1d5db #f3f4f6'
                          }}>
                              {(() => {
                              const details = getDetailedEventsForSelectedDay();
                              return (
                                <div className="mb-4">
                                  <div className="text-sm text-gray-600">Totals</div>
                                  <div className="flex items-baseline gap-4">
                                    <div className="text-xl font-bold text-green-600">
                                      +{formatCurrency(details.creditsTotal)}
                                    </div>
                                    <div className="text-xl font-bold text-red-600">
                                      -{formatCurrency(details.debitsTotal)}
                                    </div>
                                  </div>
                                </div>
                              );
                            })()}
                          {/* Plaid accounts snapshot */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div className="bg-white p-4 rounded-lg border">
                              <div className="text-sm text-gray-600 mb-2">Plaid total balance</div>
                              <div className="text-xl font-semibold text-gray-900">
                                {formatCurrency(calendarPlaidTotalBalance || 0)}
                              </div>
                              {calendarPlaidLoading && (
                                <div className="text-xs text-gray-500 mt-1">Fetching accounts…</div>
                              )}
                              {calendarPlaidError && (
                                <div className="text-xs text-red-600 mt-1">{String(calendarPlaidError)}</div>
                              )}
                            </div>
                            <div className="bg-white p-4 rounded-lg border">
                              <div className="text-sm text-gray-600 mb-2">Accounts</div>
                              <div className="space-y-2 max-h-36 overflow-y-auto">
                                {(calendarPlaidAccounts || []).map((acc, idx) => (
                                  <div key={acc.account_id || acc.id || idx} className="flex justify-between text-sm">
                                    <div className="text-gray-700">
                                      {acc.institution_name || 'Bank'} • {acc.account_name || acc.name || 'Account'}
                                    </div>
                                    <div className="font-medium text-gray-900">
                                      {formatCurrency(acc.current_balance || acc.balance || 0)}
                                    </div>
                                  </div>
                                ))}
                                {(calendarPlaidAccounts?.length || 0) === 0 && (
                                  <div className="text-xs text-gray-500">No linked accounts</div>
                                )}
                              </div>
                            </div>
                          </div>
                            <div className="grid grid-cols-1 gap-4">
                              {/* Bills for this day */}
                              {(() => {
                                const { bills: billsForDay } = getDetailedEventsForSelectedDay();
                                return billsForDay.length > 0 ? (
                                  <div className="bg-white p-4 rounded-lg border border-red-200">
                                    <div className="flex items-center gap-2 mb-3">
                                      <CreditCard className="w-4 h-4 text-red-500" />
                                      <h4 className="font-semibold text-gray-900">Bills Due ({billsForDay.length})</h4>
                                    </div>
                                    <div className="space-y-3">
                                      {billsForDay.map((bill, index) => {
                                        const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
                                        const isPaid = bill.is_paid || bill.isPaid || bill.status === 'paid';
                                        
                                        return (
                                          <div key={bill.id || index} className={`p-2 rounded border-l-4 ${
                                            isPaid ? 'border-l-green-400 bg-green-50' : 'border-l-red-400 bg-red-50'
                                          }`}>
                                            <div className="flex justify-between items-start">
                                              <div className="flex-1">
                                                <div className="flex items-center gap-2">
                                                  <span className="font-medium text-gray-900">
                                                    {bill.name || bill.vendor || 'Bill'}
                                                  </span>
                                                  {isPaid && (
                                                    <span className="px-1.5 py-0.5 text-xs bg-green-100 text-green-700 rounded">
                                                      Paid
                                                    </span>
                                                  )}
                                                  {bill.autopay_enabled && (
                                                    <span className="px-1.5 py-0.5 text-xs bg-blue-100 text-blue-700 rounded">
                                                      Auto
                                                    </span>
                                                  )}
                                                </div>
                                                <div className="text-xs text-gray-600 mt-1">
                                                  {bill.category || 'Other'} • {bill.frequency || 'Monthly'}
                                                </div>
                                                {bill.vendor && bill.vendor !== bill.name && (
                                                  <div className="text-xs text-gray-500">
                                                    {bill.vendor}
                                                  </div>
                                                )}
                                              </div>
                                              <div className="text-right">
                                                <div className={`font-semibold ${isPaid ? 'text-green-600' : 'text-red-600'}`}>
                                                  -{formatCurrency(amount)}
                                                </div>
                                              </div>
                                            </div>
                                          </div>
                                        );
                                      })}
                                      <div className="border-t pt-2 mt-2">
                                        <div className="flex justify-between items-center text-sm font-semibold">
                                          <span className="text-gray-900">Total Bills Due:</span>
                                          <span className="text-red-600">
                                            -{formatCurrency(billsForDay.reduce((sum, bill) => {
                                              const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
                                              return sum + amount;
                                            }, 0))}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                ) : null;
                              })()}
                              
                              {/* Transactions for this day */}
                              {(() => {
                                const { transactions: transactionsForDay } = getDetailedEventsForSelectedDay();
                                return transactionsForDay.length > 0 ? (
                                  <div className="bg-white p-4 rounded-lg border border-blue-200">
                              <div className="flex items-center gap-2 mb-3">
                                <Receipt className="w-4 h-4 text-blue-500" />
                                <h4 className="font-semibold text-gray-900">Transactions ({transactionsForDay.length})</h4>
                                <div className="ml-auto text-xs text-gray-500">
                                  {(() => {
                                    const incomeCount = transactionsForDay.filter(tx => isIncomeTransaction(tx)).length;
                                    const expenseCount = transactionsForDay.length - incomeCount;
                                    return `${incomeCount} income, ${expenseCount} expenses`;
                                  })()}
                                </div>
                              </div>
                                    <div className="space-y-2 max-h-64 overflow-y-auto">
                                      {transactionsForDay.slice(0, 8).map((tx, index) => {
                                        const rawAmount = Number(tx.amount || 0) || 0;
                                        const isIncome = isIncomeTransaction(tx);
                                        const amount = Math.abs(rawAmount);
                                        const category = tx.category || tx.category_name || tx.subcategory || 'Other';
                                        const accountName = tx.account_name || tx.accountName || 'Account';
                                        const merchant = tx.merchant || tx.name || tx.description || 'Transaction';
                                        
                                        return (
                                          <div
                                            key={tx.id || index}
                                            className={`p-3 rounded-lg border-l-4 shadow-sm ${
                                              isIncome
                                                ? 'border-l-green-400 bg-green-50'
                                                : 'border-l-red-400 bg-red-50'
                                            }`}
                                          >
                                            <div className="flex justify-between items-start">
                                              <div className="flex-1 min-w-0">
                                                <div className="font-medium text-gray-900 text-sm truncate">
                                                  {merchant}
                                                </div>
                                                <div className="text-xs text-gray-600 mt-1">
                                                  {category}
                                                  {accountName && ` • ${accountName}`}
                                                </div>
                                                <div className="text-xs text-gray-500 mt-1">
                                                  {new Date(tx.date || tx.createdAt || tx.transaction_date).toLocaleTimeString('en-US', {
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                  })}
                                                </div>
                                              </div>
                                              <div className="text-right ml-3">
                                                <div
                                                  className={`font-semibold text-sm ${
                                                    isIncome ? 'text-green-600' : 'text-red-600'
                                                  }`}
                                                >
                                                  {isIncome ? '+' : '-'}
                                                  {formatCurrency(amount)}
                                                </div>
                                                {tx.isRecurring && (
                                                  <div className="text-xs text-purple-600 mt-1">
                                                    🔄 Recurring
                                                  </div>
                                                )}
                                              </div>
                                            </div>
                                          </div>
                                        );
                                      })}
                                      {transactionsForDay.length > 8 && (
                                        <div className="text-center py-3 bg-gray-50 rounded-lg">
                                          <div className="text-sm text-gray-600 font-medium">
                                            +{transactionsForDay.length - 8} more transactions
                                          </div>
                                          <div className="text-xs text-gray-500 mt-1">
                                            Click to view all transactions for this day
                                          </div>
                                        </div>
                                      )}
                                      <div className="border-t pt-3 mt-3">
                                        {(() => {
                                          const incomeTotal = transactionsForDay
                                            .filter(tx => isIncomeTransaction(tx))
                                            .reduce(
                                              (sum, tx) => sum + Math.abs(Number(tx.amount) || 0),
                                              0
                                            );
                                          const expenseTotal = transactionsForDay
                                            .filter(tx => !isIncomeTransaction(tx))
                                            .reduce(
                                              (sum, tx) => sum + Math.abs(Number(tx.amount) || 0),
                                              0
                                            );

                                          return (
                                            <div className="grid grid-cols-2 gap-4 text-sm">
                                              <div className="text-center">
                                                <div className="text-xs text-gray-500">Total Income</div>
                                                <div className="font-semibold text-green-600">
                                                  +{formatCurrency(incomeTotal)}
                                                </div>
                                              </div>
                                              <div className="text-center">
                                                <div className="text-xs text-gray-500">Total Expenses</div>
                                                <div className="font-semibold text-red-600">
                                                  -{formatCurrency(expenseTotal)}
                                                </div>
                                              </div>
                                            </div>
                                          );
                                        })()}
                                        <div className="flex justify-between items-center text-sm font-semibold mt-3 pt-3 border-t">
                                          <span className="text-gray-900">Net Transactions:</span>
                                          <span className={`${
                                            transactionsForDay.reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0) >= 0 
                                              ? 'text-green-600' : 'text-red-600'
                                          }`}>
                                            {(() => {
                                              const net = transactionsForDay.reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
                                              return net >= 0 ? `+${formatCurrency(net)}` : formatCurrency(net);
                                            })()}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                ) : null;
                              })()}
                              
                              {/* Goals for this day */}
                              {(() => {
                                const { goals: goalsForDay } = getDetailedEventsForSelectedDay();
                                return goalsForDay.length > 0 ? (
                                  <div className="bg-white p-4 rounded-lg border border-green-200">
                                    <div className="flex items-center gap-2 mb-3">
                                      <Target className="w-4 h-4 text-green-500" />
                                      <h4 className="font-semibold text-gray-900">Goal Contributions ({goalsForDay.length})</h4>
                                    </div>
                                    <div className="space-y-3">
                                      {goalsForDay.map((goal, index) => {
                                        const monthlyContribution = goal.monthly_contribution || goal.monthlyContribution || 0;
                                        const targetAmount = goal.target_amount || goal.targetAmount || 0;
                                        const currentAmount = goal.current_amount || goal.currentAmount || 0;
                                        const progress = targetAmount > 0 ? (currentAmount / targetAmount) * 100 : 0;
                                        const category = goal.category || 'general';
                                        
                                        return (
                                          <div key={goal.id || index} className="p-2 rounded border-l-4 border-l-green-400 bg-green-50">
                                            <div className="flex justify-between items-start">
                                              <div className="flex-1">
                                                <div className="flex items-center gap-2">
                                                  <span className="font-medium text-gray-900 text-sm">
                                                    {goal.title || goal.name || 'Goal'}
                                                  </span>
                                                  <span className={`px-1.5 py-0.5 text-xs rounded ${
                                                    goal.priority === 'high' ? 'bg-red-100 text-red-700' :
                                                    goal.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                                                    'bg-gray-100 text-gray-700'
                                                  }`}>
                                                    {goal.priority || 'Low'}
                                                  </span>
                                                </div>
                                                <div className="text-xs text-gray-600 mt-1">
                                                  {category.charAt(0).toUpperCase() + category.slice(1)} • {Math.round(progress)}% Complete
                                                </div>
                                                <div className="text-xs text-gray-500">
                                                  ${currentAmount?.toLocaleString()} / ${targetAmount?.toLocaleString()}
                                                </div>
                                                {goal.target_date && (
                                                  <div className="text-xs text-gray-500">
                                                    Target: {new Date(goal.target_date).toLocaleDateString()}
                                                  </div>
                                                )}
                                              </div>
                                              <div className="text-right">
                                                <div className="font-semibold text-green-600 text-sm">
                                                  -{formatCurrency(monthlyContribution)}
                                                </div>
                                                <div className="text-xs text-gray-500">
                                                  Monthly
                                                </div>
                                              </div>
                                            </div>
                                            <div className="mt-2">
                                              <div className="w-full bg-gray-200 rounded-full h-1.5">
                                                <div 
                                                  className="bg-green-500 h-1.5 rounded-full transition-all duration-300"
                                                  style={{ width: `${Math.min(100, progress)}%` }}
                                                ></div>
                                              </div>
                                            </div>
                                          </div>
                                        );
                                      })}
                                      <div className="border-t pt-2 mt-2">
                                        <div className="flex justify-between items-center text-sm font-semibold">
                                          <span className="text-gray-900">Total Goal Contributions:</span>
                                          <span className="text-green-600">
                                            -{formatCurrency(goalsForDay.reduce((sum, goal) => sum + (goal.monthly_contribution || goal.monthlyContribution || 0), 0))}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                ) : null;
                              })()}
                              
                              {/* Receipts captured on this day */}
                              {(() => {
                                const { receipts: receiptsForDay } = getDetailedEventsForSelectedDay();
                                return receiptsForDay.length > 0 ? (
                                  <div className="bg-white p-4 rounded-lg border border-blue-200">
                                    <div className="flex items-center gap-2 mb-3">
                                      <Receipt className="w-4 h-4 text-blue-500" />
                                      <h4 className="font-semibold text-gray-900">Receipts Captured ({receiptsForDay.length})</h4>
                                    </div>
                                    <div className="space-y-3">
                                      {receiptsForDay.map((receipt, index) => {
                                        const amount = typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0);
                                        const vendorName = receipt.vendorName || receipt.merchant || 'Receipt';
                                        const category = receipt.category || 'Other';
                                        const uploadDate = receipt.uploadDate || receipt.createdAt || receipt.date;
                                        
                                        return (
                                          <div key={receipt.id || index} className="p-3 rounded-lg border-l-4 border-l-blue-400 bg-blue-50">
                                            <div className="flex justify-between items-start">
                                              <div className="flex-1 min-w-0">
                                                <div className="font-medium text-gray-900 text-sm truncate">
                                                  📄 {vendorName}
                                                </div>
                                                <div className="text-xs text-gray-600 mt-1">
                                                  {category}
                                                </div>
                                                {receipt.description && (
                                                  <div className="text-xs text-gray-500 mt-1">
                                                    {receipt.description}
                                                  </div>
                                                )}
                                                <div className="text-xs text-gray-500 mt-1">
                                                  Captured: {new Date(uploadDate).toLocaleString('en-US', {
                                                    month: 'short',
                                                    day: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                  })}
                                                </div>
                                              </div>
                                              <div className="text-right ml-3">
                                                <div className="font-semibold text-blue-600 text-sm">
                                                  -{formatCurrency(amount)}
                                                </div>
                                                <div className="text-xs text-gray-500">
                                                  Expense
                                                </div>
                                              </div>
                                            </div>
                                          </div>
                                        );
                                      })}
                                      <div className="border-t pt-3 mt-3">
                                        <div className="flex justify-between items-center text-sm font-semibold">
                                          <span className="text-gray-900">Total Receipt Amount:</span>
                                          <span className="text-blue-600">
                                            -{formatCurrency(receiptsForDay.reduce((sum, receipt) => {
                                              const amount = typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0);
                                              return sum + amount;
                                            }, 0))}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                ) : null;
                              })()}
                            </div>
                          </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
      )}
      {/* Day Details Modal - Separate portal for full-screen overlay */}
      {selectedDay && showDayDetailsModal && typeof document !== 'undefined' && createPortal(
                    <AnimatePresence>
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
        className="fixed inset-0 flex items-center justify-center p-4 z-[10000] bg-black/60"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            setShowDayDetailsModal(false);
          }
        }}
                      >
                        <motion.div
                          initial={{ scale: 0.95, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.95, opacity: 0 }}
          className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col"
          onClick={(e) => e.stopPropagation()}
                        >
          <div className="flex items-center justify-between p-4 border-b flex-shrink-0">
                            <div className="flex items-center gap-2">
                              <DollarSign className="w-5 h-5 text-indigo-600" />
                              <h3 className="text-base font-semibold text-gray-900">
                                {monthNames[currentDate.getMonth()]} {selectedDay}, {currentDate.getFullYear()}
                              </h3>
                            </div>
                            <Button variant="ghost" size="sm" className="p-2" onClick={() => setShowDayDetailsModal(false)}>
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
          <div className="flex-1 overflow-y-auto p-4" style={{
            scrollbarWidth: 'thin',
            scrollbarColor: '#d1d5db #f3f4f6'
          }}>
                              {(() => {
                              const details = getDetailedEventsForSelectedDay();
                              return (
                                <div className="mb-4">
                                  <div className="text-sm text-gray-600">Totals</div>
                                  <div className="flex items-baseline gap-4">
                                    <div className="text-xl font-bold text-green-600">+{formatCurrency(details.creditsTotal)}</div>
                                    <div className="text-xl font-bold text-red-600">-{formatCurrency(details.debitsTotal)}</div>
                                    <div className="text-xl font-bold text-indigo-700">{formatCurrency(details.creditsTotal - details.debitsTotal)}</div>
                            </div>
                                </div>
                              );
                            })()}
                          {/* Plaid accounts snapshot */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div className="bg-white p-4 rounded-lg border">
                              <div className="text-sm text-gray-600 mb-2">Plaid total balance</div>
                              <div className="text-xl font-semibold text-gray-900">
                                {formatCurrency(calendarPlaidTotalBalance || 0)}
                              </div>
                              {calendarPlaidLoading && (
                                <div className="text-xs text-gray-500 mt-1">Fetching accounts…</div>
                              )}
                              {calendarPlaidError && (
                                <div className="text-xs text-red-600 mt-1">{String(calendarPlaidError)}</div>
                              )}
                            </div>
                            <div className="bg-white p-4 rounded-lg border">
                              <div className="text-sm text-gray-600 mb-2">Accounts</div>
                              <div className="space-y-2 max-h-36 overflow-y-auto">
                                {(calendarPlaidAccounts || []).map((acc, idx) => (
                                  <div key={acc.account_id || acc.id || idx} className="flex justify-between text-sm">
                                    <div className="text-gray-700">
                                      {acc.institution_name || 'Bank'} • {acc.account_name || acc.name || 'Account'}
                                    </div>
                                    <div className="font-medium text-gray-900">
                                      {formatCurrency(acc.current_balance || acc.balance || 0)}
                                    </div>
                                  </div>
                                ))}
                                {(calendarPlaidAccounts?.length || 0) === 0 && (
                                  <div className="text-xs text-gray-500">No linked accounts</div>
                                )}
                              </div>
                            </div>
                          </div>
                            <div className="grid grid-cols-1 gap-4">
                              {/* Bills for this day */}
                              {(() => {
                                const { bills: billsForDay } = getDetailedEventsForSelectedDay();
                                return billsForDay.length > 0 ? (
                                  <div className="bg-white p-4 rounded-lg border border-red-200">
                                    <div className="flex items-center gap-2 mb-3">
                                      <CreditCard className="w-4 h-4 text-red-500" />
                                      <h4 className="font-semibold text-gray-900">Bills Due ({billsForDay.length})</h4>
                                    </div>
                                    <div className="space-y-3">
                                      {billsForDay.map((bill, index) => {
                                        const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
                                        const isPaid = bill.is_paid || bill.isPaid || bill.status === 'paid';
                                        
                                        return (
                                          <div key={bill.id || index} className={`p-2 rounded border-l-4 ${
                                            isPaid ? 'border-l-green-400 bg-green-50' : 'border-l-red-400 bg-red-50'
                                          }`}>
                                            <div className="flex justify-between items-start">
                                              <div className="flex-1">
                                                <div className="flex items-center gap-2">
                                                  <span className="font-medium text-gray-900">
                                                    {bill.name || bill.vendor || 'Bill'}
                                                  </span>
                                                  {isPaid && (
                                                    <span className="px-1.5 py-0.5 text-xs bg-green-100 text-green-700 rounded">
                                                      Paid
                                                    </span>
                                                  )}
                                                  {bill.autopay_enabled && (
                                                    <span className="px-1.5 py-0.5 text-xs bg-blue-100 text-blue-700 rounded">
                                                      Auto
                                                    </span>
                                                  )}
                                                </div>
                                                <div className="text-xs text-gray-600 mt-1">
                                                  {bill.category || 'Other'} • {bill.frequency || 'Monthly'}
                                                </div>
                                                {bill.vendor && bill.vendor !== bill.name && (
                                                  <div className="text-xs text-gray-500">
                                                    {bill.vendor}
                                                  </div>
                                                )}
                                              </div>
                                              <div className="text-right">
                                                <div className={`font-semibold ${isPaid ? 'text-green-600' : 'text-red-600'}`}>
                                                  -{formatCurrency(amount)}
                                                </div>
                                              </div>
                                            </div>
                                          </div>
                                        );
                                      })}
                                      <div className="border-t pt-2 mt-2">
                                        <div className="flex justify-between items-center text-sm font-semibold">
                                          <span className="text-gray-900">Total Bills Due:</span>
                                          <span className="text-red-600">
                                            -{formatCurrency(billsForDay.reduce((sum, bill) => {
                                              const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
                                              return sum + amount;
                                            }, 0))}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                ) : null;
                              })()}
                              
                              {/* Transactions for this day */}
                              {(() => {
                                const { transactions: transactionsForDay } = getDetailedEventsForSelectedDay();
                                return transactionsForDay.length > 0 ? (
                                  <div className="bg-white p-4 rounded-lg border border-blue-200">
                                    <div className="flex items-center gap-2 mb-3">
                                      <Receipt className="w-4 h-4 text-blue-500" />
                                      <h4 className="font-semibold text-gray-900">Transactions ({transactionsForDay.length})</h4>
                                      <div className="ml-auto text-xs text-gray-500">
                                        {(() => {
                                          const incomeCount = transactionsForDay.filter(tx => (Number(tx.amount) || 0) > 0).length;
                                          const expenseCount = transactionsForDay.filter(tx => (Number(tx.amount) || 0) < 0).length;
                                          return `${incomeCount} income, ${expenseCount} expenses`;
                                        })()}
                                      </div>
                                    </div>
                                    <div className="space-y-2 max-h-64 overflow-y-auto">
                                      {transactionsForDay.slice(0, 8).map((tx, index) => {
                                        const rawAmount = Number(tx.amount || 0) || 0;
                                        const isIncome = isIncomeTransaction(tx);
                                        const amount = Math.abs(rawAmount);
                                        const category = tx.category || tx.category_name || tx.subcategory || 'Other';
                                        const accountName = tx.account_name || tx.accountName || 'Account';
                                        const merchant = tx.merchant || tx.name || tx.description || 'Transaction';
                                        
                                        return (
                                          <div
                                            key={tx.id || index}
                                            className={`p-3 rounded-lg border-l-4 shadow-sm ${
                                              isIncome
                                                ? 'border-l-green-400 bg-green-50'
                                                : 'border-l-red-400 bg-red-50'
                                            }`}
                                          >
                                            <div className="flex justify-between items-start">
                                              <div className="flex-1 min-w-0">
                                                <div className="font-medium text-gray-900 text-sm truncate">
                                                  {merchant}
                                                </div>
                                                <div className="text-xs text-gray-600 mt-1">
                                                  {category}
                                                  {accountName && ` • ${accountName}`}
                                                </div>
                                                <div className="text-xs text-gray-500 mt-1">
                                                  {new Date(tx.date || tx.createdAt || tx.transaction_date).toLocaleTimeString('en-US', {
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                  })}
                                                </div>
                                              </div>
                                              <div className="text-right ml-3">
                                                <div
                                                  className={`font-semibold text-sm ${
                                                    isIncome ? 'text-green-600' : 'text-red-600'
                                                  }`}
                                                >
                                                  {isIncome ? '+' : '-'}
                                                  {formatCurrency(amount)}
                                                </div>
                                                {tx.isRecurring && (
                                                  <div className="text-xs text-purple-600 mt-1">
                                                    🔄 Recurring
                                                  </div>
                                                )}
                                              </div>
                                            </div>
                                          </div>
                                        );
                                      })}
                                      {transactionsForDay.length > 8 && (
                                        <div className="text-center py-3 bg-gray-50 rounded-lg">
                                          <div className="text-sm text-gray-600 font-medium">
                                            +{transactionsForDay.length - 8} more transactions
                                          </div>
                                          <div className="text-xs text-gray-500 mt-1">
                                            Click to view all transactions for this day
                                          </div>
                                        </div>
                                      )}
                                      <div className="border-t pt-3 mt-3">
                                        {(() => {
                                          const incomeTotal = transactionsForDay
                                            .filter(tx => isIncomeTransaction(tx))
                                            .reduce(
                                              (sum, tx) => sum + Math.abs(Number(tx.amount) || 0),
                                              0
                                            );
                                          const expenseTotal = transactionsForDay
                                            .filter(tx => !isIncomeTransaction(tx))
                                            .reduce(
                                              (sum, tx) => sum + Math.abs(Number(tx.amount) || 0),
                                              0
                                            );

                                          return (
                                            <div className="grid grid-cols-2 gap-4 text-sm">
                                              <div className="text-center">
                                                <div className="text-xs text-gray-500">Total Income</div>
                                                <div className="font-semibold text-green-600">
                                                  +{formatCurrency(incomeTotal)}
                                                </div>
                                              </div>
                                              <div className="text-center">
                                                <div className="text-xs text-gray-500">Total Expenses</div>
                                                <div className="font-semibold text-red-600">
                                                  -{formatCurrency(expenseTotal)}
                                                </div>
                                              </div>
                                            </div>
                                          );
                                        })()}
                                        <div className="flex justify-between items-center text-sm font-semibold mt-3 pt-3 border-t">
                                          <span className="text-gray-900">Net Transactions:</span>
                                          <span className={`${
                                            transactionsForDay.reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0) >= 0 
                                              ? 'text-green-600' : 'text-red-600'
                                          }`}>
                                            {(() => {
                                              const net = transactionsForDay.reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
                                              return net >= 0 ? `+${formatCurrency(net)}` : formatCurrency(net);
                                            })()}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                ) : null;
                              })()}
                              
                              {/* Goals for this day */}
                              {(() => {
                                const { goals: goalsForDay } = getDetailedEventsForSelectedDay();
                                return goalsForDay.length > 0 ? (
                                  <div className="bg-white p-4 rounded-lg border border-green-200">
                                    <div className="flex items-center gap-2 mb-3">
                                      <Target className="w-4 h-4 text-green-500" />
                                      <h4 className="font-semibold text-gray-900">Goal Contributions ({goalsForDay.length})</h4>
                                    </div>
                                    <div className="space-y-3">
                                      {goalsForDay.map((goal, index) => {
                                        const monthlyContribution = goal.monthly_contribution || goal.monthlyContribution || 0;
                                        const targetAmount = goal.target_amount || goal.targetAmount || 0;
                                        const currentAmount = goal.current_amount || goal.currentAmount || 0;
                                        const progress = targetAmount > 0 ? (currentAmount / targetAmount) * 100 : 0;
                                        const category = goal.category || 'general';
                                        
                                        return (
                                          <div key={goal.id || index} className="p-2 rounded border-l-4 border-l-green-400 bg-green-50">
                                            <div className="flex justify-between items-start">
                                              <div className="flex-1">
                                                <div className="flex items-center gap-2">
                                                  <span className="font-medium text-gray-900 text-sm">
                                                    {goal.title || goal.name || 'Goal'}
                                                  </span>
                                                  <span className={`px-1.5 py-0.5 text-xs rounded ${
                                                    goal.priority === 'high' ? 'bg-red-100 text-red-700' :
                                                    goal.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                                                    'bg-gray-100 text-gray-700'
                                                  }`}>
                                                    {goal.priority || 'Low'}
                                                  </span>
                                                </div>
                                                <div className="text-xs text-gray-600 mt-1">
                                                  {category.charAt(0).toUpperCase() + category.slice(1)} • {Math.round(progress)}% Complete
                                                </div>
                                                <div className="text-xs text-gray-500">
                                                  ${currentAmount?.toLocaleString()} / ${targetAmount?.toLocaleString()}
                                                </div>
                                                {goal.target_date && (
                                                  <div className="text-xs text-gray-500">
                                                    Target: {new Date(goal.target_date).toLocaleDateString()}
                                                  </div>
                                                )}
                                              </div>
                                              <div className="text-right">
                                                <div className="font-semibold text-green-600 text-sm">
                                                  -{formatCurrency(monthlyContribution)}
                                                </div>
                                                <div className="text-xs text-gray-500">
                                                  Monthly
                                                </div>
                                              </div>
                                            </div>
                                            <div className="mt-2">
                                              <div className="w-full bg-gray-200 rounded-full h-1.5">
                                                <div 
                                                  className="bg-green-500 h-1.5 rounded-full transition-all duration-300"
                                                  style={{ width: `${Math.min(100, progress)}%` }}
                                                ></div>
                                              </div>
                                            </div>
                                          </div>
                                        );
                                      })}
                                      <div className="border-t pt-2 mt-2">
                                        <div className="flex justify-between items-center text-sm font-semibold">
                                          <span className="text-gray-900">Total Goal Contributions:</span>
                                          <span className="text-green-600">
                                            -{formatCurrency(goalsForDay.reduce((sum, goal) => sum + (goal.monthly_contribution || goal.monthlyContribution || 0), 0))}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                ) : null;
                              })()}
                              
                              {/* Receipts captured on this day */}
                              {(() => {
                                const { receipts: receiptsForDay } = getDetailedEventsForSelectedDay();
                                return receiptsForDay.length > 0 ? (
                                  <div className="bg-white p-4 rounded-lg border border-blue-200">
                                    <div className="flex items-center gap-2 mb-3">
                                      <Receipt className="w-4 h-4 text-blue-500" />
                                      <h4 className="font-semibold text-gray-900">Receipts Captured ({receiptsForDay.length})</h4>
                                    </div>
                                    <div className="space-y-3">
                                      {receiptsForDay.map((receipt, index) => {
                                        const amount = typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0);
                                        const vendorName = receipt.vendorName || receipt.merchant || 'Receipt';
                                        const category = receipt.category || 'Other';
                                        const uploadDate = receipt.uploadDate || receipt.createdAt || receipt.date;
                                        
                                        return (
                                          <div key={receipt.id || index} className="p-3 rounded-lg border-l-4 border-l-blue-400 bg-blue-50">
                                            <div className="flex justify-between items-start">
                                              <div className="flex-1 min-w-0">
                                                <div className="font-medium text-gray-900 text-sm truncate">
                                                  📄 {vendorName}
                                                </div>
                                                <div className="text-xs text-gray-600 mt-1">
                                                  {category}
                                                </div>
                                                {receipt.description && (
                                                  <div className="text-xs text-gray-500 mt-1">
                                                    {receipt.description}
                                                  </div>
                                                )}
                                                <div className="text-xs text-gray-500 mt-1">
                                                  Captured: {new Date(uploadDate).toLocaleString('en-US', {
                                                    month: 'short',
                                                    day: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                  })}
                                                </div>
                                              </div>
                                              <div className="text-right ml-3">
                                                <div className="font-semibold text-blue-600 text-sm">
                                                  -{formatCurrency(amount)}
                                                </div>
                                                <div className="text-xs text-gray-500">
                                                  Expense
                                                </div>
                                              </div>
                                            </div>
                                          </div>
                                        );
                                      })}
                                      <div className="border-t pt-3 mt-3">
                                        <div className="flex justify-between items-center text-sm font-semibold">
                                          <span className="text-gray-900">Total Receipt Amount:</span>
                                          <span className="text-blue-600">
                                            -{formatCurrency(receiptsForDay.reduce((sum, receipt) => {
                                              const amount = typeof receipt.amount === 'string' ? parseFloat(receipt.amount) : (receipt.amount || 0);
                                              return sum + amount;
                                            }, 0))}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                ) : null;
                              })()}
                            </div>
                          </div>
                        </motion.div>
                      </motion.div>
    </AnimatePresence>,
    document.body
      )}
    </>
  );
}, (prevProps, nextProps) => {
  // Custom comparison function to prevent unnecessary re-renders
  return (
    prevProps.isOpen === nextProps.isOpen &&
    prevProps.currentBalance === nextProps.currentBalance &&
    prevProps.plaidLoading === nextProps.plaidLoading &&
    prevProps.plaidError === nextProps.plaidError &&
    JSON.stringify(prevProps.plaidAccounts) === JSON.stringify(nextProps.plaidAccounts) &&
    JSON.stringify(prevProps.plaidDerivedData) === JSON.stringify(nextProps.plaidDerivedData)
  );
});

export default CalendarPopup;
