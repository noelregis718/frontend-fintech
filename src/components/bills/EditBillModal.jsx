import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, X, Loader2 } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../ui/select';
import { Switch } from '../ui/switch';
import DatePicker from '../ui/date-picker';
import FormError from '../common/FormError';

const EditBillModal = ({
    isOpen,
    onClose,
    onSubmit,
    formData,
    setFormData,
    loading,
    error
}) => {
    if (!isOpen) return null;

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
                    className="bg-white rounded-lg shadow-2xl max-w-6xl w-full text-xs text-left"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="p-6 border-b border-gray-200">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <Settings className="w-6 h-6 text-purple-600" />
                                <h2 className="text-xl font-semibold text-gray-900">Edit Bill</h2>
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
                        <form onSubmit={onSubmit} className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Left Column */}
                                <div className="space-y-4">
                                    <div>
                                        <Label htmlFor="edit-name">Bill Name</Label>
                                        <Input
                                            id="edit-name"
                                            value={formData.name || ''}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            placeholder="Internet Service"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="edit-vendor">Vendor</Label>
                                        <Input
                                            id="edit-vendor"
                                            value={formData.vendor || ''}
                                            onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                                            placeholder="Comcast"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="edit-amount">Amount</Label>
                                        <Input
                                            id="edit-amount"
                                            type="number"
                                            step="0.01"
                                            value={formData.amount || ''}
                                            onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                                            placeholder="79.99"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="edit-nextDueDate">Next Due Date *</Label>
                                        <DatePicker
                                            value={formData.nextDueDate || ''}
                                            onChange={(val) => setFormData({ ...formData, nextDueDate: val })}
                                            placeholder="Select next due date"
                                            required
                                        />
                                        {formData.nextDueDate && (
                                            <p className="text-xs text-gray-500 mt-1">
                                                Current: {new Date(formData.nextDueDate).toLocaleDateString()}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* Right Column */}
                                <div className="space-y-4">
                                    <div>
                                        <Label htmlFor="edit-category">Category</Label>
                                        <Select value={formData.category || 'utilities'} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                                            <SelectTrigger className="h-10 rounded-md border-gray-300">
                                                <SelectValue placeholder="Category" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="utilities">Utilities</SelectItem>
                                                <SelectItem value="rent">Rent</SelectItem>
                                                <SelectItem value="insurance">Insurance</SelectItem>
                                                <SelectItem value="subscription">Subscription</SelectItem>
                                                <SelectItem value="loans">Loans</SelectItem>
                                                <SelectItem value="other">Other</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div>
                                        <Label htmlFor="edit-frequency">Frequency</Label>
                                        <Select value={formData.frequency || 'monthly'} onValueChange={(v) => setFormData({ ...formData, frequency: v })}>
                                            <SelectTrigger className="h-10 rounded-md border-gray-300">
                                                <SelectValue placeholder="Frequency" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="monthly">Monthly</SelectItem>
                                                <SelectItem value="quarterly">Quarterly</SelectItem>
                                                <SelectItem value="yearly">Yearly</SelectItem>
                                                <SelectItem value="weekly">Weekly</SelectItem>
                                                <SelectItem value="one-time">One-time</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div>
                                        <Label htmlFor="edit-notificationDays">Notification Days Before</Label>
                                        <Input
                                            id="edit-notificationDays"
                                            type="number"
                                            min="1"
                                            max="30"
                                            value={formData.notificationDaysBefore || 3}
                                            onChange={(e) => setFormData({ ...formData, notificationDaysBefore: parseInt(e.target.value) || 3 })}
                                            placeholder="3"
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="edit-lateFee">Late Fee Amount</Label>
                                        <Input
                                            id="edit-lateFee"
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={formData.lateFeeAmount || 0}
                                            onChange={(e) => setFormData({ ...formData, lateFeeAmount: parseFloat(e.target.value) || 0 })}
                                            placeholder="0.00"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Additional Settings Row */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-4">
                                    <div className="flex items-center space-x-2">
                                        <Switch
                                            id="edit-isRecurring"
                                            checked={formData.isRecurring || false}
                                            onCheckedChange={(checked) => setFormData({ ...formData, isRecurring: checked })}
                                        />
                                        <Label htmlFor="edit-isRecurring">Recurring Bill</Label>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <Switch
                                            id="edit-autopayEnabled"
                                            checked={formData.autopayEnabled || false}
                                            onCheckedChange={(checked) => setFormData({ ...formData, autopayEnabled: checked })}
                                        />
                                        <Label htmlFor="edit-autopayEnabled">Enable Auto-pay</Label>
                                    </div>
                                </div>
                                <div className="space-y-4">
                                    <div>
                                        <Label htmlFor="edit-notes">Notes (Optional)</Label>
                                        <textarea
                                            id="edit-notes"
                                            value={formData.notes || ''}
                                            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                            placeholder="Additional notes about this bill..."
                                            className="w-full p-2 border border-gray-300 rounded-md h-20 resize-none"
                                        />
                                    </div>
                                </div>
                            </div>

                            {error && <FormError message={error} />}

                            <div className="flex gap-3 pt-4 border-t border-gray-200">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={onClose}
                                    className="flex-1"
                                    disabled={loading}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    className="flex-1"
                                    disabled={loading}
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            Updating...
                                        </>
                                    ) : (
                                        'Update Bill'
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

export default EditBillModal;
