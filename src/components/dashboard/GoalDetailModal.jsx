import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../services/auth/AuthContext';
import { SavingsGoalService } from '../../services/api/savingsGoalService';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Progress } from '../ui/progress';
import { Badge } from '../ui/badge';
import { Card, CardContent } from '../ui/card';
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
  const { isAuthenticated } = useAuth();
  
  // Use the passed goal data directly instead of fetching
  const goalData = goal;
  const [contributionAmount, setContributionAmount] = useState('');
  const [withdrawalAmount, setWithdrawalAmount] = useState('');
  const [isContributing, setIsContributing] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [isLocked, setIsLocked] = useState(goalData?.is_locked || false);
  const [showAutoPay, setShowAutoPay] = useState(false);
  const [isProcessingAutoPay, setIsProcessingAutoPay] = useState(false);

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
      toast.error('Failed to contribute to goal. Please try again.');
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
      toast.error('Failed to withdraw from goal');
    } finally {
      setIsWithdrawing(false);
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
    return (
      <AnimatePresence mode="wait">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[9999]"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center">
              <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
              <p className="text-red-600 mb-4">No goal data available</p>
              <Button onClick={onClose} variant="outline">Close</Button>
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    );
  }

  const IconComponent = categoryIcons[goalData?.category] || Wallet;
  const categoryColor = categoryColors[goalData?.category] || categoryColors.general;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[9999]"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="bg-white rounded-2xl shadow-2xl max-w-md w-full"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="p-6">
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
    </AnimatePresence>
  );
}