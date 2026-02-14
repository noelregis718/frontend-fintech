import React from 'react';
import { motion } from 'framer-motion';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogBody,
} from "../ui/dialog";

const formatLabel = (str) => {
    if (!str) return "";
    const cleaned = str.replace(/_/g, " ");
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
};

const StreamCard = ({ stream }) => {
    const {
        source,
        type,
        monthlyAmount,
        frequency,
        confidence,
        lastReceived,
        nextExpected
    } = stream;

    return (
        <div className="p-3 rounded-xl border border-slate-100 bg-white shadow-sm hover:shadow-md transition-all duration-300">
            <div className="flex items-start justify-between mb-2">
                <div>
                    <h4 className="text-sm font-bold text-slate-900 capitalize">{source}</h4>
                    <p className="text-[10px] font-bold text-slate-400 tracking-wider">
                        {formatLabel(frequency)} • {formatLabel(type)}
                    </p>
                </div>
                <div className="text-right">
                    <p className="text-sm font-black text-slate-900">${monthlyAmount.toLocaleString()}</p>
                    <p className={`text-[10px] font-bold text-slate-400`}>
                        {(confidence * 100).toFixed(0)}% Conf.
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-3 pt-2 border-t border-slate-50">
                <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-slate-400 tracking-tight">Last received</span>
                    <span className="text-xs font-bold text-slate-700">
                        {lastReceived ? new Date(lastReceived).toLocaleDateString() : 'N/A'}
                    </span>
                </div>
                <div className="flex flex-col items-end">
                    <span className="text-[10px] font-bold text-slate-400 tracking-tight">Next expected</span>
                    <span className="text-xs font-bold text-indigo-600">
                        {nextExpected ? new Date(nextExpected).toLocaleDateString() : 'N/A'}
                    </span>
                </div>
            </div>
        </div>
    );
};

export default function IncomeBreakdownModal({
    isOpen,
    onOpenChange,
    data,
    loading
}) {
    if (!data && !loading) return null;

    const {
        totalActualIncome = 0,
        predictedMonthlyIncome = 0,
        incomeConfidence = 0,
        breakdown = [],
        streams = [],
        nextPayDates = []
    } = data || {};

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-xl max-h-[85vh] flex flex-col p-0 overflow-hidden bg-white">
                <DialogHeader className="px-5 pt-4 pb-0 bg-white border-b border-gray-100 mb-0">
                    <DialogTitle className="text-lg font-bold text-gray-900 pb-3">
                        Income Breakdown
                    </DialogTitle>
                </DialogHeader>

                <DialogBody className="p-0 overflow-y-auto">
                    {loading ? (
                        <div className="py-20 flex flex-col items-center justify-center">
                            <p className="text-xs font-bold text-slate-400 italic">Analyzing income streams...</p>
                        </div>
                    ) : (
                        <div className="flex flex-col h-full bg-white">
                            {/* Summary Section */}
                            <div className="px-5 py-5 border-b border-gray-50 bg-white">
                                <div className="grid grid-cols-3 gap-4">
                                    <div className="flex flex-col">
                                        <span className="text-[10px] font-bold text-gray-400 tracking-wider mb-0.5">Actual income</span>
                                        <span className="text-xl font-black text-gray-900">${totalActualIncome.toLocaleString()}</span>
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-[10px] font-bold text-gray-400 tracking-wider mb-0.5">Predicted total</span>
                                        <span className="text-xl font-black text-indigo-600">${predictedMonthlyIncome.toLocaleString()}</span>
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-[10px] font-bold text-gray-400 tracking-wider mb-0.5">Confidence</span>
                                        <span className="text-xl font-black text-gray-700">{(incomeConfidence * 100).toFixed(0)}%</span>
                                    </div>
                                </div>
                            </div>

                            <div className="p-5 space-y-6">
                                {/* Type Breakdown */}
                                <div>
                                    <h5 className="text-[11px] font-black text-gray-400 tracking-widest mb-3">Categories</h5>
                                    <div className="grid grid-cols-2 gap-3">
                                        {breakdown.map((item, idx) => (
                                            <div key={idx} className="flex items-center justify-between p-3 bg-white rounded-xl border border-gray-100">
                                                <span className="text-xs font-bold text-gray-600 capitalize">{formatLabel(item.type)}</span>
                                                <div className="flex flex-col items-end">
                                                    <span className="text-xs font-black text-gray-900">${item.amount.toLocaleString()}</span>
                                                    <span className="text-[9px] font-bold text-gray-400">{item.percentage.toFixed(0)}%</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Next Predicted Pay Dates */}
                                <div>
                                    <h5 className="text-[11px] font-black text-gray-400 tracking-widest mb-3">Predicted pay dates</h5>
                                    <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                                        {nextPayDates.map((p, idx) => (
                                            <div key={idx} className="flex-shrink-0 min-w-[120px] p-3 bg-white rounded-xl border border-gray-100 shadow-sm">
                                                <p className="text-[9px] font-bold text-gray-400 mb-0.5 truncate">{formatLabel(p.type)}</p>
                                                <p className="text-xs font-black text-gray-900">{new Date(p.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p>
                                                <p className="text-[10px] font-bold text-emerald-600 mt-1">${p.amount.toLocaleString()}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Active Streams */}
                                <div>
                                    <h5 className="text-[11px] font-black text-gray-400 tracking-widest mb-3">Detected streams</h5>
                                    <div className="space-y-2 pb-4">
                                        {streams.map((stream) => (
                                            <StreamCard key={stream.id} stream={stream} />
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </DialogBody>
            </DialogContent>
        </Dialog>
    );
}
