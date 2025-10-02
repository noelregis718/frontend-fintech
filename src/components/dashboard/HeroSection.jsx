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

export default function HeroSection({ 
  user = null, 
  plaidAccounts = [], 
  plaidTotalBalance = 0, 
  plaidDerivedData = null, 
  loading = false, 
  error = null 
}) {
  const [showBalance, setShowBalance] = useState(true);
  const navigate = useNavigate();
  
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  // Fast Plaid data processing - like Transactions page
  const currentBalance = plaidTotalBalance || 0;
  const availableBalance = plaidDerivedData?.totalAvailableBalance || plaidTotalBalance || 0;
  const spendingBalance = availableBalance;
  
  // Use actual Plaid data only - no hardcoded fallbacks
  const displayBalance = currentBalance;
  const displayAvailableBalance = availableBalance;
  
  // Debug: Log the calculated values
  console.log('🔍 HeroSection: Calculated values:', {
    currentBalance,
    availableBalance,
    spendingBalance,
    plaidTotalBalance,
    plaidDerivedDataTotalAvailable: plaidDerivedData?.totalAvailableBalance
  });

  // Debug logging for Plaid data with error handling
  try {
    console.log('🔍 HeroSection: Plaid data received:', {
      plaidAccounts: plaidAccounts?.length || 0,
      plaidTotalBalance,
      plaidDerivedData: plaidDerivedData ? {
        totalCurrentBalance: plaidDerivedData?.totalCurrentBalance,
        totalAvailableBalance: plaidDerivedData?.totalAvailableBalance,
        accountCount: plaidDerivedData?.accountCount
      } : null,
      currentBalance,
      spendingBalance,
      availableBalance
    });
  } catch (error) {
    console.error('❌ Error in HeroSection debug logging:', error);
  }

  // Show real Plaid data immediately - like Transactions tab
  const hasPlaidAccounts = Array.isArray(plaidAccounts) && plaidAccounts.length > 0;
  const hasPlaidBalance = plaidTotalBalance > 0;
  
  // Don't show loading - show data immediately like Transactions
  const shouldShowLoading = false;
  
  console.log('🔍 HeroSection: Real Plaid data:', {
    hasPlaidAccounts,
    hasPlaidBalance,
    currentBalance,
    availableBalance,
    plaidAccountsLength: plaidAccounts?.length || 0,
    plaidTotalBalance,
    plaidAccounts: plaidAccounts?.map(acc => ({
      name: acc.account_name,
      balance: acc.balance
    }))
  });
  
  // Handle error state
  if (error) {
    console.error('❌ HeroSection: Plaid error detected:', error);
  }
  
  // Debug: Log the loading states and data
  console.log('🔍 HeroSection: Loading states and data:', {
    loading,
    hasPlaidAccounts,
    hasPlaidBalance,
    currentBalance,
    shouldShowLoading,
    plaidAccounts: plaidAccounts?.length || 0,
    plaidTotalBalance,
    plaidDerivedData,
    rawPlaidAccounts: plaidAccounts,
    rawPlaidDerivedData: plaidDerivedData
  });

  // Wrap the entire component in error handling
  try {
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
                      {hasPlaidAccounts ? (
                        `${plaidAccounts.length} bank account${plaidAccounts.length > 1 ? 's' : ''} connected`
                      ) : (
                        `0 bank accounts connected`
                      )}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 ml-8 md:ml-14">
                    <Target className="w-4 h-4 text-white shrink-0" />
                    <span className="text-sm whitespace-nowrap">
                      {hasPlaidBalance ? (
                        `$${plaidTotalBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })} total balance`
                      ) : (
                        `$0.00 total balance`
                      )}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-x-6">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 shrink-0" />
                    <span className="text-sm whitespace-nowrap">
                      {hasPlaidAccounts ? (
                        `Available: $${availableBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
                      ) : (
                        `Available: $0.00`
                      )}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 ml-8 md:ml-14">
                    <Wallet className="w-4 h-4 text-white shrink-0" />
                    <span className="text-sm whitespace-nowrap">
                      {hasPlaidAccounts ? (
                        `Current: $${currentBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
                      ) : (
                        `Current: $0.00`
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
                    {showBalance ? (
                      `$${currentBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
                    ) : (
                      "••••••••"
                    )}
                  </p>
                  <div className="flex items-center gap-1 text-green-300 text-sm font-medium">
                    <ArrowUpRight className="w-4 h-4" />
                    <span>
                      {hasPlaidAccounts ? (
                        `${plaidAccounts.length} account${plaidAccounts.length > 1 ? 's' : ''} connected`
                      ) : (
                        `0 accounts connected`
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
  } catch (error) {
    console.error('❌ Error rendering HeroSection:', error);
    return (
      <div className="p-8 bg-red-50 border border-red-200 rounded-xl">
        <h3 className="text-red-800 font-semibold">Error loading dashboard</h3>
        <p className="text-red-600 text-sm mt-2">Please refresh the page or contact support.</p>
      </div>
    );
  }
}
