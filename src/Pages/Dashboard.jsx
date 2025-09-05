import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";

import HeroSection from "../components/dashboard/HeroSection";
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
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  const { transactions, loading: transactionsLoading, error: transactionsError } = useTransactions({ limit: 10 });
  const { goals, loading: goalsLoading, error: goalsError } = useGoals({ is_active: true, limit: 5 }, isAuthenticated);
  const { bills, loading: billsLoading, error: billsError } = useBills({ status: 'upcoming', limit: 5 }, isAuthenticated);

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

  const isLoading = authLoading || transactionsLoading || goalsLoading || billsLoading || forecastLoading;
  const hasAnyData = transactions?.length > 0 || goals?.length > 0 || bills?.length > 0 || !!forecast;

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




        
        {/* Dashboard content will load here */}
        
  <HeroSection user={user} forecast={forecast} />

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
