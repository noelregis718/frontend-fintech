import React from 'react';
import { createPortal } from 'react-dom';
import { ScrollArea } from '../ui/scroll-area';

const ClarityCreditsAnalytics = ({
    isOpen,
    onClose,
    creditAnalytics,
    creditHistory,
    creditBalance,
    conversationCredits,
    creditAnalyticsLoading,
    creditAnalyticsError,
    conversationCreditsLoading,
    conversationCreditsError,
    onInitialize,
    isInitializing
}) => {
    if (!isOpen) return null;

    return createPortal(
        <div
            className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
            onClick={onClose}
        >
            <div
                className="w-[96vw] max-w-5xl bg-white border border-gray-200 rounded-2xl shadow-2xl max-h-[90vh] flex flex-col"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
                    <div>
                        <h2 className="text-lg font-semibold text-gray-900">Clarity Credits Analytics</h2>
                        <p className="text-xs text-gray-500">
                            Detailed usage analytics for your AnkFin AI conversations and credits.
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-1.5 rounded-full text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                    >
                        ✕
                    </button>
                </div>
                <div className="flex-1 min-h-0">
                    <ScrollArea className="h-[70vh] pr-4">
                        <div className="flex flex-col gap-5 px-6 py-4">
                            {creditAnalyticsLoading && !creditAnalytics && (
                                <p className="text-sm text-gray-500">Loading analytics…</p>
                            )}
                            {!creditAnalyticsLoading && creditAnalyticsError && !creditAnalytics && (
                                <p className="text-sm text-red-500">{creditAnalyticsError}</p>
                            )}
                            {!creditAnalyticsLoading && creditAnalytics && (
                                <>
                                    <div className="flex items-center justify-between gap-3">
                                        <p className="text-sm text-gray-600">
                                            Manage and inspect how your Clarity credits are being used across conversations.
                                        </p>
                                    </div>

                                    {/* Current conversation usage */}
                                    <div className="rounded-lg border border-indigo-100 bg-indigo-50 px-5 py-4 text-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
                                                Current conversation usage
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap gap-4 items-center">
                                            {conversationCreditsLoading && (
                                                <p className="text-xs text-indigo-700">Loading conversation usage…</p>
                                            )}
                                            {!conversationCreditsLoading && conversationCreditsError && (
                                                <p className="text-xs text-red-600">{conversationCreditsError}</p>
                                            )}
                                            {!conversationCreditsLoading &&
                                                !conversationCreditsError &&
                                                conversationCredits && (
                                                    <>
                                                        <div className="flex flex-col">
                                                            <span className="text-[11px] text-indigo-700">Exchanges</span>
                                                            <span className="text-sm font-semibold text-indigo-900">
                                                                {conversationCredits.exchangeCount}/{conversationCredits.maxExchanges}
                                                            </span>
                                                        </div>
                                                        <div className="flex flex-col">
                                                            <span className="text-[11px] text-indigo-700">Remaining</span>
                                                            <span className="text-sm font-semibold text-indigo-900">
                                                                {conversationCredits.remainingExchanges}
                                                            </span>
                                                        </div>
                                                        <div className="flex flex-col">
                                                            <span className="text-[11px] text-indigo-700">Status</span>
                                                            <span className="text-sm font-semibold text-indigo-900">
                                                                {conversationCredits.needsMoreCredits
                                                                    ? "Needs more credits"
                                                                    : conversationCredits.isActive
                                                                        ? "Active"
                                                                        : "Inactive"}
                                                            </span>
                                                        </div>
                                                    </>
                                                )}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                                        <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
                                            <p className="text-xs text-gray-500">Current balance</p>
                                            <p className="text-lg font-semibold text-gray-900">
                                                {creditAnalytics.balance}
                                            </p>
                                        </div>
                                        <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
                                            <p className="text-xs text-gray-500">Lifetime earned</p>
                                            <p className="text-lg font-semibold text-emerald-700">
                                                {creditAnalytics.lifetimeEarned}
                                            </p>
                                        </div>
                                        <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
                                            <p className="text-xs text-gray-500">Lifetime spent</p>
                                            <p className="text-lg font-semibold text-rose-700">
                                                {creditAnalytics.lifetimeSpent}
                                            </p>
                                        </div>
                                        <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
                                            <p className="text-xs text-gray-500">Total conversations</p>
                                            <p className="text-lg font-semibold text-gray-900">
                                                {creditAnalytics.totalConversations}
                                            </p>
                                        </div>
                                        <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
                                            <p className="text-xs text-gray-500">Total exchanges</p>
                                            <p className="text-lg font-semibold text-gray-900">
                                                {creditAnalytics.totalExchanges}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="mt-2">
                                        <h3 className="text-sm font-semibold text-gray-900 mb-2">
                                            Recent credit transactions
                                        </h3>
                                        {Array.isArray(creditAnalytics.recentTransactions) &&
                                            creditAnalytics.recentTransactions.length > 0 ? (
                                            <ScrollArea className="h-64 border border-gray-200 rounded-lg bg-gray-50">
                                                <div className="divide-y divide-gray-200">
                                                    {creditAnalytics.recentTransactions.map((txn) => (
                                                        <div
                                                            key={txn.id}
                                                            className="flex items-center justify-between px-3 py-2 text-sm bg-white"
                                                        >
                                                            <div className="flex flex-col">
                                                                <span className="font-medium text-gray-900 capitalize">
                                                                    {txn.type?.replace(/_/g, " ") || "transaction"}
                                                                </span>
                                                                <span className="text-xs text-gray-500">
                                                                    {txn.description || "No description"}
                                                                </span>
                                                                <span className="text-[11px] text-gray-400">
                                                                    {txn.createdAt
                                                                        ? new Date(txn.createdAt).toLocaleString()
                                                                        : ""}
                                                                </span>
                                                            </div>
                                                            <div className="flex flex-col items-end gap-0.5">
                                                                <span
                                                                    className={
                                                                        txn.amount < 0 ? "text-rose-600" : "text-emerald-600"
                                                                    }
                                                                >
                                                                    {txn.amount > 0 ? `+${txn.amount}` : txn.amount}
                                                                </span>
                                                                <span className="text-[11px] text-gray-500">
                                                                    Balance after: {txn.balanceAfter}
                                                                </span>
                                                                {txn.priceUsd != null && (
                                                                    <span className="text-[11px] text-gray-500">
                                                                        Price: ${txn.priceUsd}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </ScrollArea>
                                        ) : (
                                            <p className="text-xs text-gray-500">
                                                No recent credit transactions found.
                                            </p>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    </ScrollArea>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default ClarityCreditsAnalytics;
