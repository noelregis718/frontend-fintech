import React from 'react';
import { motion } from 'framer-motion';
import { Pencil, Copy, Check, Download, FileText, FileJson, Type, RotateCcw, Volume2, VolumeX, XCircle } from 'lucide-react';
import MarkdownRenderer from '../common/MarkdownRenderer';
import { Button } from '../ui/button';

const ChatMessage = ({
    message,
    index,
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
    const isAI = message.sender === 'ai';
    const isUser = message.sender === 'user';
    const isEditing = editingIndex === index;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className={`flex w-full ${isUser && !isEditing ? 'justify-end' : 'justify-start'} transition-all duration-200 ease-in-out`}
        >
            <div className={`group flex flex-col w-full ${isUser && !isEditing ? 'items-end' : 'items-start'} transition-all duration-200 ease-in-out`}>
                <div className="mb-0.5">
                    {isAI ? (
                        <div className="w-7 h-7 rounded-full bg-white border border-gray-200 shadow-sm flex items-center justify-center">
                            <img src="/ankfin-logo.png" alt="AnkFin" className="w-4 h-4 object-contain" />
                        </div>
                    ) : (
                        <>
                            {userProfile?.avatar ? (
                                <img src={userProfile.avatar} alt="User" className="w-7 h-7 rounded-full object-cover" />
                            ) : (
                                <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px] font-semibold">
                                    {userInitial}
                                </div>
                            )}
                        </>
                    )}
                </div>

                <div className={`group relative inline-block rounded-2xl transition-all duration-200 ease-in-out ${isUser
                    ? isEditing ? 'w-full max-w-full' : 'py-2 px-3 bg-indigo-600 text-white rounded-br-lg max-w-[40ch]'
                    : message.isError
                        ? 'py-3 px-4 bg-red-50 text-red-800 border-2 border-red-200 rounded-bl-lg max-w-[80%] shadow-sm'
                        : 'py-2 px-3 bg-slate-100 text-gray-800 rounded-bl-lg max-w-[80%]'
                    }`}>
                    {isUser && !isEditing && (
                        <div className="absolute left-0 -translate-x-full pr-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-all duration-200 flex items-center gap-2">
                            <div className="relative group/editbtn">
                                <button onClick={() => handleStartEdit(index, message.message)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-white rounded-md">
                                    <Pencil className="w-3.5 h-3.5" />
                                </button>
                            </div>
                            <div className="relative group/copybtn">
                                <button onClick={() => handleCopy(message.message, index)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-white rounded-md">
                                    {copiedIndex === index ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                                </button>
                            </div>
                        </div>
                    )}

                    {isUser ? (
                        isEditing ? (
                            <div className="flex flex-col w-full bg-transparent p-0">
                                <textarea
                                    autoFocus
                                    value={editingText}
                                    onChange={(e) => {
                                        setEditingText(e.target.value);
                                        e.target.style.height = 'auto';
                                        e.target.style.height = e.target.scrollHeight + 'px';
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                            e.preventDefault();
                                            handleSaveEdit(index);
                                        } else if (e.key === 'Escape') {
                                            handleCancelEdit();
                                        }
                                    }}
                                    className="bg-indigo-600 border-2 border-white/20 text-white text-base focus:ring-1 focus:ring-white/30 rounded-[24px] resize-none w-full p-4 min-h-[80px] placeholder-white/60 overflow-hidden"
                                    placeholder="Edit your message..."
                                />
                                <div className="flex justify-end gap-4 mt-2 pr-2">
                                    <button onClick={handleCancelEdit} className="text-sm px-4 py-2 font-semibold text-indigo-400 hover:text-indigo-300">Cancel</button>
                                    <button onClick={() => handleSaveEdit(index)} className="text-sm px-8 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-full shadow-lg">Update</button>
                                </div>
                            </div>
                        ) : (
                            <p className="whitespace-pre-wrap text-sm">{message.message}</p>
                        )
                    ) : (
                        <div className="text-sm">
                            {message.isError && (
                                <div className="flex items-center gap-2 mb-2 pb-2 border-b border-red-100 font-bold text-red-600">
                                    <XCircle className="w-4 h-4" />
                                    <span>
                                        {(isInsufficientCredits || message.errorCode === 'INSUFFICIENT_CREDITS')
                                            ? 'Insufficient Credits'
                                            : (message.errorCode ? `Error: ${message.errorCode.replace(/_/g, ' ')}` : 'Notice')}
                                    </span>
                                </div>
                            )}
                            <MarkdownRenderer content={(isInsufficientCredits && message.isError) ? 'You have exhausted your chat credits. Please purchase a credit package to continue.' : message.message} />
                        </div>
                    )}

                    {isAI && (
                        <div className="mt-2 text-xs opacity-70">
                            {message.aiModel && <span className="inline-block mr-2">🤖 {message.aiModel}</span>}
                            {message.processingTime && <span className="inline-block mr-2">⏱️ {message.processingTime}ms</span>}
                        </div>
                    )}

                    {isAI && message.metadata?.suggestedQuestions?.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2 pt-2 border-t border-gray-200/50">
                            {message.metadata.suggestedQuestions.map((q, i) => (
                                <button
                                    key={i}
                                    onClick={() => !isInsufficientCredits && handleSendMessage(q)}
                                    disabled={isInsufficientCredits}
                                    className={`text-xs border px-3 py-1.5 rounded-full shadow-sm transition-all ${isInsufficientCredits
                                        ? 'bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed opacity-60'
                                        : 'bg-white border-gray-200 text-indigo-600 hover:bg-indigo-50'
                                        }`}
                                >
                                    {q}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {isAI && (
                    <div className="flex items-center gap-1 mt-1.5 ml-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 relative">
                        <div className="relative">
                            <button
                                onClick={() => setActiveDownloadMenu(activeDownloadMenu === index ? null : index)}
                                className={`p-1.5 rounded-md transition-all flex items-center gap-1 ${activeDownloadMenu === index ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-indigo-600 hover:bg-white'}`}
                            >
                                <Download className="w-3.5 h-3.5" />
                            </button>
                            {activeDownloadMenu === index && (
                                <div className="absolute bottom-full mb-2 left-0 z-50 min-w-[140px] bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden py-1.5">
                                    <button onClick={() => { downloadAs(message.message, 'pdf'); setActiveDownloadMenu(null); }} className="w-full text-left px-3 py-2 text-xs hover:bg-red-50 flex items-center gap-2"> <FileText className="w-3.5 h-3.5" /> PDF </button>
                                    <button onClick={() => { downloadAs(message.message, 'md'); setActiveDownloadMenu(null); }} className="w-full text-left px-3 py-2 text-xs hover:bg-gray-50 flex items-center gap-2"> <FileJson className="w-3.5 h-3.5" /> Markdown </button>
                                    <button onClick={() => { downloadAs(message.message, 'doc'); setActiveDownloadMenu(null); }} className="w-full text-left px-3 py-2 text-xs hover:bg-blue-50 flex items-center gap-2"> <Type className="w-3.5 h-3.5" /> Word </button>
                                </div>
                            )}
                        </div>
                        <button onClick={() => handleCopy(message.message, index)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-white rounded-md">
                            {copiedIndex === index ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                        <button onClick={() => handleRegenerate(index)} className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-white rounded-md">
                            <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => isSpeaking ? stopSpeaking() : speakText(message.message, true)} className={`p-1.5 rounded-md ${isSpeaking ? 'text-indigo-600 bg-white' : 'text-gray-400 hover:text-indigo-600 hover:bg-white'}`}>
                            {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                        </button>
                    </div>
                )}
            </div>
        </motion.div >
    );
};

export default ChatMessage;
