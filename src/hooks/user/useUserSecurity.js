import { useState, useCallback } from 'react';
import { AuthService } from '../../services/api/authService';
import userService from '../../services/api/userService';
import { toast } from 'react-hot-toast';

export const useUserSecurity = (isAuthenticated, user, navigate, logout, setRecentActivity, Lock) => {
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
    const [passwordChangeStep, setPasswordChangeStep] = useState('form'); // 'form', 'verify', 'success'
    const [verificationCode, setVerificationCode] = useState('');
    const [verificationLoading, setVerificationLoading] = useState(false);
    const [emailSent, setEmailSent] = useState(false);

    const [isDeleteAccountOpen, setIsDeleteAccountOpen] = useState(false);
    const [deleteAccountPassword, setDeleteAccountPassword] = useState('');
    const [showDeletePassword, setShowDeletePassword] = useState(false);
    const [deleteAccountLoading, setDeleteAccountLoading] = useState(false);

    const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
    const [twoFactorLoading, setTwoFactorLoading] = useState(false);
    const [twoFactorInitialLoad, setTwoFactorInitialLoad] = useState(true);
    const [isDisable2FAModalOpen, setIsDisable2FAModalOpen] = useState(false);
    const [disable2FAPassword, setDisable2FAPassword] = useState('');
    const [showDisable2FAPassword, setShowDisable2FAPassword] = useState(false);
    const [disable2FALoading, setDisable2FALoading] = useState(false);

    const load2FAStatus = useCallback(async () => {
        if (!isAuthenticated) return;
        try {
            const response = await AuthService.get2FAStatus();
            const data = response?.data?.data || response?.data || {};
            const fields = ['enabled', 'twoFactorEnabled', 'two_factor_enabled', 'isEnabled', 'is_enabled', 'status'];
            let finalStatus = false;
            for (const field of fields) {
                if (data[field] !== undefined) {
                    finalStatus = Boolean(data[field]);
                    break;
                }
            }
            setTwoFactorEnabled(finalStatus);
            setTwoFactorInitialLoad(false);
        } catch (error) {
            console.error('ERROR fetching 2FA status:', error);
            setTwoFactorEnabled(false);
            setTwoFactorInitialLoad(false);
        }
    }, [isAuthenticated]);

    const handlePasswordChange = useCallback((field, value) => {
        setPasswordData(prev => ({
            ...prev,
            [field]: value
        }));
    }, []);

    const togglePasswordVisibility = useCallback((field) => {
        setShowPasswords(prev => ({
            ...prev,
            [field]: !prev[field]
        }));
    }, []);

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

    const handlePasswordReset = useCallback(async () => {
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
            const response = await AuthService.requestPasswordChangeVerification({
                currentPassword: passwordData.currentPassword,
                newPassword: passwordData.newPassword,
                email: user?.email || user?.email_address
            });

            toast.success(response?.data?.message || 'Verification email sent successfully');
            setPasswordChangeStep('verify');
            setEmailSent(true);
        } catch (error) {
            console.error('❌ Password change verification request error:', error);
            toast.error(error?.response?.data?.message || error?.message || 'Failed to send verification email');
        } finally {
            setPasswordResetLoading(false);
        }
    }, [passwordData, user]);

    const handlePasswordResetCancel = useCallback(() => {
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
        setPasswordChangeStep('form');
        setVerificationCode('');
        setVerificationLoading(false);
        setEmailSent(false);
    }, []);

    const handleVerificationSubmit = useCallback(async () => {
        if (!verificationCode || verificationCode.length < 4) {
            toast.error('Please enter a valid verification code');
            return;
        }

        setVerificationLoading(true);

        try {
            let response;
            try {
                response = await AuthService.changePassword({
                    currentPassword: passwordData.currentPassword,
                    newPassword: passwordData.newPassword,
                    verificationCode: verificationCode
                });
            } catch (primaryErr) {
                response = await AuthService.changePassword({
                    oldPassword: passwordData.currentPassword,
                    newPassword: passwordData.newPassword,
                    verificationCode: verificationCode
                });
            }

            toast.success(response?.data?.message || 'Password changed successfully');
            setPasswordChangeStep('success');

            if (setRecentActivity) {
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
            }

            setTimeout(() => {
                handlePasswordResetCancel();
            }, 3000);

        } catch (error) {
            console.error('❌ Password change verification error:', error);
            toast.error(error?.response?.data?.message || error?.message || 'Invalid verification code');
        } finally {
            setVerificationLoading(false);
        }
    }, [verificationCode, passwordData, setRecentActivity, Lock, handlePasswordResetCancel]);

    const handleDeleteAccount = useCallback(async () => {
        if (!deleteAccountPassword) {
            toast.error('Please enter your password to confirm account deletion');
            return;
        }

        setDeleteAccountLoading(true);

        try {
            const response = await userService.deleteAccount(deleteAccountPassword);

            if (response.success) {
                toast.success('Your account has been deleted successfully');
                if (logout) await logout();
                if (navigate) navigate('/');
            } else {
                toast.error(response.error || 'Failed to delete account');
            }
        } catch (error) {
            console.error('❌ Delete account error:', error);
            toast.error(error?.response?.data?.message || error?.message || 'Failed to delete account');
        } finally {
            setDeleteAccountLoading(false);
        }
    }, [deleteAccountPassword, logout, navigate]);

    const handleDeleteAccountCancel = useCallback(() => {
        setDeleteAccountPassword('');
        setShowDeletePassword(false);
        setIsDeleteAccountOpen(false);
    }, []);

    const handleToggle2FA = useCallback(async () => {
        if (twoFactorEnabled) {
            setIsDisable2FAModalOpen(true);
            return;
        }

        setTwoFactorLoading(true);
        try {
            const response = await AuthService.enable2FA();
            if (response?.data?.success) {
                setTwoFactorEnabled(true);
                toast.success(response.data.message || 'Two-factor authentication enabled');
                setTimeout(() => load2FAStatus(), 500);
            } else {
                toast.error('Failed to enable two-factor authentication');
            }
        } catch (error) {
            console.error('Error enabling 2FA:', error);
            const errorMessage = error?.response?.data?.message || error?.message || 'Failed to enable two-factor authentication';
            if (errorMessage.toLowerCase().includes('already enabled')) {
                setTwoFactorEnabled(true);
                toast.info('Two-factor authentication is already enabled');
                setTimeout(() => load2FAStatus(), 500);
            } else {
                toast.error(errorMessage);
            }
        } finally {
            setTwoFactorLoading(false);
        }
    }, [twoFactorEnabled, load2FAStatus]);

    const handleDisable2FACancel = useCallback(() => {
        setDisable2FAPassword('');
        setShowDisable2FAPassword(false);
        setIsDisable2FAModalOpen(false);
    }, []);

    const handleDisable2FA = useCallback(async () => {
        if (!disable2FAPassword) {
            toast.error('Please enter your password to disable two-factor authentication');
            return;
        }

        setDisable2FALoading(true);
        try {
            const response = await AuthService.disable2FA(disable2FAPassword);
            if (response?.data?.success) {
                setTwoFactorEnabled(false);
                toast.success(response.data.message || 'Two-factor authentication disabled');
                handleDisable2FACancel();
                setTimeout(() => load2FAStatus(), 500);
            } else {
                toast.error('Failed to disable two-factor authentication');
            }
        } catch (error) {
            console.error('Error disabling 2FA:', error);
            toast.error(error?.response?.data?.message || error?.message || 'Failed to disable two-factor authentication');
        } finally {
            setDisable2FALoading(false);
        }
    }, [disable2FAPassword, load2FAStatus, handleDisable2FACancel]);

    return {
        isPasswordResetOpen,
        setIsPasswordResetOpen,
        passwordData,
        showPasswords,
        passwordResetLoading,
        passwordChangeStep,
        verificationCode,
        setVerificationCode,
        verificationLoading,
        emailSent,
        isDeleteAccountOpen,
        setIsDeleteAccountOpen,
        deleteAccountPassword,
        setDeleteAccountPassword,
        showDeletePassword,
        setShowDeletePassword,
        deleteAccountLoading,
        twoFactorEnabled,
        setTwoFactorEnabled,
        twoFactorLoading,
        twoFactorInitialLoad,
        isDisable2FAModalOpen,
        setIsDisable2FAModalOpen,
        disable2FAPassword,
        setDisable2FAPassword,
        showDisable2FAPassword,
        setShowDisable2FAPassword,
        disable2FALoading,
        load2FAStatus,
        handlePasswordChange,
        togglePasswordVisibility,
        handlePasswordReset,
        handlePasswordResetCancel,
        handleVerificationSubmit,
        handleDeleteAccount,
        handleDeleteAccountCancel,
        handleToggle2FA,
        handleDisable2FACancel,
        handleDisable2FA
    };
};
