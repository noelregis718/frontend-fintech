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
  Trash2
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useDispatch, useSelector } from 'react-redux';
import { fetchGoals, createGoal as createGoalAction, updateGoal as updateGoalAction } from '../store/slices/goalSlice';
import { format } from "date-fns";
import Pagination from "../components/common/Pagination";
import SkeletonList from "../components/common/SkeletonList";

export default function Goals() {
  const [goals, setGoals] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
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

  const dispatch = useDispatch();
  const goalsState = useSelector(s => s.goals);
  useEffect(() => { dispatch(fetchGoals()); }, [dispatch]);

  const loadGoals = async () => {
    setIsLoading(true);
    try {
      const res = await SavingsGoalService.getGoals();
      setGoals(res.data || []);
    } catch (error) {
      console.error("Error loading goals:", error);
      setGoals([]);
    } finally {
      setIsLoading(false);
    }
  };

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
        await dispatch(updateGoalAction({ id: editingGoal.id, updates: goalData }));
      } else {
        await dispatch(createGoalAction(goalData));
      }

      resetForm();
    } catch (error) {
      console.error("Error saving goal:", error);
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
    setShowForm(false);
    setEditingGoal(null);
  };

  const handleEdit = (goal) => {
    setFormData({
      title: goal.title,
      description: goal.description || "",
      target_amount: goal.target_amount.toString(),
      target_date: goal.target_date,
      monthly_contribution: goal.monthly_contribution?.toString() || "",
      category: goal.category,
      priority: goal.priority
    });
    setEditingGoal(goal);
    setShowForm(true);
  };

  const handleDelete = async (goalId) => {
    if (window.confirm("Are you sure you want to delete this goal?")) {
      try {
        await SavingsGoalService.deleteGoal(goalId);
        // Remove the goal from local state
        setGoals(prevGoals => prevGoals.filter(goal => goal.id !== goalId));
      } catch (error) {
        console.error("Error deleting goal:", error);
      }
    }
  };

  const getCategoryColor = (category) => {
    return categories.find(cat => cat.value === category)?.color || "bg-gray-100 text-gray-800";
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="flex items-center gap-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          <span className="text-gray-600">Loading your savings goals...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 bg-slate-50">
      <div className="max-w-6xl mx-auto space-y-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-between items-center"
        >
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Savings Goals</h1>
            <p className="text-gray-600 mt-1">Track your progress toward financial success.</p>
          </div>
          <Button
            onClick={() => setShowForm(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            <Plus className="w-5 h-5 mr-2" />
            New Goal
          </Button>
        </motion.div>

        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <Card className="border-0 shadow-lg bg-white">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-gray-800">
                    <Target className="w-6 h-6 text-indigo-600" />
                    {editingGoal ? "Edit Goal" : "Create New Goal"}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <FormError message={formError} />
                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="title">Goal Title</Label>
                        <Input
                          id="title"
                          value={formData.title}
                          onChange={(e) => setFormData({...formData, title: e.target.value})}
                          placeholder="e.g., Emergency Fund"
                          className="bg-gray-100 border-gray-200 focus:border-gray-200 focus:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 focus:outline-none"
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="category">Category</Label>
                        <Select value={formData.category} onValueChange={(value) => setFormData({...formData, category: value})}>
                          <SelectTrigger className="!bg-gray-100 !border-gray-200 focus:!border-gray-200 focus:!ring-0 focus:!outline-none">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {categories.map((category) => (
                              <SelectItem key={category.value} value={category.value}>
                                {category.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="target_amount">Target Amount ($)</Label>
                        <Input
                          id="target_amount"
                          type="number"
                          value={formData.target_amount}
                          onChange={(e) => setFormData({...formData, target_amount: e.target.value})}
                          placeholder="10000"
                          className="bg-gray-100 border-gray-200 focus:border-gray-200 focus:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 focus:outline-none"
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="target_date">Target Date</Label>
                        <Input
                          id="target_date"
                          type="date"
                          value={formData.target_date}
                          onChange={(e) => setFormData({...formData, target_date: e.target.value})}
                          className="bg-gray-100 border-gray-200 focus:border-gray-200 focus:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 focus:outline-none"
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="monthly_contribution">Monthly Contribution ($)</Label>
                        <Input
                          id="monthly_contribution"
                          type="number"
                          value={formData.monthly_contribution}
                          onChange={(e) => setFormData({...formData, monthly_contribution: e.target.value})}
                          placeholder="500"
                          className="bg-gray-100 border-gray-200 focus:border-gray-200 focus:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 focus:outline-none"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="priority">Priority</Label>
                        <Select value={formData.priority} onValueChange={(value) => setFormData({...formData, priority: value})}>
                          <SelectTrigger className="!bg-gray-100 !border-gray-200 focus:!border-gray-200 focus:!ring-0 focus:!outline-none">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="high">High Priority</SelectItem>
                            <SelectItem value="medium">Medium Priority</SelectItem>
                            <SelectItem value="low">Low Priority</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="description">Description (Optional)</Label>
                      <Textarea
                        id="description"
                        value={formData.description}
                        onChange={(e) => setFormData({...formData, description: e.target.value})}
                        placeholder="Add details about your goal..."
                        rows={3}
                        className="bg-gray-100 border-gray-200 focus:border-gray-200 focus:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0 focus:outline-none"
                      />
                    </div>

                    <div className="flex gap-3 justify-end">
                      <Button type="button" onClick={resetForm} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                        Cancel
                      </Button>
                      <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white">
                        {editingGoal ? "Update Goal" : "Create Goal"}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {goalsState.loading ? (
          <SkeletonList rows={6} />
        ) : goals.length === 0 && !showForm ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className="text-center py-12 border-2 border-dashed bg-slate-50">
              <CardContent>
                <Target className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-700 mb-2">No Goals Yet</h3>
                <p className="text-gray-500 mb-6 max-w-sm mx-auto">
                  Start building your financial future by creating your first savings goal.
                </p>
                <Button
                  onClick={() => setShowForm(true)}
                  className="bg-indigo-600 hover:bg-indigo-700"
                >
                  Create Your First Goal
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        ) : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
            <AnimatePresence>
              {goals.map((goal, index) => {
                const progressPercent = (goal.current_amount / goal.target_amount) * 100;
                const remaining = goal.target_amount - goal.current_amount;

                return (
                  <motion.div
                    key={goal.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                  >
                    <Card className="border-0 shadow-sm hover:shadow-md transition-all duration-300 bg-white">
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className="space-y-1">
                            <h3 className="font-bold text-lg text-gray-900">{goal.title}</h3>
                            <Badge variant="secondary" className={getCategoryColor(goal.category)}>
                                {goal.category}
                            </Badge>
                          </div>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEdit(goal)}
                              className="w-8 h-8 text-gray-500 hover:bg-slate-100"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(goal.id)}
                              className="w-8 h-8 text-red-500 hover:bg-red-100 hover:text-red-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>

                      <CardContent className="space-y-4">
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-600">Progress</span>
                            <span className="font-medium text-gray-800">{Math.round(progressPercent)}%</span>
                          </div>
                          <Progress value={progressPercent} className="h-2 [&>div]:bg-indigo-600" />
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-center">
                          <div className="p-3 bg-slate-50 rounded-lg">
                            <p className="text-xs text-gray-500">Current</p>
                            <p className="font-bold text-lg text-gray-800">
                              ${goal.current_amount?.toLocaleString() || 0}
                            </p>
                          </div>
                          <div className="p-3 bg-slate-50 rounded-lg">
                            <p className="text-xs text-gray-500">Target</p>
                            <p className="font-bold text-lg text-gray-800">
                              ${goal.target_amount?.toLocaleString()}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-3 pt-4 border-t">
                          <div className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-1 text-gray-600">
                              <DollarSign className="w-3 h-3" />
                              <span>Remaining</span>
                            </div>
                            <span className="font-medium">${remaining?.toLocaleString()}</span>
                          </div>

                          <div className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-1 text-gray-600">
                              <Calendar className="w-3 h-3" />
                              <span>Target Date</span>
                            </div>
                            <span className="font-medium">
                              {format(new Date(goal.target_date), "MMM d, yyyy")}
                            </span>
                          </div>

                          {goal.monthly_contribution > 0 && (
                            <div className="flex items-center justify-between text-sm">
                              <div className="flex items-center gap-1 text-gray-600">
                                <TrendingUp className="w-3 h-3" />
                                <span>Monthly</span>
                              </div>
                              <span className="font-medium">
                                ${goal.monthly_contribution?.toLocaleString()}/mo
                              </span>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {goals.length === 0 && <SkeletonList rows={6} />}
            <div className="pt-2 md:col-span-2 xl:col-span-3"><Pagination onPrev={() => {}} onNext={() => {}} /></div>
          </div>
        )}
      </div>
    </div>
  );
}
