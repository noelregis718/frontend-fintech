import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import SkeletonList from '../common/SkeletonList';
import Pagination from '../common/Pagination';

const ReceiptList = ({
    receipts = [],
    tempReceipts = null,
    isSearchMode,
    searchResults = [],
    searchMessage = '',
    loading,
    error,
    currentPage,
    totalPages,
    allReceiptsCount,
    onClearSearch,
    onReceiptClick,
    onReceiptOpen,
    onDeleteClick,
    onPrevPage,
    onNextPage,
    hasPrevPage,
    hasNextPage
}) => {
    const displayReceipts = tempReceipts || receipts;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -5 }}
            transition={{ duration: 0.3 }}
            className="bg-white rounded-[20px] border border-gray-100 shadow-xl p-6 hover:shadow-2xl transition-all duration-300"
        >
            <div className="relative z-10">
                <Card className="bg-transparent shadow-none border-0">
                    <CardHeader className="p-0 mb-6">
                        <div className="flex flex-col">
                            <CardTitle className="text-slate-900 text-lg font-bold tracking-tight">
                                {isSearchMode ? 'Search Results' : 'Recent Receipts'}
                            </CardTitle>
                            <div className="mt-1 flex items-center justify-between">
                                <p className="text-[13px] text-slate-500 font-medium tracking-tight">
                                    {isSearchMode
                                        ? `${searchResults.length} results • ${searchMessage}`
                                        : (allReceiptsCount > 0 ? `Page ${currentPage} of ${totalPages} • ${allReceiptsCount} receipts` : '')}
                                </p>
                                {isSearchMode && (
                                    <button
                                        onClick={onClearSearch}
                                        className="text-[10px] font-black text-indigo-600 hover:text-indigo-700 uppercase tracking-widest hover:underline"
                                    >
                                        Clear Search
                                    </button>
                                )}
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2.5">
                            {isSearchMode ? (
                                searchResults.length === 0 ? (
                                    <div className="text-center py-8">
                                        <p className="text-gray-500 mb-4">No receipts found matching your search.</p>
                                    </div>
                                ) : (
                                    <AnimatePresence>
                                        {searchResults.map(receipt => (
                                            <ReceiptItem
                                                key={receipt.id}
                                                receipt={receipt}
                                                onClick={() => onReceiptClick(receipt)}
                                                onOpen={(e) => onReceiptOpen(e, receipt)}
                                                onDelete={(e) => onDeleteClick(e, receipt)}
                                            />
                                        ))}
                                    </AnimatePresence>
                                )
                            ) : loading ? (
                                <SkeletonList rows={6} />
                            ) : error ? (
                                <div className="text-center py-8">
                                    <p className="text-red-500 font-bold mb-4">Failed to load receipts</p>
                                </div>
                            ) : !displayReceipts?.length ? (
                                <div className="text-center py-8">
                                    <p className="text-gray-500 mb-4">No receipts processed yet.</p>
                                </div>
                            ) : (
                                <>
                                    <AnimatePresence>
                                        {displayReceipts.map(receipt => (
                                            <ReceiptItem
                                                key={receipt.id}
                                                receipt={receipt}
                                                onClick={() => onReceiptClick(receipt)}
                                                onOpen={(e) => onReceiptOpen(e, receipt)}
                                                onDelete={(e) => onDeleteClick(e, receipt)}
                                            />
                                        ))}
                                    </AnimatePresence>
                                    {displayReceipts.length > 0 && (
                                        <div className="pt-2">
                                            <Pagination
                                                page={currentPage}
                                                onPrev={onPrevPage}
                                                onNext={onNextPage}
                                                disabledPrev={!hasPrevPage}
                                                disabledNext={!hasNextPage}
                                            />
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </motion.div>
    );
};

const ReceiptItem = ({ receipt, onClick, onOpen, onDelete }) => {
    const amount = receipt.amount ?? 0;
    const dateStr = receipt.date ? format(new Date(receipt.date), 'MMM d, yyyy') : '-';

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center justify-between p-3 border border-gray-100 bg-white rounded-xl shadow-sm hover:shadow-md hover:-translate-y-0.5 cursor-pointer transition-all duration-200"
            onClick={onClick}
        >
            <div className="flex items-center gap-3">
                <div className="flex items-center gap-3 text-sm">
                    <span className="text-gray-500">{receipt.currency || 'USD'}</span>
                    {amount > 0 && <span className="text-gray-900 font-semibold">{amount.toFixed(2)}</span>}
                    <span className="text-gray-400">|</span>
                    <span className="text-gray-600 line-clamp-1 max-w-[26ch]">{receipt.vendorName || 'Unknown Vendor'}</span>
                    <span className="text-gray-400">|</span>
                    <span className="text-gray-600">{dateStr}</span>
                    <span className="text-gray-400">|</span>
                    <span className="text-gray-600 capitalize">{receipt.payment_method || 'cash'}</span>
                    <span className="text-gray-400">|</span>
                    <span className="text-gray-600 capitalize">{receipt.category || 'other'}</span>
                </div>
            </div>
            <div className="flex items-center gap-2">
                <span className={`text-sm rounded-full px-3 py-1 ${receipt.processingStatus === 'completed' ? 'bg-green-100 text-green-800' :
                        receipt.processingStatus === 'processing' ? 'bg-blue-100 text-blue-800' :
                            receipt.processingStatus === 'failed' ? 'bg-red-100 text-red-800' :
                                'bg-yellow-100 text-yellow-800'
                    }`}>
                    {receipt.processingStatus || 'pending'}
                </span>
                {receipt.imageUrl && (
                    <button onClick={onOpen} className="px-3 py-1.5 rounded-md hover:bg-slate-100 text-slate-600">
                        <span className="text-[10px] font-black uppercase tracking-widest">View</span>
                    </button>
                )}
                <button onClick={onDelete} className="px-3 py-1.5 rounded-md hover:bg-rose-50 text-rose-500">
                    <span className="text-[10px] font-black uppercase tracking-widest">Delete</span>
                </button>
            </div>
        </motion.div>
    );
};

export default ReceiptList;
