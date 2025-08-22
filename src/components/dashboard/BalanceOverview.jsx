import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Wallet, TrendingUp, TrendingDown, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

export default function BalanceOverview({ transactions }) {
  const [showBalance, setShowBalance] = React.useState(true);
  
  const totalIncome = transactions?.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0) || 3450;
  const totalExpenses = transactions?.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0) || 2103;
  const currentBalance = totalIncome - totalExpenses;
  const savingsThisMonth = totalIncome * 0.15; // Assuming 15% savings rate

  const balanceCards = [
    {
      title: "Current Balance",
      amount: currentBalance,
      icon: Wallet,
      gradient: "from-green-500 to-emerald-600",
      change: "+5.2%"
    },
    {
      title: "Income This Month",
      amount: totalIncome,
      icon: TrendingUp,
      gradient: "from-blue-500 to-cyan-600",
      change: "+12%"
    },
    {
      title: "Expenses This Month",
      amount: totalExpenses,
      icon: TrendingDown,
      gradient: "from-orange-500 to-red-500",
      change: "-3%"
    },
    {
      title: "Saved This Month",
      amount: savingsThisMonth,
      icon: TrendingUp,
      gradient: "from-purple-500 to-pink-500",
      change: "+18%"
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
                {card.title === "Current Balance" && (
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
                  {showBalance || card.title !== "Current Balance" 
                    ? `$${card.amount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`
                    : "••••••"
                  }
                </p>
                <div className="flex items-center text-xs">
                  <span className={`font-medium ${card.change.startsWith('+') ? 'text-green-600' : 'text-red-500'}`}>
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
