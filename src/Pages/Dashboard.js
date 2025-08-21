import React from "react";
import { motion } from "framer-motion";

import HeroSection from "../components/dashboard/HeroSection";
import AIInsights from "../components/dashboard/AIInsights";
import CashFlowPreview from "../components/dashboard/CashFlowPreview";
import SmartAutomations from "../components/dashboard/SmartAutomations";
import SmartNudges from "../components/dashboard/SmartNudges";

import { useAuth } from "../services/auth/AuthContext";
import { useTransactions } from "../hooks/useTransactions";
import { useGoals } from "../hooks/useGoals";
import { useBills } from "../hooks/useBills";
import { useCashFlow } from "../hooks/useCashFlow";

export default function Dashboard() {
  const { user } = useAuth();

  const { transactions, loading: transactionsLoading } = useTransactions({ limit: 10 });
  const { goals, loading: goalsLoading } = useGoals({ is_active: true, limit: 5 });
  const { bills, loading: billsLoading } = useBills({ status: 'upcoming', limit: 5 });
  const { forecast, loading: forecastLoading } = useCashFlow({ period: 'monthly' });

  const isLoading = transactionsLoading || goalsLoading || billsLoading || forecastLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="flex items-center gap-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          <span className="text-gray-600">Loading your financial dashboard...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 space-y-4 bg-slate-50">
      <div className="max-w-7xl mx-auto space-y-4">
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
