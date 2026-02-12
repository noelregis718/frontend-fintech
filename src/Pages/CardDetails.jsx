import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import PageWrapper from '../components/layout/PageWrapper';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Progress } from '../components/ui/progress';

export default function CardDetails() {
    const navigate = useNavigate();

    const cardData = {
        balance: 4250.75,
        limit: 10000,
        available: 5749.25,
        lastFour: '8842',
        expDate: '08/26',
        holderName: 'Noel Regis',
        utilization: 42.5,
        apr: '18.99%',
        nextDueDate: '2026-03-05',
        minPayment: 125.00,
        statementBalance: 4120.00,
        rewardsRate: '2% Cashback',
        totalRewards: 842.50
    };

    const userData = {
        name: 'Noel Regis',
        email: 'noelregis718@gmail.com',
        memberSince: '2024',
        status: 'Premium',
        address: '123 Finance Way, New York, NY',
        phone: '+1 (555) 000-0000'
    };

    const recentTransactions = [
        { id: 1, merchant: 'Apple Store', amount: -1299.00, date: '2026-02-10', category: 'Electronics' },
        { id: 2, merchant: 'Amazon', amount: -84.25, date: '2026-02-09', category: 'Shopping' },
        { id: 3, merchant: 'Starbucks', amount: -6.50, date: '2026-02-09', category: 'Food & Drink' },
        { id: 4, merchant: 'Shell Gas', amount: -55.00, date: '2026-02-08', category: 'Travel' },
        { id: 5, merchant: 'Payment Received', amount: 500.00, date: '2026-02-05', category: 'Payment' },
    ];

    return (
        <PageWrapper wrapperClassName="bg-[#F5F5FA] px-6 pt-3 pb-4" contentClassName="space-y-6 max-w-7xl mx-auto pb-12">
            {/* Header with Back Button */}
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="mb-1 pb-0 border-b border-gray-300 -mx-6 px-6"
            >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-1 pb-3">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" onClick={() => navigate(-1)} className="bg-white text-gray-500 hover:bg-gray-50 font-bold border border-gray-200 text-xs px-3 h-8 shadow-sm rounded-lg transition-colors">
                            Back
                        </Button>
                        <div>
                            <h1 className="text-[17.5px] font-bold text-gray-900 leading-tight">
                                Card Insights
                            </h1>
                            <p className="text-gray-600 text-[13.5px] font-medium leading-tight">
                                Account details and credit health overview.
                            </p>
                        </div>
                    </div>
                    <div className="flex gap-3">
                        <button
                            onClick={() => navigate('/bills')}
                            className="bg-white text-gray-500 border border-gray-200 hover:bg-gray-50 shadow-sm transition-all active:scale-95 font-bold tracking-tight text-[10px] h-8 px-4 rounded-lg flex items-center justify-center"
                        >
                            Pay Now
                        </button>
                        <Button variant="outline" className="bg-white text-gray-500 border-gray-200 hover:bg-gray-50 font-bold tracking-tight text-[10px] h-8 px-4 rounded-lg transition-colors">
                            Statements
                        </Button>
                    </div>
                </div>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Visual Card & User Info */}
                <div className="lg:col-span-1 space-y-6">
                    {/* Card Visual */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        whileHover={{ y: -5, transition: { duration: 0.2 } }}
                        className="group relative h-56 bg-black rounded-xl p-8 text-white shadow-xl hover:shadow-2xl overflow-hidden border border-gray-800 transition-shadow duration-300"
                    >
                        <div className="relative z-10 h-full flex flex-col justify-between">
                            <div className="flex justify-between items-start">
                                <div className="space-y-1">
                                    <p className="text-xs uppercase tracking-widest text-gray-400 font-bold">ANKFIN PREMIUM</p>
                                </div>
                                <Badge className="bg-white text-black border-0 font-bold uppercase tracking-widest text-[10px]">Active</Badge>
                            </div>

                            <div className="space-y-4">
                                <p className="text-2xl font-mono tracking-[0.2em] text-white/90">
                                    **** **** **** {cardData.lastFour}
                                </p>
                                <div className="flex justify-between items-end">
                                    <div className="space-y-1">
                                        <p className="text-[10px] uppercase text-gray-500 font-bold tracking-widest">Holder</p>
                                        <p className="text-sm font-bold tracking-wide uppercase">{cardData.holderName}</p>
                                    </div>
                                    <div className="text-right space-y-1">
                                        <p className="text-[10px] uppercase text-gray-500 font-bold tracking-widest">Expires</p>
                                        <p className="text-sm font-bold uppercase">{cardData.expDate}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>

                    {/* User Profile Info */}
                    <Card className="border border-gray-200 shadow-sm hover:shadow-md bg-white rounded-xl transition-all duration-300 hover:-translate-y-1">
                        <CardHeader className="pb-4 border-b border-gray-100 mb-4">
                            <CardTitle className="text-[18.5px] font-black tracking-tight">Account Holder</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-5">
                            <div>
                                <p className="text-[10px] text-gray-500 uppercase font-bold tracking-widest mb-1">Email</p>
                                <p className="text-sm text-gray-900 font-bold">{userData.email}</p>
                            </div>
                            <div>
                                <p className="text-[10px] text-gray-500 uppercase font-bold tracking-widest mb-1">Phone</p>
                                <p className="text-sm text-gray-900 font-bold">{userData.phone}</p>
                            </div>
                            <div>
                                <p className="text-[10px] text-gray-500 uppercase font-bold tracking-widest mb-1">Address</p>
                                <p className="text-sm text-gray-900 font-bold leading-relaxed">{userData.address}</p>
                            </div>
                            <div className="pt-4 flex justify-between items-center border-t border-gray-100">
                                <div className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Since {userData.memberSince}</div>
                                <Badge variant="outline" className="border-gray-200 text-gray-900 font-bold uppercase tracking-widest text-[9px]">{userData.status}</Badge>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Middle & Right Column: Stats & Transactions */}
                <div className="lg:col-span-2 space-y-8">
                    {/* Quick Stats Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        <Card className="border border-gray-200 shadow-sm hover:shadow-md bg-white flex flex-col justify-center rounded-xl transition-all duration-300 hover:-translate-y-1">
                            <CardContent className="p-6">
                                <p className="text-[10px] text-gray-500 font-bold tracking-tight mb-2">Balance</p>
                                <h2 className="text-[27px] font-black text-gray-900">${cardData.balance.toLocaleString()}</h2>
                                <div className="mt-2 text-[10px] text-red-600 font-bold tracking-widest">+2.4% Monthly</div>
                            </CardContent>
                        </Card>

                        <Card className="border border-gray-200 shadow-sm hover:shadow-md bg-white flex flex-col justify-center rounded-xl transition-all duration-300 hover:-translate-y-1">
                            <CardContent className="p-6">
                                <p className="text-[10px] text-gray-500 font-bold tracking-tight mb-2">Available</p>
                                <h2 className="text-[27px] font-black text-gray-900">${cardData.available.toLocaleString()}</h2>
                                <div className="mt-2 text-[10px] text-gray-400 font-bold tracking-tight">Limit: ${cardData.limit.toLocaleString()}</div>
                            </CardContent>
                        </Card>

                        <Card className="border border-gray-200 shadow-sm hover:shadow-md bg-white flex flex-col justify-center rounded-xl transition-all duration-300 hover:-translate-y-1">
                            <CardContent className="p-6">
                                <p className="text-[10px] text-gray-500 font-bold tracking-tight mb-2">Rewards</p>
                                <h2 className="text-[27px] font-black text-gray-900">${cardData.totalRewards.toLocaleString()}</h2>
                                <div className="mt-2 text-[10px] text-indigo-600 font-bold tracking-widest">{cardData.rewardsRate}</div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Utilization & Payment Info */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <Card className="border border-gray-200 shadow-sm hover:shadow-md bg-white overflow-hidden rounded-xl transition-all duration-300 hover:-translate-y-1">
                            <CardHeader className="bg-gray-50/50 pb-6 border-b border-gray-100">
                                <CardTitle className="text-[18.5px] font-black tracking-tight">Utilization</CardTitle>
                                <CardDescription className="text-[11px] font-bold tracking-tight text-gray-400">Current limit usage percentage</CardDescription>
                            </CardHeader>
                            <CardContent className="pt-8 space-y-6">
                                <div className="flex justify-between items-end mb-2">
                                    <div>
                                        <span className="text-[27px] font-black text-gray-900">{cardData.utilization}%</span>
                                    </div>
                                    <Badge className={cardData.utilization < 30 ? 'bg-green-50 text-green-700 border-green-100 font-bold tracking-widest' : 'bg-yellow-50 text-yellow-700 border-yellow-100 font-bold tracking-widest'}>
                                        {cardData.utilization < 30 ? 'Optimal' : 'Average'}
                                    </Badge>
                                </div>
                                <Progress value={cardData.utilization} className="h-3 bg-gray-100 rounded-lg overflow-hidden" />
                                <p className="text-xs text-gray-500 font-bold leading-relaxed border-l-2 border-indigo-200 pl-4 py-1 tracking-tight">
                                    Maintaining utilization below 30% improves credit score stability.
                                </p>
                            </CardContent>
                        </Card>

                        <Card className="border border-gray-200 shadow-sm hover:shadow-md bg-white overflow-hidden rounded-xl transition-all duration-300 hover:-translate-y-1">
                            <CardHeader className="bg-gray-50/50 pb-6 border-b border-gray-100">
                                <CardTitle className="text-[18.5px] font-black tracking-tight">Payment</CardTitle>
                                <CardDescription className="text-[11px] font-bold tracking-tight text-gray-400">Upcoming obligations and details</CardDescription>
                            </CardHeader>
                            <CardContent className="pt-8 space-y-6">
                                <div className="space-y-4">
                                    <div className="flex justify-between items-center bg-gray-50 p-4 border border-gray-100 rounded-lg">
                                        <div>
                                            <p className="text-[10px] text-gray-500 font-bold tracking-widest mb-1">Due Date</p>
                                            <p className="text-[16.5px] font-black text-gray-900">
                                                {new Date(cardData.nextDueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] text-gray-500 font-bold tracking-widest mb-1">Minimum</p>
                                            <p className="text-[16.5px] font-black text-gray-900">${cardData.minPayment.toFixed(2)}</p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="p-3 border border-gray-100 bg-white rounded-lg">
                                            <p className="text-[9px] text-gray-400 font-bold tracking-widest mb-1">Statement</p>
                                            <p className="text-sm font-bold text-gray-900">${cardData.statementBalance.toFixed(2)}</p>
                                        </div>
                                        <div className="p-3 border border-gray-100 bg-white rounded-lg">
                                            <p className="text-[9px] text-gray-400 font-bold tracking-widest mb-1">Rate (APR)</p>
                                            <p className="text-sm font-bold text-gray-900">{cardData.apr}</p>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Recent Spending */}
                    <Card className="border border-gray-200 shadow-sm hover:shadow-md bg-white rounded-xl transition-all duration-300 hover:-translate-y-1">
                        <CardHeader className="flex flex-row items-center justify-between border-b border-gray-100">
                            <CardTitle className="text-[18.5px] font-black tracking-tight">History</CardTitle>
                            <Button variant="link" className="text-gray-500 font-bold tracking-tight text-[11px] hover:no-underline hover:text-gray-700 transition-colors">
                                View All
                            </Button>
                        </CardHeader>
                        <CardContent className="pt-2">
                            <div className="divide-y divide-gray-50">
                                {recentTransactions.map((tx) => (
                                    <div key={tx.id} className="py-5 flex items-center justify-between hover:bg-gray-50 transition-all px-2 rounded-lg">
                                        <div className="flex items-center gap-4">
                                            <div>
                                                <p className="font-bold text-gray-900 tracking-tight">
                                                    {tx.merchant.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ')}
                                                </p>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-[10px] text-gray-400 font-bold tracking-tight">
                                                        {tx.date.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ')}
                                                    </span>
                                                    <span className="text-[10px] text-gray-300 font-bold">/</span>
                                                    <span className="text-[10px] text-gray-500 font-bold tracking-tight">
                                                        {tx.category.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ')}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className={`font-black text-[16.5px] ${tx.amount < 0 ? 'text-gray-900' : 'text-green-600'}`}>
                                                {tx.amount < 0 ? '' : '+'}${Math.abs(tx.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </PageWrapper>
    );
}
