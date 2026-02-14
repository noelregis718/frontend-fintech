import React from 'react';
import { Button } from '../ui/button';
import { CheckCircle, X, Loader2 } from 'lucide-react';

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

    if (fieldLabelMap[fieldName]) {
        return fieldLabelMap[fieldName];
    }

    return fieldName
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, str => str.toUpperCase())
        .trim();
};

const KycSection = ({
    isAuthenticated,
    kycStatus,
    kycStatusLoading,
    handleOpenKycForm,
    user
}) => {
    return (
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
                        <div className="p-4 bg-purple-50 border border-purple-100 rounded-lg mb-6 text-base text-purple-700">
                            Provide the required details to start your Unit KYC verification.
                        </div>
                    )}

                    {(user?.unitKYC || user?.ssn || user?.occupation || user?.annualIncome || user?.sourceOfIncome) && (
                        <div className="space-y-4 mb-6">
                            <h3 className="text-[15.5px] font-bold text-gray-900 border-b border-gray-200 pb-2">KYC Information</h3>

                            {user?.occupation && (
                                <div>
                                    <label className="block text-base font-medium text-gray-700 mb-1">Occupation</label>
                                    <p className="text-gray-900">{user.occupation.replace(/([A-Z])/g, ' $1').trim()}</p>
                                </div>
                            )}

                            {user?.annualIncome && (
                                <div>
                                    <label className="block text-base font-medium text-gray-700 mb-1">Annual Income</label>
                                    <p className="text-gray-900">{user.annualIncome.replace(/([A-Z])/g, ' $1').trim()}</p>
                                </div>
                            )}

                            {user?.sourceOfIncome && (
                                <div>
                                    <label className="block text-base font-medium text-gray-700 mb-1">Source of Income</label>
                                    <p className="text-gray-900">{user.sourceOfIncome.replace(/([A-Z])/g, ' $1').trim()}</p>
                                </div>
                            )}

                            {user?.ssn && (
                                <div>
                                    <label className="block text-base font-medium text-gray-700 mb-1">SSN</label>
                                    <p className="text-gray-900">•••-••-{user.ssn.slice(-4)}</p>
                                </div>
                            )}

                            {user?.passport && (
                                <div>
                                    <label className="block text-base font-medium text-gray-700 mb-1">Passport</label>
                                    <p className="text-gray-900">•••••••{user.passport.slice(-4)}</p>
                                </div>
                            )}

                            {user?.unitKYC?.address && (
                                <div>
                                    <label className="block text-base font-medium text-gray-700 mb-1">KYC Address</label>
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
                            <h3 className="text-[15.5px] font-bold text-gray-900 border-b border-gray-200 pb-2">KYC Status</h3>

                            <div className="space-y-4">
                                <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-lg shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                                    <div>
                                        <label className="block text-base font-medium text-gray-700 mb-1">Status</label>
                                        <p className={`text-base font-semibold ${kycStatus.isComplete ? 'text-green-600' : 'text-yellow-600'}`}>
                                            {kycStatus.isComplete ? '✓ Complete' : '⚠ Incomplete'}
                                        </p>
                                    </div>
                                    {kycStatus.kycCompleted && kycStatus.completedAt && (
                                        <div className="text-right">
                                            <p className="text-sm text-gray-500">Completed</p>
                                            <p className="text-sm text-gray-600">
                                                {new Date(kycStatus.completedAt).toLocaleDateString()}
                                            </p>
                                        </div>
                                    )}
                                </div>

                                {kycStatus.hasUnitCustomer !== undefined && (
                                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                                        <label className="block text-base font-medium text-gray-700 mb-1">Unit Customer</label>
                                        <p className="text-gray-900 flex items-center justify-between">
                                            {(kycStatus.hasUnitCustomer || kycStatus.unitCustomerId || kycStatus.isComplete) ? (
                                                <span className="text-green-600 font-semibold">✓ Linked</span>
                                            ) : (
                                                <>
                                                    <span className="text-gray-500">Not linked</span>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={handleOpenKycForm}
                                                        className="text-xs h-7 px-2 border-purple-200 text-purple-600 hover:bg-purple-50"
                                                    >
                                                        Link Now
                                                    </Button>
                                                </>
                                            )}
                                        </p>
                                        {kycStatus.unitCustomerId && (
                                            <p className="text-sm text-gray-600 mt-1 font-mono">ID: {kycStatus.unitCustomerId}</p>
                                        )}
                                        {kycStatus.unitCustomer && typeof kycStatus.unitCustomer === 'object' && (
                                            <div className="mt-2 space-y-1 text-sm text-gray-700">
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

                                {kycStatus.profile && (
                                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                                        <label className="block text-base font-medium text-gray-700 mb-2">Profile Verification</label>
                                        <div className="grid grid-cols-2 gap-2">
                                            {Object.entries(kycStatus.profile).map(([key, value]) => {
                                                if (!key.startsWith('has')) return null;
                                                const fieldName = key.replace('has', '').charAt(0).toLowerCase() + key.replace('has', '').slice(1);
                                                return (
                                                    <div key={key} className="flex items-center gap-2 text-sm">
                                                        {value ? (
                                                            <CheckCircle className="w-4 h-4 text-green-600" />
                                                        ) : (
                                                            <X className="w-4 h-4 text-red-500" />
                                                        )}
                                                        <span className={value ? 'text-gray-900' : 'text-gray-500'}>
                                                            {getFieldLabel(fieldName)} {fieldName === 'ssn' && kycStatus.profile.ssnMasked && `(${kycStatus.profile.ssnMasked})`}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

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

                                {kycStatus.unitCustomer && typeof kycStatus.unitCustomer === 'object' && Object.keys(kycStatus.unitCustomer).length > 0 && (
                                    <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg">
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Unit Customer Details</label>
                                        <div className="space-y-1 text-xs text-gray-700">
                                            {Object.entries(kycStatus.unitCustomer).map(([key, value]) => {
                                                if (key === 'id' || key === 'unitCustomerId') return null;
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
    );
};

export default KycSection;
