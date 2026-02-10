import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';

const BudgetCategoryBreakdownModal = ({
    isOpen,
    onClose,
    categorySpendingData
}) => {
    const [categoryHover, setCategoryHover] = useState(null);
    const [hoveredCategory, setHoveredCategory] = useState(null);

    const colorPalette = [
        '#ef4444', '#f97316', '#eab308', '#84cc16', '#22c55e', '#10b981', '#14b8a6', '#06b6d4',
        '#0ea5e9', '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e',
        '#f59e0b', '#f97316', '#fb923c', '#fb7185', '#f87171', '#ef4444', '#dc2626', '#b91c1c',
        '#7c2d12', '#92400e', '#78350f', '#713f12', '#854d0e', '#a16207', '#ca8a04', '#eab308',
        '#84cc16', '#65a30d', '#4d7c0f', '#365314', '#1e3a8a', '#1e40af', '#2563eb', '#3b82f6',
        '#60a5fa', '#93c5fd', '#dbeafe', '#7c3aed', '#6d28d9', '#5b21b6', '#4c1d95', '#3730a3',
        '#4338ca', '#6366f1', '#818cf8', '#a78bfa', '#c4b5fd', '#ddd6fe', '#f3e8ff', '#0d9488',
        '#14b8a6', '#2dd4bf', '#5eead4', '#99f6e4', '#ccfbf1', '#cffafe', '#a5f3fc', '#67e8f9',
        '#22d3ee', '#06b6d4', '#0891b2', '#0e7490', '#155e75', '#164e63', '#134e4a', '#065f46',
        '#047857', '#059669', '#10b981', '#34d399', '#6ee7b7', '#a7f3d0', '#d1fae5', '#374151',
        '#4b5563', '#6b7280', '#9ca3af', '#d1d5db', '#e5e7eb', '#f3f4f6', '#f9fafb'
    ];

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold text-gray-900">Category Breakdown Details</DialogTitle>
                    <DialogDescription className="text-sm text-gray-600">
                        Visual breakdown of spending categories - Last 30 days
                    </DialogDescription>
                </DialogHeader>
                <div className="mt-4">
                    <div className="flex flex-col items-center">
                        <div className="relative h-80 flex items-center justify-center mb-6 w-full">
                            {categoryHover && (
                                <div
                                    className="absolute -mt-24 bg-white text-gray-900 text-sm px-3 py-2 rounded-md border border-gray-200 shadow-md z-10"
                                    style={{ left: categoryHover.x, top: categoryHover.y }}
                                >
                                    <div className="font-semibold">{categoryHover.category}</div>
                                    <div className="text-xs text-gray-600">${categoryHover.amount.toLocaleString()} • {categoryHover.percentage}%</div>
                                </div>
                            )}
                            {(() => {
                                const allCategories = categorySpendingData?.categories || [];
                                const total = allCategories.reduce((sum, c) => sum + (c.amount || 0), 0);
                                if (!total || allCategories.length === 0) return <div className="text-gray-500">No category data available</div>;

                                const categories = allCategories.slice(0, 10);
                                const radius = 100;
                                const cx = 150;
                                const cy = 150;
                                let startAngle = 0;

                                const categoryColorMap = new Map();
                                categories.forEach((cat, idx) => {
                                    if (!categoryColorMap.has(cat.category)) {
                                        categoryColorMap.set(cat.category, colorPalette[categoryColorMap.size % colorPalette.length]);
                                    }
                                });

                                return (
                                    <svg width="100%" height="100%" viewBox="0 0 300 300" className="drop-shadow-sm">
                                        {categories.map((cat, i) => {
                                            const value = cat.amount || 0;
                                            const slice = value / total;
                                            const angle = slice * Math.PI * 2;
                                            const endAngle = startAngle + angle;
                                            const midAngle = startAngle + angle / 2;
                                            const x1 = cx + radius * Math.cos(startAngle);
                                            const y1 = cy + radius * Math.sin(startAngle);
                                            const x2 = cx + radius * Math.cos(endAngle);
                                            const y2 = cy + radius * Math.sin(endAngle);
                                            const largeArc = angle > Math.PI ? 1 : 0;
                                            const path = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;
                                            const color = categoryColorMap.get(cat.category) || colorPalette[i % colorPalette.length];
                                            const percentage = Math.round(slice * 100);

                                            const labelRadius = radius + 40;
                                            const labelX = cx + labelRadius * Math.cos(midAngle);
                                            const labelY = cy + labelRadius * Math.sin(midAngle);

                                            const currentStart = startAngle;
                                            startAngle = endAngle;

                                            return (
                                                <motion.g key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.1 }}>
                                                    <path
                                                        d={path}
                                                        fill={color}
                                                        stroke="#ffffff"
                                                        strokeWidth="2"
                                                        className="transition-opacity cursor-pointer"
                                                        opacity={hoveredCategory ? (hoveredCategory === cat.category ? 1 : 0.45) : 1}
                                                        onMouseMove={(e) => {
                                                            const rect = e.currentTarget.ownerSVGElement.getBoundingClientRect();
                                                            setCategoryHover({ x: e.clientX - rect.left + 10, y: e.clientY - rect.top + 10, category: cat.category, amount: Math.round(value), percentage });
                                                            setHoveredCategory(cat.category);
                                                        }}
                                                        onMouseLeave={() => { setCategoryHover(null); setHoveredCategory(null); }}
                                                    />
                                                    {percentage > 0 && (
                                                        <text x={labelX} y={labelY} fontSize="11" fontWeight="700" textAnchor="middle" fill={color} style={{ pointerEvents: 'none' }}>
                                                            {percentage}%
                                                        </text>
                                                    )}
                                                </motion.g>
                                            );
                                        })}
                                        <circle cx={cx} cy={cy} r="40" fill="#ffffff" stroke="#e5e7eb" strokeWidth="2" />
                                        <text x={cx} y={cy - 5} fontSize="14" fontWeight="bold" textAnchor="middle" fill="#374151">Total</text>
                                        <text x={cx} y={cy + 15} fontSize="18" fontWeight="bold" textAnchor="middle" fill="#1f2937">${Math.round(total).toLocaleString()}</text>
                                    </svg>
                                );
                            })()}
                        </div>

                        <div className="w-full space-y-2">
                            {categorySpendingData?.categories?.slice()?.sort((a, b) => (b.amount || 0) - (a.amount || 0))?.map((cat, idx) => {
                                const total = categorySpendingData.categories.reduce((sum, c) => sum + (c.amount || 0), 0) || 1;
                                const percentage = Math.round(((cat.amount || 0) / total) * 100);
                                const color = colorPalette[idx % colorPalette.length];
                                return (
                                    <div
                                        key={idx}
                                        className={`flex items-center justify-between p-2.5 rounded-md border transition-all ${hoveredCategory === cat.category ? 'bg-indigo-50 border-indigo-200 shadow-sm' : 'bg-gray-50 border-gray-200 hover:bg-gray-100'}`}
                                        onMouseEnter={() => setHoveredCategory(cat.category)}
                                        onMouseLeave={() => setHoveredCategory(null)}
                                    >
                                        <div className="flex items-center gap-3 flex-1 min-w-0">
                                            <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: color }}></div>
                                            <span className="text-sm font-black text-gray-900 truncate">{cat.category || 'Other'}</span>
                                        </div>
                                        <div className="flex items-center gap-3 ml-4">
                                            <span className="text-sm font-black text-gray-900">${Number(cat.amount || 0).toFixed(2)}</span>
                                            <span className="text-sm font-black text-gray-600 w-12 text-right">({percentage}%)</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default BudgetCategoryBreakdownModal;
