import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { motion, useAnimation } from 'framer-motion';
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
  const [level, setLevel] = useState(0);

  // Subtle breathing when idle
  const mascotControls = useAnimation();

  useEffect(() => {
    const handleState = (e) => {
      const { connected, listening, speaking } = e.detail || {};
      if (typeof connected === 'boolean') setIsConnected(connected);
      if (typeof listening === 'boolean') setIsListening(listening);
      if (typeof speaking === 'boolean') setIsSpeaking(speaking);
    };
    const handleLevel = (e) => {
      const lvl = Math.max(0, Math.min(1, e.detail?.level ?? 0));
      setLevel(lvl);
    };
    window.addEventListener('voice-state', handleState);
    window.addEventListener('voice-level', handleLevel);
    return () => {
      window.removeEventListener('voice-state', handleState);
      window.removeEventListener('voice-level', handleLevel);
    };
  }, []);

  // Derived animation magnitudes
  const bounceY = useMemo(() => {
    // When speaking, bounce up to 10px; when listening, small 4px pulse
    if (isSpeaking) return -10 * level;
    if (isListening) return -4 * (0.5 + 0.5 * level);
    return 0;
  }, [isSpeaking, isListening, level]);

  useEffect(() => {
    if (!isSpeaking && !isListening) {
      mascotControls.start({
        scale: [1, 1.02, 1],
        transition: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }
      });
    } else {
      mascotControls.stop();
    }
  }, [isSpeaking, isListening, mascotControls]);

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
          "relative inline-flex items-center gap-3 font-medium rounded-full",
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
        {/* Mascot (SVG) */}
        <motion.div
          animate={{ y: bounceY }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          className="relative"
          aria-hidden
        >
          <motion.svg
            width="32"
            height="32"
            viewBox="0 0 100 100"
            xmlns="http://www.w3.org/2000/svg"
            initial={false}
            animate={mascotControls}
          >
            {/* Body */}
            <defs>
              <radialGradient id="fuzz" cx="50%" cy="40%" r="60%">
                <stop offset="0%" stopColor="#a78bfa" />
                <stop offset="100%" stopColor="#7c3aed" />
              </radialGradient>
            </defs>
            <motion.circle cx="50" cy="55" r="32" fill="url(#fuzz)" />
            {/* Simple spikes */}
            {Array.from({ length: 12 }).map((_, i) => {
              const angle = (i / 12) * Math.PI * 2;
              const x1 = 50 + Math.cos(angle) * 32;
              const y1 = 55 + Math.sin(angle) * 32;
              const x2 = 50 + Math.cos(angle) * 40;
              const y2 = 55 + Math.sin(angle) * 40;
              return (
                <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#7c3aed" strokeWidth="3" strokeLinecap="round" />
              );
            })}
            {/* Eyes */}
            <motion.ellipse cx="38" cy="50" rx="6" ry="8" fill="#fff" animate={{ scaleY: [1, 1, 0.1, 1] }} transition={{ duration: 0.2, repeat: Infinity, repeatDelay: 3.2 }} />
            <motion.ellipse cx="62" cy="50" rx="6" ry="8" fill="#fff" animate={{ scaleY: [1, 1, 0.1, 1] }} transition={{ duration: 0.2, repeat: Infinity, repeatDelay: 4.1 }} />
            <circle cx="38" cy="52" r="3" fill="#4c1d95" />
            <circle cx="62" cy="52" r="3" fill="#4c1d95" />
            {/* Mouth */}
            <motion.ellipse
              cx="50"
              cy={isSpeaking ? 64 : 62}
              rx={isSpeaking ? 6 + 6 * level : 8}
              ry={isSpeaking ? 2 + 6 * level : 2}
              fill="#4c1d95"
              transition={{ type: 'tween', duration: 0.08 }}
            />
          </motion.svg>
        </motion.div>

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
