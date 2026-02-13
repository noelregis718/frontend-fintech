import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/card';

export default function BudgetFinancialOverview({
    monthlyOverviewDonutData,
    monthlyTotalSpending,
    totalBudget,
    formatCurrency,
    formatCategoryName
}) {
    const [hoveredCategory, setHoveredCategory] = useState(null);
    const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

    // Use totalBudget for the center text if available (representing the plan), otherwise spending
    const centerAmount = totalBudget > 0 ? totalBudget : monthlyTotalSpending;

    return (
        <motion.div
            whileHover={{ y: -5 }}
            transition={{ duration: 0.3 }}
            className="relative bg-white border border-slate-100 shadow-xl rounded-2xl overflow-hidden hover:shadow-2xl transition-all duration-300 w-full h-full"
        >
            <Card className="relative z-20 bg-transparent border-0 shadow-none h-full">
                <CardHeader className="pb-0">
                    <CardTitle className="text-slate-900 text-[18.5px] font-black tracking-tight mb-1">Monthly Budget Overview</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 pt-1 pb-0">
                    <div className="grid grid-cols-3 gap-8 h-full">
                        <div className="col-span-2 flex flex-col items-start gap-2 pl-4">
                            <div className="flex-shrink-0 relative -mt-2">
                                {monthlyOverviewDonutData.length > 0 ? (
                                    <div className="relative w-[250px] h-[250px] flex items-center justify-center">
                                        <svg
                                            width="250"
                                            height="250"
                                            viewBox="0 0 250 250"
                                            className="drop-shadow-sm"
                                            onMouseLeave={() => setHoveredCategory(null)}
                                        >
                                            {(() => {
                                                const categories = monthlyOverviewDonutData;
                                                const total = categories.reduce((sum, cat) => sum + (cat.value || 0), 0);
                                                const outerRadius = 105;
                                                const innerRadius = 75;
                                                const cx = 125;
                                                const cy = 125;
                                                let startAngle = 0;

                                                return categories.map((cat, i) => {
                                                    const value = cat.value || 0;
                                                    const slice = value / (total || 1);
                                                    const angle = slice * Math.PI * 2;
                                                    const endAngle = startAngle + angle;

                                                    const x1 = cx + innerRadius * Math.cos(startAngle);
                                                    const y1 = cy + innerRadius * Math.sin(startAngle);
                                                    const x2 = cx + outerRadius * Math.cos(startAngle);
                                                    const y2 = cy + outerRadius * Math.sin(startAngle);
                                                    const x3 = cx + outerRadius * Math.cos(endAngle);
                                                    const y3 = cy + outerRadius * Math.sin(endAngle);
                                                    const x4 = cx + innerRadius * Math.cos(endAngle);
                                                    const y4 = cy + innerRadius * Math.sin(endAngle);

                                                    const largeArc = angle > Math.PI ? 1 : 0;
                                                    const path = `M ${x1} ${y1} L ${x2} ${y2} A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${x3} ${y3} L ${x4} ${y4} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${x1} ${y1} Z`;

                                                    startAngle = endAngle;

                                                    return (
                                                        <motion.g key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }}>
                                                            <path
                                                                d={path}
                                                                fill={cat.color}
                                                                stroke="#ffffff"
                                                                strokeWidth="2"
                                                                className="transition-opacity cursor-pointer hover:opacity-80"
                                                                onMouseEnter={(e) => {
                                                                    setHoveredCategory({ name: cat.label, value: cat.value, color: cat.color });
                                                                    setTooltipPos({ x: e.clientX, y: e.clientY });
                                                                }}
                                                                onMouseMove={(e) => setTooltipPos({ x: e.clientX, y: e.clientY })}
                                                                onMouseLeave={() => setHoveredCategory(null)}
                                                            />
                                                        </motion.g>
                                                    );
                                                });
                                            })()}
                                            <circle cx="125" cy="125" r="75" fill="#ffffff" stroke="#e5e7eb" strokeWidth="1.5" />
                                            <text x="125" y="115" fontSize="16" fontWeight="900" textAnchor="middle" fill="#374151">Total</text>
                                            <text x="125" y="145" fontSize="22" fontWeight="900" textAnchor="middle" fill="#1f2937">{formatCurrency(centerAmount).replace('$', '')}</text>
                                        </svg>
                                        {hoveredCategory && createPortal(
                                            <div
                                                className="fixed z-[9999] pointer-events-none bg-black/90 text-white px-3 py-2 rounded-lg shadow-xl backdrop-blur-sm border border-white/20"
                                                style={{ left: tooltipPos.x + 15, top: tooltipPos.y - 15 }}
                                            >
                                                <div className="flex items-center gap-2 mb-1">
                                                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: hoveredCategory.color }}></div>
                                                    <span className="text-sm font-black tracking-wide">{formatCategoryName(hoveredCategory.name)}</span>
                                                </div>
                                                <div className="text-sm font-black pl-4">{formatCurrency(hoveredCategory.value)}</div>
                                            </div>,
                                            document.body
                                        )}
                                    </div>
                                ) : (
                                    <div className="w-[250px] h-[250px] flex items-center justify-center text-gray-500 text-sm font-black text-center">No monthly spending</div>
                                )}
                            </div>
                        </div>
                        <div className="h-full flex flex-col pb-0 w-full -ml-8 mt-3">
                            <div className="space-y-2 overflow-y-auto pr-1 flex-1 no-scrollbar pb-2">
                                {monthlyOverviewDonutData.map((item) => (
                                    <div key={item.label} className="flex items-center group py-0.5">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <div className="w-2 h-2 rounded-full flex-shrink-0 shadow-sm" style={{ backgroundColor: item.color }} />
                                            <span className="text-[13.5px] font-black text-slate-700 group-hover:text-slate-900 transition-colors truncate tracking-tight">
                                                {formatCategoryName(item.label)}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
};


