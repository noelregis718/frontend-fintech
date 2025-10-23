import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';

const VoiceChatButton = ({ 
  onClick, 
  isActive = false, 
  className = "",
  size = "default",
  showAIPowered = true 
}) => {
  const sizeClasses = {
    sm: "h-8 px-3 text-xs",
    default: "h-10 px-4 text-sm",
    lg: "h-12 px-6 text-base"
  };

  // Live voice UI signals (broadcast by VoiceAgent via window events)
  const [isConnected, setIsConnected] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    const handleState = (e) => {
      const { connected, listening, speaking } = e.detail || {};
      if (typeof connected === 'boolean') setIsConnected(connected);
      if (typeof listening === 'boolean') setIsListening(listening);
      if (typeof speaking === 'boolean') setIsSpeaking(speaking);
    };
    window.addEventListener('voice-state', handleState);
    return () => {
      window.removeEventListener('voice-state', handleState);
    };
  }, []);

  return (
    <div className="flex items-center gap-2">
      {/* Main Voice Chat Button */}
      <motion.button
        onClick={onClick}
        whileHover={{ 
          scale: 1.02,
          boxShadow: "0 10px 30px rgba(99, 102, 241, 0.35)"
        }}
        whileTap={{ scale: 0.98 }}
        transition={{ 
          type: "spring", 
          stiffness: 400, 
          damping: 25 
        }}
        className={cn(
          "relative inline-flex items-center gap-3 font-semibold rounded-full",
          "bg-gradient-to-r from-purple-500 via-indigo-500 to-indigo-600 text-white",
          "border border-transparent",
          "hover:from-purple-600 hover:via-indigo-600 hover:to-indigo-700",
          "focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2",
          "transition-all duration-200 ease-in-out",
          "shadow-lg hover:shadow-xl",
          sizeClasses[size],
          isActive && "ring-2 ring-purple-500 ring-offset-2",
          className
        )}
      >
        <span>{isConnected ? (isSpeaking ? 'Speaking' : isListening ? 'Listening' : 'Connected') : 'Voice Chat'}</span>
        
        {/* Active indicator dot */}
        {isActive && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"
          >
            <motion.div
              animate={{ 
                scale: [1, 1.2, 1],
                opacity: [1, 0.7, 1]
              }}
              transition={{ 
                duration: 1.5,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="w-full h-full bg-green-500 rounded-full"
            />
          </motion.div>
        )}
      </motion.button>

      {/* AI Powered Badge */}
      {showAIPowered && (
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className={cn(
            "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full",
            "bg-gradient-to-r from-gray-100 to-gray-200",
            "border border-gray-300 text-gray-700",
            "text-xs font-medium shadow-sm"
          )}
        >
          {/* Animated Sparkle Icon */}
          <motion.div
            animate={{ 
              rotate: [0, 180, 360],
              scale: [1, 1.1, 1]
            }}
            transition={{ 
              duration: 3,
              repeat: Infinity,
              ease: "linear"
            }}
          >
            <Sparkles className="w-3 h-3" />
          </motion.div>
          <span>AI Powered</span>
        </motion.div>
      )}
    </div>
  );
};

export default VoiceChatButton;
