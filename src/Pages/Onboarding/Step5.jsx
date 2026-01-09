import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../services/auth/AuthContext';
import { hasCompletedOnboarding, getOnboardingRedirectRoute } from '../../services/storage/onboardingStorage';
import { trackOnboardingProgress } from '../../utils/onboardingProgress';
import userService from '../../services/api/userService';
import { CreditCard, PiggyBank, X, Edit3 } from 'lucide-react';

function SplitRow({ icon, title, desc, percent, amount, color, onClick }) {
  const colorMap = {
    rose: 'bg-rose-100 text-rose-600',
    emerald: 'bg-emerald-100 text-emerald-600',
    indigo: 'bg-indigo-100 text-indigo-600',
    slate: 'bg-slate-100 text-slate-600',
  };
  const badge = colorMap[color || 'slate'];

  return (
    <div 
      onClick={onClick}
      className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-4 py-3 hover:shadow-md hover:border-purple-300 transition-all duration-300 cursor-pointer group"
    >
      <div className="flex items-start gap-2">
        <span className={`flex h-6 w-6 items-center justify-center rounded-full ${badge}`}>{icon}</span>
        <div>
          <div className="text-sm font-semibold text-gray-900">{title}</div>
          <div className="text-xs text-gray-500">{desc}</div>
        </div>
      </div>
      <div className="text-right flex items-center gap-2">
        <div>
          <div className="text-xs font-semibold text-gray-900">{percent}</div>
          <div className="text-xs text-gray-500">{amount}</div>
        </div>
        <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <Edit3 className="w-3 h-3 text-purple-600" />
        </div>
      </div>
    </div>
  );
}

