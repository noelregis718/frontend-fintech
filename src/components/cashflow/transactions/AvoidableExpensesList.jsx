import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Card, CardHeader, CardTitle, CardContent } from '../../ui/card';
import { getTransactionAmountAbs, isDebitTransaction } from '../../../utils/transactionClassification';

// Helper to format currency safely
const formatCurrency = (value) => {
    if (value === null || value === undefined || Number.isNaN(Number(value))) return "$0";
    const num = Number(value);
    const sign = num < 0 ? "-" : "";
    return `${sign}$${Math.abs(num).toLocaleString()}`;
};

const AvoidableExpensesList = ({ transactions = [] }) => {
    const avoidableExpenses = useMemo(() => {
        const REQUIRED_ITEMS = 5;
        const now = new Date();
        const ninetyDaysAgo = new Date(now);
        ninetyDaysAgo.setDate(now.getDate() - 90);
        ninetyDaysAgo.setHours(0, 0, 0, 0);

        const keywords = ["STARBUCKS", "CAFE", "DINING", "RESTAURANT", "FOOD", "EATS", "GRUBHUB", "DOORDASH", "UBER EATS", "MC DONALDS", "WENDYS", "BURGER KING", "CHIPOTLE", "DUNKIN", "COFFEE", "ENTERTAINMENT", "NETFLIX", "SPOTIFY", "HULU", "DISNEY PLUS", "GAMING", "STEAM", "PLAYSTATION", "XBOX", "SHOPPING", "AMAZON", "TARGET", "WALMART"];

        const avoidable = transactions.filter((tx) => {
            if (!isDebitTransaction(tx)) return false;
            const d = new Date(tx.date || tx.createdAt);
            if (Number.isNaN(d.getTime()) || d < ninetyDaysAgo) return false;
            const amt = getTransactionAmountAbs(tx);
            if (amt <= 0) return false;

            const cat = (tx.personal_finance_category?.primary || (Array.isArray(tx.category) ? tx.category[0] : tx.category) || "").toUpperCase();
            if (["FOOD_AND_DRINK", "GENERAL_MERCHANDISE", "GENERAL_SERVICES", "TRANSPORTATION"].some(c => cat.includes(c))) return true;
            const name = String(tx.name || tx.description || "").toUpperCase();
            return keywords.some(kw => name.includes(kw));
        });

        // Map to standard format
        const mapped = avoidable.map(tx => ({
            name: tx.merchantName || tx.name || tx.description || "Misc Expense",
            amount: getTransactionAmountAbs(tx),
            isPlaceholder: false
        }));

        // Sort by amount descending
        mapped.sort((a, b) => b.amount - a.amount);

        // Deduplicate by name (aggressive word matching)
        const unique = [];
        const seenWords = new Set();

        const getTokens = (str) => {
            return str.toUpperCase().split(/[^A-Z0-9]+/g).filter(w => w.length > 2 && !["THE", "AND", "INC", "LLC", "PVT", "LTD", "COM", "WWW"].includes(w));
        };

        for (const item of mapped) {
            const tokens = getTokens(item.name);
            // If any significant word has been seen, skip this item
            const isDuplicate = tokens.some(token => seenWords.has(token));

            if (!isDuplicate) {
                tokens.forEach(token => seenWords.add(token));
                unique.push(item);
                if (unique.length >= REQUIRED_ITEMS) break;
            }
        }

        const sorted = unique;

        while (sorted.length < REQUIRED_ITEMS) {
            sorted.push({ name: "—", amount: 0, isPlaceholder: true });
        }
        return sorted;
    }, [transactions]);

    return (
        <motion.div whileHover={{ y: -5 }} transition={{ duration: 0.3 }} className="relative rounded-2xl overflow-hidden hover:shadow-2xl transition-all duration-300 bg-white border border-slate-100 shadow-xl">
            <Card className="relative z-10 bg-transparent border-0 shadow-none rounded-2xl min-h-[316px]">
                <CardHeader className="pb-3 px-6 pt-6">
                    <CardTitle className="text-[18.5px] font-black text-rose-600 tracking-tight">Avoidable Expenses</CardTitle>
                </CardHeader>
                <CardContent className="px-6 pb-8">
                    <div className="space-y-4">
                        {avoidableExpenses.map((item, i) => (
                            <div key={i} className={`flex items-center justify-between bg-white/40 rounded-xl px-4 py-3 border border-white/20 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md cursor-pointer ${item.isPlaceholder ? 'opacity-50' : ''}`}>
                                <span className="text-sm font-black text-slate-500 tracking-tight leading-tight flex-1 mr-4">{item.name}</span>
                                <span className="text-sm font-black text-rose-600 whitespace-nowrap tabular-nums">{item.amount > 0 ? formatCurrency(item.amount) : "—"}</span>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
};

export default AvoidableExpensesList;
