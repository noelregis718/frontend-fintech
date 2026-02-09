import { useState, useCallback, useEffect } from 'react';
import userService from '../../services/api/userService';
import { toast } from 'react-hot-toast';
import { ZIP_CODE_REGEX } from '../../components/user/UserConstants';

export const useUserProfile = (isAuthenticated, user, setTwoFactorEnabled) => {
    const [isEditingProfile, setIsEditingProfile] = useState(false);
    const [isLoadingProfile, setIsLoadingProfile] = useState(false);
    const [isSavingProfile, setIsSavingProfile] = useState(false);
    const [avatarImage, setAvatarImage] = useState(null);
    const [avatarUpdateKey, setAvatarUpdateKey] = useState(0);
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

    const loadUserProfile = useCallback(async () => {
        if (!isAuthenticated) return;

        setIsLoadingProfile(true);
        try {
            console.log('🔍 Loading user profile from API...');
            const response = await userService.getProfile();

            if (response.success && response.data) {
                const profile = response.data;
                console.log('✅ Profile loaded successfully:', profile);

                const firstName = profile.firstName || (profile.fullName ? profile.fullName.split(' ')[0] : '');
                const lastName = profile.lastName || (profile.fullName ? profile.fullName.split(' ').slice(1).join(' ') : '');

                const monthlyIncome = profile.monthlyIncome !== undefined ? profile.monthlyIncome : (profile.monthly_income !== undefined ? profile.monthly_income : '');
                const payFrequency = profile.payFrequency || profile.pay_frequency || 'bi-weekly';
                const paydayDates = profile.paydayDates || profile.payday_dates || [1, 15];
                const savingsTarget = profile.savingsTarget !== undefined ? profile.savingsTarget : (profile.savings_target !== undefined ? profile.savings_target : '');

                let dateOfBirth = '';
                const dobRaw = profile.dateOfBirth || profile.date_of_birth;
                if (dobRaw) {
                    if (typeof dobRaw === 'string') {
                        const match = dobRaw.match(/^(\d{4}-\d{2}-\d{2})/);
                        if (match && match[1]) {
                            dateOfBirth = match[1];
                        } else {
                            const parsed = new Date(dobRaw);
                            if (!isNaN(parsed.getTime())) {
                                dateOfBirth = parsed.toISOString().slice(0, 10);
                            }
                        }
                    } else if (dobRaw instanceof Date) {
                        dateOfBirth = dobRaw.toISOString().slice(0, 10);
                    }
                }

                const phone = profile.phone || '';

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

                const riskTolerance = profile.riskTolerance || profile.risk_tolerance || 'low';

                let financialGoals = profile.financialGoals || profile.financial_goals || [];
                if (Array.isArray(financialGoals)) {
                    financialGoals = financialGoals.filter(g => g && typeof g === 'string' && g.toLowerCase() !== 'string');
                } else {
                    financialGoals = [];
                }

                const newProfileData = {
                    firstName,
                    lastName,
                    email: profile.email || '',
                    phone,
                    location: profile.location || '',
                    avatar: profile.avatar || profile.profilePictureUrl || '',
                    monthlyIncome,
                    payFrequency,
                    paydayDates,
                    savingsTarget,
                    riskTolerance,
                    financialGoals,
                    dateOfBirth,
                    address,
                    preferences,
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
                setOriginalProfileData(newProfileData);

                const avatarUrl = profile.avatar || profile.profilePictureUrl;
                if (avatarUrl) {
                    setAvatarImage(avatarUrl);
                    setAvatarUpdateKey(prev => prev + 1);
                } else {
                    setAvatarImage(null);
                    setAvatarUpdateKey(prev => prev + 1);
                }

                if (setTwoFactorEnabled) {
                   const twoFactorStatus = profile.twoFactorEnabled ?? profile.two_factor_enabled ?? profile.twoFactorAuthEnabled ?? profile.two_factor_auth_enabled ?? profile.enabled ?? profile.is2FAEnabled ?? profile.is_2fa_enabled ?? profile.has2FA ?? profile.has_2fa;
                   if (twoFactorStatus !== undefined) {
                       setTwoFactorEnabled(Boolean(twoFactorStatus));
                   }
                }
            }
        } catch (error) {
            console.error('❌ Error loading profile:', error);
            toast.error('Failed to load profile data');
        } finally {
            setIsLoadingProfile(false);
        }
    }, [isAuthenticated, setTwoFactorEnabled]);

    const handleProfileEdit = useCallback(() => {
        setProfileData(prev => ({
            ...prev,
            address: {
                ...prev.address,
                country: prev.address?.country || 'US'
            }
        }));
        setIsEditingProfile(true);
    }, []);

    const handleProfileSave = useCallback(async () => {
        setIsSavingProfile(true);
        try {
            if (profileData.address?.zipCode && !ZIP_CODE_REGEX.test(String(profileData.address.zipCode).trim())) {
                toast.error('Enter a valid US ZIP code (12345 or 12345-6789)');
                setIsSavingProfile(false);
                return;
            }

            if (profileData.address?.country && String(profileData.address.country).trim() !== '' && String(profileData.address.country).toUpperCase() !== 'US') {
                toast.error('Unit banking is currently available only for US addresses.');
                setIsSavingProfile(false);
                return;
            }

            const normalizedRisk = (() => {
                const map = { conservative: 'low', moderate: 'medium', aggressive: 'high' };
                const raw = String(profileData.riskTolerance || 'low').toLowerCase();
                return map[raw] || raw;
            })();

            const basePayload = {
                fullName: `${profileData.firstName || ''} ${profileData.lastName || ''}`.trim() || String(profileData.fullName || ''),
                riskTolerance: normalizedRisk
            };

            const mi = Number(profileData.monthlyIncome);
            if (Number.isFinite(mi)) basePayload.monthlyIncome = mi;

            const st = Number(profileData.savingsTarget);
            if (Number.isFinite(st) && st >= 0) basePayload.savingsTarget = st;

            if (profileData.phone) basePayload.phone = String(profileData.phone);

            if (profileData.dateOfBirth) {
                let normalized = '';
                const raw = profileData.dateOfBirth;
                if (raw instanceof Date && !isNaN(raw.getTime())) {
                    normalized = raw.toISOString().slice(0, 10);
                } else if (typeof raw === 'string') {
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
                if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
                    basePayload.dateOfBirth = normalized;
                }
            }

            if (Array.isArray(profileData.financialGoals) && profileData.financialGoals.length > 0) {
                basePayload.financialGoals = profileData.financialGoals.map(String);
            }

            if (profileData.address && Object.values(profileData.address).some((v) => v && String(v).trim() !== '')) {
                const sanitizedAddress = {
                    street: profileData.address.street ? String(profileData.address.street).trim() : '',
                    city: profileData.address.city ? String(profileData.address.city).trim() : '',
                    state: profileData.address.state ? String(profileData.address.state).trim() : '',
                    zipCode: profileData.address.zipCode ? String(profileData.address.zipCode).trim() : '',
                    country: profileData.address.country ? String(profileData.address.country).trim() : 'US'
                };
                if (sanitizedAddress.street || sanitizedAddress.city || sanitizedAddress.state || sanitizedAddress.zipCode) {
                    basePayload.address = sanitizedAddress;
                }
            }

            const prefs = profileData.preferences || {};
            const prefsClean = {};
            if (typeof prefs.notifications === 'boolean') prefsClean.notifications = prefs.notifications;
            if (prefs.theme) prefsClean.theme = String(prefs.theme);
            if (Object.keys(prefsClean).length > 0) basePayload.preferences = prefsClean;

            basePayload.savingsStrategy = profileData.savingsStrategy;
            basePayload.budgetPreference = profileData.budgetPreference;
            basePayload.budgetingMethod = profileData.budgetingMethod;
            basePayload.defaultAllocations = profileData.defaultAllocations;

            const response = await userService.updateProfile(basePayload);

            if (response.success) {
                toast.success('Profile updated successfully');
                await loadUserProfile();
                setIsEditingProfile(false);
            } else {
                toast.error(response.error || 'Failed to update profile');
            }
        } catch (error) {
            console.error('❌ Error saving profile:', error);
            toast.error(error?.message || 'Failed to update profile');
        } finally {
            setIsSavingProfile(false);
        }
    }, [profileData, loadUserProfile]);

    const handleProfileCancel = useCallback(() => {
        if (originalProfileData) {
            setProfileData(originalProfileData);
        }
        setIsEditingProfile(false);
    }, [originalProfileData]);

    const handleProfileChange = useCallback((field, value) => {
        setProfileData(prev => ({
            ...prev,
            [field]: value
        }));
    }, []);

    const handleImageUpload = useCallback(async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            toast.error('Please select an image file');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            toast.error('Image size should be less than 5MB');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => setAvatarImage(e.target.result);
        reader.readAsDataURL(file);

        try {
            toast.loading('Uploading profile picture...', { id: 'upload-picture' });
            const response = await userService.updateProfilePicture(file);

            if (response.success) {
                toast.success('Profile picture uploaded successfully', { id: 'upload-picture' });
                setAvatarUpdateKey(prev => prev + 1);
                await loadUserProfile();
            } else {
                toast.error(response.error || 'Failed to upload profile picture', { id: 'upload-picture' });
                setAvatarImage(null);
            }
        } catch (error) {
            console.error('❌ Error uploading profile picture:', error);
            setAvatarImage(null);
            toast.error('Failed to upload profile picture', { id: 'upload-picture' });
        }
    }, [loadUserProfile]);

    const handleRemoveImage = useCallback(async () => {
        try {
            toast.loading('Removing profile picture...', { id: 'remove-picture' });
            const response = await userService.updateProfilePicture(null);

            if (response.success) {
                setAvatarImage(null);
                toast.success('Profile picture removed successfully', { id: 'remove-picture' });
                setAvatarUpdateKey(prev => prev + 1);
                await loadUserProfile();
            } else {
                toast.error(response.error || 'Failed to remove profile picture', { id: 'remove-picture' });
            }
        } catch (error) {
            console.error('❌ Error removing profile picture:', error);
            setAvatarImage(null);
            toast.error('Failed to remove profile picture', { id: 'remove-picture' });
        }
    }, [loadUserProfile]);

    return {
        isEditingProfile,
        isLoadingProfile,
        isSavingProfile,
        profileData,
        setProfileData,
        originalProfileData,
        avatarImage,
        avatarUpdateKey,
        loadUserProfile,
        handleProfileEdit,
        handleProfileSave,
        handleProfileCancel,
        handleProfileChange,
        handleImageUpload,
        handleRemoveImage
    };
};
