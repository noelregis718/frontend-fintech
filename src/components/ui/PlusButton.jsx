import React, { useState } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/utils';

const PlusButton = ({ 
  onClick, 
  onNewChat,
  showAIPowered = true,
  className = "",
  size = "default",
  variant = "default" // "default", "new-chat", "ai-powered"
}) => {
  const [isHovered, setIsHovered] = useState(false);

  const sizeClasses = {
    sm: "w-8 h-8",
    default: "w-10 h-10",
    lg: "w-12 h-12"
  };

  const iconSizes = {
    sm: "w-4 h-4",
    default: "w-5 h-5",
    lg: "w-6 h-6"
  };

  const handleClick = () => {
    if (onClick) {
      onClick();
    }
    if (onNewChat) {
      onNewChat();
    }
  };

  // Render AI Powered badge variant
  if (variant === "ai-powered") {
    return (
      <motion.div
        whileHover={{ scale: 1.05 }}
        transition={{ duration: 0.2, ease: "easeInOut" }}
        className="cursor-pointer"
      >
        <motion.div
          className={cn(
            "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full",
            "bg-gradient-to-r from-gray-100 to-gray-200",
            "border border-gray-300 text-gray-700",
            "hover:from-gray-200 hover:to-gray-300 hover:border-gray-400",
            "transition-all duration-200 shadow-sm hover:shadow-md",
            "text-xs font-medium"
          )}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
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
      </motion.div>
    );
  }

  // Render new chat button variant
  if (variant === "new-chat") {
    return (
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={handleClick}
        transition={{ duration: 0.2, ease: "easeInOut" }}
        className={cn(
          "relative inline-flex items-center justify-center rounded-lg",
          "bg-gradient-to-br from-gray-100 to-gray-200",
          "border border-gray-300 text-gray-700",
          "hover:from-gray-200 hover:to-gray-300 hover:border-gray-400",
          "focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2",
          "transition-all duration-200 ease-in-out",
          "shadow-sm hover:shadow-md",
          sizeClasses[size],
          className
        )}
        title="Start new chat"
      >
        <motion.div
          whileHover={{ rotate: 90 }}
          transition={{ duration: 0.2 }}
        >
          <Plus className={cn("font-bold", iconSizes[size])} />
        </motion.div>
      </motion.button>
    );
  }

  // Render default variant with optional AI Powered badge
  return (
    <div className="flex items-center gap-2">
      <motion.button
        whileHover={{ 
          scale: 1.05,
          boxShadow: "0 4px 15px rgba(0, 0, 0, 0.1)"
        }}
        whileTap={{ scale: 0.95 }}
        onClick={handleClick}
        transition={{ 
          type: "spring", 
          stiffness: 400, 
          damping: 25 
        }}
        className={cn(
          "relative inline-flex items-center justify-center rounded-lg",
          "bg-gradient-to-br from-gray-100 to-gray-200",
          "border border-gray-300 text-gray-700",
          "hover:from-gray-200 hover:to-gray-300 hover:border-gray-400",
          "focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2",
          "transition-all duration-200 ease-in-out",
          "shadow-sm hover:shadow-md",
          sizeClasses[size],
          className
        )}
      >
        <motion.div
          whileHover={{ rotate: 90 }}
          transition={{ duration: 0.2 }}
        >
          <Plus className={cn("font-bold", iconSizes[size])} />
        </motion.div>
      </motion.button>

      {/* Optional AI Powered badge */}
      {showAIPowered && (
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          whileHover={{ scale: 1.05 }}
          className="cursor-pointer"
        >
          <motion.div
            className={cn(
              "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full",
              "bg-gradient-to-r from-gray-100 to-gray-200",
              "border border-gray-300 text-gray-700",
              "hover:from-gray-200 hover:to-gray-300 hover:border-gray-400",
              "transition-all duration-200 shadow-sm hover:shadow-md",
              "text-xs font-medium"
            )}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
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
        </motion.div>
      )}
    </div>
  );
};

export default PlusButton;
