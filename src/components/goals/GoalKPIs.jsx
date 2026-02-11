import React from "react";
import { motion } from "framer-motion";

export const GoalOverview = ({ analyticsData }) => {
    const metrics = [
        { label: "Total Saved", value: analyticsData?.totalCurrentAmount, color: "text-green-600" },
        { label: "Total Target", value: analyticsData?.totalTargetAmount, color: "text-blue-600" },
        { label: "Monthly Auto-Save", value: analyticsData?.totalMonthlyContributions, color: "text-slate-900" }
    ];

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {metrics.map((metric, idx) => (
                <motion.div
                    key={idx}
                    whileHover={{ y: -5 }}
                    transition={{ duration: 0.3 }}
                    className="bg-white rounded-2xl px-6 pb-4 pt-4 shadow-xl border border-gray-100 hover:shadow-2xl transition-all duration-300 group flex flex-col gap-4 min-h-[120px]"
                >
                    <p className="text-lg font-medium text-slate-500 mb-0">{metric.label}</p>
                    <div className="flex items-center justify-between">
                        <p className="text-3xl font-bold text-slate-900 tracking-tight">
                            ${metric.value?.toLocaleString() || 0}
                        </p>
                    </div>
                </motion.div>
            ))}
        </div>
    );
};


