import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircleOff, Plus, Sparkles } from 'lucide-react';
import { Button } from '../ui/button';

const ExhaustedChatOverlay = ({ isVisible, onStartNewChat }) => {
    return (
        <AnimatePresence>
            {isVisible && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-black/40 backdrop-blur-sm z-40"
                    />

                    {/* Overlay Content */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        transition={{ type: "spring", duration: 0.5 }}
                        className="absolute inset-0 z-50 flex items-center justify-center p-6"
                    >
                        <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 max-w-md w-full p-8">
                            {/* Icon */}
                            <div className="flex justify-center mb-6">
                                <motion.div
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{ delay: 0.2, type: "spring" }}
                                    className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-100 to-indigo-100 flex items-center justify-center"
                                >
                                    <MessageCircleOff className="w-10 h-10 text-purple-600" />
                                </motion.div>
                            </div>

                            {/* Title & Description */}
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.3 }}
                                className="text-center mb-6"
                            >
                                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                                    Conversation Limit Reached
                                </h2>
                                <p className="text-gray-600 text-sm leading-relaxed">
                                    You've reached the maximum number of messages for this conversation.
                                    Start a new chat to continue your journey with AnkFin AI!
                                </p>
                            </motion.div>

                            {/* Message count indicator */}
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.4 }}
                                className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-lg p-4 mb-6 border border-purple-200"
                            >
                                <div className="flex items-center justify-center gap-2 text-sm">
                                    <Sparkles className="w-4 h-4 text-purple-600" />
                                    <span className="text-gray-700">
                                        <span className="font-semibold text-purple-600">10 exchanges</span> completed
                                    </span>
                                </div>
                                <p className="text-xs text-center text-gray-500 mt-2">
                                    Each conversation supports up to 10 question-answer exchanges
                                </p>
                            </motion.div>

                            {/* Action Button */}
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.5 }}
                            >
                                <Button
                                    onClick={onStartNewChat}
                                    className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white py-6 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center gap-2 group"
                                >
                                    <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-200" />
                                    Start New Chat
                                    <Sparkles className="w-4 h-4 ml-1" />
                                </Button>
                            </motion.div>

                            {/* Additional info */}
                            <motion.p
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.6 }}
                                className="text-xs text-center text-gray-500 mt-4"
                            >
                                Your previous conversations are saved in the sidebar
                            </motion.p>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};

export default ExhaustedChatOverlay;
