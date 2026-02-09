import React from 'react';
import { Loader2 } from 'lucide-react';

const SecuritySection = ({
    user,
    setIsPasswordResetOpen,
    handleToggle2FA,
    twoFactorEnabled,
    twoFactorLoading,
    setIsDeleteAccountOpen
}) => {
    return (
        <div className="space-y-6">
            <div className="space-y-3">
                {/* Last Login Card */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 cursor-pointer shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="font-semibold text-gray-900 text-base">Last Login</div>
                            <div className="text-sm text-gray-600 mt-1">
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
                    </div>
                </div>

                {/* Password Reset Card */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 cursor-pointer shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="font-semibold text-gray-900 text-base">Password</div>
                            <div className="text-sm text-gray-600 mt-1">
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
                            className="px-3 py-1.5 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md text-sm font-medium"
                        >
                            Change Password
                        </button>
                    </div>
                </div>

                {/* Two-Factor Authentication */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 cursor-pointer shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                    <div className="flex items-center">
                        <div className="flex-1">
                            <div className="font-semibold text-gray-900 text-base">Two-Factor Authentication</div>
                            <div className="text-sm text-gray-500">Add an extra layer of security to your account</div>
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
                <div
                    onClick={() => setIsDeleteAccountOpen(true)}
                    className="bg-slate-50 border border-slate-200 rounded-xl p-3 cursor-pointer shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                >
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div>
                                <div className="font-semibold text-gray-900 text-base">Delete Account</div>
                                <div className="text-sm text-gray-600 mt-1">
                                    Permanently delete your account and all associated data
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                setIsDeleteAccountOpen(true);
                            }}
                            className="px-3 py-1.5 bg-gradient-to-r from-red-600 to-red-800 text-white rounded-lg hover:from-red-700 hover:to-red-900 transition-all shadow-sm hover:shadow-md text-sm font-medium"
                        >
                            Delete
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SecuritySection;
