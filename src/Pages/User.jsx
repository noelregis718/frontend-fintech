import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { User as UserIcon, Camera, CreditCard, Settings, Shield, Calendar, Phone, Mail, MapPin, Edit, Plus, CheckCircle, Clock, Save, X, Lock, Eye, EyeOff, Loader2, Target, LogOut, ArrowLeft, Search, Home, Building2 } from 'lucide-react';
import { useAuth } from '../services/auth/AuthContext';
import { PlaidService } from '../services/api/plaidService';
import { useFinancialDataContext } from '../contexts/FinancialDataContext';
import { AuthService } from '../services/api/authService';
import userService from '../services/api/userService';
import { toast } from 'react-hot-toast';
import { useNavigate, useLocation } from 'react-router-dom';
import { format } from 'date-fns';
import UserAvatar from '../components/common/UserAvatar';
import PlaidLink from '../components/plaid/PlaidLink';
import InstitutionSearchModal from '../components/plaid/InstitutionSearchModal';
import { Button } from '../components/ui/button';
import DatePicker from '../components/ui/datePicker';
import ModernDropdown from '../components/ui/modernDropdown';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
  DialogClose,
} from '../components/ui/dialog';
import { ScrollArea } from '../components/ui/scroll-area';
import { useUserProfileImage } from '../hooks/useUserProfileImage';
import PageWrapper from '../components/layout/PageWrapper';

const UNIT_SOURCE_OF_INCOME_OPTIONS = [
  { value: 'EmploymentOrPayrollIncome', label: 'Employment or Payroll' },
  { value: 'PartTimeOrContractorIncome', label: 'Part-Time or Contractor' },
  { value: 'InheritancesAndGifts', label: 'Inheritances & Gifts' },
  { value: 'PersonalInvestments', label: 'Personal Investments' },
  { value: 'BusinessOwnershipInterests', label: 'Business Ownership Interests' },
  { value: 'GovernmentBenefits', label: 'Government Benefits' }
];

