import React from 'react';

const SavingsProgressBar = ({ savingsDays, totalDays, percentage }) => {
    return (
        <div className="space-y-2 bg-white/60 backdrop-blur-md rounded-2xl p-4 border border-white/40 shadow-sm">
            <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-black text-slate-900 tracking-tight">Savings Days</span>
                <span className="text-sm font-black text-indigo-600 tabular-nums">{savingsDays}/{totalDays} Days</span>
            </div>
            <div className="h-4 w-full rounded-full bg-slate-200 overflow-hidden">
                <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all"
                    style={{ width: `${Math.min(100, percentage)}%` }}
                />
            </div>
        </div>
    );
};

export default SavingsProgressBar;
