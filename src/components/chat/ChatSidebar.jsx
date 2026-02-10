import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, Plus, Search, PanelLeftClose, PanelLeftOpen, Calendar, Clock, ChevronRight, Hash } from 'lucide-react';
import { ScrollArea } from '../ui/scroll-area';
import { Button } from '../ui/button';

const ChatSidebar = ({
    isSidebarOpen,
    setIsSidebarOpen,
    sortedConversations,
    currentChatId,
    handleConversationSelect,
    handleNewChat
}) => {
    const [searchQuery, setSearchQuery] = useState('');

    const filteredConversations = sortedConversations.filter(c =>
        (c.title || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    const groupConversationsByDate = (convs) => {
        const groups = {
            Today: [],
            Yesterday: [],
            'Previous 7 Days': [],
            Older: []
        };

        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const lastWeek = new Date(today);
        lastWeek.setDate(lastWeek.getDate() - 7);

        convs.forEach(c => {
            const date = new Date(c.updatedAt || c.createdAt);
            if (date >= today) groups.Today.push(c);
            else if (date >= yesterday) groups.Yesterday.push(c);
            else if (date >= lastWeek) groups['Previous 7 Days'].push(c);
            else groups.Older.push(c);
        });

        return Object.entries(groups).filter(([_, items]) => items.length > 0);
    };

    const conversationGroups = groupConversationsByDate(filteredConversations);

    return (
        <>
            <div
                className={`fixed left-0 top-0 bottom-0 bg-white border-r border-slate-200 transition-all duration-300 z-30 flex flex-col ${isSidebarOpen ? 'w-[320px]' : 'w-0 border-r-0'
                    }`}
            >
                <div className={`flex flex-col h-full overflow-hidden ${isSidebarOpen ? 'opacity-100' : 'opacity-0'}`}>
                    {/* Sidebar Header */}
                    <div className="p-4 flex items-center justify-between border-b border-slate-50">
                        <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center">
                                <MessageSquare className="w-5 h-5 text-white" />
                            </div>
                            <h2 className="text-lg font-bold bg-gradient-to-r from-slate-900 to-slate-600 bg-clip-text text-transparent">
                                Chat History
                            </h2>
                        </div>
                        <button
                            onClick={() => setIsSidebarOpen(false)}
                            className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-slate-50 rounded-xl transition-all"
                        >
                            <PanelLeftClose className="w-5 h-5" />
                        </button>
                    </div>

                    {/* New Chat Button */}
                    <div className="px-4 py-4">
                        <Button
                            onClick={handleNewChat}
                            className="w-full h-12 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-2xl shadow-sm group transition-all"
                        >
                            <Plus className="w-5 h-5 mr-2 text-indigo-600 group-hover:rotate-90 transition-transform" />
                            <span className="font-semibold">New Conversation</span>
                        </Button>
                    </div>

                    {/* Search */}
                    <div className="px-4 pb-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search history..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full h-10 pl-9 pr-4 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-indigo-500/10 placeholder:text-slate-400"
                            />
                        </div>
                    </div>

                    {/* History List */}
                    <ScrollArea className="flex-1 px-2">
                        <div className="space-y-6 pb-20">
                            {conversationGroups.map(([groupName, items]) => (
                                <div key={groupName} className="space-y-1">
                                    <h3 className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                                        {groupName === 'Today' && <Clock className="w-3 h-3" />}
                                        {groupName !== 'Today' && <Calendar className="w-3 h-3" />}
                                        {groupName}
                                    </h3>
                                    {items.map((conv) => (
                                        <button
                                            key={conv.id}
                                            onClick={() => handleConversationSelect(conv)}
                                            className={`w-full text-left p-3 rounded-2xl transition-all group relative overflow-hidden ${currentChatId === conv.id
                                                    ? 'bg-indigo-50 text-indigo-700'
                                                    : 'hover:bg-slate-50 text-slate-600'
                                                }`}
                                        >
                                            <div className="flex items-start gap-3">
                                                <div className={`mt-1 p-1.5 rounded-lg transition-colors ${currentChatId === conv.id ? 'bg-indigo-100' : 'bg-slate-100 group-hover:bg-indigo-50'
                                                    }`}>
                                                    <Hash className="w-3 h-3" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className={`text-sm font-semibold truncate ${currentChatId === conv.id ? 'text-indigo-900' : 'text-slate-700'
                                                        }`}>
                                                        {conv.title || 'Untitled Session'}
                                                    </p>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <span className="text-[10px] font-medium opacity-60">
                                                            {conv.messageCount || 0} messages
                                                        </span>
                                                        <span className="text-[10px] opacity-30">•</span>
                                                        <span className="text-[10px] opacity-60">
                                                            {new Date(conv.updatedAt || conv.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </span>
                                                    </div>
                                                </div>
                                                <ChevronRight className={`w-4 h-4 mt-2 transition-all ${currentChatId === conv.id ? 'text-indigo-400 opacity-100' : 'text-slate-300 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5'
                                                    }`} />
                                            </div>
                                            {currentChatId === conv.id && (
                                                <div className="absolute left-0 top-2 bottom-2 w-1 bg-indigo-600 rounded-r-full" />
                                            )}
                                        </button>
                                    ))}
                                </div>
                            ))}

                            {filteredConversations.length === 0 && (
                                <div className="py-10 text-center px-4">
                                    <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3">
                                        <Search className="w-6 h-6 text-slate-300" />
                                    </div>
                                    <p className="text-sm text-slate-500 font-medium">No conversations found</p>
                                    <p className="text-xs text-slate-400 mt-1">Try a different search term or start a new chat.</p>
                                </div>
                            )}
                        </div>
                    </ScrollArea>
                </div>
            </div>

            {/* Toggle Button when closed */}
            {!isSidebarOpen && (
                <button
                    onClick={() => setIsSidebarOpen(true)}
                    className="fixed left-4 top-4 z-40 p-2.5 bg-white border border-slate-200 text-slate-500 hover:text-indigo-600 rounded-xl shadow-sm transition-all hover:shadow-md active:scale-95"
                    title="Open history"
                >
                    <PanelLeftOpen className="w-5 h-5" />
                </button>
            )}

            {/* Overlay for mobile */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-slate-900/20 backdrop-blur-[2px] z-20 md:hidden"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}
        </>
    );
};

export default ChatSidebar;
