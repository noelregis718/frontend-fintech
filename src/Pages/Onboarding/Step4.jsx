import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, DollarSign, Target, TrendingUp, Calendar, MapPin, Phone, Shield, Briefcase, FileText } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAuth } from '../../services/auth/AuthContext';
import { hasCompletedOnboarding, getOnboardingRedirectRoute } from '../../services/storage/onboardingStorage';
import userService from '../../services/api/userService';
import { trackOnboardingProgress } from '../../utils/onboardingProgress';
import DatePicker from '../../components/ui/datePicker';
import ModernDropdown from '../../components/ui/modernDropdown';

export default function OnboardingStep4() {
  const navigate = useNavigate();
  const { user, updateUser, isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(false);
  const [checkingProgress, setCheckingProgress] = useState(true);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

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
    { id: 'emergency_fund', label: 'Emergency Fund', icon: '🛡️' },
    { id: 'retirement', label: 'Retirement Planning', icon: '🏖️' },
    { id: 'home_purchase', label: 'Home Purchase', icon: '🏠' },
    { id: 'debt_payoff', label: 'Debt Payoff', icon: '💳' },
    { id: 'education', label: 'Education Fund', icon: '🎓' },
    { id: 'vacation', label: 'Vacation Fund', icon: '✈️' },
    { id: 'investment', label: 'Investment Growth', icon: '📈' },
    { id: 'business', label: 'Business Startup', icon: '🚀' }
  ];

  // Source of income options - Unit API enum values
  const sourceOfIncomeOptions = [
    { value: 'EmploymentOrPayrollIncome', label: 'Employment or Payroll', icon: '💼' },
    { value: 'PartTimeOrContractorIncome', label: 'Part-Time or Contractor', icon: '🧑‍🔧' },
    { value: 'InheritancesAndGifts', label: 'Inheritances & Gifts', icon: '🎁' },
    { value: 'PersonalInvestments', label: 'Personal Investments', icon: '📈' },
    { value: 'BusinessOwnershipInterests', label: 'Business Ownership Interests', icon: '🏢' },
    { value: 'GovernmentBenefits', label: 'Government Benefits', icon: '🏛️' }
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
    { value: 'Student', label: 'Student' }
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
      toast.error('Please complete all required fields before continuing.');
      return;
    }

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

    if (!formData.occupation) {
      toast.error('Please select your occupation');
      return;
    }

    if (!formData.annualIncome) {
      toast.error('Please select your annual income range');
      return;
    }

    if (!formData.sourceOfIncome) {
      toast.error('Please select your source of income');
      return;
    }

    // Address validation for Unit KYC
    if (!formData.addressStreet.trim()) {
      toast.error('Please enter your street address');
      return;
    }

    if (!formData.addressCity.trim()) {
      toast.error('Please enter your city');
      return;
    }

    if (!formData.addressState.trim()) {
      toast.error('Please select your state');
      return;
    }

    if (!formData.addressPostalCode.trim()) {
      toast.error('Please enter your postal code');
      return;
    }

    if (!ZIP_CODE_REGEX.test(formData.addressPostalCode.trim())) {
      toast.error('Enter a valid US ZIP code (12345 or 12345-6789)');
      return;
    }

    if (formData.addressCountry && formData.addressCountry !== 'US') {
      toast.error('Unit banking is currently available only for US residents.');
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
      
      // Prepare Unit KYC data
      const unitKYCData = {
        dateOfBirth: formData.dateOfBirth,
        phone: formData.phone.trim(),
        occupation: formData.occupation,
        annualIncome: formData.annualIncome,
        sourceOfIncome: formData.sourceOfIncome,
        address: {
          street: formData.addressStreet.trim(),
          city: formData.addressCity.trim(),
          state: formData.addressState.trim(),
          postalCode: normalizePostalCodeForUnit(formData.addressPostalCode),
          country: formData.addressCountry || 'US'
        }
      };

      // Add SSN or passport based on ID type
      if (formData.idType === 'ssn') {
        unitKYCData.ssn = formData.ssn.trim();
      } else {
        unitKYCData.passport = formData.passportNumber.trim();
      }

      console.log('🔄 Unit KYC data:', unitKYCData);

      // Call both APIs: update profile and complete Unit KYC
      const [profileResponse, kycResponse] = await Promise.all([
        userService.updateProfile(profileData),
        userService.completeUnitKYC(unitKYCData)
      ]);
      
      if (profileResponse.success && kycResponse.success) {
        console.log('✅ ALL Step 4 data and Unit KYC saved to backend successfully');
        
        // Update the user context with new data (merge both responses)
        if (updateUser) {
          const mergedData = {
            ...profileResponse.data,
            unitKYC: kycResponse.data
          };
          updateUser(mergedData);
        }
        
        toast.success('Profile and Unit KYC information saved successfully!');
        
        // Track progress: Update to step4 (unit connection is part of step4)
        if (user) {
          await trackOnboardingProgress('step5', user, false);
        }
        
        navigate('/onboarding/step-5');
      } else {
        // Check which call failed
        if (!profileResponse.success) {
          console.error('❌ Profile update failed:', profileResponse.error);
          const errorMessage = profileResponse.error?.message || 
                              (typeof profileResponse.error === 'string' ? profileResponse.error : 'Failed to update profile');
          toast.error(`Profile update failed: ${errorMessage}`);
        }
        if (!kycResponse.success) {
          console.error('❌ Unit KYC completion failed:', kycResponse.error);
          const errorMessage = kycResponse.error?.message || 
                              (typeof kycResponse.error === 'string' ? kycResponse.error : 'Failed to complete Unit KYC');
          toast.error(`Unit KYC failed: ${errorMessage}`);
        }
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
          <div className="h-full bg-purple-600 transition-all duration-300" style={{width: '57.1%'}} />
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
              
            </div>
          </div>

          {/* Unit KYC Address Section */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <MapPin className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Address Information</h2>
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