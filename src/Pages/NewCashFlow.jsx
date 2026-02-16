import React, { useEffect, useMemo, useState } from "react";
import { useAuth } from "../services/auth/AuthContext";
import { useFinancialDataContext } from "../contexts/FinancialDataContext";
import PageWrapper from "../components/layout/PageWrapper";
import { CashFlowService } from "../services/api/cashFlowService";
import BudgetService from "../services/api/budgetService";
import { useGoals } from "../hooks/useGoals";
import { useBills } from "../hooks/useBills";
import { motion } from "framer-motion";
import { Loader2, AlertCircle } from "lucide-react";

// Extracted Components
import CashFlowKPIStrip from "../components/cashflow/CashFlowKPIStrip";
import CashFlowHeroSection from "../components/cashflow/charts/CashFlowHeroSection";
import GoalsAndSavingsContainer from "../components/cashflow/savings/GoalsAndSavingsContainer";
import DynogressLayout from "../components/cashflow/layout/DynogressLayout";


export default function NewCashFlow() {
  const { isAuthenticated, loading: authLoading } = useAuth();

  // Local Page State
  const [forecastPeriod, setForecastPeriod] = useState("daily");
  const [runwayData, setRunwayData] = useState(null);
  const [error, setError] = useState(null);

  // Data Hooks
  const { goals, loading: goalsLoading } = useGoals({}, isAuthenticated);
  const { bills, loading: billsLoading } = useBills({}, isAuthenticated);
  const {
    transactions,
    transactionsLoading: txLoading,
    forecastData: rawForecastData,
    forecastLoading,
    error: contextError
  } = useFinancialDataContext();

  // Fetch Runway Data
  useEffect(() => {
    const fetchRunway = async () => {
      if (!isAuthenticated) return;
      try {
        const response = await CashFlowService.getRunway();
        if (response.success) setRunwayData(response.data);
      } catch (err) {
        console.error("Failed to fetch runway:", err);
      }
    };
    fetchRunway();
  }, [isAuthenticated]);

  // Fetch Financial Health Summary
  const [financialHealthData, setFinancialHealthData] = useState(null);
  useEffect(() => {
    const fetchHealthSummary = async () => {
      try {
        const response = await BudgetService.getFinancialHealthSummary();
        if (response.success) {
          setFinancialHealthData(response.data);
        }
      } catch (error) {
        console.error("Failed to fetch financial health summary:", error);
      }
    };
    fetchHealthSummary();
  }, []);

  // Inject selected period into forecast data
  const forecastData = useMemo(() => {
    if (!rawForecastData) return null;
    const periods = rawForecastData.periods || {};
    const dataForPeriod = periods[forecastPeriod] || rawForecastData;
    return { ...dataForPeriod, period: forecastPeriod };
  }, [rawForecastData, forecastPeriod]);

  // Sync context error
  useEffect(() => {
    if (contextError) setError(contextError);
  }, [contextError]);

  // Major loading state
  const loading = (forecastLoading && !rawForecastData) || authLoading;
  const anyDataLoading = goalsLoading || txLoading || billsLoading;

  if (!isAuthenticated && !authLoading) {
    return <AuthRequiredMessage />;
  }

  return (
    <PageWrapper wrapperClassName="bg-[#F5F5FA] px-6 pt-3 pb-4" contentClassName="space-y-4 w-full">
      <div className="space-y-2">
        <PageHeader />

        {error && <ErrorMessage error={error} />}

        <div className="rounded-2xl pt-2 pb-6">
          <div className="space-y-6">
            <CashFlowKPIStrip
              forecastData={forecastData}
              runwayData={runwayData}
              financialHealthData={financialHealthData}
            />

            <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-8 items-stretch w-full">
              <div className="w-full">
                <GoalsAndSavingsContainer
                  goals={goals}
                  transactions={transactions}
                  forecastData={forecastData}
                  bills={bills}
                  loading={anyDataLoading}
                />
              </div>

              <CashFlowHeroSection
                forecastData={forecastData}
                forecastPeriod={forecastPeriod}
                setForecastPeriod={setForecastPeriod}
                loading={loading}
                graphLoading={forecastLoading}
              />
            </div>



            <DynogressLayout
              forecastData={forecastData}
              transactions={transactions}
              bills={bills}
            />
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}

// Internal Page Sub-components
const PageHeader = () => (
  <motion.div
    initial={{ opacity: 0, y: -20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4 }}
    className="mb-1 pb-0 border-b border-gray-300 -mx-6 px-6"
  >
    <div className="flex flex-col pt-1">
      <h1 className="text-lg font-bold text-gray-900 leading-tight">Cash Flow</h1>
      <p className="text-gray-600 text-sm font-medium leading-tight pb-3">
        Track your income, expenses, and forecast your financial future.
      </p>
    </div>
  </motion.div>
);

const ErrorMessage = ({ error }) => (
  <div className="flex items-center gap-3 rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
    <AlertCircle className="h-4 w-4" />
    <span>{error}</span>
  </div>
);

const AuthRequiredMessage = () => (
  <PageWrapper>
    <div className="flex items-center justify-center h-64">
      <div className="text-center">
        <AlertCircle className="h-10 w-10 text-slate-300 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-slate-800 mb-1">Sign in to view your cash flow</h2>
      </div>
    </div>
  </PageWrapper>
);
