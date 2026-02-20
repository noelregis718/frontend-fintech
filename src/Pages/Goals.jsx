import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { toast } from "react-hot-toast";
import { Plus, Clock } from "lucide-react";

// Modular Components
import { GoalOverview } from "../components/goals/GoalKPIs";
import { GoalList } from "../components/goals/GoalList";
import { GoalFormModal } from "../components/goals/GoalModals";

// Services & Hooks
import { SavingsGoalService } from "../services/api/savingsGoalService";
import { goalSchema } from "../validation/goalSchema";
import { useGoals } from "../hooks/useGoals";
import { useAuth } from "../services/auth/AuthContext";
import { useDataRefresh } from "../hooks/useDataRefresh";
import userService from "../services/api/userService";

// UI Components
import PageWrapper from "../components/layout/PageWrapper";
import { Button } from "../components/ui/button";
import GoalDetailModal from "../components/dashboard/GoalDetailModal";
import ProgressHistoryModal from "../components/dashboard/ProgressHistoryModal";
import AISuggestionsWidget from "../components/dashboard/AISuggestionsWidget";

export default function Goals() {
  const aiWidgetRef = useRef(null);
  const [showForm, setShowForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [accessError, setAccessError] = useState(null);
  const [kycStatus, setKycStatus] = useState(null);
  const [kycLoading, setKycLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: "", description: "", target_amount: "", target_date: "",
    monthly_contribution: "", category: "other", priority: "medium"
  });
  const [formError, setFormError] = useState('');

  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const { goals, loading, error, createGoal, updateGoal, deleteGoal, contributeToGoal, refetch } = useGoals({ is_active: true }, isAuthenticated);
  const goalList = Array.isArray(goals) ? goals : [];

  const fetchAnalytics = async () => {
    try {
      const response = await SavingsGoalService.getSavingsAnalytics();
      if (response.data?.success) { setAnalyticsData(response.data.data); setAccessError(null); }
    } catch (error) {
      console.error('Error fetching analytics:', error);
      const status = error?.response?.status || error?.status;
      if (status === 403) {
        // Only set access error if we don't have a confirmed KYC status yet or if KYC is definitely incomplete
        setAccessError(error?.response?.data?.message || error?.message || 'Bank account setup incomplete.');
      }
      else toast.error('Failed to load goal analytics.');
    }
  };

  const fetchKycStatus = async () => {
    if (!isAuthenticated) return;
    setKycLoading(true);
    try {
      const response = await userService.getUnitKYCStatus();
      if (response.success) {
        setKycStatus(response.data);
      }
    } catch (error) {
      console.error('Error fetching KYC status in Goals:', error);
    } finally {
      setKycLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      // Initial fetch of KYC status and baseline data
      fetchKycStatus();
    }
  }, [isAuthenticated, authLoading]);

  useEffect(() => {
    // Only fetch goals/analytics if we have KYC status AND (it's complete OR we don't have an access error yet)
    if (isAuthenticated && !authLoading && kycStatus) {
      const isKycComplete = kycStatus?.isComplete || kycStatus?.hasUnitCustomer || kycStatus?.unitCustomerId;

      // Gatekeeper: Only fetch if KYC is definitely complete
      // OR if we're willing to try once (but we should probably just wait for KYC)
      if (isKycComplete) {
        refetch();
        fetchAnalytics();
      } else if (!accessError) {
        console.log('⏳ KYC incomplete and no access error yet, checking analytics once...');
        fetchAnalytics();
      }
    }
  }, [isAuthenticated, authLoading, kycStatus, accessError, refetch]);

  useDataRefresh(() => {
    if (isAuthenticated && !authLoading && kycStatus) {
      const isKycComplete = kycStatus?.isComplete || kycStatus?.hasUnitCustomer || kycStatus?.unitCustomerId;
      if (isKycComplete) {
        refetch();
        fetchAnalytics();
      }
      fetchKycStatus();
    }
  }, [isAuthenticated, authLoading, kycStatus, accessError, refetch]);

  useEffect(() => {
    if (location.state?.openAddGoal) setShowForm(true);
  }, [location.state]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const parsed = goalSchema.safeParse(formData);
    if (!parsed.success) { setFormError(parsed.error.errors?.[0]?.message || 'Check form'); return; }
    const goalData = { ...parsed.data, current_amount: editingGoal?.current_amount || 0 };

    try {
      if (editingGoal) {
        await updateGoal(editingGoal.id, goalData);
        toast.success('Goal updated'); resetForm(); fetchAnalytics();
      } else {
        const createResponse = await SavingsGoalService.createGoal({
          title: goalData.title, description: goalData.description,
          targetAmount: parseFloat(goalData.target_amount), currentAmount: parseFloat(goalData.current_amount || 0),
          targetDate: goalData.target_date, category: goalData.category, priority: goalData.priority,
          monthlyContribution: parseFloat(goalData.monthly_contribution)
        });
        toast.success('Goal created');
        await refetch(); resetForm(); fetchAnalytics();
      }
    } catch (err) { toast.error('Failed to save goal'); }
  };

  const resetForm = () => {
    setFormData({ title: "", description: "", target_amount: "", target_date: "", monthly_contribution: "", category: "other", priority: "medium" });
    setEditingGoal(null); setShowForm(false); setFormError('');
  };

  const handleEdit = (goal) => {
    setEditingGoal(goal);
    setFormData({
      title: goal.title, description: goal.description, target_amount: goal.target_amount.toString(),
      target_date: goal.target_date, monthly_contribution: goal.monthly_contribution.toString(),
      category: goal.category, priority: goal.priority
    });
    setShowForm(true);
  };

  if (authLoading) return <PageWrapper><div className="flex h-64 items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div></PageWrapper>;
  if (!isAuthenticated) return <PageWrapper><div className="text-center py-20"><h2 className="text-2xl font-bold mb-2">Please Sign In</h2><p>You need to be signed in to view your goals.</p></div></PageWrapper>;

  return (
    <PageWrapper wrapperClassName="bg-[#F5F5FA] px-6 pt-2 pb-3" contentClassName="space-y-6">
      <div className="flex items-center justify-between gap-4 w-full mt-1 -mb-3 pb-3 border-b border-gray-300 -mx-2 px-2">
        <div>
          <h1 className="text-[17.5px] font-bold text-gray-900 mb-1">Goal Buckets</h1>
          <p className="text-gray-600 text-[13.5px] font-medium leading-tight">
            {user?.firstName || user?.fullName?.split(' ')[0] || user?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'User'}, track and manage your goals.
          </p>
        </div>
        <div className="flex gap-3">
          <Button onClick={() => setShowHistoryModal(true)} variant="outline" className="bg-white"><Clock className="w-4 h-4 mr-2" />History</Button>
          <Button onClick={() => aiWidgetRef.current?.open()} variant="outline" className="bg-white">Suggestions</Button>
          <Button
            onClick={() => setShowForm(true)}
            variant="outline"
            className="bg-white text-gray-800 border-gray-300 hover:bg-gray-50"
            disabled={accessError && !(kycStatus?.isComplete || kycStatus?.hasUnitCustomer || kycStatus?.unitCustomerId)}
          >
            <Plus className="w-4 h-4 mr-2" />Add Goal
          </Button>
        </div>
      </div>

      {/* Check if we should show the warning banner */}
      {(accessError && !(kycStatus?.isComplete || kycStatus?.hasUnitCustomer || kycStatus?.unitCustomerId)) && (
        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-2xl flex justify-between items-center">
          <p className="text-sm text-yellow-800 font-medium">Unit account required. {accessError}</p>
          <Button variant="outline" onClick={() => navigate('/user', { state: { activeTab: 'kyc' } })} className="border-yellow-300">Review Setup</Button>
        </div>
      )}

      <GoalOverview analyticsData={analyticsData} />

      <GoalList
        goalList={goalList} loading={loading}
        onOpenGoal={(goal) => { setSelectedGoal(goal); setIsGoalModalOpen(true); }}
        onEdit={handleEdit} onDelete={deleteGoal} onShowForm={() => setShowForm(true)}
        accessError={kycStatus?.isComplete || kycStatus?.hasUnitCustomer || kycStatus?.unitCustomerId ? null : accessError}
      />



      <GoalFormModal
        showForm={showForm} editingGoal={editingGoal} formData={formData}
        setFormData={setFormData} formError={formError} onSubmit={handleSubmit} onReset={resetForm}
      />

      {
        selectedGoal && (
          <GoalDetailModal isOpen={isGoalModalOpen} onClose={() => { setIsGoalModalOpen(false); setSelectedGoal(null); }} goal={selectedGoal} onUpdate={refetch} />
        )
      }

      <ProgressHistoryModal isOpen={showHistoryModal} onClose={() => setShowHistoryModal(false)} goals={goalList} analyticsData={analyticsData} />
      <AISuggestionsWidget
        ref={aiWidgetRef}
        onGoalCreated={() => { refetch(); fetchAnalytics(); }}
        isFloating={true}
        showFloatingButton={false}
      />
    </PageWrapper >
  );
}
