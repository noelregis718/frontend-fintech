import React, { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User as UserIcon, Lock, CreditCard } from 'lucide-react';
import { useAuth } from '../services/auth/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'react-hot-toast';

// UI Components
import { Button } from '../components/ui/button';
import PageWrapper from '../components/layout/PageWrapper';

// User Sub-components
import KycModal from '../components/user/KycModal';
import MortgageLiabilitiesModal from '../components/user/MortgageLiabilitiesModal';
import RecurringTransactionsModal from '../components/user/RecurringTransactionsModal';
import ProfileSettingsSection from '../components/user/ProfileSettingsSection';
import SecuritySection from '../components/user/SecuritySection';
import BankAccountsSection from '../components/user/BankAccountsSection';
import MemorizationSettingsSection from '../components/user/MemorizationSettingsSection';
import RecentActivitySection from '../components/user/RecentActivitySection';
import KycSection from '../components/user/KycSection';
import AccountSection from '../components/user/AccountSection';

// Layout Components
import UserSidebar from '../components/user/layout/UserSidebar';
import UserPageHeader from '../components/user/layout/UserPageHeader';
import UserContentHeader from '../components/user/layout/UserContentHeader';
import UserModals from '../components/user/layout/UserModals';

// Custom Hooks
import { useUserKyc } from '../hooks/user/useUserKyc';
import { useUserProfile } from '../hooks/user/useUserProfile';
import { useUserSecurity } from '../hooks/user/useUserSecurity';
import { useUserFinancial } from '../hooks/user/useUserFinancial';

// Plaid
import PlaidLink from '../components/plaid/PlaidLink';
import InstitutionSearchModal from '../components/plaid/InstitutionSearchModal';

// Constants
import {
  UNIT_SOURCE_OF_INCOME_OPTIONS,
  UNIT_OCCUPATION_OPTIONS,
  UNIT_ANNUAL_INCOME_OPTIONS,
  US_STATE_OPTIONS,
  ZIP_CODE_REGEX
} from '../components/user/UserConstants';

