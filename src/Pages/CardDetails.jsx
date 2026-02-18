import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import PageWrapper from '../components/layout/PageWrapper';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Progress } from '../components/ui/progress';
import { ChevronLeft, ChevronRight, CreditCard, Landmark, Eye, EyeOff, LayoutPanelLeft, List } from 'lucide-react';
import { useAuth } from '../services/auth/AuthContext';
import { useFinancialDataContext } from '../contexts/FinancialDataContext';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { isCreditTransaction, getTransactionAmountAbs } from '../utils/transactionClassification';
import Pagination from '../components/common/Pagination';
import { format } from 'date-fns';

export default function CardDetails() {
    const navigate = useNavigate();
    const location = useLocation();

    const { user } = useAuth();
    const { plaidAccounts, liabilities, transactions } = useFinancialDataContext();

    const [viewMode, setViewMode] = React.useState('bills'); // 'bills' or 'transactions'
    const [currentPage, setCurrentPage] = React.useState(1);
    const itemsPerPage = 8;

    const toTitleCase = (str) => {
        if (!str) return '';
        return str.toLowerCase().split(' ').map(word =>
            word.charAt(0).toUpperCase() + word.slice(1)
        ).join(' ');
    };

    // Map real Plaid accounts to the card format
    const cards = React.useMemo(() => {
        const sanitizeName = (name) => {
            if (!name) return '';
            // Remove non-ASCII characters like encoding icons (diamond symbols)
            // and trim extra spaces
            return name.replace(/[^\x20-\x7E]/g, '').replace(/\s+/g, ' ').trim();
        };

        const creditAccounts = (plaidAccounts || []).filter(acc =>
            acc.type === 'credit' || acc.subtype === 'credit card'
        );

        if (creditAccounts.length > 0) {
            return creditAccounts.map(acc => {
                let brand = 'CREDIT CARD';
                const nameUpper = (acc.name || '').toUpperCase();
                const instUpper = (acc.institutionName || '').toUpperCase();

                if (nameUpper.includes('VISA') || instUpper.includes('VISA')) brand = 'VISA';
                else if (nameUpper.includes('AMEX') || nameUpper.includes('AMERICAN EXPRESS') || instUpper.includes('AMEX')) brand = 'AMEX';
                else if (nameUpper.includes('MASTERCARD') || instUpper.includes('MASTERCARD')) brand = 'MASTERCARD';
                else if (nameUpper.includes('DISCOVER') || instUpper.includes('DISCOVER')) brand = 'DISCOVER';
                else if (acc.institutionName) brand = acc.institutionName.toUpperCase();

                let displayName = acc.name || 'Credit Card';
                const instName = acc.institutionName || '';

                if (instName && !displayName.toUpperCase().includes(instName.toUpperCase())) {
                    displayName = `${instName} ${displayName}`;
                }

                brand = toTitleCase(sanitizeName(brand));
                displayName = toTitleCase(sanitizeName(displayName));

                // Find matching liability data for this account
                const accountLiabilities = liabilities?.credit?.find(l => l.account_id === (acc.account_id || acc.accountId));

                return {
                    id: acc.account_id || acc.accountId,
                    mask: acc.mask || '****',
                    name: displayName,
                    brand: brand,
                    balance: acc.balances?.current || 0,
                    available: acc.balances?.available || 0,
                    limit: acc.balances?.limit || 0,
                    apr: accountLiabilities?.aprs?.length > 0
                        ? `${accountLiabilities.aprs[0].apr_percentage}%`
                        : (acc.apr ? `${acc.apr}%` : '18.99%'),
                    nextDueDate: accountLiabilities?.next_payment_due_date || acc.nextDueDate || '2026-03-05',
                    minPayment: accountLiabilities?.minimum_payment_amount || acc.minPayment || 125.00,
                    statementBalance: accountLiabilities?.last_statement_balance || acc.statementBalance || acc.balances?.current || 0,
                    lastPaymentAmount: accountLiabilities?.last_payment_amount,
                    lastPaymentDate: accountLiabilities?.last_payment_date,
                    lastStatementIssueDate: accountLiabilities?.last_statement_issue_date,
                    isOverdue: accountLiabilities?.is_overdue || false,
                    expDate: '12/28',
                    bg: 'bg-gradient-to-br from-[#4c1d95] via-[#6d28d9] to-[#8b5cf6]',
                    text: 'text-white',
                    eyeBg: 'bg-white/20 hover:bg-white/30',
                    totalRewards: 1250,
                    rewardsRate: '2% Cashback',
                    type: 'Credit',
                    owners: acc.owners
                };
            });
        }

        // Fallback placeholder card
        return [{
            id: 'placeholder',
            mask: '0000',
            name: 'Connect Your Card',
            balance: 0.00,
            available: 0.00,
            limit: 1000,
            type: 'Credit',
            subtype: 'Credit Card',
            brand: 'ANKFIN',
            bg: 'bg-gradient-to-br from-[#4c1d95] via-[#6d28d9] to-[#8b5cf6]',
            text: 'text-white',
            accentBg: 'bg-white/10',
            expDate: '**/**',
            utilization: 0,
            apr: '0.00%',
            nextDueDate: null,
            minPayment: 0,
            statementBalance: 0,
            rewardsRate: '0%',
            totalRewards: 0
        }];
    }, [plaidAccounts, liabilities]);

    // Find the current card index
    // Find the current card index
    const passedCard = location.state?.card;
    // Try to find the passed card in our real cards list, otherwise default to 0
    const initialIndex = passedCard ? cards.findIndex(c => c.id === passedCard.id) : 0;
    const [currentIndex, setCurrentIndex] = React.useState(initialIndex === -1 ? 0 : initialIndex);
    const [showDetails, setShowDetails] = React.useState(false);

    const currentCard = cards[currentIndex] || cards[0];

    // Transaction logic
    const cardTransactions = React.useMemo(() => {
        if (!transactions || !currentCard || currentCard.id === 'placeholder') return [];
        return transactions.filter(tx =>
            (tx.account_id || tx.accountId) === currentCard.id
        );
    }, [transactions, currentCard]);

    const totalPages = Math.ceil(cardTransactions.length / itemsPerPage);
    const paginatedTransactions = React.useMemo(() => {
        const start = (currentPage - 1) * itemsPerPage;
        return cardTransactions.slice(start, start + itemsPerPage);
    }, [cardTransactions, currentPage, itemsPerPage]);

    // Reset page when card or view mode changes
    React.useEffect(() => {
        setCurrentPage(1);
    }, [currentIndex, viewMode]);

    // Safety check if no cards exist
    if (!currentCard) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-[#F5F5FA]">
                <div className="text-center">
                    <h2 className="text-xl font-bold text-gray-900 mb-2">No Cards Found</h2>
                    <p className="text-gray-500 mb-4">You don't have any credit cards added yet.</p>
                    <Button onClick={() => navigate('/app')}>Go to Dashboard</Button>
                </div>
            </div>
        );
    }

    // Helper to switch cards
    const switchCard = (direction) => {
        if (direction === 'next') {
            setCurrentIndex((prev) => (prev + 1) % cards.length);
        } else {
            setCurrentIndex((prev) => (prev - 1 + cards.length) % cards.length);
        }
    };

    const userData = {
        name: (currentCard.owners && currentCard.owners.length > 0 && currentCard.owners[0].names && currentCard.owners[0].names.length > 0)
            ? currentCard.owners[0].names[0]
            : (user?.fullName || user?.full_name || 'User'),
        email: user?.email || 'user@example.com',
        address: '123 Finance Way, New York, NY',
        phone: '+1 (555) 000-0000'
    };





    return (
        <PageWrapper wrapperClassName="bg-[#F5F5FA] px-6 pt-3 pb-4" contentClassName="space-y-6 max-w-7xl mx-auto pb-12">
            {/* Header with Switcher */}
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="mb-1 pb-0 border-b border-gray-300 -mx-6 px-6"
            >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-1 pb-3">
                    <div className="flex items-center gap-4">
                        <div>
                            <h1 className="text-[17.5px] font-bold text-gray-900 leading-tight">
                                Account Insights
                            </h1>
                            <p className="text-gray-600 text-[13.5px] font-medium leading-tight">
                                Detailed breakdown of your spending and credit utilization.
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-gray-200">
                            {cards.map((_, i) => (
                                <button
                                    key={i}
                                    onClick={() => setCurrentIndex(i)}
                                    className={`w-2 h-2 rounded-full transition-all ${i === currentIndex ? 'bg-indigo-600 w-4' : 'bg-gray-300'}`}
                                />
                            ))}
                        </div>
                        <button
                            onClick={() => navigate('/bills')}
                            className="bg-white text-black border border-gray-200 hover:bg-gray-50 shadow-sm transition-all active:scale-95 font-medium tracking-tight text-sm h-10 px-6 rounded-lg flex items-center justify-center"
                        >
                            Pay Now
                        </button>
                    </div>
                </div>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Visual Card & User Info */}
                <div className="lg:col-span-1 space-y-6">
                    {/* Card Visual */}
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={currentCard.id}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            whileHover={{ y: -5, transition: { duration: 0.2 } }}
                            className={`group relative min-h-[235px] ${currentCard.bg} rounded-xl p-5 text-white shadow-xl hover:shadow-2xl overflow-hidden border border-white/10 transition-shadow duration-300`}
                        >
                            <div className={`relative z-10 h-full flex flex-col justify-between ${currentCard.text || 'text-white'}`}>
                                <div className="flex justify-between items-start">
                                    <div className="flex flex-col">
                                        <h3 className="text-[26px] font-black italic tracking-tighter uppercase leading-none mb-1.5">
                                            {currentCard.brand}
                                        </h3>
                                        <span className="text-[12px] font-bold opacity-70 uppercase tracking-widest leading-none">
                                            {currentCard.name}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={(e) => { e.stopPropagation(); setShowDetails(!showDetails); }}
                                            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors shadow-sm ${currentCard.eyeBg || 'bg-white/20 hover:bg-white/30'}`}
                                        >
                                            {showDetails ? (
                                                <EyeOff className="w-5 h-5" />
                                            ) : (
                                                <Eye className="w-5 h-5" />
                                            )}
                                        </button>
                                    </div>
                                </div>

                                <div className="flex-1 flex items-center justify-start my-4">
                                    <p className="font-mono text-[18.5px] font-bold tracking-[0.25em] opacity-90 whitespace-nowrap">
                                        {showDetails ? `4532 1500 1256 ${currentCard.mask}` : `**** **** **** ${currentCard.mask}`}
                                    </p>
                                </div>

                                <div className="flex justify-between items-end mt-auto">
                                    <div className="flex flex-col">
                                        <span className="text-[10px] opacity-70 mb-1 font-bold uppercase tracking-wider">Card Holder</span>
                                        <span className="text-[16px] font-bold leading-none uppercase">{userData.name}</span>
                                    </div>

                                    <div className="flex items-center gap-2 mb-1">
                                        {cards.length > 1 && cards.map((_, i) => (
                                            <div key={i} className={`w-1.5 h-1.5 rounded-full ${i === currentIndex ? 'bg-white' : 'bg-white/30'}`} />
                                        ))}
                                    </div>

                                    <div className="flex flex-col items-end">
                                        <span className="text-[10px] opacity-70 mb-1 font-bold uppercase tracking-wider">Expires</span>
                                        <span className="text-[16px] font-bold font-mono leading-none">
                                            {showDetails ? currentCard.expDate : "**/**"}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Card Switcher Overlay */}
                            <div className="absolute inset-y-0 left-0 right-0 z-20 flex justify-between items-center px-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                <button
                                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); switchCard('prev'); }}
                                    className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center hover:bg-white/40 transition-colors pointer-events-auto cursor-pointer"
                                >
                                    <ChevronLeft className="w-5 h-5 text-white" />
                                </button>
                                <button
                                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); switchCard('next'); }}
                                    className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center hover:bg-white/40 transition-colors pointer-events-auto cursor-pointer"
                                >
                                    <ChevronRight className="w-5 h-5 text-white" />
                                </button>
                            </div>
                        </motion.div>
                    </AnimatePresence>

                    {/* User Profile Info */}
                    <Card className="border border-gray-200 shadow-xl hover:shadow-xl bg-white rounded-xl transition-all duration-300 hover:-translate-y-1 min-h-[235px]">
                        <CardHeader className="pb-3 border-b border-gray-100 mb-3">
                            <CardTitle className="text-[18.5px] font-black tracking-tight">Account Details</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-5">
                            <div>
                                <p className="text-[10px] text-gray-500 font-black tracking-tight mb-0.5">Account Name</p>
                                <p className="text-sm text-gray-900 font-bold">{currentCard.name}</p>
                            </div>
                            <div>
                                <p className="text-[10px] text-gray-500 font-black tracking-tight mb-0.5">Institution</p>
                                <p className="text-sm text-gray-900 font-bold">{currentCard.brand.toUpperCase().includes('VISA') ? 'Wells Fargo' : currentCard.brand.toUpperCase().includes('AMEX') ? 'American Express' : 'TD Bank'}</p>
                            </div>
                            <div>
                                <p className="text-[10px] text-gray-500 font-black tracking-tight mb-0.5">Status</p>
                                <p className="text-sm text-gray-900 font-bold">Connected via Plaid</p>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Middle & Right Column: Stats & Transactions */}
                <div className="lg:col-span-2 space-y-8">
                    {/* Quick Stats Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        <Card className="border border-gray-200 shadow-xl hover:shadow-xl bg-white flex flex-col justify-center rounded-xl transition-all duration-300 hover:-translate-y-1">
                            <CardContent className="p-6">
                                <p className="text-sm font-black tracking-tight text-gray-500 mb-2">Current Balance</p>
                                <h2 className="text-[16.5px] font-black text-gray-900">${currentCard.balance.toLocaleString()}</h2>
                                <div className="mt-2 text-[11px] text-gray-500 font-black tracking-tight">Updated just now</div>
                            </CardContent>
                        </Card>

                        <Card className="border border-gray-200 shadow-xl hover:shadow-xl bg-white flex flex-col justify-center rounded-xl transition-all duration-300 hover:-translate-y-1">
                            <CardContent className="p-6">
                                <p className="text-sm font-black tracking-tight text-gray-500 mb-2">Available</p>
                                <h2 className="text-[16.5px] font-black text-gray-900">${currentCard.available.toLocaleString()}</h2>
                                <div className="mt-2 text-[11px] text-gray-500 font-black tracking-tight">Limit: ${currentCard.limit.toLocaleString()}</div>
                            </CardContent>
                        </Card>

                        <Card className="border border-gray-200 shadow-xl hover:shadow-xl bg-white flex flex-col justify-center rounded-xl transition-all duration-300 hover:-translate-y-1">
                            <CardContent className="p-6">
                                <p className="text-sm font-black tracking-tight text-gray-500 mb-2">Rewards</p>
                                <h2 className="text-[16.5px] font-black text-gray-900">${currentCard.totalRewards.toLocaleString()}</h2>
                                <div className="mt-2 text-[11px] text-indigo-600 font-black tracking-tight">{currentCard.rewardsRate}</div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Utilization & Payment Info */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <Card className="border border-gray-200 shadow-xl hover:shadow-xl bg-white overflow-hidden rounded-xl transition-all duration-300 hover:-translate-y-1">
                            <CardHeader className="bg-gray-50/50 pb-2">
                                <CardTitle className="text-[18.5px] font-black tracking-tight">Utilization</CardTitle>
                                <CardDescription className="text-[11px] font-black tracking-tight text-gray-400">Current limit usage percentage</CardDescription>
                            </CardHeader>
                            <CardContent className="pt-0 space-y-2">
                                <div className="flex items-center">
                                    <span className="text-[32px] font-black text-gray-900">{currentCard.utilization}%</span>
                                </div>
                                <div className="h-1" />
                                <Progress value={currentCard.utilization} className="h-3 bg-gray-100 rounded-lg overflow-hidden" />
                                <div className="h-3" />
                                <p className="text-xs text-gray-500 font-black leading-relaxed border-l-2 border-indigo-200 pl-4 py-1 tracking-tight">
                                    {currentCard.type === 'Credit'
                                        ? "Maintaining utilization below 30% improves credit score stability."
                                        : "This is a depository account. Balance indicates liquid cash available."}
                                </p>
                            </CardContent>
                        </Card>

                        <Card className="border border-gray-200 shadow-xl hover:shadow-xl bg-white overflow-hidden rounded-xl transition-all duration-300 hover:-translate-y-1">
                            <CardHeader className="bg-gray-50/50 pb-2">
                                <div className="flex items-center justify-between">
                                    <CardTitle className="text-[18.5px] font-black tracking-tight">Payment</CardTitle>
                                    {currentCard.isOverdue && (
                                        <Badge variant="destructive" className="bg-rose-500 text-white border-0 font-bold tracking-widest text-[9px] px-1.5 py-0">Overdue</Badge>
                                    )}
                                </div>
                                <CardDescription className="text-[11px] font-black tracking-tight text-gray-400">Upcoming obligations and details</CardDescription>
                            </CardHeader>
                            <CardContent className="pt-1 space-y-4">
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center bg-gray-100 p-3 border border-gray-200 rounded-lg">
                                        <div>
                                            <p className="text-[10px] text-gray-500 font-black tracking-tight mb-1">Due Date</p>
                                            <p className="text-[16.5px] font-black text-gray-900">
                                                {currentCard.nextDueDate ? new Date(currentCard.nextDueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] text-gray-500 font-black tracking-tight mb-1">Minimum</p>
                                            <p className="text-[16.5px] font-black text-gray-900">${(currentCard.minPayment || 0).toFixed(2)}</p>
                                        </div>
                                    </div>
                                    <div className="h-1" />
                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="p-2.5 border border-gray-200 bg-gray-100 rounded-lg">
                                            <p className="text-[9px] text-gray-400 font-black tracking-tight mb-1">Statement</p>
                                            <p className="text-sm font-bold text-gray-900">${(currentCard.statementBalance || 0).toFixed(2)}</p>
                                        </div>
                                        <div className="p-2.5 border border-gray-200 bg-gray-100 rounded-lg">
                                            <p className="text-[9px] text-gray-400 font-black tracking-tight mb-1">Rate (APR)</p>
                                            <p className="text-sm font-bold text-gray-900">{currentCard.apr || '0.00%'}</p>
                                        </div>
                                    </div>
                                    {currentCard.lastPaymentAmount !== undefined && (
                                        <div className="p-3 border border-gray-200 bg-emerald-50/30 rounded-lg">
                                            <p className="text-[10px] text-gray-500 font-black tracking-tight mb-1">Last Payment</p>
                                            <div className="flex justify-between items-center">
                                                <p className="text-sm font-bold text-gray-900">${currentCard.lastPaymentAmount.toLocaleString()}</p>
                                                <p className="text-[11px] text-gray-500">{currentCard.lastPaymentDate ? new Date(currentCard.lastPaymentDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'N/A'}</p>
                                            </div>
                                        </div>
                                    )}
                                    {currentCard.lastStatementIssueDate && (
                                        <div className="flex justify-between items-center px-1">
                                            <p className="text-[10px] text-gray-400 font-black tracking-tight">Last Statement Issued</p>
                                            <p className="text-[10px] font-bold text-gray-500">{new Date(currentCard.lastStatementIssueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                </div>
            </div>

            {/* All Accounts Liabilities List */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.2 }}
                className="mt-8"
            >
                <Card className="border border-gray-200 shadow-xl bg-white rounded-xl overflow-hidden">
                    <CardHeader className="bg-gray-50/50 border-b border-gray-100 flex flex-row items-center justify-between py-4">
                        <div className="flex items-center gap-4">
                            <CardTitle className="text-[18.5px] font-black tracking-tight mr-4">
                                {viewMode === 'bills' ? 'Account Overview' : 'Card Transactions'}
                            </CardTitle>
                            <div className="bg-gray-200/50 p-1 rounded-lg flex items-center gap-1">
                                <button
                                    onClick={() => setViewMode('bills')}
                                    className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-[11px] font-black uppercase transition-all ${viewMode === 'bills'
                                            ? 'bg-white text-indigo-600 shadow-sm'
                                            : 'text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    <LayoutPanelLeft className="w-3.5 h-3.5" />
                                    Bills
                                </button>
                                <button
                                    onClick={() => setViewMode('transactions')}
                                    className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-[11px] font-black uppercase transition-all ${viewMode === 'transactions'
                                            ? 'bg-white text-indigo-600 shadow-sm'
                                            : 'text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    <List className="w-3.5 h-3.5" />
                                    Transactions
                                </button>
                            </div>
                        </div>
                        <Badge variant="outline" className="bg-white text-gray-600 border-gray-200 font-bold">
                            {viewMode === 'bills' ? `${cards.length} Cards` : `${cardTransactions.length} Total`}
                        </Badge>
                    </CardHeader>
                    <CardContent className="p-0">
                        {viewMode === 'bills' ? (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-gray-50/50 text-[14px] font-black tracking-tight text-gray-500 border-b border-gray-100">
                                            <th className="px-6 py-4">Account</th>
                                            <th className="px-6 py-4 text-right">Balance</th>
                                            <th className="px-6 py-4 text-right">Min Payment</th>
                                            <th className="px-6 py-4 text-right">Due Date</th>
                                            <th className="px-6 py-4 text-right">Apr</th>
                                            <th className="px-6 py-3 text-center">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {[currentCard].map((card, idx) => (
                                            <tr
                                                key={card.id || idx}
                                                className="bg-indigo-50/50"
                                            >
                                                <td className="px-6 py-5">
                                                    <div className="flex items-center gap-3">
                                                        <div>
                                                            <p className="text-[16.5px] font-black tracking-tight text-gray-900">{card.name}</p>
                                                            <p className="text-[12px] text-gray-500 font-bold">•••• {card.mask}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-5 text-right">
                                                    <p className="text-[16.5px] font-black tracking-tight text-gray-900">${card.balance.toLocaleString()}</p>
                                                </td>
                                                <td className="px-6 py-5 text-right">
                                                    <p className="text-[16.5px] font-black tracking-tight text-gray-900">${(card.minPayment || 0).toFixed(2)}</p>
                                                </td>
                                                <td className="px-6 py-5 text-right">
                                                    <p className={`text-[16.5px] font-black tracking-tight ${card.isOverdue ? 'text-rose-600' : 'text-gray-900'}`}>
                                                        {card.nextDueDate ? new Date(card.nextDueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'N/A'}
                                                    </p>
                                                </td>
                                                <td className="px-6 py-5 text-right">
                                                    <p className="text-[16.5px] font-black tracking-tight text-gray-900">{card.apr}</p>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    {card.isOverdue ? (
                                                        <Badge className="bg-rose-100 text-rose-700 hover:bg-rose-100 border-rose-200 font-bold tracking-widest text-[10px] px-2 py-0.5">Overdue</Badge>
                                                    ) : (
                                                        <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-emerald-200 font-bold tracking-widest text-[10px] px-2 py-0.5">Current</Badge>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="flex flex-col">
                                <div className="overflow-x-auto">
                                    <Table className="w-full">
                                        <TableHeader>
                                            <TableRow className="bg-gray-50/50 hover:bg-gray-50/50 border-b border-gray-100">
                                                <TableHead className="px-6 py-4 text-[14px] font-black text-gray-500">Merchant</TableHead>
                                                <TableHead className="px-6 py-4 text-[14px] font-black text-gray-500 text-center">Date</TableHead>
                                                <TableHead className="px-6 py-4 text-[14px] font-black text-gray-500 text-right">Amount</TableHead>
                                                <TableHead className="px-6 py-4 text-[14px] font-black text-gray-500 text-right">Category</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody className="divide-y divide-gray-100">
                                            {paginatedTransactions.length > 0 ? (
                                                paginatedTransactions.map((tx, idx) => {
                                                    const amount = getTransactionAmountAbs(tx);
                                                    const isIncome = isCreditTransaction(tx);
                                                    return (
                                                        <motion.tr
                                                            key={tx.id || idx}
                                                            initial={{ opacity: 0, y: 5 }}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            transition={{ duration: 0.2, delay: idx * 0.03 }}
                                                            className="hover:bg-gray-50/50 transition-colors"
                                                        >
                                                            <TableCell className="px-6 py-4">
                                                                <div className="flex items-center gap-3">
                                                                    {tx.merchantLogoUrl ? (
                                                                        <img src={tx.merchantLogoUrl} alt="" className="w-8 h-8 rounded-full object-cover border border-gray-100" />
                                                                    ) : (
                                                                        <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center">
                                                                            <CreditCard className="w-4 h-4 text-indigo-400" />
                                                                        </div>
                                                                    )}
                                                                    <span className="text-[15px] font-bold text-gray-900 truncate max-w-[200px]">
                                                                        {tx.description || tx.merchant || tx.name}
                                                                    </span>
                                                                </div>
                                                            </TableCell>
                                                            <TableCell className="px-6 py-4 text-center">
                                                                <span className="text-[14px] font-medium text-gray-600">
                                                                    {tx.date ? format(new Date(tx.date), 'MMM dd, yyyy') : 'N/A'}
                                                                </span>
                                                            </TableCell>
                                                            <TableCell className={`px-6 py-4 text-right text-[15px] font-black ${isIncome ? 'text-emerald-600' : 'text-gray-900'}`}>
                                                                {isIncome ? '+' : '-'}${amount.toFixed(2)}
                                                            </TableCell>
                                                            <TableCell className="px-6 py-4 text-right">
                                                                <Badge variant="outline" className="bg-gray-50 text-gray-500 border-gray-200 text-[10px] font-bold uppercase tracking-wider">
                                                                    {tx.category || 'General'}
                                                                </Badge>
                                                            </TableCell>
                                                        </motion.tr>
                                                    );
                                                })
                                            ) : (
                                                <TableRow>
                                                    <TableCell colSpan={4} className="h-48 text-center text-gray-400 font-medium">
                                                        No transactions found for this period.
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </div>
                                {totalPages > 1 && (
                                    <div className="py-4 border-t border-gray-100 bg-gray-50/30">
                                        <Pagination
                                            page={currentPage}
                                            totalPages={totalPages}
                                            onPrev={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                            onNext={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                            disabledPrev={currentPage === 1}
                                            disabledNext={currentPage === totalPages}
                                        />
                                    </div>
                                )}
                            </div>
                        )}
                    </CardContent>
                </Card>

            </motion.div>
        </PageWrapper>
    );
}
