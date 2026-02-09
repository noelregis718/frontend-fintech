import React from 'react';
import { Clock, Calendar } from 'lucide-react';

const RecentActivitySection = ({
    recentActivity = []
}) => {
    const dynamicActivity = recentActivity;


    return (
        <div className="space-y-6">
            <div className="space-y-4">
                {dynamicActivity.length === 0 ? (
                    <div className="text-center py-8 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
                        <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3">
                            <Clock className="w-6 h-6 text-slate-400" />
                        </div>
                        <h3 className="text-base font-semibold text-gray-900 mb-1">No recent activity</h3>
                        <p className="text-sm text-gray-500">Your recent actions will appear here</p>
                    </div>
                ) : (
                    dynamicActivity.map((activity) => {
                        return (
                            <div key={activity.id} className="bg-slate-50 border border-slate-200 rounded-lg p-3 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                                <div className="flex items-start">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-2 mb-0.5">
                                            <div className="font-semibold text-gray-900 text-base">{activity.title}</div>
                                            <div className="text-sm text-gray-500 whitespace-nowrap">{activity.timestamp}</div>
                                        </div>
                                        <div className="text-sm text-gray-600 mb-1.5">{activity.description}</div>

                                        {/* Additional Details - Compact inline format */}
                                        {activity.details && (
                                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                                                {Object.entries(activity.details).slice(0, 3).map(([key, value]) => (
                                                    <span key={key} className="text-gray-600">
                                                        <span className="text-gray-500">{key.replace(/([A-Z])/g, ' $1').trim().charAt(0).toUpperCase() + key.replace(/([A-Z])/g, ' $1').trim().slice(1).toLowerCase()}:</span> <span className="font-medium text-gray-900">{value}</span>
                                                    </span>
                                                ))}
                                            </div>
                                        )}

                                        {/* Full Timestamp - Compact */}
                                        {activity.fullTimestamp && (
                                            <div className="mt-1 text-sm text-gray-400 flex items-center gap-1">
                                                <Calendar className="w-3 h-3" />
                                                <span>{activity.fullTimestamp}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
};

export default RecentActivitySection;
