import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CreditCard, Eye, EyeOff, ArrowUp, ArrowDown } from 'lucide-react';
import { Button } from '../ui/button';

export default function YourCard({
  plaidAccounts = [],
  plaidTotalBalance = 0,
  onTopUp,
  onWithdraw
}) {
  const navigate = useNavigate();
  const [showBalance, setShowBalance] = useState(true);

  // Get the first account or use default
  const primaryAccount = plaidAccounts && plaidAccounts.length > 0 ? plaidAccounts[0] : null;
  const cardNumber = primaryAccount?.mask || '9090';
  const lastFour = cardNumber.length >= 4 ? cardNumber.slice(-4) : '9090';

  // Get expiration date (mock for now, can be enhanced with real data)
  const expMonth = new Date().getMonth() + 1;
  const expYear = new Date().getFullYear() + 2;
  const expDate = `${String(expMonth).padStart(2, '0')}/${String(expYear).slice(-2)}`;

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-4"
    >
      {/* Your Card */}
      <div
        onClick={() => navigate('/card-details')}
        className="bg-gradient-to-br from-purple-600 via-indigo-600 to-purple-700 rounded-xl p-6 shadow-lg text-white relative overflow-hidden cursor-pointer hover:shadow-xl transition-shadow duration-300"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full -ml-12 -mb-12"></div>

        <div className="relative z-10">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-sm font-medium text-white/90">Your Card</h3>
            <Button
              variant="ghost"
              size="icon"
              className="w-8 h-8 text-white hover:bg-white/20"
              onClick={() => setShowBalance(!showBalance)}
            >
              {showBalance ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </Button>
          </div>

          <div className="mb-6">
            <p className="text-2xl font-bold mb-1">
              {showBalance ? (
                `$${plaidTotalBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
              ) : (
                '••••••••'
              )}
            </p>
            <p className="text-xs text-white/80">Total Balance</p>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-white/70 mb-1">Card Number</p>
              <p className="text-sm font-medium">**** **** **** {lastFour}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-white/70 mb-1">Exp</p>
              <p className="text-sm font-medium">{expDate}</p>
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <div className="w-12 h-8 bg-white/20 rounded flex items-center justify-center">
              <CreditCard className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Transactions Overview Summary */}
      <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-gray-900">Transactions Overview</h3>
        </div>
        <p className="text-2xl font-bold text-gray-900 mb-4">
          ${plaidTotalBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </p>
        <div className="flex gap-2">
          <Button
            onClick={onTopUp}
            className="flex-1 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-medium"
          >
            <ArrowUp className="w-4 h-4 mr-2" />
            Top Up
          </Button>
          <Button
            onClick={onWithdraw}
            variant="outline"
            className="flex-1 border-gray-300 hover:bg-gray-50 text-gray-700 font-medium"
          >
            <ArrowDown className="w-4 h-4 mr-2" />
            Withdraw
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

