import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { SavingsGoalService } from "../services/api/savingsGoalService";
import { goalSchema } from "../validation/goalSchema";
import FormError from "../components/common/FormError";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Progress } from "../components/ui/progress";
import { Badge } from "../components/ui/badge";
import DatePicker from "../components/ui/datePicker";
import {
  Target,
  Plus,
  Calendar,
  DollarSign,
  AlertTriangle,
  Plane,
  Home,
  Car,
  GraduationCap,
  Umbrella,
  TrendingUp,
  Edit,
  Trash2,
  CheckCircle,
  Wallet,
  Zap,
  X,
  Lock,
  Unlock,
  ArrowUp,
  ArrowDown,
  Clock
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import Pagination from "../components/common/Pagination";
import SkeletonList from "../components/common/SkeletonList";
import { useGoals } from "../hooks/useGoals";
import { useAuth } from "../services/auth/AuthContext";
import { useDataRefresh } from "../hooks/useDataRefresh";
import PageWrapper from "../components/layout/PageWrapper";
import { toast } from "react-hot-toast";
import GoalDetailModal from "../components/dashboard/GoalDetailModal";
import ProgressHistoryModal from "../components/dashboard/ProgressHistoryModal";
import AISuggestionsWidget from "../components/dashboard/AISuggestionsWidget";
import { useNavigate } from "react-router-dom";

export default function Goals() {
  const [showForm, setShowForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [isWithdrawLocked, setIsWithdrawLocked] = useState(true);
  const [showCategoryDropdownForm, setShowCategoryDropdownForm] = useState(false);
  const [showPriorityDropdownForm, setShowPriorityDropdownForm] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [accessError, setAccessError] = useState(null);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    target_amount: "",
    target_date: "",
    monthly_contribution: "",
    category: "other",
    priority: "medium"
  });
  const [formError, setFormError] = useState('');

  const categories = [
    { value: "emergency", label: "Emergency Fund", color: "bg-red-100 text-red-800", icon: AlertTriangle, iconColor: "text-red-500" },
    { value: "general", label: "General Savings", color: "bg-yellow-100 text-yellow-800", icon: DollarSign, iconColor: "text-yellow-600" },
    { value: "vacation", label: "Vacation", color: "bg-blue-100 text-blue-800", icon: Plane, iconColor: "text-blue-500" },
    { value: "house", label: "Home Down Payment", color: "bg-green-100 text-green-800", icon: Home, iconColor: "text-green-600" },
    { value: "car", label: "Car Purchase", color: "bg-orange-100 text-orange-800", icon: Car, iconColor: "text-orange-500" },
    { value: "education", label: "Education", color: "bg-purple-100 text-purple-800", icon: GraduationCap, iconColor: "text-purple-500" },
    { value: "retirement", label: "Retirement", color: "bg-pink-100 text-pink-800", icon: Umbrella, iconColor: "text-pink-500" },
    { value: "other", label: "Other", color: "bg-gray-100 text-gray-800", icon: DollarSign, iconColor: "text-gray-500" }
  ];

  // Resolve category info robustly, including aliases and title heuristics
  const resolveCategoryInfo = (goal) => {
    if (!goal) return categories.find(c => c.value === 'other');
    let value = (goal.category || '').toString().toLowerCase();
    const aliasMap = {
      home: 'house',
      mortgage: 'house',
      'home-loan': 'house',
      'home_loan': 'house',
      homeloan: 'house',
      'home-down-payment': 'house',
      'home_down_payment': 'house',
      homedownpayment: 'house',
      'house-down-payment': 'house',
      'house_down_payment': 'house',
      downpayment: 'house',
    };
    if (aliasMap[value]) value = aliasMap[value];
    let info = categories.find(c => c.value === value);
    if (!info) {
      const title = (goal.title || '').toLowerCase();
      if (title.includes('home') || title.includes('house') || title.includes('mortgage') || title.includes('down payment')) {
        info = categories.find(c => c.value === 'house');
      } else if (title.includes('vacation') || title.includes('travel')) {
        info = categories.find(c => c.value === 'vacation');
      } else if (title.includes('emergency')) {
        info = categories.find(c => c.value === 'emergency');
      } else if (title.includes('education') || title.includes('college') || title.includes('tuition')) {
        info = categories.find(c => c.value === 'education');
      } else if (title.includes('car') || title.includes('auto')) {
        info = categories.find(c => c.value === 'car');
      }
    }
    if (!info) {
      // Fallback: create a generic label from category or title
      const genericLabel = (goal.category || goal.title || 'Goal')
        .toString()
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
      info = { label: genericLabel, color: 'bg-gray-100 text-gray-800' };
    }
    return info;
  };

  // Get authentication state
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  // Use the hook instead of Redux
  const { 
    goals, 
    loading, 
    error, 
    createGoal, 
    updateGoal,
    deleteGoal,
    contributeToGoal,
    refetch 
  } = useGoals({ is_active: true }, isAuthenticated);
  const goalList = Array.isArray(goals) ? goals : [];

  // Fetch analytics data
  const fetchAnalytics = async () => {
    try {
      const response = await SavingsGoalService.getSavingsAnalytics();
      if (response.data?.success) {
        setAnalyticsData(response.data.data);
        setAccessError(null);
      }
    } catch (error) {
      console.error('Error fetching analytics:', error);
      const status = error?.response?.status || error?.status;
      if (status === 403) {
        const message =
          error?.response?.data?.message ||
          error?.message ||
          'Bank account setup incomplete. Please contact support.';
        setAccessError(message);
      } else {
        toast.error('Failed to load goal analytics. Please try again later.');
      }
    }
  };

  // Trigger goals fetch when authentication becomes available
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      // Add a delay to prevent rate limiting
      const timeoutId = setTimeout(() => {
        refetch();
        fetchAnalytics();
      }, 2000);
      
      return () => clearTimeout(timeoutId);
    }
  }, [isAuthenticated, authLoading, refetch]);

  // Subscribe to automatic data refresh (every 15 minutes or on token refresh)
  useDataRefresh(() => {
    if (isAuthenticated && !authLoading) {
      console.log('🔄 Goals: Auto-refreshing goals data...');
      refetch();
      fetchAnalytics();
    }
  }, [isAuthenticated, authLoading, refetch]);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (showForm) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    
    // Cleanup on unmount
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showForm]);

  // Handle goals errors
  useEffect(() => {
    if (error) {
      console.error('🔍 Goals Error Details:', error);
      
      if (error.status === 403) {
        setAccessError(error.message || 'Bank account setup incomplete. Please contact support.');
        return;
      }

      setAccessError(null);

      // Check for different types of errors
      if (error.message?.includes('Authentication failed') || error.message?.includes('401') || error?.response?.status === 401) {
        toast.error('Authentication expired. Please refresh the page or log in again.');
      } else if (error.message?.includes('Rate limit') || error?.response?.status === 429) {
        toast.error('Too many requests. Please wait a moment and try again.');
        // Auto-retry after a delay for rate limiting
        setTimeout(() => {
          refetch();
        }, 10000);
      } else if (error.request && !error.response) {
        // Network/CORS error
        toast.error('Network error. Please check your connection and try again.');
      } else {
        toast.error(`Failed to load savings goals: ${error?.response?.data?.message || error?.message || 'Unknown error'}`);
      }
    }
  }, [error, refetch]);



  const handleSubmit = async (e) => {
    e.preventDefault();

    const parsed = goalSchema.safeParse(formData);
    if (!parsed.success) {
      setFormError(parsed.error.errors?.[0]?.message || 'Please check the form');
      return;
    }
    const goalData = { ...parsed.data, current_amount: editingGoal?.current_amount || 0 };

    try {
      if (editingGoal) {
        await updateGoal(editingGoal.id, goalData);
        toast.success('Goal updated successfully!');
        resetForm();
        fetchAnalytics();
      } else {
        // Create the goal and get the response
        const createResponse = await SavingsGoalService.createGoal({
          title: goalData.title,
          description: goalData.description,
          targetAmount: parseFloat(goalData.target_amount),
          currentAmount: parseFloat(goalData.current_amount || 0),
          targetDate: goalData.target_date,
          category: goalData.category,
          priority: goalData.priority,
          monthlyContribution: parseFloat(goalData.monthly_contribution),
          autoContribute: goalData.autoContribute || false,
          contributionSource: goalData.contributionSource || 'checking'
        });

        // Extract goal ID from response
        let goalId = null;
        if (createResponse?.data?.success && createResponse?.data?.data) {
          goalId = createResponse.data.data.id || createResponse.data.data._id;
        } else if (createResponse?.data?.goal) {
          goalId = createResponse.data.goal.id || createResponse.data.goal._id;
        } else if (createResponse?.data?.id) {
          goalId = createResponse.data.id;
        }

        if (goalId) {
          // Automatically create unit account for the new goal
          try {
            await SavingsGoalService.createUnitAccount(goalId);
            // Small delay to ensure unit account is fully processed
            await new Promise(resolve => setTimeout(resolve, 300));
            toast.success('Goal created successfully! Unit account created.');
          } catch (unitError) {
            console.error('Failed to create unit account:', unitError);
            // Still show success for goal creation, but warn about unit account
            toast.success('Goal created successfully!');
            toast.error('Unit account creation failed. You can create it manually from the goal details.');
          }
        } else {
          toast.success('Goal created successfully!');
          console.warn('Could not extract goal ID from response:', createResponse);
        }

        // Refresh the goals list to get the updated data
        await refetch();
        
        // Wait a moment for the state to update, then find and open the goal
        setTimeout(() => {
          // Try to get goal data from response first
          let newlyCreatedGoal = null;
          
          if (createResponse?.data?.success && createResponse?.data?.data) {
            newlyCreatedGoal = createResponse.data.data;
          } else if (createResponse?.data?.goal) {
            newlyCreatedGoal = createResponse.data.goal;
          }
          
          // If not in response, find it in the refreshed list
          if (!newlyCreatedGoal && goalId) {
            const currentGoalList = Array.isArray(goals) ? goals : [];
            newlyCreatedGoal = currentGoalList.find(g => 
              (g.id === goalId || g._id === goalId) ||
              (g.title === goalData.title && Math.abs(g.target_amount - parseFloat(goalData.target_amount)) < 0.01)
            );
          }
          
          if (newlyCreatedGoal) {
            // Open the modal with the newly created goal
            setSelectedGoal(newlyCreatedGoal);
            setIsGoalModalOpen(true);
          } else if (goalId) {
            // If we have the ID but couldn't find the goal, try fetching it directly
            SavingsGoalService.getGoalById(goalId)
              .then(response => {
                const goal = response?.data?.success ? response.data.data : response?.data;
                if (goal) {
                  setSelectedGoal(goal);
                  setIsGoalModalOpen(true);
                }
              })
              .catch(err => {
                console.error('Failed to fetch newly created goal:', err);
              });
          }
        }, 500);

        resetForm();
        fetchAnalytics();
      }
    } catch (error) {
      console.error("Error saving goal:", error);
      setFormError('Failed to save goal. Please try again.');
      toast.error('Failed to save goal. Please try again.');
    }
  };

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      target_amount: "",
      target_date: "",
      monthly_contribution: "",
      category: "other",
      priority: "medium"
    });
    setEditingGoal(null);
    setShowForm(false);
    setFormError('');
  };

  const handleEdit = (goal) => {
    setEditingGoal(goal);
    setFormData({
      title: goal.title,
      description: goal.description,
      target_amount: goal.target_amount.toString(),
      target_date: goal.target_date,
      monthly_contribution: goal.monthly_contribution.toString(),
      category: goal.category,
      priority: goal.priority
    });
    setShowForm(true);
  };

  const handleDelete = async (goalId) => {
    try {
      const response = await deleteGoal(goalId);
      
      // Show success message from API response or default message
      const successMessage = response?.message || 'Goal deleted successfully!';
      toast.success(successMessage);
      
      // Log the deleted goal details if available
      if (response?.data?.goal) {
        console.log('✅ Goal deleted:', response.data.goal);
      }
      
      // Refresh analytics data
      fetchAnalytics();
    } catch (error) {
      console.error("Error deleting goal:", error);
      toast.error('Failed to delete goal. Please try again.');
    }
  };

  const openGoalModal = (goal) => {
    console.log('🔄 Opening goal modal for:', goal);
    setSelectedGoal(goal);
    setIsWithdrawLocked(true);
    setIsGoalModalOpen(true);
  };

  const closeGoalModal = () => {
    setIsGoalModalOpen(false);
    setSelectedGoal(null);
  };

  const handleContribute = async (goalId, amount) => {
    try {
      await contributeToGoal(goalId, amount);
      toast.success(`Successfully contributed $${amount} to your goal!`);
    } catch (error) {
      console.error("Error contributing to goal:", error);
      toast.error('Failed to contribute to goal. Please try again.');
    }
  };

  // Show loading state while AuthContext initializes
  if (authLoading) {
    return (
      <PageWrapper contentClassName="space-y-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading...</p>
          </div>
        </div>
      </PageWrapper>
    );
  }

  // Show message if not authenticated
  if (!isAuthenticated) {
    return (
      <PageWrapper contentClassName="space-y-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Target className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Please Sign In</h2>
            <p className="text-gray-600">You need to be signed in to view your savings goals.</p>
          </div>
        </div>
      </PageWrapper>
    );
  }

  // Show error state
  if (error && error.status !== 403) {
    return (
      <PageWrapper contentClassName="space-y-8">
        <div className="flex flex-col items-center justify-center h-64 text-center">
          <div className="text-red-500 mb-4">
            <Target className="w-12 h-12" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Unable to Load Goals</h2>
          <p className="text-gray-600 mb-4">Failed to connect to the goals API.</p>
          <Button onClick={refetch} variant="outline">
            Retry Connection
          </Button>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper contentClassName="space-y-6">
        {/* Page Header */}
        <div className="flex items-end justify-between gap-4 w-full">
          <div>
            <h1 className="text-lg font-bold text-gray-900 mb-1">Goal Buckets</h1>
            <p className="text-gray-600 text-sm mb-0">
              {user?.firstName || user?.fullName?.split(' ')[0] || user?.email?.split('@')[0] || 'User'}, track and manage your financial goal buckets.
            </p>
          </div>
          <div className="flex gap-3">
            <Button 
              onClick={() => setShowHistoryModal(true)}
              variant="outline"
              className="bg-white text-gray-800 border-gray-300 hover:bg-gray-50"
            >
              <Clock className="w-4 h-4 mr-2" />
              Progress History
            </Button>
            <Button 
              onClick={() => setShowForm(true)}
              className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white"
              disabled={Boolean(accessError)}
              title={accessError || undefined}
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Goal
            </Button>
          </div>
        </div>

        {/* Goals Page Content Container */}
        <div 
          className="rounded-[24px] border border-gray-200 p-6 shadow-sm"
          style={{
            backgroundColor: 'rgba(107, 114, 128, 0.05)' // Grey with 5% opacity
          }}
        >
          <div className="space-y-6">
        {accessError && (
          <div className="flex flex-col gap-3 rounded-2xl border border-yellow-200 bg-yellow-50 p-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-1 h-5 w-5 text-yellow-600" />
              <div>
                <p className="text-sm font-semibold text-yellow-800">Unit account required for savings goals</p>
                <p className="text-sm text-yellow-700">
                  Complete your Unit account setup so we can enable goal funding. {accessError && (
                    <span className="block text-xs text-yellow-800/80 mt-1">{accessError}</span>
                  )}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => navigate('/user')}
                className="border-yellow-300 text-yellow-800 hover:bg-yellow-100"
              >
                Review Unit Account Setup
              </Button>
            </div>
          </div>
        )}

        {/* Summary Cards (mirroring Smart Savings Buckets) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Total Saved Card */}
          <motion.div
            whileHover={{ 
              scale: 1.02,
              boxShadow: "0 8px 25px rgba(0, 0, 0, 0.1)"
            }}
            transition={{ 
              duration: 0.2,
              ease: "easeInOut"
            }}
            className="h-full"
          >
            <div 
              className="rounded-[24px] relative overflow-hidden h-full flex flex-col"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.5)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
              }}
            >
              {/* Shiny effect overlay */}
              <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
              <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />
              
              <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col">
                <CardHeader className="pb-3 pt-4 px-4 flex-shrink-0">
                  <CardTitle className="text-gray-600 text-sm font-medium">
                    Total Saved
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-2 pb-4 px-4 flex-1 flex flex-col">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-2xl font-bold text-gray-900">
                      ${analyticsData?.totalCurrentAmount?.toLocaleString() || 0}
                    </p>
                    <Wallet className="w-6 h-6 text-gray-900" />
                  </div>
                  <p className="text-xs text-gray-600">
                    {analyticsData?.activeGoals || 0} active goals
                  </p>
                </CardContent>
              </Card>
            </div>
          </motion.div>

          {/* Total Target Card */}
          <motion.div
            whileHover={{ 
              scale: 1.02,
              boxShadow: "0 8px 25px rgba(0, 0, 0, 0.1)"
            }}
            transition={{ 
              duration: 0.2,
              ease: "easeInOut"
            }}
            className="h-full"
          >
            <div 
              className="rounded-[24px] relative overflow-hidden h-full flex flex-col"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.5)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
              }}
            >
              {/* Shiny effect overlay */}
              <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
              <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />
              
              <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col">
                <CardHeader className="pb-3 pt-4 px-4 flex-shrink-0">
                  <CardTitle className="text-gray-600 text-sm font-medium">
                    Total Target
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-2 pb-4 px-4 flex-1 flex flex-col">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-2xl font-bold text-gray-900">
                      ${analyticsData?.totalTargetAmount?.toLocaleString() || 0}
                    </p>
                    <Target className="w-6 h-6 text-gray-900" />
                  </div>
                  <p className="text-xs text-gray-600">
                    {analyticsData?.averageProgress ? Number(analyticsData.averageProgress).toFixed(2) : 0}% complete
                  </p>
                </CardContent>
              </Card>
            </div>
          </motion.div>

          {/* Monthly Auto-Save Card */}
          <motion.div
            whileHover={{ 
              scale: 1.02,
              boxShadow: "0 8px 25px rgba(0, 0, 0, 0.1)"
            }}
            transition={{ 
              duration: 0.2,
              ease: "easeInOut"
            }}
            className="h-full"
          >
            <div 
              className="rounded-[24px] relative overflow-hidden h-full flex flex-col"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.5)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
              }}
            >
              {/* Shiny effect overlay */}
              <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
              <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />
              
              <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col">
                <CardHeader className="pb-3 pt-4 px-4 flex-shrink-0">
                  <CardTitle className="text-gray-600 text-sm font-medium">
                    Monthly Auto-Save
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-2 pb-4 px-4 flex-1 flex flex-col">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-2xl font-bold text-gray-900">
                      ${analyticsData?.totalMonthlyContributions?.toLocaleString() || 0}
                    </p>
                    <Zap className="w-6 h-6 text-gray-900" />
                  </div>
                  <p className="text-xs text-gray-600">AI optimized</p>
                </CardContent>
              </Card>
            </div>
          </motion.div>
        </div>


        {/* Goals Grid */}
        {loading ? (
          <SkeletonList rows={6} />
        ) : goalList.length === 0 ? (
              <div 
                className="relative rounded-[24px] overflow-hidden"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.5)',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                }}
              >
                {/* Shiny effect overlay */}
                <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
                <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />
            
          <Card className="relative z-10 bg-transparent shadow-none border-0">
            <CardContent className="text-center py-12">
              <Target className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No goals found</h3>
              <p className="text-gray-500 mb-4">Get started by creating your first savings goal.</p>
              <div className="space-y-2">
                <Button
                  onClick={() => setShowForm(true)}
                  className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white"
                  disabled={Boolean(accessError)}
                  title={accessError || undefined}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create Your First Goal
                </Button>
                {accessError && (
                  <p className="text-sm text-yellow-700">
                    Complete your account setup to start creating savings goals.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {goalList.map((goal) => {
              const progress = (goal.current_amount / goal.target_amount) * 100;
              const daysRemaining = Math.ceil((new Date(goal.target_date) - new Date()) / (1000 * 60 * 60 * 24));
              const categoryInfo = resolveCategoryInfo(goal);

              return (
                <motion.div
                  key={goal.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ 
                    scale: 1.02,
                    boxShadow: "0 8px 25px rgba(0, 0, 0, 0.1)"
                  }}
                  transition={{ 
                    duration: 0.2,
                    ease: "easeInOut"
                  }}
                  className="h-full"
                  onClick={() => openGoalModal(goal)}
                >
                  <div 
                    className="rounded-[24px] relative overflow-hidden h-full flex flex-col cursor-pointer"
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.5)',
                      backdropFilter: 'blur(10px)',
                      WebkitBackdropFilter: 'blur(10px)',
                      border: '1px solid rgba(255, 255, 255, 0.3)',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                    }}
                  >
                    {/* Shiny effect overlay */}
                    <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
                    <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />
                    
                    <Card className="relative z-10 bg-transparent border-0 shadow-none h-full flex flex-col">
                      <CardHeader className="pb-2 pt-4 px-4 flex-shrink-0">
                        <div className="flex items-start justify-between gap-3">
                          <CardTitle className="text-gray-600 text-sm font-medium flex-1 min-w-0">
                            {goal.title}
                          </CardTitle>
                          <Badge className={`${categoryInfo?.color} whitespace-nowrap flex-shrink-0 px-3 max-w-[140px] overflow-hidden text-ellipsis`}
                            title={categoryInfo?.label}
                          >
                            {categoryInfo?.label}
                          </Badge>
                        </div>
                        <div className="mt-1 min-h-[1rem]">
                          {goal.description && (
                            <p className="text-xs text-gray-500">{goal.description}</p>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent className="pt-2 pb-4 px-4 flex-1 flex flex-col">
                        <div className="space-y-3 flex-1">
                          <div className="flex items-center justify-between text-xs text-gray-600">
                            <span>Progress</span>
                            <span className="font-semibold text-gray-900">
                              ${goal.current_amount.toLocaleString()} / ${goal.target_amount.toLocaleString()}
                            </span>
                          </div>
                          <Progress value={progress} className="h-2" />
                          <div className="text-[11px] text-gray-500 text-center">
                            {progress.toFixed(2)}% complete
                          </div>
                          
                          <div className="flex items-center justify-between text-xs text-gray-600 pt-1">
                            <span>Monthly Contribution</span>
                            <span className="font-semibold text-gray-900">
                              ${goal.monthly_contribution.toLocaleString()}
                            </span>
                          </div>
                          
                          <div className="flex items-center justify-between text-xs text-gray-600">
                            <span>Target Date</span>
                            <span className="text-gray-900">
                              {format(new Date(goal.target_date), 'MMM d, yyyy')}
                            </span>
                          </div>
                          
                          {daysRemaining > 0 && (
                            <div className="flex items-center justify-between text-[11px] text-gray-600">
                              <span>Days Remaining</span>
                              <span className="font-medium text-gray-900">
                                {daysRemaining} days
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-3 mt-auto">
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="text-xs"
                            onClick={(e) => { e.stopPropagation(); handleEdit(goal); }}
                          >
                            <Edit className="w-3 h-3 mr-1" />
                            Edit
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="text-xs text-red-600 hover:text-red-700"
                            onClick={(e) => { e.stopPropagation(); handleDelete(goal.id); }}
                          >
                            <Trash2 className="w-3 h-3 mr-1" />
                            Delete
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
          </div>
        </div>

        {/* Add/Edit Goal Form */}
        {showForm && createPortal(
          <AnimatePresence>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
              onClick={resetForm}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl p-6"
                onClick={(e) => e.stopPropagation()}
              >
                <h2 className="text-xl font-semibold mb-4">
                  {editingGoal ? 'Edit Goal' : 'Add New Goal'}
                </h2>
                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <Label htmlFor="title">Goal Title</Label>
                    <Input
                      id="title"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="Emergency Fund"
                      required
                    />
                  </div>
                  <div className="relative">
                    <Label>Category</Label>
                    <button
                      type="button"
                      onClick={() => setShowCategoryDropdownForm(prev => !prev)}
                      className="w-full flex items-center justify-between h-10 px-3 py-2 text-sm bg-white border border-gray-200 rounded-md focus:outline-none focus:border-gray-400"
                    >
                      <span className="flex items-center gap-2">
                        {(() => {
                          const cat = categories.find(c => c.value === formData.category) || categories[0];
                          const IconComp = cat.icon || DollarSign;
                          return <IconComp className={`w-4 h-4 ${cat.iconColor || 'text-gray-500'}`} />;
                        })()}
                        {categories.find(c => c.value === formData.category)?.label || 'Select category'}
                      </span>
                      <span className="text-gray-400">▼</span>
                    </button>
                    {showCategoryDropdownForm && (
                      <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg">
                        {categories.map((cat) => (
                          <button
                            key={cat.value}
                            type="button"
                            onClick={() => { setFormData({ ...formData, category: cat.value }); setShowCategoryDropdownForm(false); }}
                            className={`w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-gray-50 ${formData.category === cat.value ? 'bg-gray-50' : ''}`}
                          >
                            <span className="flex items-center gap-2">
                              {React.createElement(cat.icon || DollarSign, { className: `w-4 h-4 ${cat.iconColor || 'text-gray-500'}` })}
                              {cat.label}
                            </span>
                            {formData.category === cat.value && (
                              <CheckCircle className="w-4 h-4 text-black" />
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="target_amount">Target Amount</Label>
                    <Input
                      id="target_amount"
                      type="number"
                      step="0.01"
                      value={formData.target_amount}
                      onChange={(e) => setFormData({ ...formData, target_amount: e.target.value })}
                      placeholder="5000"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="target_date">Target Date</Label>
                    <DatePicker
                      value={formData.target_date}
                      onChange={(val) => setFormData({ ...formData, target_date: val })}
                      placeholder="Select target date"
                      triggerClassName="w-full"
                    />
                  </div>
                  <div>
                    <Label htmlFor="monthly_contribution">Monthly Contribution</Label>
                    <Input
                      id="monthly_contribution"
                      type="number"
                      step="0.01"
                      value={formData.monthly_contribution}
                      onChange={(e) => setFormData({ ...formData, monthly_contribution: e.target.value })}
                      placeholder="500"
                      required
                    />
                  </div>
                  <div className="relative">
                    <Label>Priority</Label>
                    <button
                      type="button"
                      onClick={() => setShowPriorityDropdownForm(prev => !prev)}
                      className="w-full flex items-center justify-between h-10 px-3 py-2 text-sm bg-white border border-gray-200 rounded-md focus:outline-none focus:border-gray-400"
                    >
                      <span className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${formData.priority === 'high' ? 'bg-red-500' : formData.priority === 'medium' ? 'bg-yellow-500' : 'bg-green-500'}`}></span>
                        {formData.priority.charAt(0).toUpperCase() + formData.priority.slice(1)}
                      </span>
                      <span className="text-gray-400">▼</span>
                    </button>
                    {showPriorityDropdownForm && (
                      <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg">
                        {['low','medium','high'].map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => { setFormData({ ...formData, priority: p }); setShowPriorityDropdownForm(false); }}
                            className={`w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-gray-50 ${formData.priority === p ? 'bg-gray-50' : ''}`}
                          >
                            <span className="flex items-center gap-2">
                              <span className={`w-2.5 h-2.5 rounded-full ${p === 'high' ? 'bg-red-500' : p === 'medium' ? 'bg-yellow-500' : 'bg-green-500'}`}></span>
                              {p.charAt(0).toUpperCase() + p.slice(1)}
                            </span>
                            {formData.priority === p && (
                              <CheckCircle className="w-4 h-4 text-black" />
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  <div className="col-span-1">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => {
                        const next = (e.target.value || '').slice(0, 20);
                        setFormData({ ...formData, description: next });
                      }}
                      placeholder="Save for unexpected expenses"
                      maxLength={20}
                    />
                    <div className="text-xs text-gray-500 mt-1">{(formData.description || '').length}/20</div>
                  </div>
                  
                  {formError && <FormError message={formError} />}
                  
                  <div className="flex gap-3 pt-4 col-span-1 md:col-span-2 justify-end">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={resetForm}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                    <Button type="submit" className="flex-1">
                      {editingGoal ? 'Update Goal' : 'Add Goal'}
                    </Button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          </AnimatePresence>,
          document.body
        )}
      {/* Goal Detail Modal */}
      {console.log('🔄 Rendering GoalDetailModal with:', { 
        goal: selectedGoal, 
        isOpen: isGoalModalOpen
      })}
      <GoalDetailModal 
        goal={selectedGoal} 
        isOpen={isGoalModalOpen} 
        onClose={closeGoalModal} 
      />
      
      {/* Progress History Modal */}
      <ProgressHistoryModal 
        isOpen={showHistoryModal} 
        onClose={() => setShowHistoryModal(false)} 
      />
      
      {/* Legacy Goal Detail Modal (Smart Buckets-style) - Keep for fallback */}
      <AnimatePresence>
        {false && isGoalModalOpen && selectedGoal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6"
            >
              {/* Header */}
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                  {(() => {
                    const cat = categories.find(c => c.value === selectedGoal.category);
                    const IconComp = cat?.icon || Wallet;
                    const iconColor = cat?.iconColor || 'text-purple-600';
                    return <IconComp className={`w-8 h-8 ${iconColor}`} />;
                  })()}
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">{selectedGoal.title}</h3>
                      <span className="inline-block rounded-full bg-red-100 text-red-700 border border-red-200 text-xs px-2 py-1 transition-transform hover:scale-105">
                      {resolveCategoryInfo(selectedGoal)?.label || 'Goal'}
                    </span>
                  </div>
                </div>
                <button onClick={closeGoalModal} className="text-gray-400 hover:text-gray-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Progress */}
              <div className="flex items-center gap-3 mb-4">
                <span className="text-sm text-gray-600">Progress</span>
                <div className="flex-1 bg-gray-200 rounded-full h-2">
                  <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${Math.min(100, (selectedGoal.current_amount / selectedGoal.target_amount) * 100 || 0)}%` }}></div>
                </div>
                <span className="text-sm text-gray-600">
                  {`${Math.min(100, (selectedGoal.current_amount / selectedGoal.target_amount) * 100 || 0).toFixed(2)}%`}
                </span>
              </div>

              {/* Amounts */}
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="bg-gray-100 rounded-lg p-3">
                  <p className="text-sm text-gray-600 mb-1">Current Balance</p>
                  <p className="text-xl font-bold text-gray-900">${(selectedGoal.current_amount || 0).toLocaleString()}</p>
                </div>
                <div className="bg-gray-100 rounded-lg p-3">
                  <p className="text-sm text-gray-600 mb-1">Target</p>
                  <p className="text-xl font-bold text-gray-900">${(selectedGoal.target_amount || 0).toLocaleString()}</p>
                </div>
              </div>

              {/* Details */}
              <div className="space-y-2 mb-4">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Remaining</span>
                  <span className="text-sm font-medium text-gray-900">${Math.max(0, (selectedGoal.target_amount || 0) - (selectedGoal.current_amount || 0)).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Auto-Save</span>
                  <span className="text-sm font-medium text-green-600">${(selectedGoal.monthly_contribution || 0).toLocaleString()}/paycheck</span>
                </div>
              </div>

              {/* Goal-Based Lock (orange line) */}
              <div className="border border-orange-300 rounded-lg p-3 mb-4 bg-orange-50 flex items-center gap-2">
                {isWithdrawLocked ? (
                  <Lock className="w-4 h-4 text-orange-500" />
                ) : (
                  <Unlock className="w-4 h-4 text-green-500" />
                )}
                <span className="text-sm font-medium text-orange-700 flex-1">Goal-Based Lock</span>
                <button
                  onClick={() => setIsWithdrawLocked(!isWithdrawLocked)}
                  className={`w-10 h-6 rounded-full transition-colors ${isWithdrawLocked ? 'bg-blue-500' : 'bg-gray-300'}`}
                >
                  <div className={`w-6 h-6 bg-white rounded-full transition-transform ${isWithdrawLocked ? 'translate-x-4' : 'translate-x-0'} mt-0 shadow-sm`}></div>
                </button>
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <Button className="flex-1 bg-gray-400 hover:bg-gray-500 text-white">
                  <ArrowUp className="w-4 h-4 mr-2" />
                  Add Money
                </Button>
                <Button 
                  className={`flex-1 ${isWithdrawLocked ? 'bg-gray-300 text-gray-500 cursor-not-allowed' : 'bg-gray-400 hover:bg-gray-500 text-white'}`}
                  disabled={isWithdrawLocked}
                >
                  <ArrowDown className="w-4 h-4 mr-2" />
                  Withdraw
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* AI Suggestions Widget */}
      <AISuggestionsWidget onGoalCreated={fetchAnalytics} />
    </PageWrapper>
  );
}
