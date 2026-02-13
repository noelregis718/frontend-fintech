import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, RefreshCw, AlertCircle, Calendar } from 'lucide-react';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';

const AiDetectionModal = ({
    isOpen,
    onClose,
    results,
    params,
    onScanAgain,
    loading = false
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
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 20, opacity: 0 }}
                    className="mx-auto max-w-6xl w-full px-4 pb-4 max-h-[80vh] flex flex-col"
                    onClick={(e) => e.stopPropagation()}
                >
                    {loading ? (
                        <div className="bg-white rounded-[24px] shadow-2xl p-12 flex flex-col items-center justify-center border border-gray-100 min-h-[400px]">
                            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-purple-600 mb-6"></div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">Analyzing Transactions...</h3>
                            <p className="text-gray-500 text-center max-w-md">
                                Our AI is scanning your recent history to find recurring bill patterns. This may take a moment.
                            </p>
                        </div>
                    ) : results && (
                        <div className="bg-white rounded-[24px] shadow-2xl overflow-hidden flex flex-col border border-gray-100">
                            {/* Header */}
                            <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                                <div className="flex items-center">
                                    <div>
                                        <h2 className="text-xl font-bold text-gray-900 tracking-tight">AI Scan Results</h2>
                                        <p className="text-sm text-gray-500">Intelligent bill detection from transactions</p>
                                    </div>
                                </div>
                                <button
                                    onClick={onClose}
                                    className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-gray-100 transition-colors text-gray-400"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="p-6 overflow-y-auto max-h-[calc(80vh-180px)] space-y-8">
                                {/* Detection Summary / Stats */}
                                <div className="grid grid-cols-3 gap-6">
                                    <div className="bg-purple-50/50 rounded-2xl p-5 border border-purple-100/50 text-center group hover:bg-purple-50 transition-colors">
                                        <p className="text-3xl font-extrabold text-purple-600 tracking-tight mb-1">
                                            {results.detected || 0}
                                        </p>
                                        <p className="text-xs font-semibold text-purple-700/70 uppercase tracking-wider">Bills Detected</p>
                                    </div>
                                    <div className="bg-blue-50/50 rounded-2xl p-5 border border-blue-100/50 text-center group hover:bg-blue-50 transition-colors">
                                        <p className="text-3xl font-extrabold text-blue-600 tracking-tight mb-1">
                                            {results.patterns?.length || 0}
                                        </p>
                                        <p className="text-xs font-semibold text-blue-700/70 uppercase tracking-wider">Patterns Found</p>
                                    </div>
                                    <div className="bg-green-50/50 rounded-2xl p-5 border border-green-100/50 text-center group hover:bg-green-50 transition-colors">
                                        <p className="text-3xl font-extrabold text-green-600 tracking-tight mb-1">
                                            {params.confidenceThreshold}%
                                        </p>
                                        <p className="text-xs font-semibold text-green-700/70 uppercase tracking-wider">Confidence</p>
                                    </div>
                                </div>

                                {/* Message */}
                                {results.message && (
                                    <div className="bg-blue-50/30 border border-blue-100/50 rounded-xl p-4 flex items-start gap-3">
                                        <AlertCircle className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                                        <p className="text-blue-900/80 text-sm leading-relaxed">{results.message}</p>
                                    </div>
                                )}

                                {/* Detected Patterns */}
                                {results.patterns && results.patterns.length > 0 && (
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between px-1">
                                            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-widest">Detected Patterns</h3>
                                            <span className="text-[10px] text-gray-400 font-medium">Sorted by match score</span>
                                        </div>
                                        <div className="grid gap-3">
                                            {results.patterns.map((pattern, index) => {
                                                const aiAnalysis = pattern.aiAnalysis || {};
                                                const amount = aiAnalysis.estimated_amount ?? pattern.estimated_amount ?? pattern.amount ?? 0;
                                                const frequency = aiAnalysis.frequency || pattern.frequency || 'unknown';
                                                const confidence = aiAnalysis.confidence ?? pattern.confidence ?? 0;
                                                const confidencePercent = Math.round(confidence);
                                                const formattedAmount = parseFloat(amount || 0).toFixed(2);
                                                const merchantName = pattern.merchant || aiAnalysis.merchant_pattern || pattern.name || 'Unknown';

                                                // Dynamic confidence colors
                                                const getConfColor = (pct) => {
                                                    if (pct > 80) return 'bg-green-100 text-green-700 border-green-200';
                                                    if (pct > 50) return 'bg-orange-100 text-orange-700 border-orange-200';
                                                    return 'bg-red-100 text-red-700 border-red-200';
                                                };

                                                return (
                                                    <div key={index} className="bg-white rounded-xl border border-gray-100 p-4 hover:border-purple-200 hover:shadow-md transition-all duration-300 group">
                                                        <div className="flex items-center justify-between mb-4">
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-2 h-8 rounded-full bg-gray-100 group-hover:bg-purple-400 transition-colors" />
                                                                <h4 className="font-bold text-gray-900 text-base capitalize">{merchantName}</h4>
                                                            </div>
                                                            <Badge variant="outline" className={`text-[10px] py-0.5 px-2 border ${getConfColor(confidencePercent)}`}>
                                                                {confidencePercent}% Accuracy
                                                            </Badge>
                                                        </div>
                                                        <div className="grid grid-cols-2 gap-8 ml-5">
                                                            <div className="space-y-1">
                                                                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Estimated Amount</p>
                                                                <p className="text-xl font-bold text-gray-900 tracking-tight">${formattedAmount}</p>
                                                            </div>
                                                            <div className="space-y-1">
                                                                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Frequency</p>
                                                                <p className="text-base font-semibold text-gray-700 capitalize">{frequency}</p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {/* No Results */}
                                {results.detected === 0 && (
                                    <div className="text-center py-12 px-6">
                                        <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <Calendar className="w-8 h-8 text-gray-300" />
                                        </div>
                                        <h3 className="text-lg font-bold text-gray-900 mb-1">No patterns found</h3>
                                        <p className="text-gray-500 text-sm mb-6">We couldn't identify any recurring bill patterns in this transaction set.</p>

                                        <div className="bg-gray-50/50 rounded-xl p-4 border border-gray-100 inline-block text-left">
                                            <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3 text-center">Current Parameters</h4>
                                            <div className="flex gap-6 text-sm">
                                                <div>
                                                    <span className="text-gray-400 block text-[9px] uppercase font-bold">Lookback</span>
                                                    <span className="font-semibold text-gray-700">{params.lookbackMonths} Months</span>
                                                </div>
                                                <div className="border-l border-gray-200 pl-6">
                                                    <span className="text-gray-400 block text-[9px] uppercase font-bold">Min Occur</span>
                                                    <span className="font-semibold text-gray-700">{params.minOccurrences} Times</span>
                                                </div>
                                                <div className="border-l border-gray-200 pl-6">
                                                    <span className="text-gray-400 block text-[9px] uppercase font-bold">Confidence</span>
                                                    <span className="font-semibold text-gray-700">{params.confidenceThreshold}%</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Footer Actions */}
                            <div className="p-6 border-t border-gray-100 bg-gray-50/30 flex gap-3">
                                <Button
                                    onClick={onClose}
                                    variant="outline"
                                    className="flex-1 h-12 rounded-xl text-gray-600 font-bold hover:bg-gray-100 hover:text-gray-900 transition-all border-gray-200"
                                >
                                    Close Results
                                </Button>
                                <Button
                                    onClick={onScanAgain}
                                    className="flex-1 h-12 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold shadow-lg shadow-purple-200 transition-all active:scale-95"
                                >
                                    <RefreshCw className="w-4 h-4 mr-2" />
                                    Scan Again
                                </Button>
                            </div>
                        </div>
                    )}
                </motion.div>
            </motion.div>
        </AnimatePresence>,
        document.body
    );
};

export default AiDetectionModal;
