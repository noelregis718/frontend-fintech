import React from 'react';
import { motion } from 'framer-motion';

const InsightStatCard = ({ label, count, color, description }) => (
    <motion.div
        whileHover={{ y: -1 }}
        className="bg-gray-50/50 p-5 rounded-2xl border border-gray-100 flex flex-col items-center text-center shadow-sm"
    >
        <h3 className="text-2xl font-black text-gray-900 tracking-tighter mb-0.5">{count}</h3>
        <p className="text-[10px] font-bold text-gray-400 mb-2">{label}</p>
        <p className="text-[10px] text-gray-400 font-medium leading-tight px-1">{description}</p>
    </motion.div>
);

const InsightsOverviewDetailView = ({ summary }) => {
    if (!summary) {
        return (
            <div className="w-full max-w-md bg-white rounded-2xl p-10 flex flex-col items-center justify-center text-center border border-gray-100 shadow-xl">
                <h3 className="text-base font-black text-gray-900 mb-1">Loading...</h3>
                <p className="text-[11px] text-gray-500 font-medium leading-relaxed">
                    Gathering your financial insights.
                </p>
            </div>
        );
    }

    const stats = [
        {
            label: 'Critical',
            count: summary.criticalCount || 0,
            color: 'red',
            description: 'Action required'
        },
        {
            label: 'Warning',
            count: summary.warningCount || 0,
            color: 'amber',
            description: 'Potential risks'
        },
        {
            label: 'Opportunities',
            count: summary.opportunityCount || 0,
            color: 'indigo',
            description: 'Optimization paths'
        },
        {
            label: 'Positive',
            count: summary.positiveCount || 0,
            color: 'green',
            description: 'Healthy habits'
        }
    ];

    return (
        <div className="w-full max-w-md bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-2xl">
            {/* Small Clean Header */}
            <div className="p-6 pb-2 text-center border-b border-gray-100 bg-gray-50/30">
                <h2 className="text-base font-black text-gray-900 tracking-tight leading-none mb-1.5">Insights Overview</h2>
                <p className="text-gray-400 text-[10px] font-bold">
                    Behavioral analysis summary
                </p>
            </div>

            {/* Stats Grid - Icons Removed */}
            <div className="p-5">
                <div className="grid grid-cols-2 gap-3 mb-4">
                    {stats.map((stat, idx) => (
                        <InsightStatCard key={idx} {...stat} />
                    ))}
                </div>

                <div className="bg-white rounded-2xl p-5 flex items-center justify-between border border-gray-100 shadow-sm mt-2">
                    <div>
                        <p className="text-gray-400 text-[9px] font-bold leading-none mb-1.5 font-bold">Attention Needed</p>
                        <h4 className="text-gray-900 text-base font-black leading-none">
                            {summary.highPriorityCount || 0} High Priority Alerts
                        </h4>
                    </div>
                </div>
            </div>

            {/* Footer Info */}
            <div className="p-5 pt-0 mt-1 flex items-start gap-2 px-6 pb-6">
                <p className="text-[10px] text-gray-400 font-medium leading-normal italic">
                    Analysis based on spend patterns over the last 90 days.
                </p>
            </div>
        </div>
    );
};

export default InsightsOverviewDetailView;
