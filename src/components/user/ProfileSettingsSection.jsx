import React from 'react';
import { Loader2 } from 'lucide-react';

import { US_STATE_OPTIONS } from './UserConstants';
import DatePicker from '../ui/date-picker';
import ModernDropdown from '../ui/modern-dropdown';

const ProfileSettingsSection = ({
    isDetailsBlurred,
    setIsDetailsBlurred,
    isEditingProfile,
    setIsEditingProfile,
    isSavingProfile,
    handleProfileEdit,
    handleProfileSave,
    profileData,
    setProfileData,
    originalProfileData,
    payFrequencyOpen,
    setPayFrequencyOpen,
    riskToleranceOpen,
    setRiskToleranceOpen,
    savingsStrategyOpen,
    setSavingsStrategyOpen,
    budgetingMethodOpen,
    setBudgetingMethodOpen,
    user
}) => {
    return (
        <div className="space-y-6">


            <div
                className="rounded-xl relative p-6 transition-all duration-500 overflow-hidden"
                style={{
                    backgroundColor: 'white',
                    border: '1px solid rgba(100, 116, 139, 0.2)',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                }}
            >
                <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-xl pointer-events-none" />
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-xl pointer-events-none" />
                <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-xl pointer-events-none" />
                <div
                    className="relative z-10 transition-all duration-500"
                >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                        {/* Financial Information */}
                        <div className="space-y-4 min-w-0">
                            <h3 className="text-[15.5px] font-bold text-gray-900 border-b border-gray-200 pb-2">Financial Information</h3>

                            <div>
                                <label className="block text-base font-medium text-gray-700 mb-2">Pay Frequency</label>
                                {isEditingProfile ? (
                                    <div className="relative">
                                        <button
                                            type="button"
                                            onClick={() => setPayFrequencyOpen(!payFrequencyOpen)}
                                            className="relative flex h-10 w-full items-center justify-between rounded-md border border-gray-300 bg-white px-3 pr-8 text-base shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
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
                                                        className="w-full h-8 rounded text-base hover:bg-gray-100 text-left px-3 text-gray-700"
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
                                <label className="block text-base font-medium text-gray-700 mb-1">Savings Target</label>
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
                                <label className="block text-base font-medium text-gray-700 mb-2">Risk Tolerance</label>
                                {isEditingProfile ? (
                                    <div className="relative">
                                        <button
                                            type="button"
                                            onClick={() => setRiskToleranceOpen(!riskToleranceOpen)}
                                            className="relative flex h-10 w-full items-center justify-between rounded-md border border-gray-300 bg-white px-3 pr-8 text-base shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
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
                                                        className="w-full h-8 rounded text-base hover:bg-gray-100 text-left px-3 text-gray-700"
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
                                <label className="block text-base font-medium text-gray-700 mb-1">Financial Goals</label>
                                {isEditingProfile ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        {[
                                            { value: 'vacation', label: 'Vacation' },
                                            { value: 'home_purchase', label: 'Home Purchase' },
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
                                                <span className="text-base text-gray-700">{label}</span>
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
                                                    'house': 'Home Purchase',
                                                    'home_purchase': 'Home Purchase',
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
                            <h3 className="text-[15.5px] font-bold text-gray-900 border-b border-gray-200 pb-2">Personal Information</h3>

                            <div className="space-y-4">
                                <div>
                                    <label className="block text-base font-medium text-gray-700 mb-1">First Name</label>
                                    {isEditingProfile ? (
                                        <input
                                            type="text"
                                            value={profileData.firstName}
                                            onChange={(e) => setProfileData(prev => ({ ...prev, firstName: e.target.value }))}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                            placeholder="First name"
                                        />
                                    ) : (
                                        <p className="text-gray-900">{profileData.firstName || 'Not set'}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-base font-medium text-gray-700 mb-1">Last Name</label>
                                    {isEditingProfile ? (
                                        <input
                                            type="text"
                                            value={profileData.lastName}
                                            onChange={(e) => setProfileData(prev => ({ ...prev, lastName: e.target.value }))}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                            placeholder="Last name"
                                        />
                                    ) : (
                                        <p className="text-gray-900">{profileData.lastName || 'Not set'}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-base font-medium text-gray-700 mb-1">Email Address</label>
                                    <p className={`text-gray-900 transition-all duration-300 ${isDetailsBlurred ? 'blur-[3px]' : ''}`}>
                                        {isDetailsBlurred
                                            ? (profileData.email ? profileData.email.replace(/(.{2})(.*)(@.*)/, '$1••••$3') : 'Not set')
                                            : (profileData.email || 'Not set')
                                        }
                                    </p>
                                </div>

                                <div>
                                    <label className="block text-base font-medium text-gray-700 mb-1">Phone</label>
                                    {isEditingProfile ? (
                                        <input
                                            type="tel"
                                            value={profileData.phone}
                                            onChange={(e) => setProfileData(prev => ({ ...prev, phone: e.target.value }))}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                            placeholder="Enter phone number"
                                        />
                                    ) : (
                                        <p className={`text-gray-900 transition-all duration-300 ${isDetailsBlurred ? 'blur-[3px]' : ''}`}>
                                            {isDetailsBlurred
                                                ? (profileData.phone ? profileData.phone.slice(-4).padStart(profileData.phone.length, '•') : 'Not set')
                                                : (profileData.phone || 'Not set')
                                            }
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-base font-medium text-gray-700 mb-1">Date of Birth</label>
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
                                                        const monthDay = date.toLocaleDateString('en-US', {
                                                            month: 'long',
                                                            day: 'numeric'
                                                        });
                                                        const year = date.getFullYear();

                                                        if (isDetailsBlurred) {
                                                            return (
                                                                <>
                                                                    {monthDay}, <span className="blur-[3px] ml-1">••••</span>
                                                                </>
                                                            );
                                                        }
                                                        return `${monthDay}, ${year}`;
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
                                    <label className="block text-base font-medium text-gray-700 mb-1">Address</label>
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
                                                    options={US_STATE_OPTIONS}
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
                                        </div>
                                    ) : (
                                        <p className={`text-gray-900 transition-all duration-300 ${isDetailsBlurred ? 'blur-[3px]' : ''}`}>
                                            {isDetailsBlurred
                                                ? '•••• ••••••• •••, •••••••••, ••, •••••, US'
                                                : (profileData.address && (profileData.address.street || profileData.address.city || profileData.address.state)
                                                    ? [profileData.address.street, profileData.address.city, profileData.address.state, profileData.address.zipCode, profileData.address.country]
                                                        .filter(Boolean).join(', ')
                                                    : 'Not set'
                                                )
                                            }
                                        </p>
                                    )}
                                </div>


                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProfileSettingsSection;
