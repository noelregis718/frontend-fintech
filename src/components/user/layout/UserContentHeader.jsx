import React from 'react';
import { Search, Eye, EyeOff, Edit, Save, X, Loader2 } from 'lucide-react';
import { Button } from '../../ui/button';

const UserContentHeader = ({
    openPanel,
    setIsInstitutionSearchOpen,
    isDetailsBlurred,
    setIsDetailsBlurred,
    isEditingProfile,
    handleProfileEdit,
    handleProfileSave,
    handleProfileCancel,
    isSavingProfile
}) => {
    const titles = {
        userDetails: 'User Details',
        kyc: 'Unit KYC Details',
        bank: 'Bank Connections',
        activity: 'Recent Activity',
        security: 'Security',
        memory: 'Memorization',
        account: 'Account'
    };

    return (
        <div className="border-b border-gray-200 p-6 flex items-center justify-between">
            <h2 className="text-[20px] font-bold text-black">
                {titles[openPanel] || 'Settings'}
            </h2>

            <div className="flex items-center gap-4">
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
                    <>
                        <button
                            onClick={() => setIsDetailsBlurred(!isDetailsBlurred)}
                            className="flex items-center gap-2 text-gray-500 hover:text-gray-700 transition-colors bg-white px-3 py-1.5 rounded-lg border border-gray-200 shadow-sm"
                            title={isDetailsBlurred ? "Show details" : "Blur details"}
                        >
                            {isDetailsBlurred ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                            <span className="text-sm font-medium">{isDetailsBlurred ? "Show" : "Hide"}</span>
                        </button>

                        {!isEditingProfile ? (
                            <button
                                onClick={handleProfileEdit}
                                className="flex items-center gap-2 text-purple-600 hover:text-purple-700 transition-colors font-medium text-sm"
                            >
                                <Edit className="w-4 h-4" />
                                Edit Details
                            </button>
                        ) : (
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={handleProfileSave}
                                    disabled={isSavingProfile}
                                    className="flex items-center gap-2 text-green-600 hover:text-green-700 disabled:opacity-50 transition-colors font-medium text-sm"
                                >
                                    {isSavingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                    Save
                                </button>
                                <button
                                    onClick={handleProfileCancel}
                                    className="flex items-center gap-2 text-red-500 hover:text-red-600 transition-colors font-medium text-sm"
                                >
                                    <X className="w-4 h-4" />
                                    Cancel
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default UserContentHeader;
