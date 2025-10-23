import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, DollarSign, Target, TrendingUp, Calendar, MapPin, Phone } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAuth } from '../../services/auth/AuthContext';
import userService from '../../services/api/userService';

export default function OnboardingStep4() {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const [loading, setLoading] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    fullName: user?.fullName || '',
    monthlyIncome: user?.monthlyIncome || '',
    savingsTarget: user?.savingsTarget || '',
    riskTolerance: user?.riskTolerance || 'medium',
    phone: user?.phone || '',
    dateOfBirth: user?.dateOfBirth || '',
    address: user?.address || '',
    financialGoals: user?.financialGoals || []
  });

  // Financial goals options
  const goalOptions = [
    { id: 'emergency_fund', label: 'Emergency Fund', icon: '🛡️' },
    { id: 'retirement', label: 'Retirement Planning', icon: '🏖️' },
    { id: 'home_purchase', label: 'Home Purchase', icon: '🏠' },
    { id: 'debt_payoff', label: 'Debt Payoff', icon: '💳' },
    { id: 'education', label: 'Education Fund', icon: '🎓' },
    { id: 'vacation', label: 'Vacation Fund', icon: '✈️' },
    { id: 'investment', label: 'Investment Growth', icon: '📈' },
    { id: 'business', label: 'Business Startup', icon: '🚀' }
  ];

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleGoalToggle = (goalId) => {
    setFormData(prev => ({
      ...prev,
      financialGoals: prev.financialGoals.includes(goalId)
        ? prev.financialGoals.filter(id => id !== goalId)
        : [...prev.financialGoals, goalId]
    }));
  };

  const handleContinue = async () => {
    // Basic validation
    if (!formData.fullName.trim()) {
      toast.error('Please enter your full name');
      return;
    }

    if (!formData.monthlyIncome || formData.monthlyIncome <= 0) {
      toast.error('Please enter a valid monthly income');
      return;
    }

    setLoading(true);
    
    try {
      // Prepare the update data
      const updateData = {
        fullName: formData.fullName.trim(),
        monthlyIncome: parseFloat(formData.monthlyIncome),
        savingsTarget: formData.savingsTarget ? parseFloat(formData.savingsTarget) : null,
        riskTolerance: formData.riskTolerance,
        phone: formData.phone || null,
        dateOfBirth: formData.dateOfBirth || null,
        address: formData.address || null,
        financialGoals: formData.financialGoals
      };

      console.log('🔄 Updating user profile with data:', updateData);
      
      // Call the API to update user profile
      const response = await userService.updateProfile(updateData);
      
      if (response.success) {
        console.log('✅ User profile updated successfully:', response.data);
        
        // Update the user context with new data
        if (updateUser) {
          updateUser(response.data);
        }
        
        toast.success('Profile updated successfully!');
        navigate('/onboarding/step-5');
      } else {
        console.error('❌ Profile update failed:', response.error);
        toast.error(response.error || 'Failed to update profile');
      }
    } catch (error) {
      console.error('❌ Profile update error:', error);
      toast.error('Failed to update profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto px-6 pt-8 pb-24">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Tell Us About Yourself</h1>
            <p className="text-sm text-gray-500 mt-1">Help us personalize your financial experience</p>
          </div>
          <div className="text-xs px-3 py-1 rounded-full bg-purple-100 text-purple-700 group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-purple-200/50 hover:bg-purple-200">Step 4 of 7</div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-purple-200 overflow-hidden mb-6">
          <div className="h-full bg-purple-600" style={{width: '50%'}} />
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Personal Information */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                  <User className="w-5 h-5 text-purple-600" />
                </div>
                <h2 className="text-lg font-semibold text-gray-900">Personal Information</h2>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Full Name *</label>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => handleInputChange('fullName', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="Enter your full name"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="+1 (555) 123-4567"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date of Birth</label>
                  <input
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={(e) => handleInputChange('dateOfBirth', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
                  <textarea
                    value={formData.address}
                    onChange={(e) => handleInputChange('address', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    rows="3"
                    placeholder="Enter your address"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Financial Information */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <DollarSign className="w-5 h-5 text-green-600" />
                </div>
                <h2 className="text-lg font-semibold text-gray-900">Financial Information</h2>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Monthly Income *</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                    <input
                      type="number"
                      value={formData.monthlyIncome}
                      onChange={(e) => handleInputChange('monthlyIncome', e.target.value)}
                      className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      placeholder="5000"
                      min="0"
                      step="0.01"
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Monthly Savings Target</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                    <input
                      type="number"
                      value={formData.savingsTarget}
                      onChange={(e) => handleInputChange('savingsTarget', e.target.value)}
                      className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      placeholder="1000"
                      min="0"
                      step="0.01"
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Risk Tolerance</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: 'low', label: 'Conservative', color: 'bg-green-100 text-green-800' },
                      { value: 'medium', label: 'Moderate', color: 'bg-yellow-100 text-yellow-800' },
                      { value: 'high', label: 'Aggressive', color: 'bg-red-100 text-red-800' }
                    ].map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => handleInputChange('riskTolerance', option.value)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                          formData.riskTolerance === option.value
                            ? option.color
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Financial Goals */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Target className="w-5 h-5 text-blue-600" />
                </div>
                <h2 className="text-lg font-semibold text-gray-900">Financial Goals</h2>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                {goalOptions.map((goal) => (
                  <button
                    key={goal.id}
                    type="button"
                    onClick={() => handleGoalToggle(goal.id)}
                    className={`p-3 rounded-lg border-2 transition-all text-left ${
                      formData.financialGoals.includes(goal.id)
                        ? 'border-purple-500 bg-purple-50 text-purple-700'
                        : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{goal.icon}</span>
                      <span className="text-sm font-medium">{goal.label}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="fixed left-0 right-0 bottom-0 border-t border-gray-200 bg-white">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => navigate('/onboarding/step-3')} 
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Back
              </button>
            </div>
            <button 
              onClick={handleContinue}
              disabled={loading}
              className="inline-flex items-center justify-center px-5 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-purple-800 text-white text-sm font-semibold hover:from-purple-700 hover:to-purple-900 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Saving...
                </>
              ) : (
                <>
                  Continue<span className="ml-2">→</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}