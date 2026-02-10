import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Loader2 } from 'lucide-react';
import { ReceiptService } from '../../services/api/receiptService';

const ReceiptAnalytics = ({ refreshKey = 0 }) => {
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const fetchAnalytics = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const result = await ReceiptService.getReceiptsAnalytics();
            if (result.success && result.data) {
                setAnalytics(result.data);
            } else {
                setError(result.message || 'Failed to load analytics');
            }
        } catch (err) {
            console.error('Analytics error:', err);
            setError('Failed to load analytics');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAnalytics();
    }, [fetchAnalytics, refreshKey]);

    if (loading) {
        return (
            <div className="bg-white rounded-[16px] border border-gray-200 shadow-sm p-6">
                <Card className="bg-transparent shadow-none border-0">
                    <CardHeader className="p-0 mb-6">
                        <div className="flex items-center justify-between">
                            <div className="flex flex-col">
                                <CardTitle className="text-slate-900 text-[18.5px] font-black tracking-tight">
                                    Receipt Analytics
                                </CardTitle>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                            <span className="ml-3 text-sm font-bold text-slate-600 uppercase tracking-wider">Loading analytics...</span>
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-white rounded-[16px] border border-gray-200 shadow-sm p-6">
                <Card className="bg-transparent shadow-none border-0">
                    <CardHeader className="p-0 mb-6">
                        <div className="flex items-center justify-between">
                            <div className="flex flex-col">
                                <CardTitle className="text-slate-900 text-[18.5px] font-black tracking-tight">
                                    Receipt Analytics
                                </CardTitle>
                                <p className="mt-1 text-[13px] text-slate-500 font-medium tracking-tight">
                                    System Error
                                </p>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="text-center py-8">
                            <p className="text-red-500 font-bold mb-4">{error}</p>
                            <Button onClick={fetchAnalytics} className="bg-slate-900 text-white hover:bg-slate-800 rounded-md px-6">
                                Retry Connection
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (!analytics) {
        return null;
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -5 }}
            transition={{ duration: 0.3 }}
            className="bg-white rounded-[20px] border border-gray-100 shadow-xl p-6 hover:shadow-2xl transition-all duration-300"
        >
            <Card className="relative z-10 bg-transparent shadow-none border-0">
                <CardHeader className="p-0 mb-6">
                    <div className="flex items-center justify-between">
                        <div className="flex flex-col">
                            <CardTitle className="text-slate-900 text-[18.5px] font-black tracking-tight">
                                Receipt Analytics
                            </CardTitle>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="p-4 rounded-lg bg-white border border-gray-200 shadow-md transition-all duration-300 hover:shadow-lg">
                            <div className="flex items-start justify-between">
                                <div className="space-y-1">
                                    <p className="text-sm font-medium text-slate-500">Total File Count</p>
                                    <p className="text-3xl font-bold text-slate-900 tabular-nums leading-none">{analytics.totalReceipts || 0}</p>
                                </div>
                            </div>
                        </div>

                        <div className="p-4 rounded-lg bg-white border border-gray-200 shadow-md transition-all duration-300 hover:shadow-lg">
                            <div className="flex items-start justify-between">
                                <div className="space-y-1">
                                    <p className="text-sm font-medium text-slate-500">Gross Volume</p>
                                    <p className="text-3xl font-bold text-slate-900 tabular-nums leading-none">${(analytics.totalAmount || 0).toLocaleString()}</p>
                                </div>
                            </div>
                        </div>

                        <div className="p-4 rounded-lg bg-white border border-gray-200 shadow-md transition-all duration-300 hover:shadow-lg">
                            <div className="flex items-start justify-between">
                                <div className="space-y-1">
                                    <p className="text-sm font-medium text-slate-500">Average Value</p>
                                    <p className="text-3xl font-bold text-slate-900 tabular-nums leading-none">${(analytics.averageAmount || 0).toLocaleString()}</p>
                                </div>
                            </div>
                        </div>

                        <div className="p-4 rounded-lg bg-white border border-gray-200 shadow-md transition-all duration-300 hover:shadow-lg">
                            <div className="flex items-start justify-between">
                                <div className="space-y-1">
                                    <p className="text-sm font-medium text-slate-500">Matched Rate</p>
                                    <p className="text-3xl font-bold text-slate-900 tabular-nums leading-none">{analytics.matchedTransactions || 0}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="p-4 rounded-lg bg-white border border-gray-200 shadow-md transition-all duration-300 hover:shadow-lg">
                            <div className="flex items-center gap-3 mb-2">
                                <span className="text-sm font-medium text-slate-500">Successful</span>
                            </div>
                            <p className="text-3xl font-bold text-slate-900 tabular-nums leading-none">
                                {analytics.processingStats?.successful || 0}
                            </p>
                        </div>

                        <div className="p-4 rounded-lg bg-white border border-gray-200 shadow-md transition-all duration-300 hover:shadow-lg">
                            <div className="flex items-center gap-3 mb-2">
                                <span className="text-sm font-medium text-slate-500">Pending</span>
                            </div>
                            <p className="text-3xl font-bold text-slate-900 tabular-nums leading-none">
                                {analytics.processingStats?.pending || 0}
                            </p>
                        </div>

                        <div className="p-4 rounded-lg bg-white border border-gray-200 shadow-md transition-all duration-300 hover:shadow-lg">
                            <div className="flex items-center gap-3 mb-2">
                                <span className="text-sm font-medium text-slate-500">Failed</span>
                            </div>
                            <p className="text-3xl font-bold text-slate-900 tabular-nums leading-none">
                                {analytics.processingStats?.failed || 0}
                            </p>
                        </div>
                    </div>

                    {analytics.merchants && Object.keys(analytics.merchants).length > 0 && (
                        <div className="mt-6">
                            <h3 className="text-slate-900 text-[18.5px] font-black tracking-tight mb-4">Top Merchants</h3>
                            <div className="space-y-2">
                                {Object.entries(analytics.merchants).map(([merchant, amount]) => (
                                    <div key={merchant} className="flex items-center justify-between p-3 bg-white border border-gray-100 rounded-lg shadow-sm">
                                        <span className="text-sm font-black text-slate-900">{merchant}</span>
                                        <span className="text-[16.5px] font-black text-indigo-600">${amount}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </motion.div>
    );
};

export default ReceiptAnalytics;
