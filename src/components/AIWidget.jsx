import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, MessageCircle, Loader2 } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { cn } from '../lib/utils';
import { buildPageContext } from '../utils/pageContextBuilder';
import { ChatService } from '../services/api/chatService';
import { useFinancialDataContext } from '../contexts/FinancialDataContext';
import toast from 'react-hot-toast';

export default function AIWidget() {
    const location = useLocation();
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [inputValue, setInputValue] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [conversationId, setConversationId] = useState(null);
    const [conversationLoaded, setConversationLoaded] = useState(false);
    const messagesEndRef = useRef(null);

    // Use the shared FinancialDataContext instead of individual hooks
    // This avoids duplicate API calls and infinite render loops
    const {
        plaidAccounts = [],
        plaidTotalBalance = 0,
        plaidLoading = false,
        transactions = [],
        transactionsLoading = false,
        receipts = [],
        receiptsLoading = false,
        forecastData = null,
        forecastLoading = false,
        isLoading: contextLoading = false,
    } = useFinancialDataContext();

    // Get user from localStorage (memoize to prevent re-renders)
    const [user] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('user') || '{}');
        } catch {
            return {};
        }
    });

    // Memoize the load conversation function
    const loadConversationMessages = useCallback(async (convId) => {
        if (!convId) return;

        try {
            const response = await ChatService.getConversation(convId);
            if (response?.data?.messages) {
                const formattedMessages = response.data.messages.map(msg => ({
                    id: msg.id,
                    type: msg.sender === 'user' ? 'user' : 'agent',
                    text: msg.message
                }));
                setMessages(formattedMessages);
            }
        } catch (error) {
            console.error('Failed to load conversation:', error);
            // If conversation not found (404), clear the invalid ID to start fresh
            if (error.response && error.response.status === 404) {
                console.log('Conversation not found, resetting...');
                setConversationId(null);
                setMessages([]);
                localStorage.removeItem('ankfin_widget_conversation_id');
            }
        }
    }, []);

    // Load conversation ID from localStorage only once on mount
    /*
    useEffect(() => {
        const savedConversationId = localStorage.getItem('ankfin_widget_conversation_id');
        if (savedConversationId && !conversationLoaded) {
            setConversationId(savedConversationId);
            loadConversationMessages(savedConversationId);
            setConversationLoaded(true);
        }
    }, [loadConversationMessages, conversationLoaded]);
    */

    // Auto-scroll to bottom when messages change
    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!inputValue.trim() || isLoading) return;

        const userMessage = inputValue.trim();
        setInputValue('');

        // Add user message to UI
        const userMsgObj = {
            id: Date.now(),
            type: 'user',
            text: userMessage
        };
        setMessages(prev => [...prev, userMsgObj]);
        setIsLoading(true);

        try {
            // Build page context with safe defaults from shared context
            const pageContext = buildPageContext({
                pathname: location.pathname,
                user: user || {},
                bills: [],  // Bills loaded lazily by backend tools if needed
                goals: [],  // Goals loaded lazily by backend tools if needed
                transactions: Array.isArray(transactions) ? transactions : [],
                receipts: Array.isArray(receipts) ? receipts : [],
                plaidData: {
                    accounts: Array.isArray(plaidAccounts) ? plaidAccounts : [],
                    totalBalance: plaidTotalBalance || 0
                },
                cashFlowData: forecastData || null
            });

            console.log('📊 Sending page context to AI:', {
                currentPage: location.pathname,
                contextKeys: Object.keys(pageContext),
                hasConversationId: !!conversationId
            });

            // Send message to backend with page context
            const payload = {
                message: userMessage,
                metadata: {
                    app_context: pageContext,
                    currentPage: location.pathname,
                    exchangeType: 'text'
                }
            };

            // Only include conversationId if it exists
            if (conversationId) {
                payload.conversationId = conversationId;
            }

            console.log('📤 Sending message payload:', {
                hasMessage: !!payload.message,
                messageLength: payload.message?.length,
                hasMetadata: !!payload.metadata,
                hasConversationId: !!payload.conversationId,
                metadataKeys: payload.metadata ? Object.keys(payload.metadata) : []
            });

            const response = await ChatService.sendMessage(payload);

            console.log('✅ Received response:', {
                hasData: !!response?.data,
                conversationId: response?.data?.conversationId,
                messageLength: response?.data?.message?.length
            });

            // Save conversation ID
            if (response?.data?.conversationId && !conversationId) {
                setConversationId(response.data.conversationId);
                localStorage.setItem('ankfin_widget_conversation_id', response.data.conversationId);
            }

            // Add AI response to UI
            const aiMessage = {
                id: response.data.id || Date.now() + 1,
                type: 'agent',
                text: response.data.message
            };
            setMessages(prev => [...prev, aiMessage]);

        } catch (error) {
            console.error('❌ Failed to send message:', {
                status: error.response?.status,
                statusText: error.response?.statusText,
                errorData: error.response?.data,
                message: error.message
            });

            // Show error message
            const errorMsg = {
                id: Date.now() + 1,
                type: 'agent',
                text: error.response?.data?.error?.message || error.response?.data?.message || 'Sorry, I encountered an error. Please try again.'
            };
            setMessages(prev => [...prev, errorMsg]);

            if (error.response?.status === 402) {
                toast.error('Insufficient credits. Please purchase more Clarity Credits (C2).');
            } else if (error.response?.status === 400) {
                toast.error('Invalid request. Please check your input and try again.');
            } else {
                toast.error('Failed to send message. Please try again.');
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleNewConversation = () => {
        setMessages([]);
        setConversationId(null);
        localStorage.removeItem('ankfin_widget_conversation_id');
    };

    const dataLoading = contextLoading;

    return (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.8, y: 20 }}
                        className="mb-4 w-[380px] bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col"
                        style={{ maxHeight: '600px', height: '500px' }}
                    >
                        {/* Header */}
                        <div className="bg-slate-900 p-4 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div>
                                    <h3 className="text-white font-bold text-sm">AI Assistant</h3>
                                    <div className="flex items-center gap-1.5">
                                        {dataLoading ? (
                                            <>
                                                <Loader2 className="w-2 h-2 text-yellow-500 animate-spin" />
                                                <span className="text-xs text-slate-300 font-medium">Loading context...</span>
                                            </>
                                        ) : (
                                            <>
                                                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                                                <span className="text-xs text-slate-300 font-medium">Page-aware on {location.pathname}</span>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <button
                                onClick={() => setIsOpen(false)}
                                className="text-slate-400 hover:text-white transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Chat Area */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
                            {messages.length === 0 && (
                                <div className="text-center text-slate-500 text-sm mt-8">
                                    <MessageCircle className="w-12 h-12 mx-auto mb-2 text-slate-300" />
                                    <p>Ask me anything about your finances on this page!</p>
                                    <p className="text-xs mt-1">I can see all the data you're viewing.</p>
                                </div>
                            )}

                            {messages.map((msg) => (
                                <div
                                    key={msg.id}
                                    className={cn(
                                        "flex w-full",
                                        msg.type === 'user' ? "justify-end" : "justify-start"
                                    )}
                                >
                                    <div
                                        className={cn(
                                            "max-w-[85%] p-3 rounded-2xl text-sm leading-relaxed",
                                            msg.type === 'user'
                                                ? "bg-indigo-600 text-white rounded-tr-sm"
                                                : "bg-white border border-slate-200 text-slate-700 shadow-sm rounded-tl-sm"
                                        )}
                                    >
                                        {msg.text}
                                    </div>
                                </div>
                            ))}

                            {isLoading && (
                                <div className="flex justify-start">
                                    <div className="bg-white border border-slate-200 p-3 rounded-2xl rounded-tl-sm shadow-sm">
                                        <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                                    </div>
                                </div>
                            )}

                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input Area */}
                        <div className="p-3 bg-white border-t border-slate-100">
                            <form onSubmit={handleSendMessage} className="relative">
                                <input
                                    type="text"
                                    placeholder="Ask about what you see on this page..."
                                    value={inputValue}
                                    onChange={(e) => setInputValue(e.target.value)}
                                    disabled={isLoading || dataLoading}
                                    className="w-full pl-4 pr-12 py-3 bg-slate-50 border-0 rounded-xl text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 transition-all disabled:opacity-50"
                                />
                                <button
                                    type="submit"
                                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                                    disabled={!inputValue.trim() || isLoading || dataLoading}
                                >
                                    {isLoading ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <Send className="w-4 h-4" />
                                    )}
                                </button>
                            </form>
                            {messages.length > 0 && (
                                <button
                                    onClick={handleNewConversation}
                                    className="text-xs text-slate-500 hover:text-slate-700 mt-2"
                                >
                                    Start new conversation
                                </button>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Floating Toggle Button */}
            <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsOpen(!isOpen)}
                className="relative group"
            >
                <div className="absolute inset-0 bg-indigo-500 rounded-full blur opacity-40 group-hover:opacity-60 transition-opacity duration-300 animate-pulse" />
                <div className="relative w-14 h-14 bg-gradient-to-tr from-indigo-600 to-violet-600 rounded-full flex items-center justify-center shadow-xl border border-white/20 overflow-hidden">
                    <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20" />
                    {isOpen ? (
                        <X className="w-7 h-7 text-white" />
                    ) : (
                        <MessageCircle className="w-7 h-7 text-white" />
                    )}
                </div>

                {!isOpen && (
                    <span className="absolute right-full mr-4 top-1/2 -translate-y-1/2 bg-slate-900 text-white text-xs font-bold px-3 py-1.5 rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none translate-x-2 group-hover:translate-x-0 shadow-lg">
                        AI Agent (Page-Aware)
                    </span>
                )}
            </motion.button>
        </div>
    );
}
