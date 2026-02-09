import React from 'react';
import { CreditCard, Plus, Loader2, AlertTriangle } from 'lucide-react';
import { Button } from '../ui/button';

const SavedPaymentMethods = ({
    loadingPaymentMethods,
    paymentMethodsError,
    savedPaymentMethods,
    savingPaymentMethods,
    savePaymentMethodForFuture,
    savePaymentMethodErrors
}) => {
    // We might need a way to add new methods here if the UI supports it directly,
    // or just display existing ones. The previous implementation seemed to focus on display.

    if (loadingPaymentMethods) {
        return (
            <div className="mb-8 p-6 bg-slate-50 rounded-xl border border-slate-200 flex justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-purple-600" />
            </div>
        );
    }

    if (paymentMethodsError) {
        return (
            <div className="mb-8 p-4 bg-red-50 rounded-xl border border-red-200 text-red-600 text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                {paymentMethodsError}
            </div>
        );
    }

    // Defensive check: ensure savedPaymentMethods is an array
    if (!Array.isArray(savedPaymentMethods) || savedPaymentMethods.length === 0) {
        // Optional: Show a subtle message or nothing if no methods
        return null;
    }

    return (
        <div className="mb-8 p-6 bg-slate-50 rounded-xl border border-slate-200">
            <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-purple-600" />
                Saved Payment Methods
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {savedPaymentMethods.map((method) => {
                    // Defensive check: ensure method has required properties
                    if (!method || !method.id) {
                        return null;
                    }

                    return (
                        <div
                            key={method.id}
                            className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm flex items-center justify-between"
                        >
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                                    <CreditCard className="w-5 h-5 text-gray-500" />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-gray-900 capitalize">
                                        {method.brand || 'Card'} •••• {method.last4 || '****'}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                        Expires {method.exp_month || 'XX'}/{method.exp_year || 'XXXX'}
                                    </p>
                                </div>
                            </div>
                            {method.isDefault && (
                                <span className="text-[10px] font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                                    Default
                                </span>
                            )}
                        </div>
                    );
                })}

                {/* Add New Button Placeholder - functionality likely handled by StripeCustomerSetup */}
                {/* 
                <Button variant="outline" className="h-full min-h-[76px] border-dashed border-gray-300 hover:border-purple-500 hover:bg-purple-50/50">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Method
                </Button> 
                */}
            </div>
        </div>
    );
};

export default SavedPaymentMethods;
