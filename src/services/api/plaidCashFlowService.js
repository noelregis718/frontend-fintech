import { TransactionService } from './transactionService';
import { BalanceService } from './balanceService';

export class PlaidCashFlowService {
  /**
   * Get real Plaid-based cash flow data for a specific timeframe
   * @param {string} timeframe - '1', '7', '30', '90', '365'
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
        date: t.date || t.transaction_date || t.createdAt || t.created_at || t.posted_at || null,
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
    
    // Plaid categories that typically indicate income
    const incomeCategories = [
      'Payroll', 'Salary', 'Deposit', 'Transfer', 'Interest', 'Dividend',
      'Refund', 'Reward', 'Cashback', 'Investment', 'Income'
    ];
    
    // Plaid categories that typically indicate expenses
    const expenseCategories = [
      'Food and Drink', 'Shops', 'Transportation', 'Entertainment', 'Recreation',
      'Service', 'Healthcare', 'Travel', 'Gas Stations', 'Groceries', 'Restaurants',
      'Bills and Utilities', 'Rent', 'Mortgage', 'Insurance', 'Taxes'
    ];
    
    transactions.forEach(transaction => {
      const amount = Math.abs(Number(transaction.amount || 0));
      const category = transaction.category || transaction.subcategory || '';
      const description = (transaction.description || transaction.merchant || '').toLowerCase();
      const type = transaction.type || '';
      
      // Determine if this is income or expense
      let isIncome = false;
      let isExpense = false;
      
      // Check transaction type first
      if (type === 'credit' || type === 'deposit') {
        isIncome = true;
      } else if (type === 'debit' || type === 'withdrawal') {
        isExpense = true;
      }
      
      // Check amount sign (positive usually means money coming in)
      if (Number(transaction.amount) > 0) {
        isIncome = true;
      } else if (Number(transaction.amount) < 0) {
        isExpense = true;
      }
      
      // Check categories
      if (incomeCategories.some(cat => category.includes(cat) || description.includes(cat.toLowerCase()))) {
        isIncome = true;
      } else if (expenseCategories.some(cat => category.includes(cat) || description.includes(cat.toLowerCase()))) {
        isExpense = true;
      }
      
      // Check for common income keywords
      if (description.includes('salary') || description.includes('payroll') || 
          description.includes('deposit') || description.includes('refund') ||
          description.includes('interest') || description.includes('dividend')) {
        isIncome = true;
      }
      
      // Check for common expense keywords
      if (description.includes('purchase') || description.includes('payment') ||
          description.includes('bill') || description.includes('fee') ||
          description.includes('charge') || description.includes('withdrawal')) {
        isExpense = true;
      }
      
      // Default to expense if amount is negative and no clear income indicator
      if (!isIncome && !isExpense) {
        if (Number(transaction.amount) < 0) {
          isExpense = true;
        } else {
          isIncome = true;
        }
      }
      
      // Add to appropriate category
      if (isIncome) {
        income.push({
          ...transaction,
          amount: Math.abs(amount), // Ensure positive for income
          category: 'Income'
        });
      } else if (isExpense) {
        expenses.push({
          ...transaction,
          amount: Math.abs(amount), // Ensure positive for expenses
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
   * Get date range for the specified timeframe
   * @param {string} timeframe - '1', '7', '30', '90', '365'
   * @returns {Object} Start and end dates
   */
  static getDateRange(timeframe) {
    const now = new Date();
    let startDate = new Date();
    let endDate = new Date();
    
    switch (timeframe) {
      case '1':
        // Last 24 hours
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        endDate = now;
        break;
      case '7':
        // Last 7 days
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        endDate = now;
        break;
      case '30':
        // Last 30 days
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        endDate = now;
        break;
      case '90':
        // Last 90 days
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        endDate = now;
        break;
      case '365':
        // Last 365 days
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        endDate = now;
        break;
      default:
        // Default to last 30 days
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        endDate = now;
    }
    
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