export default function User() {
  const authContext = useAuth();
  const { user, isAuthenticated, loading, logout } = authContext || {};
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const location = useLocation();
  // Redesigned layout state
  const [openPanel, setOpenPanel] = React.useState(location.state?.activeTab || 'userDetails');
  const [isDetailsBlurred, setIsDetailsBlurred] = React.useState(true);
  const [recentActivity, setRecentActivity] = React.useState([]);

  // --- Logic Domain: Security ---
  const security = useUserSecurity(
    isAuthenticated,
    user,
    navigate,
    logout,
    setRecentActivity,
    Lock
  );

  const {
    twoFactorEnabled, twoFactorLoading,
    setIsPasswordResetOpen,
    setIsDeleteAccountOpen,
    load2FAStatus,
    handleToggle2FA
  } = security;

  // --- Logic Domain: Profile ---
  const profile = useUserProfile(
    isAuthenticated,
    user,
    security.setTwoFactorEnabled,
    setRecentActivity,
    UserIcon,
    ZIP_CODE_REGEX,
    toast
  );

  const {
    profileData,
    setProfileData,
    originalProfileData,
    isEditingProfile,
    setIsEditingProfile,
    isSavingProfile,
    avatarImage,
    loadUserProfile,
    handleProfileChange,
    handleProfileEdit,
    handleProfileSave,
    handleProfileCancel,
    handleImageUpload,
    handleRemoveImage,
    payFrequencyOpen, setPayFrequencyOpen,
    riskToleranceOpen, setRiskToleranceOpen,
    themeOpen, setThemeOpen,
    savingsStrategyOpen, setSavingsStrategyOpen,
    budgetingMethodOpen, setBudgetingMethodOpen,
  } = profile;

  // --- Logic Domain: KYC ---
  const kyc = useUserKyc(
    isAuthenticated,
    user,
    profileData,
    loadUserProfile,
    UNIT_SOURCE_OF_INCOME_OPTIONS,
    UNIT_OCCUPATION_OPTIONS,
    UNIT_ANNUAL_INCOME_OPTIONS,
    US_STATE_OPTIONS,
    ZIP_CODE_REGEX,
    toast
  );

  const {
    kycStatus,
    kycStatusLoading,
    kycFormData,
    loadKYCStatus,
    handleOpenKycForm,
    handleKycSubmit
  } = kyc;

  // --- Logic Domain: Financial & Plaid ---
  const financial = useUserFinancial(isAuthenticated, setRecentActivity, CreditCard, toast);

  const {
    userPlaidAccounts,
    userPlaidTotal,
    userPlaidLoading,
    userPlaidError,
    refetchUserPlaid,
    refetchUserTransactions,
    refetchAllFinancialData,
    handlePlaidSuccess,
    handlePlaidError,
    isInstitutionSearchOpen, setIsInstitutionSearchOpen,
    showBankConnectionModal, setShowBankConnectionModal,
    shouldOpenPlaid, setShouldOpenPlaid,
    plaidLinkRef,
    showMortgageModal, setShowMortgageModal,
    showRecurringModal, setShowRecurringModal,
    mortgageData,
    recurringData,
    mortgageLoading,
    recurringLoading,
    memoryEnabled,
    memoryLoading,
    isClearingMemory,
    handleToggleMemory,
    loadMemorySettings,
    fetchMortgageData,
    fetchRecurringData
  } = financial;

  // Initialize data
  useEffect(() => {
    if (location.state?.activeTab) {
      setOpenPanel(location.state.activeTab);
    }
  }, [location.state]);

  useEffect(() => {
    if (isAuthenticated && !loading) {
      loadUserProfile();
      loadKYCStatus();
      loadMemorySettings();
      load2FAStatus();
    }
  }, [isAuthenticated, loading, loadUserProfile, loadKYCStatus, loadMemorySettings, load2FAStatus]);

  // Auto-trigger PlaidLink when user confirms
  useEffect(() => {
    if (shouldOpenPlaid) {
      const timer = setTimeout(() => {
        const plaidButton = plaidLinkRef.current?.querySelector('button');
        if (plaidButton) {
          plaidButton.click();
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [shouldOpenPlaid]);

  // Reset blur when panel changes
  useEffect(() => {
    if (openPanel === 'userDetails') {
      setIsDetailsBlurred(true);
    }
  }, [openPanel]);

  const handleLogout = async () => {
    if (!logout) {
      navigate('/');
      return;
    }
    try {
      await logout();
      navigate('/');
    } catch (e) {
      navigate('/');
    }
  };

  const handleCameraClick = () => {
    fileInputRef.current?.click();
  };

  // Activity modal state (still local as it's UI specific)
  const [isActivityModalOpen, setIsActivityModalOpen] = React.useState(false);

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

  if (!isAuthenticated) {
    return (
      <PageWrapper contentClassName="flex items-center justify-center">
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 shadow-sm border border-gray-100 dark:border-gray-800 text-center max-w-md">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <UserIcon className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Authentication Required</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">Please log in to view your profile.</p>
          <Button
            onClick={() => navigate('/login')}
            className="w-full bg-gradient-to-r from-purple-600 to-purple-800 text-white"
          >
            Go to Login
          </Button>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper
      wrapperClassName="bg-[#F5F5FA] min-h-screen px-6 pt-3 pb-4 flex flex-col"
      contentClassName="flex flex-col flex-1"
    >
      <div className="w-full flex flex-col flex-1">
        <UserPageHeader
          profileData={profileData}
          avatarImage={avatarImage}
          handleCameraClick={handleCameraClick}
          handleRemoveImage={handleRemoveImage}
        />

        <div className="flex flex-col lg:flex-row bg-white rounded-3xl border border-gray-200 overflow-hidden shadow-sm mt-2 flex-1 min-h-[600px]">
          <UserSidebar
            openPanel={openPanel}
            setOpenPanel={setOpenPanel}
          />

          <main className="flex-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={openPanel}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex-1 flex flex-col"
              >
                <UserContentHeader
                  openPanel={openPanel}
                  setIsInstitutionSearchOpen={setIsInstitutionSearchOpen}
                  isDetailsBlurred={isDetailsBlurred}
                  setIsDetailsBlurred={setIsDetailsBlurred}
                  isEditingProfile={isEditingProfile}
                  handleProfileEdit={handleProfileEdit}
                  handleProfileSave={handleProfileSave}
                  handleProfileCancel={handleProfileCancel}
                  isSavingProfile={isSavingProfile}
                />

                <div className="mt-6">
                  <div className="p-6 flex-1 overflow-y-auto">
                    {openPanel === 'userDetails' && (
                      <ProfileSettingsSection
                        profileData={profileData}
                        setProfileData={setProfileData}
                        originalProfileData={originalProfileData}
                        isEditingProfile={isEditingProfile}
                        setIsEditingProfile={setIsEditingProfile}
                        isSavingProfile={isSavingProfile}
                        isDetailsBlurred={isDetailsBlurred}
                        setIsDetailsBlurred={setIsDetailsBlurred}
                        handleProfileChange={handleProfileChange}
                        handleProfileEdit={handleProfileEdit}
                        handleProfileSave={handleProfileSave}
                        handleProfileCancel={handleProfileCancel}
                        payFrequencyOpen={payFrequencyOpen}
                        setPayFrequencyOpen={setPayFrequencyOpen}
                        riskToleranceOpen={riskToleranceOpen}
                        setRiskToleranceOpen={setRiskToleranceOpen}
                        savingsStrategyOpen={savingsStrategyOpen}
                        setSavingsStrategyOpen={setSavingsStrategyOpen}
                        budgetingMethodOpen={budgetingMethodOpen}
                        setBudgetingMethodOpen={setBudgetingMethodOpen}
                        user={user}
                      />
                    )}

                    {openPanel === 'kyc' && (
                      <KycSection
                        isAuthenticated={isAuthenticated}
                        kycStatus={kycStatus}
                        kycStatusLoading={kycStatusLoading}
                        handleOpenKycForm={handleOpenKycForm}
                        user={user}
                      />
                    )}

                    {openPanel === 'bank' && (
                      <BankAccountsSection
                        userPlaidAccounts={userPlaidAccounts}
                        userPlaidLoading={userPlaidLoading}
                        userPlaidTotal={userPlaidTotal}
                        userPlaidError={userPlaidError}
                        handlePlaidSuccess={handlePlaidSuccess}
                        handlePlaidError={handlePlaidError}
                        refetchUserPlaid={refetchUserPlaid}
                        refetchUserTransactions={refetchUserTransactions}
                        refetchAllFinancialData={refetchAllFinancialData}
                      />
                    )}

                    {openPanel === 'activity' && (
                      <RecentActivitySection
                        recentActivity={recentActivity}
                        setIsActivityModalOpen={setIsActivityModalOpen}
                      />
                    )}

                    {openPanel === 'security' && (
                      <SecuritySection
                        user={user}
                        twoFactorEnabled={twoFactorEnabled}
                        twoFactorLoading={twoFactorLoading}
                        handleToggle2FA={handleToggle2FA}
                        setIsPasswordResetOpen={setIsPasswordResetOpen}
                        setIsDeleteAccountOpen={setIsDeleteAccountOpen}
                      />
                    )}

                    {openPanel === 'account' && (
                      <AccountSection
                        user={user}
                        setIsDeleteAccountOpen={setIsDeleteAccountOpen}
                        logout={handleLogout}
                      />
                    )}

                    {openPanel === 'memory' && (
                      <MemorizationSettingsSection
                        memoryEnabled={memoryEnabled}
                        memoryLoading={memoryLoading}
                        handleToggleMemory={handleToggleMemory}
                        isClearingMemory={isClearingMemory}
                      />
                    )}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* Modals & Portal elements */}
        <UserModals
          security={security}
          kyc={kyc}
          financial={financial}
          isActivityModalOpen={isActivityModalOpen}
          setIsActivityModalOpen={setIsActivityModalOpen}
        />

        <KycModal
          isOpen={kyc.isKycFormOpen}
          onOpenChange={(open) => kyc.setIsKycFormOpen(open)}
          kycStatus={kycStatus}
          kycFormData={kycFormData}
          updateKycForm={kyc.updateKycForm}
          handleKycIdTypeChange={kyc.handleKycIdTypeChange}
          handleKycSubmit={handleKycSubmit}
          kycSubmitting={kyc.kycSubmitting}
        />

        <MortgageLiabilitiesModal
          isOpen={showMortgageModal}
          onClose={() => setShowMortgageModal(false)}
          mortgageData={mortgageData}
          mortgageLoading={mortgageLoading}
          fetchMortgageData={fetchMortgageData}
        />

        <RecurringTransactionsModal
          isOpen={showRecurringModal}
          onClose={() => setShowRecurringModal(false)}
          recurringData={recurringData}
          recurringLoading={recurringLoading}
          fetchRecurringData={fetchRecurringData}
        />

        <InstitutionSearchModal
          isOpen={isInstitutionSearchOpen}
          onClose={() => setIsInstitutionSearchOpen(false)}
        />

        {/* Hidden inputs & background elements */}
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          accept="image/*"
          onChange={handleImageUpload}
        />

        {/* Plaid Link component - Hidden but available for ref access */}
        <PlaidLink
          ref={plaidLinkRef}
          className="hidden"
          onSuccess={financial.handlePlaidSuccess}
          onExit={financial.handlePlaidExit}
          onError={financial.handlePlaidError}
        />
      </div>
    </PageWrapper>
  );
}
