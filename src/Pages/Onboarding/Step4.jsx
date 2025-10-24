import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, DollarSign, Target, TrendingUp, Calendar, MapPin, Phone, Shield, Briefcase, FileText } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAuth } from '../../services/auth/AuthContext';
import userService from '../../services/api/userService';
import DatePicker from '../../components/ui/datePicker';
import ModernDropdown from '../../components/ui/modernDropdown';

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
    financialGoals: user?.financialGoals || [],
    // Unit linking details
    ssn: user?.ssn || '',
    passportNumber: user?.passportNumber || '',
    occupation: user?.occupation || '',
    annualIncome: user?.annualIncome || '',
    sourceOfIncome: user?.sourceOfIncome || '',
    idType: user?.idType || 'ssn' // 'ssn' or 'passport'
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

  // Source of income options
  const sourceOfIncomeOptions = [
    { value: 'employment', label: 'Employment/Salary', icon: '💼' },
    { value: 'self_employed', label: 'Self-Employed', icon: '👤' },
    { value: 'business', label: 'Business Owner', icon: '🏢' },
    { value: 'freelance', label: 'Freelance/Contract', icon: '📝' },
    { value: 'investments', label: 'Investment Income', icon: '📈' },
    { value: 'retirement', label: 'Retirement/Pension', icon: '🏖️' },
    { value: 'other', label: 'Other', icon: '🔧' }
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

    // Unit linking validation
    if (!formData.dateOfBirth) {
      toast.error('Please enter your date of birth');
      return;
    }

    if (!formData.phone.trim()) {
      toast.error('Please enter your phone number');
      return;
    }

    if (formData.idType === 'ssn' && !formData.ssn.trim()) {
      toast.error('Please enter your SSN');
      return;
    }

    if (formData.idType === 'passport' && !formData.passportNumber.trim()) {
      toast.error('Please enter your passport number');
      return;
    }

    if (!formData.occupation.trim()) {
      toast.error('Please enter your occupation');
      return;
    }

    if (!formData.annualIncome || formData.annualIncome <= 0) {
      toast.error('Please enter a valid annual income');
      return;
    }

    if (!formData.sourceOfIncome.trim()) {
      toast.error('Please enter your source of income');
      return;
    }

    setLoading(true);
    
    try {
      // Update profile data with ALL fields from Step 4 including unit linking details
      const profileData = {
        // Basic profile fields (API structure)
        fullName: formData.fullName.trim(),
        monthlyIncome: parseFloat(formData.monthlyIncome) || 0,
        savingsTarget: parseFloat(formData.savingsTarget) || 0,
        riskTolerance: formData.riskTolerance || 'medium',
        financialGoals: Array.isArray(formData.financialGoals) ? formData.financialGoals : [],
        phone: formData.phone.trim() || '',
        dateOfBirth: formData.dateOfBirth || '',
        address: formData.address?.trim() ? { address: formData.address.trim() } : {},
        preferences: {},
        
        // Unit linking details - ALL fields from Step 4
        ssn: formData.idType === 'ssn' ? formData.ssn.trim() : null,
        passportNumber: formData.idType === 'passport' ? formData.passportNumber.trim() : null,
        occupation: formData.occupation.trim() || '',
        annualIncome: parseFloat(formData.annualIncome) || 0,
        sourceOfIncome: formData.sourceOfIncome.trim() || '',
        idType: formData.idType || 'ssn',
        unitLinkingComplete: true,
        
        // Additional Step 4 fields
        unitLinkingData: {
          ssn: formData.idType === 'ssn' ? formData.ssn.trim() : null,
          passportNumber: formData.idType === 'passport' ? formData.passportNumber.trim() : null,
          occupation: formData.occupation.trim(),
          annualIncome: parseFloat(formData.annualIncome),
          sourceOfIncome: formData.sourceOfIncome.trim(),
          idType: formData.idType,
          unitLinkingComplete: true
        }
      };

      console.log('🔄 Sending ALL Step 4 data to backend:', profileData);
      console.log('🔄 All fields being sent:', {
        // Basic profile fields
        fullName: profileData.fullName,
        monthlyIncome: profileData.monthlyIncome,
        savingsTarget: profileData.savingsTarget,
        riskTolerance: profileData.riskTolerance,
        phone: profileData.phone,
        dateOfBirth: profileData.dateOfBirth,
        address: profileData.address,
        financialGoals: profileData.financialGoals,
        preferences: profileData.preferences,
        
        // Unit linking fields
        ssn: profileData.ssn,
        passportNumber: profileData.passportNumber,
        occupation: profileData.occupation,
        annualIncome: profileData.annualIncome,
        sourceOfIncome: profileData.sourceOfIncome,
        idType: profileData.idType,
        unitLinkingComplete: profileData.unitLinkingComplete,
        
        // Unit linking data object
        unitLinkingData: profileData.unitLinkingData
      });
      
      // Call the API to update profile with correct structure
      const response = await userService.updateProfile(profileData);
      
      if (response.success) {
        console.log('✅ ALL Step 4 data saved to backend successfully:', response.data);
        
        // Update the user context with new data
        if (updateUser) {
          updateUser(response.data);
        }
        
        toast.success('All profile and unit linking details saved to backend successfully!');
        navigate('/onboarding/step-5');
      } else {
        console.error('❌ Profile update failed:', response.error);
        const errorMessage = response.error?.message || 
                            (typeof response.error === 'string' ? response.error : 'Failed to update profile');
        toast.error(errorMessage);
      }
    } catch (error) {
      console.error('❌ Profile update error:', error);
      
      // Extract detailed error information
      let errorMessage = 'Failed to update profile. Please try again.';
      
      if (error?.response?.data?.error?.message) {
        errorMessage = error.response.data.error.message;
      } else if (error?.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error?.message) {
        errorMessage = error.message;
      }
      
      // Show specific validation errors if available
      if (error?.response?.data?.error?.errors && Array.isArray(error.response.data.error.errors)) {
        const validationErrors = error.response.data.error.errors.map(err => err.message || err).join(', ');
        errorMessage = `Validation errors: ${validationErrors}`;
      }
      
      toast.error(errorMessage);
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
        <div className="space-y-6">
          {/* Personal Information */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <User className="w-5 h-5 text-purple-600" />
              </div>
              <h2 className="text-lg font-semibold text-gray-900">Personal Information</h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number *</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleInputChange('phone', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="+1 (555) 123-4567"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date of Birth *</label>
                <DatePicker
                  value={formData.dateOfBirth}
                  onChange={(value) => handleInputChange('dateOfBirth', value)}
                  placeholder="Select your date of birth"
                  triggerClassName="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => handleInputChange('address', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="Enter your address"
                />
              </div>
            </div>
          </div>

          {/* Unit Linking Details */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Shield className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Identity Verification</h2>
                <p className="text-sm text-gray-500">Required for enhanced features and savings goals</p>
              </div>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">ID Type *</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleInputChange('idType', 'ssn')}
                    className={`p-3 rounded-lg border-2 transition-all text-left ${
                      formData.idType === 'ssn'
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      <span className="text-sm font-medium">SSN</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInputChange('idType', 'passport')}
                    className={`p-3 rounded-lg border-2 transition-all text-left ${
                      formData.idType === 'passport'
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      <span className="text-sm font-medium">Passport</span>
                    </div>
                  </button>
                </div>
              </div>

              {formData.idType === 'ssn' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Social Security Number *</label>
                  <input
                    type="text"
                    value={formData.ssn}
                    onChange={(e) => handleInputChange('ssn', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="XXX-XX-XXXX"
                    maxLength="11"
                  />
                </div>
              )}

              {formData.idType === 'passport' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Passport Number *</label>
                  <input
                    type="text"
                    value={formData.passportNumber}
                    onChange={(e) => handleInputChange('passportNumber', e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="Enter passport number"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Employment & Income */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <Briefcase className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Employment & Income</h2>
                <p className="text-sm text-gray-500">Required for financial services</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Occupation *</label>
                <input
                  type="text"
                  value={formData.occupation}
                  onChange={(e) => handleInputChange('occupation', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="e.g., Software Engineer, Teacher, Doctor"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Source of Income *</label>
                <ModernDropdown
                  value={formData.sourceOfIncome}
                  onChange={(value) => handleInputChange('sourceOfIncome', value)}
                  options={sourceOfIncomeOptions}
                  placeholder="Select your source of income"
                  triggerClassName="w-full"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Annual Income *</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                  <input
                    type="number"
                    value={formData.annualIncome}
                    onChange={(e) => handleInputChange('annualIncome', e.target.value)}
                    className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="75000"
                    min="0"
                    step="1000"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Monthly Income</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                  <input
                    type="number"
                    value={formData.monthlyIncome}
                    onChange={(e) => handleInputChange('monthlyIncome', e.target.value)}
                    className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="6250"
                    min="0"
                    step="100"
                  />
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
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Financial Goals</h2>
                <p className="text-sm text-gray-500">Select your financial objectives</p>
              </div>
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

          {/* Security Notice */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <Shield className="w-5 h-5 text-blue-600 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-blue-900 mb-1">Your Information is Secure</h3>
                <p className="text-xs text-blue-700">
                  All your personal and financial information is encrypted and stored securely. 
                  We use bank-level security to protect your data and never share it with third parties.
                </p>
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