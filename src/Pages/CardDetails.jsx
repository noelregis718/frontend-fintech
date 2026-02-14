import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import PageWrapper from '../components/layout/PageWrapper';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Progress } from '../components/ui/progress';
import { ChevronLeft, ChevronRight, CreditCard, Landmark, Eye, EyeOff } from 'lucide-react';

export default function CardDetails() {
    const navigate = useNavigate();
    const location = useLocation();

    const explicitCards = [
        {
            id: 'wells-fargo',
            mask: '0101',
            name: 'Wells Fargo Reflect Visa',
            balance: 1984.00,
            available: 516.00,
            limit: 2500,
            type: 'Credit',
            subtype: 'Credit Card',
            brand: 'VISA',
            bg: 'bg-slate-900',
            text: 'text-white',
            accentBg: 'bg-white/10',
            expDate: '12/28',
            utilization: 79.3,
            apr: '18.99%',
            nextDueDate: '2026-03-05',
            minPayment: 125.00,
            statementBalance: 4120.00,
            rewardsRate: '1% Cashback',
            totalRewards: 42.50
        },
        {
            id: 'blue-cash',
            mask: '1000',
            name: 'Blue Cash Everyday®',
            balance: 0.00,
            available: 5900.00,
            limit: 5900,
            type: 'Credit',
            subtype: 'Credit Card',
            brand: 'AMEX',
            bg: 'bg-indigo-600',
            text: 'text-white',
            accentBg: 'bg-white/10',
            expDate: '08/26',
            utilization: 0,
            apr: '14.99%',
            nextDueDate: '2026-03-12',
            minPayment: 0.00,
            statementBalance: 0.00,
            rewardsRate: '3% Cashback',
            totalRewards: 842.50
        }
    ];

    // Find the current card index
    const passedCard = location.state?.card;
    const initialIndex = passedCard ? explicitCards.findIndex(c => c.id === passedCard.id) : 0;
    const [currentIndex, setCurrentIndex] = React.useState(initialIndex === -1 ? 0 : initialIndex);
    const [showDetails, setShowDetails] = React.useState(false);

    const currentCard = explicitCards[currentIndex];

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
            setCurrentIndex((prev) => (prev + 1) % explicitCards.length);
        } else {
            setCurrentIndex((prev) => (prev - 1 + explicitCards.length) % explicitCards.length);
        }
    };

    const userData = {
        name: 'Noel Regis',
        email: 'noelregis718@gmail.com',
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
                                {currentCard.name} • {currentCard.subtype}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-gray-200">
                            {explicitCards.map((_, i) => (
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
                            className={`group relative h-40 ${currentCard.bg} rounded-xl p-5 text-white shadow-xl hover:shadow-2xl overflow-hidden border border-white/10 transition-shadow duration-300`}
                        >
                            <div className="relative z-10 h-full flex flex-col justify-between">
                                <div className="flex justify-between items-start">
                                    <div className="space-y-0.5">
                                        <p className="text-[10px] uppercase tracking-widest text-white/60 font-black">{currentCard.brand}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={(e) => { e.stopPropagation(); setShowDetails(!showDetails); }}
                                            className="text-white/70 hover:text-white transition-colors cursor-pointer"
                                        >
                                            {showDetails ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </button>
                                        <Badge className="bg-white/20 text-white border-0 font-bold uppercase tracking-widest text-[9px] backdrop-blur-md px-1.5 py-0">Active</Badge>
                                    </div>
                                </div>

                                <div className="space-y-1">
                                    <p className="text-xl font-mono tracking-[0.2em] text-white/90">
                                        {showDetails ? `4532 1500 1256 ${currentCard.mask}` : `**** **** **** ${currentCard.mask}`}
                                    </p>
                                    <div className="flex justify-between items-end">
                                        <div className="space-y-0.5">
                                            <p className="text-[9px] uppercase text-white/40 font-black tracking-widest">Holder</p>
                                            <p className="text-xs font-bold tracking-wide uppercase">{userData.name}</p>
                                        </div>
                                        <div className="text-right space-y-0.5">
                                            <p className="text-[9px] uppercase text-white/40 font-black tracking-widest">Expires</p>
                                            <p className="text-xs font-bold uppercase">{currentCard.expDate}</p>
                                        </div>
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
                    <Card className="border border-gray-200 shadow-xl hover:shadow-xl bg-white rounded-xl transition-all duration-300 hover:-translate-y-1">
                        <CardHeader className="pb-3 border-b border-gray-100 mb-3">
                            <CardTitle className="text-[18.5px] font-black tracking-tight">Account Details</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <div>
                                <p className="text-[10px] text-gray-500 uppercase font-black tracking-tight mb-0.5">Account Name</p>
                                <p className="text-sm text-gray-900 font-bold">{currentCard.name}</p>
                            </div>
                            <div>
                                <p className="text-[10px] text-gray-500 uppercase font-black tracking-tight mb-0.5">Institution</p>
                                <p className="text-sm text-gray-900 font-bold">{currentCard.brand === 'VISA' ? 'Wells Fargo' : currentCard.brand === 'AMEX' ? 'American Express' : 'TD Bank'}</p>
                            </div>
                            <div>
                                <p className="text-[10px] text-gray-500 uppercase font-black tracking-tight mb-0.5">Status</p>
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-emerald-500" />
                                    <p className="text-sm text-gray-900 font-bold">Connected via Plaid</p>
                                </div>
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
                                <CardTitle className="text-[18.5px] font-black tracking-tight">Payment</CardTitle>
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
                                </div>
                            </CardContent>
                        </Card>
                    </div>


                </div>
            </div>
        </PageWrapper>
    );
}
