import React, { useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ScrollArea } from '../ui/scroll-area';
import ChatMessage from './ChatMessage';
import SiriOrb from '../ui/siri-orb';

const ChatMessageList = ({
    messages,
    isLoading,
    editingIndex,
    editingText,
    setEditingText,
    handleStartEdit,
    handleCancelEdit,
    handleSaveEdit,
    handleCopy,
    copiedIndex,
    activeDownloadMenu,
    setActiveDownloadMenu,
    downloadAs,
    handleRegenerate,
    isSpeaking,
    stopSpeaking,
    speakText,
    userInitial,
    userProfile,
    handleSendMessage,
    isInsufficientCredits
}) => {
    const bottomRef = useRef(null);

    useEffect(() => {
        if (bottomRef.current) {
            bottomRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, isLoading]);

    return (
        <ScrollArea className="flex-1 w-full px-3 overflow-x-hidden">
            <div className="flex flex-col gap-8 pt-6 pb-2">
                <AnimatePresence initial={false}>
                    {messages.map((message, index) => (
                        <div key={message.id || index} className="flex flex-col">
                            <ChatMessage
                                message={message}
                                index={index}
                                editingIndex={editingIndex}
                                editingText={editingText}
                                setEditingText={setEditingText}
                                handleStartEdit={handleStartEdit}
                                handleCancelEdit={handleCancelEdit}
                                handleSaveEdit={handleSaveEdit}
                                handleCopy={handleCopy}
                                copiedIndex={copiedIndex}
                                activeDownloadMenu={activeDownloadMenu}
                                setActiveDownloadMenu={setActiveDownloadMenu}
                                downloadAs={downloadAs}
                                handleRegenerate={handleRegenerate}
                                isSpeaking={isSpeaking}
                                stopSpeaking={stopSpeaking}
                                speakText={speakText}
                                userInitial={userInitial}
                                userProfile={userProfile}
                                handleSendMessage={handleSendMessage}
                                isInsufficientCredits={isInsufficientCredits}
                            />
                            {index === messages.length - 1 && (
                                <div className="border-t border-slate-100/60 w-full mt-4" />
                            )}
                        </div>
                    ))}
                </AnimatePresence>

                {isLoading && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="flex items-center gap-4 bg-slate-50/50 backdrop-blur-sm self-start px-4 py-3 rounded-2xl border border-slate-100"
                    >
                        <div className="relative">
                            <SiriOrb size="24px" isLoading={true} />
                            <div className="absolute inset-0 bg-indigo-500/10 blur-xl rounded-full" />
                        </div>
                        <div className="flex flex-col gap-0.5">
                            <span className="text-sm font-medium text-slate-600">Thinking ...</span>
                            <div className="flex gap-1">
                                {[0, 1, 2].map((i) => (
                                    <motion.div
                                        key={i}
                                        animate={{ opacity: [0.3, 1, 0.3] }}
                                        transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                                        className="w-1 h-1 bg-indigo-400 rounded-full"
                                    />
                                ))}
                            </div>
                        </div>
                    </motion.div>
                )}
                <div ref={bottomRef} className="h-0 w-full" />
            </div>
        </ScrollArea>
    );
};

export default ChatMessageList;
