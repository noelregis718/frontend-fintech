import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CreditCard } from 'lucide-react';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { Switch } from '../../ui/switch';

const AutopayConfigModal = ({
    isOpen,
    onClose,
    configData,
    setConfigData,
    onSubmit
}) => {
    if (!isOpen) return null;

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
                                    <CreditCard className="w-5 h-5 text-green-600" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-900">Configure Autopay Processing</h3>
                                    <p className="text-sm text-gray-600">Set parameters for autopay processing</p>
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
                        <form onSubmit={onSubmit} className="space-y-4">
                            <div>
                                <Label htmlFor="dryRun">Dry Run Mode</Label>
                                <div className="flex items-center gap-3 mt-2">
                                    <Switch
                                        id="dryRun"
                                        checked={configData.dryRun}
                                        onCheckedChange={(checked) => setConfigData({ ...configData, dryRun: checked })}
                                    />
                                    <Label htmlFor="dryRun" className="text-sm">
                                        {configData.dryRun ? 'Simulation Mode (No actual payments)' : 'Live Mode (Real payments will be processed)'}
                                    </Label>
                                </div>
                                <p className="text-xs text-gray-500 mt-1">
                                    {configData.dryRun
                                        ? 'This will simulate the autopay process without making actual payments.'
                                        : 'This will process real payments for eligible bills.'}
                                </p>
                            </div>

                            <div>
                                <Label htmlFor="maxAmount">Maximum Amount per Bill</Label>
                                <Input
                                    id="maxAmount"
                                    type="number"
                                    step="0.01"
                                    value={configData.maxAmount}
                                    onChange={(e) => setConfigData({ ...configData, maxAmount: e.target.value })}
                                    placeholder="100.00"
                                    required
                                />
                                <p className="text-xs text-gray-500 mt-1">
                                    Only bills with amounts up to this limit will be processed for autopay.
                                </p>
                            </div>

                            <div className="flex gap-3 pt-4">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={onClose}
                                    className="flex-1"
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                                >
                                    <CreditCard className="w-4 h-4 mr-2" />
                                    Process Autopay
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

export default AutopayConfigModal;
