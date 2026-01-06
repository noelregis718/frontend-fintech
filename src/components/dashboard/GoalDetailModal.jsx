import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../services/auth/AuthContext';
import { SavingsGoalService } from '../../services/api/savingsGoalService';
import userService from '../../services/api/userService';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Progress } from '../ui/progress';
import { Badge } from '../ui/badge';
import { Card, CardContent } from '../ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { toast } from 'react-hot-toast';
import { format } from 'date-fns';
import { 
  X, 
  Lock, 
  Unlock, 
  Plus, 
  Minus,
  Wallet,
  Home,
  Car,
  Plane,
  GraduationCap,
  Heart,
  ShoppingBag,
  PiggyBank,
  Target,
  TrendingUp,
  DollarSign,
  Calendar,
  AlertTriangle,
  CreditCard,
  Settings
} from 'lucide-react';

const categoryIcons = {
  emergency: Wallet,
  vacation: Plane,
  education: GraduationCap,
  health: Heart,
  home: Home,
  car: Car,
  shopping: ShoppingBag,
  investment: TrendingUp,
  retirement: PiggyBank,
  general: Wallet
};

const categoryColors = {
  emergency: 'bg-red-100 text-red-700 border-red-200',
  vacation: 'bg-blue-100 text-blue-700 border-blue-200',
  education: 'bg-green-100 text-green-700 border-green-200',
  health: 'bg-pink-100 text-pink-700 border-pink-200',
  home: 'bg-purple-100 text-purple-700 border-purple-200',
  car: 'bg-orange-100 text-orange-700 border-orange-200',
  shopping: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  investment: 'bg-indigo-100 text-indigo-700 border-indigo-200',
  retirement: 'bg-orange-100 text-orange-700 border-orange-200',
  general: 'bg-gray-100 text-gray-700 border-gray-200'
};

