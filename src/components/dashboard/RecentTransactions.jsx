import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CreditCard, ArrowUpRight, ArrowDownRight, MoreHorizontal } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format } from "date-fns";
import { motion } from "framer-motion";

export default function RecentTransactions({ transactions }) {
  const recentTransactions = Array.isArray(transactions) ? transactions.slice(0, 5) : [];

  const categoryColors = {
    food: "bg-orange-100 text-orange-800",
    transport: "bg-blue-100 text-blue-800",
    entertainment: "bg-purple-100 text-purple-800",
    bills: "bg-red-100 text-red-800",
    shopping: "bg-pink-100 text-pink-800",
    health: "bg-green-100 text-green-800",
    education: "bg-yellow-100 text-yellow-800",
    other: "bg-gray-100 text-gray-800"
  };

  const getCategoryIcon = (category) => {
    return category === 'income' ? ArrowUpRight : ArrowDownRight;
  };

  if (!transactions || transactions.length === 0) {
    return (
      <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CreditCard className="w-6 h-6 text-blue-600" />
              Recent Transactions
            </div>
            <Link to={createPageUrl("Transactions")}>
              <Button size="sm" variant="outline">
                View All
              </Button>
            </Link>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <CreditCard className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-600 mb-2">No Transactions Yet</h3>
            <p className="text-gray-500">Your transactions will appear here once connected</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-blue-600" />
            Recent Transactions
          </div>
          <Link to={createPageUrl("Transactions")}>
            <Button size="sm" variant="outline">
              View All
            </Button>
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4 max-h-96 overflow-y-auto">
          {recentTransactions.map((transaction, index) => {
            const Icon = getCategoryIcon(transaction?.type);
            
            return (
              <motion.div
                key={transaction.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors duration-200"
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${
                    (transaction.type === 'income' || transaction.type === 'credit')
                      ? 'bg-green-100 text-green-600' 
                      : 'bg-red-100 text-red-600'
                  }`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{transaction?.description || '-'}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <p className="text-sm text-gray-500">{transaction?.merchant || ''}</p>
                      <Badge className={categoryColors[transaction?.category] || categoryColors.other}>
                        {transaction?.category || 'other'}
                      </Badge>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-semibold ${
                    (transaction.type === 'income' || transaction.type === 'credit') ? 'text-green-600' : 'text-gray-900'
                  }`}>
                    {(transaction?.type === 'income' || transaction?.type === 'credit') ? '+' : '-'}${Number(transaction?.amount || 0).toFixed(2)}
                  </p>
                  <p className="text-sm text-gray-500">
                    {(() => { const d = new Date(transaction?.date); return isNaN(d.getTime()) ? '-' : format(d, "MMM d"); })()}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
