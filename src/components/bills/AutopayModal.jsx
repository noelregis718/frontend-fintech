import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { CreditCard, X } from 'lucide-react';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';

const AutopayModal = ({
    isOpen,
    onClose,
    results,
    onProcessAgain
}) => {
    if (!isOpen) return null;

    return createPortal(
        <AnimatePresence>
            {isOpen && (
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
                        className="bg-white rounded-lg shadow-xl max-w-4xl w-full p-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <CreditCard className="w-5 h-5 text-green-600" />
                                <h2 className="text-lg font-semibold">Autopay Processing Results</h2>
                            </div>
                            <button
                                onClick={onClose}
                                className="text-gray-400 hover:text-gray-600"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {results && (
                            <div className="space-y-4">
                                {/* Processing Summary */}
                                <div className="bg-gray-50 rounded-lg p-3">
                                    <div className="grid grid-cols-4 gap-3 text-center">
                                        <div>
                                            <p className="text-xl font-bold text-green-600">
                                                {results.processed || 0}
                                            </p>
                                            <p className="text-xs text-gray-600">Processed</p>
                                        </div>
                                        <div>
                                            <p className="text-xl font-bold text-red-600">
                                                {results.failed || 0}
                                            </p>
                                            <p className="text-xs text-gray-600">Failed</p>
                                        </div>
                                        <div>
                                            <p className="text-xl font-bold text-blue-600">
                                                ${results.totalAmount || 0}
                                            </p>
                                            <p className="text-xs text-gray-600">Total Amount</p>
                                        </div>
                                        <div>
                                            <p className="text-xl font-bold text-purple-600">
                                                {results.dryRun ? 'Yes' : 'No'}
                                            </p>
                                            <p className="text-xs text-gray-600">Dry Run</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Results Details */}
                                {results.results && results.results.length > 0 && (
                                    <div>
                                        <h3 className="text-base font-semibold mb-3">Processing Results</h3>
                                        <div className="space-y-2">
                                            {results.results.map((result, index) => (
                                                <div key={index} className="bg-gray-50 rounded-lg p-3">
                                                    <div className="flex items-center justify-between">
                                                        <div>
                                                            <p className="font-medium">{result.billName || `Bill ${index + 1}`}</p>
                                                            <p className="text-sm text-gray-600">
                                                                Amount: ${result.amount || 0}
                                                            </p>
                                                        </div>
                                                        <Badge
                                                            variant={result.success ? 'default' : 'destructive'}
                                                            className={result.success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}
                                                        >
                                                            {result.success ? 'Success' : 'Failed'}
                                                        </Badge>
                                                    </div>
                                                    {result.error && (
                                                        <p className="text-sm text-red-600 mt-2">{result.error}</p>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* No Results */}
                                {(!results.results || results.results.length === 0) && (
                                    <div className="text-center py-4">
                                        <CreditCard className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                                        <h3 className="text-base font-medium text-gray-900 mb-2">No Bills Processed</h3>
                                        <p className="text-gray-500 mb-3 text-sm">
                                            No eligible bills were found for autopay processing.
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="flex gap-2 mt-4">
                            <Button
                                onClick={onClose}
                                variant="outline"
                                size="sm"
                                className="flex-1"
                            >
                                Close
                            </Button>
                            <Button
                                onClick={onProcessAgain}
                                size="sm"
                                className="flex-1 bg-green-600 hover:bg-green-700"
                            >
                                Process Again
                            </Button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body
    );
};

export default AutopayModal;
