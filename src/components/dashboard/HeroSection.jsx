import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from "../ui/card";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { 
  Sparkles, 
  TrendingUp, 
  Target, 
  Calendar,
  Eye,
  EyeOff,
  ArrowUpRight,
  Loader2,
  Wallet,
  CreditCard
} from "lucide-react";
import { motion } from "framer-motion";

export default function HeroSection({ user, financialSummary, loading, error }) {
  const [showBalance, setShowBalance] = useState(true);
  const navigate = useNavigate();
  
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  // Extract real data from financialSummary prop
  const currentBalance = financialSummary?.currentBalance || 0;
  const weeklyGrowth = financialSummary?.weeklyGrowth || 0;
  const runwayDays = financialSummary?.runwayDays || 0;
  const monthlyExpenses = financialSummary?.monthlyExpenses || 0;
  const monthlySavings = financialSummary?.monthlySavings || 0;
  const spendingBalance = financialSummary?.spendingBalance ?? Math.max(0, (financialSummary?.currentBalance || 0) - (monthlyExpenses || 0));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <Card className="border-0 bg-gradient-to-br from-indigo-600 to-purple-700 text-white shadow-lg overflow-hidden rounded-xl">
        <CardContent className="p-8 lg:p-10">
          <div className="flex flex-col lg:flex-row justify-between items-start gap-8">
            <div className="space-y-6 flex-1">
              <Badge className="bg-white/20 text-white backdrop-blur-sm font-semibold">
                <Sparkles className="w-4 h-4 mr-2 text-yellow-300" />
                AI Autopilot Active
              </Badge>
              
              <div className="space-y-2">
                <h1 className="text-3xl lg:text-4xl font-bold leading-tight whitespace-nowrap">
                  {getGreeting()}, {(() => {
                    // Try multiple ways to get the user's first name
                    const fullName = user?.fullName || user?.full_name || '';
                    const firstName = user?.firstName || user?.first_name || '';
                    
                    if (firstName) return firstName;
                    if (fullName) return fullName.split(' ')[0];
                    if (user?.email) return user.email.split('@')[0];
                    return 'User';
                  })()}!
                </h1>
                <p className="text-lg text-indigo-200">
                  Here's your financial overview for today.
                </p>
              </div>
              
              <div className="space-y-2 text-indigo-100">
                <div className="grid grid-cols-2 gap-x-6">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-white shrink-0" />
                    <span className="text-sm whitespace-nowrap">
                      {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        `${monthlyExpenses > 0 ? 'Multiple' : '0'} bills auto-scheduled`
                      )}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 ml-8 md:ml-14">
                    <Target className="w-4 h-4 text-white shrink-0" />
                    <span className="text-sm whitespace-nowrap">
                      {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        `$${monthlySavings?.toLocaleString() || '0'} auto-saved`
                      )}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-x-6">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 shrink-0" />
                    <span className="text-sm whitespace-nowrap">
                      {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        `Cash runway: ${runwayDays} days`
                      )}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 ml-8 md:ml-14">
                    <Wallet className="w-4 h-4 text-white shrink-0" />
                    <span className="text-sm whitespace-nowrap">
                      {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        `Spending Balance: $${spendingBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-5 w-full lg:w-auto lg:min-w-64">
              <motion.div 
                className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/20 cursor-pointer"
                whileHover={{ 
                  scale: 1.02,
                  backgroundColor: "rgba(255, 255, 255, 0.15)",
                  borderColor: "rgba(255, 255, 255, 0.3)",
                  boxShadow: "0 10px 25px rgba(0, 0, 0, 0.2)"
                }}
                transition={{ 
                  duration: 0.2,
                  ease: "easeInOut"
                }}
              >
                <div className="flex items-start justify-between mb-3">
                  <p className="text-sm text-indigo-200">Total Balance</p>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="w-7 h-7 -mt-1 -mr-1 text-indigo-200 hover:text-white hover:bg-white/20"
                    onClick={() => setShowBalance(!showBalance)}
                  >
                    {showBalance ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </Button>
                </div>
                <div className="space-y-1">
                  <p className="text-2xl lg:text-3xl font-semibold">
                    {loading ? (
                      <Loader2 className="w-8 h-8 animate-spin" />
                    ) : showBalance ? (
                      `$${currentBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
                    ) : (
                      "••••••••"
                    )}
                  </p>
                  <div className="flex items-center gap-1 text-green-300 text-sm font-medium">
                    <ArrowUpRight className="w-4 h-4" />
                    <span>
                      {loading ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        `${weeklyGrowth >= 0 ? '+' : ''}${weeklyGrowth}% this month`
                      )}
                    </span>
                  </div>
                </div>
              </motion.div>

              <motion.div 
                className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/20 cursor-pointer"
                whileHover={{ 
                  scale: 1.02,
                  backgroundColor: "rgba(255, 255, 255, 0.15)",
                  borderColor: "rgba(255, 255, 255, 0.3)",
                  boxShadow: "0 10px 25px rgba(0, 0, 0, 0.2)"
                }}
                transition={{ 
                  duration: 0.2,
                  ease: "easeInOut"
                }}
                onClick={() => navigate('/bills')}
              >
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm text-indigo-200">Next AI Action</p>
                  <CreditCard className="w-4 h-4 text-indigo-200" />
                </div>
                <div className="space-y-1">
                  <p className="font-bold text-white flex items-center gap-2">
                    Pay your bills
                    <ArrowUpRight className="w-4 h-4" />
                  </p>
                  <p className="text-sm text-indigo-200">
                    AI will help you manage your upcoming payments.
                  </p>
                </div>
              </motion.div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
