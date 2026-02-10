import React from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { X, Activity } from 'lucide-react';
import { ResponsiveContainer, LineChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, Line } from 'recharts';
import { Card, CardContent } from '../ui/card';

const BudgetGraphModal = ({
    isOpen,
    onClose,
    timePeriod,
    lineGraphData,
    totalBudget,
    yAxisDomain,
    yAxisTicks,
    formatCurrency,
    periodSpending
}) => {
    if (!isOpen || typeof document === 'undefined') return null;

    return createPortal(
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
            onClick={onClose}
        >
            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-gray-200"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Modal Header */}
                <div className="bg-white border-b border-gray-200 p-6">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                                <Activity className="w-5 h-5 text-blue-600" />
                            </div>
                            <div>
                                <h2 className="text-sm font-bold text-gray-900">Budget Changes Over Time</h2>
                                <p className="text-sm text-gray-500 capitalize">
                                    {timePeriod === 'day' ? 'Hourly' : timePeriod === 'week' ? 'Daily' : timePeriod === 'month' ? 'Weekly' : timePeriod === 'year' ? 'Monthly' : 'Yearly'} View
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Modal Content */}
                <div className="p-6 flex-1 overflow-y-auto bg-gray-50">
                    {lineGraphData && lineGraphData.length > 0 ? (
                        <div className="space-y-4">
                            <Card className="bg-white border border-gray-200 shadow-sm">
                                <CardContent className="pt-6">
                                    <ResponsiveContainer width="100%" height={400}>
                                        <LineChart data={lineGraphData.map(d => ({ ...d, budget: totalBudget }))} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                                            <XAxis dataKey="day" stroke="#6B7280" style={{ fontSize: '18px' }} />
                                            <YAxis stroke="#6B7280" style={{ fontSize: '18px' }} domain={yAxisDomain} ticks={yAxisTicks} tickFormatter={(value) => `$${value}`} />
                                            <Tooltip
                                                contentStyle={{ backgroundColor: 'white', border: '1px solid #E5E7EB', borderRadius: '8px', padding: '8px 12px' }}
                                                formatter={(value, name) => name === 'budget' ? [`$${value.toFixed(2)}`, 'Budget'] : [`$${value.toFixed(2)}`, 'Spending']}
                                                labelStyle={{ color: '#374151', fontWeight: '600' }}
                                            />
                                            <Legend wrapperStyle={{ paddingTop: '20px' }} iconType="line" />
                                            <Line type="monotone" dataKey="spending" stroke="#3B82F6" strokeWidth={3} dot={{ fill: '#3B82F6', r: 4 }} activeDot={{ r: 6 }} name="Spending" />
                                            {totalBudget > 0 && (
                                                <Line type="monotone" dataKey="budget" stroke="#EF4444" strokeWidth={2} strokeDasharray="5 5" dot={false} name="Budget" />
                                            )}
                                        </LineChart>
                                    </ResponsiveContainer>
                                </CardContent>
                            </Card>

                            <div className="grid grid-cols-3 gap-4">
                                <Card className="bg-white border border-gray-200 shadow-sm">
                                    <CardContent className="pt-4 pb-4 px-4">
                                        <div className="text-sm text-gray-600 mb-1">Total Spending</div>
                                        <div className="text-sm font-bold text-gray-900">{formatCurrency(periodSpending)}</div>
                                    </CardContent>
                                </Card>
                                <Card className="bg-white border border-gray-200 shadow-sm">
                                    <CardContent className="pt-4 pb-4 px-4">
                                        <div className="text-sm text-gray-600 mb-1">Budget</div>
                                        <div className="text-sm font-bold text-blue-600">{formatCurrency(totalBudget)}</div>
                                    </CardContent>
                                </Card>
                                <Card className="bg-white border border-gray-200 shadow-sm">
                                    <CardContent className="pt-4 pb-4 px-4">
                                        <div className="text-sm text-gray-600 mb-1">Remaining</div>
                                        <div className={`text-sm font-bold ${(totalBudget - periodSpending) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                            {formatCurrency(totalBudget - periodSpending)}
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-12">
                            <Activity className="w-16 h-16 text-gray-300 mb-4" />
                            <p className="text-gray-500 text-sm font-medium">No data available</p>
                        </div>
                    )}
                </div>
            </motion.div>
        </motion.div>,
        document.body
    );
};

export default BudgetGraphModal;
