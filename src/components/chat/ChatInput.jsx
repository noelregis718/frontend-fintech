import React, { useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Paperclip, Mic, MicOff, Send, X, File, Image as ImageIcon, FileText } from 'lucide-react';

export const ChatAttachments = ({ attachments, removeAttachment }) => {
    if (attachments.length === 0) return null;

    return (
        <div className="px-4 py-2 border-t border-slate-100 bg-white/50 backdrop-blur-sm">
            <div className="flex flex-wrap gap-2">
                <AnimatePresence>
                    {attachments.map((file) => (
                        <motion.div
                            key={file.id}
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                            className="group relative flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-lg border border-slate-200"
                        >
                            {file.type.startsWith('image/') ? (
                                <ImageIcon className="w-4 h-4 text-indigo-500" />
                            ) : file.type === 'application/pdf' ? (
                                <FileText className="w-4 h-4 text-red-500" />
                            ) : (
                                <File className="w-4 h-4 text-slate-500" />
                            )}
                            <span className="text-xs font-medium text-slate-600 max-w-[120px] truncate">
                                {file.name}
                            </span>
                            <button
                                onClick={() => removeAttachment(file.id)}
                                className="opacity-0 group-hover:opacity-100 absolute -top-1.5 -right-1.5 p-0.5 bg-slate-800 text-white rounded-full shadow-lg transition-opacity"
                            >
                                <X className="w-3 h-3" />
                            </button>
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>
        </div>
    );
};

const ChatInput = ({
    inputMessage,
    setInputMessage,
    handleSendMessage,
    isLoading,
    isListening,
    startListening,
    stopListening,
    isSpeechSupported,
    attachments,
    removeAttachment,
    handleFileChange,
    fileInputRef,
    isSidebarOpen,
    fixed = true,
    isFullWidthMode = false,
    disabled = false
}) => {
    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    const containerClasses = fixed
        ? `fixed bottom-0 ${isSidebarOpen ? 'left-[320px]' : 'left-0'} right-0 p-4 transition-all duration-300 z-10 bg-[#EFF2F6]/80 backdrop-blur-sm border-t border-slate-200/60`
        : `w-full py-4 px-4 z-10 bg-[#EFF2F6] border-t border-slate-200/60 transition-all duration-300 ${isFullWidthMode ? 'px-6 bg-white' : 'px-4'}`;

    return (
        <div className={containerClasses}>
            <div className={isFullWidthMode ? "w-full" : "max-w-5xl mx-auto"}>
                <ChatAttachments attachments={attachments} removeAttachment={removeAttachment} />
                <div className="bg-white border border-[#E2E8F0] shadow-sm rounded-xl overflow-hidden flex items-center px-4 py-1.5 gap-2 transition-all focus-within:shadow-md focus-within:border-indigo-200">
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        multiple
                        className="hidden"
                    />

                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className={`p-1.5 transition-colors ${disabled ? 'text-slate-300 cursor-not-allowed' : 'text-slate-400 hover:text-indigo-600'}`}
                        title="Attach files"
                        disabled={disabled}
                    >
                        <Paperclip className="w-4 h-4 opacity-70" />
                    </button>

                    <input
                        value={inputMessage}
                        onChange={(e) => setInputMessage(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder={disabled ? "Chat is locked due to insufficient credits" : "Ask about your finances, budgets, or goals..."}
                        className={`flex-1 bg-transparent border-none outline-none text-[#334155] text-[15px] placeholder:font-medium h-11 ${disabled ? 'placeholder:text-slate-400 cursor-not-allowed' : 'placeholder:text-[#94A3B8]'}`}
                        disabled={disabled}
                    />

                    <div className="flex items-center gap-2 pr-0.5 ml-auto">
                        {isSpeechSupported && (
                            <button
                                onClick={isListening ? stopListening : startListening}
                                disabled={disabled}
                                className={`w-10 h-10 flex items-center justify-center rounded-xl transition-all ${disabled
                                    ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                                    : isListening
                                        ? 'bg-red-500 text-white animate-pulse'
                                        : 'bg-[#6366F1] text-white hover:bg-indigo-700'
                                    }`}
                                title={isListening ? 'Stop Listening' : 'Voice Input'}
                            >
                                {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                            </button>
                        )}

                        <button
                            onClick={() => handleSendMessage()}
                            disabled={disabled || isLoading || (!inputMessage.trim() && attachments.length === 0)}
                            className={`w-10 h-10 flex items-center justify-center rounded-xl transition-all ${disabled || isLoading || (!inputMessage.trim() && attachments.length === 0)
                                ? 'bg-[#C7D2FE] text-white cursor-not-allowed opacity-80'
                                : 'bg-[#A5B4FC] text-white hover:bg-[#818CF8] shadow-sm'
                                }`}
                            title="Send Message"
                        >
                            <Send className="w-5 h-5 transform rotate-[-10deg]" />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ChatInput;
