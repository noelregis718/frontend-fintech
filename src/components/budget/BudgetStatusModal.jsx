import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronDown, ChevronUp, ShoppingBag, CreditCard } from 'lucide-react';
import { format, isSameMonth } from 'date-fns';
import { Dialog, DialogContent } from '../ui/dialog';

const BudgetStatusModal = ({
    isOpen,
    onClose,
    transactions = [],
    selectedMonth = new Date(),
    formatCurrency,
    formatCategoryName
}) => {
    const [expandedCategory, setExpandedCategory] = useState(null);

    const monthName = format(selectedMonth, 'MMMM yyyy');

    const cleanString = (str) => {
        if (!str || typeof str !== 'string') return '';
        return str.trim();
    };

    const toTitleCase = (str) => {
        if (!str) return '';
        return str.toLowerCase().split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    };

    const getDisplayMerchant = (t) => {
        const cleanName = cleanString(t.name);
        const cleanMerchantName = cleanString(t.merchant_name || t.merchantName);
        const cleanMerchant = (typeof t.merchant === 'string') ? cleanString(t.merchant) : (t.merchant?.name ? cleanString(t.merchant.name) : '');
        const cleanVendor = cleanString(t.vendor);
        const cleanDescription = cleanString(t.description);

        // Specific fields usually best
        if (cleanMerchantName && cleanMerchantName.length > 2) return toTitleCase(cleanMerchantName);
        if (cleanMerchant && cleanMerchant.length > 2) return toTitleCase(cleanMerchant);
        if (cleanVendor && cleanVendor.length > 2) return toTitleCase(cleanVendor);

        // Name vs Description - avoid generic terms
        const generics = ['transaction', 'payment', 'transfer', 'withdrawal', 'deposit', 'check', 'debit', 'credit', 'purchase', 'bill pay', 'online payment'];
        const isGeneric = (str) => !str || generics.some(g => str.toLowerCase().includes(g));

        if (cleanDescription && !isGeneric(cleanDescription) && cleanDescription.length > 2) return toTitleCase(cleanDescription);
        if (cleanName && !isGeneric(cleanName) && cleanName.length > 2) return toTitleCase(cleanName);

        // Fallback hierarchy
        return toTitleCase(cleanDescription || cleanName || t.category || 'Transaction');
    };

    const categorizedTransactions = useMemo(() => {
        // Filter for selected month
        const monthlyTransactions = transactions.filter(t =>
            isSameMonth(new Date(t.date), selectedMonth) &&
            t.amount !== 0 // Filter out zero amount transactions
        );

        // Group by category
        const groups = monthlyTransactions.reduce((acc, t) => {
            const category = t.category || 'Uncategorized';
            if (!acc[category]) {
                acc[category] = {
                    name: category,
                    total: 0,
                    transactions: []
                };
            }
            acc[category].transactions.push(t);
            // Assuming negative amounts are expenses, or checking type. 
            // BudgetDashboard uses getTransactionAmountAbs. Let's stick to raw amount 
            // but usually expenses are positive in budget views if they are debits.
            // Let's assume input transactions have consistent sign or we use abs.
            // For now, let's sum absolute values if it's a 'spending' view.
            acc[category].total += Math.abs(t.amount);
            return acc;
        }, {});

        // Convert to array and sort by total descending
        return Object.values(groups).sort((a, b) => b.total - a.total);
    }, [transactions, selectedMonth]);

    const toggleCategory = (categoryName) => {
        if (expandedCategory === categoryName) {
            setExpandedCategory(null);
        } else {
            setExpandedCategory(categoryName);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-2xl p-0 bg-transparent border-none shadow-none" showCloseButton={false}>
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-white rounded-2xl shadow-2xl overflow-hidden w-full max-h-[80vh] flex flex-col"
                >
                    {/* Header */}
                    <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                        <div>
                            <h2 className="text-lg font-black text-slate-900 tracking-tight">Budget Status</h2>
                            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">{monthName}</p>
                        </div>
                        <button
                            onClick={onClose}
                            className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center hover:bg-slate-200 transition-colors"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    {/* Content */}
                    <div className="overflow-y-auto p-4 custom-scrollbar flex-1">
                        {categorizedTransactions.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-10 text-center">
                                <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-3">
                                    <ShoppingBag className="w-6 h-6 text-slate-400" />
                                </div>
                                <p className="text-sm font-black text-slate-900">No transactions yet</p>
                                <p className="text-xs text-slate-500 font-medium">Any spending this month will appear here.</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {categorizedTransactions.map((cat) => (
                                    <div key={cat.name} className="border border-slate-100 rounded-xl overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow">
                                        <div
                                            onClick={() => toggleCategory(cat.name)}
                                            className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50 transition-colors"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className={`w-2 h-2 rounded-full ${expandedCategory === cat.name ? 'bg-indigo-500' : 'bg-slate-300'}`} />
                                                <span className="text-sm font-black text-slate-900 tracking-tight">
                                                    {formatCategoryName ? formatCategoryName(cat.name) : cat.name}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <span className="text-sm font-black text-slate-900">
                                                    {formatCurrency(cat.total)}
                                                </span>
                                                {expandedCategory === cat.name ? (
                                                    <ChevronUp className="w-4 h-4 text-slate-400" />
                                                ) : (
                                                    <ChevronDown className="w-4 h-4 text-slate-400" />
                                                )}
                                            </div>
                                        </div>

                                        <AnimatePresence>
                                            {expandedCategory === cat.name && (
                                                <motion.div
                                                    initial={{ height: 0, opacity: 0 }}
                                                    animate={{ height: 'auto', opacity: 1 }}
                                                    exit={{ height: 0, opacity: 0 }}
                                                    className="bg-slate-50/50 border-t border-slate-100"
                                                >
                                                    <div className="p-3 space-y-2">
                                                        {cat.transactions.map((t, idx) => (
                                                            <div key={t.id || idx} className="flex items-center justify-between py-1.5 px-2 rounded-lg hover:bg-white transition-colors">
                                                                <div className="flex items-center gap-2.5 overflow-hidden">
                                                                    <CreditCard className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                                                                    <div className="flex flex-col min-w-0">
                                                                        <span className="text-xs font-bold text-slate-700 truncate">
                                                                            {getDisplayMerchant(t)}
                                                                        </span>
                                                                        <span className="text-[10px] font-semibold text-slate-400">
                                                                            {format(new Date(t.date), 'MMM d')}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                                <span className="text-xs font-black text-slate-900 whitespace-nowrap ml-2">
                                                                    {formatCurrency(Math.abs(t.amount))}
                                                                </span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </motion.div>
            </DialogContent>
        </Dialog>
    );
};

export default BudgetStatusModal;
