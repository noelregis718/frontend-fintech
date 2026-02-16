import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, AlertCircle, Lightbulb, ThumbsUp, X } from 'lucide-react';

const NotificationsPanel = ({
    unreadCount,
    onMarkAllAsRead,
    generationResult,
    insightsSummary,
    allNotifications,
    onNotificationClick,
    onDismissInsight
}) => {
    return (
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden ring-1 ring-black/5 max-h-[420px] flex flex-col w-full md:w-80">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-white/50 sticky top-0 z-10 backdrop-blur-md">
                <div className="flex flex-col">
                    <h3 className="text-sm font-bold text-gray-900">Notifications</h3>
                    <span className="text-[10px] font-medium text-indigo-600">
                        {unreadCount} New
                    </span>
                </div>
                {unreadCount > 0 && (
                    <button
                        onClick={onMarkAllAsRead}
                        className="text-[10px] font-bold text-gray-400 hover:text-indigo-600 transition-colors"
                    >
                        Mark all as read
                    </button>
                )}
            </div>

            <div className="overflow-y-auto overflow-x-hidden py-0 no-scrollbar custom-scrollbar flex-1">
                <div className="p-3 bg-white/30">
                    {allNotifications && allNotifications.length > 0 ? (
                        allNotifications.map((n) => (
                            <div
                                key={n.id}
                                className="px-4 py-3 hover:bg-indigo-50/50 transition-colors cursor-pointer group relative border-l-2 border-transparent hover:border-indigo-500 bg-white rounded-lg mb-2 shadow-sm border border-gray-50/50"
                                onClick={() => onNotificationClick(n)}
                            >
                                <div className="flex gap-3">
                                    <div className="flex flex-col min-w-0 flex-1">
                                        <div className="flex justify-between items-start">
                                            <span className="text-[11px] font-bold text-gray-900 leading-tight mb-0.5 truncate group-hover:text-indigo-600 transition-colors">{n.title}</span>
                                            {n.isBill && n.badgeText && (
                                                <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-md ${n.daysUntilDue <= 1 ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}`}>
                                                    {n.badgeText}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-[10px] text-gray-500 leading-normal line-clamp-2">{n.message}</p>

                                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-50">
                                            <span className="text-[9px] text-gray-400 font-medium">
                                                {n.isBill && n.dueDate ? new Date(n.dueDate).toLocaleDateString() : new Date(n.createdAt).toLocaleDateString()}
                                            </span>

                                            <div className="flex items-center gap-2">
                                                {n.status === 'unread' && (
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onNotificationClick(n);
                                                        }}
                                                        className="text-[9px] font-bold text-indigo-600 hover:text-indigo-700 hover:underline transition-colors"
                                                    >
                                                        Mark read
                                                    </button>
                                                )}
                                                <button
                                                    onClick={(e) => onDismissInsight(e, n.id)}
                                                    className="text-[9px] font-bold text-gray-400 hover:text-red-500 hover:underline transition-colors"
                                                >
                                                    Dismiss
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="py-12 flex flex-col items-center justify-center text-center px-6">
                            <div className="w-12 h-12 bg-gray-50 rounded-2xl flex items-center justify-center mb-3">
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-gray-300">
                                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                                    <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                                </svg>
                            </div>
                            <p className="text-[11px] font-bold text-gray-900">All caught up!</p>
                            <p className="text-[10px] text-gray-500 mt-1">No new notifications at the moment.</p>
                        </div>
                    )}
                </div>
            </div>

            {allNotifications && allNotifications.length > 0 && (
                <div className="p-3 border-t border-gray-100 bg-gray-50/50 text-center hidden">
                    <button className="text-[10px] font-bold text-indigo-600 hover:text-indigo-700 transition-colors">
                        View All Activity
                    </button>
                </div>
            )}
        </div>
    );
};

export default NotificationsPanel;