function EditModal({ isOpen, onClose, category, allocations, onSave, isSaving, monthlyIncome }) {
  const [tempValues, setTempValues] = useState({
    percent: allocations[category]?.percent || '0',
    amount: allocations[category]?.amount || '0'
  });

  const handleSave = () => {
    onSave(category, tempValues);
    onClose();
  };

  const handleClose = () => {
    setTempValues({
      percent: allocations[category]?.percent || '0',
      amount: allocations[category]?.amount || '0'
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-8 transform transition-all duration-300 scale-100">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-gray-900">Edit Allocation</h3>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors duration-200"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-6">
          {/* Income Context */}
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-700">
              <strong>Monthly Income:</strong> ${monthlyIncome.toLocaleString()}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Dollar Amount
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-lg font-semibold text-gray-500">$</span>
              <input
                type="number"
                value={tempValues.amount}
                onChange={(e) => {
                  const amount = parseFloat(e.target.value) || 0;
                  const percentage = monthlyIncome > 0 ? Math.round((amount / monthlyIncome) * 100) : 0;
                  setTempValues(prev => ({ 
                    ...prev, 
                    amount: e.target.value,
                    percent: percentage.toString()
                  }));
                }}
                className="w-full pl-8 pr-4 py-3 border border-gray-200 rounded-xl text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-200"
                min="0"
                max={monthlyIncome}
                placeholder="0"
              />
            </div>
            {parseFloat(tempValues.amount) > monthlyIncome && (
              <p className="mt-1 text-sm text-red-600">
                ⚠️ Amount cannot exceed monthly income of ${monthlyIncome.toLocaleString()}
              </p>
          )}
        </div>

        </div>

        {/* Actions */}
        <div className="flex gap-3 mt-8">
          <button
            onClick={handleClose}
            className="flex-1 px-6 py-3 border border-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-200"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex-1 px-6 py-3 bg-purple-600 text-white rounded-xl font-semibold hover:bg-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
      </div>
  );
}

export default function OnboardingStep5() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [checkingProgress, setCheckingProgress] = useState(true);
  
  // Fetch onboarding progress and redirect if needed
  useEffect(() => {
    const checkProgress = async () => {
      if (!isAuthenticated || !user) {
        navigate('/signup?tab=signup');
        return;
      }

      try {
        const progressResponse = await userService.getOnboardingProgress();
        
        if (progressResponse.success && progressResponse.data) {
          const { currentStep: step, completed } = progressResponse.data;

          if (completed || progressResponse.data?.completed === true) {
            navigate('/app');
            return;
          }

          // If user is on a different step, redirect them
          if (step && step !== 'step5') {
            const redirectRoute = getOnboardingRedirectRoute(user, progressResponse.data);
            if (redirectRoute !== '/onboarding/step-5') {
              navigate(redirectRoute);
              return;
            }
          }
        }
      } catch (error) {
        console.error('❌ Failed to fetch onboarding progress:', error);
        const completed = hasCompletedOnboarding(user);
        if (completed) {
          navigate('/app');
          return;
        }
      } finally {
        setCheckingProgress(false);
      }
    };

    checkProgress();
  }, [isAuthenticated, user, navigate]);
  
  // Get income data from localStorage
  const [incomeData, setIncomeData] = useState(() => {
    try {
      const saved = localStorage.getItem('ankfin_user_income');
      return saved ? JSON.parse(saved) : { monthlyIncome: 5000 };
    } catch (error) {
      console.error('Error loading income data:', error);
      return { monthlyIncome: 5000 };
    }
  });

  const monthlyIncome = incomeData.monthlyIncome || 5000;
  
  // Calculate default allocation values based on income
  const defaultAllocations = {
    bills: { 
      percent: '50', 
      amount: Math.round(monthlyIncome * 0.5).toString() 
    },
    savings: { 
      percent: '30', 
      amount: Math.round(monthlyIncome * 0.3).toString() 
    },
    discretionary: { 
      percent: '20', 
      amount: Math.round(monthlyIncome * 0.2).toString() 
    }
  };

  // State for editable allocation values - load from localStorage or use income-based defaults
  const [allocations, setAllocations] = useState(() => {
    try {
      const saved = localStorage.getItem('ankfin_allocations');
      if (saved) {
        const parsed = JSON.parse(saved);
        // Update percentages based on current amounts and income
        const updated = {};
        Object.keys(parsed).forEach(key => {
          const amount = parseFloat(parsed[key].amount) || 0;
          const percentage = monthlyIncome > 0 ? Math.round((amount / monthlyIncome) * 100) : 0;
          updated[key] = {
            percent: percentage.toString(),
            amount: amount.toString()
          };
        });
        return updated;
      }
      return defaultAllocations;
    } catch (error) {
      console.error('Error loading allocations from localStorage:', error);
      return defaultAllocations;
    }
  });

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // Save allocations to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem('ankfin_allocations', JSON.stringify(allocations));
    } catch (error) {
      console.error('Error saving allocations to localStorage:', error);
    }
  }, [allocations]);

  const handleBoxClick = (category) => {
    setSelectedCategory(category);
    setIsModalOpen(true);
  };

  const handleSave = (category, values) => {
    setIsSaving(true);
    
    const amount = parseFloat(values.amount) || 0;
    
    // Calculate percentage based on monthly income
    const percentage = monthlyIncome > 0 ? Math.round((amount / monthlyIncome) * 100) : 0;
    
    // Validate that amount doesn't exceed monthly income
    if (amount > monthlyIncome) {
      alert(`Amount cannot exceed your monthly income of $${monthlyIncome.toLocaleString()}. Please enter a smaller amount.`);
      setIsSaving(false);
      return;
    }
    
    const newAllocations = {
      ...allocations,
      [category]: {
        percent: percentage.toString(),
        amount: amount.toString()
      }
    };
    
    // Check if total allocations exceed income
    const totalAllocated = Object.values(newAllocations).reduce((sum, allocation) => {
      return sum + (parseFloat(allocation.amount) || 0);
    }, 0);
    
    if (totalAllocated > monthlyIncome) {
      alert(`Total allocations ($${totalAllocated.toLocaleString()}) cannot exceed your monthly income ($${monthlyIncome.toLocaleString()}). Please adjust your amounts.`);
      setIsSaving(false);
      return;
    }
    
    setAllocations(newAllocations);
    
    // Also save to localStorage immediately
    try {
      localStorage.setItem('ankfin_allocations', JSON.stringify(newAllocations));
      console.log('Allocations saved successfully:', newAllocations);
    } catch (error) {
      console.error('Error saving allocations to localStorage:', error);
    }
    
    // Reset saving state after a brief delay
    setTimeout(() => {
      setIsSaving(false);
    }, 500);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedCategory(null);
  };

  // Function to reset allocations to defaults (useful for testing or reset functionality)
  const resetAllocations = () => {
    setAllocations(defaultAllocations);
    try {
      localStorage.setItem('ankfin_allocations', JSON.stringify(defaultAllocations));
    } catch (error) {
      console.error('Error resetting allocations:', error);
    }
  };

  // Function to get saved allocations (can be used by other components)
  const getSavedAllocations = () => {
    try {
      const saved = localStorage.getItem('ankfin_allocations');
      return saved ? JSON.parse(saved) : defaultAllocations;
    } catch (error) {
      console.error('Error getting saved allocations:', error);
      return defaultAllocations;
    }
  };

  if (checkingProgress) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto px-6 pt-8 pb-16">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Configure Your Split Engine</h1>
            <p className="text-sm text-gray-500 mt-1">Automatic money sorting</p>
          </div>
          <div className="text-xs px-3 py-1 rounded-full bg-purple-100 text-purple-700 group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-purple-200/50 hover:bg-purple-200">Step 5 of 7</div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-purple-200 overflow-hidden mb-5">
          <div className="h-full bg-purple-600" style={{width: '71%'}} />
        </div>

        {/* Card Container - Compact Design */}
        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="px-6 py-5 text-center">
            <p className="text-gray-600 max-w-2xl mx-auto mb-3">
              Every paycheck will be automatically divided into bills, savings, and spending buckets.
            </p>

            {/* Center Logo - Smaller */}
            <div className="flex items-center justify-center mb-3">
              <div className="w-14 h-14 flex items-center justify-center">
                <img 
                  src="/789.png" 
                  alt="Split Engine" 
                  className="w-10 h-10 object-contain"
                />
              </div>
            </div>

            <p className="text-gray-600 mb-3 text-sm">Configure how your paycheck should be automatically divided. You can adjust these anytime.</p>
            
            {/* Income vs Allocations Summary - Compact */}
            <div className="mb-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-gray-700">Total Allocated:</span>
                <span className="text-sm font-bold text-gray-900">
                  ${Object.values(allocations).reduce((sum, allocation) => sum + (parseFloat(allocation.amount) || 0), 0).toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-gray-700">Monthly Income:</span>
                <span className="text-sm font-bold text-green-600">
                  ${monthlyIncome.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-700">Remaining:</span>
                <span className={`text-sm font-bold ${
                  monthlyIncome - Object.values(allocations).reduce((sum, allocation) => sum + (parseFloat(allocation.amount) || 0), 0) >= 0 
                    ? 'text-green-600' 
                    : 'text-red-600'
                }`}>
                  ${(monthlyIncome - Object.values(allocations).reduce((sum, allocation) => sum + (parseFloat(allocation.amount) || 0), 0)).toLocaleString()}
                </span>
              </div>
              {Object.values(allocations).reduce((sum, allocation) => sum + (parseFloat(allocation.amount) || 0), 0) > monthlyIncome && (
                <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded">
                  <p className="text-xs text-red-700 font-medium">
                    ⚠️ Your total allocations exceed your monthly income. Please adjust your amounts.
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-2 text-left max-w-2xl mx-auto">
              <SplitRow 
                icon={<CreditCard className="w-4 h-4" />}
                title="Bills & Essentials" 
                desc="Rent, utilities, groceries" 
                percent={`${allocations.bills.percent}%`}
                amount={`$${parseFloat(allocations.bills.amount).toLocaleString()}`}
                color="rose"
                onClick={() => handleBoxClick('bills')}
              />
              <SplitRow 
                icon={<PiggyBank className="w-4 h-4" />}
                title="Savings & Goals" 
                desc="Emergency fund, goals" 
                percent={`${allocations.savings.percent}%`}
                amount={`$${parseFloat(allocations.savings.amount).toLocaleString()}`}
                color="emerald"
                onClick={() => handleBoxClick('savings')}
              />
              <SplitRow 
                icon="$" 
                title="Discretionary Spending" 
                desc="Entertainment, dining" 
                percent={`${allocations.discretionary.percent}%`}
                amount={`$${parseFloat(allocations.discretionary.amount).toLocaleString()}`}
                color="indigo"
                onClick={() => handleBoxClick('discretionary')}
              />
            </div>
          </div>
        </div>

        {/* Edit Modal */}
        <EditModal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          category={selectedCategory}
          allocations={allocations}
          onSave={handleSave}
          isSaving={isSaving}
          monthlyIncome={monthlyIncome}
        />

        {/* Footer Actions */}
        <div className="fixed left-0 right-0 bottom-0 border-t border-gray-200 bg-white">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => navigate('/onboarding/step-4')} className="text-sm text-gray-500 hover:text-gray-700">Back</button>
              <button onClick={() => navigate('/app')} className="text-sm text-gray-500 hover:text-gray-700">Skip Setup</button>
            </div>
            <button 
              onClick={async () => {
                try {
                  // Save allocations to backend (NEW - enables AI budget generation)
                  await userService.updateProfile({
                    savingsStrategy: '50/30/20',
                    budgetPreference: 'ai-powered',
                    budgetingMethod: 'percentage',
                    defaultAllocations: allocations
                  });
                  
                  console.log('Allocations saved to backend:', allocations);
                } catch (error) {
                  console.error('Error saving allocations:', error);
                  // Continue anyway - data is in localStorage
                }
                
                if (user) {
                  await trackOnboardingProgress('step6', user, false);
                }
                navigate('/onboarding/step-6');
              }}
              className="inline-flex items-center justify-center px-5 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-purple-800 text-white text-sm font-semibold hover:from-purple-700 hover:to-purple-900 transition-all"
            >
              Continue<span className="ml-2">→</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
