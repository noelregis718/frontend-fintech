import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Loader2, CreditCard, CheckCircle, AlertTriangle, Receipt, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';

const BillDetailsModal = ({
    isOpen,
    onClose,
    bill,
    paymentsData,
    handlers,
    getEffectiveStatus,
    processingBills = new Set()
}) => {
    if (!isOpen || !bill) return null;

    const {
        paymentInfoLoading,
        paymentStatus,
        paymentMethods,
        paymentHistory,
        savedPaymentMethods
    } = paymentsData;

    const {
        handleMarkAsPaid,
        handleEditBill,
        handleDeleteBill,
        handleStripePayment,
        fetchPaymentStatus,
        confirmPaymentIntent,
        createSubscriptionForBill,
        loadingPaymentStatuses,
        paymentStatusErrors,
        confirmingPayments,
        paymentConfirmationErrors,
        paymentConfirmations,
        creatingSubscriptions,
        subscriptionCreationErrors,
        subscriptionCreations
    } = handlers;

    return createPortal(
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
                onClick={onClose}
            >
                <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                    className="bg-white rounded-[20px] shadow-2xl max-w-4xl w-full overflow-hidden flex flex-col max-h-[90vh]"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between bg-white">
                        <h2 className="text-[20px] font-black text-black tracking-tight">Bill Details</h2>
                        <button
                            onClick={onClose}
                            className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-gray-100 transition-all text-gray-400 hover:text-gray-900"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="p-8 overflow-y-auto custom-scrollbar flex-1">
                        <div className="space-y-6">
                            {/* Bill Header Hero Card */}
                            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-6 mb-8">
                                <div className="flex items-center justify-between">
                                    <div className="space-y-1">
                                        <h3 className="text-[22px] font-black text-black leading-tight">{bill.name}</h3>
                                        <p className="text-sm font-bold text-slate-500">{bill.vendor}</p>
                                    </div>
                                    <div className="text-right space-y-2">
                                        <p className="text-3xl font-black text-black tracking-tight tabular-nums">${bill.amount}</p>
                                        <Badge
                                            className={`px-3 py-1 rounded-full text-[11px] font-black tracking-tight border shadow-sm ${getEffectiveStatus(bill) === 'paid'
                                                ? 'bg-green-100 text-green-700 border-green-200'
                                                : getEffectiveStatus(bill) === 'overdue'
                                                    ? 'bg-red-100 text-red-700 border-red-200'
                                                    : 'bg-yellow-100 text-yellow-700 border-yellow-200'
                                                }`}
                                        >
                                            {getEffectiveStatus(bill) === 'paid' ? 'Paid' :
                                                getEffectiveStatus(bill) === 'pending' ? 'Pending' :
                                                    getEffectiveStatus(bill) === 'overdue' ? 'Overdue' :
                                                        getEffectiveStatus(bill) || 'Pending'}
                                        </Badge>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                {/* Basic Information */}
                                <div className="space-y-4">
                                    <h4 className="text-sm font-black text-black tracking-tight border-b border-gray-100 pb-2">Basic Information</h4>
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center group">
                                            <span className="text-sm font-bold text-gray-400">Category</span>
                                            <span className="text-base font-black text-black capitalize">{bill.category}</span>
                                        </div>
                                        {bill.subcategory && (
                                            <div className="flex justify-between items-center group">
                                                <span className="text-sm font-bold text-gray-400">Subcategory</span>
                                                <span className="text-base font-black text-black capitalize">{bill.subcategory}</span>
                                            </div>
                                        )
                                        }
                                        <div className="flex justify-between items-center group">
                                            <span className="text-sm font-bold text-gray-400">Frequency</span>
                                            <span className="text-base font-black text-black capitalize">{bill.frequency}</span>
                                        </div>
                                        <div className="flex justify-between items-center group">
                                            <span className="text-sm font-bold text-gray-400">Due Date</span>
                                            <span className="text-base font-black text-black">
                                                {bill.dueDate ? format(new Date(bill.dueDate), 'MMM d, yyyy') : 'N/A'}
                                            </span>
                                        </div>
                                        {bill.nextDueDate && (
                                            <div className="flex justify-between items-center group">
                                                <span className="text-sm font-bold text-gray-400">Next Due</span>
                                                <span className="text-base font-black text-black">
                                                    {format(new Date(bill.nextDueDate), 'MMM d, yyyy')}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Payment Information */}
                                <div className="space-y-4">
                                    <h4 className="text-sm font-black text-black tracking-tight border-b border-gray-100 pb-2">Payment Info</h4>
                                    {paymentInfoLoading ? (
                                        <div className="flex items-center justify-center py-6">
                                            <Loader2 className="w-5 h-5 animate-spin text-purple-600 mr-2" />
                                            <span className="text-xs font-bold text-gray-400">Updating...</span>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {/* Payment Status Summary */}
                                            {paymentStatus && (
                                                <div className="bg-slate-50 border border-slate-100 rounded-xl p-4">
                                                    <div className="grid grid-cols-2 gap-4">
                                                        <div>
                                                            <p className="text-[10px] font-bold text-slate-400 mb-1">Current Status</p>
                                                            <p className="text-sm font-black text-slate-900 capitalize">{paymentStatus.status || 'Unknown'}</p>
                                                        </div>
                                                        {paymentStatus.autoPayEnabled !== undefined && (
                                                            <div className="text-right">
                                                                <p className="text-[10px] font-bold text-slate-400 mb-1">Auto Pay</p>
                                                                <p className={`text-sm font-black ${paymentStatus.autoPayEnabled ? 'text-green-600' : 'text-slate-500'}`}>
                                                                    {paymentStatus.autoPayEnabled ? 'Active' : 'Off'}
                                                                </p>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}

                                            {/* Payment Methods */}
                                            {paymentMethods && paymentMethods.length > 0 && (
                                                <div className="space-y-3">
                                                    {paymentMethods.map((method, index) => (
                                                        <div key={index} className="flex items-center justify-between p-3 bg-white border border-gray-100 rounded-xl shadow-sm hover:shadow-md transition-all">
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center">
                                                                    <CreditCard className="w-4 h-4 text-slate-400" />
                                                                </div>
                                                                <div>
                                                                    <p className="text-sm font-black text-black">
                                                                        {method.type || 'Payment Card'}
                                                                    </p>
                                                                    {method.last4 && (
                                                                        <p className="text-[10px] font-bold text-gray-400">
                                                                            •••• {method.last4}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            {method.isDefault && (
                                                                <span className="text-[9px] font-black bg-green-50 text-green-600 px-2 py-0.5 rounded-md border border-green-100">Default</span>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            {/* Payment History */}
                                            {paymentHistory && paymentHistory.length > 0 && (
                                                <div className="space-y-3 mt-4">
                                                    <p className="text-[10px] font-black text-gray-400 mb-1">Recent Payments</p>
                                                    <div className="space-y-2 max-h-32 overflow-y-auto pr-1 custom-scrollbar">
                                                        {paymentHistory.slice(0, 5).map((payment, index) => (
                                                            <div key={index} className="flex items-center justify-between p-2.5 bg-slate-50/50 rounded-xl border border-slate-100">
                                                                <div className="flex items-center gap-3">
                                                                    <CheckCircle className="w-4 h-4 text-green-500" />
                                                                    <div>
                                                                        <p className="text-sm font-black text-black">${payment.amount || payment.amountPaid || '0.00'}</p>
                                                                        <p className="text--[10px] font-bold text-gray-400">
                                                                            {payment.paymentDate && format(new Date(payment.paymentDate), 'MMM d, yyyy')}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                                <Badge className={`text-[9px] font-black tracking-tight ${payment.status === 'completed' ? 'bg-green-50 text-green-600 border-green-100' :
                                                                    payment.status === 'pending' ? 'bg-yellow-50 text-yellow-600 border-yellow-100' :
                                                                        'bg-red-50 text-red-600 border-red-100'
                                                                    }`}>
                                                                    {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                                                                </Badge>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {/* Empty Payment Info State */}
                                            {!paymentStatus && (!paymentMethods || paymentMethods.length === 0) && (!paymentHistory || paymentHistory.length === 0) && (
                                                <div className="flex flex-col items-center justify-center py-8 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                                                    <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center mb-3 shadow-sm">
                                                        <CreditCard className="w-6 h-6 text-slate-200" />
                                                    </div>
                                                    <p className="text-xs font-bold text-slate-400 text-center">No payment data available</p>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-gray-100">
                                {/* Settings Info */}
                                <div className="space-y-4">
                                    <h4 className="text-sm font-black text-black tracking-tight border-b border-gray-100 pb-2">Settings</h4>
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm font-bold text-gray-400">Recurring</span>
                                            <span className="text-base font-black text-black">{bill.isRecurring ? 'Yes' : 'No'}</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm font-bold text-gray-400">Ai Detected</span>
                                            <span className="text-base font-black text-black">{bill.aiDetected ? 'Yes' : 'No'}</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm font-bold text-gray-400">Notification</span>
                                            <span className="text-base font-black text-black">{bill.notificationDaysBefore} Days</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm font-bold text-gray-400">Late Fee</span>
                                            <span className="text-base font-black text-black">${bill.lateFeeAmount}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Activity Log / Timestamps */}
                                <div className="space-y-4">
                                    <h4 className="text-sm font-black text-black tracking-tight border-b border-gray-100 pb-2">Activity Log</h4>
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm font-bold text-gray-400">Created</span>
                                            <span className="text-base font-black text-black">
                                                {bill.createdAt ? format(new Date(bill.createdAt), 'MMM d, yyyy') : 'N/A'}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm font-bold text-gray-400">Last Sync</span>
                                            <span className="text-base font-black text-black">
                                                {bill.updatedAt ? format(new Date(bill.updatedAt), 'MMM d, yyyy') : 'N/A'}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm font-bold text-gray-400">Reminder</span>
                                            <span className={`text-base font-black ${bill.reminderSent ? 'text-blue-600' : 'text-gray-300'}`}>
                                                {bill.reminderSent ? 'Sent' : 'Not sent'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Notes */}
                            {bill.notes && (
                                <div className="space-y-2">
                                    <h4 className="text-lg font-semibold text-gray-900">Notes</h4>
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-gray-700">{bill.notes}</p>
                                    </div>
                                </div>
                            )}

                            {/* Action Buttons */}
                            {/* Unified Action Buttons */}
                            <div className="flex flex-col gap-4 pt-6 mt-8 border-t border-gray-100">
                                <div className="flex gap-4">
                                    {getEffectiveStatus(bill) !== 'paid' && (
                                        <Button
                                            onClick={() => handleMarkAsPaid(bill)}
                                            className="flex-1 h-12 rounded-xl bg-green-600 hover:bg-green-700 text-white font-black text-[11px] tracking-tight shadow-lg shadow-green-100 transition-all active:scale-95"
                                            disabled={processingBills.has(bill.id)}
                                        >
                                            {processingBills.has(bill.id) ? (
                                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            ) : (
                                                'Mark as Paid'
                                            )}
                                        </Button>
                                    )}
                                    <Button
                                        onClick={() => {
                                            handleStripePayment(bill);
                                        }}
                                        className="flex-1 h-12 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-black text-[11px] tracking-tight shadow-lg shadow-purple-100 transition-all active:scale-95"
                                    >
                                        <CreditCard className="w-4 h-4 mr-2" />
                                        Pay with Stripe
                                    </Button>
                                </div>

                                <div className="flex gap-4">
                                    <Button
                                        onClick={() => {
                                            onClose();
                                            handleEditBill(bill);
                                        }}
                                        variant="outline"
                                        className="flex-1 h-12 rounded-xl text-black font-black text-[11px] tracking-tight border-gray-200 hover:bg-gray-50 transition-all active:scale-95"
                                    >
                                        Edit Bill
                                    </Button>
                                    <Button
                                        onClick={() => {
                                            onClose();
                                            handleDeleteBill(bill);
                                        }}
                                        variant="outline"
                                        className="h-12 px-6 rounded-xl text-red-600 border-red-100 hover:bg-red-50 font-black text-[11px] tracking-tight transition-all active:scale-95"
                                    >
                                        Delete
                                    </Button>
                                </div>

                                {/* Additional Actions (Payment Status, Confirmations) */}
                                {bill.paymentIntentId && (
                                    <div className="flex flex-wrap gap-2 mt-4">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => fetchPaymentStatus(bill)}
                                            disabled={loadingPaymentStatuses.has(bill.id)}
                                            className="text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                        >
                                            {loadingPaymentStatuses.has(bill.id) ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <CheckCircle className="w-3 h-3 mr-1" />}
                                            Refresh Status
                                        </Button>

                                        {savedPaymentMethods && savedPaymentMethods.length > 0 && savedPaymentMethods.map((method) => (
                                            <Button
                                                key={method.id}
                                                variant="outline"
                                                size="sm"
                                                onClick={() => confirmPaymentIntent(bill, method.id)}
                                                disabled={confirmingPayments.has(bill.id)}
                                                className="text-xs text-green-600 hover:text-green-700 hover:bg-green-50"
                                            >
                                                {confirmingPayments.has(bill.id) ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <CheckCircle className="w-3 h-3 mr-1" />}
                                                Pay with {method.brand} ****{method.last4}
                                            </Button>
                                        ))}

                                        {savedPaymentMethods && savedPaymentMethods.length > 0 && savedPaymentMethods.map((method) => (
                                            <Button
                                                key={`sub-${method.id}`}
                                                variant="outline"
                                                size="sm"
                                                onClick={() => createSubscriptionForBill(bill, method.id)}
                                                disabled={creatingSubscriptions.has(bill.id)}
                                                className="text-xs text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                                            >
                                                {creatingSubscriptions.has(bill.id) ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Receipt className="w-3 h-3 mr-1" />}
                                                Auto-pay with {method.brand} ****{method.last4}
                                            </Button>
                                        ))}
                                    </div>
                                )}

                                {/* Payment Confirmation Status */}
                                {bill.paymentIntentId && paymentConfirmations.has(bill.id) && (
                                    <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded-lg">
                                        <div className="flex items-center space-x-2">
                                            <CheckCircle className="w-4 h-4 text-green-600" />
                                            <span className="text-xs text-green-800 font-medium">Payment Confirmed</span>
                                        </div>
                                        <div className="text-xs text-green-700 mt-1">Status: {paymentConfirmations.get(bill.id).status}</div>
                                    </div>
                                )}
                                {bill.paymentIntentId && paymentConfirmationErrors.has(bill.id) && (
                                    <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-lg">
                                        <div className="flex items-center space-x-2">
                                            <AlertTriangle className="w-4 h-4 text-red-600" />
                                            <span className="text-xs text-red-800 font-medium">Confirmation Failed</span>
                                        </div>
                                        <div className="text-xs text-red-700 mt-1">{paymentConfirmationErrors.get(bill.id)}</div>
                                    </div>
                                )}

                                {/* Subscription Creation Status */}
                                {subscriptionCreations.has(bill.id) && (
                                    <div className="mt-2 p-2 bg-orange-50 border border-orange-200 rounded-lg">
                                        <div className="flex items-center space-x-2">
                                            <Receipt className="w-4 h-4 text-orange-600" />
                                            <span className="text-xs text-orange-800 font-medium">Subscription Created</span>
                                        </div>
                                        <div className="text-xs text-orange-700 mt-1">
                                            Status: {subscriptionCreations.get(bill.id).status}
                                            {subscriptionCreations.get(bill.id).subscriptionId && <div className="mt-1 font-mono">ID: {subscriptionCreations.get(bill.id).subscriptionId}</div>}
                                        </div>
                                    </div>
                                )}
                                {subscriptionCreationErrors.has(bill.id) && (
                                    <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-lg">
                                        <div className="flex items-center space-x-2">
                                            <AlertTriangle className="w-4 h-4 text-red-600" />
                                            <span className="text-xs text-red-800 font-medium">Subscription Failed</span>
                                        </div>
                                        <div className="text-xs text-red-700 mt-1">{subscriptionCreationErrors.get(bill.id)}</div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>,
        document.body
    );
};

export default BillDetailsModal;
