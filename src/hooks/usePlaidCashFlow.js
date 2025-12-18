import { useCallback } from 'react';
import { useApi } from './useApi';
import { PlaidCashFlowService } from '../services/api/plaidCashFlowService';

export function usePlaidCashFlow(timeframe = '30') {
  const { data, loading, error, execute } = useApi(
    async () => {
      console.log('🔄 usePlaidCashFlow: Fetching Plaid cash flow data for timeframe:', timeframe);
      
      const result = await PlaidCashFlowService.getPlaidCashFlowData(timeframe);
      
      console.log('✅ usePlaidCashFlow: Received data:', {
        income: result.income,
        expenses: result.expenses,
        net: result.net,
        accountCount: result.accountCount
      });
      
      return result;
    },
    [timeframe],
    { 
      immediate: true, 
      cacheKey: `plaid-cashflow-${timeframe}`,
      cacheTtlMs: 60_000 // Cache for 1 minute
    }
  );

  const refetch = useCallback(async () => {
    console.log('🔄 usePlaidCashFlow: Manual refetch');
    await execute();
  }, [execute]);

  // Get monthly averages for forecasting
  const getMonthlyAverages = useCallback(async () => {
    try {
      return await PlaidCashFlowService.getMonthlyAverages();
    } catch (error) {
      console.error('❌ usePlaidCashFlow: Error getting monthly averages:', error);
      return { monthlyIncome: 0, monthlyExpenses: 0, monthlyNet: 0 };
    }
  }, []);

  return {
    // Main cash flow data
    income: data?.income || 0,
    expenses: data?.expenses || 0,
    net: data?.net || 0,
    currentBalance: data?.currentBalance || 0,
    accountCount: data?.accountCount || 0,
    
    // Transaction data
    transactions: data?.transactions || [],
    incomeTransactions: data?.incomeTransactions || [],
    expenseTransactions: data?.expenseTransactions || [],
    
    // Metadata
    timeframe: data?.timeframe || timeframe,
    startDate: data?.startDate,
    endDate: data?.endDate,
    
    // State
    loading,
    error,
    refetch,
    getMonthlyAverages
  };
}
