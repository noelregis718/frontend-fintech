import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { AnalyticsService } from "../../services/api/analyticsService";

/**
 * SpendingPaceDisplay Component
 * Displays current spending velocity vs last month
 */
export const SpendingPaceDisplay = () => {
    const [paceData, setPaceData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchSpendingPace = async () => {
            try {
                const response = await AnalyticsService.getSpendingPace();
                if (response.data?.success) {
                    setPaceData(response.data.data);
                }
            } catch (error) {
                console.error("Failed to fetch spending pace:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchSpendingPace();
    }, []);

    if (loading) {
        return (
            <Card className="bg-white border border-slate-200 shadow-lg">
                <CardContent className="p-6">
                    <div className="flex items-center justify-center h-32">
                        <div className="animate-pulse text-slate-400">Loading...</div>
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (!paceData) return null;

    const { trend_percentage, days_until_limit, budget_utilization, status } = paceData;

    const isIncreasing = trend_percentage > 0;
    const statusColor = status === 'on_track' ? 'text-emerald-600' : status === 'at_risk' ? 'text-amber-600' : 'text-rose-600';

    return (
        <Card className="bg-white border border-slate-200 shadow-lg rounded-2xl overflow-hidden">
            <CardHeader className="p-4 pb-2 border-b border-slate-100">
                <CardTitle className="text-lg font-bold text-slate-900 tracking-tight">
                    Spending Pace
                </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-3">
                {/* Main Messages */}
                <div className="space-y-3">
                    <p className="text-sm text-slate-700 font-medium">
                        You're spending{' '}
                        <span className={`font-black ${isIncreasing ? 'text-rose-600' : 'text-emerald-600'}`}>
                            {trend_percentage}%
                        </span>{' '}
                        <span className={`font-bold ${statusColor}`}>{status.replace('_', ' ')}</span>{' '}
                        than last month
                    </p>

                    <p className="text-sm text-slate-700 font-medium">
                        {days_until_limit < 0 ? (
                            <>
                                <span className="font-black text-rose-600">{Math.abs(days_until_limit)} days</span> over your budget
                            </>
                        ) : (
                            <>
                                <span className="font-black text-slate-900">{days_until_limit} days</span> until you exceed your budget
                            </>
                        )}
                    </p>
                </div>

                {/* Budget Progress Bar */}
                <div className="space-y-2 pt-2">
                    <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-slate-500 uppercase">Budget Used</span>
                        <span className="text-xs font-bold text-slate-700">{budget_utilization}%</span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                            className={`h-full transition-all duration-500 ${budget_utilization > 100 ? 'bg-rose-500' :
                                    budget_utilization > 80 ? 'bg-amber-500' :
                                        'bg-emerald-500'
                                }`}
                            style={{ width: `${Math.min(budget_utilization, 100)}%` }}
                        />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};
