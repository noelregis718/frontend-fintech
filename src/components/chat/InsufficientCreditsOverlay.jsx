import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../ui/button';

const InsufficientCreditsOverlay = ({ isVisible, message, errorCode, onClose, onPurchaseCredits }) => {
    return (
        <AnimatePresence>
            {isVisible && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/50 backdrop-blur-[2px] z-[9998]"
                    />

                    {/* Overlay Content */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        transition={{ type: "spring", duration: 0.5 }}
                        className="fixed inset-0 z-[9999] flex items-center justify-center p-6 pointer-events-none"
                    >
                        <div className="bg-white rounded-2xl shadow-2xl border border-red-100 max-w-md w-full p-8 pointer-events-auto relative overflow-hidden">

                            {/* Title & Description */}
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.3 }}
                                className="text-center mb-6"
                            >
                                <h2 className="text-2xl font-bold text-slate-800 mb-1">
                                    Chat Locked
                                </h2>
                                {errorCode && (
                                    <div className="inline-block px-2 py-0.5 bg-red-50 text-red-600 text-[10px] font-bold rounded uppercase tracking-wider border border-red-100 mb-3">
                                        Status: {errorCode.replace(/_/g, ' ')}
                                    </div>
                                )}
                                <p className="text-slate-600 text-[15px] leading-relaxed font-medium">
                                    {message || "You have insufficient credits to continue this conversation."}
                                </p>
                            </motion.div>

                            {/* Action Button */}
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.4 }}
                                className="flex flex-col gap-3"
                            >
                                <Button
                                    onClick={onPurchaseCredits}
                                    className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white py-6 rounded-xl font-semibold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-center gap-2.5 group"
                                >
                                    Purchase Credits
                                </Button>

                                <button
                                    onClick={onClose}
                                    className="w-full py-3 text-slate-500 hover:text-slate-700 font-semibold text-sm transition-colors"
                                >
                                    Close
                                </button>

                                <p className="text-xs text-center text-slate-400 mt-2">
                                    Unlock unlimited potential with our credit packages.
                                </p>
                            </motion.div>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};

export default InsufficientCreditsOverlay;