const UNIT_OCCUPATION_OPTIONS = [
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

const UNIT_ANNUAL_INCOME_OPTIONS = [
  { value: 'UpTo10k', label: 'Up to $10k' },
  { value: 'Between10kAnd25k', label: '$10k - $25k' },
  { value: 'Between25kAnd50k', label: '$25k - $50k' },
  { value: 'Between50kAnd100k', label: '$50k - $100k' },
  { value: 'Between100kAnd250k', label: '$100k - $250k' },
  { value: 'Over250k', label: 'Over $250k' }
];

const US_STATE_OPTIONS = [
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

const ZIP_CODE_REGEX = /^\d{5}(?:-\d{4})?$/;

// Normalize postal code to 5 digits for Unit API (extract first 5 digits)
const normalizePostalCodeForUnit = (postalCode) => {
  if (!postalCode) return '';
  const cleaned = String(postalCode).trim().replace(/-/g, '');
  return cleaned.substring(0, 5);
};

// Map field names to human-readable labels
const getFieldLabel = (fieldName) => {
  const fieldLabelMap = {
    'dateOfBirth': 'Date of Birth',
    'date_of_birth': 'Date of Birth',
    'phone': 'Phone Number',
    'ssn': 'SSN',
    'passport': 'Passport Number',
    'ssn or passport': 'SSN or Passport',
    'occupation': 'Occupation',
    'annualIncome': 'Annual Income',
    'annual_income': 'Annual Income',
    'sourceOfIncome': 'Source of Income',
    'source_of_income': 'Source of Income',
    'address': 'Address',
    'addressStreet': 'Street Address',
    'address_street': 'Street Address',
    'addressCity': 'City',
    'address_city': 'City',
    'addressState': 'State',
    'address_state': 'State',
    'addressPostalCode': 'Postal Code',
    'address_postal_code': 'Postal Code',
    'postalCode': 'Postal Code',
    'postal_code': 'Postal Code'
  };

  // Return mapped label or format the field name nicely
  if (fieldLabelMap[fieldName]) {
    return fieldLabelMap[fieldName];
  }

  // Fallback: convert camelCase to Title Case
  return fieldName
    .replace(/([A-Z])/g, ' $1') // Add space before capital letters
    .replace(/^./, str => str.toUpperCase()) // Capitalize first letter
    .trim();
};

export default function User() {
  // Get auth context
  const authContext = useAuth();

  // Safely destructure auth context with fallbacks
  const { user, isAuthenticated, loading, logout } = authContext || {};
  const navigate = useNavigate();
  const location = useLocation();

  // Get user profile image
  const { profileImage, loading: imageLoading, error: imageError, refetch: refetchImage } = useUserProfileImage();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [avatarImage, setAvatarImage] = useState(null);
  const [avatarUpdateKey, setAvatarUpdateKey] = useState(0); // Key to force UserAvatar refresh

  // Sync profile image from hook with local state
  useEffect(() => {
    if (profileImage && !avatarImage) {
      console.log('🔄 User: Syncing profile image from hook:', profileImage);
      setAvatarImage(profileImage);
    }
  }, [profileImage, avatarImage]);
  const fileInputRef = useRef(null);

  // Profile details state - initialize with user data
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileData, setProfileData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    location: '',
    avatar: '',
    monthlyIncome: '',
    payFrequency: 'bi-weekly',
    paydayDates: [1, 15],
    savingsTarget: '',
    riskTolerance: 'low',
    financialGoals: [],
    dateOfBirth: '',
    address: {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: ''
    },
    preferences: {
      notifications: true,
      theme: 'light'
    },
    savingsStrategy: '50/30/20',
    budgetPreference: 'ai-powered',
    budgetingMethod: 'ai-powered',
    defaultAllocations: {
      bills: { percent: '50', amount: '2500' },
      savings: { percent: '30', amount: '1500' },
      discretionary: { percent: '20', amount: '1000' }
    }
  });
  const [originalProfileData, setOriginalProfileData] = useState(null);
  const [recentActivity, setRecentActivity] = useState([]);


  // Plaid integration state
  const [plaidAccounts, setPlaidAccounts] = useState([]);
  const [plaidLoading, setPlaidLoading] = useState(false);
  const [showPlaidSection, setShowPlaidSection] = useState(false);

  // Password reset state
  const [isPasswordResetOpen, setIsPasswordResetOpen] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });
  const [passwordResetLoading, setPasswordResetLoading] = useState(false);
  const [passwordResetSuccess, setPasswordResetSuccess] = useState(false);

  // Password change flow state
  const [passwordChangeStep, setPasswordChangeStep] = useState('form'); // 'form', 'verify', 'success'
  const [verificationCode, setVerificationCode] = useState('');
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  // Delete account state
  const [isDeleteAccountOpen, setIsDeleteAccountOpen] = useState(false);
  const [deleteAccountPassword, setDeleteAccountPassword] = useState('');
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [deleteAccountLoading, setDeleteAccountLoading] = useState(false);

  // Activity modal state
  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);

  // Institution search modal state
  const [isInstitutionSearchOpen, setIsInstitutionSearchOpen] = useState(false);

  // Bank connection confirmation modal state
  const [showBankConnectionModal, setShowBankConnectionModal] = useState(false);
  const [shouldOpenPlaid, setShouldOpenPlaid] = useState(false);
  const plaidLinkRef = useRef(null);

  // New panel/modal state for redesigned layout
  const [openPanel, setOpenPanel] = useState('userDetails'); // 'userDetails', 'kyc', 'bank', 'activity', 'security', 'account'
  const [openUserDetailsModal, setOpenUserDetailsModal] = useState(false);
  const [userDetailsStep, setUserDetailsStep] = useState(null); // Track which field is being edited

  // Auto-trigger PlaidLink when user confirms
  useEffect(() => {
    if (shouldOpenPlaid) {
      // Small delay to ensure PlaidLink component has rendered
      const timer = setTimeout(() => {
        // Find the PlaidLink button and click it
        const plaidButton = plaidLinkRef.current?.querySelector('button');
        if (plaidButton) {
          plaidButton.click();
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [shouldOpenPlaid]);

  const [autoSavingsEnabled, setAutoSavingsEnabled] = useState(true);
  const [splitEngineEnabled, setSplitEngineEnabled] = useState(true);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [twoFactorLoading, setTwoFactorLoading] = useState(false);
  const [twoFactorInitialLoad, setTwoFactorInitialLoad] = useState(true);
  const [isDisable2FAModalOpen, setIsDisable2FAModalOpen] = useState(false);
  const [disable2FAPassword, setDisable2FAPassword] = useState('');
  const [showDisable2FAPassword, setShowDisable2FAPassword] = useState(false);
  const [disable2FALoading, setDisable2FALoading] = useState(false);

  // Mortgage and Recurring Transactions modal state
  const [showMortgageModal, setShowMortgageModal] = useState(false);
  const [showRecurringModal, setShowRecurringModal] = useState(false);
  const [mortgageData, setMortgageData] = useState(null);
  const [recurringData, setRecurringData] = useState(null);
  const [mortgageLoading, setMortgageLoading] = useState(false);
  const [recurringLoading, setRecurringLoading] = useState(false);

  // Dropdown states
  const [payFrequencyOpen, setPayFrequencyOpen] = useState(false);
  const [riskToleranceOpen, setRiskToleranceOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [savingsStrategyOpen, setSavingsStrategyOpen] = useState(false);
  const [budgetingMethodOpen, setBudgetingMethodOpen] = useState(false);

  // Unit KYC status state
  const [kycStatus, setKycStatus] = useState(null);
  const [kycStatusLoading, setKycStatusLoading] = useState(false);
  const [isKycFormOpen, setIsKycFormOpen] = useState(false);
  const [kycSubmitting, setKycSubmitting] = useState(false);
  const [kycFormData, setKycFormData] = useState({
    dateOfBirth: '',
    phone: '',
    idType: 'ssn',
    ssn: '',
    passport: '',
    occupation: '',
    annualIncome: '',
    sourceOfIncome: '',
    addressStreet: '',
    addressCity: '',
    addressState: '',
    addressPostalCode: '',
    addressCountry: 'US'
  });

  const stateOptions = useMemo(() => US_STATE_OPTIONS, []);

  // Load Unit KYC status
  const loadKYCStatus = async () => {
    if (!isAuthenticated) return;

    setKycStatusLoading(true);
    try {
      console.log('🔍 Loading Unit KYC status from API...');
      const response = await userService.getUnitKYCStatus();

      if (response.success && response.data) {
        console.log('✅ Unit KYC status loaded successfully:', response.data);
        setKycStatus(response.data);
      } else {
        console.error('❌ Failed to load Unit KYC status:', response.error);
        setKycStatus(null);
      }
    } catch (error) {
      console.error('❌ Error loading Unit KYC status:', error);
      setKycStatus(null);
    } finally {
      setKycStatusLoading(false);
    }
  };

  const prefillKycForm = () => {
    const unitAddress = user?.unitKYC?.address || {};
    const profileAddress = profileData?.address || {};

    setKycFormData({
      dateOfBirth: profileData?.dateOfBirth || '',
      phone: profileData?.phone || user?.phone || '',
      idType: user?.ssn ? 'ssn' : (user?.passport ? 'passport' : (kycFormData.idType || 'ssn')),
      ssn: '',
      passport: '',
      occupation: user?.occupation || kycStatus?.profile?.occupation || '',
      annualIncome: user?.annualIncome || kycStatus?.profile?.annualIncome || '',
      sourceOfIncome: user?.sourceOfIncome || kycStatus?.profile?.sourceOfIncome || '',
      addressStreet: profileAddress.street || unitAddress.street || '',
      addressCity: profileAddress.city || unitAddress.city || '',
      addressState: profileAddress.state || unitAddress.state || '',
      addressPostalCode: profileAddress.zipCode || unitAddress.postalCode || '',
      addressCountry: 'US'
    });
  };

  const handleOpenKycForm = () => {
    prefillKycForm();
    setIsKycFormOpen(true);
  };

  const updateKycForm = (field, value) => {
    setKycFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleKycIdTypeChange = (type) => {
    updateKycForm('idType', type);
    if (type === 'ssn') {
      updateKycForm('passport', '');
    } else {
      updateKycForm('ssn', '');
    }
  };

  const handleKycSubmit = async (event) => {
    event.preventDefault();

    const requiredFields = [
      { key: 'dateOfBirth', label: 'Date of Birth' },
      { key: 'phone', label: 'Phone number' },
      { key: 'occupation', label: 'Occupation' },
      { key: 'annualIncome', label: 'Annual income' },
      { key: 'sourceOfIncome', label: 'Source of income' },
      { key: 'addressStreet', label: 'Street address' },
      { key: 'addressCity', label: 'City' },
      { key: 'addressState', label: 'State' },
      { key: 'addressPostalCode', label: 'Postal code' }
    ];

    const missing = requiredFields
      .filter(field => !kycFormData[field.key] || !String(kycFormData[field.key]).trim())
      .map(field => field.label);

    if (kycFormData.idType === 'ssn') {
      if (!kycFormData.ssn || !kycFormData.ssn.trim()) {
        missing.push('SSN');
      }
    } else {
      if (!kycFormData.passport || !kycFormData.passport.trim()) {
        missing.push('Passport number');
      }
    }

    if (missing.length > 0) {
      toast.error(`Please provide: ${missing.join(', ')}`);
      return;
    }

    if (!ZIP_CODE_REGEX.test(String(kycFormData.addressPostalCode).trim())) {
      toast.error('Enter a valid US ZIP code (12345 or 12345-6789)');
      return;
    }

    if (kycFormData.addressCountry && String(kycFormData.addressCountry).toUpperCase() !== 'US') {
      toast.error('Unit banking is currently available only for US residents.');
      return;
    }

    const payload = {
      dateOfBirth: kycFormData.dateOfBirth,
      phone: kycFormData.phone,
      occupation: kycFormData.occupation,
      annualIncome: kycFormData.annualIncome,
      sourceOfIncome: kycFormData.sourceOfIncome,
      address: {
        street: kycFormData.addressStreet,
        city: kycFormData.addressCity,
        state: kycFormData.addressState,
        postalCode: normalizePostalCodeForUnit(kycFormData.addressPostalCode),
        country: kycFormData.addressCountry || 'US'
      }
    };

    if (kycFormData.idType === 'ssn') {
      payload.ssn = kycFormData.ssn;
    } else {
      payload.passport = kycFormData.passport;
    }

    try {
      setKycSubmitting(true);
      const response = await userService.completeUnitKYC(payload);

      if (response.success) {
        toast.success('Unit KYC details submitted successfully');
        setIsKycFormOpen(false);
        await loadKYCStatus();
        await loadUserProfile();
      } else {
        const errorMessage = typeof response.error === 'string'
          ? response.error
          : (response.error?.message || 'Failed to submit Unit KYC details');
        toast.error(errorMessage);
      }
    } catch (error) {
      const fallbackMessage = error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        'Failed to submit Unit KYC details';
      toast.error(fallbackMessage);
    } finally {
      setKycSubmitting(false);
    }
  };

  // Load user profile data from API
  const loadUserProfile = async () => {
    if (!isAuthenticated) return;

    setIsLoadingProfile(true);
    try {
      console.log('🔍 Loading user profile from API...');
      const response = await userService.getProfile();

      if (response.success && response.data) {
        const profile = response.data;
        console.log('✅ Profile loaded successfully:', profile);

        // Parse fullName into firstName and lastName (use existing firstName/lastName if available)
        const firstName = profile.firstName || (profile.fullName ? profile.fullName.split(' ')[0] : '');
        const lastName = profile.lastName || (profile.fullName ? profile.fullName.split(' ').slice(1).join(' ') : '');

        // Convert string numbers to numbers for display - check both camelCase and snake_case
        const monthlyIncome = profile.monthlyIncome !== undefined
          ? profile.monthlyIncome
          : (profile.monthly_income !== undefined ? profile.monthly_income : '');
        const payFrequency = profile.payFrequency || profile.pay_frequency || 'bi-weekly';
        const paydayDates = profile.paydayDates || profile.payday_dates || [1, 15];
        const savingsTarget = profile.savingsTarget !== undefined
          ? profile.savingsTarget
          : (profile.savings_target !== undefined ? profile.savings_target : '');

        // Format date for date input (YYYY-MM-DD format) - check both camelCase and snake_case
        let dateOfBirth = '';
        const dobRaw = profile.dateOfBirth || profile.date_of_birth;
        if (dobRaw) {
          if (typeof dobRaw === 'string') {
            // Handle ISO format (e.g., "2000-01-01T00:00:00.000Z") or date string (e.g., "2000-01-01")
            const match = dobRaw.match(/^(\d{4}-\d{2}-\d{2})/);
            if (match && match[1]) {
              dateOfBirth = match[1];
            } else {
              // Try to parse as Date and format
              const parsed = new Date(dobRaw);
              if (!isNaN(parsed.getTime())) {
                dateOfBirth = parsed.toISOString().slice(0, 10);
              }
            }
          } else if (dobRaw instanceof Date) {
            dateOfBirth = dobRaw.toISOString().slice(0, 10);
          }
        }

        // Handle phone - check both camelCase and snake_case
        const phone = profile.phone || '';

        // Map address properly - check both camelCase and snake_case field names
        let address = {
          street: '',
          city: '',
          state: '',
          zipCode: '',
          country: ''
        };

        const addressRaw = profile.address || profile.address_data || {};
        if (addressRaw && Object.keys(addressRaw).length > 0) {
          address = {
            street: addressRaw.street || addressRaw.street_address || '',
            city: addressRaw.city || '',
            state: addressRaw.state || '',
            zipCode: addressRaw.zipCode || addressRaw.zip_code || addressRaw.postalCode || addressRaw.postal_code || '',
            country: addressRaw.country || ''
          };
        }

        // Map preferences properly - check both camelCase and snake_case
        let preferences = {
          notifications: true,
          theme: 'light'
        };

        const prefsRaw = profile.preferences || profile.user_preferences || {};
        if (prefsRaw && Object.keys(prefsRaw).length > 0) {
          preferences = {
            notifications: prefsRaw.notifications !== undefined ? prefsRaw.notifications : true,
            theme: prefsRaw.theme || prefsRaw.ui_theme || 'light'
          };
        }

        // Handle riskTolerance - check both camelCase and snake_case
        const riskTolerance = profile.riskTolerance || profile.risk_tolerance || 'low';

        // Handle financialGoals - check both camelCase and snake_case
        const financialGoals = profile.financialGoals || profile.financial_goals || [];

        const newProfileData = {
          firstName: firstName,
          lastName: lastName,
          email: profile.email || '',
          phone: phone,
          location: profile.location || '',
          avatar: profile.avatar || profile.profilePictureUrl || '',
          monthlyIncome: monthlyIncome,
          payFrequency: payFrequency,
          paydayDates: paydayDates,
          savingsTarget: savingsTarget,
          riskTolerance: riskTolerance,
          financialGoals: financialGoals,
          dateOfBirth: dateOfBirth,
          address: address,
          preferences: preferences,
          savingsStrategy: profile.savingsStrategy || profile.savings_strategy || '50/30/20',
          budgetPreference: profile.budgetPreference || profile.budget_preference || 'ai-powered',
          budgetingMethod: profile.budgetingMethod || profile.budgeting_method || 'ai-powered',
          defaultAllocations: profile.defaultAllocations || profile.default_allocations || {
            bills: { percent: '50', amount: '' },
            savings: { percent: '30', amount: '' },
            discretionary: { percent: '20', amount: '' }
          }
        };

        setProfileData(newProfileData);

        // Store original data for cancel functionality
        setOriginalProfileData(newProfileData);

        // Set avatar if available - both for local state and UserAvatar components
        const avatarUrl = profile.avatar || profile.profilePictureUrl;
        if (avatarUrl) {
          setAvatarImage(avatarUrl);
          // Force UserAvatar components to refresh with new avatar
          setAvatarUpdateKey(prev => prev + 1);
        } else {
          setAvatarImage(null);
          // Force UserAvatar components to refresh without avatar
          setAvatarUpdateKey(prev => prev + 1);
        }

        // Check for 2FA status in profile (check both camelCase and snake_case)
        let twoFactorStatus = undefined;
        if (profile.twoFactorEnabled !== undefined) {
          twoFactorStatus = profile.twoFactorEnabled;
        } else if (profile.two_factor_enabled !== undefined) {
          twoFactorStatus = profile.two_factor_enabled;
        } else if (profile.twoFactorAuthEnabled !== undefined) {
          twoFactorStatus = profile.twoFactorAuthEnabled;
        } else if (profile.two_factor_auth_enabled !== undefined) {
          twoFactorStatus = profile.two_factor_auth_enabled;
        } else if (profile.enabled !== undefined) {
          twoFactorStatus = profile.enabled;
        } else if (profile.is2FAEnabled !== undefined) {
          twoFactorStatus = profile.is2FAEnabled;
        } else if (profile.is_2fa_enabled !== undefined) {
          twoFactorStatus = profile.is_2fa_enabled;
        } else if (profile.has2FA !== undefined) {
          twoFactorStatus = profile.has2FA;
        } else if (profile.has_2fa !== undefined) {
          twoFactorStatus = profile.has_2fa;
        }

        // Always update from profile if found (profile is the source of truth)
        if (twoFactorStatus !== undefined) {
          const enabledValue = Boolean(twoFactorStatus);
          console.log('✅ 2FA status found in profile:', enabledValue, '(raw value:', twoFactorStatus, ')');
          setTwoFactorEnabled(enabledValue);
          console.log('✅ 2FA toggle state updated to:', enabledValue);
        } else {
          console.log('⚠️ No 2FA status found in profile, will check 2FA status endpoint');
          console.log('🔍 Profile keys available:', Object.keys(profile));
        }
      } else {
        console.warn('⚠️ Failed to load profile:', response.error);
        if (typeof toast !== 'undefined') {
          toast.error('Failed to load profile data');
        } else {
          console.error('Failed to load profile data');
        }
      }
    } catch (error) {
      console.error('❌ Error loading profile:', error);
      if (typeof toast !== 'undefined') {
        toast.error('Failed to load profile data');
      } else {
        console.error('Failed to load profile data');
      }
    } finally {
      setIsLoadingProfile(false);
    }
  };

  // SUPER SIMPLE: Just load 2FA status from backend
  const load2FAStatus = async () => {
    if (!isAuthenticated) {
      console.log('Not authenticated');
      return;
    }

    console.log('=================================================');
    console.log('FETCHING 2FA STATUS...');
    console.log('=================================================');

    try {
      const response = await AuthService.get2FAStatus();
      console.log('FULL RESPONSE:', response);
      console.log('response.data:', response.data);

      // Check ALL possible locations for the status
      const data = response?.data?.data || response?.data || {};
      console.log('DATA TO CHECK:', data);

      // List of all possible field names
      const fields = ['enabled', 'twoFactorEnabled', 'two_factor_enabled', 'isEnabled', 'is_enabled', 'status'];

      let finalStatus = false;
      for (const field of fields) {
        if (data[field] !== undefined) {
          finalStatus = Boolean(data[field]);
          console.log(`FOUND IT! Field "${field}" = ${data[field]} => ${finalStatus}`);
          break;
        }
      }

      console.log('SETTING twoFactorEnabled to:', finalStatus);
      setTwoFactorEnabled(finalStatus);
      setTwoFactorInitialLoad(false);
      console.log('=================================================');

    } catch (error) {
      console.error('ERROR:', error);
      console.error('ERROR DATA:', error?.response?.data);
      setTwoFactorEnabled(false);
      setTwoFactorInitialLoad(false);
    }
  };


  // Load 2FA status on mount and when navigating to this page
  useEffect(() => {
    if (isAuthenticated && !loading) {
      console.log('COMPONENT MOUNTED - LOADING 2FA STATUS');
      load2FAStatus();
    }
  }, [location.pathname, isAuthenticated, loading]);

  // Load profile
  useEffect(() => {
    if (isAuthenticated && !loading) {
      loadUserProfile();
      loadKYCStatus();
    }
  }, [isAuthenticated, loading]);



  // Note: Profile data is loaded from API in loadUserProfile function

  // Show loading state while AuthContext is initializing
  if (loading) {
    return (
      <PageWrapper contentClassName="flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading user information...</p>
        </div>
      </PageWrapper>
    );
  }

  // Show error state if not authenticated
  if (!isAuthenticated) {
    return (
      <PageWrapper contentClassName="flex items-center justify-center">
        <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 text-center max-w-md">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <UserIcon className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Authentication Required</h2>
          <p className="text-gray-600 mb-6">Please log in to view your profile.</p>
          <button
            onClick={() => window.location.href = '/login'}
            className="bg-gradient-to-r from-purple-600 to-purple-800 text-white px-6 py-2 rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md"
          >
            Go to Login
          </button>
        </div>
      </PageWrapper>
    );
  }


  // Generate recent activity based on user data
  const generateRecentActivity = () => {
    const activities = [];
    const formatDateTime = (date) => {
      if (!date) return '';
      const d = new Date(date);
      if (isNaN(d.getTime())) return '';
      return format(d, 'MMM d, yyyy h:mm a');
    };

    // Add profile update activity if user has recent profile changes
    if (user?.updatedAt || user?.updated_at) {
      const updateDate = new Date(user.updatedAt || user.updated_at);
      const now = new Date();
      const diffTime = Math.abs(now - updateDate);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays <= 30) { // Only show if updated within last 30 days
        const changedFields = [];
        if (user.firstName || user.first_name) changedFields.push('name');
        if (user.email) changedFields.push('email');
        if (user.phone) changedFields.push('phone');
        if (user.location || user.address) changedFields.push('location');

        activities.push({
          id: 1,
          type: 'profile',
          title: 'Updated profile details',
          description: changedFields.length > 0
            ? `Updated: ${changedFields.join(', ')}`
            : 'Profile information changed',
          timestamp: diffDays === 1 ? '1d ago' : `${diffDays}d ago`,
          fullTimestamp: formatDateTime(user.updatedAt || user.updated_at),
          details: {
            email: user.email || 'Not provided',
            name: `${user.firstName || user.first_name || ''} ${user.lastName || user.last_name || ''}`.trim() || 'Not provided',
            location: user.location || user.address?.city || 'Not provided'
          },
          icon: UserIcon,
          color: 'purple'
        });
      }
    }

    // Add account connection activity if user has connected accounts
    if (userPlaidAccounts.length > 0) {
      const account = userPlaidAccounts[0];
      const accountName = account.institution_name || account.institution?.name || 'Bank';
      const accountType = account.type || account.account_type || 'Checking';
      const last4 = account.mask || account.account_mask || '****';

      activities.push({
        id: 2,
        type: 'account',
        title: 'Connected bank account',
        description: `${accountName} account linked`,
        timestamp: '1w ago',
        fullTimestamp: formatDateTime(account.createdAt || account.created_at || account.connected_at),
        details: {
          institution: accountName,
          accountType: accountType,
          last4: last4,
          status: account.status || 'Active'
        },
        icon: CreditCard,
        color: 'green'
      });
    }

    // Add login activity
    if (user?.lastLogin || user?.last_login) {
      const loginDate = new Date(user.lastLogin || user.last_login);
      const now = new Date();
      const diffTime = Math.abs(now - loginDate);
      const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));

      if (diffHours < 24) {
        activities.push({
          id: 3,
          type: 'login',
          title: 'Logged in',
          description: 'Successful authentication',
          timestamp: diffHours === 1 ? '1h ago' : `${diffHours}h ago`,
          fullTimestamp: formatDateTime(user.lastLogin || user.last_login),
          details: {
            method: 'Email',
            email: user.email || 'Unknown',
            status: 'Success'
          },
          icon: Shield,
          color: 'blue'
        });
      }
    }

    // Add subscription activity if user has a subscription
    if (user?.subscriptionTier || user?.subscription_tier) {
      const tier = user.subscriptionTier || user.subscription_tier;
      activities.push({
        id: 4,
        type: 'subscription',
        title: 'Subscription active',
        description: `${tier} plan`,
        timestamp: '2w ago',
        fullTimestamp: formatDateTime(user.subscriptionStartDate || user.subscription_start_date),
        details: {
          plan: tier.charAt(0).toUpperCase() + tier.slice(1),
          status: user.subscriptionStatus || user.subscription_status || 'Active',
          billing: user.billingCycle || user.billing_cycle || 'Monthly'
        },
        icon: Settings,
        color: 'purple'
      });
    }

    return activities.slice(0, 3); // Show max 3 activities
  };













  const handleLogout = async () => {
    if (!logout) {
      navigate('/');
      return;
    }
    setIsLoggingOut(true);
    try {
      await logout();
    } catch (e) {
      // ignore
    } finally {
      navigate('/');
      setIsLoggingOut(false);
    }
  };

  const handleImageUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size should be less than 5MB');
      return;
    }

    // Create immediate preview while uploading
    const reader = new FileReader();
    reader.onload = (e) => {
      console.log('✅ Creating immediate preview of selected image');
      setAvatarImage(e.target.result);
    };
    reader.readAsDataURL(file);

    try {
      // Show loading state
      toast.loading('Uploading profile picture...', { id: 'upload-picture' });

      // Upload to backend using the existing endpoint
      const response = await userService.updateProfilePicture(file);

      if (response.success && response.data) {
        // Update local state with the new profile data
        const updatedProfile = response.data;
        console.log('✅ Profile picture uploaded, updating local state:', updatedProfile);

        setProfileData(prev => ({
          ...prev,
          avatar: updatedProfile.avatar
        }));

        // Immediately set the avatar image for instant display
        if (updatedProfile.avatar) {
          console.log('✅ Setting avatar image immediately:', updatedProfile.avatar);
          setAvatarImage(updatedProfile.avatar);
        }

        toast.success('Profile picture uploaded successfully!', { id: 'upload-picture' });

        // Force UserAvatar components to refresh
        setAvatarUpdateKey(prev => prev + 1);

        // Reload profile to ensure we have the latest data (but don't wait for it)
        loadUserProfile().catch(error => {
          console.warn('⚠️ Error reloading profile after upload:', error);
        });
      } else {
        const errorMessage = typeof response.error === 'string' ? response.error : response.error?.message || 'Failed to upload profile picture';
        toast.error(errorMessage, { id: 'upload-picture' });
      }
    } catch (error) {
      console.error('❌ Error uploading profile picture:', error);
      // Clear the preview if upload failed
      setAvatarImage(null);
      toast.error('Failed to upload profile picture. Please try again.', { id: 'upload-picture' });
    }
  };

  const handleCameraClick = () => {
    fileInputRef.current?.click();
  };

  const handleRemoveImage = async () => {
    try {
      // Show loading state
      toast.loading('Removing profile picture...', { id: 'remove-picture' });

      // Call backend to remove profile picture
      // Since there's no specific remove endpoint, we'll upload an empty file or null
      const response = await userService.updateProfilePicture(null);

      if (response.success) {
        // Update local state
        setAvatarImage(null);
        setProfileData(prev => ({
          ...prev,
          avatar: ''
        }));

        toast.success('Profile picture removed successfully!', { id: 'remove-picture' });

        // Force UserAvatar components to refresh
        setAvatarUpdateKey(prev => prev + 1);

        // Reload profile to ensure we have the latest data
        await loadUserProfile();
      } else {
        const errorMessage = typeof response.error === 'string' ? response.error : response.error?.message || 'Failed to remove profile picture';
        toast.error(errorMessage, { id: 'remove-picture' });
      }
    } catch (error) {
      console.error('❌ Error removing profile picture:', error);
      // Even if backend call fails, clear local state
      setAvatarImage(null);
      setProfileData(prev => ({
        ...prev,
        avatar: ''
      }));
      toast.error('Failed to remove profile picture. Please try again.', { id: 'remove-picture' });
    }

    // Reset the file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleProfileEdit = () => {
    setProfileData(prev => ({
      ...prev,
      address: {
        ...prev.address,
        country: prev.address?.country || 'US'
      }
    }));
    setIsEditingProfile(true);
  };

  const handleProfileSave = async () => {
    setIsSavingProfile(true);

    try {
      console.log('🔍 Saving profile changes...', profileData);

      if (
        profileData.address?.zipCode &&
        !ZIP_CODE_REGEX.test(String(profileData.address.zipCode).trim())
      ) {
        toast.error('Enter a valid US ZIP code (12345 or 12345-6789)');
        setIsSavingProfile(false);
        return;
      }

      if (
        profileData.address?.country &&
        String(profileData.address.country).trim() !== '' &&
        String(profileData.address.country).toUpperCase() !== 'US'
      ) {
        toast.error('Unit banking is currently available only for US addresses.');
        setIsSavingProfile(false);
        return;
      }

      // Prepare API payload using the previously successful rules
      const normalizedRisk = (() => {
        const map = { conservative: 'low', moderate: 'medium', aggressive: 'high' };
        const raw = String(profileData.riskTolerance || 'low').toLowerCase();
        return map[raw] || raw;
      })();

      const basePayload = {
        fullName: `${profileData.firstName || ''} ${profileData.lastName || ''}`.trim() || String(profileData.fullName || ''),
        riskTolerance: normalizedRisk
      };

      // Numbers: include only if valid; savingsTarget must be > 0 per prior backend behavior
      const mi = Number(profileData.monthlyIncome);
      if (Number.isFinite(mi)) basePayload.monthlyIncome = mi;

      const st = Number(profileData.savingsTarget);
      if (Number.isFinite(st) && st > 0) basePayload.savingsTarget = st;

      // Optional strings
      if (profileData.phone) basePayload.phone = String(profileData.phone);

      // Date: normalize to YYYY-MM-DD format (as expected by API) and include only if valid
      (() => {
        const raw = profileData.dateOfBirth;
        let normalized = '';
        if (!raw) return;
        if (raw instanceof Date && !isNaN(raw.getTime())) {
          normalized = raw.toISOString().slice(0, 10);
        } else if (typeof raw === 'string') {
          // Accept YYYY-MM-DD or full ISO and trim, otherwise try Date parsing
          const match = raw.match(/^(\d{4}-\d{2}-\d{2})/);
          if (match && match[1]) {
            normalized = match[1];
          } else {
            const parsed = new Date(raw);
            if (!isNaN(parsed.getTime())) {
              normalized = parsed.toISOString().slice(0, 10);
            }
          }
        }
        // API expects YYYY-MM-DD format (e.g., "2025-11-01"), not ISO string
        if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
          basePayload.dateOfBirth = normalized;
        }
      })();

      // financialGoals: include only if non-empty array
      if (Array.isArray(profileData.financialGoals) && profileData.financialGoals.length > 0) {
        basePayload.financialGoals = profileData.financialGoals.map(String);
      }

      // address: include only if has non-empty subfields
      // IMPORTANT: Always structure address as a complete object with all fields
      if (
        profileData.address &&
        Object.values(profileData.address).some((v) => v && String(v).trim() !== '')
      ) {
        const sanitizedAddress = {
          street: profileData.address.street ? String(profileData.address.street).trim() : '',
          city: profileData.address.city ? String(profileData.address.city).trim() : '',
          state: profileData.address.state ? String(profileData.address.state).trim() : '',
          zipCode: profileData.address.zipCode ? String(profileData.address.zipCode).trim() : '',
          country: profileData.address.country ? String(profileData.address.country).trim() : 'US'
        };

        // Only include address if at least one field (other than country) has a value
        if (sanitizedAddress.street || sanitizedAddress.city || sanitizedAddress.state || sanitizedAddress.zipCode) {
          basePayload.address = sanitizedAddress;
          console.log('📍 Address being sent to backend:', sanitizedAddress);
        }
      }

      // preferences: include only if it has valid keys
      const prefs = profileData.preferences || {};
      const prefsClean = {};
      if (typeof prefs.notifications === 'boolean') prefsClean.notifications = prefs.notifications;
      if (prefs.theme) prefsClean.theme = String(prefs.theme);
      if (Object.keys(prefsClean).length > 0) basePayload.preferences = prefsClean;

      // Financial Strategy Fields
      basePayload.savingsStrategy = profileData.savingsStrategy;
      basePayload.budgetPreference = profileData.budgetPreference;
      basePayload.budgetingMethod = profileData.budgetingMethod;
      basePayload.defaultAllocations = profileData.defaultAllocations;

      console.log('🔍 API Payload:', basePayload);
      console.log('🔍 API Payload JSON:', JSON.stringify(basePayload, null, 2));

      const response = await userService.updateProfile(basePayload);

      if (response.success && response.data) {
        console.log('✅ Profile saved successfully:', response.data);

        // Parse the API response back to our local state structure
        const apiProfile = response.data;

        // Split fullName back into firstName and lastName for local state
        const firstName = apiProfile.fullName ? apiProfile.fullName.split(' ')[0] : '';
        const lastName = apiProfile.fullName ? apiProfile.fullName.split(' ').slice(1).join(' ') : '';

        // Handle dateOfBirth - ALWAYS use value from backend response, never fallback to existing
        // This ensures we display what's actually saved in the backend, not cached values
        let dateOfBirth = '';
        const dobRaw = apiProfile.dateOfBirth || apiProfile.date_of_birth;
        if (dobRaw) {
          if (typeof dobRaw === 'string') {
            // Handle ISO format (e.g., "2000-01-01T00:00:00.000Z") or date string (e.g., "2000-01-01")
            const match = dobRaw.match(/^(\d{4}-\d{2}-\d{2})/);
            if (match && match[1]) {
              dateOfBirth = match[1];
            } else {
              // Try to parse as Date and format to YYYY-MM-DD
              const parsed = new Date(dobRaw);
              if (!isNaN(parsed.getTime())) {
                dateOfBirth = parsed.toISOString().slice(0, 10);
              }
            }
          } else if (dobRaw instanceof Date) {
            dateOfBirth = dobRaw.toISOString().slice(0, 10);
          }
        }
        // Only use what we sent if backend doesn't return it (shouldn't happen, but safety check)
        if (!dateOfBirth && basePayload.dateOfBirth) {
          // Extract YYYY-MM-DD from the payload if it was sent
          const sentMatch = String(basePayload.dateOfBirth).match(/^(\d{4}-\d{2}-\d{2})/);
          if (sentMatch && sentMatch[1]) {
            dateOfBirth = sentMatch[1];
          }
        }

        // Handle phone - check both camelCase and snake_case, keep existing if not in response
        const phone = apiProfile.phone || profileData.phone || '';

        // Handle monthlyIncome - check both camelCase and snake_case
        const monthlyIncome = apiProfile.monthlyIncome !== undefined
          ? apiProfile.monthlyIncome
          : (apiProfile.monthly_income !== undefined ? apiProfile.monthly_income : (profileData.monthlyIncome || ''));

        // Handle savingsTarget - check both camelCase and snake_case
        const savingsTarget = apiProfile.savingsTarget !== undefined
          ? apiProfile.savingsTarget
          : (apiProfile.savings_target !== undefined ? apiProfile.savings_target : (profileData.savingsTarget || ''));

        // Handle riskTolerance - check both camelCase and snake_case
        const riskTolerance = apiProfile.riskTolerance || apiProfile.risk_tolerance || profileData.riskTolerance || 'low';

        // Handle financialGoals
        const financialGoals = apiProfile.financialGoals || apiProfile.financial_goals || profileData.financialGoals || [];

        // Handle address - check both camelCase and snake_case field names, preserve existing if not in response
        let address = {
          street: '',
          city: '',
          state: '',
          zipCode: '',
          country: ''
        };

        const addressRaw = apiProfile.address || apiProfile.address_data || {};
        if (addressRaw && Object.keys(addressRaw).length > 0) {
          // Address exists in response
          address = {
            street: addressRaw.street || addressRaw.street_address || '',
            city: addressRaw.city || '',
            state: addressRaw.state || '',
            zipCode: addressRaw.zipCode || addressRaw.zip_code || addressRaw.postalCode || addressRaw.postal_code || '',
            country: addressRaw.country || ''
          };
        } else if (profileData.address && Object.values(profileData.address).some(v => v && String(v).trim() !== '')) {
          // If not in response but we sent address data, keep the existing value
          address = { ...profileData.address };
        }

        // Handle preferences - check both camelCase and snake_case, merge with existing
        let preferences = {
          notifications: true,
          theme: 'light'
        };

        const prefsRaw = apiProfile.preferences || apiProfile.user_preferences || {};
        if (prefsRaw && Object.keys(prefsRaw).length > 0) {
          preferences = {
            notifications: prefsRaw.notifications !== undefined ? prefsRaw.notifications : (profileData.preferences?.notifications !== undefined ? profileData.preferences.notifications : true),
            theme: prefsRaw.theme || prefsRaw.ui_theme || profileData.preferences?.theme || 'light'
          };
        } else if (profileData.preferences) {
          // If not in response but we sent preferences, keep the existing value
          preferences = { ...profileData.preferences };
        }

        // Convert API response to local state format
        const updatedProfileData = {
          firstName: firstName,
          lastName: lastName,
          email: apiProfile.email || profileData.email, // Keep existing email if not in response
          phone: phone,
          location: profileData.location, // Keep local field
          avatar: apiProfile.avatar || apiProfile.avatar_url || profileData.avatar || '',
          monthlyIncome: monthlyIncome,
          payFrequency: profileData.payFrequency, // Keep local field
          paydayDates: profileData.paydayDates, // Keep local field
          savingsTarget: savingsTarget,
          riskTolerance: riskTolerance,
          financialGoals: financialGoals,
          dateOfBirth: dateOfBirth,
          address: address,
          preferences: preferences,
          savingsStrategy: apiProfile.savingsStrategy || apiProfile.savings_strategy || profileData.savingsStrategy,
          budgetPreference: apiProfile.budgetPreference || apiProfile.budget_preference || profileData.budgetPreference,
          budgetingMethod: apiProfile.budgetingMethod || apiProfile.budgeting_method || profileData.budgetingMethod,
          defaultAllocations: apiProfile.defaultAllocations || apiProfile.default_allocations || profileData.defaultAllocations
        };

        // Update the profile data with the converted response
        setProfileData(updatedProfileData);
        setOriginalProfileData(updatedProfileData);
        setIsEditingProfile(false);

        if (typeof toast !== 'undefined') {
          toast.success('Profile updated successfully!');
        }

        // Reload profile data from API to ensure we have the latest saved data
        // Only reload if we successfully got a response from the backend
        if (response.success && response.data) {
          console.log('🔄 Reloading profile data after save...');
          try {
            await loadUserProfile();
          } catch (reloadError) {
            console.warn('⚠️ Failed to reload profile after save, but save was successful:', reloadError);
            // Don't fail the save operation if reload fails
          }
        }

        // Add activity for profile update
        const newActivity = {
          id: Date.now(),
          type: 'profile',
          title: 'Updated profile details',
          description: 'Profile information changed',
          timestamp: 'Just now',
          icon: UserIcon,
          color: 'purple'
        };
        setRecentActivity(prev => [newActivity, ...prev.slice(0, 2)]);
      } else {
        console.error('❌ Failed to save profile:', response.error);

        // Handle expired token case
        if (response.requiresLogin) {
          console.warn('⚠️ Session expired, redirecting to login...');
          if (typeof toast !== 'undefined') {
            toast.error('Session expired. Please log in again.');
          }
          // Redirect to login page
          setTimeout(() => {
            window.location.href = '/login';
          }, 2000);
          return;
        }


        if (typeof toast !== 'undefined') {
          const errorMessage = typeof response.error === 'string' ? response.error : 'Failed to update profile';
          toast.error(errorMessage);
        }
      }
    } catch (error) {
      console.error('❌ Error saving profile:', error);
      if (typeof toast !== 'undefined') {
        const errorMessage = error?.response?.data?.message || error?.message || 'Failed to update profile. Please try again.';
        toast.error(errorMessage);
      }
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleProfileCancel = () => {
    // Restore original data
    if (originalProfileData) {
      setProfileData(originalProfileData);
    }
    setIsEditingProfile(false);
  };


  const handleProfileChange = (field, value) => {
    setProfileData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const addConnectedAccount = (account) => {
    setConnectedAccounts(prev => [...prev, account]);
    // Add activity for account connection
    const newActivity = {
      id: Date.now(),
      type: 'account',
      title: `Connected ${account.name}`,
      description: 'New account linked',
      timestamp: 'Just now',
      icon: CreditCard,
      color: 'blue'
    };
    setRecentActivity(prev => [newActivity, ...prev.slice(0, 2)]);
  };

  // COMMENTED OUT - Old backend integration (now using direct Plaid API calls via PlaidLink component)
  /*
  const handleConnectAccount = async () => {
    try {
      console.log('🔄 Creating Plaid link token from backend...');
      
      // Check if Plaid SDK is loaded
      if (!window.Plaid) {
        console.error('❌ Plaid SDK not loaded. Attempting to load...');
        const script = document.createElement('script');
        script.src = 'https://cdn.plaid.com/link/v2/stable/link-initialize.js';
        script.onload = () => {
          console.log('✅ Plaid SDK loaded successfully');
          setTimeout(() => handleConnectAccount(), 1000);
        };
        script.onerror = () => {
          console.error('❌ Failed to load Plaid SDK');
          toast.error('Plaid SDK not available. Please refresh the page and try again.');
        };
        document.head.appendChild(script);
        return;
      }
      
      // Get authentication token
      const token = localStorage.getItem('ankfin_token') || 
                   localStorage.getItem('token') || 
                   localStorage.getItem('authToken');
      
      if (!token) {
        toast.error('Authentication required. Please log in again.');
        return;
      }
      
      console.log('🔍 Using token:', token ? `${token.substring(0, 20)}...` : 'No token found');
      
      // Use proper Plaid API payload according to documentation
      const payload = {
        client_name: 'AnkFin',
        products: ['transactions'],
        country_codes: ['US'],
        language: 'en',
        redirect_uri: window.location.origin,
        webhook: `${window.location.origin}/api/plaid/webhook`
      };
      
      console.log('🔍 Using proper payload format:', payload);
      
      let linkToken;
      
      try {
        console.log('🔄 Trying PlaidService to create link token...');
        
        // Use PlaidService which might handle the backend properly
        const serviceResponse = await PlaidService.createLinkToken(payload);
        
        if (serviceResponse?.data) {
          const data = serviceResponse.data;
          console.log('✅ PlaidService response:', data);
          
          linkToken = data.link_token || data.data?.link_token || data.token;
          
          if (linkToken) {
            console.log('✅ Link token received via PlaidService:', linkToken.substring(0, 20) + '...');
          } else {
            console.error('❌ No link token in PlaidService response:', data);
            toast.error('Backend did not provide link token. Please contact support.');
            return;
          }
        } else {
          console.error('❌ No data in PlaidService response:', serviceResponse);
          toast.error('Backend did not respond properly. Please contact support.');
          return;
        }
      } catch (error) {
        console.error('❌ PlaidService error:', error);
        
        // If PlaidService fails, try direct fetch as fallback
        console.log('🔄 PlaidService failed, trying direct API call...');
        try {
          const response = await fetch('https://ankfin.com/api/plaid/create-link-token', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
          });
          
          if (response.ok) {
            const data = await response.json();
            console.log('✅ Direct API response:', data);
            
            linkToken = data.link_token || data.data?.link_token || data.token;
            
            if (linkToken) {
              console.log('✅ Link token received via direct API:', linkToken.substring(0, 20) + '...');
            } else {
              console.error('❌ No link token in direct API response:', data);
              toast.error('Backend did not provide link token. Please contact support.');
              return;
            }
          } else {
            const errorText = await response.text();
            console.error('❌ Direct API error:', response.status, errorText);
            toast.error('Backend is not configured properly for Plaid. Please contact support.');
            return;
          }
        } catch (directError) {
          console.error('❌ Both PlaidService and direct API failed:', directError);
          toast.error('Unable to connect to backend. Please check your connection and try again.');
          return;
        }
      }
      
      // Create Plaid Link with the token from backend
      console.log('🔄 Opening Plaid Link with backend token...');
      
      window.Plaid.create({
        token: linkToken,
        onSuccess: async (public_token, metadata) => {
          try {
            console.log('🔄 Plaid Link successful:', { public_token, metadata });
            
            // Exchange public token with backend
            console.log('🔄 Exchanging public token with backend...');
            const exchangeResponse = await fetch('https://ankfin.com/api/plaid/exchange-public-token', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                public_token,
                institution_id: metadata.institution?.institution_id,
                account_ids: metadata.accounts?.map(a => a.id)
              })
            });
            
            if (!exchangeResponse.ok) {
              throw new Error(`Exchange failed: ${exchangeResponse.status}`);
            }
            
            const exchangeData = await exchangeResponse.json();
            console.log('✅ Token exchange successful:', exchangeData);
            
            // Store the connection data
            const plaidData = {
              public_token,
              institution_id: metadata.institution?.institution_id,
              institution_name: metadata.institution?.name,
              accounts: metadata.accounts?.map(account => ({
                id: account.id,
                name: account.name,
                type: account.type,
                subtype: account.subtype
              }))
            };
            
            // Add to connected accounts list
            const newAccount = {
              id: `plaid_${Date.now()}`,
              name: metadata.institution?.name || 'Connected Bank',
              type: 'checking',
              lastFour: '****',
              institution: metadata.institution?.name || 'Bank',
              balance: 0,
              item_id: metadata.institution?.institution_id,
              public_token,
              metadata: plaidData
            };
            
            setConnectedAccounts(prev => [...prev, newAccount]);
            
            // Add to recent activity
            addToRecentActivity({
              type: 'account_connected',
              message: `Connected ${metadata.institution?.name || 'bank account'}`,
              timestamp: new Date().toISOString(),
              color: 'green'
            });
            
            toast.success('Bank account connected successfully!');
            console.log('✅ Account connected:', newAccount);
            
            // Refresh connected accounts from backend
            try { await refetchUserPlaid(); } catch {}
            
          } catch (err) { 
            console.error('❌ Failed to exchange token:', err);
            toast.error('Failed to link account with backend'); 
          }
        },
        onExit: (err, metadata) => {
          if (err) {
            console.error('❌ Plaid Link exited with error:', err);
            toast.error('Account linking cancelled');
          } else {
            console.log('ℹ️ Plaid Link exited without error');
          }
        },
        onEvent: (eventName, metadata) => {
          console.log('🔍 Plaid event:', eventName, metadata);
        }
      }).open();
      
    } catch (err) {
      console.error('❌ Failed to open Plaid Link:', err);
      toast.error('Failed to open bank connection. Please try again.');
    }
  };
  */

  // Password reset functions
  const handlePasswordChange = (field, value) => {
    setPasswordData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const togglePasswordVisibility = (field) => {
    setShowPasswords(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  const validatePassword = (password) => {
    const minLength = password.length >= 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    return {
      isValid: minLength && hasUpperCase && hasLowerCase && hasNumbers && hasSpecialChar,
      checks: {
        minLength,
        hasUpperCase,
        hasLowerCase,
        hasNumbers,
        hasSpecialChar
      }
    };
  };

  const handlePasswordReset = async () => {
    // Validate passwords
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      toast.error('Please fill in all password fields');
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    const passwordValidation = validatePassword(passwordData.newPassword);
    if (!passwordValidation.isValid) {
      toast.error('New password must be at least 8 characters long and contain uppercase, lowercase, numbers, and special characters');
      return;
    }

    setPasswordResetLoading(true);

    try {
      // Step 1: Request email verification for password change
      const response = await AuthService.requestPasswordChangeVerification({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
        email: user?.email || user?.email_address
      });

      // Display success message
      const successMessage = response?.data?.message || 'Verification email sent successfully';
      toast.success(successMessage);

      // Move to verification step
      setPasswordChangeStep('verify');
      setEmailSent(true);

    } catch (error) {
      console.error('❌ Password change verification request error:', error);
      const errorMessage = error?.response?.data?.message || error?.message || 'Failed to send verification email. Please try again.';
      toast.error(errorMessage);
    } finally {
      setPasswordResetLoading(false);
    }
  };

  const handleVerificationSubmit = async () => {
    if (!verificationCode || verificationCode.length < 4) {
      toast.error('Please enter a valid verification code');
      return;
    }

    setVerificationLoading(true);

    try {
      // Step 2: Submit verification code and change password
      let response;
      try {
        response = await AuthService.changePassword({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword,
          verificationCode: verificationCode
        });
      } catch (primaryErr) {
        // Try common alternative payload keys if backend expects different names
        response = await AuthService.changePassword({
          oldPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword,
          verificationCode: verificationCode
        });
      }

      // Display success message from backend
      const successMessage = response?.data?.message || 'Password changed successfully';
      toast.success(successMessage);

      // Move to success step
      setPasswordChangeStep('success');

      // Add activity
      const newActivity = {
        id: Date.now(),
        type: 'security',
        title: 'Password updated',
        description: 'Account password changed successfully with email verification',
        timestamp: 'Just now',
        icon: Lock,
        color: 'green'
      };
      setRecentActivity(prev => [newActivity, ...prev.slice(0, 2)]);

      // Auto-close modal after 3 seconds
      setTimeout(() => {
        handlePasswordResetCancel();
      }, 3000);

    } catch (error) {
      console.error('❌ Password change verification error:', error);
      const errorMessage = error?.response?.data?.message || error?.message || 'Invalid verification code. Please try again.';
      toast.error(errorMessage);
    } finally {
      setVerificationLoading(false);
    }
  };

  const handlePasswordResetCancel = () => {
    setPasswordData({
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    });
    setShowPasswords({
      current: false,
      new: false,
      confirm: false
    });
    setIsPasswordResetOpen(false);

    // Reset email verification state
    setPasswordChangeStep('form');
    setVerificationCode('');
    setVerificationLoading(false);
    setEmailSent(false);
  };

  const handleDeleteAccount = async () => {
    if (!deleteAccountPassword) {
      toast.error('Please enter your password to confirm account deletion');
      return;
    }

    setDeleteAccountLoading(true);

    try {
      const response = await userService.deleteAccount(deleteAccountPassword);

      if (response.success) {
        toast.success('Your account has been deleted successfully');

        // Clear local storage and tokens
        if (logout) {
          await logout();
        }

        // Navigate to home page
        navigate('/');
      } else {
        const errorMessage = response.error || 'Failed to delete account. Please try again.';
        toast.error(errorMessage);
      }
    } catch (error) {
      console.error('❌ Delete account error:', error);
      const errorMessage = error?.response?.data?.message || error?.message || 'Failed to delete account. Please try again.';
      toast.error(errorMessage);
    } finally {
      setDeleteAccountLoading(false);
    }
  };

  const handleDeleteAccountCancel = () => {
    setDeleteAccountPassword('');
    setShowDeletePassword(false);
    setIsDeleteAccountOpen(false);
  };

  const handleToggle2FA = async () => {
    console.log('TOGGLE CLICKED - current state:', twoFactorEnabled);

    // If already enabled, show password modal to disable
    if (twoFactorEnabled) {
      setIsDisable2FAModalOpen(true);
      return;
    }

    // Enable 2FA
    setTwoFactorLoading(true);
    try {
      console.log('Calling enable2FA API...');
      const response = await AuthService.enable2FA();
      console.log('Enable2FA response:', response);

      if (response?.data?.success) {
        console.log('2FA ENABLED SUCCESSFULLY');
        setTwoFactorEnabled(true);
        toast.success(response.data.message || 'Two-factor authentication enabled');

        // Reload from backend
        setTimeout(() => load2FAStatus(), 500);
      } else {
        toast.error('Failed to enable two-factor authentication');
      }
    } catch (error) {
      console.error('Error enabling 2FA:', error);

      const errorMessage = error?.response?.data?.message ||
        error?.response?.data?.error?.message ||
        error?.message ||
        'Failed to enable two-factor authentication';

      if (errorMessage.toLowerCase().includes('already enabled')) {
        console.log('2FA ALREADY ENABLED');
        setTwoFactorEnabled(true);
        toast.info('Two-factor authentication is already enabled');
        setTimeout(() => load2FAStatus(), 500);
      } else {
        toast.error(errorMessage);
      }
    } finally {
      setTwoFactorLoading(false);
    }
  };

  const handleDisable2FACancel = () => {
    setDisable2FAPassword('');
    setShowDisable2FAPassword(false);
    setIsDisable2FAModalOpen(false);
  };

  const handleDisable2FA = async () => {
    if (!disable2FAPassword) {
      toast.error('Please enter your password to disable two-factor authentication');
      return;
    }

    setDisable2FALoading(true);
    try {
      console.log('Calling disable2FA API...');
      const response = await AuthService.disable2FA(disable2FAPassword);
      console.log('Disable2FA response:', response);

      if (response?.data?.success) {
        console.log('2FA DISABLED SUCCESSFULLY');
        setTwoFactorEnabled(false);
        toast.success(response.data.message || 'Two-factor authentication disabled');
        handleDisable2FACancel();

        // Reload from backend
        setTimeout(() => load2FAStatus(), 500);
      } else {
        toast.error('Failed to disable two-factor authentication');
      }
    } catch (error) {
      console.error('Error disabling 2FA:', error);
      const errorMessage = error?.response?.data?.message ||
        error?.response?.data?.error?.message ||
        error?.message ||
        'Failed to disable two-factor authentication';
      toast.error(errorMessage);
    } finally {
      setDisable2FALoading(false);
    }
  };

  // Activity modal handlers
  const handleOpenActivityModal = () => {
    setIsActivityModalOpen(true);
  };

  const handleCloseActivityModal = () => {
    setIsActivityModalOpen(false);
  };

  // Plaid integration handlers - Following previous working implementation pattern
  const handlePlaidSuccess = async (publicToken, metadata) => {
    console.log('✅ Plaid Link successful:', metadata);

    try {
      // Step 1: Exchange public token for access token
      console.log('🔄 Exchanging public token...');
      const exchangeResponse = await PlaidService.exchangePublicToken({
        public_token: publicToken,
        metadata: metadata
      });

      if (!exchangeResponse.success) {
        throw new Error(exchangeResponse.error || 'Failed to exchange public token');
      }

      console.log('✅ Public token exchanged successfully');

      // Step 2: Fetch connected bank accounts (items)
      console.log('🔄 Fetching connected bank accounts...');
      const itemsResponse = await PlaidService.getItems();

      if (itemsResponse.success) {
        console.log('✅ Connected bank accounts fetched successfully:', itemsResponse.data);

        // Step 3: Fetch account balances for each item (optional - can be done later)
        if (itemsResponse.data && itemsResponse.data.length > 0) {
          console.log('🔄 Fetching account balances...');
          const firstItem = itemsResponse.data[0];
          const balancesResponse = await PlaidService.getItemBalances(firstItem.item_id || firstItem.id);

          if (balancesResponse.success) {
            console.log('✅ Account balances fetched successfully:', balancesResponse.data);
          }
        }
      }

      // Update UI with connected account
      const newAccount = {
        id: metadata.institution?.institution_id || 'unknown',
        name: metadata.institution?.name || 'Connected Bank',
        type: 'bank',
        connectedAt: new Date().toISOString(),
        accounts: metadata.accounts || []
      };

      setConnectedAccounts(prev => [...prev, newAccount]);
      toast.success(`Successfully connected ${metadata.institution?.name || 'bank account'}!`);

      try {
        refetchUserTransactions();
        refetchAllFinancialData();
      } catch (refreshError) {
        console.warn('⚠️ Failed to refresh financial data after Plaid link:', refreshError);
      }

    } catch (error) {
      console.error('❌ Error in handlePlaidSuccess:', error);
      // Don't show toast error - just log it
      // toast.error(`Failed to complete bank connection: ${error.message}`);
    }
  };

  const handlePlaidError = (error) => {
    console.error('❌ Plaid error:', error);
    // Don't show toast error - just log it
    // toast.error('Failed to connect bank account');
  };

  const handlePlaidExit = (error, metadata) => {
    console.log('🔗 Plaid Link exited:', error, metadata);
    if (!error) {
      console.log('ℹ️ User exited Plaid Link without connecting');
    }
  };

  // Fetch connected accounts for Bank Connections section
  // Try to get data from FinancialDataContext, with fallbacks
  let userPlaidAccounts = [];
  let userPlaidTotal = 0;
  let userPlaidLoading = false;
  let userPlaidError = null;
  let refetchUserPlaid = () => { };
  let refetchUserTransactions = () => { };
  let refetchAllFinancialData = () => { };

  try {
    const financialContext = useFinancialDataContext();
    // Use plaidAccounts for detailed account information
    userPlaidAccounts = financialContext.plaidAccounts || [];
    userPlaidTotal = financialContext.plaidTotalBalance || 0;
    userPlaidLoading = financialContext.plaidLoading || false;
    userPlaidError = financialContext.plaidError || null;
    refetchUserPlaid = financialContext.refetchPlaid || (() => { });
    refetchUserTransactions = financialContext.refetchTransactions || (() => { });
    refetchAllFinancialData = financialContext.refetchAll || (() => { });
  } catch (error) {
    console.log('FinancialDataContext not available, using fallbacks');
  }

  const handleAccountRemoved = (itemId) => {
    console.log('🗑️ Account removed:', itemId);
    toast.success('Account disconnected successfully');
    // Refresh the connected accounts list
    try { refetchUserPlaid(); } catch { }
  };

  const handleAccountRefreshed = (itemId) => {
    console.log('🔄 Account refreshed:', itemId);
    // Refresh the connected accounts list
    try { refetchUserPlaid(); } catch { }
  };

  // Fetch mortgage and liabilities data
  const fetchMortgageData = async () => {
    setMortgageLoading(true);
    try {
      console.log('🔄 Fetching mortgage/liabilities data...');

      // Get Plaid items to get the item IDs
      const itemsResponse = await PlaidService.getItems();
      if (!itemsResponse.success || !itemsResponse.data) {
        throw new Error('No connected Plaid accounts found. Please connect a bank account first.');
      }

      const items = itemsResponse.data.items || itemsResponse.data.data || itemsResponse.data || [];
      if (items.length === 0) {
        throw new Error('No connected Plaid accounts found. Please connect a bank account first.');
      }

      // Use the first Plaid item ID for now (can be enhanced to show data for all items)
      const plaidItemId = items[0].item_id || items[0].id;
      if (!plaidItemId) {
        throw new Error('No valid Plaid item ID found.');
      }

      console.log('🔄 Fetching liabilities data for item:', plaidItemId);
      const response = await PlaidService.getLiabilities(plaidItemId);

      if (response.success) {
        setMortgageData({
          ...response.data,
          available: true,
          plaidItemId: plaidItemId
        });
        console.log('✅ Mortgage data fetched successfully:', response.data);
        toast.success('Mortgage data loaded successfully!');
      } else {
        // If liabilities endpoint doesn't exist, show a message that this feature is not yet available
        console.warn('⚠️ Liabilities endpoint not available:', response.error);
        setMortgageData({
          message: 'Mortgage and liabilities data is not yet available. This feature will be added soon.',
          available: false
        });
        toast.success('Mortgage data feature is coming soon!');
      }
    } catch (error) {
      console.error('❌ Error fetching mortgage data:', error);
      toast.error(error.message || 'Failed to fetch mortgage data');
    } finally {
      setMortgageLoading(false);
    }
  };

  // Fetch recurring transactions data
  const fetchRecurringData = async () => {
    setRecurringLoading(true);
    try {
      console.log('🔄 Fetching recurring transactions data...');

      // Get Plaid items to get the item IDs
      const itemsResponse = await PlaidService.getItems();
      if (!itemsResponse.success || !itemsResponse.data) {
        throw new Error('No connected Plaid accounts found. Please connect a bank account first.');
      }

      const items = itemsResponse.data.items || itemsResponse.data.data || itemsResponse.data || [];
      if (items.length === 0) {
        throw new Error('No connected Plaid accounts found. Please connect a bank account first.');
      }

      // Use the first Plaid item ID for now (can be enhanced to show data for all items)
      const plaidItemId = items[0].item_id || items[0].id;
      if (!plaidItemId) {
        throw new Error('No valid Plaid item ID found.');
      }

      console.log('🔄 Fetching recurring transactions data for item:', plaidItemId);
      const response = await PlaidService.getRecurringTransactions(plaidItemId);

      if (response.success) {
        setRecurringData({
          ...response.data,
          available: true,
          plaidItemId: plaidItemId
        });
        console.log('✅ Recurring transactions data fetched successfully:', response.data);
        toast.success('Recurring transactions loaded successfully!');
      } else {
        // If recurring transactions endpoint doesn't exist, show a message that this feature is not yet available
        console.warn('⚠️ Recurring transactions endpoint not available:', response.error);
        setRecurringData({
          message: 'Recurring transactions data is not yet available. This feature will be added soon.',
          available: false,
          description: 'This feature will analyze your transaction history to identify recurring bills, subscriptions, and salary payments.'
        });
        toast.success('Recurring transactions feature is coming soon!');
      }
    } catch (error) {
      console.error('❌ Error fetching recurring transactions data:', error);
      toast.error(error.message || 'Failed to fetch recurring transactions data');
    } finally {
      setRecurringLoading(false);
    }
  };

  // Add error boundary for rendering
  // try {
  return (
    <PageWrapper contentClassName="space-y-6">
      <div className="space-y-6">
        {/* Page header */}
        <div className="mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {/* Avatar/Profile Picture */}
              <div className="relative">
                {(avatarImage || profileImage) ? (
                  <div className="w-16 h-16 bg-gradient-to-r from-purple-600 to-purple-800 rounded-full flex items-center justify-center overflow-hidden ring-2 ring-white shadow-lg cursor-pointer" onClick={handleCameraClick}>
                    <img
                      src={avatarImage || profileImage}
                      alt="User Avatar"
                      className="w-full h-full object-cover rounded-full"
                      style={{ imageRendering: 'high-quality' }}
                      onError={() => {
                        console.warn('⚠️ Profile image failed to load, falling back to UserAvatar');
                        setAvatarImage(null);
                      }}
                    />
                  </div>
                ) : (
                  <div className="w-16 h-16 bg-gradient-to-r from-purple-600 to-purple-800 rounded-full flex items-center justify-center cursor-pointer" onClick={handleCameraClick}>
                    <UserIcon className="w-8 h-8 text-white" />
                  </div>
                )}

                {/* Camera button for upload/replace */}
                <button
                  onClick={handleCameraClick}
                  className="absolute -bottom-1 -right-1 w-6 h-6 bg-gradient-to-r from-purple-600 to-purple-800 rounded-lg border border-purple-200 flex items-center justify-center shadow-sm hover:shadow-md transition-all hover:from-purple-700 hover:to-purple-900 hover:scale-105"
                  title={(avatarImage || profileImage) ? "Replace profile picture" : "Upload profile picture"}
                >
                  <Camera className="w-3 h-3 text-white" />
                </button>

                {/* Remove button (only show when image is uploaded) */}
                {(avatarImage || profileImage) && (
                  <button
                    onClick={handleRemoveImage}
                    className="absolute -top-1 -right-1 w-5 h-5 bg-gradient-to-r from-red-500 to-red-600 rounded-full flex items-center justify-center shadow-sm hover:shadow-md transition-all hover:from-red-600 hover:to-red-700 hover:scale-105"
                    title="Remove profile picture"
                  >
                    <span className="text-white text-xs font-bold">×</span>
                  </button>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </div>

              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {profileData.firstName || profileData.lastName
                    ? `${profileData.firstName || ''} ${profileData.lastName || ''}`.trim()
                    : 'User Profile'
                  }
                </h1>
                <p className="text-sm text-gray-600">Profile, subscription, and account settings</p>
              </div>
            </div>
          </div>
        </div>

        {/* Unified Settings Box: Options on Left, Content on Right */}
        <div className="relative rounded-[24px] overflow-hidden min-h-[600px] border border-gray-300 shadow-sm">
          {/* Shiny effect overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

          <div className="relative z-10 flex h-full">
            {/* Left Column: Options List */}
            <div className={`${openPanel ? 'w-1/3 border-r border-gray-200' : 'w-full'} p-6 transition-all duration-300`}>
              <h2 className="text-2xl font-medium text-gray-700 tracking-tight mb-3">Settings</h2>

              <div className="space-y-1">
                {/* User Details Option */}
                <button
                  onClick={() => setOpenPanel('userDetails')}
                  className={`w-full flex items-center justify-between p-4 rounded-lg transition-colors group ${openPanel === 'userDetails' ? 'bg-purple-50 border border-purple-200' : 'hover:bg-gray-50'
                    }`}
                >
                  <div className="flex items-start gap-3">
                    <UserIcon className={`mt-0.5 w-5 h-5 ${openPanel === 'userDetails' ? 'text-purple-600' : 'text-gray-500'}`} />
                    <div className="text-left">
                      <div className={`font-semibold ${openPanel === 'userDetails' ? 'text-purple-900' : 'text-gray-900'}`}>User Details</div>
                      <div className="text-sm text-gray-500">Manage your personal information</div>
                    </div>
                  </div>
                  <svg className="w-5 h-5 text-gray-400 group-hover:text-gray-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>

                {/* Unit KYC Details Option */}
                <button
                  onClick={() => setOpenPanel('kyc')}
                  className={`w-full flex items-center justify-between p-4 rounded-lg transition-colors group ${openPanel === 'kyc' ? 'bg-blue-50 border border-blue-200' : 'hover:bg-gray-50'
                    }`}
                >
                  <div className="flex items-start gap-3">
                    <Shield className={`mt-0.5 w-5 h-5 ${openPanel === 'kyc' ? 'text-blue-600' : 'text-gray-500'}`} />
                    <div className="text-left">
                      <div className={`font-semibold ${openPanel === 'kyc' ? 'text-blue-900' : 'text-gray-900'}`}>Unit KYC Details</div>
                      <div className="text-sm text-gray-500">Verification and compliance</div>
                    </div>
                  </div>
                  <svg className="w-5 h-5 text-gray-400 group-hover:text-gray-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>

                {/* Bank Connections Option */}
                <button
                  onClick={() => setOpenPanel('bank')}
                  className={`w-full flex items-center justify-between p-4 rounded-lg transition-colors group ${openPanel === 'bank' ? 'bg-green-50 border border-green-200' : 'hover:bg-gray-50'
                    }`}
                >
                  <div className="flex items-start gap-3">
                    <CreditCard className={`mt-0.5 w-5 h-5 ${openPanel === 'bank' ? 'text-green-600' : 'text-gray-500'}`} />
                    <div className="text-left">
                      <div className={`font-semibold ${openPanel === 'bank' ? 'text-green-900' : 'text-gray-900'}`}>Bank Connections</div>
                      <div className="text-sm text-gray-500">Manage connected accounts</div>
                    </div>
                  </div>
                  <svg className="w-5 h-5 text-gray-400 group-hover:text-gray-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>

                {/* Recent Activity Option */}
                <button
                  onClick={() => setOpenPanel('activity')}
                  className={`w-full flex items-center justify-between p-4 rounded-lg transition-colors group ${openPanel === 'activity' ? 'bg-orange-50 border border-orange-200' : 'hover:bg-gray-50'
                    }`}
                >
                  <div className="flex items-start gap-3">
                    <Clock className={`mt-0.5 w-5 h-5 ${openPanel === 'activity' ? 'text-orange-500' : 'text-gray-500'}`} />
                    <div className="text-left">
                      <div className={`font-semibold ${openPanel === 'activity' ? 'text-orange-900' : 'text-gray-900'}`}>Recent Activity</div>
                      <div className="text-sm text-gray-500">View your account activity</div>
                    </div>
                  </div>
                  <svg className="w-5 h-5 text-gray-400 group-hover:text-gray-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>

                {/* Security Option */}
                <button
                  onClick={() => setOpenPanel('security')}
                  className={`w-full flex items-center justify-between p-4 rounded-lg transition-colors group ${openPanel === 'security' ? 'bg-red-50 border border-red-200' : 'hover:bg-gray-50'
                    }`}
                >
                  <div className="flex items-start gap-3">
                    <Shield className={`mt-0.5 w-5 h-5 ${openPanel === 'security' ? 'text-red-600' : 'text-gray-500'}`} />
                    <div className="text-left">
                      <div className={`font-semibold ${openPanel === 'security' ? 'text-red-900' : 'text-gray-900'}`}>Security</div>
                      <div className="text-sm text-gray-500">Password, 2FA, and account security</div>
                    </div>
                  </div>
                  <svg className="w-5 h-5 text-gray-400 group-hover:text-gray-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>

                {/* Account Option */}
                <button
                  onClick={() => setOpenPanel('account')}
                  className={`w-full flex items-center justify-between p-4 rounded-lg transition-colors group ${openPanel === 'account' ? 'bg-gray-100 border border-gray-300' : 'hover:bg-gray-50'
                    }`}
                >
                  <div className="flex items-start gap-3">
                    <Settings className={`mt-0.5 w-5 h-5 ${openPanel === 'account' ? 'text-gray-700' : 'text-gray-500'}`} />
                    <div className="text-left">
                      <div className={`font-semibold ${openPanel === 'account' ? 'text-gray-900' : 'text-gray-900'}`}>Account</div>
                      <div className="text-sm text-gray-500">Manage session and sign out</div>
                    </div>
                  </div>
                  <svg className="w-5 h-5 text-gray-400 group-hover:text-gray-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Right Column: Content Panel */}
            {openPanel && (
              <>
                {/* Divider/Slash */}
                <div className="w-px bg-gray-200"></div>
                <div className="flex-1 h-full flex flex-col">
                  <div className="border-b border-gray-200 p-6 flex items-center justify-between">
                    <h2 className="text-gray-600 text-xl font-medium">
                      {openPanel === 'userDetails' && 'User Details'}
                      {openPanel === 'kyc' && 'Unit KYC Details'}
                      {openPanel === 'bank' && 'Bank Connections'}
                      {openPanel === 'activity' && 'Recent Activity'}
                      {openPanel === 'security' && 'Security'}
                      {openPanel === 'account' && 'Account'}
                    </h2>
                    {openPanel === 'bank' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setIsInstitutionSearchOpen(true)}
                        className="flex items-center gap-2 text-blue-600 border-blue-200 hover:bg-blue-50"
                      >
                        <Search className="w-4 h-4" />
                        Search Banks
                      </Button>
                    )}
                    {openPanel === 'userDetails' && (
                      <div>
                        {!isEditingProfile ? (
                          <button
                            onClick={handleProfileEdit}
                            className="flex items-center gap-2 text-purple-600 hover:text-purple-700 transition-colors"
                          >
                            <Edit className="w-4 h-4" />
                            Edit Details
                          </button>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={handleProfileSave}
                              disabled={isSavingProfile}
                              className="flex items-center gap-2 bg-purple-600 text-white px-3 py-1.5 rounded-lg hover:bg-purple-700 disabled:opacity-50 transition-colors"
                            >
                              {isSavingProfile ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Save className="w-4 h-4" />
                              )}
                              {isSavingProfile ? 'Saving...' : 'Save'}
                            </button>
                            <button
                              onClick={() => {
                                setProfileData(originalProfileData);
                                setIsEditingProfile(false);
                              }}
                              className="flex items-center gap-2 text-gray-600 hover:text-gray-700 transition-colors"
                            >
                              <X className="w-4 h-4" />
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 overflow-y-auto p-6">
                    {openPanel === 'userDetails' && (
                      <div className="space-y-6">

                        <div
                          className="rounded-[24px] relative overflow-hidden p-6"
                          style={{
                            backgroundColor: 'rgba(255, 255, 255, 0.5)',
                            backdropFilter: 'blur(10px)',
                            WebkitBackdropFilter: 'blur(10px)',
                            border: '1px solid rgba(255, 255, 255, 0.3)',
                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                          }}
                        >
                          <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
                          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
                          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />
                          <div className="relative z-10">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                              {/* Financial Information */}
                              <div className="space-y-4 min-w-0">
                                <h3 className="text-sm font-semibold text-gray-700 border-b border-gray-200 pb-2">Financial Information</h3>

                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-2">Pay Frequency</label>
                                  {isEditingProfile ? (
                                    <div className="relative">
                                      <button
                                        type="button"
                                        onClick={() => setPayFrequencyOpen(!payFrequencyOpen)}
                                        className="relative flex h-10 w-full items-center justify-between rounded-md border border-gray-300 bg-white px-3 pr-8 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                                      >
                                        <span className="text-gray-900">
                                          {profileData.payFrequency === 'bi-weekly' ? 'Bi-Weekly (1st & 15th)' :
                                            profileData.payFrequency === 'weekly' ? 'Weekly' :
                                              profileData.payFrequency === 'monthly' ? 'Monthly' :
                                                profileData.payFrequency === 'bi-monthly' ? 'Bi-Monthly' : 'Bi-Weekly (1st & 15th)'}
                                        </span>
                                        <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-gray-500">
                                          <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                                            <path d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z" />
                                          </svg>
                                        </span>
                                      </button>

                                      <div className={`absolute top-full left-0 right-0 mt-1 z-50 rounded-lg border border-gray-200 bg-white/95 backdrop-blur-sm shadow-lg ring-1 ring-black/5 ${payFrequencyOpen ? 'block' : 'hidden'}`}>
                                        <div className="p-2">
                                          {[
                                            { value: 'weekly', label: 'Weekly' },
                                            { value: 'bi-weekly', label: 'Bi-Weekly (1st & 15th)' },
                                            { value: 'monthly', label: 'Monthly' },
                                            { value: 'bi-monthly', label: 'Bi-Monthly' }
                                          ].map((option) => (
                                            <button
                                              key={option.value}
                                              type="button"
                                              onClick={() => {
                                                setProfileData(prev => ({ ...prev, payFrequency: option.value }));
                                                setPayFrequencyOpen(false);
                                              }}
                                              className="w-full h-8 rounded text-sm hover:bg-gray-100 text-left px-3 text-gray-700"
                                            >
                                              {option.label}
                                            </button>
                                          ))}
                                        </div>
                                      </div>
                                    </div>
                                  ) : (
                                    <p className="text-gray-900 capitalize">
                                      {profileData.payFrequency === 'bi-weekly' ? 'Bi-Weekly (1st & 15th)' : profileData.payFrequency || 'Bi-weekly'}
                                    </p>
                                  )}
                                </div>

                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Payday Dates</label>
                                  {isEditingProfile ? (
                                    <input
                                      type="text"
                                      value={Array.isArray(profileData.paydayDates) ? profileData.paydayDates.join(', ') : '1, 15'}
                                      onChange={(e) => {
                                        const dates = e.target.value.split(',').map(d => parseInt(d.trim())).filter(d => !isNaN(d) && d >= 1 && d <= 31);
                                        setProfileData(prev => ({ ...prev, paydayDates: dates }));
                                      }}
                                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                      placeholder="e.g., 1, 15"
                                    />
                                  ) : (
                                    <p className="text-gray-900">
                                      {Array.isArray(profileData.paydayDates) && profileData.paydayDates.length > 0
                                        ? profileData.paydayDates.map(d => `${d}${d === 1 ? 'st' : d === 2 ? 'nd' : d === 3 ? 'rd' : 'th'}`).join(', ')
                                        : '1st, 15th'}
                                    </p>
                                  )}
                                </div>

                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Savings Target</label>
                                  {isEditingProfile ? (
                                    <input
                                      type="number"
                                      value={profileData.savingsTarget}
                                      onChange={(e) => setProfileData(prev => ({ ...prev, savingsTarget: e.target.value }))}
                                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                      placeholder="Enter savings target"
                                    />
                                  ) : (
                                    <p className="text-gray-900">{profileData.savingsTarget ? `$${profileData.savingsTarget}` : 'Not set'}</p>
                                  )}
                                </div>

                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-2">Risk Tolerance</label>
                                  {isEditingProfile ? (
                                    <div className="relative">
                                      <button
                                        type="button"
                                        onClick={() => setRiskToleranceOpen(!riskToleranceOpen)}
                                        className="relative flex h-10 w-full items-center justify-between rounded-md border border-gray-300 bg-white px-3 pr-8 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                                      >
                                        <span className="text-gray-900">
                                          {profileData.riskTolerance === 'low' ? 'Conservative' :
                                            profileData.riskTolerance === 'medium' ? 'Moderate' :
                                              profileData.riskTolerance === 'high' ? 'Aggressive' :
                                                profileData.riskTolerance === 'aggressive' ? 'Aggressive' :
                                                  profileData.riskTolerance === 'conservative' ? 'Conservative' :
                                                    profileData.riskTolerance === 'moderate' ? 'Moderate' : 'Conservative'}
                                        </span>
                                        <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-gray-500">
                                          <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                                            <path d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z" />
                                          </svg>
                                        </span>
                                      </button>

                                      <div className={`absolute top-full left-0 right-0 mt-1 z-50 rounded-lg border border-gray-200 bg-white/95 backdrop-blur-sm shadow-lg ring-1 ring-black/5 ${riskToleranceOpen ? 'block' : 'hidden'}`}>
                                        <div className="p-2">
                                          {[
                                            { value: 'low', label: 'Conservative' },
                                            { value: 'medium', label: 'Moderate' },
                                            { value: 'high', label: 'Aggressive' }
                                          ].map((option) => (
                                            <button
                                              key={option.value}
                                              type="button"
                                              onClick={() => {
                                                setProfileData(prev => ({ ...prev, riskTolerance: option.value }));
                                                setRiskToleranceOpen(false);
                                              }}
                                              className="w-full h-8 rounded text-sm hover:bg-gray-100 text-left px-3 text-gray-700"
                                            >
                                              {option.label}
                                            </button>
                                          ))}
                                        </div>
                                      </div>
                                    </div>
                                  ) : (
                                    <p className="text-gray-900">
                                      {profileData.riskTolerance === 'low' ? 'Conservative' :
                                        profileData.riskTolerance === 'medium' ? 'Moderate' :
                                          profileData.riskTolerance === 'high' ? 'Aggressive' :
                                            profileData.riskTolerance === 'aggressive' ? 'Aggressive' :
                                              profileData.riskTolerance === 'conservative' ? 'Conservative' :
                                                profileData.riskTolerance === 'moderate' ? 'Moderate' : 'Not set'}
                                    </p>
                                  )}
                                </div>

                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Financial Goals</label>
                                  {isEditingProfile ? (
                                    <div className="space-y-2">
                                      {[
                                        { value: 'vacation', label: 'Vacation' },
                                        { value: 'house', label: 'House' },
                                        { value: 'retirement', label: 'Retirement' },
                                        { value: 'education', label: 'Education' },
                                        { value: 'emergency', label: 'Emergency Fund' },
                                        { value: 'investment', label: 'Investment' },
                                        { value: 'debt_payoff', label: 'Debt Payoff' },
                                        { value: 'emergency_fund', label: 'Emergency Fund' }
                                      ].map(({ value, label }) => (
                                        <label key={value} className="flex items-center gap-2">
                                          <input
                                            type="checkbox"
                                            checked={profileData.financialGoals.includes(value)}
                                            onChange={(e) => {
                                              if (e.target.checked) {
                                                setProfileData(prev => ({
                                                  ...prev,
                                                  financialGoals: [...prev.financialGoals, value]
                                                }));
                                              } else {
                                                setProfileData(prev => ({
                                                  ...prev,
                                                  financialGoals: prev.financialGoals.filter(g => g !== value)
                                                }));
                                              }
                                            }}
                                            className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                                          />
                                          <span className="text-sm text-gray-700">{label}</span>
                                        </label>
                                      ))}
                                    </div>
                                  ) : (
                                    <p className="text-gray-900">
                                      {profileData.financialGoals && profileData.financialGoals.length > 0
                                        ? profileData.financialGoals.map(goal => {
                                          // Map JSON values to readable text
                                          const goalMap = {
                                            'vacation': 'Vacation',
                                            'house': 'House',
                                            'retirement': 'Retirement',
                                            'education': 'Education',
                                            'emergency': 'Emergency Fund',
                                            'investment': 'Investment',
                                            'debt_payoff': 'Debt Payoff',
                                            'emergency_fund': 'Emergency Fund'
                                          };

                                          // If not in map, format it: replace underscores with spaces and capitalize
                                          if (goalMap[goal]) {
                                            return goalMap[goal];
                                          }

                                          // Fallback: format the goal name
                                          return goal
                                            .split('_')
                                            .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
                                            .join(' ');
                                        }).join(', ')
                                        : 'No goals set'
                                      }
                                    </p>
                                  )}
                                </div>
                              </div>

                              {/* Personal Information */}
                              <div className="space-y-4 min-w-0">
                                <h3 className="text-sm font-semibold text-gray-700 border-b border-gray-200 pb-2">Personal Information</h3>

                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                                  {isEditingProfile ? (
                                    <input
                                      type="text"
                                      value={profileData.firstName}
                                      onChange={(e) => setProfileData(prev => ({ ...prev, firstName: e.target.value }))}
                                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                      placeholder="Enter first name"
                                    />
                                  ) : (
                                    <p className="text-gray-900">{profileData.firstName || 'Not set'}</p>
                                  )}
                                </div>

                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                                  {isEditingProfile ? (
                                    <input
                                      type="text"
                                      value={profileData.lastName}
                                      onChange={(e) => setProfileData(prev => ({ ...prev, lastName: e.target.value }))}
                                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                      placeholder="Enter last name"
                                    />
                                  ) : (
                                    <p className="text-gray-900">{profileData.lastName || 'Not set'}</p>
                                  )}
                                </div>

                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                                  <p className="text-gray-900">{profileData.email || user?.email || 'Not set'}</p>
                                </div>

                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                                  {isEditingProfile ? (
                                    <input
                                      type="tel"
                                      value={profileData.phone}
                                      onChange={(e) => setProfileData(prev => ({ ...prev, phone: e.target.value }))}
                                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                      placeholder="Enter phone number"
                                    />
                                  ) : (
                                    <p className="text-gray-900">{profileData.phone || 'Not set'}</p>
                                  )}
                                </div>

                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
                                  {isEditingProfile ? (
                                    <DatePicker
                                      value={profileData.dateOfBirth}
                                      onChange={(val) => setProfileData(prev => ({ ...prev, dateOfBirth: val }))}
                                      placeholder="Select date of birth"
                                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                    />
                                  ) : (
                                    <p className="text-gray-900">
                                      {(() => {
                                        const dob = profileData.dateOfBirth;
                                        if (!dob || dob === '' || dob.trim() === '') {
                                          return 'Not set';
                                        }
                                        try {
                                          let date;
                                          if (typeof dob === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dob)) {
                                            const [year, month, day] = dob.split('-').map(Number);
                                            date = new Date(year, month - 1, day);
                                          } else {
                                            date = new Date(dob);
                                          }
                                          if (date && !isNaN(date.getTime())) {
                                            return date.toLocaleDateString('en-US', {
                                              year: 'numeric',
                                              month: 'long',
                                              day: 'numeric'
                                            });
                                          }
                                        } catch (e) {
                                          return dob;
                                        }
                                        return dob;
                                      })()}
                                    </p>
                                  )}
                                </div>

                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                                  {isEditingProfile ? (
                                    <div className="space-y-2">
                                      <input
                                        type="text"
                                        value={profileData.address.street}
                                        onChange={(e) => setProfileData(prev => ({
                                          ...prev,
                                          address: { ...prev.address, street: e.target.value }
                                        }))}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                        placeholder="Street address"
                                      />
                                      <div className="grid grid-cols-2 gap-2">
                                        <input
                                          type="text"
                                          value={profileData.address.city}
                                          onChange={(e) => setProfileData(prev => ({
                                            ...prev,
                                            address: { ...prev.address, city: e.target.value }
                                          }))}
                                          className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                          placeholder="City"
                                        />
                                        <ModernDropdown
                                          value={profileData.address.state}
                                          onChange={(value) => setProfileData(prev => ({
                                            ...prev,
                                            address: { ...prev.address, state: value }
                                          }))}
                                          options={stateOptions}
                                          placeholder="Select state"
                                          triggerClassName="w-full"
                                        />
                                      </div>
                                      <div className="grid grid-cols-2 gap-2">
                                        <input
                                          type="text"
                                          value={profileData.address.zipCode}
                                          onChange={(e) => {
                                            let value = e.target.value.replace(/[^\d-]/g, '');
                                            const parts = value.split('-');
                                            if (parts.length > 2) {
                                              value = parts[0] + '-' + parts.slice(1).join('');
                                            }
                                            if (parts.length === 2) {
                                              value = parts[0].substring(0, 5) + '-' + parts[1].substring(0, 4);
                                            } else if (value.length > 5 && !value.includes('-')) {
                                              value = value.substring(0, 5) + '-' + value.substring(5, 9);
                                            }
                                            setProfileData(prev => ({
                                              ...prev,
                                              address: { ...prev.address, zipCode: value }
                                            }));
                                          }}
                                          className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                          placeholder="07040 or 07040-9998"
                                          maxLength="10"
                                          pattern="[0-9]{5}(-[0-9]{4})?"
                                        />
                                        <input
                                          type="text"
                                          value={profileData.address.country || 'US'}
                                          className="px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                          placeholder="US"
                                          readOnly
                                        />
                                      </div>
                                      <p className="text-xs text-yellow-700 bg-yellow-50 border border-yellow-200 rounded-md px-3 py-2">
                                        Unit-powered features are limited to US residents. Your address must be located in the United States.
                                      </p>
                                    </div>
                                  ) : (
                                    <p className="text-gray-900">
                                      {profileData.address && (profileData.address.street || profileData.address.city || profileData.address.state)
                                        ? [profileData.address.street, profileData.address.city, profileData.address.state, profileData.address.zipCode, profileData.address.country]
                                          .filter(Boolean).join(', ')
                                        : 'Not set'
                                      }
                                    </p>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Financial Strategy */}
                            <div className="space-y-4 min-w-0">
                              <h3 className="text-sm font-semibold text-gray-700 border-b border-gray-200 pb-2">Financial Strategy</h3>

                              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-2">Savings Strategy</label>
                                  {isEditingProfile ? (
                                    <div className="relative">
                                      <button
                                        type="button"
                                        onClick={() => setSavingsStrategyOpen(!savingsStrategyOpen)}
                                        className="relative flex h-10 w-full items-center justify-between rounded-md border border-gray-300 bg-white px-3 pr-8 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                                      >
                                        <span className="text-gray-900">{profileData.savingsStrategy || '50/30/20'}</span>
                                        <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-gray-500">
                                          <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                                            <path d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z" />
                                          </svg>
                                        </span>
                                      </button>

                                      <div className={`absolute top-full left-0 right-0 mt-1 z-50 rounded-lg border border-gray-200 bg-white/95 backdrop-blur-sm shadow-lg ring-1 ring-black/5 ${savingsStrategyOpen ? 'block' : 'hidden'}`}>
                                        <div className="p-2">
                                          {['50/30/20', 'Zero-Based', 'Pay-Yourself-First', 'Custom'].map((option) => (
                                            <button
                                              key={option}
                                              type="button"
                                              onClick={() => {
                                                setProfileData(prev => ({ ...prev, savingsStrategy: option }));
                                                setSavingsStrategyOpen(false);
                                              }}
                                              className="w-full h-8 rounded text-sm hover:bg-gray-100 text-left px-3 text-gray-700"
                                            >
                                              {option}
                                            </button>
                                          ))}
                                        </div>
                                      </div>
                                    </div>
                                  ) : (
                                    <p className="text-gray-900">{profileData.savingsStrategy || '50/30/20'}</p>
                                  )}
                                </div>

                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-2">Budgeting Method</label>
                                  {isEditingProfile ? (
                                    <div className="relative">
                                      <button
                                        type="button"
                                        onClick={() => setBudgetingMethodOpen(!budgetingMethodOpen)}
                                        className="relative flex h-10 w-full items-center justify-between rounded-md border border-gray-300 bg-white px-3 pr-8 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                                      >
                                        <span className="text-gray-900">
                                          {profileData.budgetingMethod === 'ai-powered' ? 'AI-Powered' :
                                            profileData.budgetingMethod === 'percentage' ? '50/30/20 Rule' :
                                              profileData.budgetingMethod === 'zero-based' ? 'Zero-Based' : 'Manual'}
                                        </span>
                                        <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-gray-500">
                                          <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                                            <path d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z" />
                                          </svg>
                                        </span>
                                      </button>

                                      <div className={`absolute top-full left-0 right-0 mt-1 z-50 rounded-lg border border-gray-200 bg-white/95 backdrop-blur-sm shadow-lg ring-1 ring-black/5 ${budgetingMethodOpen ? 'block' : 'hidden'}`}>
                                        <div className="p-2">
                                          {[
                                            { id: 'ai-powered', label: 'AI-Powered' },
                                            { id: 'percentage', label: '50/30/20 Rule' },
                                            { id: 'zero-based', label: 'Zero-Based' },
                                            { id: 'manual', label: 'Manual' }
                                          ].map((option) => (
                                            <button
                                              key={option.id}
                                              type="button"
                                              onClick={() => {
                                                setProfileData(prev => ({ ...prev, budgetingMethod: option.id }));
                                                setBudgetingMethodOpen(false);
                                              }}
                                              className="w-full h-8 rounded text-sm hover:bg-gray-100 text-left px-3 text-gray-700"
                                            >
                                              {option.label}
                                            </button>
                                          ))}
                                        </div>
                                      </div>
                                    </div>
                                  ) : (
                                    <p className="text-gray-900">
                                      {profileData.budgetingMethod === 'ai-powered' ? 'AI-Powered' :
                                        profileData.budgetingMethod === 'percentage' ? '50/30/20 Rule' :
                                          profileData.budgetingMethod === 'zero-based' ? 'Zero-Based' : 'Manual'}
                                    </p>
                                  )}
                                </div>

                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-2">AI Optimization</label>
                                  {isEditingProfile ? (
                                    <div className="flex items-center gap-4">
                                      <button
                                        type="button"
                                        onClick={() => setProfileData(prev => ({ ...prev, budgetPreference: 'ai-powered' }))}
                                        className={`px-3 py-1 text-xs rounded-full border transition-all ${profileData.budgetPreference === 'ai-powered' ? 'bg-purple-100 border-purple-300 text-purple-700 font-semibold' : 'bg-gray-50 border-gray-200 text-gray-600'}`}
                                      >
                                        AI-Powered
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setProfileData(prev => ({ ...prev, budgetPreference: 'manual' }))}
                                        className={`px-3 py-1 text-xs rounded-full border transition-all ${profileData.budgetPreference === 'manual' ? 'bg-gray-100 border-gray-300 text-gray-700 font-semibold' : 'bg-gray-50 border-gray-200 text-gray-600'}`}
                                      >
                                        Manual
                                      </button>
                                    </div>
                                  ) : (
                                    <p className="text-gray-900 capitalize">{profileData.budgetPreference || 'AI-Powered'}</p>
                                  )}
                                </div>
                              </div>

                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Target Allocations (%)</label>
                                {isEditingProfile ? (
                                  <div className="space-y-3 pt-1">
                                    {Object.entries(profileData.defaultAllocations || {}).map(([key, data]) => (
                                      <div key={key} className="flex items-center gap-4">
                                        <div className="w-24 text-sm text-gray-600 capitalize">{key}</div>
                                        <div className="flex-1 flex items-center gap-2">
                                          <input
                                            type="number"
                                            value={data.percent}
                                            onChange={(e) => {
                                              const val = e.target.value;
                                              setProfileData(prev => ({
                                                ...prev,
                                                defaultAllocations: {
                                                  ...prev.defaultAllocations,
                                                  [key]: { ...data, percent: val }
                                                }
                                              }));
                                            }}
                                            className="w-16 h-8 px-2 border border-gray-300 rounded text-sm"
                                            min="0"
                                            max="100"
                                          />
                                          <span className="text-sm text-gray-500">%</span>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <div className="grid grid-cols-3 gap-3 mt-2">
                                    {Object.entries(profileData.defaultAllocations || {}).map(([key, data]) => (
                                      <div
                                        key={key}
                                        className={`p-3 rounded-lg cursor-pointer transition-all duration-300 ease-in-out hover:scale-105 hover:shadow-lg ${key === 'bills'
                                          ? 'bg-rose-50 hover:bg-rose-100'
                                          : key === 'savings'
                                            ? 'bg-emerald-50 hover:bg-emerald-100'
                                            : 'bg-indigo-50 hover:bg-indigo-100'
                                          }`}
                                      >
                                        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">{key}</p>
                                        <p className={`text-xl font-black transition-colors duration-300 ${key === 'bills'
                                          ? 'text-rose-600 group-hover:text-rose-700'
                                          : key === 'savings'
                                            ? 'text-emerald-500 group-hover:text-emerald-600'
                                            : 'text-indigo-600 group-hover:text-indigo-700'
                                          }`}>
                                          {data.percent}%
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                    {openPanel === 'kyc' && (
                      <div className="space-y-6">
                        {!isAuthenticated ? (
                          <div className="text-center py-6">
                            <p className="text-gray-600">Please log in to view KYC details</p>
                          </div>
                        ) : (
                          <>
                            {(!kycStatus?.isComplete) && (
                              <div className="mb-4">
                                <Button
                                  size="sm"
                                  onClick={handleOpenKycForm}
                                  className="bg-gradient-to-r from-purple-600 to-purple-800 text-white hover:from-purple-700 hover:to-purple-900"
                                >
                                  Complete KYC
                                </Button>
                              </div>
                            )}

                            {!kycStatus && !kycStatusLoading && (
                              <div className="p-4 bg-purple-50 border border-purple-100 rounded-lg mb-6 text-sm text-purple-700">
                                Provide the required details to start your Unit KYC verification.
                              </div>
                            )}

                            {(user?.unitKYC || user?.ssn || user?.occupation || user?.annualIncome || user?.sourceOfIncome) && (
                              <div className="space-y-4 mb-6">
                                <h3 className="text-sm font-semibold text-gray-700 border-b border-gray-200 pb-2">KYC Information</h3>

                                {user?.occupation && (
                                  <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Occupation</label>
                                    <p className="text-gray-900">{user.occupation.replace(/([A-Z])/g, ' $1').trim()}</p>
                                  </div>
                                )}

                                {user?.annualIncome && (
                                  <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Annual Income</label>
                                    <p className="text-gray-900">{user.annualIncome.replace(/([A-Z])/g, ' $1').trim()}</p>
                                  </div>
                                )}

                                {user?.sourceOfIncome && (
                                  <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Source of Income</label>
                                    <p className="text-gray-900">{user.sourceOfIncome.replace(/([A-Z])/g, ' $1').trim()}</p>
                                  </div>
                                )}

                                {user?.ssn && (
                                  <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">SSN</label>
                                    <p className="text-gray-900">•••-••-{user.ssn.slice(-4)}</p>
                                  </div>
                                )}

                                {user?.passport && (
                                  <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Passport</label>
                                    <p className="text-gray-900">•••••••{user.passport.slice(-4)}</p>
                                  </div>
                                )}

                                {user?.unitKYC?.address && (
                                  <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">KYC Address</label>
                                    <p className="text-gray-900">
                                      {[
                                        user.unitKYC.address.street,
                                        user.unitKYC.address.city,
                                        user.unitKYC.address.state,
                                        user.unitKYC.address.postalCode,
                                        user.unitKYC.address.country
                                      ].filter(Boolean).join(', ')}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}

                            {kycStatus && (
                              <div className="space-y-6">
                                <h3 className="text-sm font-semibold text-gray-700 border-b border-gray-200 pb-2">KYC Status</h3>

                                <div className="space-y-4">
                                  {/* KYC Completion Status */}
                                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                    <div>
                                      <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                                      <p className={`text-sm font-semibold ${kycStatus.isComplete ? 'text-green-600' : 'text-yellow-600'}`}>
                                        {kycStatus.isComplete ? '✓ Complete' : '⚠ Incomplete'}
                                      </p>
                                    </div>
                                    {kycStatus.kycCompleted && kycStatus.completedAt && (
                                      <div className="text-right">
                                        <p className="text-xs text-gray-500">Completed</p>
                                        <p className="text-xs text-gray-600">
                                          {new Date(kycStatus.completedAt).toLocaleDateString()}
                                        </p>
                                      </div>
                                    )}
                                  </div>

                                  {/* Unit Customer Status */}
                                  {kycStatus.hasUnitCustomer !== undefined && (
                                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                      <label className="block text-sm font-medium text-gray-700 mb-1">Unit Customer</label>
                                      <p className="text-gray-900">
                                        {kycStatus.hasUnitCustomer ? (
                                          <span className="text-green-600 font-semibold">✓ Linked</span>
                                        ) : (
                                          <span className="text-gray-500">Not linked</span>
                                        )}
                                      </p>
                                      {kycStatus.unitCustomerId && (
                                        <p className="text-xs text-gray-600 mt-1 font-mono">ID: {kycStatus.unitCustomerId}</p>
                                      )}
                                      {kycStatus.unitCustomer && typeof kycStatus.unitCustomer === 'object' && (
                                        <div className="mt-2 space-y-1 text-xs text-gray-700">
                                          {kycStatus.unitCustomer.type && (
                                            <p>Type: <span className="font-medium">{kycStatus.unitCustomer.type}</span></p>
                                          )}
                                          {kycStatus.unitCustomer.status && (
                                            <p>Status: <span className="font-medium">{kycStatus.unitCustomer.status}</span></p>
                                          )}
                                          {kycStatus.unitCustomer.createdAt && (
                                            <p>Created: <span className="font-medium">{new Date(kycStatus.unitCustomer.createdAt).toLocaleDateString()}</span></p>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  {/* Unit Account Information */}
                                  {(kycStatus.unitAccount || kycStatus.unitAccounts || kycStatus.hasUnitAccount) && (
                                    <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
                                      <div className="flex items-center justify-between mb-3">
                                        <h4 className="text-sm font-semibold text-emerald-900">Unit Bank Account</h4>
                                      </div>
                                      {Array.isArray(kycStatus.unitAccounts) && kycStatus.unitAccounts.length > 0 ? (
                                        <div className="space-y-3">
                                          {kycStatus.unitAccounts.map((account, idx) => (
                                            <div key={idx} className="bg-white p-3 rounded-lg border border-emerald-200">
                                              {account.id && (
                                                <p className="text-xs text-gray-600 mb-1">Account ID: <span className="font-mono font-medium">{account.id}</span></p>
                                              )}
                                              {account.accountNumber && (
                                                <p className="text-xs text-gray-600 mb-1">Account Number: <span className="font-mono font-medium">{account.accountNumber}</span></p>
                                              )}
                                              {account.routingNumber && (
                                                <p className="text-xs text-gray-600 mb-1">Routing Number: <span className="font-mono font-medium">{account.routingNumber}</span></p>
                                              )}
                                              {account.balance !== undefined && (
                                                <p className="text-sm text-gray-900 font-semibold">Balance: ${(account.balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
                                              )}
                                              {account.availableBalance !== undefined && (
                                                <p className="text-xs text-gray-600">Available: ${(account.availableBalance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
                                              )}
                                              {account.status && (
                                                <p className="text-xs text-gray-600 mt-1">Status: <span className="font-medium capitalize">{account.status}</span></p>
                                              )}
                                              {account.type && (
                                                <p className="text-xs text-gray-600">Type: <span className="font-medium capitalize">{account.type}</span></p>
                                              )}
                                            </div>
                                          ))}
                                        </div>
                                      ) : kycStatus.unitAccount ? (
                                        <div className="bg-white p-3 rounded-lg border border-emerald-200">
                                          {kycStatus.unitAccount.id && (
                                            <p className="text-xs text-gray-600 mb-1">Account ID: <span className="font-mono font-medium">{kycStatus.unitAccount.id}</span></p>
                                          )}
                                          {kycStatus.unitAccount.accountNumber && (
                                            <p className="text-xs text-gray-600 mb-1">Account Number: <span className="font-mono font-medium">{kycStatus.unitAccount.accountNumber}</span></p>
                                          )}
                                          {kycStatus.unitAccount.routingNumber && (
                                            <p className="text-xs text-gray-600 mb-1">Routing Number: <span className="font-mono font-medium">{kycStatus.unitAccount.routingNumber}</span></p>
                                          )}
                                          {kycStatus.unitAccount.balance !== undefined && (
                                            <p className="text-sm text-gray-900 font-semibold">Balance: ${(kycStatus.unitAccount.balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
                                          )}
                                          {kycStatus.unitAccount.availableBalance !== undefined && (
                                            <p className="text-xs text-gray-600">Available: ${(kycStatus.unitAccount.availableBalance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
                                          )}
                                          {kycStatus.unitAccount.status && (
                                            <p className="text-xs text-gray-600 mt-1">Status: <span className="font-medium capitalize">{kycStatus.unitAccount.status}</span></p>
                                          )}
                                          {kycStatus.unitAccount.type && (
                                            <p className="text-xs text-gray-600">Type: <span className="font-medium capitalize">{kycStatus.unitAccount.type}</span></p>
                                          )}
                                        </div>
                                      ) : kycStatus.hasUnitAccount && (
                                        <div className="bg-white p-3 rounded-lg border border-emerald-200">
                                          {kycStatus.unitAccountId && (
                                            <p className="text-xs text-gray-600 mb-1">Account ID: <span className="font-mono font-medium">{kycStatus.unitAccountId}</span></p>
                                          )}
                                          {kycStatus.unitBalance !== undefined && (
                                            <p className="text-sm text-gray-900 font-semibold">Balance: ${(kycStatus.unitBalance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
                                          )}
                                          {kycStatus.unitAvailable !== undefined && (
                                            <p className="text-xs text-gray-600">Available: ${(kycStatus.unitAvailable || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  {/* Profile Verification Details */}
                                  {kycStatus.profile && (
                                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
                                      <label className="block text-sm font-medium text-gray-700 mb-2">Profile Verification</label>
                                      <div className="grid grid-cols-2 gap-2">
                                        {kycStatus.profile.hasDateOfBirth !== undefined && (
                                          <div className="flex items-center gap-2 text-sm">
                                            {kycStatus.profile.hasDateOfBirth ? (
                                              <CheckCircle className="w-4 h-4 text-green-600" />
                                            ) : (
                                              <X className="w-4 h-4 text-red-500" />
                                            )}
                                            <span className={kycStatus.profile.hasDateOfBirth ? 'text-gray-900' : 'text-gray-500'}>
                                              Date of Birth
                                            </span>
                                          </div>
                                        )}
                                        {kycStatus.profile.hasPhone !== undefined && (
                                          <div className="flex items-center gap-2 text-sm">
                                            {kycStatus.profile.hasPhone ? (
                                              <CheckCircle className="w-4 h-4 text-green-600" />
                                            ) : (
                                              <X className="w-4 h-4 text-red-500" />
                                            )}
                                            <span className={kycStatus.profile.hasPhone ? 'text-gray-900' : 'text-gray-500'}>
                                              Phone
                                            </span>
                                          </div>
                                        )}
                                        {kycStatus.profile.hasSSN !== undefined && (
                                          <div className="flex items-center gap-2 text-sm">
                                            {kycStatus.profile.hasSSN ? (
                                              <CheckCircle className="w-4 h-4 text-green-600" />
                                            ) : (
                                              <X className="w-4 h-4 text-red-500" />
                                            )}
                                            <span className={kycStatus.profile.hasSSN ? 'text-gray-900' : 'text-gray-500'}>
                                              SSN {kycStatus.profile.ssnMasked && `(${kycStatus.profile.ssnMasked})`}
                                            </span>
                                          </div>
                                        )}
                                        {kycStatus.profile.hasPassport !== undefined && (
                                          <div className="flex items-center gap-2 text-sm">
                                            {kycStatus.profile.hasPassport ? (
                                              <CheckCircle className="w-4 h-4 text-green-600" />
                                            ) : (
                                              <X className="w-4 h-4 text-red-500" />
                                            )}
                                            <span className={kycStatus.profile.hasPassport ? 'text-gray-900' : 'text-gray-500'}>
                                              Passport
                                            </span>
                                          </div>
                                        )}
                                        {kycStatus.profile.hasOccupation !== undefined && (
                                          <div className="flex items-center gap-2 text-sm">
                                            {kycStatus.profile.hasOccupation ? (
                                              <CheckCircle className="w-4 h-4 text-green-600" />
                                            ) : (
                                              <X className="w-4 h-4 text-red-500" />
                                            )}
                                            <span className={kycStatus.profile.hasOccupation ? 'text-gray-900' : 'text-gray-500'}>
                                              Occupation
                                            </span>
                                          </div>
                                        )}
                                        {kycStatus.profile.hasAnnualIncome !== undefined && (
                                          <div className="flex items-center gap-2 text-sm">
                                            {kycStatus.profile.hasAnnualIncome ? (
                                              <CheckCircle className="w-4 h-4 text-green-600" />
                                            ) : (
                                              <X className="w-4 h-4 text-red-500" />
                                            )}
                                            <span className={kycStatus.profile.hasAnnualIncome ? 'text-gray-900' : 'text-gray-500'}>
                                              Annual Income
                                            </span>
                                          </div>
                                        )}
                                        {kycStatus.profile.hasSourceOfIncome !== undefined && (
                                          <div className="flex items-center gap-2 text-sm">
                                            {kycStatus.profile.hasSourceOfIncome ? (
                                              <CheckCircle className="w-4 h-4 text-green-600" />
                                            ) : (
                                              <X className="w-4 h-4 text-red-500" />
                                            )}
                                            <span className={kycStatus.profile.hasSourceOfIncome ? 'text-gray-900' : 'text-gray-500'}>
                                              Source of Income
                                            </span>
                                          </div>
                                        )}
                                        {kycStatus.profile.hasAddress !== undefined && (
                                          <div className="flex items-center gap-2 text-sm">
                                            {kycStatus.profile.hasAddress ? (
                                              <CheckCircle className="w-4 h-4 text-green-600" />
                                            ) : (
                                              <X className="w-4 h-4 text-red-500" />
                                            )}
                                            <span className={kycStatus.profile.hasAddress ? 'text-gray-900' : 'text-gray-500'}>
                                              Address
                                            </span>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  )}

                                  {/* Missing Fields */}
                                  {kycStatus.missingFields && kycStatus.missingFields.length > 0 && (
                                    <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                                      <label className="block text-sm font-medium text-gray-700 mb-2">Missing Fields</label>
                                      <div className="flex flex-wrap gap-2">
                                        {kycStatus.missingFields.map((field, index) => (
                                          <span key={index} className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded">
                                            {getFieldLabel(field)}
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  )}

                                  {/* Additional Unit Details */}
                                  {kycStatus.unitCustomer && typeof kycStatus.unitCustomer === 'object' && Object.keys(kycStatus.unitCustomer).length > 0 && (
                                    <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg">
                                      <label className="block text-sm font-medium text-gray-700 mb-2">Unit Customer Details</label>
                                      <div className="space-y-1 text-xs text-gray-700">
                                        {Object.entries(kycStatus.unitCustomer).map(([key, value]) => {
                                          if (key === 'id' || key === 'unitCustomerId') return null; // Already shown above
                                          if (value === null || value === undefined) return null;
                                          return (
                                            <div key={key} className="flex justify-between">
                                              <span className="font-medium capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}:</span>
                                              <span className="text-gray-900">
                                                {typeof value === 'boolean' ? (value ? 'Yes' : 'No') :
                                                  typeof value === 'object' ? JSON.stringify(value) :
                                                    String(value)}
                                              </span>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}

                            {kycStatusLoading && (
                              <div className="text-center py-6">
                                <Loader2 className="w-6 h-6 animate-spin text-gray-400 mx-auto" />
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    )}
                    {openPanel === 'bank' && (
                      <div className="space-y-6">
                        <p className="text-gray-600 mb-4">Connect your bank account securely via Plaid.</p>
                        <div className="space-y-4">
                          {/* Direct PlaidLink button - no modal confirmation needed */}
                          <PlaidLink
                            buttonText="Connect Bank Account"
                            className="w-full"
                            onSuccess={async (...args) => {
                              await handlePlaidSuccess(...args);
                              try { await refetchUserPlaid(); } catch { }
                              try { await refetchUserTransactions(); } catch { }
                              try { await refetchAllFinancialData(); } catch { }
                            }}
                            onError={(error) => {
                              handlePlaidError(error);
                            }}
                          />

                          {/* Connected Accounts Summary */}
                          <div className="mt-4">
                            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg mb-4">
                              <div className="text-sm text-gray-600">
                                {userPlaidLoading ? 'Loading accounts…' : `${userPlaidAccounts?.length || 0} bank account${(userPlaidAccounts?.length || 0) !== 1 ? 's' : ''} connected`}
                              </div>
                              <div className="text-sm font-semibold text-gray-900">
                                Total Balance: ${(userPlaidTotal || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                              </div>
                            </div>

                            {userPlaidError && (
                              <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                                <div className="text-sm text-red-600">Failed to load accounts: {userPlaidError}</div>
                              </div>
                            )}

                            {userPlaidAccounts && userPlaidAccounts.length > 0 ? (
                              <div className="space-y-3">
                                {userPlaidAccounts.map((account, idx) => (
                                  <div key={account.account_id || account.id || idx} className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow">
                                    <div className="flex items-start justify-between">
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-3 mb-2">
                                          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                                            <Building2 className="w-5 h-5 text-blue-600" />
                                          </div>
                                          <div className="min-w-0 flex-1">
                                            <div className="font-semibold text-gray-900 truncate">
                                              {account.institution_name || account.institution?.name || 'Bank'}
                                            </div>
                                            <div className="text-sm text-gray-600 truncate">
                                              {account.name || account.account_name || 'Account'}
                                            </div>
                                          </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4 mt-3">
                                          <div>
                                            <div className="text-xs text-gray-500 uppercase tracking-wide">Account Type</div>
                                            <div className="text-sm font-medium text-gray-900 capitalize">
                                              {account.type || 'Unknown'} {account.subtype ? `• ${account.subtype}` : ''}
                                            </div>
                                          </div>
                                          <div>
                                            <div className="text-xs text-gray-500 uppercase tracking-wide">Account Number</div>
                                            <div className="text-sm font-medium text-gray-900">
                                              {(() => {
                                                const isNumeric = (str) => str && /^\d+$/.test(str.toString());
                                                const extractLastFourDigits = (str) => {
                                                  if (!str) return null;
                                                  const digits = str.toString().match(/\d/g);
                                                  if (digits && digits.length >= 4) {
                                                    return digits.slice(-4).join('');
                                                  }
                                                  return null;
                                                };
                                                let lastFour = null;
                                                if (account.mask && isNumeric(account.mask)) {
                                                  lastFour = account.mask.toString().slice(-4);
                                                } else if (account.account_number) {
                                                  lastFour = extractLastFourDigits(account.account_number.toString());
                                                } else if (account.account_id) {
                                                  lastFour = extractLastFourDigits(account.account_id.toString());
                                                }
                                                if (lastFour) {
                                                  return `**** ${lastFour}`;
                                                }
                                                return '**** 0000';
                                              })()}
                                            </div>
                                          </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4 mt-3">
                                          <div>
                                            <div className="text-xs text-gray-500 uppercase tracking-wide">Current Balance</div>
                                            <div className="text-lg font-bold text-gray-900">
                                              ${(account.balances?.current || account.current_balance || account.balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                            </div>
                                          </div>
                                          <div>
                                            <div className="text-xs text-gray-500 uppercase tracking-wide">Available Balance</div>
                                            <div className="text-lg font-bold text-green-600">
                                              ${(account.balances?.available || account.available_balance || account.balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                            </div>
                                          </div>
                                        </div>

                                        {account.is_active !== undefined && (
                                          <div className="mt-3">
                                            <div className="text-xs text-gray-500 uppercase tracking-wide">Status</div>
                                            <div className="flex items-center gap-2">
                                              <div className={`w-2 h-2 rounded-full ${account.is_active ? 'bg-green-500' : 'bg-red-500'}`}></div>
                                              <span className="text-sm font-medium text-gray-900">
                                                {account.is_active ? 'Active' : 'Inactive'}
                                              </span>
                                            </div>
                                          </div>
                                        )}
                                      </div>

                                      <div className="ml-4 flex flex-col gap-2">
                                        <button
                                          onClick={async () => {
                                            if (!window.confirm(`Are you sure you want to disconnect ${account.institution_name || account.institution?.name || 'this bank account'}?`)) return;
                                            try {
                                              let plaidItemId = account.item_id || null;
                                              if (!plaidItemId) {
                                                const itemsRes = await PlaidService.getItems();
                                                let items = [];
                                                const raw = itemsRes?.data;
                                                if (Array.isArray(raw)) items = raw;
                                                else if (Array.isArray(raw?.items)) items = raw.items;
                                                else if (Array.isArray(raw?.data)) items = raw.data;
                                                else if (Array.isArray(itemsRes?.items)) items = itemsRes.items;
                                                else items = [];

                                                const instName = account.institution_name || account.institution?.name || '';
                                                let match = Array.isArray(items) ? items.find(it => (it.institution_name || it.name || it.institution?.name) === instName) : null;
                                                if (!match && Array.isArray(items)) {
                                                  const targetAccountId = account.account_id || account.id || '';
                                                  match = items.find(it => Array.isArray(it.accounts) && it.accounts.some(a => (a.account_id || a.id) === targetAccountId));
                                                }
                                                plaidItemId = match?.item_id || match?.id || null;
                                              }

                                              if (!plaidItemId) {
                                                return toast.error('Missing Plaid item id for this connection. Please refresh and try again.');
                                              }

                                              const res = await PlaidService.removeItem(plaidItemId);
                                              if (res.success) {
                                                toast.success('Bank account disconnected successfully');
                                                try { await refetchUserPlaid(); } catch { }
                                                try { window.dispatchEvent(new CustomEvent('ankfin:transactions:refresh')); } catch { }
                                              } else {
                                                toast.error(res.error || 'Failed to disconnect account');
                                              }
                                            } catch (e) {
                                              toast.error(e?.response?.data?.message || e?.message || 'Failed to disconnect account');
                                            }
                                          }}
                                          className="px-3 py-2 text-xs font-medium rounded-lg bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 transition-colors"
                                        >
                                          Disconnect
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : !userPlaidLoading ? (
                              <div className="mt-4 p-6 text-center bg-gray-50 rounded-xl border-2 border-dashed border-gray-300">
                                <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                                <div className="text-sm text-gray-500">No bank accounts connected yet</div>
                                <div className="text-xs text-gray-400 mt-1">Connect your first bank account to get started</div>
                              </div>
                            ) : (
                              <div className="text-center py-6">
                                <Loader2 className="w-6 h-6 animate-spin text-gray-400 mx-auto" />
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                    {openPanel === 'activity' && (
                      <div className="space-y-6">
                        <div className="space-y-4">
                          {(() => {
                            const dynamicActivity = generateRecentActivity();
                            return dynamicActivity.length === 0 ? (
                              <div className="text-center py-6">
                                <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                                  <Clock className="w-6 h-6 text-gray-400" />
                                </div>
                                <h3 className="text-base font-semibold text-gray-900 mb-1">No recent activity</h3>
                                <p className="text-sm text-gray-500">Your recent actions will appear here</p>
                              </div>
                            ) : (
                              dynamicActivity.map((activity) => {
                                const IconComponent = activity.icon;
                                const bgColor = activity.color === 'purple' ? 'bg-gradient-to-r from-purple-600 to-purple-800' :
                                  activity.color === 'blue' ? 'bg-blue-500' :
                                    activity.color === 'green' ? 'bg-green-500' : 'bg-gray-500';

                                return (
                                  <div key={activity.id} className="border border-gray-200 rounded-lg p-3 hover:bg-gray-50 transition-colors">
                                    <div className="flex items-start gap-2.5">
                                      <div className={`w-8 h-8 ${bgColor} rounded-full flex items-center justify-center flex-shrink-0`}>
                                        <IconComponent className="w-4 h-4 text-white" />
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-2 mb-0.5">
                                          <div className="font-semibold text-gray-900 text-sm">{activity.title}</div>
                                          <div className="text-xs text-gray-500 whitespace-nowrap">{activity.timestamp}</div>
                                        </div>
                                        <div className="text-xs text-gray-600 mb-1.5">{activity.description}</div>

                                        {/* Additional Details - Compact inline format */}
                                        {activity.details && (
                                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                                            {Object.entries(activity.details).slice(0, 3).map(([key, value]) => (
                                              <span key={key} className="text-gray-600">
                                                <span className="text-gray-500">{key.replace(/([A-Z])/g, ' $1').trim().split(' ')[0]}:</span> <span className="font-medium text-gray-900">{value}</span>
                                              </span>
                                            ))}
                                          </div>
                                        )}

                                        {/* Full Timestamp - Compact */}
                                        {activity.fullTimestamp && (
                                          <div className="mt-1 text-xs text-gray-400 flex items-center gap-1">
                                            <Calendar className="w-3 h-3" />
                                            <span>{activity.fullTimestamp}</span>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })
                            );
                          })()}
                        </div>
                      </div>
                    )}
                    {openPanel === 'security' && (
                      <div className="space-y-6">
                        <div className="space-y-3">
                          {/* Last Login Card */}
                          <div className="bg-purple-50 border border-purple-200 rounded-xl p-3 cursor-pointer transition-all duration-300 ease-in-out hover:scale-105 hover:shadow-lg hover:bg-purple-100">
                            <div className="flex items-center justify-between">
                              <div>
                                <div className="font-semibold text-gray-900 text-sm">Last Login</div>
                                <div className="text-xs text-gray-600 mt-1">
                                  {user?.lastLogin ? new Date(user.lastLogin).toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'numeric',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  }) : user?.last_login ? new Date(user.last_login).toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'numeric',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  }) : 'Just now'}
                                </div>
                              </div>
                              <Calendar className="w-5 h-5 text-purple-600" />
                            </div>
                          </div>

                          {/* Password Reset Card */}
                          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 cursor-pointer transition-all duration-300 ease-in-out hover:scale-105 hover:shadow-lg hover:bg-blue-100">
                            <div className="flex items-center justify-between">
                              <div>
                                <div className="font-semibold text-gray-900 text-sm">Password</div>
                                <div className="text-xs text-gray-600 mt-1">
                                  {user?.passwordChangedAt ?
                                    `Last changed ${new Date(user.passwordChangedAt).toLocaleDateString('en-US', {
                                      year: 'numeric',
                                      month: 'long',
                                      day: 'numeric'
                                    })}` :
                                    user?.password_changed_at ?
                                      `Last changed ${new Date(user.password_changed_at).toLocaleDateString('en-US', {
                                        year: 'numeric',
                                        month: 'long',
                                        day: 'numeric'
                                      })}` :
                                      'Password set during registration'
                                  }
                                </div>
                              </div>
                              <button
                                onClick={() => setIsPasswordResetOpen(true)}
                                className="px-3 py-1.5 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md text-xs font-medium"
                              >
                                Change Password
                              </button>
                            </div>
                          </div>

                          {/* Two-Factor Authentication */}
                          <div className="bg-gray-100 rounded-xl p-3 cursor-pointer transition-all duration-300 ease-in-out hover:scale-105 hover:shadow-lg hover:bg-gray-200">
                            <div className="flex items-center gap-3">
                              <div className="w-7 h-7 bg-purple-600 rounded-full flex items-center justify-center">
                                <Shield className="w-3.5 h-3.5 text-white" />
                              </div>
                              <div className="flex-1">
                                <div className="font-semibold text-gray-900 text-sm">Two-Factor Authentication</div>
                                <div className="text-xs text-gray-500">Add an extra layer of security to your account</div>
                              </div>
                              <button
                                onClick={handleToggle2FA}
                                disabled={twoFactorLoading}
                                className={`relative inline-flex h-6 w-11 items-center rounded-full overflow-hidden transition-colors cursor-pointer ${twoFactorEnabled ? 'bg-blue-600' : 'bg-gray-300'
                                  } ${twoFactorLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                                aria-label="Toggle Two-Factor Authentication"
                              >
                                {twoFactorLoading ? (
                                  <Loader2 className="w-4 h-4 text-white animate-spin absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2" />
                                ) : (
                                  <span
                                    className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${twoFactorEnabled ? 'translate-x-[20px]' : 'translate-x-0'
                                      }`}
                                  />
                                )}
                              </button>
                            </div>
                          </div>

                          {/* Delete Account Card */}
                          <div className="bg-red-50 border border-red-200 rounded-xl p-3 cursor-pointer transition-all duration-300 ease-in-out hover:scale-105 hover:shadow-lg hover:bg-red-100">
                            <div className="flex items-center justify-between">
                              <div>
                                <div className="font-semibold text-gray-900 text-sm">Delete Account</div>
                                <div className="text-xs text-gray-600 mt-1">
                                  Permanently delete your account and all associated data
                                </div>
                              </div>
                              <button
                                onClick={() => setIsDeleteAccountOpen(true)}
                                className="px-3 py-1.5 bg-gradient-to-r from-red-600 to-red-800 text-white rounded-lg hover:from-red-700 hover:to-red-900 transition-all shadow-sm hover:shadow-md text-xs font-medium"
                              >
                                Delete Account
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                    {openPanel === 'account' && (
                      <div className="space-y-6">
                        {/* Subscription Details */}
                        <div className="bg-white rounded-xl p-6 border border-gray-200">
                          <div className="mb-4">
                            <h3 className="text-base font-bold text-gray-900 mb-1">Subscription</h3>
                            <p className="text-xs text-gray-500">Manage your subscription plan</p>
                          </div>

                          <div className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl p-4 mb-4 border border-purple-100">
                            <div className="flex items-center justify-between mb-3">
                              <div>
                                <div className="text-xs text-gray-500 mb-1">Current Plan</div>
                                <div className="text-xl font-bold text-gray-900 capitalize">
                                  {(user?.subscriptionTier || user?.subscription_tier || 'Free').charAt(0).toUpperCase() + (user?.subscriptionTier || user?.subscription_tier || 'Free').slice(1)}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-xs text-gray-500 mb-1">Status</div>
                                <div className={`text-sm font-semibold ${(user?.subscriptionTier || user?.subscription_tier) === 'free' || !(user?.subscriptionTier || user?.subscription_tier)
                                  ? 'text-gray-600'
                                  : 'text-green-600'
                                  }`}>
                                  {(user?.subscriptionTier || user?.subscription_tier) === 'free' || !(user?.subscriptionTier || user?.subscription_tier)
                                    ? 'Active'
                                    : 'Active'}
                                </div>
                              </div>
                            </div>

                            {(user?.subscriptionExpiresAt || user?.subscription_expires_at) && (
                              <div className="mt-3 pt-3 border-t border-purple-200">
                                <div className="text-xs text-gray-500 mb-1">Expires</div>
                                <div className="text-sm font-medium text-gray-900">
                                  {new Date(user.subscriptionExpiresAt || user.subscription_expires_at).toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric'
                                  })}
                                </div>
                              </div>
                            )}

                            {!(user?.subscriptionTier || user?.subscription_tier) || (user?.subscriptionTier || user?.subscription_tier) === 'free' ? (
                              <div className="mt-3 pt-3 border-t border-purple-200">
                                <div className="text-xs text-gray-500 mb-1">Expires</div>
                                <div className="text-sm font-medium text-gray-900">Never</div>
                              </div>
                            ) : null}
                          </div>

                          {(user?.subscriptionId || user?.subscription_id) && (
                            <div className="mb-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
                              <div className="text-xs text-gray-500 mb-1">Subscription ID</div>
                              <div className="text-sm font-mono text-gray-900">{user.subscriptionId || user.subscription_id}</div>
                            </div>
                          )}

                          {(user?.stripeCustomerId || user?.stripe_customer_id) && (
                            <div className="mb-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
                              <div className="text-xs text-gray-500 mb-1">Stripe Customer ID</div>
                              <div className="text-sm font-mono text-gray-900">{user.stripeCustomerId || user.stripe_customer_id}</div>
                            </div>
                          )}

                          {((user?.subscriptionTier || user?.subscription_tier) === 'free' || !(user?.subscriptionTier || user?.subscription_tier)) && (
                            <>
                              <p className="text-sm text-gray-600 mb-4">
                                Upgrade to unlock AI autopilot, unlimited buckets, and premium features.
                              </p>
                              <button
                                onClick={() => window.location.href = '/pricing'}
                                className="w-full bg-gradient-to-r from-purple-600 to-purple-800 text-white font-semibold py-2.5 px-6 rounded-xl hover:from-purple-700 hover:to-purple-900 transition-all shadow-lg hover:shadow-xl text-sm"
                              >
                                Upgrade Plan
                              </button>
                            </>
                          )}

                          {user?.subscriptionTier && user.subscriptionTier !== 'free' && user.subscriptionTier !== 'Free' && (
                            <div className="space-y-3">
                              <button
                                onClick={() => window.location.href = '/pricing'}
                                className="w-full bg-gray-100 text-gray-700 font-semibold py-2.5 px-6 rounded-xl hover:bg-gray-200 transition-all text-sm"
                              >
                                Manage Subscription
                              </button>
                              <p className="text-xs text-gray-500 text-center">
                                Visit the pricing page to manage or cancel your subscription
                              </p>
                            </div>
                          )}
                        </div>

                        {/* Account Actions */}
                        <div className="bg-white rounded-xl p-6 border border-gray-200">
                          <div className="mb-4">
                            <h3 className="text-base font-bold text-gray-900 mb-1">Account Actions</h3>
                            <p className="text-xs text-gray-500">Manage your session and account</p>
                          </div>
                          <button
                            onClick={handleLogout}
                            disabled={isLoggingOut}
                            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-xl hover:from-red-700 hover:to-red-800 transition-all shadow-sm hover:shadow-md text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <LogOut className="w-4 h-4" />
                            {isLoggingOut ? 'Logging out...' : 'Logout'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* User Details Center Modal */}
        {openUserDetailsModal && createPortal(
          <AnimatePresence>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
              onClick={() => setOpenUserDetailsModal(false)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl flex"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Main Content Area */}
                <div className="flex-1 p-6 overflow-y-auto">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-gray-900">User Details</h2>
                    <button
                      onClick={() => setOpenUserDetailsModal(false)}
                      className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>

                  {/* User Details content will be added here - showing sequentially beside main content */}
                  <div className="space-y-6">
                    {/* This will show the user details form */}
                    <p className="text-gray-600">User details editing will appear here with sequential options beside it</p>
                  </div>
                </div>

                {/* Sequential Update Options Sidebar */}
                {userDetailsStep && (
                  <motion.div
                    initial={{ x: 100, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    className="w-80 border-l border-gray-200 bg-gray-50 p-6 overflow-y-auto"
                  >
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Update Options</h3>
                    {/* Sequential update options will appear here */}
                  </motion.div>
                )}
              </motion.div>
            </motion.div>
          </AnimatePresence>,
          document.body
        )}

        {/* OLD SECTIONS - These will be moved to side panels */}
        {/* User Details Section - TO BE MOVED TO MODAL */}
        {false && (
          <div className="bg-white rounded-2xl p-6 mb-4 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900">User Details</h2>
              {!isEditingProfile ? (
                <button
                  onClick={handleProfileEdit}
                  className="flex items-center gap-2 text-purple-600 hover:text-purple-700 transition-colors"
                >
                  <Edit className="w-4 h-4" />
                  Edit Details
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleProfileSave}
                    disabled={isSavingProfile}
                    className="flex items-center gap-2 bg-purple-600 text-white px-3 py-1.5 rounded-lg hover:bg-purple-700 disabled:opacity-50 transition-colors"
                  >
                    {isSavingProfile ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    {isSavingProfile ? 'Saving...' : 'Save'}
                  </button>
                  <button
                    onClick={() => {
                      setProfileData(originalProfileData);
                      setIsEditingProfile(false);
                    }}
                    className="flex items-center gap-2 text-gray-600 hover:text-gray-700 transition-colors"
                  >
                    <X className="w-4 h-4" />
                    Cancel
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Financial Information */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-700 border-b border-gray-200 pb-2">Financial Information</h3>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Income</label>
                  {isEditingProfile ? (
                    <input
                      type="number"
                      value={profileData.monthlyIncome}
                      onChange={(e) => setProfileData(prev => ({ ...prev, monthlyIncome: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      placeholder="Enter monthly income"
                    />
                  ) : (
                    <p className="text-gray-900">{profileData.monthlyIncome ? `$${profileData.monthlyIncome}` : 'Not set'}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Pay Frequency</label>
                  {isEditingProfile ? (
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setPayFrequencyOpen(!payFrequencyOpen)}
                        className="relative flex h-10 w-full items-center justify-between rounded-md border border-gray-300 bg-white px-3 pr-8 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                      >
                        <span className="text-gray-900">
                          {profileData.payFrequency === 'bi-weekly' ? 'Bi-Weekly (1st & 15th)' :
                            profileData.payFrequency === 'weekly' ? 'Weekly' :
                              profileData.payFrequency === 'monthly' ? 'Monthly' :
                                profileData.payFrequency === 'bi-monthly' ? 'Bi-Monthly' : 'Bi-Weekly (1st & 15th)'}
                        </span>
                        <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-gray-500">
                          <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z" />
                          </svg>
                        </span>
                      </button>

                      <div className={`absolute top-full left-0 right-0 mt-1 z-50 rounded-lg border border-gray-200 bg-white/95 backdrop-blur-sm shadow-lg ring-1 ring-black/5 ${payFrequencyOpen ? 'block' : 'hidden'}`}>
                        <div className="p-2">
                          {[
                            { value: 'weekly', label: 'Weekly' },
                            { value: 'bi-weekly', label: 'Bi-Weekly (1st & 15th)' },
                            { value: 'monthly', label: 'Monthly' },
                            { value: 'bi-monthly', label: 'Bi-Monthly' }
                          ].map((option) => (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() => {
                                setProfileData(prev => ({ ...prev, payFrequency: option.value }));
                                setPayFrequencyOpen(false);
                              }}
                              className="w-full h-8 rounded text-sm hover:bg-gray-100 text-left px-3 text-gray-700"
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-gray-900 capitalize">
                      {profileData.payFrequency === 'bi-weekly' ? 'Bi-Weekly (1st & 15th)' : profileData.payFrequency || 'Bi-weekly'}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Payday Dates</label>
                  {isEditingProfile ? (
                    <input
                      type="text"
                      value={Array.isArray(profileData.paydayDates) ? profileData.paydayDates.join(', ') : '1, 15'}
                      onChange={(e) => {
                        const dates = e.target.value.split(',').map(d => parseInt(d.trim())).filter(d => !isNaN(d) && d >= 1 && d <= 31);
                        setProfileData(prev => ({ ...prev, paydayDates: dates }));
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      placeholder="e.g., 1, 15"
                    />
                  ) : (
                    <p className="text-gray-900">
                      {Array.isArray(profileData.paydayDates) && profileData.paydayDates.length > 0
                        ? profileData.paydayDates.map(d => `${d}${d === 1 ? 'st' : d === 2 ? 'nd' : d === 3 ? 'rd' : 'th'}`).join(', ')
                        : '1st, 15th'}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Savings Target</label>
                  {isEditingProfile ? (
                    <input
                      type="number"
                      value={profileData.savingsTarget}
                      onChange={(e) => setProfileData(prev => ({ ...prev, savingsTarget: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      placeholder="Enter savings target"
                    />
                  ) : (
                    <p className="text-gray-900">{profileData.savingsTarget ? `$${profileData.savingsTarget}` : 'Not set'}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Risk Tolerance</label>
                  {isEditingProfile ? (
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setRiskToleranceOpen(!riskToleranceOpen)}
                        className="relative flex h-10 w-full items-center justify-between rounded-md border border-gray-300 bg-white px-3 pr-8 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                      >
                        <span className="text-gray-900">
                          {profileData.riskTolerance === 'low' ? 'Conservative' :
                            profileData.riskTolerance === 'medium' ? 'Moderate' :
                              profileData.riskTolerance === 'high' ? 'Aggressive' :
                                profileData.riskTolerance === 'aggressive' ? 'Aggressive' :
                                  profileData.riskTolerance === 'conservative' ? 'Conservative' :
                                    profileData.riskTolerance === 'moderate' ? 'Moderate' : 'Conservative'}
                        </span>
                        <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-gray-500">
                          <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z" />
                          </svg>
                        </span>
                      </button>

                      <div className={`absolute top-full left-0 right-0 mt-1 z-50 rounded-lg border border-gray-200 bg-white/95 backdrop-blur-sm shadow-lg ring-1 ring-black/5 ${riskToleranceOpen ? 'block' : 'hidden'}`}>
                        <div className="p-2">
                          {[
                            { value: 'low', label: 'Conservative' },
                            { value: 'medium', label: 'Moderate' },
                            { value: 'high', label: 'Aggressive' }
                          ].map((option) => (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() => {
                                setProfileData(prev => ({ ...prev, riskTolerance: option.value }));
                                setRiskToleranceOpen(false);
                              }}
                              className="w-full h-8 rounded text-sm hover:bg-gray-100 text-left px-3 text-gray-700"
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-gray-900">
                      {profileData.riskTolerance === 'low' ? 'Conservative' :
                        profileData.riskTolerance === 'medium' ? 'Moderate' :
                          profileData.riskTolerance === 'high' ? 'Aggressive' :
                            profileData.riskTolerance === 'aggressive' ? 'Aggressive' :
                              profileData.riskTolerance === 'conservative' ? 'Conservative' :
                                profileData.riskTolerance === 'moderate' ? 'Moderate' : 'Not set'}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Financial Goals</label>
                  {isEditingProfile ? (
                    <div className="space-y-2">
                      {[
                        { value: 'vacation', label: 'Vacation' },
                        { value: 'house', label: 'House' },
                        { value: 'retirement', label: 'Retirement' },
                        { value: 'education', label: 'Education' },
                        { value: 'emergency', label: 'Emergency Fund' },
                        { value: 'investment', label: 'Investment' },
                        { value: 'debt_payoff', label: 'Debt Payoff' },
                        { value: 'emergency_fund', label: 'Emergency Fund' }
                      ].map(({ value, label }) => (
                        <label key={value} className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={profileData.financialGoals.includes(value)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setProfileData(prev => ({
                                  ...prev,
                                  financialGoals: [...prev.financialGoals, value]
                                }));
                              } else {
                                setProfileData(prev => ({
                                  ...prev,
                                  financialGoals: prev.financialGoals.filter(g => g !== value)
                                }));
                              }
                            }}
                            className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                          />
                          <span className="text-sm text-gray-700">{label}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-900">
                      {profileData.financialGoals && profileData.financialGoals.length > 0
                        ? profileData.financialGoals.map(goal => {
                          // Map JSON values to readable text
                          const goalMap = {
                            'vacation': 'Vacation',
                            'house': 'House',
                            'retirement': 'Retirement',
                            'education': 'Education',
                            'emergency': 'Emergency Fund',
                            'investment': 'Investment',
                            'debt_payoff': 'Debt Payoff',
                            'emergency_fund': 'Emergency Fund'
                          };

                          // If not in map, format it: replace underscores with spaces and capitalize
                          if (goalMap[goal]) {
                            return goalMap[goal];
                          }

                          // Fallback: format the goal name
                          return goal
                            .split('_')
                            .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
                            .join(' ');
                        }).join(', ')
                        : 'No goals set'
                      }
                    </p>
                  )}
                </div>
              </div>

              {/* Personal Information */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-700 border-b border-gray-200 pb-2">Personal Information</h3>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
                  {isEditingProfile ? (
                    <DatePicker
                      value={profileData.dateOfBirth}
                      onChange={(val) => setProfileData(prev => ({ ...prev, dateOfBirth: val }))}
                      placeholder="Select date of birth"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                  ) : (
                    <p className="text-gray-900">
                      {(() => {
                        // Use the actual dateOfBirth from profileData (from backend)
                        const dob = profileData.dateOfBirth;
                        if (!dob || dob === '' || dob.trim() === '') {
                          return 'Not set';
                        }

                        try {
                          // Handle YYYY-MM-DD format (from backend)
                          let date;
                          if (typeof dob === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dob)) {
                            // Parse YYYY-MM-DD format correctly (avoid timezone issues)
                            const [year, month, day] = dob.split('-').map(Number);
                            date = new Date(year, month - 1, day);
                          } else {
                            // Try parsing as Date object or ISO string
                            date = new Date(dob);
                          }

                          if (date && !isNaN(date.getTime())) {
                            // Format date for display (e.g., "January 15, 2000")
                            return date.toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            });
                          }
                        } catch (e) {
                          console.error('Error formatting dateOfBirth:', e, 'Value:', dob);
                          // If parsing fails, show the raw value
                          return dob;
                        }

                        // Fallback to raw value
                        return dob;
                      })()}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                  {isEditingProfile ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={profileData.address.street}
                        onChange={(e) => setProfileData(prev => ({
                          ...prev,
                          address: { ...prev.address, street: e.target.value }
                        }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        placeholder="Street address"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={profileData.address.city}
                          onChange={(e) => setProfileData(prev => ({
                            ...prev,
                            address: { ...prev.address, city: e.target.value }
                          }))}
                          className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                          placeholder="City"
                        />
                        <ModernDropdown
                          value={profileData.address.state}
                          onChange={(value) => setProfileData(prev => ({
                            ...prev,
                            address: { ...prev.address, state: value }
                          }))}
                          options={stateOptions}
                          placeholder="Select state"
                          triggerClassName="w-full"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={profileData.address.zipCode}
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
                            setProfileData(prev => ({
                              ...prev,
                              address: { ...prev.address, zipCode: value }
                            }));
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
                          className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                          placeholder="07040 or 07040-9998"
                          maxLength="10"
                          pattern="[0-9]{5}(-[0-9]{4})?"
                          title="Enter a valid US ZIP code (12345 or 12345-6789)"
                        />
                        <input
                          type="text"
                          value={profileData.address.country || 'US'}
                          className="px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                          placeholder="US"
                          readOnly
                        />
                      </div>
                      <p className="text-xs text-yellow-700 bg-yellow-50 border border-yellow-200 rounded-md px-3 py-2">
                        Unit-powered features are limited to US residents. Your address must be located in the United States.
                      </p>
                    </div>
                  ) : (
                    <p className="text-gray-900">
                      {profileData.address && (profileData.address.street || profileData.address.city || profileData.address.state)
                        ? [profileData.address.street, profileData.address.city, profileData.address.state, profileData.address.zipCode, profileData.address.country]
                          .filter(Boolean).join(', ')
                        : 'Not set'
                      }
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Preferences</label>
                  {isEditingProfile ? (
                    <div className="space-y-2">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={profileData.preferences.notifications}
                          onChange={(e) => setProfileData(prev => ({
                            ...prev,
                            preferences: { ...prev.preferences, notifications: e.target.checked }
                          }))}
                          className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                        />
                        <span className="text-sm text-gray-700">Email notifications</span>
                      </label>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Theme</label>
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setThemeOpen(!themeOpen)}
                            className="relative flex h-10 w-full items-center justify-between rounded-md border border-gray-300 bg-white px-3 pr-8 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                          >
                            <span className="text-gray-900">
                              {profileData.preferences.theme === 'light' ? 'Light' :
                                profileData.preferences.theme === 'dark' ? 'Dark' :
                                  profileData.preferences.theme === 'auto' ? 'Auto' : 'Light'}
                            </span>
                            <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-gray-500">
                              <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                                <path d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z" />
                              </svg>
                            </span>
                          </button>

                          <div className={`absolute top-full left-0 right-0 mt-1 z-50 rounded-lg border border-gray-200 bg-white/95 backdrop-blur-sm shadow-lg ring-1 ring-black/5 ${themeOpen ? 'block' : 'hidden'}`}>
                            <div className="p-2">
                              {[
                                { value: 'light', label: 'Light' },
                                { value: 'dark', label: 'Dark' },
                                { value: 'auto', label: 'Auto' }
                              ].map((option) => (
                                <button
                                  key={option.value}
                                  type="button"
                                  onClick={() => {
                                    setProfileData(prev => ({
                                      ...prev,
                                      preferences: { ...prev.preferences, theme: option.value }
                                    }));
                                    setThemeOpen(false);
                                  }}
                                  className="w-full h-8 rounded text-sm hover:bg-gray-100 text-left px-3 text-gray-700"
                                >
                                  {option.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-gray-900">
                      Notifications: {profileData.preferences?.notifications ? 'Enabled' : 'Disabled'},
                      Theme: {profileData.preferences?.theme || 'light'}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* OLD SECTIONS REMOVED - All functionality moved to settings panel */}
        {false && (
          <>
            {/* Unit KYC Details Section - Separate Card */}
            {isAuthenticated && (
              <div className="bg-white rounded-2xl p-6 mb-4 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-gray-900">Unit KYC Details</h2>
                  <div className="flex items-center gap-3">
                    {(!kycStatus?.isComplete) && (
                      <Button
                        size="sm"
                        onClick={handleOpenKycForm}
                        className="bg-gradient-to-r from-purple-600 to-purple-800 text-white hover:from-purple-700 hover:to-purple-900"
                      >
                        Complete KYC
                      </Button>
                    )}
                    {kycStatus && (
                      <button
                        onClick={loadKYCStatus}
                        disabled={kycStatusLoading}
                        className="text-xs text-purple-600 hover:text-purple-700 disabled:opacity-50 flex items-center gap-1"
                        title="Refresh KYC status"
                      >
                        {kycStatusLoading ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin" />
                            Loading...
                          </>
                        ) : (
                          'Refresh'
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {/* Unit KYC Information */}
                {!kycStatus && !kycStatusLoading && (
                  <div className="p-4 bg-purple-50 border border-purple-100 rounded-lg mb-6 text-sm text-purple-700">
                    Provide the required details to start your Unit KYC verification.
                  </div>
                )}
                {(user?.unitKYC || user?.ssn || user?.occupation || user?.annualIncome || user?.sourceOfIncome) && (
                  <div className="space-y-4 mb-6">
                    <h3 className="text-sm font-semibold text-gray-700 border-b border-gray-200 pb-2">KYC Information</h3>

                    {user?.occupation && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Occupation</label>
                        <p className="text-gray-900">{user.occupation.replace(/([A-Z])/g, ' $1').trim()}</p>
                      </div>
                    )}

                    {user?.annualIncome && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Annual Income</label>
                        <p className="text-gray-900">{user.annualIncome.replace(/([A-Z])/g, ' $1').trim()}</p>
                      </div>
                    )}

                    {user?.sourceOfIncome && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Source of Income</label>
                        <p className="text-gray-900">{user.sourceOfIncome.replace(/([A-Z])/g, ' $1').trim()}</p>
                      </div>
                    )}

                    {user?.ssn && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">SSN</label>
                        <p className="text-gray-900">•••-••-{user.ssn.slice(-4)}</p>
                      </div>
                    )}

                    {user?.passport && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Passport</label>
                        <p className="text-gray-900">•••••••{user.passport.slice(-4)}</p>
                      </div>
                    )}

                    {user?.unitKYC?.address && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">KYC Address</label>
                        <p className="text-gray-900">
                          {[
                            user.unitKYC.address.street,
                            user.unitKYC.address.city,
                            user.unitKYC.address.state,
                            user.unitKYC.address.postalCode,
                            user.unitKYC.address.country
                          ].filter(Boolean).join(', ')}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Unit KYC Status Section */}
                {kycStatus && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-gray-700 border-b border-gray-200 pb-2">KYC Status</h3>

                    <div className="space-y-3">
                      {/* KYC Completion Status */}
                      <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                          <p className={`text-sm font-semibold ${kycStatus.isComplete ? 'text-green-600' : 'text-yellow-600'}`}>
                            {kycStatus.isComplete ? '✓ Complete' : '⚠ Incomplete'}
                          </p>
                        </div>
                        {kycStatus.kycCompleted && kycStatus.completedAt && (
                          <div className="text-right">
                            <p className="text-xs text-gray-500">Completed</p>
                            <p className="text-xs text-gray-600">
                              {new Date(kycStatus.completedAt).toLocaleDateString()}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Unit Customer Status */}
                      {kycStatus.hasUnitCustomer !== undefined && (
                        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                          <label className="block text-sm font-medium text-gray-700 mb-1">Unit Customer</label>
                          <p className="text-gray-900">
                            {kycStatus.hasUnitCustomer ? (
                              <span className="text-green-600 font-semibold">✓ Linked</span>
                            ) : (
                              <span className="text-gray-500">Not linked</span>
                            )}
                          </p>
                          {kycStatus.unitCustomerId && (
                            <p className="text-xs text-gray-600 mt-1 font-mono">ID: {kycStatus.unitCustomerId}</p>
                          )}
                          {kycStatus.unitCustomer && typeof kycStatus.unitCustomer === 'object' && (
                            <div className="mt-2 space-y-1 text-xs text-gray-700">
                              {kycStatus.unitCustomer.type && (
                                <p>Type: <span className="font-medium">{kycStatus.unitCustomer.type}</span></p>
                              )}
                              {kycStatus.unitCustomer.status && (
                                <p>Status: <span className="font-medium">{kycStatus.unitCustomer.status}</span></p>
                              )}
                              {kycStatus.unitCustomer.createdAt && (
                                <p>Created: <span className="font-medium">{new Date(kycStatus.unitCustomer.createdAt).toLocaleDateString()}</span></p>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Unit Account Information */}
                      {(kycStatus.unitAccount || kycStatus.unitAccounts || kycStatus.hasUnitAccount) && (
                        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
                          <div className="flex items-center justify-between mb-3">
                            <h4 className="text-sm font-semibold text-emerald-900">Unit Bank Account</h4>
                          </div>
                          {Array.isArray(kycStatus.unitAccounts) && kycStatus.unitAccounts.length > 0 ? (
                            <div className="space-y-3">
                              {kycStatus.unitAccounts.map((account, idx) => (
                                <div key={idx} className="bg-white p-3 rounded-lg border border-emerald-200">
                                  {account.id && (
                                    <p className="text-xs text-gray-600 mb-1">Account ID: <span className="font-mono font-medium">{account.id}</span></p>
                                  )}
                                  {account.accountNumber && (
                                    <p className="text-xs text-gray-600 mb-1">Account Number: <span className="font-mono font-medium">{account.accountNumber}</span></p>
                                  )}
                                  {account.routingNumber && (
                                    <p className="text-xs text-gray-600 mb-1">Routing Number: <span className="font-mono font-medium">{account.routingNumber}</span></p>
                                  )}
                                  {account.balance !== undefined && (
                                    <p className="text-sm text-gray-900 font-semibold">Balance: ${(account.balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
                                  )}
                                  {account.availableBalance !== undefined && (
                                    <p className="text-xs text-gray-600">Available: ${(account.availableBalance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
                                  )}
                                  {account.status && (
                                    <p className="text-xs text-gray-600 mt-1">Status: <span className="font-medium capitalize">{account.status}</span></p>
                                  )}
                                  {account.type && (
                                    <p className="text-xs text-gray-600">Type: <span className="font-medium capitalize">{account.type}</span></p>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : kycStatus.unitAccount ? (
                            <div className="bg-white p-3 rounded-lg border border-emerald-200">
                              {kycStatus.unitAccount.id && (
                                <p className="text-xs text-gray-600 mb-1">Account ID: <span className="font-mono font-medium">{kycStatus.unitAccount.id}</span></p>
                              )}
                              {kycStatus.unitAccount.accountNumber && (
                                <p className="text-xs text-gray-600 mb-1">Account Number: <span className="font-mono font-medium">{kycStatus.unitAccount.accountNumber}</span></p>
                              )}
                              {kycStatus.unitAccount.routingNumber && (
                                <p className="text-xs text-gray-600 mb-1">Routing Number: <span className="font-mono font-medium">{kycStatus.unitAccount.routingNumber}</span></p>
                              )}
                              {kycStatus.unitAccount.balance !== undefined && (
                                <p className="text-sm text-gray-900 font-semibold">Balance: ${(kycStatus.unitAccount.balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
                              )}
                              {kycStatus.unitAccount.availableBalance !== undefined && (
                                <p className="text-xs text-gray-600">Available: ${(kycStatus.unitAccount.availableBalance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
                              )}
                              {kycStatus.unitAccount.status && (
                                <p className="text-xs text-gray-600 mt-1">Status: <span className="font-medium capitalize">{kycStatus.unitAccount.status}</span></p>
                              )}
                              {kycStatus.unitAccount.type && (
                                <p className="text-xs text-gray-600">Type: <span className="font-medium capitalize">{kycStatus.unitAccount.type}</span></p>
                              )}
                            </div>
                          ) : kycStatus.hasUnitAccount && (
                            <div className="bg-white p-3 rounded-lg border border-emerald-200">
                              {kycStatus.unitAccountId && (
                                <p className="text-xs text-gray-600 mb-1">Account ID: <span className="font-mono font-medium">{kycStatus.unitAccountId}</span></p>
                              )}
                              {kycStatus.unitBalance !== undefined && (
                                <p className="text-sm text-gray-900 font-semibold">Balance: ${(kycStatus.unitBalance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
                              )}
                              {kycStatus.unitAvailable !== undefined && (
                                <p className="text-xs text-gray-600">Available: ${(kycStatus.unitAvailable || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Missing Fields */}
                      {kycStatus.missingFields && kycStatus.missingFields.length > 0 && (
                        <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                          <label className="block text-sm font-medium text-gray-700 mb-2">Missing Fields</label>
                          <div className="flex flex-wrap gap-2">
                            {kycStatus.missingFields.map((field, index) => (
                              <span key={index} className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded">
                                {getFieldLabel(field)}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Profile Details */}
                      {kycStatus.profile && (
                        <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
                          <label className="block text-sm font-medium text-gray-700 mb-2">Profile Verification</label>
                          <div className="grid grid-cols-2 gap-2">
                            {kycStatus.profile.hasDateOfBirth !== undefined && (
                              <div className="flex items-center gap-2 text-sm">
                                {kycStatus.profile.hasDateOfBirth ? (
                                  <CheckCircle className="w-4 h-4 text-green-600" />
                                ) : (
                                  <X className="w-4 h-4 text-red-500" />
                                )}
                                <span className={kycStatus.profile.hasDateOfBirth ? 'text-gray-900' : 'text-gray-500'}>
                                  Date of Birth
                                </span>
                              </div>
                            )}
                            {kycStatus.profile.hasPhone !== undefined && (
                              <div className="flex items-center gap-2 text-sm">
                                {kycStatus.profile.hasPhone ? (
                                  <CheckCircle className="w-4 h-4 text-green-600" />
                                ) : (
                                  <X className="w-4 h-4 text-red-500" />
                                )}
                                <span className={kycStatus.profile.hasPhone ? 'text-gray-900' : 'text-gray-500'}>
                                  Phone
                                </span>
                              </div>
                            )}
                            {kycStatus.profile.hasSSN !== undefined && (
                              <div className="flex items-center gap-2 text-sm">
                                {kycStatus.profile.hasSSN ? (
                                  <CheckCircle className="w-4 h-4 text-green-600" />
                                ) : (
                                  <X className="w-4 h-4 text-red-500" />
                                )}
                                <span className={kycStatus.profile.hasSSN ? 'text-gray-900' : 'text-gray-500'}>
                                  SSN {kycStatus.profile.ssnMasked && `(${kycStatus.profile.ssnMasked})`}
                                </span>
                              </div>
                            )}
                            {kycStatus.profile.hasPassport !== undefined && (
                              <div className="flex items-center gap-2 text-sm">
                                {kycStatus.profile.hasPassport ? (
                                  <CheckCircle className="w-4 h-4 text-green-600" />
                                ) : (
                                  <X className="w-4 h-4 text-red-500" />
                                )}
                                <span className={kycStatus.profile.hasPassport ? 'text-gray-900' : 'text-gray-500'}>
                                  Passport
                                </span>
                              </div>
                            )}
                            {kycStatus.profile.hasOccupation !== undefined && (
                              <div className="flex items-center gap-2 text-sm">
                                {kycStatus.profile.hasOccupation ? (
                                  <CheckCircle className="w-4 h-4 text-green-600" />
                                ) : (
                                  <X className="w-4 h-4 text-red-500" />
                                )}
                                <span className={kycStatus.profile.hasOccupation ? 'text-gray-900' : 'text-gray-500'}>
                                  Occupation
                                </span>
                              </div>
                            )}
                            {kycStatus.profile.hasAnnualIncome !== undefined && (
                              <div className="flex items-center gap-2 text-sm">
                                {kycStatus.profile.hasAnnualIncome ? (
                                  <CheckCircle className="w-4 h-4 text-green-600" />
                                ) : (
                                  <X className="w-4 h-4 text-red-500" />
                                )}
                                <span className={kycStatus.profile.hasAnnualIncome ? 'text-gray-900' : 'text-gray-500'}>
                                  Annual Income
                                </span>
                              </div>
                            )}
                            {kycStatus.profile.hasSourceOfIncome !== undefined && (
                              <div className="flex items-center gap-2 text-sm">
                                {kycStatus.profile.hasSourceOfIncome ? (
                                  <CheckCircle className="w-4 h-4 text-green-600" />
                                ) : (
                                  <X className="w-4 h-4 text-red-500" />
                                )}
                                <span className={kycStatus.profile.hasSourceOfIncome ? 'text-gray-900' : 'text-gray-500'}>
                                  Source of Income
                                </span>
                              </div>
                            )}
                            {kycStatus.profile.hasAddress !== undefined && (
                              <div className="flex items-center gap-2 text-sm">
                                {kycStatus.profile.hasAddress ? (
                                  <CheckCircle className="w-4 h-4 text-green-600" />
                                ) : (
                                  <X className="w-4 h-4 text-red-500" />
                                )}
                                <span className={kycStatus.profile.hasAddress ? 'text-gray-900' : 'text-gray-500'}>
                                  Address
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Additional Unit Customer Details */}
                      {kycStatus.unitCustomer && typeof kycStatus.unitCustomer === 'object' && Object.keys(kycStatus.unitCustomer).length > 0 && (
                        <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg">
                          <label className="block text-sm font-medium text-gray-700 mb-2">Unit Customer Details</label>
                          <div className="space-y-1 text-xs text-gray-700">
                            {Object.entries(kycStatus.unitCustomer).map(([key, value]) => {
                              if (key === 'id' || key === 'unitCustomerId' || key === 'type' || key === 'status' || key === 'createdAt') return null; // Already shown above
                              if (value === null || value === undefined) return null;
                              return (
                                <div key={key} className="flex justify-between">
                                  <span className="font-medium capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}:</span>
                                  <span className="text-gray-900">
                                    {typeof value === 'boolean' ? (value ? 'Yes' : 'No') :
                                      typeof value === 'object' ? JSON.stringify(value) :
                                        String(value)}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <Dialog open={isKycFormOpen} onOpenChange={setIsKycFormOpen}>
              <DialogContent className="p-0 sm:max-w-4xl sm:max-h-[min(90vh,800px)] bg-white" variant="default">
                <DialogHeader className="pt-5 pb-3 m-0 border-b border-gray-200 px-8">
                  <DialogTitle className="text-xl">Complete Unit KYC</DialogTitle>
                  <DialogDescription className="mt-1">
                    Provide the required information to finish identity verification.
                  </DialogDescription>
                  <div className="mt-3 rounded-lg border border-yellow-200 bg-yellow-50 px-3 py-2 text-xs text-yellow-800">
                    Unit-powered banking is currently available only for US residents. Your mailing address and country must be in the United States.
                  </div>
                </DialogHeader>

                {kycStatus?.missingFields?.length > 0 && (
                  <div className="mx-8 mt-4 rounded-lg border border-yellow-200 bg-yellow-50 p-4">
                    <p className="text-sm font-semibold text-yellow-800 mb-2">Missing Fields</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {kycStatus.missingFields.map((field) => (
                        <span
                          key={field}
                          className="rounded bg-yellow-100 px-2 py-1 text-xs font-medium text-yellow-800"
                        >
                          {getFieldLabel(field)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <ScrollArea className="text-sm h-[calc(90vh-280px)] my-3 pl-8 pr-12">
                  <form id="kyc-form" className="space-y-6 pb-4 pr-8" onSubmit={handleKycSubmit}>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="pr-2 pl-1">
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          Date of Birth *
                        </label>
                        <DatePicker
                          value={kycFormData.dateOfBirth}
                          onChange={(value) => updateKycForm('dateOfBirth', value)}
                          placeholder="Select your date of birth"
                          triggerClassName="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                      </div>
                      <div className="pl-1">
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          Phone Number *
                        </label>
                        <input
                          type="tel"
                          value={kycFormData.phone}
                          onChange={(event) => updateKycForm('phone', event.target.value)}
                          className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                          placeholder="+1 (555) 123-4567"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          Identity Document *
                        </label>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleKycIdTypeChange('ssn')}
                            className={`flex-1 rounded-lg border px-4 py-2 text-sm transition-colors ${kycFormData.idType === 'ssn'
                              ? 'border-purple-500 bg-purple-50 text-purple-700'
                              : 'border-gray-300 text-gray-700 hover:bg-gray-100'
                              }`}
                          >
                            SSN
                          </button>
                          <button
                            type="button"
                            onClick={() => handleKycIdTypeChange('passport')}
                            className={`flex-1 rounded-lg border px-4 py-2 text-sm transition-colors ${kycFormData.idType === 'passport'
                              ? 'border-purple-500 bg-purple-50 text-purple-700'
                              : 'border-gray-300 text-gray-700 hover:bg-gray-100'
                              }`}
                          >
                            Passport
                          </button>
                        </div>
                      </div>
                      {kycFormData.idType === 'ssn' ? (
                        <div>
                          <label className="mb-2 block text-sm font-medium text-gray-700">
                            SSN *
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={11}
                            value={kycFormData.ssn}
                            onChange={(event) => updateKycForm('ssn', event.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                            placeholder="123-45-6789"
                          />
                        </div>
                      ) : (
                        <div>
                          <label className="mb-2 block text-sm font-medium text-gray-700">
                            Passport Number *
                          </label>
                          <input
                            type="text"
                            value={kycFormData.passport}
                            onChange={(event) => updateKycForm('passport', event.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                            placeholder="Passport number"
                          />
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                      <div className="pr-2">
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          Occupation *
                        </label>
                        <ModernDropdown
                          value={kycFormData.occupation}
                          onChange={(value) => updateKycForm('occupation', value)}
                          options={UNIT_OCCUPATION_OPTIONS}
                          placeholder="Select occupation"
                          triggerClassName="w-full"
                        />
                      </div>
                      <div className="pr-1">
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          Annual Income *
                        </label>
                        <ModernDropdown
                          value={kycFormData.annualIncome}
                          onChange={(value) => updateKycForm('annualIncome', value)}
                          options={UNIT_ANNUAL_INCOME_OPTIONS}
                          placeholder="Select range"
                          triggerClassName="w-full"
                        />
                      </div>
                      <div className="pr-1">
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          Source of Income *
                        </label>
                        <ModernDropdown
                          value={kycFormData.sourceOfIncome}
                          onChange={(value) => updateKycForm('sourceOfIncome', value)}
                          options={UNIT_SOURCE_OF_INCOME_OPTIONS}
                          placeholder="Select source"
                          triggerClassName="w-full"
                        />
                      </div>
                    </div>

                    <div>
                      <h4 className="text-sm font-semibold text-gray-800">Residential Address *</h4>
                      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="md:col-span-2">
                          <label className="mb-2 block text-sm font-medium text-gray-700">
                            Street Address
                          </label>
                          <input
                            type="text"
                            value={kycFormData.addressStreet}
                            onChange={(event) => updateKycForm('addressStreet', event.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                            placeholder="123 Main Street"
                          />
                        </div>
                        <div>
                          <label className="mb-2 block text-sm font-medium text-gray-700">
                            City
                          </label>
                          <input
                            type="text"
                            value={kycFormData.addressCity}
                            onChange={(event) => updateKycForm('addressCity', event.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                            placeholder="City"
                          />
                        </div>
                        <div className="pr-1">
                          <label className="mb-2 block text-sm font-medium text-gray-700">
                            State / Region *
                          </label>
                          <ModernDropdown
                            value={kycFormData.addressState}
                            onChange={(value) => updateKycForm('addressState', value)}
                            options={stateOptions}
                            placeholder="Select state"
                            triggerClassName="w-full"
                          />
                        </div>
                        <div>
                          <label className="mb-2 block text-sm font-medium text-gray-700">
                            Postal Code
                          </label>
                          <input
                            type="text"
                            value={kycFormData.addressPostalCode}
                            onChange={(event) => {
                              // Allow digits and hyphens only, format as user types
                              let value = event.target.value.replace(/[^\d-]/g, '');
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
                              updateKycForm('addressPostalCode', value);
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
                            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                            placeholder="07040 or 07040-9998"
                            maxLength="10"
                            pattern="[0-9]{5}(-[0-9]{4})?"
                            title="Enter a valid US ZIP code (12345 or 12345-6789)"
                          />
                        </div>
                        <div>
                          <label className="mb-2 block text-sm font-medium text-gray-700">
                            Country
                          </label>
                          <input
                            type="text"
                            value={kycFormData.addressCountry}
                            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                            placeholder="Country"
                            readOnly
                          />
                        </div>
                      </div>
                    </div>

                  </form>
                </ScrollArea>

                <DialogFooter className="px-8 py-4 border-t border-gray-200">
                  <DialogClose asChild>
                    <button
                      type="button"
                      className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 sm:w-auto"
                    >
                      Cancel
                    </button>
                  </DialogClose>
                  <Button
                    type="submit"
                    form="kyc-form"
                    disabled={kycSubmitting}
                    className="w-full bg-gradient-to-r from-purple-600 to-purple-800 text-white hover:from-purple-700 hover:to-purple-900 disabled:opacity-70 sm:w-auto"
                  >
                    {kycSubmitting ? (
                      <span className="flex items-center gap-2 text-sm">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Submitting…
                      </span>
                    ) : (
                      'Submit KYC Details'
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            {/* Minimal Plaid Connect Section */}
            <div className="bg-white rounded-2xl p-6 mb-4 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-bold text-gray-900">Bank Connections</h2>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsInstitutionSearchOpen(true)}
                    className="flex items-center gap-2 text-blue-600 border-blue-200 hover:bg-blue-50"
                  >
                    <Search className="w-4 h-4" />
                    Search Banks
                  </Button>
                </div>
              </div>
              <p className="text-gray-600 mb-4">Connect your bank account securely via Plaid.</p>
              <div className="space-y-4">
                {/* Custom button that opens confirmation modal */}
                <Button
                  onClick={() => setShowBankConnectionModal(true)}
                  className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold"
                >
                  <CreditCard className="w-5 h-5 mr-2" />
                  Connect Bank Account
                </Button>

                {/* Conditionally render PlaidLink when user confirms - it will auto-open when ready */}
                {shouldOpenPlaid && (
                  <div ref={plaidLinkRef} style={{ display: 'none' }}>
                    <PlaidLink
                      onSuccess={async (...args) => {
                        await handlePlaidSuccess(...args);
                        setShouldOpenPlaid(false);
                        // Refresh connected accounts after successful link
                        try { await refetchUserPlaid(); } catch { }
                        try { await refetchUserTransactions(); } catch { }
                        try { await refetchAllFinancialData(); } catch { }
                      }}
                      onError={(error) => {
                        handlePlaidError(error);
                        setShouldOpenPlaid(false);
                      }}
                    />
                  </div>
                )}

                {/* Bank Connection Confirmation Modal - Full Screen Overlay */}
                {showBankConnectionModal && createPortal(
                  <AnimatePresence mode="wait">
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
                      onClick={() => setShowBankConnectionModal(false)}
                    >
                      <motion.div
                        initial={{ scale: 0.95, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.95, opacity: 0 }}
                        className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex justify-between items-start mb-4">
                          <h3 className="text-xl font-bold text-gray-900">New Bank Account?</h3>
                          <button
                            onClick={() => setShowBankConnectionModal(false)}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        </div>
                        <p className="text-gray-600 mb-6">
                          Are you connecting a new bank account?
                        </p>
                        <div className="flex gap-3">
                          <Button
                            onClick={() => {
                              setShowBankConnectionModal(false);
                              setShouldOpenPlaid(true);
                            }}
                            className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white"
                          >
                            Yes
                          </Button>
                          <Button
                            onClick={() => setShowBankConnectionModal(false)}
                            variant="outline"
                            className="flex-1"
                          >
                            No
                          </Button>
                        </div>
                      </motion.div>
                    </motion.div>
                  </AnimatePresence>,
                  document.body
                )}

                {/* Connected Accounts Summary */}
                <div className="mt-4 mb-4">
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="text-sm text-gray-600">
                      {userPlaidLoading ? 'Loading accounts…' : `${userPlaidAccounts?.length || 0} bank account${(userPlaidAccounts?.length || 0) !== 1 ? 's' : ''} connected`}
                    </div>
                    <div className="text-sm font-semibold text-gray-900">
                      Total Balance: ${(userPlaidTotal || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </div>
                  </div>

                  {/* Error Display */}
                  {userPlaidError && (
                    <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                      <div className="text-sm text-red-600">Failed to load accounts: {userPlaidError}</div>
                    </div>
                  )}

                  {/* Connected Accounts List */}
                  {userPlaidAccounts && userPlaidAccounts.length > 0 ? (
                    <div className="mt-4 space-y-3">
                      {userPlaidAccounts.map((account, idx) => (
                        <div key={account.account_id || account.id || idx} className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow">
                          <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-3 mb-2">
                                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                                  <Building2 className="w-5 h-5 text-blue-600" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="font-semibold text-gray-900 truncate">
                                    {account.institution_name || account.institution?.name || 'Bank'}
                                  </div>
                                  <div className="text-sm text-gray-600 truncate">
                                    {account.name || account.account_name || 'Account'}
                                  </div>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-4 mt-3">
                                <div>
                                  <div className="text-xs text-gray-500 uppercase tracking-wide">Account Type</div>
                                  <div className="text-sm font-medium text-gray-900 capitalize">
                                    {account.type || 'Unknown'} {account.subtype ? `• ${account.subtype}` : ''}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-xs text-gray-500 uppercase tracking-wide">Account Number</div>
                                  <div className="text-sm font-medium text-gray-900">
                                    {(() => {
                                      // Helper function to check if string contains only digits
                                      const isNumeric = (str) => str && /^\d+$/.test(str.toString());

                                      // Helper function to extract last 4 numeric digits from a string
                                      const extractLastFourDigits = (str) => {
                                        if (!str) return null;
                                        const digits = str.toString().match(/\d/g);
                                        if (digits && digits.length >= 4) {
                                          return digits.slice(-4).join('');
                                        }
                                        return null;
                                      };

                                      let lastFour = null;

                                      // Try account.mask first, but only if it's numeric
                                      if (account.mask && isNumeric(account.mask)) {
                                        lastFour = account.mask.toString().slice(-4);
                                      }
                                      // Try account.account_number
                                      else if (account.account_number) {
                                        lastFour = extractLastFourDigits(account.account_number.toString());
                                      }
                                      // Try to extract numeric digits from account_id as last resort
                                      else if (account.account_id) {
                                        lastFour = extractLastFourDigits(account.account_id.toString());
                                      }

                                      // Display with **** prefix to show it's the last 4 digits
                                      if (lastFour) {
                                        return `**** ${lastFour}`;
                                      }

                                      // Fallback
                                      return '**** 0000';
                                    })()}
                                  </div>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-4 mt-3">
                                <div>
                                  <div className="text-xs text-gray-500 uppercase tracking-wide">Current Balance</div>
                                  <div className="text-lg font-bold text-gray-900">
                                    ${(account.balances?.current || account.current_balance || account.balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-xs text-gray-500 uppercase tracking-wide">Available Balance</div>
                                  <div className="text-lg font-bold text-green-600">
                                    ${(account.balances?.available || account.available_balance || account.balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                  </div>
                                </div>
                              </div>

                              {account.is_active !== undefined && (
                                <div className="mt-3">
                                  <div className="text-xs text-gray-500 uppercase tracking-wide">Status</div>
                                  <div className="flex items-center gap-2">
                                    <div className={`w-2 h-2 rounded-full ${account.is_active ? 'bg-green-500' : 'bg-red-500'}`}></div>
                                    <span className="text-sm font-medium text-gray-900">
                                      {account.is_active ? 'Active' : 'Inactive'}
                                    </span>
                                  </div>
                                </div>
                              )}
                            </div>

                            <div className="ml-4 flex flex-col gap-2">
                              <button
                                onClick={async () => {
                                  if (!window.confirm(`Are you sure you want to disconnect ${account.institution_name || account.institution?.name || 'this bank account'}?`)) return;
                                  try {
                                    // Determine the correct Plaid item id
                                    let plaidItemId = account.item_id || null;
                                    if (!plaidItemId) {
                                      // Fallback: fetch items list and find matching item
                                      const itemsRes = await PlaidService.getItems();
                                      let items = [];
                                      const raw = itemsRes?.data;
                                      if (Array.isArray(raw)) items = raw;
                                      else if (Array.isArray(raw?.items)) items = raw.items;
                                      else if (Array.isArray(raw?.data)) items = raw.data;
                                      else if (Array.isArray(itemsRes?.items)) items = itemsRes.items;
                                      else items = [];

                                      const instName = account.institution_name || account.institution?.name || '';
                                      let match = Array.isArray(items) ? items.find(it => (it.institution_name || it.name || it.institution?.name) === instName) : null;
                                      if (!match && Array.isArray(items)) {
                                        const targetAccountId = account.account_id || account.id || '';
                                        match = items.find(it => Array.isArray(it.accounts) && it.accounts.some(a => (a.account_id || a.id) === targetAccountId));
                                      }
                                      plaidItemId = match?.item_id || match?.id || null;
                                    }

                                    if (!plaidItemId) {
                                      return toast.error('Missing Plaid item id for this connection. Please refresh and try again.');
                                    }

                                    const res = await PlaidService.removeItem(plaidItemId);
                                    if (res.success) {
                                      toast.success('Bank account disconnected successfully');
                                      try { await refetchUserPlaid(); } catch { }
                                      // Notify dashboard/widgets to refresh transactions
                                      try { window.dispatchEvent(new CustomEvent('ankfin:transactions:refresh')); } catch { }
                                    } else {
                                      toast.error(res.error || 'Failed to disconnect account');
                                    }
                                  } catch (e) {
                                    toast.error(e?.response?.data?.message || e?.message || 'Failed to disconnect account');
                                  }
                                }}
                                className="px-3 py-2 text-xs font-medium rounded-lg bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 transition-colors"
                              >
                                Disconnect
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : !userPlaidLoading ? (
                    <div className="mt-4 p-6 text-center bg-gray-50 rounded-xl border-2 border-dashed border-gray-300">
                      <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                      <div className="text-sm text-gray-500">No bank accounts connected yet</div>
                      <div className="text-xs text-gray-400 mt-1">Connect your first bank account to get started</div>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Goal-Based Auto-Savings (slim line with toggle) */}
            <div className="bg-gray-100 rounded-xl p-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 bg-purple-600 rounded-full flex items-center justify-center">
                  <Target className="w-3.5 h-3.5 text-white" />
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-gray-900 text-sm">Goal-Based Auto-Savings</div>
                  <div className="text-xs text-gray-500">Automatically allocates surplus funds to your goals</div>
                </div>
                <button
                  onClick={() => setAutoSavingsEnabled(prev => !prev)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full overflow-hidden transition-colors ${autoSavingsEnabled ? 'bg-blue-600' : 'bg-gray-300'
                    }`}
                  aria-label="Toggle Goal-Based Auto-Savings"
                >
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${autoSavingsEnabled ? 'translate-x-[20px]' : 'translate-x-0'
                      }`}
                  />
                </button>
              </div>
            </div>

            {/* Split Engine (with toggle) */}
            <div className="bg-gray-100 rounded-xl p-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 bg-green-500 rounded-full flex items-center justify-center">
                  <Settings className="w-3.5 h-3.5 text-white" />
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-gray-900 text-sm">Split Engine</div>
                  <div className="text-xs text-gray-500">Auto‑distribute income into buckets</div>
                </div>
                <button
                  onClick={() => setSplitEngineEnabled(prev => !prev)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full overflow-hidden transition-colors ${splitEngineEnabled ? 'bg-blue-600' : 'bg-gray-300'
                    }`}
                  aria-label="Toggle Split Engine"
                >
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${splitEngineEnabled ? 'translate-x-[20px]' : 'translate-x-0'
                      }`}
                  />
                </button>
              </div>
            </div>

            {/* Two-Factor Authentication (with toggle) */}
            <div className="bg-gray-100 rounded-xl p-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 bg-purple-600 rounded-full flex items-center justify-center">
                  <Shield className="w-3.5 h-3.5 text-white" />
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-gray-900 text-sm">Two-Factor Authentication</div>
                  <div className="text-xs text-gray-500">Add an extra layer of security to your account</div>
                </div>
                <button
                  onClick={handleToggle2FA}
                  disabled={twoFactorLoading}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full overflow-hidden transition-colors cursor-pointer ${twoFactorEnabled ? 'bg-blue-600' : 'bg-gray-300'
                    } ${twoFactorLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                  aria-label="Toggle Two-Factor Authentication"
                >
                  {twoFactorLoading ? (
                    <Loader2 className="w-4 h-4 text-white animate-spin absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2" />
                  ) : (
                    <span
                      className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${twoFactorEnabled ? 'translate-x-[20px]' : 'translate-x-0'
                        }`}
                    />
                  )}
                </button>
              </div>
            </div>

            {/* Recent Activity Section */}
            <div className="bg-white rounded-2xl p-6 mb-4 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-gray-900">Recent Activity</h2>
              </div>

              <div className="space-y-4">
                {(() => {
                  const dynamicActivity = generateRecentActivity();
                  return dynamicActivity.length === 0 ? (
                    <div className="text-center py-6">
                      <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                        <Clock className="w-6 h-6 text-gray-400" />
                      </div>
                      <h3 className="text-base font-semibold text-gray-900 mb-1">No recent activity</h3>
                      <p className="text-sm text-gray-500">Your recent actions will appear here</p>
                    </div>
                  ) : (
                    dynamicActivity.map((activity) => {
                      const IconComponent = activity.icon;
                      const bgColor = activity.color === 'purple' ? 'bg-gradient-to-r from-purple-600 to-purple-800' :
                        activity.color === 'blue' ? 'bg-blue-500' :
                          activity.color === 'green' ? 'bg-green-500' : 'bg-gray-500';

                      return (
                        <div key={activity.id} className="border border-gray-200 rounded-lg p-3 hover:bg-gray-50 transition-colors">
                          <div className="flex items-start gap-2.5">
                            <div className={`w-8 h-8 ${bgColor} rounded-full flex items-center justify-center flex-shrink-0`}>
                              <IconComponent className="w-4 h-4 text-white" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2 mb-0.5">
                                <div className="font-semibold text-gray-900 text-sm">{activity.title}</div>
                                <div className="text-xs text-gray-500 whitespace-nowrap">{activity.timestamp}</div>
                              </div>
                              <div className="text-xs text-gray-600 mb-1.5">{activity.description}</div>

                              {/* Additional Details - Compact inline format */}
                              {activity.details && (
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                                  {Object.entries(activity.details).slice(0, 3).map(([key, value]) => (
                                    <span key={key} className="text-gray-600">
                                      <span className="text-gray-500">{key.replace(/([A-Z])/g, ' $1').trim().split(' ')[0]}:</span> <span className="font-medium text-gray-900">{value}</span>
                                    </span>
                                  ))}
                                </div>
                              )}

                              {/* Full Timestamp - Compact */}
                              {activity.fullTimestamp && (
                                <div className="mt-1 text-xs text-gray-400 flex items-center gap-1">
                                  <Calendar className="w-3 h-3" />
                                  <span>{activity.fullTimestamp}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  );
                })()}
              </div>
            </div>

          </>
        )}
        {false && (
          <>
            {/* Subscription Section */}
            <div className="bg-white rounded-2xl p-6 mb-4 shadow-sm border border-gray-100">
              <div className="mb-4">
                <h2 className="text-lg font-bold text-gray-900">Subscription</h2>
              </div>

              <div className="bg-gray-50 rounded-xl p-4 mb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Current Plan</div>
                    <div className="text-lg font-bold text-gray-900 capitalize">Freemium</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Expires</div>
                    <div className="text-lg font-bold text-gray-900">
                      {(user?.subscriptionTier || user?.subscription_tier) === 'free' ? 'Never' : 'Check billing'}
                    </div>
                  </div>
                </div>
              </div>

              <p className="text-sm text-gray-600 mb-4">Upgrade to unlock AI autopilot and unlimited buckets.</p>

              <button className="w-full bg-gradient-to-r from-purple-600 to-purple-800 text-white font-semibold py-2.5 px-6 rounded-xl hover:from-purple-700 hover:to-purple-900 transition-all shadow-lg hover:shadow-xl text-sm">
                Upgrade
              </button>
            </div>

          </>
        )}
        {false && (
          <>
            {/* Security Section */}
            <div className="bg-white rounded-2xl p-6 mb-4 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-gray-900">Security</h2>
                <Shield className="w-5 h-5 text-purple-600" />
              </div>

              <div className="space-y-3 mb-4">

                {/* Last Login Card */}
                <div className="bg-purple-50 border border-purple-200 rounded-xl p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-gray-900 text-sm">Last Login</div>
                      <div className="text-xs text-gray-600 mt-1">
                        {user?.lastLogin ? new Date(user.lastLogin).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'numeric',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        }) : user?.last_login ? new Date(user.last_login).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'numeric',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        }) : 'Just now'}
                      </div>
                    </div>
                    <Calendar className="w-5 h-5 text-purple-600" />
                  </div>
                </div>

                {/* Password Reset Card */}
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-gray-900 text-sm">Password</div>
                      <div className="text-xs text-gray-600 mt-1">
                        {user?.passwordChangedAt ?
                          `Last changed ${new Date(user.passwordChangedAt).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })}` :
                          user?.password_changed_at ?
                            `Last changed ${new Date(user.password_changed_at).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })}` :
                            'Password set during registration'
                        }
                      </div>
                    </div>
                    <button
                      onClick={() => setIsPasswordResetOpen(true)}
                      className="px-3 py-1.5 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md text-xs font-medium"
                    >
                      Change Password
                    </button>
                  </div>
                </div>

                {/* Delete Account Card */}
                <div className="bg-red-50 border border-red-200 rounded-xl p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-gray-900 text-sm">Delete Account</div>
                      <div className="text-xs text-gray-600 mt-1">
                        Permanently delete your account and all associated data
                      </div>
                    </div>
                    <button
                      onClick={() => setIsDeleteAccountOpen(true)}
                      className="px-3 py-1.5 bg-gradient-to-r from-red-600 to-red-800 text-white rounded-lg hover:from-red-700 hover:to-red-900 transition-all shadow-sm hover:shadow-md text-xs font-medium"
                    >
                      Delete Account
                    </button>
                  </div>
                </div>
              </div>

            </div>

            {/* Account Actions */}
            <div className="bg-white rounded-2xl p-6 mb-4 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-gray-900">Account</h3>
                  <p className="text-xs text-gray-500 mt-1">Manage your session and sign out</p>
                </div>
                <button
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <LogOut className="w-4 h-4" />
                  {isLoggingOut ? 'Logging out...' : 'Logout'}
                </button>
              </div>
            </div>

            {/* Password Reset Modal */}
            {isPasswordResetOpen && typeof document !== 'undefined' && createPortal(
              <div className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60" onClick={handlePasswordResetCancel}>
                <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      {passwordChangeStep === 'verify' && (
                        <button
                          onClick={() => setPasswordChangeStep('form')}
                          className="text-gray-400 hover:text-gray-600 transition-colors"
                        >
                          <ArrowLeft className="w-5 h-5" />
                        </button>
                      )}
                      <h3 className="text-lg font-bold text-gray-900">
                        {passwordChangeStep === 'form' && 'Change Password'}
                        {passwordChangeStep === 'verify' && 'Verify Email'}
                        {passwordChangeStep === 'success' && 'Password Changed'}
                      </h3>
                    </div>
                    <button
                      onClick={handlePasswordResetCancel}
                      className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Step 1: Password Form */}
                  {passwordChangeStep === 'form' && (
                    <div className="space-y-4">
                      {/* Current Password */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
                        <div className="relative">
                          <input
                            type={showPasswords.current ? "text" : "password"}
                            value={passwordData.currentPassword}
                            onChange={(e) => handlePasswordChange('currentPassword', e.target.value)}
                            className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                            placeholder="Enter current password"
                          />
                          <button
                            type="button"
                            onClick={() => togglePasswordVisibility('current')}
                            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                          >
                            {showPasswords.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      {/* New Password */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                        <div className="relative">
                          <input
                            type={showPasswords.new ? "text" : "password"}
                            value={passwordData.newPassword}
                            onChange={(e) => handlePasswordChange('newPassword', e.target.value)}
                            className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                            placeholder="Enter new password"
                          />
                          <button
                            type="button"
                            onClick={() => togglePasswordVisibility('new')}
                            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                          >
                            {showPasswords.new ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        {passwordData.newPassword && (
                          <div className="mt-2 text-xs">
                            <div className="text-gray-600 mb-1">Password requirements:</div>
                            <div className="space-y-1">
                              <div className={`flex items-center gap-1 ${passwordData.newPassword.length >= 8 ? 'text-green-600' : 'text-gray-400'}`}>
                                <div className={`w-1 h-1 rounded-full ${passwordData.newPassword.length >= 8 ? 'bg-green-600' : 'bg-gray-400'}`}></div>
                                At least 8 characters
                              </div>
                              <div className={`flex items-center gap-1 ${/[A-Z]/.test(passwordData.newPassword) ? 'text-green-600' : 'text-gray-400'}`}>
                                <div className={`w-1 h-1 rounded-full ${/[A-Z]/.test(passwordData.newPassword) ? 'bg-green-600' : 'bg-gray-400'}`}></div>
                                One uppercase letter
                              </div>
                              <div className={`flex items-center gap-1 ${/[a-z]/.test(passwordData.newPassword) ? 'text-green-600' : 'text-gray-400'}`}>
                                <div className={`w-1 h-1 rounded-full ${/[a-z]/.test(passwordData.newPassword) ? 'bg-green-600' : 'bg-gray-400'}`}></div>
                                One lowercase letter
                              </div>
                              <div className={`flex items-center gap-1 ${/\d/.test(passwordData.newPassword) ? 'text-green-600' : 'text-gray-400'}`}>
                                <div className={`w-1 h-1 rounded-full ${/\d/.test(passwordData.newPassword) ? 'bg-green-600' : 'bg-gray-400'}`}></div>
                                One number
                              </div>
                              <div className={`flex items-center gap-1 ${/[!@#$%^&*(),.?":{}|<>]/.test(passwordData.newPassword) ? 'text-green-600' : 'text-gray-400'}`}>
                                <div className={`w-1 h-1 rounded-full ${/[!@#$%^&*(),.?":{}|<>]/.test(passwordData.newPassword) ? 'bg-green-600' : 'bg-gray-400'}`}></div>
                                One special character
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Confirm Password */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
                        <div className="relative">
                          <input
                            type={showPasswords.confirm ? "text" : "password"}
                            value={passwordData.confirmPassword}
                            onChange={(e) => handlePasswordChange('confirmPassword', e.target.value)}
                            className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                            placeholder="Confirm new password"
                          />
                          <button
                            type="button"
                            onClick={() => togglePasswordVisibility('confirm')}
                            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                          >
                            {showPasswords.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        {passwordData.confirmPassword && (
                          <div className={`mt-1 text-xs ${passwordData.newPassword === passwordData.confirmPassword ? 'text-green-600' : 'text-red-600'}`}>
                            {passwordData.newPassword === passwordData.confirmPassword ? '✓ Passwords match' : '✗ Passwords do not match'}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Step 2: Email Verification */}
                  {passwordChangeStep === 'verify' && (
                    <div className="space-y-4">
                      <div className="text-center py-4">
                        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                          <Mail className="w-8 h-8 text-blue-600" />
                        </div>
                        <h4 className="text-lg font-semibold text-gray-900 mb-2">Check Your Email</h4>
                        <p className="text-sm text-gray-600 mb-4">
                          We've sent a verification code to <span className="font-medium text-gray-900">{user?.email || user?.email_address}</span>
                        </p>
                        <p className="text-xs text-gray-500 mb-6">
                          Enter the 6-digit code from your email to complete the password change.
                        </p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Verification Code</label>
                        <input
                          type="text"
                          value={verificationCode}
                          onChange={(e) => setVerificationCode(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm text-center text-lg tracking-widest"
                          placeholder="000000"
                          maxLength="6"
                        />
                      </div>

                      <div className="text-center">
                        <button
                          onClick={() => {
                            // Resend verification email
                            handlePasswordReset();
                          }}
                          className="text-sm text-blue-600 hover:text-blue-800 underline"
                        >
                          Didn't receive the email? Resend code
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Step 3: Success */}
                  {passwordChangeStep === 'success' && (
                    <div className="space-y-4">
                      <div className="text-center py-4">
                        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                          <CheckCircle className="w-8 h-8 text-green-600" />
                        </div>
                        <h4 className="text-lg font-semibold text-gray-900 mb-2">Password Changed Successfully!</h4>
                        <p className="text-sm text-gray-600">
                          Your password has been updated securely with email verification.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  {passwordChangeStep === 'form' && (
                    <div className="flex gap-3 mt-6">
                      <button
                        onClick={handlePasswordResetCancel}
                        className="flex-1 px-4 py-2 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-lg hover:from-gray-600 hover:to-gray-700 transition-all shadow-sm hover:shadow-md text-sm font-medium"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handlePasswordReset}
                        disabled={passwordResetLoading}
                        className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        {passwordResetLoading ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            Sending Email...
                          </>
                        ) : (
                          'Send Verification Email'
                        )}
                      </button>
                    </div>
                  )}

                  {passwordChangeStep === 'verify' && (
                    <div className="flex gap-3 mt-6">
                      <button
                        onClick={handlePasswordResetCancel}
                        className="flex-1 px-4 py-2 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-lg hover:from-gray-600 hover:to-gray-700 transition-all shadow-sm hover:shadow-md text-sm font-medium"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleVerificationSubmit}
                        disabled={verificationLoading || verificationCode.length < 4}
                        className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        {verificationLoading ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            Verifying...
                          </>
                        ) : (
                          'Verify & Change Password'
                        )}
                      </button>
                    </div>
                  )}

                  {passwordChangeStep === 'success' && (
                    <div className="flex gap-3 mt-6">
                      <button
                        onClick={handlePasswordResetCancel}
                        className="w-full px-4 py-2 bg-gradient-to-r from-green-600 to-green-800 text-white rounded-lg hover:from-green-700 hover:to-green-900 transition-all shadow-sm hover:shadow-md text-sm font-medium"
                      >
                        Close
                      </button>
                    </div>
                  )}
                </div>
              </div>,
              document.body
            )}

            {/* Delete Account Modal */}
            {isDeleteAccountOpen && createPortal(
              <AnimatePresence>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
                  onClick={handleDeleteAccountCancel}
                >
                  <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                    className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                          <Shield className="w-5 h-5 text-red-600" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900">Delete Account</h3>
                      </div>
                      <button
                        onClick={handleDeleteAccountCancel}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                        <p className="text-sm text-gray-700 mb-2">
                          <strong className="text-red-600">Warning:</strong> This action cannot be undone.
                        </p>
                        <p className="text-xs text-gray-600">
                          Permanently deleting your account will remove all your data including transactions, goals, bills, and other associated information.
                        </p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Enter your password to confirm
                        </label>
                        <div className="relative">
                          <input
                            type={showDeletePassword ? "text" : "password"}
                            value={deleteAccountPassword}
                            onChange={(e) => setDeleteAccountPassword(e.target.value)}
                            className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent text-sm"
                            placeholder="Enter your current password"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => setShowDeletePassword(!showDeletePassword)}
                            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                          >
                            {showDeletePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-3 mt-6">
                      <button
                        onClick={handleDeleteAccountCancel}
                        className="flex-1 px-4 py-2 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-lg hover:from-gray-600 hover:to-gray-700 transition-all shadow-sm hover:shadow-md text-sm font-medium"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleDeleteAccount}
                        disabled={deleteAccountLoading || !deleteAccountPassword}
                        className="flex-1 px-4 py-2 bg-gradient-to-r from-red-600 to-red-800 text-white rounded-lg hover:from-red-700 hover:to-red-900 transition-all shadow-sm hover:shadow-md text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        {deleteAccountLoading ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            Deleting...
                          </>
                        ) : (
                          'Delete Account'
                        )}
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              </AnimatePresence>,
              document.body
            )}

            {/* Disable 2FA Modal */}
            {isDisable2FAModalOpen && createPortal(
              <AnimatePresence>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
                  onClick={handleDisable2FACancel}
                >
                  <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                    className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                          <Shield className="w-5 h-5 text-purple-600" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900">Disable Two-Factor Authentication</h3>
                      </div>
                      <button
                        onClick={handleDisable2FACancel}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                        <p className="text-sm text-gray-700 mb-2">
                          <strong className="text-yellow-600">Warning:</strong> Disabling two-factor authentication will reduce your account security.
                        </p>
                        <p className="text-xs text-gray-600">
                          You'll need to enter your password to confirm this action.
                        </p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Enter your password to confirm
                        </label>
                        <div className="relative">
                          <input
                            type={showDisable2FAPassword ? "text" : "password"}
                            value={disable2FAPassword}
                            onChange={(e) => setDisable2FAPassword(e.target.value)}
                            onKeyDown={(e) => {
                              // Trigger disable when Enter is pressed and password is entered
                              if (e.key === 'Enter' && disable2FAPassword && !disable2FALoading) {
                                e.preventDefault();
                                handleDisable2FA();
                              }
                            }}
                            className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                            placeholder="Enter your current password"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => setShowDisable2FAPassword(!showDisable2FAPassword)}
                            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                          >
                            {showDisable2FAPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-3 mt-6">
                      <button
                        onClick={handleDisable2FACancel}
                        className="flex-1 px-4 py-2 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-lg hover:from-gray-600 hover:to-gray-700 transition-all shadow-sm hover:shadow-md text-sm font-medium"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleDisable2FA}
                        disabled={disable2FALoading || !disable2FAPassword}
                        className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        {disable2FALoading ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            Disabling...
                          </>
                        ) : (
                          'Disable 2FA'
                        )}
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              </AnimatePresence>,
              document.body
            )}

            {/* Success Message */}
            {passwordResetSuccess && (
              <div className="fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 flex items-center gap-2">
                <CheckCircle className="w-5 h-5" />
                Password updated successfully!
              </div>
            )}

            {/* Activity Modal */}
            {isActivityModalOpen && typeof document !== 'undefined' && createPortal(
              <div className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60" onClick={handleCloseActivityModal}>
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden" onClick={(e) => e.stopPropagation()}
                >
                  {/* Modal Header */}
                  <div className="bg-gradient-to-r from-purple-600 to-purple-800 text-white p-6">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xl font-bold">All Recent Activity</h2>
                      <button
                        onClick={handleCloseActivityModal}
                        className="text-white hover:text-gray-200 transition-colors"
                      >
                        <X className="w-6 h-6" />
                      </button>
                    </div>
                  </div>

                  {/* Modal Content */}
                  <div className="p-6 max-h-[60vh] overflow-y-auto">
                    <div className="space-y-4">
                      {(() => {
                        // Generate more comprehensive activity data
                        const allActivities = [
                          {
                            id: 1,
                            type: 'profile',
                            title: 'Updated profile details',
                            description: 'Profile information changed',
                            timestamp: '1d ago',
                            icon: UserIcon,
                            color: 'purple'
                          },
                          {
                            id: 2,
                            type: 'security',
                            title: 'Logged in',
                            description: 'Successful authentication',
                            timestamp: '1h ago',
                            icon: Shield,
                            color: 'blue'
                          },
                          {
                            id: 3,
                            type: 'subscription',
                            title: 'Subscription active',
                            description: `${user?.subscriptionTier || user?.subscription_tier || 'premium'} plan`,
                            timestamp: '2w ago',
                            icon: Settings,
                            color: 'purple'
                          },
                          {
                            id: 4,
                            type: 'security',
                            title: 'Password changed',
                            description: 'Account security updated',
                            timestamp: '1w ago',
                            icon: Lock,
                            color: 'green'
                          },
                          {
                            id: 5,
                            type: 'profile',
                            title: 'Profile picture updated',
                            description: 'Avatar image changed',
                            timestamp: '3d ago',
                            icon: Camera,
                            color: 'purple'
                          }
                        ];

                        return allActivities.map((activity) => {
                          const IconComponent = activity.icon;
                          const colorClasses = {
                            purple: 'bg-purple-100 text-purple-600',
                            blue: 'bg-blue-100 text-blue-600',
                            green: 'bg-green-100 text-green-600'
                          };

                          return (
                            <motion.div
                              key={activity.id}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: activity.id * 0.1 }}
                              className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                            >
                              <div className={`w-10 h-10 ${colorClasses[activity.color]} rounded-full flex items-center justify-center flex-shrink-0`}>
                                <IconComponent className="w-5 h-5" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <h3 className="font-semibold text-gray-900 text-sm">{activity.title}</h3>
                                <p className="text-gray-600 text-xs mt-1">{activity.description}</p>
                              </div>
                              <div className="text-xs text-gray-500 flex-shrink-0">
                                {activity.timestamp}
                              </div>
                            </motion.div>
                          );
                        });
                      })()}
                    </div>
                  </div>

                  {/* Modal Footer */}
                  <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
                    <div className="flex justify-end">
                      <button
                        onClick={handleCloseActivityModal}
                        className="bg-gradient-to-r from-purple-600 to-purple-800 text-white px-6 py-2 rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all font-medium text-sm"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </motion.div>
              </div>,
              document.body
            )}
          </>
        )}

        {/* Institution Search Modal */}
        <InstitutionSearchModal
          isOpen={isInstitutionSearchOpen}
          onClose={() => setIsInstitutionSearchOpen(false)}
        />

        {/* Mortgage Modal */}
        {showMortgageModal && typeof document !== 'undefined' && createPortal(
          <div className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60" onClick={() => setShowMortgageModal(false)}>
            <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[80vh] overflow-hidden border border-gray-200" onClick={(e) => e.stopPropagation()}>
              {/* Modal Header */}
              <div className="bg-white border-b border-gray-200 p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-gray-900">💳 Mortgage & Liabilities</h2>
                  <button
                    onClick={() => setShowMortgageModal(false)}
                    className="text-gray-600 hover:bg-gray-100 rounded-md p-1 transition-colors"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>
              </div>

              {/* Modal Content */}
              <div className="p-6 max-h-[60vh] overflow-y-auto">
                {!mortgageData && !mortgageLoading && (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <CreditCard className="w-8 h-8 text-gray-700" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Load Mortgage Data</h3>
                    <p className="text-gray-600 mb-6">Click the button below to fetch your mortgage and liabilities information from connected accounts.</p>
                    <button
                      onClick={fetchMortgageData}
                      className="bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-300 px-6 py-2 rounded-lg transition-all font-medium"
                    >
                      Load Mortgage Data
                    </button>
                  </div>
                )}

                {mortgageLoading && (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading mortgage and liabilities data...</p>
                  </div>
                )}

                {mortgageData && (
                  <div className="space-y-6">
                    {mortgageData.available === false ? (
                      <div className="text-center py-8">
                        <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                          <CreditCard className="w-8 h-8 text-yellow-600" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">Feature Coming Soon</h3>
                        <p className="text-gray-600 mb-4">{mortgageData.message}</p>
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                          <p className="text-sm text-blue-800">
                            <strong>Note:</strong> The mortgage and liabilities data feature is currently being developed.
                            This will allow you to view your credit cards, mortgages, and student loans from your connected bank accounts.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-4">
                          <div className="flex items-center gap-2 mb-2">
                            <CreditCard className="w-5 h-5 text-green-600" />
                            <h4 className="font-semibold text-green-900">Mortgage & Liabilities Data</h4>
                          </div>
                          <p className="text-sm text-green-700">
                            Successfully loaded from Plaid Item ID: <code className="bg-green-100 px-2 py-1 rounded text-xs">{mortgageData.plaidItemId}</code>
                          </p>
                        </div>

                        {/* Display actual liabilities data */}
                        <div className="space-y-4">
                          {mortgageData.liabilities && Array.isArray(mortgageData.liabilities) && mortgageData.liabilities.length > 0 ? (
                            mortgageData.liabilities.map((liability, index) => (
                              <div key={index} className="bg-white border border-gray-200 rounded-xl p-4">
                                <div className="flex items-center justify-between mb-2">
                                  <h5 className="font-semibold text-gray-900">{liability.type || 'Liability'}</h5>
                                  <span className="text-sm text-gray-500">{liability.account_id || 'N/A'}</span>
                                </div>
                                <div className="grid grid-cols-2 gap-4 text-sm">
                                  <div>
                                    <span className="text-gray-600">Current Balance:</span>
                                    <p className="font-semibold text-gray-900">
                                      ${liability.balance?.current || liability.current_balance || '0.00'}
                                    </p>
                                  </div>
                                  <div>
                                    <span className="text-gray-600">Available Credit:</span>
                                    <p className="font-semibold text-gray-900">
                                      ${liability.balance?.available || liability.available_credit || 'N/A'}
                                    </p>
                                  </div>
                                  {liability.apr && (
                                    <div>
                                      <span className="text-gray-600">APR:</span>
                                      <p className="font-semibold text-gray-900">{liability.apr}%</p>
                                    </div>
                                  )}
                                  {liability.minimum_payment && (
                                    <div>
                                      <span className="text-gray-600">Min Payment:</span>
                                      <p className="font-semibold text-gray-900">${liability.minimum_payment}</p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-center">
                              <p className="text-yellow-800">No liabilities data found for this account.</p>
                            </div>
                          )}
                        </div>

                        {/* Raw data for debugging */}
                        <details className="mt-4">
                          <summary className="cursor-pointer text-sm text-gray-600 hover:text-gray-800">
                            View Raw Data
                          </summary>
                          <pre className="bg-gray-100 rounded-lg p-4 text-xs overflow-x-auto mt-2">
                            {JSON.stringify(mortgageData, null, 2)}
                          </pre>
                        </details>

                        <div className="flex justify-end mt-4">
                          <button
                            onClick={fetchMortgageData}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-all font-medium text-sm"
                          >
                            Refresh Data
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

        {/* Recurring Transactions Modal */}
        {showRecurringModal && typeof document !== 'undefined' && createPortal(
          <div className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60" onClick={() => setShowRecurringModal(false)}>
            <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[80vh] overflow-hidden border border-gray-200" onClick={(e) => e.stopPropagation()}>
              {/* Modal Header */}
              <div className="bg-white border-b border-gray-200 p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-gray-900">♻ Recurring Transactions</h2>
                  <button
                    onClick={() => setShowRecurringModal(false)}
                    className="text-gray-600 hover:bg-gray-100 rounded-md p-1 transition-colors"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>
              </div>

              {/* Modal Content */}
              <div className="p-6 max-h-[60vh] overflow-y-auto">
                {!recurringData && !recurringLoading && (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Clock className="w-8 h-8 text-gray-700" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Load Recurring Transactions</h3>
                    <p className="text-gray-600 mb-6">Click the button below to fetch your recurring transaction streams (bills/subscriptions) from connected accounts.</p>
                    <button
                      onClick={fetchRecurringData}
                      className="bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-300 px-6 py-2 rounded-lg transition-all font-medium"
                    >
                      Load Recurring Data
                    </button>
                  </div>
                )}

                {recurringLoading && (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading recurring transactions data...</p>
                  </div>
                )}

                {recurringData && (
                  <div className="space-y-6">
                    {recurringData.available === false ? (
                      <div className="text-center py-8">
                        <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                          <Clock className="w-8 h-8 text-yellow-600" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">Feature Coming Soon</h3>
                        <p className="text-gray-600 mb-4">{recurringData.message}</p>
                        {recurringData.description && (
                          <p className="text-gray-500 text-sm mb-4">{recurringData.description}</p>
                        )}
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                          <p className="text-sm text-blue-800">
                            <strong>Note:</strong> The recurring transactions feature is currently being developed.
                            This will allow you to view your recurring bills, subscriptions, and salary payments from your connected bank accounts.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-4">
                          <div className="flex items-center gap-2 mb-2">
                            <Clock className="w-5 h-5 text-green-600" />
                            <h4 className="font-semibold text-green-900">Recurring Transactions Data</h4>
                          </div>
                          <p className="text-sm text-green-700">
                            Successfully loaded from Plaid Item ID: <code className="bg-green-100 px-2 py-1 rounded text-xs">{recurringData.plaidItemId}</code>
                          </p>
                        </div>

                        {/* Display actual recurring transactions data */}
                        <div className="space-y-4">
                          {/* Inflow streams (salary, income) */}
                          {recurringData.inflow_streams && Array.isArray(recurringData.inflow_streams) && recurringData.inflow_streams.length > 0 && (
                            <div>
                              <h5 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                                Income Streams
                              </h5>
                              <div className="space-y-3">
                                {recurringData.inflow_streams.map((stream, index) => (
                                  <div key={index} className="bg-white border border-gray-200 rounded-xl p-4">
                                    <div className="flex items-center justify-between mb-2">
                                      <h6 className="font-medium text-gray-900">{stream.description || 'Income Stream'}</h6>
                                      <span className="text-sm text-green-600 font-semibold">
                                        ${stream.average_amount || stream.amount || '0.00'}
                                      </span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                      <div>
                                        <span className="text-gray-600">Frequency:</span>
                                        <p className="font-medium text-gray-900">{stream.frequency || 'Unknown'}</p>
                                      </div>
                                      <div>
                                        <span className="text-gray-600">Account:</span>
                                        <p className="font-medium text-gray-900">{stream.account_id || 'N/A'}</p>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Outflow streams (bills, subscriptions) */}
                          {recurringData.outflow_streams && Array.isArray(recurringData.outflow_streams) && recurringData.outflow_streams.length > 0 && (
                            <div>
                              <h5 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                                <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                                Recurring Bills & Subscriptions
                              </h5>
                              <div className="space-y-3">
                                {recurringData.outflow_streams.map((stream, index) => (
                                  <div key={index} className="bg-white border border-gray-200 rounded-xl p-4">
                                    <div className="flex items-center justify-between mb-2">
                                      <h6 className="font-medium text-gray-900">{stream.description || 'Recurring Bill'}</h6>
                                      <span className="text-sm text-red-600 font-semibold">
                                        -${stream.average_amount || stream.amount || '0.00'}
                                      </span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                      <div>
                                        <span className="text-gray-600">Frequency:</span>
                                        <p className="font-medium text-gray-900">{stream.frequency || 'Unknown'}</p>
                                      </div>
                                      <div>
                                        <span className="text-gray-600">Account:</span>
                                        <p className="font-medium text-gray-900">{stream.account_id || 'N/A'}</p>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* If no streams found */}
                          {(!recurringData.inflow_streams || recurringData.inflow_streams.length === 0) &&
                            (!recurringData.outflow_streams || recurringData.outflow_streams.length === 0) && (
                              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-center">
                                <p className="text-yellow-800">No recurring transactions found for this account.</p>
                              </div>
                            )}
                        </div>

                        {/* Raw data for debugging */}
                        <details className="mt-4">
                          <summary className="cursor-pointer text-sm text-gray-600 hover:text-gray-800">
                            View Raw Data
                          </summary>
                          <pre className="bg-gray-100 rounded-lg p-4 text-xs overflow-x-auto mt-2">
                            {JSON.stringify(recurringData, null, 2)}
                          </pre>
                        </details>

                        <div className="flex justify-end mt-4">
                          <button
                            onClick={fetchRecurringData}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-all font-medium text-sm"
                          >
                            Refresh Data
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
      </div>
    </PageWrapper >
  );
  // } catch (error) {
  //   console.error('❌ User component rendering error:', error);
  //   return (
  //     <div className="min-h-screen p-4 bg-[#f2ebfa] flex items-center justify-center">
  //       <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 text-center max-w-md">
  //         <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
  //           <UserIcon className="w-8 h-8 text-red-500" />
  //         </div>
  //         <h2 className="text-xl font-bold text-gray-900 mb-2">Something went wrong</h2>
  //         <p className="text-gray-600 mb-6">There was an error loading the user page.</p>
  //         <button 
  //           onClick={() => window.location.reload()}
  //           className="bg-gradient-to-r from-purple-600 to-purple-800 text-white px-6 py-2 rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md"
  //         >
  //           Reload Page
  //         </button>
  //       </div>
  //     </div>
  //   );
  // }
}


