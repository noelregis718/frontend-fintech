import React, { useState, useEffect } from "react";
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
import {
  Target,
  Plus,
  Calendar,
  DollarSign,
  TrendingUp,
  Edit,
  Trash2,
  CheckCircle
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import Pagination from "../components/common/Pagination";
import SkeletonList from "../components/common/SkeletonList";
import { useGoals } from "../hooks/useGoals";
import { useAuth } from "../services/auth/AuthContext";
import { toast } from "react-hot-toast";

export default function Goals() {
  const [showForm, setShowForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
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
    { value: "emergency", label: "Emergency Fund", color: "bg-red-100 text-red-800" },
    { value: "vacation", label: "Vacation", color: "bg-blue-100 text-blue-800" },
    { value: "house", label: "House", color: "bg-green-100 text-green-800" },
    { value: "car", label: "Car", color: "bg-purple-100 text-purple-800" },
    { value: "education", label: "Education", color: "bg-yellow-100 text-yellow-800" },
    { value: "retirement", label: "Retirement", color: "bg-indigo-100 text-indigo-800" },
    { value: "other", label: "Other", color: "bg-gray-100 text-gray-800" }
  ];

  // Get authentication state
  const { user, isAuthenticated, loading: authLoading } = useAuth();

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

  // Trigger goals fetch when authentication becomes available
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      // Add a delay to prevent rate limiting
      const timeoutId = setTimeout(() => {
        refetch();
      }, 2000);
      
      return () => clearTimeout(timeoutId);
    }
  }, [isAuthenticated, authLoading, refetch]);

  // Handle goals errors
  useEffect(() => {
    if (error) {
      console.error('🔍 Goals Error Details:', error);
      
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
      } else {
        await createGoal(goalData);
        toast.success('Goal created successfully!');
      }

      resetForm();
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
      await deleteGoal(goalId);
      toast.success('Goal deleted successfully!');
    } catch (error) {
      console.error("Error deleting goal:", error);
      toast.error('Failed to delete goal. Please try again.');
    }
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
      <div className="min-h-screen p-6 bg-slate-50">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show message if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen p-6 bg-slate-50">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <Target className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Please Sign In</h2>
              <p className="text-gray-600">You need to be signed in to view your savings goals.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="min-h-screen p-6 bg-slate-50">
        <div className="max-w-7xl mx-auto space-y-8">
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
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 bg-slate-50">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex items-end justify-between gap-4 w-full">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Savings Goals</h1>
            <p className="text-gray-600 mt-1">
              {user?.firstName || user?.fullName?.split(' ')[0] || user?.email?.split('@')[0] || 'User'}, track and manage your financial goals
            </p>
          </div>
          <Button 
            onClick={() => setShowForm(true)}
            className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Goal
          </Button>
        </div>



        {/* Goals Grid */}
        {loading ? (
          <SkeletonList rows={6} />
        ) : goals.length === 0 ? (
          <Card className="bg-white shadow-sm border-0">
            <CardContent className="text-center py-12">
              <Target className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No goals found</h3>
              <p className="text-gray-500 mb-4">Get started by creating your first savings goal.</p>
              <Button onClick={() => setShowForm(true)} className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white">
                <Plus className="w-4 h-4 mr-2" />
                Create Your First Goal
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {goals.map((goal) => {
              const progress = (goal.current_amount / goal.target_amount) * 100;
              const daysRemaining = Math.ceil((new Date(goal.target_date) - new Date()) / (1000 * 60 * 60 * 24));
              const categoryInfo = categories.find(cat => cat.value === goal.category);

              return (
                <motion.div
                  key={goal.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="font-semibold text-gray-900">{goal.title}</h3>
                      <p className="text-sm text-gray-500">{goal.description}</p>
                    </div>
                    <Badge className={categoryInfo?.color}>
                      {categoryInfo?.label}
                    </Badge>
                  </div>

                  <div className="space-y-3 mb-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Progress</span>
                      <span className="text-sm font-medium text-gray-900">
                        ${goal.current_amount.toLocaleString()} / ${goal.target_amount.toLocaleString()}
                      </span>
                    </div>
                    <Progress value={progress} className="h-2" />
                    <div className="text-xs text-gray-500 text-center">
                      {progress.toFixed(1)}% complete
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Monthly Contribution</span>
                      <span className="text-sm font-medium text-gray-900">
                        ${goal.monthly_contribution.toLocaleString()}
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Target Date</span>
                      <span className="text-sm text-gray-900">
                        {format(new Date(goal.target_date), 'MMM d, yyyy')}
                      </span>
                    </div>
                    
                    {daysRemaining > 0 && (
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Days Remaining</span>
                        <span className="text-sm font-medium text-gray-900">
                          {daysRemaining} days
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleEdit(goal)}
                    >
                      <Edit className="w-4 h-4 mr-1" />
                      Edit
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleDelete(goal.id)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4 mr-1" />
                      Delete
                    </Button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Add/Edit Goal Form */}
        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white rounded-lg shadow-xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto"
              >
                <h2 className="text-xl font-semibold mb-4">
                  {editingGoal ? 'Edit Goal' : 'Add New Goal'}
                </h2>
                <form onSubmit={handleSubmit} className="space-y-4">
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
                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Save for unexpected expenses"
                    />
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
                    <Input
                      id="target_date"
                      type="date"
                      value={formData.target_date}
                      onChange={(e) => setFormData({ ...formData, target_date: e.target.value })}
                      required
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
                  <div>
                    <Label htmlFor="category">Category</Label>
                    <select
                      id="category"
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded-md"
                    >
                      {categories.map(category => (
                        <option key={category.value} value={category.value}>
                          {category.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="priority">Priority</Label>
                    <select
                      id="priority"
                      value={formData.priority}
                      onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                      className="w-full p-2 border border-gray-300 rounded-md"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                  
                  {formError && <FormError message={formError} />}
                  
                  <div className="flex gap-3 pt-4">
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
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
