import React, { useState } from 'react';
import { motion } from 'framer-motion';
import VoiceChatButton from './VoiceChatButton';
import PlusButton from './PlusButton';

const VoiceChatDemo = () => {
  const [isVoiceActive, setIsVoiceActive] = useState(false);

  const handleVoiceClick = () => {
    setIsVoiceActive(!isVoiceActive);
    console.log('Voice Chat clicked');
  };

  const handlePlusClick = () => {
    console.log('Plus button clicked');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center gap-3 p-6 bg-white rounded-2xl shadow-lg border border-gray-200"
    >
      {/* Voice Chat Button with AI Powered Badge */}
      <VoiceChatButton
        onClick={handleVoiceClick}
        isActive={isVoiceActive}
        size="default"
        showAIPowered={true}
      />

      {/* Plus Button */}
      <PlusButton
        onClick={handlePlusClick}
        size="default"
      />
    </motion.div>
  );
};

export default VoiceChatDemo;
