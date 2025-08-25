import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";

import HeroSection from "../components/dashboard/HeroSection";
import BalanceOverview from "../components/dashboard/BalanceOverview";
import AIInsights from "../components/dashboard/AIInsights";
import CashFlowPreview from "../components/dashboard/CashFlowPreview";
import SmartAutomations from "../components/dashboard/SmartAutomations";
import SmartNudges from "../components/dashboard/SmartNudges";
import AuthTest from "../components/dashboard/AuthTest";
import DebugDashboard from "../components/dashboard/DebugDashboard";
import RateLimitIndicator from "../components/common/RateLimitIndicator";

import { useAuth } from "../services/auth/AuthContext";
import { useTransactions } from "../hooks/useTransactions";
import { useGoals } from "../hooks/useGoals";
import { useBills } from "../hooks/useBills";
import { CashFlowService } from "../services/api/cashFlowService";

export default function Dashboard() {
  const { user } = useAuth();

  const { transactions, loading: transactionsLoading, error: transactionsError } = useTransactions({ limit: 10 });
  const { goals, loading: goalsLoading, error: goalsError } = useGoals({ is_active: true, limit: 5 });
  const { bills, loading: billsLoading, error: billsError } = useBills({ status: 'upcoming', limit: 5 });

  // Forecast state (was referenced but not defined)
  const [forecast, setForecast] = useState(null);
  const [forecastLoading, setForecastLoading] = useState(false);
  const [forecastError, setForecastError] = useState(null);

  useEffect(() => {
    let mounted = true;
    const fetchForecast = async () => {
      setForecastLoading(true);
      try {
        const res = await CashFlowService.getForecast({ period: 'monthly', months_ahead: 1 });
        // apiClient.get returns a response object; prefer res.data when available
        const data = res && res.data ? res.data : res;
        if (mounted) setForecast(data);
      } catch (err) {
        if (mounted) setForecastError(err);
      } finally {
        if (mounted) setForecastLoading(false);
      }
    };

    fetchForecast();
    return () => { mounted = false; };
  }, []);

  const isLoading = transactionsLoading || goalsLoading || billsLoading || forecastLoading;
  const hasAnyData = transactions?.length > 0 || goals?.length > 0 || bills?.length > 0 || !!forecast;
  const hasAnyErrors = transactionsError || goalsError || billsError || forecastError;

  return (
    <div className="min-h-screen p-4 space-y-4 bg-slate-50">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Rate Limit Indicator */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.05 }}
          className="flex justify-end"
        >
          <RateLimitIndicator showDetails={false} />
        </motion.div>

        {/* Loading State */}
        {isLoading && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="bg-blue-50 border border-blue-200 rounded-lg p-4"
          >
            <div className="flex items-center gap-3">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
              <span className="text-blue-700">Loading live data from backend API...</span>
            </div>
          </motion.div>
        )}

        {/* Error State */}
        {hasAnyErrors && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="bg-red-50 border border-red-200 rounded-lg p-4"
          >
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">
                  API Connection Issues
                </h3>
                <div className="mt-2 text-sm text-red-700">
                  <p>Some data couldn't be loaded from the backend API.</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Success State - Show when we have data */}
        {hasAnyData && !isLoading && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="bg-green-50 border border-green-200 rounded-lg p-4"
          >
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-green-800">
                  ✅ Live Data Loaded Successfully
                </h3>
                <div className="mt-2 text-sm text-green-700">
                  <p>Your dashboard is now displaying real data from the backend API!</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
        
        {/* Dashboard content will load here */}
        
  <HeroSection user={user} forecast={forecast} />

        {/* Balance Overview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <BalanceOverview transactions={transactions} forecast={forecast} />
        </motion.div>

        <div className="space-y-4">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <div className="grid lg:grid-cols-3 gap-3">
              <div className="lg:col-span-2">
                <AIInsights forecast={forecast} transactions={transactions} />
              </div>
              <div className="lg:col-span-1">
                <SmartNudges goals={goals} bills={bills} />
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <div className="grid lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2">
                <CashFlowPreview forecast={forecast} />
              </div>
              <div className="lg:col-span-1">
                <SmartAutomations />
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
