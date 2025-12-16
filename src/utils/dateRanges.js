/**
 * Shared date range utilities for consistent time period handling across the app.
 * 
 * Date Range Definitions:
 * - "This Week": Current week from Sunday to Saturday (ongoing week ends at today)
 * - "This Month": Current calendar month (1st of month to today)
 * - "Last 30 Days": Rolling 30 days from today
 * - "Year": Rolling 365 days from today
 */

/**
 * Returns the start of the day (00:00:00.000) for a given date
 * @param {Date} date
 * @returns {Date}
 */
export function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Returns the end of the day (23:59:59.999) for a given date
 * @param {Date} date
 * @returns {Date}
 */
export function endOfDay(date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

/**
 * Add/subtract days from a date
 * @param {Date} date
 * @param {number} days
 * @returns {Date}
 */
export function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

/**
 * Get the start of the current week (Sunday at 00:00)
 * @param {Date} date - Reference date (defaults to now)
 * @returns {Date}
 */
export function getWeekStart(date = new Date()) {
  const d = new Date(date);
  const dayOfWeek = d.getDay(); // 0 = Sunday, 6 = Saturday
  d.setDate(d.getDate() - dayOfWeek);
  return startOfDay(d);
}

/**
 * Get the end of the current week (Saturday at 23:59:59.999)
 * @param {Date} date - Reference date (defaults to now)
 * @returns {Date}
 */
export function getWeekEnd(date = new Date()) {
  const d = new Date(date);
  const dayOfWeek = d.getDay();
  const daysUntilSaturday = 6 - dayOfWeek;
  d.setDate(d.getDate() + daysUntilSaturday);
  return endOfDay(d);
}

/**
 * Get the start of the current month (1st at 00:00)
 * @param {Date} date - Reference date (defaults to now)
 * @returns {Date}
 */
export function getMonthStart(date = new Date()) {
  const d = new Date(date);
  return startOfDay(new Date(d.getFullYear(), d.getMonth(), 1));
}

/**
 * Get the end of the current month (last day at 23:59:59.999)
 * @param {Date} date - Reference date (defaults to now)
 * @returns {Date}
 */
export function getMonthEnd(date = new Date()) {
  const d = new Date(date);
  return endOfDay(new Date(d.getFullYear(), d.getMonth() + 1, 0));
}

/**
 * Get date range for a given time period
 * @param {string} period - 'week' | 'month' | 'last30' | 'year'
 * @param {Date} referenceDate - Reference date (defaults to now)
 * @returns {{ startDate: Date, endDate: Date }}
 */
export function getDateRangeForPeriod(period, referenceDate = new Date()) {
  const now = new Date(referenceDate);
  let startDate, endDate;

  switch (period) {
    case 'week':
    case 'thisWeek':
    case 'this_week':
      // Current week: Sunday to today (ongoing week)
      startDate = getWeekStart(now);
      endDate = endOfDay(now);
      break;

    case 'month':
    case 'thisMonth':
    case 'this_month':
      // Current month: 1st to today
      startDate = getMonthStart(now);
      endDate = endOfDay(now);
      break;

    case 'lastMonth':
    case 'last_month':
      // Previous month: 1st to last day of previous month
      const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      startDate = startOfDay(prevMonth);
      endDate = endOfDay(new Date(now.getFullYear(), now.getMonth(), 0));
      break;

    case 'last30':
    case 'last30Days':
    case 'last_30_days':
    case '30':
      // Rolling 30 days from today
      startDate = startOfDay(addDays(now, -29)); // 30 days including today
      endDate = endOfDay(now);
      break;

    case 'year':
    case 'thisYear':
    case 'last365':
    case '365':
      // Rolling 365 days from today
      startDate = startOfDay(addDays(now, -364)); // 365 days including today
      endDate = endOfDay(now);
      break;

    case 'lastYear':
    case 'last_year':
      // Previous calendar year
      startDate = startOfDay(new Date(now.getFullYear() - 1, 0, 1));
      endDate = endOfDay(new Date(now.getFullYear() - 1, 11, 31));
      break;

    case '1':
    case 'today':
      // Last 24 hours
      startDate = startOfDay(addDays(now, -1));
      endDate = endOfDay(now);
      break;

    case '7':
    case 'last7':
    case 'last7Days':
      // Rolling 7 days
      startDate = startOfDay(addDays(now, -6));
      endDate = endOfDay(now);
      break;

    case '90':
    case 'last90':
    case 'last90Days':
      // Rolling 90 days
      startDate = startOfDay(addDays(now, -89));
      endDate = endOfDay(now);
      break;

    default:
      // Default to current month
      startDate = getMonthStart(now);
      endDate = endOfDay(now);
  }

  return { startDate, endDate };
}

/**
 * Get the date range for the previous period (for comparison)
 * @param {string} period - 'week' | 'month' | 'year'
 * @param {Date} referenceDate - Reference date (defaults to now)
 * @returns {{ startDate: Date, endDate: Date }}
 */
export function getPreviousPeriodRange(period, referenceDate = new Date()) {
  const now = new Date(referenceDate);
  let startDate, endDate;

  switch (period) {
    case 'week':
    case 'thisWeek':
    case 'this_week': {
      // Previous week: Same days from last week
      // If today is Thursday, compare Sunday to Thursday of last week
      const currentWeekStart = getWeekStart(now);
      const daysSoFar = Math.floor((now - currentWeekStart) / (24 * 60 * 60 * 1000));
      
      const prevWeekStart = addDays(currentWeekStart, -7);
      startDate = startOfDay(prevWeekStart);
      endDate = endOfDay(addDays(prevWeekStart, daysSoFar));
      break;
    }

    case 'month':
    case 'thisMonth':
    case 'this_month': {
      // Previous month: Same date range (1st to same day of month)
      const currentDay = now.getDate();
      const prevMonth = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
      const prevYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
      
      // Get last day of previous month
      const lastDayOfPrevMonth = new Date(prevYear, prevMonth + 1, 0).getDate();
      const prevDay = Math.min(currentDay, lastDayOfPrevMonth);
      
      startDate = startOfDay(new Date(prevYear, prevMonth, 1));
      endDate = endOfDay(new Date(prevYear, prevMonth, prevDay));
      break;
    }

    case 'year':
    case 'thisYear':
    case 'last365':
    case '365': {
      // Previous 365 days before the current 365-day period
      startDate = startOfDay(addDays(now, -729)); // 730 days ago
      endDate = endOfDay(addDays(now, -365));     // 365 days ago
      break;
    }

    default: {
      // Default to previous month comparison
      const currentDay = now.getDate();
      const prevMonth = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
      const prevYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
      const lastDayOfPrevMonth = new Date(prevYear, prevMonth + 1, 0).getDate();
      const prevDay = Math.min(currentDay, lastDayOfPrevMonth);
      
      startDate = startOfDay(new Date(prevYear, prevMonth, 1));
      endDate = endOfDay(new Date(prevYear, prevMonth, prevDay));
    }
  }

  return { startDate, endDate };
}

/**
 * Format date as YYYY-MM-DD (for API calls)
 * @param {Date} date
 * @returns {string}
 */
export function formatDateYMD(date) {
  if (!date) return '';
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Filter transactions by date range
 * @param {Array} transactions - Array of transaction objects
 * @param {Date} startDate - Start of range
 * @param {Date} endDate - End of range
 * @returns {Array} Filtered transactions
 */
export function filterTransactionsByDateRange(transactions, startDate, endDate) {
  if (!transactions || !Array.isArray(transactions)) return [];
  
  return transactions.filter(tx => {
    const txDate = new Date(tx.date || tx.createdAt);
    return txDate >= startDate && txDate <= endDate;
  });
}

/**
 * Get period label for display
 * @param {string} period - 'week' | 'month' | 'year'
 * @returns {string}
 */
export function getPeriodLabel(period) {
  switch (period) {
    case 'week':
    case 'thisWeek':
      return 'This Week';
    case 'month':
    case 'thisMonth':
      return 'This Month';
    case 'year':
    case 'thisYear':
      return 'This Year';
    case 'last30':
      return 'Last 30 Days';
    default:
      return 'This Month';
  }
}

/**
 * Get comparison label for display
 * @param {string} period - 'week' | 'month' | 'year'
 * @returns {string}
 */
export function getComparisonLabel(period) {
  switch (period) {
    case 'week':
    case 'thisWeek':
      return 'vs last week';
    case 'month':
    case 'thisMonth':
      return 'vs last month';
    case 'year':
    case 'thisYear':
      return 'vs last year';
    default:
      return 'vs last period';
  }
}
