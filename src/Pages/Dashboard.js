import React, { useState, useEffect } from "react";
import { User, Transaction, SavingsGoal, Bill, CashFlowForecast } from "../entities";
import { motion } from "framer-motion";

import HeroSection from "../components/dashboard/HeroSection";
import AIInsights from "../components/dashboard/AIInsights";
import CashFlowPreview from "../components/dashboard/CashFlowPreview";
import SmartAutomations from "../components/dashboard/SmartAutomations";
import SmartNudges from "../components/dashboard/SmartNudges";

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [goals, setGoals] = useState([]);
  const [bills, setBills] = useState([]);
  const [forecast, setForecast] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [currentUser, userTransactions, userGoals, userBills, cashFlowForecast] = await Promise.all([
        User.me().catch(() => null),
        Transaction.list('-date', 20),
        SavingsGoal.filter({ is_active: true }, '-created_date', 10),
        Bill.list('-due_date', 10),
        CashFlowForecast.list('-forecast_date', 1).then(forecasts => forecasts[0] || null)
      ]);

      setUser(currentUser);
      setTransactions(userTransactions);
      setGoals(userGoals);
      setBills(userBills);
      setForecast(cashFlowForecast);
    } catch (error) {
      console.error("Error loading dashboard data:", error);
    } finally {
      setIsLoading(false);
    }
  };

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
                <AIInsights forecast={forecast} />
              </div>
              <div className="lg:col-span-1">
                <SmartNudges />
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
