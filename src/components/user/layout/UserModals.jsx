import React from 'react';
import { Lock, Eye, EyeOff, Loader2, AlertTriangle, ShieldCheck } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogBody,
    DialogFooter,
    DialogClose,
} from '../../ui/dialog';
import { Button } from '../../ui/button';
import KycModal from '../KycModal';
import MortgageLiabilitiesModal from '../MortgageLiabilitiesModal';
import RecurringTransactionsModal from '../RecurringTransactionsModal';
import InstitutionSearchModal from '../../plaid/InstitutionSearchModal';

const UserModals = ({
    security,
    kyc,
    financial,
    isActivityModalOpen,
    setIsActivityModalOpen,
    // Add missing props
    isInstitutionSearchOpen, setIsInstitutionSearchOpen
}) => {
    const {
        isPasswordResetOpen, setIsPasswordResetOpen,
        passwordData, handlePasswordChange,
        showPasswords, togglePasswordVisibility,
        passwordResetLoading, handlePasswordReset,
        passwordChangeStep, verificationCode, setVerificationCode,
        verificationLoading, handleVerificationSubmit,
        handlePasswordResetCancel, isDeleteAccountOpen,
        setIsDeleteAccountOpen, deleteAccountPassword,
        setDeleteAccountPassword, showDeletePassword,
        setShowDeletePassword, deleteAccountLoading,
        handleDeleteAccount, handleDeleteAccountCancel,
        isDisable2FAModalOpen, setIsDisable2FAModalOpen,
        disable2FAPassword, setDisable2FAPassword,
        showDisable2FAPassword, setShowDisable2FAPassword,
        disable2FALoading, handleDisable2FA,
        handleDisable2FACancel
    } = security;

    const {
        isKycFormOpen, setIsKycFormOpen,
        kycFormData, updateKycForm,
        handleKycIdTypeChange, handleKycSubmit,
        kycSubmitting
    } = kyc;

    const {
        showBankConnectionModal, setShowBankConnectionModal,
        setShouldOpenPlaid, showMortgageModal, setShowMortgageModal,
        showRecurringModal, setShowRecurringModal,
        mortgageData, recurringData,
        mortgageLoading, recurringLoading,
        fetchMortgageData, fetchRecurringData
    } = financial;
    return (
        <>
            {/* Password Reset Modal */}
            <Dialog open={isPasswordResetOpen} onOpenChange={setIsPasswordResetOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Update Password</DialogTitle>
                        <DialogDescription>
                            {passwordChangeStep === 'form' && "Secure your account by changing your password regularly."}
                            {passwordChangeStep === 'verify' && "We've sent a verification code to your email."}
                            {passwordChangeStep === 'success' && "Your password has been updated successfully."}
                        </DialogDescription>
                    </DialogHeader>

                    {passwordChangeStep === 'form' && (
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">Current Password</label>
                                <div className="relative">
                                    <input
                                        type={showPasswords.current ? "text" : "password"}
                                        value={passwordData.currentPassword}
                                        onChange={(e) => handlePasswordChange('currentPassword', e.target.value)}
                                        className="w-full p-2 border border-gray-300 rounded-md pr-10"
                                        placeholder="••••••••"
                                    />
                                    <button
                                        onClick={() => togglePasswordVisibility('current')}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                                    >
                                        {showPasswords.current ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">New Password</label>
                                <div className="relative">
                                    <input
                                        type={showPasswords.new ? "text" : "password"}
                                        value={passwordData.newPassword}
                                        onChange={(e) => handlePasswordChange('newPassword', e.target.value)}
                                        className="w-full p-2 border border-gray-300 rounded-md pr-10"
                                        placeholder="••••••••"
                                    />
                                    <button
                                        onClick={() => togglePasswordVisibility('new')}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                                    >
                                        {showPasswords.new ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {passwordChangeStep === 'verify' && (
                        <div className="py-4 space-y-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">Verification Code</label>
                                <input
                                    type="text"
                                    value={verificationCode}
                                    onChange={(e) => setVerificationCode(e.target.value)}
                                    className="w-full p-2 border border-gray-300 rounded-md text-center tracking-widest text-lg font-bold"
                                    placeholder="000000"
                                    maxLength={6}
                                />
                                <p className="text-xs text-gray-500 text-center">Check your inbox for the 6-digit code</p>
                            </div>
                        </div>
                    )}

                    {passwordChangeStep === 'success' && (
                        <div className="py-8 text-center flex flex-col items-center">
                            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                                <ShieldCheck className="w-8 h-8 text-green-600" />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900">All Set!</h3>
                            <p className="text-gray-600">Your password has been updated.</p>
                        </div>
                    )}

                    <DialogFooter>
                        {passwordChangeStep === 'form' && (
                            <>
                                <Button variant="outline" onClick={handlePasswordResetCancel}>Cancel</Button>
                                <Button onClick={handlePasswordReset} disabled={passwordResetLoading}>
                                    {passwordResetLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Lock className="w-4 h-4 mr-2" />}
                                    Update Password
                                </Button>
                            </>
                        )}
                        {passwordChangeStep === 'verify' && (
                            <Button onClick={handleVerificationSubmit} disabled={verificationLoading} className="w-full">
                                {verificationLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : "Verify & Change"}
                            </Button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Account Modal */}
            <Dialog open={isDeleteAccountOpen} onOpenChange={setIsDeleteAccountOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="text-red-600">Delete Account</DialogTitle>
                        <DialogDescription>
                            This action is permanent and cannot be undone. All your data will be deleted.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="py-4 space-y-4">
                        <div className="p-3 bg-red-50 rounded-lg flex gap-3 border border-red-100">
                            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
                            <p className="text-sm text-red-800 font-medium">Please confirm your password to proceed.</p>
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">Enter Password</label>
                            <div className="relative">
                                <input
                                    type={showDeletePassword ? "text" : "password"}
                                    value={deleteAccountPassword}
                                    onChange={(e) => setDeleteAccountPassword(e.target.value)}
                                    className="w-full p-2 border border-gray-300 rounded-md pr-10"
                                    placeholder="••••••••"
                                />
                                <button
                                    onClick={() => setShowDeletePassword(!showDeletePassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                                >
                                    {showDeletePassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={handleDeleteAccountCancel}>Cancel</Button>
                        <Button
                            variant="destructive"
                            onClick={handleDeleteAccount}
                            disabled={deleteAccountLoading}
                        >
                            {deleteAccountLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : "Delete Everything"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Disable 2FA Modal */}
            <Dialog open={isDisable2FAModalOpen} onOpenChange={setIsDisable2FAModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Disable Two-Factor Authentication</DialogTitle>
                        <DialogDescription>
                            For security purposes, please enter your password to disable 2FA.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="py-4 space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">Password</label>
                            <div className="relative">
                                <input
                                    type={showDisable2FAPassword ? "text" : "password"}
                                    value={disable2FAPassword}
                                    onChange={(e) => setDisable2FAPassword(e.target.value)}
                                    className="w-full p-2 border border-gray-300 rounded-md pr-10"
                                    placeholder="••••••••"
                                />
                                <button
                                    onClick={() => setShowDisable2FAPassword(!showDisable2FAPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                                >
                                    {showDisable2FAPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={handleDisable2FACancel}>Cancel</Button>
                        <Button
                            variant="destructive"
                            onClick={handleDisable2FA}
                            disabled={disable2FALoading}
                        >
                            {disable2FALoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : "Disable 2FA"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            {/* Bank Connection Confirmation Dialog */}
            <Dialog open={showBankConnectionModal} onOpenChange={setShowBankConnectionModal}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Connect Your Bank</DialogTitle>
                        <DialogDescription>
                            To provide you with personalized financial insights, we need to securely connect to your bank accounts using Plaid.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 my-4">
                        <p className="text-sm text-gray-700">
                            <strong>Privacy Note:</strong> AnkFin never stores your bank login credentials. Your data is encrypted and secure.
                        </p>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => financial.setShowBankConnectionModal(false)}>Cancel</Button>
                        <Button
                            onClick={financial.handleConfirmBank}
                            className="bg-gradient-to-r from-purple-600 to-purple-800 text-white"
                        >
                            Confirm & Connect
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Consolidated Additional Modals */}
            <KycModal
                isOpen={isKycFormOpen}
                onOpenChange={(open) => setIsKycFormOpen(open)}
                kycStatus={kyc.kycStatus}
                kycFormData={kycFormData}
                updateKycForm={kyc.updateKycForm}
                handleKycIdTypeChange={kyc.handleKycIdTypeChange}
                handleKycSubmit={handleKycSubmit}
                kycSubmitting={kycSubmitting}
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
        </>
    );
};

export default UserModals;
