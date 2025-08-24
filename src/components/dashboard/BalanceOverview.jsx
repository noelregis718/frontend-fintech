import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Wallet, TrendingUp, TrendingDown, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

export default function BalanceOverview({ transactions, forecast }) {
  const [showBalance, setShowBalance] = React.useState(true);
  
  // Set all values to 0 for now - will be populated from real API data
  const totalIncome = 0;
  const totalExpenses = 0;
  const currentBalance = 0;
  const savingsThisMonth = 0;

  // Calculate percentage changes (all set to 0% for now)
  const getChangePercentage = (current, previous = 0) => {
    return '0%';
  };

  const balanceCards = [
    {
      title: "Current Balance",
      amount: currentBalance,
      icon: Wallet,
      gradient: "from-green-500 to-emerald-600",
      change: getChangePercentage(currentBalance),
      showHide: true
    },
    {
      title: "Income This Month",
      amount: totalIncome,
      icon: TrendingUp,
      gradient: "from-blue-500 to-cyan-600",
      change: getChangePercentage(totalIncome),
      showHide: false
    },
    {
      title: "Expenses This Month",
      amount: totalExpenses,
      icon: TrendingDown,
      gradient: "from-orange-500 to-red-500",
      change: getChangePercentage(totalExpenses),
      showHide: false
    },
    {
      title: "Saved This Month",
      amount: savingsThisMonth,
      icon: TrendingUp,
      gradient: "from-purple-500 to-pink-500",
      change: getChangePercentage(savingsThisMonth),
      showHide: false
    }
  ];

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
                <div className={`p-2 rounded-lg bg-gradient-to-r ${card.gradient}`}>
                  <card.icon className="w-4 h-4 text-white" />
                </div>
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
