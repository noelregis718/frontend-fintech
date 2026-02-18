import React from 'react';
import { Receipt, Settings, Loader2 } from 'lucide-react';
import { Button } from '../ui/button';
import SkeletonList from '../common/SkeletonList';
import SavedPaymentMethods from './SavedPaymentMethods';
import BillCard from './BillCard';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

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

    // Account Props
    plaidAccounts = [],
    selectedAccountId,
    setSelectedAccountId,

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
    createSubscriptionForBill,

    // AI Props
    aiScanLoading,
    aiDetectionResults,
    onScanAgain,
    onDismissAiResults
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
                                Your Bills
                            </h2>
                        </div>
                        <div className="flex items-center gap-3">
                            <span className="text-sm text-gray-500 font-medium whitespace-nowrap">Filter by Account</span>
                            <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
                                <SelectTrigger className="w-[220px] bg-white">
                                    <SelectValue placeholder="All Accounts" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Accounts</SelectItem>
                                    {plaidAccounts
                                        .filter(account => (account.type || account.accountType) === 'credit')
                                        .map((account) => (
                                            <SelectItem
                                                key={account.account_id || account.id}
                                                value={account.account_id || account.id}
                                                textValue={account.name}
                                            >
                                                <div className="flex flex-col items-start text-left">
                                                    <span className="font-medium">{account.name}</span>
                                                    <span className="text-[10px] text-gray-400 font-normal">
                                                        {account.official_name || account.mask || 'Credit Card'}
                                                    </span>
                                                </div>
                                            </SelectItem>
                                        ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>

                {/* Bills Content */}
                <div className="p-6">
                    {upcomingLoading ? (
                        <SkeletonList rows={6} />
                    ) : upcomingBills.length === 0 ? (
                        <div className="text-center py-12">
                            <Receipt className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                            <h3 className="text-lg font-medium text-gray-900 mb-2">No Bills Found</h3>
                            <p className="text-gray-500 mb-6">No bills found for this month.</p>
                        </div>
                    ) : (
                        <>
                            {/* Inline AI Scan Results */}
                            {(aiScanLoading || aiDetectionResults) && (
                                <div className="mb-8 bg-purple-50/50 rounded-2xl border border-purple-100 p-6">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="flex items-center gap-2">
                                            <div className="p-2 bg-purple-100 rounded-lg">
                                                {aiScanLoading ? (
                                                    <Loader2 className="w-5 h-5 text-purple-600 animate-spin" />
                                                ) : (
                                                    <Receipt className="w-5 h-5 text-purple-600" />
                                                )}
                                            </div>
                                            <div>
                                                <h3 className="text-base font-bold text-gray-900">
                                                    {aiScanLoading ? 'Scanning Transactions...' : 'AI Detected Bills'}
                                                </h3>
                                                {!aiScanLoading && (
                                                    <p className="text-xs text-gray-500">
                                                        Found {aiDetectionResults?.detected || 0} potential bills
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                        {!aiScanLoading && (
                                            <div className="flex items-center gap-2">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={onDismissAiResults}
                                                    className="text-gray-400 hover:text-gray-600 h-8 px-2"
                                                >
                                                    Dismiss
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    onClick={onScanAgain}
                                                    className="bg-purple-600 hover:bg-purple-700 text-white h-8 px-3 text-xs"
                                                >
                                                    Scan Again
                                                </Button>
                                            </div>
                                        )}
                                    </div>

                                    {!aiScanLoading && aiDetectionResults?.patterns && (
                                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                                            {aiDetectionResults.patterns.map((pattern, idx) => {
                                                const amount = pattern.amount || pattern.estimated_amount || 0;
                                                const confidence = Math.round(pattern.confidence || pattern.aiAnalysis?.confidence || 0);

                                                return (
                                                    <div key={idx} className="bg-white rounded-xl p-4 border border-purple-100 shadow-sm flex flex-col gap-3">
                                                        <div className="flex justify-between items-start">
                                                            <div className="font-bold text-gray-900 capitalize">{pattern.merchant || pattern.name}</div>
                                                            <div className={`text-[10px] px-2 py-0.5 rounded-full font-bold bg-green-100 text-green-700`}>
                                                                {confidence}% Match
                                                            </div>
                                                        </div>
                                                        <div className="flex items-baseline gap-1">
                                                            <span className="text-lg font-bold text-gray-900">${parseFloat(amount).toFixed(2)}</span>
                                                            <span className="text-xs text-gray-500 font-medium capitalize">/ {pattern.frequency || 'month'}</span>
                                                        </div>
                                                        <Button
                                                            className="w-full mt-auto bg-gray-900 text-white h-8 text-xs font-medium hover:bg-gray-800"
                                                            onClick={() => {
                                                                // Logic to add this bill would go here
                                                                // For now just console log or toast
                                                                console.log('Adding bill from AI:', pattern);
                                                            }}
                                                        >
                                                            Add Bill
                                                        </Button>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )}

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
