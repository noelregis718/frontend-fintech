import React from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '../ui/button';
import DatePicker from '../ui/date-picker';
import ModernDropdown from '../ui/modern-dropdown';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
    DialogClose,
} from '../ui/dialog';
import { ScrollArea } from '../ui/scroll-area';

import {
    UNIT_SOURCE_OF_INCOME_OPTIONS,
    UNIT_OCCUPATION_OPTIONS,
    UNIT_ANNUAL_INCOME_OPTIONS,
    US_STATE_OPTIONS,
    ZIP_CODE_REGEX
} from './UserConstants';

const KycModal = ({
    isOpen,
    onOpenChange,
    kycStatus,
    kycFormData,
    updateKycForm,
    handleKycSubmit,
    handleKycIdTypeChange,
    kycSubmitting,
    getFieldLabel: getFieldLabelProp
}) => {
    // Fallback getFieldLabel if not provided via props
    const getFieldLabel = getFieldLabelProp || ((fieldName) => {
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

        if (fieldLabelMap[fieldName]) return fieldLabelMap[fieldName];

        return fieldName
            .replace(/([A-Z])/g, ' $1')
            .replace(/^./, str => str.toUpperCase())
            .trim();
    });
    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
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
                                        options={US_STATE_OPTIONS}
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
    );
};

export default KycModal;