export default function GoalDetailModal({ goal, isOpen, onClose }) {
  console.log('🔄 GoalDetailModal props:', { goal, isOpen });
  const { isAuthenticated, user } = useAuth();
  
  // Use the passed goal data directly instead of fetching
  const goalData = goal;
  const [contributionAmount, setContributionAmount] = useState('');
  const [withdrawalAmount, setWithdrawalAmount] = useState('');
  const [isContributing, setIsContributing] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [isLocked, setIsLocked] = useState(goalData?.is_locked || false);
  const [showAutoPay, setShowAutoPay] = useState(false);
  const [isProcessingAutoPay, setIsProcessingAutoPay] = useState(false);
  const [fundingAccounts, setFundingAccounts] = useState([]);
  const [loadingFundingAccounts, setLoadingFundingAccounts] = useState(false);
  const [selectedFundingAccount, setSelectedFundingAccount] = useState('');
  const [achAmount, setAchAmount] = useState('');
  const [achDescription, setAchDescription] = useState('Savings contribution via ACH');
  const [isFundingAch, setIsFundingAch] = useState(false);
  const [isCheckingAchStatus, setIsCheckingAchStatus] = useState(false);
  const [achPaymentId, setAchPaymentId] = useState(null);
  const [achStatus, setAchStatus] = useState(null);
  const [unitAccountInfo, setUnitAccountInfo] = useState(null);
  const [loadingUnitInfo, setLoadingUnitInfo] = useState(false);
  const [isCreatingUnitAccount, setIsCreatingUnitAccount] = useState(false);

  const loadUnitAccountInfo = async () => {
    if (!goalData?.id) {
      return;
    }

    setLoadingUnitInfo(true);
    try {
      // First, check if user has a Unit account from their profile/KYC status
      let userUnitAccount = null;
      try {
        const kycResponse = await userService.getUnitKYCStatus();
        if (kycResponse?.success && kycResponse?.data) {
          const kycStatus = kycResponse.data;
          // Check for Unit account in various formats
          if (kycStatus.unitAccount) {
            userUnitAccount = {
              hasUnitAccount: true,
              unitAccountId: kycStatus.unitAccount.id || kycStatus.unitAccountId,
              unitBalance: kycStatus.unitAccount.balance,
              unitAvailable: kycStatus.unitAccount.availableBalance,
              accountNumber: kycStatus.unitAccount.accountNumber,
              routingNumber: kycStatus.unitAccount.routingNumber,
              isUserAccount: true
            };
          } else if (Array.isArray(kycStatus.unitAccounts) && kycStatus.unitAccounts.length > 0) {
            const firstAccount = kycStatus.unitAccounts[0];
            userUnitAccount = {
              hasUnitAccount: true,
              unitAccountId: firstAccount.id,
              unitBalance: firstAccount.balance,
              unitAvailable: firstAccount.availableBalance,
              accountNumber: firstAccount.accountNumber,
              routingNumber: firstAccount.routingNumber,
              isUserAccount: true
            };
          } else if (kycStatus.hasUnitAccount) {
            userUnitAccount = {
              hasUnitAccount: true,
              unitAccountId: kycStatus.unitAccountId,
              unitBalance: kycStatus.unitBalance,
              unitAvailable: kycStatus.unitAvailable,
              isUserAccount: true
            };
          }
        }
      } catch (kycError) {
        console.log('No user Unit account found or error loading KYC status:', kycError);
      }

      // If user has a Unit account, use it
      if (userUnitAccount) {
        setUnitAccountInfo(userUnitAccount);
        return;
      }

      // Otherwise, check for goal-specific Unit account
      const response = await SavingsGoalService.getUnitAccountInfo(goalData.id);
      if (response?.data?.success) {
        setUnitAccountInfo(response.data.data);
      } else {
        setUnitAccountInfo(null);
      }
    } catch (error) {
      console.error('Failed to load Unit account info:', error);
      toast.error('Unable to load goal funding account details.');
      setUnitAccountInfo(null);
    } finally {
      setLoadingUnitInfo(false);
    }
  };

  const handleCreateUnitAccount = async () => {
    if (!goalData?.id) {
      return;
    }

    setIsCreatingUnitAccount(true);
    try {
      const response = await SavingsGoalService.createUnitAccount(goalData.id);
      if (response?.data?.success) {
        toast.success('Unit account created successfully!');
        await loadUnitAccountInfo(); // Refresh the info
      } else {
        toast.error('Failed to create Unit account');
      }
    } catch (error) {
      console.error('Failed to create Unit account:', error);
      
      // Extract error message from backend response
      let errorMessage = error.response?.data?.error || 'Unable to create Unit account';
      
      // Handle case where error message is an object
      if (typeof errorMessage === 'object' && errorMessage !== null) {
        errorMessage = errorMessage.message || errorMessage.error || JSON.stringify(errorMessage);
      }
      
      // Ensure it's a string
      errorMessage = String(errorMessage);
      
      toast.error(errorMessage);
    } finally {
      setIsCreatingUnitAccount(false);
    }
  };

  const loadFundingAccounts = async () => {
    setLoadingFundingAccounts(true);
    try {
      const response = await SavingsGoalService.getFundingAccounts();
      if (response?.data?.success) {
        const accounts = response.data.data || [];
        setFundingAccounts(accounts);

        const previouslyUsedAccountId = goalData?.fundingSourceAccountId || goalData?.funding_source_account_id;
        const previouslyUsed = previouslyUsedAccountId
          ? accounts.find((acc) => acc.account_id === previouslyUsedAccountId)
          : null;

        if (previouslyUsed) {
          setSelectedFundingAccount(previouslyUsed.account_id);
        } else if (!selectedFundingAccount && accounts.length === 1) {
          setSelectedFundingAccount(accounts[0].account_id);
        }
      } else {
        setFundingAccounts([]);
      }
    } catch (error) {
      console.error('Failed to load funding accounts:', error);
      toast.error('Unable to fetch linked bank accounts.');
      setFundingAccounts([]);
    } finally {
      setLoadingFundingAccounts(false);
    }
  };

  useEffect(() => {
    if (isOpen && goalData?.id && isAuthenticated) {
      loadUnitAccountInfo();
      loadFundingAccounts();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, goalData?.id, isAuthenticated]);

  const handleContribute = async () => {
    if (!contributionAmount || parseFloat(contributionAmount) <= 0) {
      toast.error('Please enter a valid contribution amount');
      return;
    }

    if (!goalData?.id) {
      toast.error('Goal ID not found');
      return;
    }

    setIsContributing(true);
    try {
      const response = await SavingsGoalService.contributeToGoal(
        goalData.id, 
        parseFloat(contributionAmount),
        'Manual contribution from goal detail modal',
        'checking_account'
      );
      
      // Show success message from API response
      const successMessage = response?.message || `Successfully contributed $${contributionAmount} to your goal!`;
      toast.success(successMessage);
      
      setContributionAmount('');
      
      // Update the goal data locally to reflect the change immediately
      if (response?.data?.goal) {
        // Update the goal data with the new amount from the response
        const updatedGoal = {
          ...goalData,
          current_amount: response.data.goal.current_amount,
          progressPercentage: response.data.goal.progressPercentage
        };
        // Note: In a real app, you'd want to update the parent component's state
        // For now, we'll rely on the page refresh
      }
      
      // Refresh the goal data by calling the parent's refresh function
      if (onClose) {
        // Trigger a refresh in the parent component
        window.location.reload(); // Simple refresh for now
      }
    } catch (error) {
      console.error('Contribution error:', error);
      
      // Extract error message from backend response
      let errorMessage = error?.response?.data?.error || error?.response?.data?.message || error?.message || 'Failed to contribute to goal. Please try again.';
      
      // Handle case where error message is an object
      if (typeof errorMessage === 'object' && errorMessage !== null) {
        errorMessage = errorMessage.message || errorMessage.error || JSON.stringify(errorMessage);
      }
      
      // Ensure it's a string
      errorMessage = String(errorMessage);
      
      toast.error(errorMessage);
    } finally {
      setIsContributing(false);
    }
  };

  const handleWithdraw = async () => {
    if (!withdrawalAmount || parseFloat(withdrawalAmount) <= 0) {
      toast.error('Please enter a valid withdrawal amount');
      return;
    }

    if (parseFloat(withdrawalAmount) > (goalData?.current_amount || 0)) {
      toast.error('Withdrawal amount cannot exceed current balance');
      return;
    }

    if (isLocked) {
      toast.error('This goal is locked. Unlock it first to make withdrawals.');
      return;
    }

    if (!goalData?.id) {
      toast.error('Goal ID not found');
      return;
    }

    setIsWithdrawing(true);
    try {
      const response = await SavingsGoalService.withdrawFromGoal(
        goalData.id, 
        parseFloat(withdrawalAmount),
        'Manual withdrawal from goal detail modal',
        'general'
      );
      
      // Show success message from API response
      const successMessage = response?.message || `Successfully withdrew $${withdrawalAmount} from your goal!`;
      toast.success(successMessage);
      
      setWithdrawalAmount('');
      
      // Refresh the goal data
      window.location.reload();
    } catch (error) {
      console.error('Withdrawal error:', error);
      
      // Extract error message from backend response
      let errorMessage = error?.response?.data?.error || error?.response?.data?.message || error?.message || 'Failed to withdraw from goal';
      
      // Handle case where error message is an object
      if (typeof errorMessage === 'object' && errorMessage !== null) {
        errorMessage = errorMessage.message || errorMessage.error || JSON.stringify(errorMessage);
      }
      
      // Ensure it's a string
      errorMessage = String(errorMessage);
      
      toast.error(errorMessage);
    } finally {
      setIsWithdrawing(false);
    }
  };

  const handleAchFunding = async () => {
    if (!achAmount || parseFloat(achAmount) <= 0) {
      toast.error('Enter a valid ACH transfer amount');
      return;
    }

    if (!selectedFundingAccount) {
      toast.error('Select a funding account');
      return;
    }

    if (!goalData?.id) {
      toast.error('Goal ID not found');
      return;
    }

    setIsFundingAch(true);
    try {
      const response = await SavingsGoalService.fundGoalViaAch(goalData.id, {
        plaidAccountId: selectedFundingAccount,
        amount: parseFloat(achAmount),
        description: achDescription || 'Savings contribution via ACH'
      });

      const paymentId = response?.data?.data?.paymentId || response?.data?.paymentId;
      setAchPaymentId(paymentId || null);
      setAchStatus('Pending');

      toast.success('ACH transfer initiated. Funds will post after settlement.');

      setAchAmount('');

      await loadUnitAccountInfo();

      // Trigger refresh in parent for latest balances
      if (onClose) {
        setTimeout(() => window.location.reload(), 1500);
      }
    } catch (error) {
      console.error('ACH funding error:', error);
      const message = error?.response?.data?.message || 'Failed to initiate ACH transfer.';
      toast.error(message);
    } finally {
      setIsFundingAch(false);
    }
  };

  const handleCheckAchStatus = async () => {
    if (!achPaymentId) {
      toast.error('No ACH transfer to track yet.');
      return;
    }

    setIsCheckingAchStatus(true);
    try {
      const response = await SavingsGoalService.getAchTransferStatus(achPaymentId);
      const status = response?.data?.data?.status || response?.data?.status;
      setAchStatus(status || 'Unknown');
      toast.success(`ACH transfer status: ${status || 'Unknown'}`);

      if (status && status.toLowerCase() === 'settled') {
        await loadUnitAccountInfo();
      }
    } catch (error) {
      console.error('ACH status check error:', error);
      toast.error('Unable to fetch ACH transfer status.');
    } finally {
      setIsCheckingAchStatus(false);
    }
  };


  const handleToggleLock = () => {
    setIsLocked(!isLocked);
  };

  const handleAutoPay = async () => {
    setIsProcessingAutoPay(true);
    try {
      console.log('🤖 Processing auto-pay for goal:', goalData.id);
      const response = await SavingsGoalService.processAutomation();
      console.log('🤖 Auto-pay response:', response);
      
      if (response.success) {
        toast.success(response.message || 'Auto-pay processed successfully!');
        setShowAutoPay(false);
        // Refresh the page to update goal data
        window.location.reload();
      } else {
        toast.error('Auto-pay processing failed. Please try again.');
      }
    } catch (error) {
      console.error('Error processing auto-pay:', error);
      toast.error('Failed to process auto-pay. Please try again.');
    } finally {
      setIsProcessingAutoPay(false);
    }
  };

  if (!isOpen) {
    console.log('🔄 GoalDetailModal not open');
    return null;
  }
  
  console.log('🔄 GoalDetailModal rendering with goal:', goalData, 'isOpen:', isOpen);

  if (!goalData) {
    return createPortal(
      <AnimatePresence mode="wait">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center">
              <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
              <p className="text-red-600 mb-4">No goal data available</p>
              <Button onClick={onClose} variant="outline">Close</Button>
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>,
      document.body
    );
  }

  const IconComponent = categoryIcons[goalData?.category] || Wallet;
  const categoryColor = categoryColors[goalData?.category] || categoryColors.general;

  return createPortal(
    <AnimatePresence mode="wait">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full flex flex-col max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="p-6 flex-1">
            {/* Header */}
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-center gap-3">
                <IconComponent className="w-6 h-6 text-purple-600" />
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{goalData.title}</h3>
                  <p className="text-sm text-gray-600">{goalData.description}</p>
                </div>
              </div>
              <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Progress Section */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-600">Progress</span>
                <span className="text-sm font-bold text-gray-900">
                  {goalData.progressPercentage ? Number(goalData.progressPercentage).toFixed(2) : 0}%
                </span>
              </div>
              <Progress value={goalData.progressPercentage || 0} className="h-2 mb-3" />
              
              <div className="grid grid-cols-3 gap-3 text-center">
                <div>
                  <p className="text-lg font-bold text-gray-900">
                    ${(goalData.current_amount || 0).toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-600">Current</p>
                </div>
                <div>
                  <p className="text-lg font-bold text-gray-900">
                    ${(goalData.target_amount || 0).toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-600">Target</p>
                </div>
                <div>
                  <p className="text-lg font-bold text-orange-600">
                    ${(goalData.remainingAmount || (goalData.target_amount - goalData.current_amount) || 0).toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-600">Remaining</p>
                </div>
              </div>
            </div>

            {/* Unit Account Summary */}
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-emerald-600" />
                  <span className="text-sm font-medium text-emerald-800">Unit Savings Account</span>
                </div>
                <Button onClick={loadUnitAccountInfo} size="sm" variant="outline" className="border-emerald-300 text-emerald-700 hover:bg-emerald-100" disabled={loadingUnitInfo}>
                  {loadingUnitInfo ? 'Refreshing...' : 'Refresh'}
                </Button>
              </div>

              {loadingUnitInfo ? (
                <p className="text-sm text-emerald-700">Loading account details...</p>
              ) : unitAccountInfo?.hasUnitAccount ? (
                <div className="space-y-1 text-sm text-emerald-800">
                  {unitAccountInfo.isUserAccount && (
                    <p className="text-xs text-emerald-600 italic mb-1">Using your Unit account</p>
                  )}
                  <p className="font-semibold">Account ID: <span className="font-mono">{unitAccountInfo.unitAccountId}</span></p>
                  {unitAccountInfo.unitBalance !== undefined && (
                    <p>Unit Balance: ${(unitAccountInfo.unitBalance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                  )}
                  {unitAccountInfo.unitAvailable !== undefined && (
                    <p>Available: ${(unitAccountInfo.unitAvailable || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                  )}
                  {unitAccountInfo.accountNumber && (
                    <p className="text-xs">Account: <span className="font-mono">{unitAccountInfo.accountNumber}</span></p>
                  )}
                  {unitAccountInfo.routingNumber && (
                    <p className="text-xs">Routing: <span className="font-mono">{unitAccountInfo.routingNumber}</span></p>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm text-emerald-700">
                    {unitAccountInfo?.message || 'This goal does not have a Unit account yet.'}
                  </p>
                  {unitAccountInfo?.canCreateAccount && !unitAccountInfo?.isUserAccount && (
                    <Button 
                      onClick={handleCreateUnitAccount} 
                      size="sm" 
                      className="bg-emerald-600 hover:bg-emerald-700 text-white"
                      disabled={isCreatingUnitAccount}
                    >
                      {isCreatingUnitAccount ? 'Creating...' : 'Create Unit Account'}
                    </Button>
                  )}
                </div>
              )}
            </div>

            {/* Goal Lock Toggle */}
            <div className="mb-4 p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {isLocked ? (
                    <Lock className="w-4 h-4 text-orange-600" />
                  ) : (
                    <Unlock className="w-4 h-4 text-green-600" />
                  )}
                  <span className="text-sm font-medium text-gray-700">
                    {isLocked ? 'Lock Goal' : 'Unlock Goal'}
                  </span>
                </div>
                
                {/* Simple Toggle Switch */}
                <button
                  onClick={handleToggleLock}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-all duration-200 ${
                    isLocked 
                      ? 'bg-orange-500' 
                      : 'bg-gray-300'
                  } hover:opacity-80`}
                >
                  <span
                    className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform duration-200 ${
                      isLocked ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Auto-Pay Section */}
            <div className="mb-4 p-3 bg-blue-50 rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-blue-600" />
                  <span className="text-sm font-medium text-gray-700">
                    Auto-Pay
                  </span>
                </div>
                
                <Button
                  onClick={() => setShowAutoPay(!showAutoPay)}
                  size="sm"
                  variant="outline"
                  className="text-blue-600 border-blue-300 hover:bg-blue-100"
                >
                  {showAutoPay ? 'Hide' : 'Setup'}
                </Button>
              </div>
              
              {showAutoPay && (
                <div className="mt-3 p-3 bg-white rounded-lg border border-blue-200">
                  <div className="flex items-center gap-2 mb-3">
                    <Settings className="w-4 h-4 text-blue-600" />
                    <span className="text-sm font-medium text-gray-700">Auto-Pay Settings</span>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="text-sm text-gray-600">
                      <p>Process automatic contributions for this goal using your saved payment method.</p>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button
                        onClick={handleAutoPay}
                        disabled={isProcessingAutoPay}
                        size="sm"
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        {isProcessingAutoPay ? 'Processing...' : 'Process Auto-Pay'}
                      </Button>
                      
                      <Button
                        onClick={() => setShowAutoPay(false)}
                        size="sm"
                        variant="outline"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Money Actions */}
            <div className="space-y-3">
              {/* Add Money */}
              <div>
                <Label htmlFor="contribution-amount" className="text-sm font-medium text-gray-700">
                  Add Money
                </Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    id="contribution-amount"
                    type="number"
                    value={contributionAmount}
                    onChange={(e) => setContributionAmount(e.target.value)}
                    placeholder="Enter amount"
                    min="0"
                    step="0.01"
                    className="flex-1"
                  />
                  <Button 
                    onClick={handleContribute} 
                    disabled={isContributing || !contributionAmount}
                    size="sm"
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {isContributing ? 'Adding...' : 'Add'}
                  </Button>
                </div>
              </div>

              {/* Withdraw Money */}
              <div className={`relative ${isLocked ? 'blur-sm opacity-60' : ''}`}>
                <Label htmlFor="withdrawal-amount" className="text-sm font-medium text-gray-700">

                {/* Fund via ACH from Plaid */}
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-blue-600" />
                      <span className="text-sm font-medium text-blue-800">Fund from linked bank (ACH)</span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={loadFundingAccounts}
                      disabled={loadingFundingAccounts}
                      className="border-blue-300 text-blue-700 hover:bg-blue-100"
                    >
                      {loadingFundingAccounts ? 'Refreshing...' : 'Refresh' }
                    </Button>
                  </div>

                  {fundingAccounts.length === 0 ? (
                    <p className="text-sm text-blue-700">
                      {loadingFundingAccounts ? 'Checking for Plaid-linked accounts...' : 'Connect a bank account via Plaid from the dashboard to enable ACH funding.'}
                    </p>
                  ) : (
                    <div className="space-y-3">
                      <div>
                        <Label className="text-xs font-semibold text-blue-700">Funding account</Label>
                        <Select value={selectedFundingAccount} onValueChange={setSelectedFundingAccount}>
                          <SelectTrigger className="mt-1 bg-white">
                            <SelectValue placeholder="Choose a bank account" />
                          </SelectTrigger>
                          <SelectContent>
                            {fundingAccounts.map((account) => (
                              <SelectItem key={account.account_id} value={account.account_id}>
                                {account.institution || 'Bank'} ·•••{account.mask} ({account.subtype})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="grid grid-cols-1 gap-2">
                        <div>
                          <Label className="text-xs font-semibold text-blue-700" htmlFor="ach-amount">Amount</Label>
                          <Input
                            id="ach-amount"
                            type="number"
                            min="0"
                            step="0.01"
                            value={achAmount}
                            onChange={(e) => setAchAmount(e.target.value)}
                            placeholder="Enter amount"
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <Label className="text-xs font-semibold text-blue-700" htmlFor="ach-description">Memo</Label>
                          <Input
                            id="ach-description"
                            value={achDescription}
                            onChange={(e) => setAchDescription(e.target.value)}
                            placeholder="Savings contribution via ACH"
                            className="mt-1"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Button
                          onClick={handleAchFunding}
                          disabled={isFundingAch}
                          className="bg-blue-600 hover:bg-blue-700 text-white"
                        >
                          {isFundingAch ? 'Submitting...' : 'Start ACH Transfer'}
                        </Button>
                        <Button
                          onClick={handleCheckAchStatus}
                          variant="outline"
                          size="sm"
                          disabled={!achPaymentId || isCheckingAchStatus}
                        >
                          {isCheckingAchStatus ? 'Checking…' : 'Check Status'}
                        </Button>
                      </div>

                      {achPaymentId && (
                        <div className="text-xs text-blue-700 space-y-1 bg-white/70 border border-blue-200 rounded-md p-2">
                          <p className="font-semibold">Latest ACH transfer</p>
                          <p>ID: <span className="font-mono">{achPaymentId}</span></p>
                          <p>Status: <span className="capitalize">{achStatus || 'pending'}</span></p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                  Withdraw Money
                </Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    id="withdrawal-amount"
                    type="number"
                    value={withdrawalAmount}
                    onChange={(e) => setWithdrawalAmount(e.target.value)}
                    placeholder="Enter amount"
                    min="0"
                    step="0.01"
                    disabled={isLocked}
                    className="flex-1"
                  />
                  <Button 
                    onClick={handleWithdraw} 
                    disabled={isWithdrawing || !withdrawalAmount || isLocked}
                    size="sm"
                    variant="outline"
                  >
                    {isWithdrawing ? 'Withdrawing...' : 'Withdraw'}
                  </Button>
                </div>
                
                {/* Overlay to prevent interactions when locked */}
                {isLocked && (
                  <div className="absolute inset-0 bg-transparent cursor-not-allowed z-10" />
                )}
              </div>
            </div>

          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
}