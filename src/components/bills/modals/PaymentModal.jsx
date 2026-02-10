import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Loader2, CheckCircle } from 'lucide-react';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import DatePicker from '../../ui/date-picker';

const PaymentModal = ({
    isOpen,
    onClose,
    bill,
    form
}) => {
    if (!isOpen || !bill) return null;

    const {
        paymentFormData,
        setPaymentFormData,
        paymentFormLoading,
        paymentFormError,
        handlePaymentSubmit
    } = form;

    return createPortal(
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50"
                onClick={onClose}
            >
                <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                    className="bg-white rounded-lg shadow-xl max-w-md w-full"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="p-6 border-b border-gray-200">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                                    <CheckCircle className="w-5 h-5 text-green-600" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-900">Mark Bill as Paid</h3>
                                    <p className="text-sm text-gray-600">{bill.name} - {bill.vendor}</p>
                                </div>
                            </div>
                            <button
                                onClick={onClose}
                                className="text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    <div className="p-6">
                        <form onSubmit={handlePaymentSubmit} className="space-y-4">
                            <div>
                                <Label htmlFor="paidAmount">Amount Paid</Label>
                                <Input
                                    id="paidAmount"
                                    type="number"
                                    step="0.01"
                                    value={paymentFormData.paidAmount}
                                    onChange={(e) => setPaymentFormData({ ...paymentFormData, paidAmount: e.target.value })}
                                    placeholder="79.99"
                                    required
                                />
                                <p className="text-xs text-gray-500 mt-1">
                                    Original amount: ${bill.amount}
                                </p>
                            </div>

                            <div>
                                <Label htmlFor="paidDate">Payment Date</Label>
                                <DatePicker
                                    value={paymentFormData.paidDate}
                                    onChange={(val) => setPaymentFormData({ ...paymentFormData, paidDate: val })}
                                    placeholder="Select payment date"
                                    required
                                />
                            </div>

                            {paymentFormError && (
                                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                                    <p className="text-red-800 text-sm">{paymentFormError}</p>
                                </div>
                            )}

                            <div className="flex gap-3 pt-4">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={onClose}
                                    className="flex-1"
                                    disabled={paymentFormLoading}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                                    disabled={paymentFormLoading}
                                >
                                    {paymentFormLoading ? (
                                        <>
                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            Processing...
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle className="w-4 h-4 mr-2" />
                                            Mark as Paid
                                        </>
                                    )}
                                </Button>
                            </div>
                        </form>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>,
        document.body
    );
};

export default PaymentModal;
