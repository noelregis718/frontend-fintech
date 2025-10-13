import React from 'react';
import { Phone, Sparkles } from 'lucide-react';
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

  return (
    <div className="flex items-center gap-2">
      {/* Main Voice Chat Button */}
      <motion.button
        onClick={onClick}
        whileHover={{ 
          scale: 1.02,
          boxShadow: "0 8px 25px rgba(26, 115, 232, 0.15)"
        }}
        whileTap={{ scale: 0.98 }}
        transition={{ 
          type: "spring", 
          stiffness: 400, 
          damping: 25 
        }}
        className={cn(
          "relative inline-flex items-center gap-2 font-medium rounded-full",
          "bg-gradient-to-r from-blue-50 to-blue-100",
          "border border-blue-200 text-blue-700",
          "hover:from-blue-100 hover:to-blue-200 hover:border-blue-300",
          "focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2",
          "transition-all duration-200 ease-in-out",
          "shadow-sm hover:shadow-md",
          sizeClasses[size],
          isActive && "ring-2 ring-blue-500 ring-offset-2",
          className
        )}
      >
        {/* Animated Phone Icon */}
        <motion.div
          animate={isActive ? { 
            rotate: [0, -10, 10, -10, 0],
            scale: [1, 1.1, 1]
          } : {}}
          transition={{ 
            duration: 0.6,
            repeat: isActive ? Infinity : 0,
            repeatDelay: 2
          }}
        >
          <Phone className="w-4 h-4" />
        </motion.div>
        
        <span>Voice Chat</span>
        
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
