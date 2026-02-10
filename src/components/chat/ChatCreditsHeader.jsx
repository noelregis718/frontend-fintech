import React from 'react';
import { Sparkles, BarChart3, Package, History } from 'lucide-react';
import { Button } from '../ui/button';

const ChatCreditsHeader = ({
    creditBalance,
    setIsCreditsAnalyticsOpen,
    setShowCreditPackages,
    setShowCreditHistory
}) => {
    return (
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-50 bg-white/50 backdrop-blur-md sticky top-0 z-20">
            <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-50 rounded-xl">
                    <Sparkles className="w-5 h-5 text-indigo-600" />
                </div>
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Clarity AI</h1>
                    <p className="text-xs text-slate-500 font-medium">Your personal financial intelligence</p>
                </div>
            </div>

            <div className="flex items-center gap-2">
                <div
                    onClick={() => setIsCreditsAnalyticsOpen(true)}
                    className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 rounded-full border border-indigo-100 cursor-pointer hover:bg-indigo-100 transition-all group"
                >
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs font-bold text-indigo-700">
                        {creditBalance?.balance ?? creditBalance?.conversationsRemaining ?? 0} Credits
                    </span>
                    <BarChart3 className="w-3.5 h-3.5 text-indigo-400 group-hover:text-indigo-600 transition-colors" />
                </div>

                <div className="flex items-center gap-1 md:gap-2 ml-2">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowCreditPackages(true)}
                        className="h-8 md:h-9 px-2 md:px-3 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl gap-2 transition-all"
                    >
                        <Package className="w-4 h-4" />
                        <span className="hidden md:inline font-semibold">Buy Credits</span>
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowCreditHistory(true)}
                        className="h-8 md:h-9 px-2 md:px-3 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl gap-2 transition-all"
                    >
                        <History className="w-4 h-4" />
                        <span className="hidden md:inline font-semibold">History</span>
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default ChatCreditsHeader;
