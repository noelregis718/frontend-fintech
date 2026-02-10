import React from 'react';
import { createPortal } from 'react-dom';
import { ScrollArea } from '../ui/scroll-area';

const CreditHistory = ({
    isOpen,
    onClose,
    history,
    isLoading,
    error
}) => {
    if (!isOpen) return null;

    return createPortal(
        <div
            className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
            onClick={onClose}
        >
            <div
                className="w-[95vw] max-w-2xl bg-white border border-gray-200 rounded-xl shadow-2xl max-h-[80vh] flex flex-col"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between p-4 border-b border-gray-200">
                    <div>
                        <h2 className="text-sm font-semibold text-gray-900">Clarity Credit History</h2>
                        <p className="text-xs text-gray-500">
                            Recent transactions for your Clarity credits.
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-1 rounded-full text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                    >
                        ✕
                    </button>
                </div>
                <div className="flex-1 min-h-0">
                    <ScrollArea className="h-[60vh] pr-2">
                        <div className="p-4 space-y-2">
                            {isLoading && (
                                <p className="text-xs text-gray-500">Loading history…</p>
                            )}
                            {!isLoading && error && (
                                <p className="text-xs text-red-500">{error}</p>
                            )}
                            {!isLoading &&
                                !error &&
                                history &&
                                history.map((txn) => {
                                    const txnDate = txn.createdAt ? new Date(txn.createdAt) : null;
                                    const dateStr = txnDate ? txnDate.toLocaleDateString('en-US', {
                                        month: 'short',
                                        day: 'numeric',
                                        year: 'numeric'
                                    }) : '';
                                    const timeStr = txnDate ? txnDate.toLocaleTimeString('en-US', {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                        hour12: true
                                    }) : '';
                                    const balanceAfter = txn.balanceAfter || txn.balance_after || null;
                                    const priceUsd = txn.priceUsd || txn.price_usd || null;

                                    return (
                                        <div
                                            key={txn.id}
                                            className="bg-white border border-gray-200 rounded-lg px-3 py-2.5 space-y-2 hover:bg-gray-50 transition-colors"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <span className="font-semibold text-sm text-gray-900 capitalize">
                                                            {txn.type?.replace(/_/g, " ") || "Transaction"}
                                                        </span>
                                                    </div>
                                                    <p className="text-xs text-gray-600 mb-1.5">
                                                        {txn.description || 'No description available'}
                                                    </p>
                                                    <div className="flex flex-wrap items-center gap-3 text-[10px] text-gray-500">
                                                        <div className="flex items-center gap-1">
                                                            <span className="font-medium">Date:</span>
                                                            <span>{dateStr}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1">
                                                            <span className="font-medium">Time:</span>
                                                            <span>{timeStr}</span>
                                                        </div>
                                                        {balanceAfter != null && (
                                                            <div className="flex items-center gap-1">
                                                                <span className="font-medium">Balance after:</span>
                                                                <span className="text-gray-700">{balanceAfter}</span>
                                                            </div>
                                                        )}
                                                        {priceUsd != null && (
                                                            <div className="flex items-center gap-1">
                                                                <span className="font-medium">Price:</span>
                                                                <span className="text-gray-700">${priceUsd}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="flex flex-col items-end flex-shrink-0">
                                                    <span
                                                        className={`text-base font-bold ${txn.amount < 0 ? "text-red-600" : "text-emerald-600"
                                                            }`}
                                                    >
                                                        {txn.amount > 0 ? `+${txn.amount}` : txn.amount}
                                                    </span>
                                                    <span className="text-[10px] text-gray-400 mt-0.5">
                                                        credits
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            {!isLoading &&
                                !error &&
                                history &&
                                history.length === 0 && (
                                    <p className="text-xs text-gray-500">
                                        No credit history available yet.
                                    </p>
                                )}
                        </div>
                    </ScrollArea>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default CreditHistory;
