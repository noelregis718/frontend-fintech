import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    X,
    Trash2,
    Bell
} from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogBody,
} from "../ui/dialog";
import { Button } from "../ui/button";

const NotificationCard = ({ notification, onMarkRead, onDismiss }) => {
    const {
        id,
        title,
        message,
        status,
        metadata,
        isBill
    } = notification;

    const isUnread = status === 'unread';

    return (
        <motion.div
            layout
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={`p-3 rounded-xl border ${isUnread
                ? 'bg-white border-indigo-100'
                : 'bg-gray-50/50 border-gray-100'
                }`}
        >
            <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                    <h4 className={`text-sm font-bold ${isUnread ? 'text-gray-900' : 'text-gray-600'}`}>
                        {title}
                    </h4>
                    {isUnread && (
                        <span className="text-[10px] font-bold text-indigo-600">NEW</span>
                    )}
                </div>

                <p className={`text-xs leading-relaxed ${isUnread ? 'text-gray-600' : 'text-gray-500'}`}>
                    {message}
                </p>

                {/* Data Values Only */}
                {metadata && (
                    <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
                        {metadata.oldIncome !== undefined && (
                            <div className="flex flex-col">
                                <span className="text-gray-400 font-medium">Previous:</span>
                                <span className="font-bold text-gray-700">${Number(metadata.oldIncome).toLocaleString()}</span>
                            </div>
                        )}
                        {metadata.newIncome !== undefined && (
                            <div className="flex flex-col">
                                <span className="text-gray-400 font-medium">Current:</span>
                                <span className="font-bold text-gray-900">${Number(metadata.newIncome).toLocaleString()}</span>
                            </div>
                        )}
                        {metadata.changePercent !== undefined && (
                            <div className="col-span-2 pt-1 border-t border-gray-100 mt-1 flex justify-between">
                                <span className="text-gray-400">Change:</span>
                                <span className={`font-bold ${metadata.direction === 'increased' ? 'text-emerald-600' : 'text-rose-600'}`}>
                                    {metadata.direction === 'increased' ? '+' : '-'}{Math.abs(metadata.changePercent).toFixed(1)}%
                                </span>
                            </div>
                        )}
                    </div>
                )}

                <div className="flex items-center gap-3 mt-3">
                    {isUnread && (
                        <button
                            className="text-[10px] font-bold text-indigo-600 hover:underline"
                            onClick={() => onMarkRead(id)}
                        >
                            Mark Read
                        </button>
                    )}
                    {!isBill && (
                        <button
                            className="text-[10px] font-bold text-gray-400 hover:text-red-500 hover:underline flex items-center gap-1"
                            onClick={() => onDismiss(id)}
                        >
                            <Trash2 size={10} />
                            Remove
                        </button>
                    )}
                </div>
            </div>
        </motion.div>
    );
};

export default function NotificationDetailsModal({
    isOpen,
    onOpenChange,
    notifications,
    onMarkRead,
    onDismiss
}) {
    // Filter out bills and read notifications as requested
    // Filter out bills and read notifications as requested
    const safeNotifications = Array.isArray(notifications) ? notifications : [];
    const filteredNotifications = safeNotifications; // Parent already handles filtering for active flags

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-xl max-h-[85vh] flex flex-col p-0 overflow-hidden bg-[#F8FAFC]">
                <DialogHeader className="px-5 pt-3 pb-0 bg-white border-b border-gray-100">
                    <DialogTitle className="text-lg font-bold text-gray-900 pb-2">
                        Flagged Transactions
                    </DialogTitle>
                </DialogHeader>

                <DialogBody className="px-5 pt-2 pb-5 overflow-y-auto">
                    <div className="space-y-2">
                        <AnimatePresence mode="popLayout" initial={false}>
                            {filteredNotifications.length > 0 ? (
                                filteredNotifications.map((notification) => (
                                    <NotificationCard
                                        key={notification.id}
                                        notification={notification}
                                        onMarkRead={onMarkRead}
                                        onDismiss={onDismiss}
                                    />
                                ))
                            ) : (
                                <div className="py-20 text-center">
                                    <p className="text-sm text-gray-400">No data to display</p>
                                </div>
                            )}
                        </AnimatePresence>
                    </div>
                </DialogBody>
            </DialogContent>
        </Dialog>
    );
}
