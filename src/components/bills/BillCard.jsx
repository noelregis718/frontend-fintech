import React from 'react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { Loader2, AlertTriangle, CheckCircle, X, Clock, CreditCard, Receipt } from 'lucide-react';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';

const BillCard = ({
    bill,
    processingBills = new Set(),
    getEffectiveStatus,
    handleStripePayment,
    handleGetBillDetails,
    handleDeleteBill,
    loadingPaymentStatuses = new Set(),
    fetchPaymentStatus,
    savedPaymentMethods = [],
    confirmPaymentIntent,
    confirmingPayments = new Set(),
    createSubscriptionForBill,
    creatingSubscriptions = new Set(),
    paymentConfirmations = new Map(),
    paymentConfirmationErrors = new Map(),
    subscriptionCreations = new Map(),
    subscriptionCreationErrors = new Map(),
    paymentStatusErrors = new Map(),
    paymentStatuses = new Map()
}) => {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative z-10 bg-slate-50 rounded-xl border border-slate-200 p-6 shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1.5 h-full flex flex-col justify-between"
        >
            <div>
                <div className="flex items-start justify-between mb-4">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold text-gray-900 line-clamp-1" title={bill.name}>{bill.name}</h3>
                        </div>
                        <div className="flex flex-col gap-0.5">
                            {bill.vendor && bill.vendor !== bill.name && (
                                <p className="text-sm text-gray-500 line-clamp-1" title={bill.vendor}>{bill.vendor}</p>
                            )}
                            {(bill.accountName || bill.account_name) && (
                                <div className="flex items-center gap-1 text-[11px] text-gray-400">
                                    <CreditCard className="w-3 h-3" />
                                    <span>{(bill.accountName || bill.account_name)}</span>
                                </div>
                            )}
                        </div>
                    </div>
                    <Badge
                        variant={getEffectiveStatus(bill) === 'paid' ? 'default' : 'secondary'}
                        className={`whitespace-nowrap ${getEffectiveStatus(bill) === 'paid'
                            ? 'bg-green-100 text-green-800'
                            : getEffectiveStatus(bill) === 'overdue'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-yellow-100 text-yellow-800'
                            }`}
                    >
                        {getEffectiveStatus(bill) === 'paid' ? 'Paid' :
                            getEffectiveStatus(bill) === 'pending' ? 'Pending' :
                                getEffectiveStatus(bill) === 'overdue' ? 'Overdue' :
                                    getEffectiveStatus(bill) || 'Pending'}
                    </Badge>
                </div>

                <div className="space-y-3 mb-4">
                    <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Amount</span>
                        <span className="font-semibold text-gray-900">${bill.amount}</span>
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Due Date</span>
                        <span className="text-sm text-gray-900">
                            {(() => {
                                const dueDateValue = bill.nextDueDate || bill.next_due_date || bill.dueDate || bill.due_date;
                                if (dueDateValue) {
                                    try {
                                        return format(new Date(dueDateValue), 'MMM d, yyyy');
                                    } catch (e) {
                                        return 'Invalid date';
                                    }
                                }
                                return 'Not set';
                            })()}
                        </span>
                    </div>
                    {getEffectiveStatus(bill) === 'paid' && (
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">Paid Date</span>
                            <span className="text-sm text-green-600 font-medium">
                                {format(new Date(), 'MMM d, yyyy')}
                            </span>
                        </div>
                    )}
                    <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Frequency</span>
                        <span className="text-sm text-gray-900 capitalize">{bill.frequency}</span>
                    </div>

                    {/* Payment Status Display */}
                    {bill.paymentIntentId && (
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">Payment Status</span>
                            <div className="flex items-center space-x-2">
                                {loadingPaymentStatuses.has(bill.id) ? (
                                    <div className="flex items-center space-x-1">
                                        <Loader2 className="w-3 h-3 animate-spin text-blue-500" />
                                        <span className="text-xs text-blue-600">Loading...</span>
                                    </div>
                                ) : paymentStatusErrors.has(bill.id) ? (
                                    <div className="flex items-center space-x-1">
                                        <AlertTriangle className="w-3 h-3 text-red-500" />
                                        <span className="text-xs text-red-600">Error</span>
                                    </div>
                                ) : paymentStatuses.has(bill.id) ? (
                                    <div className="flex items-center space-x-1">
                                        {(() => {
                                            const status = paymentStatuses.get(bill.id);
                                            const statusConfig = {
                                                'succeeded': { icon: CheckCircle, color: 'text-green-500', bgColor: 'bg-green-100', textColor: 'text-green-800' },
                                                'processing': { icon: Loader2, color: 'text-blue-500', bgColor: 'bg-blue-100', textColor: 'text-blue-800' },
                                                'requires_payment_method': { icon: AlertTriangle, color: 'text-yellow-500', bgColor: 'bg-yellow-100', textColor: 'text-yellow-800' },
                                                'requires_action': { icon: AlertTriangle, color: 'text-orange-500', bgColor: 'bg-orange-100', textColor: 'text-orange-800' },
                                                'failed': { icon: X, color: 'text-red-500', bgColor: 'bg-red-100', textColor: 'text-red-800' }
                                            };
                                            const config = statusConfig[status.status] || { icon: Clock, color: 'text-gray-500', bgColor: 'bg-gray-100', textColor: 'text-gray-800' };
                                            const IconComponent = config.icon;
                                            return (
                                                <>
                                                    <IconComponent className={`w-3 h-3 ${config.color}`} />
                                                    <Badge className={`text-xs ${config.bgColor} ${config.textColor}`}>
                                                        {status.status.replace('_', ' ')}
                                                    </Badge>
                                                </>
                                            );
                                        })()}
                                    </div>
                                ) : (
                                    <div className="flex items-center space-x-1">
                                        <Clock className="w-3 h-3 text-gray-400" />
                                        <span className="text-xs text-gray-500">No status</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Status Messages */}
                <div className="space-y-2 mb-4">
                    {/* Payment Confirmation Status */}
                    {bill.paymentIntentId && paymentConfirmations.has(bill.id) && (
                        <div className="p-2 bg-green-50 border border-green-200 rounded-lg">
                            <div className="flex items-center space-x-2">
                                <CheckCircle className="w-4 h-4 text-green-600" />
                                <span className="text-xs text-green-800 font-medium">Payment Confirmed</span>
                            </div>
                        </div>
                    )}
                    {/* Payment Confirmation Error */}
                    {bill.paymentIntentId && paymentConfirmationErrors.has(bill.id) && (
                        <div className="p-2 bg-red-50 border border-red-200 rounded-lg">
                            <div className="flex items-center space-x-2">
                                <AlertTriangle className="w-4 h-4 text-red-600" />
                                <span className="text-xs text-red-800 font-medium">Confirmation Failed</span>
                            </div>
                            <div className="text-xs text-red-700 mt-1">{paymentConfirmationErrors.get(bill.id)}</div>
                        </div>
                    )}
                </div>
            </div>

            <div className="flex flex-col gap-2 pt-4 border-t border-gray-300 mt-auto">
                <div className="flex gap-2">
                    {getEffectiveStatus(bill) !== 'paid' && (
                        <Button
                            size="sm"
                            onClick={() => handleStripePayment(bill)}
                            className="flex-1 text-xs bg-purple-600 hover:bg-purple-700 text-white truncate"
                            disabled={processingBills.has(bill.id)}
                        >
                            {processingBills.has(bill.id) ? (
                                <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                            ) : (
                                <CreditCard className="w-3 h-3 mr-1" />
                            )}
                            Pay with Stripe
                        </Button>
                    )}
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleGetBillDetails(bill)}
                        className="flex-1 text-xs truncate"
                    >
                        Details
                    </Button>
                </div>

                {/* Secondary Actions Row */}
                <div className="flex gap-2 justify-end">
                    {bill.paymentIntentId && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => fetchPaymentStatus(bill)}
                            disabled={loadingPaymentStatuses.has(bill.id)}
                            className="text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50 px-2 h-7"
                            title="Refresh Status"
                        >
                            <Loader2 className={`w-3 h-3 ${loadingPaymentStatuses.has(bill.id) ? 'animate-spin' : ''}`} />
                        </Button>
                    )}
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteBill(bill)}
                        className="text-xs text-red-600 hover:text-red-700 hover:bg-red-50 px-2 h-7"
                        title="Delete Bill"
                    >
                        <X className="w-3 h-3" />
                    </Button>
                </div>

                {/* Confirmation Actions */}
                {bill.paymentIntentId && savedPaymentMethods.length > 0 && (
                    <div className="flex flex-col gap-1 mt-2">
                        {savedPaymentMethods.map((method) => (
                            <Button
                                key={method.id}
                                variant="outline"
                                size="sm"
                                onClick={() => confirmPaymentIntent(bill, method.id)}
                                disabled={confirmingPayments.has(bill.id)}
                                className="text-xs text-green-600 hover:text-green-700 hover:bg-green-50 w-full justify-start truncate"
                            >
                                {confirmingPayments.has(bill.id) ? (
                                    <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                ) : (
                                    <CheckCircle className="w-3 h-3 mr-1" />
                                )}
                                Confirm with ends in {method.last4}
                            </Button>
                        ))}
                    </div>
                )}
            </div>
        </motion.div>
    );
};

export default BillCard;
