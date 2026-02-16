import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Check, X } from 'lucide-react';
import { Button } from '../ui/button';

export default function FlaggedTransactionsWidget({
    notification,
    onConfirm,
    onDismiss,
    onViewAll
}) {
    console.log('🚩 FlaggedTransactionsWidget: Received notification:', notification);

    console.log('🚩 FlaggedTransactionsWidget: Received notification:', notification);

    // If no notification is provided, do not render the widget
    if (!notification) return null;

    const displayNotification = notification;

    const { title, transaction, metadata, type } = displayNotification;

    // Extract display values based on notification type and metadata
    let amount = 0;
    let description = '';

    if (type === 'income_updated') {
        amount = parseFloat(metadata?.newIncome || 0);
        description = metadata?.direction === 'increased' ? 'Income Increase' : 'Income Update';
    } else {
        amount = parseFloat(metadata?.amount || transaction?.amount || 0);
        description = transaction?.description || 'Detected Deposit';
    }

    const displayAmount = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
    }).format(amount);

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-2 bg-white border border-gray-100 rounded-lg p-1.5 shadow-sm ml-2"
        >
            <div className="flex items-center gap-2 px-1">
                <div className="max-w-[180px]">
                    <h4 className="text-[11px] font-bold text-gray-900 leading-tight truncate">
                        {title}
                    </h4>
                    <p className="text-[9px] text-gray-500 font-medium leading-tight truncate">
                        {type === 'income_updated' ? `New: ${displayAmount}` : `${displayAmount} • ${description}`}
                    </p>
                </div>
            </div>

            <div className="flex items-center gap-1 border-l border-gray-100 pl-2">
                <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-1.5 text-[9px] font-bold text-indigo-600 hover:bg-indigo-50"
                    onClick={onConfirm}
                >
                    Confirm
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-1.5 text-[9px] font-bold text-gray-400 hover:bg-gray-50"
                    onClick={onDismiss}
                >
                    Ignore
                </Button>
            </div>

            <button
                type="button"
                onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    onViewAll && onViewAll();
                }}
                className="ml-1 w-7 h-7 flex items-center justify-center rounded-full text-indigo-400 hover:text-indigo-600 hover:bg-indigo-50 transition-all cursor-pointer border border-indigo-50"
                title="View Insights"
            >
                <ArrowRight className="w-4 h-4" />
            </button>
        </motion.div>
    );
}
