import React from 'react';
import { Loader2, LogOut } from 'lucide-react';

const AccountSection = ({
    user,
    handleLogout,
    isLoggingOut
}) => {
    return (
        <div className="space-y-6">
            {/* Subscription Details */}
            <div
                className="rounded-[24px] relative overflow-hidden p-6"
                style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.5)',
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)',
                    border: '1px solid rgba(100, 116, 139, 0.9)',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                }}
            >
                <div className="mb-4">
                    <h3 className="text-base font-bold text-gray-900 mb-1">Subscription</h3>
                    <p className="text-sm text-gray-500">Manage your subscription plan</p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 mb-4 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                    <div className="flex items-center justify-between mb-3">
                        <div>
                            <div className="text-sm text-gray-500 mb-1">Current Plan</div>
                            <div className="text-xl font-bold text-gray-900 capitalize">
                                {(user?.subscriptionTier || user?.subscription_tier || 'Free').charAt(0).toUpperCase() + (user?.subscriptionTier || user?.subscription_tier || 'Free').slice(1)}
                            </div>
                        </div>
                        <div className="text-right">
                            <div className="text-sm text-gray-500 mb-1">Status</div>
                            <div className={`text-base font-semibold ${(user?.subscriptionTier || user?.subscription_tier) === 'free' || !(user?.subscriptionTier || user?.subscription_tier)
                                ? 'text-gray-600'
                                : 'text-green-600'
                                }`}>
                                {(user?.subscriptionTier || user?.subscription_tier) === 'free' || !(user?.subscriptionTier || user?.subscription_tier)
                                    ? 'Active'
                                    : 'Active'}
                            </div>
                        </div>
                    </div>

                    {(user?.subscriptionExpiresAt || user?.subscription_expires_at) && (
                        <div className="mt-3 pt-3 border-t border-purple-200">
                            <div className="text-sm text-gray-500 mb-1">Expires</div>
                            <div className="text-base font-medium text-gray-900">
                                {new Date(user.subscriptionExpiresAt || user.subscription_expires_at).toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric'
                                })}
                            </div>
                        </div>
                    )}

                    {!(user?.subscriptionTier || user?.subscription_tier) || (user?.subscriptionTier || user?.subscription_tier) === 'free' ? (
                        <div className="mt-3 pt-3 border-t border-purple-200">
                            <div className="text-sm text-gray-500 mb-1">Expires</div>
                            <div className="text-base font-medium text-gray-900">Never</div>
                        </div>
                    ) : null}
                </div>

                {(user?.subscriptionId || user?.subscription_id) && (
                    <div className="mb-4 p-3 bg-slate-50 border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-all duration-300">
                        <div className="text-sm text-gray-500 mb-1">Subscription ID</div>
                        <div className="text-base font-mono text-gray-900">{user.subscriptionId || user.subscription_id}</div>
                    </div>
                )}

                {(user?.stripeCustomerId || user?.stripe_customer_id) && (
                    <div className="mb-4 p-3 bg-slate-50 border border-slate-200 rounded-xl shadow-sm hover:shadow-md transition-all duration-300">
                        <div className="text-sm text-gray-500 mb-1">Stripe Customer ID</div>
                        <div className="text-base font-mono text-gray-900">{user.stripeCustomerId || user.stripe_customer_id}</div>
                    </div>
                )}

                {((user?.subscriptionTier || user?.subscription_tier) === 'free' || !(user?.subscriptionTier || user?.subscription_tier)) && (
                    <>
                        <p className="text-base text-gray-600 mb-4">
                            Upgrade to unlock AI autopilot, unlimited buckets, and premium features.
                        </p>
                        <button
                            onClick={() => window.location.href = '/pricing'}
                            className="w-full bg-gradient-to-r from-purple-600 to-purple-800 text-white font-semibold py-2.5 px-6 rounded-xl hover:from-purple-700 hover:to-purple-900 transition-all shadow-lg hover:shadow-xl text-base"
                        >
                            Upgrade Plan
                        </button>
                    </>
                )}

                {user?.subscriptionTier && user.subscriptionTier !== 'free' && user.subscriptionTier !== 'Free' && (
                    <div className="space-y-3">
                        <button
                            onClick={() => window.location.href = '/pricing'}
                            className="w-full bg-gray-100 text-gray-700 font-semibold py-2.5 px-6 rounded-xl hover:bg-gray-200 transition-all text-sm"
                        >
                            Manage Subscription
                        </button>
                        <p className="text-sm text-gray-500 text-center">
                            Visit the pricing page to manage or cancel your subscription
                        </p>
                    </div>
                )}
            </div>

            {/* Account Actions */}
            <div
                className="rounded-[24px] relative overflow-hidden p-6"
                style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.5)',
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)',
                    border: '1px solid rgba(100, 116, 139, 0.9)',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                }}
            >
                <div className="mb-4">
                    <h3 className="text-base font-bold text-gray-900 mb-1">Account Actions</h3>
                    <p className="text-xs text-gray-500">Manage your session and account</p>
                </div>
                <div className="space-y-3">
                    <button
                        onClick={handleLogout}
                        disabled={isLoggingOut}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-slate-600 to-slate-700 text-white rounded-xl hover:from-slate-700 hover:to-slate-800 transition-all shadow-sm hover:shadow-md text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <LogOut className="w-4 h-4" />
                        {isLoggingOut ? 'Logging out...' : 'Logout'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AccountSection;
