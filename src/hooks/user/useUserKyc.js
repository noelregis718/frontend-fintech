import { useState, useCallback } from 'react';
import userService from '../../services/api/userService';
import { toast } from 'react-hot-toast';
import { normalizePostalCodeForUnit, ZIP_CODE_REGEX } from '../../components/user/UserConstants';

export const useUserKyc = (isAuthenticated, user, profileData, loadUserProfile) => {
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

    const loadKYCStatus = useCallback(async () => {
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
    }, [isAuthenticated]);

    const updateKycForm = useCallback((field, value) => {
        setKycFormData(prev => ({
            ...prev,
            [field]: value
        }));
    }, []);

    const prefillKycForm = useCallback(() => {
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
    }, [user, profileData, kycStatus, kycFormData.idType]);

    const handleOpenKycForm = useCallback(() => {
        console.log('--- handleOpenKycForm CALLED ---');
        toast('Opening KYC form...', { icon: 'ℹ️' });
        try {
            prefillKycForm();
            setIsKycFormOpen(true);
        } catch (err) {
            console.error('ERROR in handleOpenKycForm:', err);
            toast.error('Error opening form: ' + err.message);
        }
    }, [prefillKycForm]);

    const handleKycIdTypeChange = useCallback((type) => {
        updateKycForm('idType', type);
        if (type === 'ssn') {
            updateKycForm('passport', '');
        } else {
            updateKycForm('ssn', '');
        }
    }, [updateKycForm]);

    const handleKycSubmit = useCallback(async (event) => {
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
                if (loadUserProfile) await loadUserProfile();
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
    }, [kycFormData, loadKYCStatus, loadUserProfile]);

    return {
        kycStatus,
        kycStatusLoading,
        isKycFormOpen,
        setIsKycFormOpen,
        kycSubmitting,
        kycFormData,
        loadKYCStatus,
        updateKycForm,
        handleOpenKycForm,
        handleKycIdTypeChange,
        handleKycSubmit
    };
};
