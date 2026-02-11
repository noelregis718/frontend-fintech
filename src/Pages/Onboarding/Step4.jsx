import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { DollarSign, Trash2, Shield, Calendar, Target, Eye, EyeOff } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAuth } from '../../services/auth/AuthContext';
import { hasCompletedOnboarding, getOnboardingRedirectRoute } from '../../services/storage/onboardingStorage';
import userService from '../../services/api/userService';
import { trackOnboardingProgress } from '../../utils/onboardingProgress';
import DatePicker from '../../components/ui/date-picker';
import ModernDropdown from '../../components/ui/modern-dropdown';

export default function OnboardingStep4() {
  const navigate = useNavigate();
  const { user, updateUser, isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(false);
  const [checkingProgress, setCheckingProgress] = useState(true);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [showSSN, setShowSSN] = useState(false);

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
          // Allow both step4 and unit_connected to stay on step4 page
          if (step && step !== 'step4' && step !== 'unit_connected') {
            const redirectRoute = getOnboardingRedirectRoute(user, progressResponse.data);
            if (redirectRoute !== '/onboarding/step-4') {
              navigate(redirectRoute);
              return;
            }
          }

          // If user has already completed step4 and moved forward, redirect to next step
          if (step && ['step5', 'step6', 'step7'].includes(step)) {
            const redirectRoute = getOnboardingRedirectRoute(user, progressResponse.data);
            if (redirectRoute !== '/onboarding/step-4') {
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
    otherGoal: user?.otherGoal || '',
    // Unit linking details
    ssn: user?.ssn || '',
    passportNumber: user?.passportNumber || '',
    occupation: user?.occupation || '',
    annualIncome: user?.annualIncome || '',
    sourceOfIncome: user?.sourceOfIncome || '',
    idType: user?.idType || 'ssn', // 'ssn' or 'passport'
    // Unit KYC address fields
    addressStreet: user?.address?.street || user?.address?.street || '',
    addressCity: user?.address?.city || user?.address?.city || '',
    addressState: user?.address?.state || user?.address?.state || '',
    addressPostalCode: user?.address?.postalCode || user?.address?.postalCode || user?.address?.zipCode || '',
    addressCountry: user?.address?.country || 'US'
  });

  // Financial goals options
  const goalOptions = [
    { id: 'emergency_fund', label: 'Emergency Fund' },
    { id: 'retirement', label: 'Retirement Planning' },
    { id: 'home_purchase', label: 'Home Purchase' },
    { id: 'debt_payoff', label: 'Debt Payoff' },
    { id: 'education', label: 'Education Fund' },
    { id: 'vacation', label: 'Vacation Fund' },
    { id: 'investment', label: 'Investment Growth' },
    { id: 'business', label: 'Business Startup' },
    { id: 'other', label: 'Other' }
  ];

  // Source of income options - Unit API enum values
  const sourceOfIncomeOptions = [
    { value: 'EmploymentOrPayrollIncome', label: 'Employment or Payroll' },
    { value: 'PartTimeOrContractorIncome', label: 'Part-Time or Contractor' },
    { value: 'InheritancesAndGifts', label: 'Inheritances & Gifts' },
    { value: 'PersonalInvestments', label: 'Personal Investments' },
    { value: 'BusinessOwnershipInterests', label: 'Business Ownership Interests' },
    { value: 'GovernmentBenefits', label: 'Government Benefits' },
    { value: 'Other', label: 'Other' }
  ];

  // Occupation options - Unit API enum values (common ones)
  const occupationOptions = [
    { value: 'ArchitectOrEngineer', label: 'Architect or Engineer' },
    { value: 'BusinessAnalystAccountantOrFinancialAdvisor', label: 'Business Analyst / Accountant / Financial Advisor' },
    { value: 'CommunityAndSocialServicesWorker', label: 'Community & Social Services Worker' },
    { value: 'ConstructionMechanicOrMaintenanceWorker', label: 'Construction / Mechanic / Maintenance Worker' },
    { value: 'Doctor', label: 'Doctor' },
    { value: 'Educator', label: 'Educator' },
    { value: 'EntertainmentSportsArtsOrMedia', label: 'Entertainment / Sports / Arts / Media' },
    { value: 'ExecutiveOrManager', label: 'Executive or Manager' },
    { value: 'FarmerFishermanForestWorker', label: 'Farmer / Fisherman / Forest Worker' },
    { value: 'FoodServiceWorker', label: 'Food Service Worker' },
    { value: 'GigWorker', label: 'Gig Worker' },
    { value: 'HospitalityOfficeOrAdministrativeSupportWorker', label: 'Hospitality / Office / Administrative Support' },
    { value: 'HouseholdManager', label: 'Household Manager' },
    { value: 'JanitorHousekeeperLandscaper', label: 'Janitor / Housekeeper / Landscaper' },
    { value: 'Lawyer', label: 'Lawyer' },
    { value: 'ManufacturingOrProductionWorker', label: 'Manufacturing or Production Worker' },
    { value: 'MilitaryOrPublicSafety', label: 'Military or Public Safety' },
    { value: 'NurseHealthcareTechnicianOrHealthcareSupportWorker', label: 'Nurse / Healthcare Technician / Support Worker' },
    { value: 'PersonalCareOrServiceWorker', label: 'Personal Care or Service Worker' },
    { value: 'PilotDriverOperator', label: 'Pilot / Driver / Operator' },
    { value: 'SalesRepresentativeBrokerAgent', label: 'Sales Representative / Broker / Agent' },
    { value: 'ScientistOrTechnologist', label: 'Scientist or Technologist' },
    { value: 'Student', label: 'Student' },
    { value: 'Other', label: 'Other' }
  ];

  // Annual income options - Unit API enum values
  const annualIncomeOptions = [
    { value: 'UpTo10k', label: 'Up to $10k' },
    { value: 'Between10kAnd25k', label: '$10k - $25k' },
    { value: 'Between25kAnd50k', label: '$25k - $50k' },
    { value: 'Between50kAnd100k', label: '$50k - $100k' },
    { value: 'Between100kAnd250k', label: '$100k - $250k' },
    { value: 'Over250k', label: 'Over $250k' }
  ];

  const ZIP_CODE_REGEX = /^\d{5}(?:-\d{4})?$/;

  // Normalize postal code to 5 digits for Unit API (extract first 5 digits)
  const normalizePostalCodeForUnit = (postalCode) => {
    if (!postalCode) return '';
    const cleaned = String(postalCode).trim().replace(/-/g, '');
    return cleaned.substring(0, 5);
  };

  // US States for address
  const usStates = [
    { value: 'AL', label: 'Alabama' },
    { value: 'AK', label: 'Alaska' },
    { value: 'AZ', label: 'Arizona' },
    { value: 'AR', label: 'Arkansas' },
    { value: 'CA', label: 'California' },
    { value: 'CO', label: 'Colorado' },
    { value: 'CT', label: 'Connecticut' },
    { value: 'DE', label: 'Delaware' },
    { value: 'FL', label: 'Florida' },
    { value: 'GA', label: 'Georgia' },
    { value: 'HI', label: 'Hawaii' },
    { value: 'ID', label: 'Idaho' },
    { value: 'IL', label: 'Illinois' },
    { value: 'IN', label: 'Indiana' },
    { value: 'IA', label: 'Iowa' },
    { value: 'KS', label: 'Kansas' },
    { value: 'KY', label: 'Kentucky' },
    { value: 'LA', label: 'Louisiana' },
    { value: 'ME', label: 'Maine' },
    { value: 'MD', label: 'Maryland' },
    { value: 'MA', label: 'Massachusetts' },
    { value: 'MI', label: 'Michigan' },
    { value: 'MN', label: 'Minnesota' },
    { value: 'MS', label: 'Mississippi' },
    { value: 'MO', label: 'Missouri' },
    { value: 'MT', label: 'Montana' },
    { value: 'NE', label: 'Nebraska' },
    { value: 'NV', label: 'Nevada' },
    { value: 'NH', label: 'New Hampshire' },
    { value: 'NJ', label: 'New Jersey' },
    { value: 'NM', label: 'New Mexico' },
    { value: 'NY', label: 'New York' },
    { value: 'NC', label: 'North Carolina' },
    { value: 'ND', label: 'North Dakota' },
    { value: 'OH', label: 'Ohio' },
    { value: 'OK', label: 'Oklahoma' },
    { value: 'OR', label: 'Oregon' },
    { value: 'PA', label: 'Pennsylvania' },
    { value: 'RI', label: 'Rhode Island' },
    { value: 'SC', label: 'South Carolina' },
    { value: 'SD', label: 'South Dakota' },
    { value: 'TN', label: 'Tennessee' },
    { value: 'TX', label: 'Texas' },
    { value: 'UT', label: 'Utah' },
    { value: 'VT', label: 'Vermont' },
    { value: 'VA', label: 'Virginia' },
    { value: 'WA', label: 'Washington' },
    { value: 'WV', label: 'West Virginia' },
    { value: 'WI', label: 'Wisconsin' },
    { value: 'WY', label: 'Wyoming' }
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

  const isIdentityFilled = useMemo(() => {
    if (formData.idType === 'ssn') {
      return Boolean(formData.ssn && formData.ssn.trim());
    }
    if (formData.idType === 'passport') {
      return Boolean(formData.passportNumber && formData.passportNumber.trim());
    }
    return false;
  }, [formData.idType, formData.ssn, formData.passportNumber]);

  const isFormComplete = useMemo(() => {
    const monthlyIncomeValue = Number(formData.monthlyIncome);

    return Boolean(
      formData.fullName && formData.fullName.trim() &&
      formData.phone && formData.phone.trim() &&
      formData.dateOfBirth &&
      formData.addressStreet && formData.addressStreet.trim() &&
      formData.addressCity && formData.addressCity.trim() &&
      formData.addressState && formData.addressState.trim() &&
      formData.addressPostalCode && formData.addressPostalCode.trim() &&
      formData.occupation &&
      formData.sourceOfIncome &&
      formData.annualIncome &&
      monthlyIncomeValue > 0 &&
      isIdentityFilled
    );
  }, [
    formData.fullName,
    formData.phone,
    formData.dateOfBirth,
    formData.addressStreet,
    formData.addressCity,
    formData.addressState,
    formData.addressPostalCode,
    formData.occupation,
    formData.sourceOfIncome,
    formData.annualIncome,
    formData.monthlyIncome,
    isIdentityFilled
  ]);

  const handleContinue = async () => {
    setAttemptedSubmit(true);

    if (!isFormComplete) {
      toast.error('Please fill out all required fields to continue');
      return;
    }

    setLoading(true);
    try {
      // 1. Update user profile details
      const profileData = {
        fullName: formData.fullName,
        phone: formData.phone,
        dateOfBirth: formData.dateOfBirth,
        monthlyIncome: formData.monthlyIncome,
        savingsTarget: formData.savingsTarget,
        riskTolerance: formData.riskTolerance,
        financialGoals: formData.financialGoals,
        otherGoal: formData.otherGoal,
        address: {
          street: formData.addressStreet,
          city: formData.addressCity,
          state: formData.addressState,
          zipCode: formData.addressPostalCode,
          country: formData.addressCountry || 'US'
        }
      };

      const profileResponse = await userService.updateProfile(profileData);
      if (!profileResponse.success) {
        throw new Error(profileResponse.error || 'Failed to update profile');
      }

      // 2. Complete Unit KYC verification
      const kycData = {
        dateOfBirth: formData.dateOfBirth,
        phone: formData.phone,
        ssn: formData.idType === 'ssn' ? formData.ssn : undefined,
        passport: formData.idType === 'passport' ? formData.passportNumber : undefined,
        occupation: formData.occupation,
        annualIncome: formData.annualIncome,
        sourceOfIncome: formData.sourceOfIncome,
        address: {
          street: formData.addressStreet,
          city: formData.addressCity,
          state: formData.addressState,
          postalCode: normalizePostalCodeForUnit(formData.addressPostalCode),
          country: formData.addressCountry || 'US'
        }
      };

      const kycResponse = await userService.completeUnitKYC(kycData);
      if (!kycResponse.success) {
        throw new Error(kycResponse.error || 'Failed to complete identity verification');
      }

      // 3. Track progress and update local auth state
      if (user) {
        await trackOnboardingProgress('step5', user, false);
        if (updateUser) {
          updateUser({
            ...user,
            ...profileData,
            onboardingStep: 'step5'
          });
        }
      }

      toast.success('Information saved successfully!');
      navigate('/onboarding/step-5');
    } catch (error) {
      console.error('❌ Step 4 handlesContinue Error:', error);
      toast.error(error.message || 'An error occurred while saving your information');
    } finally {
      setLoading(false);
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
      <div className="max-w-6xl mx-auto px-6 pt-6 pb-24">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Tell Us About Yourself</h1>
            <p className="text-sm text-gray-500 mt-1">Help us personalize your financial experience</p>
          </div>
          <div className="text-xs px-3 py-1 rounded-full bg-purple-100 text-purple-700 group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-purple-200/50 hover:bg-purple-200">Step 4 of 6</div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-purple-200 overflow-hidden mb-6">
          <div className="h-full bg-purple-600 transition-all duration-300" style={{ width: '66.6%' }} />
        </div>

        {/* Main Content */}
        <div className="space-y-6">
          {/* Personal Information */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <h2 className="text-lg font-bold text-gray-900">Personal Information</h2>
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

            </div>
          </div>

          {/* Unit KYC Address Section */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Address Information</h2>
                <p className="text-sm text-gray-500">Required for Unit KYC verification</p>
              </div>
            </div>

            <div className="mb-6 rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
              Unit-powered banking is currently available only for US addresses. Please confirm your mailing address is located in the United States.
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">Street Address *</label>
                <input
                  type="text"
                  value={formData.addressStreet}
                  onChange={(e) => handleInputChange('addressStreet', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="123 Main Street"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">City *</label>
                <input
                  type="text"
                  value={formData.addressCity}
                  onChange={(e) => handleInputChange('addressCity', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="New York"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">State *</label>
                <ModernDropdown
                  value={formData.addressState}
                  onChange={(value) => handleInputChange('addressState', value)}
                  options={usStates}
                  placeholder="Select state"
                  triggerClassName="w-full"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Postal Code *</label>
                <input
                  type="text"
                  value={formData.addressPostalCode}
                  onChange={(e) => {
                    // Allow digits and hyphens only, format as user types
                    let value = e.target.value.replace(/[^\d-]/g, '');
                    // Ensure only one hyphen and in correct position
                    const parts = value.split('-');
                    if (parts.length > 2) {
                      value = parts[0] + '-' + parts.slice(1).join('');
                    }
                    // Limit to 5 digits before hyphen, 4 after
                    if (parts.length === 2) {
                      value = parts[0].substring(0, 5) + '-' + parts[1].substring(0, 4);
                    } else if (value.length > 5 && !value.includes('-')) {
                      value = value.substring(0, 5) + '-' + value.substring(5, 9);
                    }
                    handleInputChange('addressPostalCode', value);
                  }}
                  onInvalid={(e) => {
                    // Custom validation - check if it matches our regex
                    const value = e.target.value.trim();
                    if (ZIP_CODE_REGEX.test(value)) {
                      e.target.setCustomValidity('');
                    } else {
                      e.target.setCustomValidity('Enter a valid US ZIP code (12345 or 12345-6789)');
                    }
                  }}
                  onInput={(e) => {
                    // Clear custom validity on input
                    e.target.setCustomValidity('');
                  }}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="07040 or 07040-9998"
                  maxLength="10"
                  pattern="[0-9]{5}(-[0-9]{4})?"
                  title="Enter a valid US ZIP code (12345 or 12345-6789)"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Country</label>
                <input
                  type="text"
                  value={formData.addressCountry}
                  onChange={(e) => handleInputChange('addressCountry', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-gray-50 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="US"
                  readOnly
                />
              </div>
            </div>
          </div>

          {/* Unit Linking Details */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Identity Verification</h2>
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
                    className={`p-3 rounded-lg border-2 transition-all text-left ${formData.idType === 'ssn'
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                      }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">SSN</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInputChange('idType', 'passport')}
                    className={`p-3 rounded-lg border-2 transition-all text-left ${formData.idType === 'passport'
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                      }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">Passport</span>
                    </div>
                  </button>
                </div>
              </div>

              {formData.idType === 'ssn' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Social Security Number *</label>
                  <div className="relative">
                    <input
                      type={showSSN ? "text" : "password"}
                      value={formData.ssn}
                      onChange={(e) => handleInputChange('ssn', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent pr-12"
                      placeholder="XXX-XX-XXXX"
                      maxLength="11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSSN(!showSSN)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                    >
                      {showSSN ? (
                        <EyeOff className="w-5 h-5" />
                      ) : (
                        <Eye className="w-5 h-5" />
                      )}
                    </button>
                  </div>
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
              <div>
                <h2 className="text-lg font-bold text-gray-900">Employment & Income</h2>
                <p className="text-sm text-gray-500">Required for financial services</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Occupation *</label>
                <ModernDropdown
                  value={formData.occupation}
                  onChange={(value) => handleInputChange('occupation', value)}
                  options={occupationOptions}
                  placeholder="Select your occupation"
                  triggerClassName="w-full"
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
                <ModernDropdown
                  value={formData.annualIncome}
                  onChange={(value) => handleInputChange('annualIncome', value)}
                  options={annualIncomeOptions}
                  placeholder="Select your annual income range"
                  triggerClassName="w-full"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Monthly Income *</label>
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
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Financial Goals</h2>
                <p className="text-sm text-gray-500">Select your financial objectives</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              {goalOptions.map((goal) => (
                <button
                  key={goal.id}
                  type="button"
                  onClick={() => handleGoalToggle(goal.id)}
                  className={`p-3 rounded-lg border-2 transition-all text-left ${formData.financialGoals.includes(goal.id)
                    ? 'border-purple-500 bg-purple-50 text-purple-700'
                    : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                    }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{goal.label}</span>
                  </div>
                </button>
              ))}
            </div>

            {formData.financialGoals.includes('other') && (
              <div className="mt-4 animate-in fade-in slide-in-from-top-2 duration-300">
                <label className="block text-sm font-medium text-gray-700 mb-2">Please specify your other goal</label>
                <input
                  type="text"
                  value={formData.otherGoal}
                  onChange={(e) => handleInputChange('otherGoal', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="e.g. Travel around the world"
                />
              </div>
            )}
          </div>

          {/* Security Notice */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
            <div className="flex items-start gap-3">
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
                onClick={async () => {
                  if (user) {
                    await trackOnboardingProgress('step3', user, false);
                  }
                  navigate('/onboarding/step-3');
                }}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Back
              </button>
            </div>
            <button
              onClick={handleContinue}
              disabled={loading || !isFormComplete}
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
          {!isFormComplete && attemptedSubmit && !loading && (
            <div className="max-w-6xl mx-auto px-6 pb-3 text-xs text-red-500">
              Please fill out all required fields to continue.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
