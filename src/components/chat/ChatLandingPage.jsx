import React from 'react';
import { motion } from 'framer-motion';
import { Mic } from 'lucide-react';
import { SiriOrb } from '../ui/siri-orb';
import { Button } from '../ui/button';

export default function ChatLandingPage({ onStartVoiceChat, onOpenChat }) {
    return (
        <div
            className="flex-1 flex flex-col items-center justify-center p-6 bg-white relative cursor-text"
            onClick={onOpenChat}
        >
            <div className="flex flex-col items-center max-w-md w-full text-center space-y-8">
                {/* Animated Siri-style Orb */}
                <div className="relative group overflow-visible">
                    <SiriOrb
                        size="320px"
                        animationDuration={8}
                        className="drop-shadow-[0_20px_50px_rgba(139,92,246,0.3)] transition-transform duration-700 group-hover:scale-105"
                    />
                </div>

                {/* Heading */}
                <motion.h1
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="text-[40px] font-bold text-[#6366F1] tracking-tight"
                >
                    How can I help you?
                </motion.h1>

                {/* Action Button */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5 }}
                    className="w-full max-w-[280px]"
                    onClick={(e) => e.stopPropagation()}
                >
                    <Button
                        onClick={onStartVoiceChat}
                        className="w-full h-[60px] bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] hover:from-[#4F46E5] hover:to-[#7C3AED] text-white rounded-full text-[18px] font-bold shadow-lg shadow-indigo-100/50 transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-3"
                    >
                        <div className="w-6 h-6 flex items-center justify-center rounded-full bg-white/20">
                            <Mic className="w-4 h-4 text-white" />
                        </div>
                        Start Voice Chat
                    </Button>
                </motion.div>

                {/* Footer Hint */}
                <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.4 }}
                    transition={{ delay: 0.8 }}
                    className="text-[#64748B] text-[15px] font-medium tracking-wide !mt-12"
                >
                    Tap anywhere else to type
                </motion.p>
            </div>
        </div>
    );
}
