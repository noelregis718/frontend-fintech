import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Wallet, TrendingUp, TrendingDown, Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

export default function BalanceOverview({ financialData, loading, error }) {
  const [showBalance, setShowBalance] = React.useState(true);
  
  // Extract real data from financialData prop
  const totalIncome = financialData?.monthlyIncome || 0;
  const totalExpenses = financialData?.monthlyExpenses || 0;
  const currentBalance = financialData?.currentBalance || 0;
  const savingsThisMonth = financialData?.monthlySavings || 0;

  // Get real percentage changes from financialData
  const getChangePercentage = (type) => {
    if (!financialData) return '0%';
    switch (type) {
      case 'balance': return financialData.balanceChange || '0%';
      case 'income': return financialData.incomeChange || '0%';
      case 'expenses': return financialData.expensesChange || '0%';
      case 'savings': return financialData.savingsChange || '0%';
      default: return '0%';
    }
  };

  const balanceCards = [
    {
      title: "Current Balance",
      amount: currentBalance,
      icon: Wallet,
      gradient: "from-green-500 to-emerald-600",
      change: getChangePercentage('balance'),
      showHide: true
    },
    {
      title: "Income This Month",
      amount: totalIncome,
      icon: TrendingUp,
      gradient: "from-blue-500 to-cyan-600",
      change: getChangePercentage('income'),
      showHide: false
    },
    {
      title: "Expenses This Month",
      amount: totalExpenses,
      icon: TrendingDown,
      gradient: "from-orange-500 to-red-500",
      change: getChangePercentage('expenses'),
      showHide: false
    },
    {
      title: "Saved This Month",
      amount: savingsThisMonth,
      icon: TrendingUp,
      gradient: "from-purple-500 to-pink-500",
      change: getChangePercentage('savings'),
      showHide: false
    }
  ];

  // Show loading state
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map((index) => (
          <Card key={index} className="border-0 bg-white shadow-lg">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div className="h-4 bg-gray-200 rounded animate-pulse w-24"></div>
                <div className="w-8 h-8 bg-gray-200 rounded animate-pulse"></div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="h-8 bg-gray-200 rounded animate-pulse"></div>
                <div className="h-3 bg-gray-200 rounded animate-pulse w-16"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="col-span-full border-0 bg-red-50 shadow-lg">
          <CardContent className="p-6 text-center">
            <div className="text-red-600 mb-2">
              <TrendingDown className="w-8 h-8 mx-auto" />
            </div>
            <p className="text-red-800 font-medium">Failed to load financial data</p>
            <p className="text-red-600 text-sm mt-1">{error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {balanceCards.map((card, index) => (
        <motion.div
          key={card.title}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: index * 0.1 }}
        >
          <Card className="relative overflow-hidden border-0 bg-white shadow-lg hover:shadow-xl transition-all duration-300">
            <div className={`absolute inset-0 bg-gradient-to-r ${card.gradient} opacity-5`} />
            
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                {card.title}
              </CardTitle>
              <div className="flex items-center gap-2">
                {card.showHide && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="w-6 h-6"
                    onClick={() => setShowBalance(!showBalance)}
                  >
                    {showBalance ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </Button>
                )}
              </div>
            </CardHeader>
            
            <CardContent>
              <div className="space-y-2">
                <p className="text-2xl font-bold">
                  {showBalance || !card.showHide 
                    ? `$${card.amount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`
                    : "••••••"
                  }
                </p>
                <div className="flex items-center text-xs">
                  <span className={`font-medium ${card.change.startsWith('+') ? 'text-green-600' : card.change.startsWith('-') ? 'text-red-500' : 'text-gray-500'}`}>
                    {card.change}
                  </span>
                  <span className="text-gray-500 ml-1">vs last month</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}
