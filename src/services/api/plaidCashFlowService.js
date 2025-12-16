import { TransactionService } from './transactionService';
import { BalanceService } from './balanceService';
import { getDateRangeForPeriod, formatDateYMD } from '../../utils/dateRanges';

export class PlaidCashFlowService {
  /**
   * Get real Plaid-based cash flow data for a specific timeframe
   * @param {string} timeframe - 'week', 'month', 'year', 'last30', '1', '7', '30', '90', '365'
   * @returns {Promise<Object>} Real cash flow data from Plaid
   */
  static async getPlaidCashFlowData(timeframe = '30') {
    try {
      console.log('🔄 PlaidCashFlowService: Fetching real Plaid cash flow data for timeframe:', timeframe);
      
      // Get current date range based on timeframe
      const { startDate, endDate } = PlaidCashFlowService.getDateRange(timeframe);
      
      // Fetch Plaid transactions for the period
      const transactionsResponse = await TransactionService.getTransactions({
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
        limit: 1000 // Get all transactions for the period
      });
      
      // Fetch current account balances
      const balancesResponse = await BalanceService.getBalanceSummary();
      
      if (!transactionsResponse.data || !balancesResponse.data) {
        return {
          income: 0,
          expenses: 0,
          net: 0,
          currentBalance: 0,
          accountCount: 0,
          transactions: []
        };
      }
      
      // Robust extraction for various response shapes
      const raw = transactionsResponse.data || {};
      let transactions = [];
      if (Array.isArray(raw)) {
        transactions = raw;
      } else if (Array.isArray(raw.data)) {
        transactions = raw.data;
      } else if (raw.data && Array.isArray(raw.data.transactions)) {
        transactions = raw.data.transactions;
      } else if (Array.isArray(raw.transactions)) {
        transactions = raw.transactions;
      } else if (raw.data && raw.data.data && Array.isArray(raw.data.data)) {
        transactions = raw.data.data;
      } else if (raw.data && raw.data.data && Array.isArray(raw.data.data.transactions)) {
        transactions = raw.data.data.transactions;
      } else {
        transactions = [];
      }

      // Normalize critical fields so downstream code can rely on them
      transactions = (transactions || []).map(t => ({
        ...t,
        amount: Number(t.amount || 0),
        // ensure we always have a usable date
        date: t.date || t.createdAt || null,
        type: t.type || t.transaction_type || t.tx_type || ''
      }));
      const accounts = balancesResponse.data.accounts || [];
      const currentBalance = balancesResponse.data.totalBalance || 0;
      
      console.log('✅ PlaidCashFlowService: Processing', transactions.length, 'transactions');
      
      // Categorize transactions into income and expenses
      const categorized = PlaidCashFlowService.categorizeTransactions(transactions);
      
      // Calculate totals for the timeframe
      const income = categorized.income.reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
      const expenses = categorized.expenses.reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
      const net = income - expenses;
      
      const result = {
        income: Math.round(income),
        expenses: Math.round(expenses),
        net: Math.round(net),
        currentBalance: Math.round(currentBalance),
        accountCount: accounts.length,
        transactions: transactions,
        incomeTransactions: categorized.income,
        expenseTransactions: categorized.expenses,
        timeframe,
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0]
      };
      
      console.log('✅ PlaidCashFlowService: Calculated totals:', {
        income: result.income,
        expenses: result.expenses,
        net: result.net,
        accountCount: result.accountCount
      });
      
      return result;
    } catch (error) {
      console.error('❌ PlaidCashFlowService: Error fetching cash flow data:', error);
      return {
        income: 0,
        expenses: 0,
        net: 0,
        currentBalance: 0,
        accountCount: 0,
        transactions: [],
        error: error.message
      };
    }
  }
  
  /**
   * Categorize transactions into income and expenses based on Plaid categories
   * @param {Array} transactions - Array of transaction objects
   * @returns {Object} Categorized transactions
   */
  static categorizeTransactions(transactions) {
    const income = [];
    const expenses = [];
    
    transactions.forEach(transaction => {
      const amount = Math.abs(Number(transaction.amount || 0));
      const type = (transaction.type || '').toLowerCase();
      
      // Simple classification based on type field only
      // Credit = income, everything else (debit/transfer) = expense
      const isIncome = type === 'credit' || type === 'income' || type === 'deposit' || type === 'refund';
      
      if (isIncome) {
        income.push({
          ...transaction,
          amount: amount,
          category: 'Income'
        });
      } else {
        expenses.push({
          ...transaction,
          amount: amount,
          category: 'Expense'
        });
      }
    });
    
    console.log('✅ PlaidCashFlowService: Categorized transactions:', {
      income: income.length,
      expenses: expenses.length,
      total: transactions.length
    });
    
    return { income, expenses };
  }
  
  /**
   * Get date range for the specified timeframe using shared dateRanges utility.
   * Supports both calendar-based periods and rolling day counts.
   * 
   * Calendar-based periods:
   * - 'week' / 'thisWeek': Current week Sunday to today
   * - 'month' / 'thisMonth': Current calendar month (1st to today)
   * - 'year' / 'thisYear': Rolling 365 days from today
   * - 'last30' / 'last30Days': Rolling 30 days from today
   * 
   * Rolling day counts (legacy):
   * - '1': Last 24 hours
   * - '7': Last 7 days
   * - '30': Last 30 days
   * - '90': Last 90 days
   * - '365': Last 365 days
   * 
   * @param {string} timeframe - Period identifier
   * @returns {Object} Start and end dates
   */
  static getDateRange(timeframe) {
    // Use shared dateRanges utility for consistent date handling
    const { startDate, endDate } = getDateRangeForPeriod(timeframe);
    return { startDate, endDate };
  }
  
  /**
   * Get monthly averages from Plaid transaction history
   * @returns {Promise<Object>} Monthly averages for forecasting
   */
  static async getMonthlyAverages() {
    try {
      // Get last 3 months of data for better averages
      const threeMonthsAgo = new Date();
      threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
      
      const response = await TransactionService.getTransactions({
        startDate: threeMonthsAgo.toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
        limit: 2000
      });
      
      if (!response.data) {
        return { monthlyIncome: 0, monthlyExpenses: 0 };
      }
      
      const transactions = response.data.data || response.data || [];
      const categorized = PlaidCashFlowService.categorizeTransactions(transactions);
      
      // Calculate monthly averages
      const monthlyIncome = categorized.income.reduce((sum, tx) => sum + Math.abs(tx.amount), 0) / 3;
      const monthlyExpenses = categorized.expenses.reduce((sum, tx) => sum + Math.abs(tx.amount), 0) / 3;
      
      return {
        monthlyIncome: Math.round(monthlyIncome),
        monthlyExpenses: Math.round(monthlyExpenses),
        monthlyNet: Math.round(monthlyIncome - monthlyExpenses)
      };
    } catch (error) {
      console.error('❌ PlaidCashFlowService: Error calculating monthly averages:', error);
      return { monthlyIncome: 0, monthlyExpenses: 0, monthlyNet: 0 };
    }
  }
}
