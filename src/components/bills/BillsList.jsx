import React from 'react';
import { Receipt, Settings, Loader2 } from 'lucide-react';
import { Button } from '../ui/button';
import SkeletonList from '../common/SkeletonList';
import SavedPaymentMethods from './SavedPaymentMethods';
import BillCard from './BillCard';

const BillsList = ({
    upcomingLoading,
    upcomingBills = [],
    upcomingDays,
    filterStatus,
    searchTerm,
    getEffectiveStatus,
    onBillClick,
    handleGetBillDetails,
    handleDeleteBill,

    // Saved Payment Methods Props
    savedPaymentMethods = [],
    loadingPaymentMethods,
    paymentMethodsError,
    savingPaymentMethods,
    savePaymentMethodForFuture,
    savePaymentMethodErrors,

    // Payment Props
    processingBills,
    loadingPaymentStatuses,
    confirmingPayments,
    creatingSubscriptions,
    paymentConfirmations,
    paymentConfirmationErrors,
    subscriptionCreations,
    subscriptionCreationErrors,
    paymentStatuses,
    paymentStatusErrors,

    handleStripePayment,
    confirmPaymentIntent,
    fetchPaymentStatus,
    createSubscriptionForBill
}) => {
    // Filter bills locally if needed (though parent does it too)
    // Parent passes filtered 'upcomingBills', so we just render them.
    // However, if searching, we might want to filter more?
    // Parent handles search in fetch, but also client-side filtering might be desired for instant feedback
    // Let's assume parent 'upcomingBills' is the source of truth for display.

    return (
        <div className="bg-white/95 rounded-[16px] shadow-lg border border-white/20 transition-all duration-300 hover:-translate-y-1">
            <div className="relative z-10">
                <div className="p-6 border-b border-gray-200/70">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <h2 className="text-lg font-semibold text-gray-900">
                                Payment Methods
                            </h2>
                        </div>
                        {/* Settings button if needed, or other actions */}
                    </div>
                </div>

                {/* Bills Content */}
                <div className="p-6">
                    {upcomingLoading ? (
                        <SkeletonList rows={6} />
                    ) : upcomingBills.length === 0 ? (
                        <div className="text-center py-12">
                            <Receipt className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                            <h3 className="text-lg font-medium text-gray-900 mb-2">No Recurring Bills Found</h3>
                            <p className="text-gray-500 mb-6">No recurring bills found for this month.</p>
                        </div>
                    ) : (
                        <>
                            <SavedPaymentMethods
                                loadingPaymentMethods={loadingPaymentMethods}
                                paymentMethodsError={paymentMethodsError}
                                savedPaymentMethods={savedPaymentMethods}
                                savingPaymentMethods={savingPaymentMethods}
                                savePaymentMethodForFuture={savePaymentMethodForFuture}
                                savePaymentMethodErrors={savePaymentMethodErrors}
                            />

                            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                                {upcomingBills.map((bill) => (
                                    <BillCard
                                        key={`${bill.id}-${processingBills.has(bill.id) ? 'processing' : 'normal'}`}
                                        bill={bill}
                                        processingBills={processingBills}
                                        getEffectiveStatus={getEffectiveStatus}
                                        handleStripePayment={handleStripePayment}
                                        handleGetBillDetails={handleGetBillDetails}
                                        handleDeleteBill={handleDeleteBill}
                                        loadingPaymentStatuses={loadingPaymentStatuses}
                                        fetchPaymentStatus={fetchPaymentStatus}
                                        savedPaymentMethods={savedPaymentMethods}
                                        confirmPaymentIntent={confirmPaymentIntent}
                                        confirmingPayments={confirmingPayments}
                                        createSubscriptionForBill={createSubscriptionForBill}
                                        creatingSubscriptions={creatingSubscriptions}
                                        paymentConfirmations={paymentConfirmations}
                                        paymentConfirmationErrors={paymentConfirmationErrors}
                                        subscriptionCreations={subscriptionCreations}
                                        subscriptionCreationErrors={subscriptionCreationErrors}
                                        paymentStatusErrors={paymentStatusErrors}
                                        paymentStatuses={paymentStatuses}
                                    />
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default BillsList;
