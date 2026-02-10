import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../../ui/select';
import DatePicker from '../../ui/date-picker';
import FormError from '../../common/FormError';

const AddBillModal = ({
    isOpen,
    onClose,
    form,
    loading
}) => {
    const {
        formData,
        setFormData,
        formError,
        handleAddBill
    } = form;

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
                    className="bg-white rounded-lg shadow-2xl max-w-4xl w-full p-6"
                    onClick={(e) => e.stopPropagation()}
                >
                    <h2 className="text-xl font-semibold mb-6">Add New Bill</h2>
                    <form onSubmit={handleAddBill} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Left Column */}
                            <div className="space-y-4">
                                <div>
                                    <Label htmlFor="name">Bill Name</Label>
                                    <Input
                                        id="name"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        placeholder="Electric Bill"
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="vendor">Vendor</Label>
                                    <Input
                                        id="vendor"
                                        value={formData.vendor}
                                        onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                                        placeholder="ConEd"
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="amount">Amount</Label>
                                    <Input
                                        id="amount"
                                        type="number"
                                        step="0.01"
                                        value={formData.amount}
                                        onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                                        placeholder="89.99"
                                    />
                                </div>
                            </div>

                            {/* Right Column */}
                            <div className="space-y-4">
                                <div>
                                    <Label htmlFor="dueDate">Due Date</Label>
                                    <DatePicker
                                        value={formData.dueDate}
                                        onChange={(val) => setFormData({ ...formData, dueDate: val })}
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="category">Category</Label>
                                    <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                                        <SelectTrigger className="h-10 rounded-md border-gray-300">
                                            <SelectValue placeholder="Category" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="utilities">Utilities</SelectItem>
                                            <SelectItem value="rent">Rent</SelectItem>
                                            <SelectItem value="insurance">Insurance</SelectItem>
                                            <SelectItem value="subscription">Subscription</SelectItem>
                                            <SelectItem value="other">Other</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div>
                                    <Label htmlFor="frequency">Frequency</Label>
                                    <Select value={formData.frequency} onValueChange={(v) => setFormData({ ...formData, frequency: v })}>
                                        <SelectTrigger className="h-10 rounded-md border-gray-300">
                                            <SelectValue placeholder="Frequency" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="monthly">Monthly</SelectItem>
                                            <SelectItem value="quarterly">Quarterly</SelectItem>
                                            <SelectItem value="yearly">Yearly</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </div>

                        {/* Additional Settings Row */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <Label htmlFor="notificationDaysBefore">Notification Days Before</Label>
                                <Input
                                    id="notificationDaysBefore"
                                    type="number"
                                    min="1"
                                    max="30"
                                    value={formData.notificationDaysBefore}
                                    onChange={(e) => setFormData({ ...formData, notificationDaysBefore: parseInt(e.target.value) || 3 })}
                                    placeholder="3"
                                />
                            </div>
                            <div>
                                <Label htmlFor="lateFeeAmount">Late Fee Amount</Label>
                                <Input
                                    id="lateFeeAmount"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={formData.lateFeeAmount}
                                    onChange={(e) => setFormData({ ...formData, lateFeeAmount: parseFloat(e.target.value) || 0 })}
                                    placeholder="0.00"
                                />
                            </div>
                        </div>

                        {formError && <FormError message={formError} />}

                        <div className="flex gap-3 pt-4">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={onClose}
                                className="flex-1"
                            >
                                Cancel
                            </Button>
                            <Button type="submit" className="flex-1" disabled={loading}>
                                {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : 'Add Bill'}
                            </Button>
                        </div>
                    </form>
                </motion.div>
            </motion.div>
        </AnimatePresence>,
        document.body
    );
};

export default AddBillModal;
