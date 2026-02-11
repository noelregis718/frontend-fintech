import React, { useState, useMemo } from "react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import jsPDF from "jspdf";
import "jspdf-autotable";
import {
    FileDown,
    X,
    Loader2
} from "lucide-react";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription
} from "../../ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "../../ui/card";
import { Button } from "../../ui/button";
import { Badge } from "../../ui/badge";
import DatePicker from "../../ui/date-picker";

// Spending Breakdown Dialog Component
export const SpendingBreakdownDialog = ({ isOpen, onOpenChange, data }) => {
    const [hoveredCategory, setHoveredCategory] = useState(null);
    const [categoryHover, setCategoryHover] = useState(null);

    const total = useMemo(() => data.reduce((sum, item) => sum + (item.value || 0), 0), [data]);

    if (!data || data.length === 0) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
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
                                if (!total || data.length === 0) return <div className="text-gray-500">No category data available</div>;

                                const categories = data.slice(0, 10);
                                const radius = 100;
                                const cx = 170;
                                const cy = 170;
                                let startAngle = 0;

                                const colorPalette = [
                                    '#ef4444', '#f97316', '#eab308', '#84cc16', '#22c55e', '#10b981', '#14b8a6', '#06b6d4',
                                    '#0ea5e9', '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e'
                                ];

                                const arcData = categories.map((item, idx) => {
                                    const value = item.value || 0;
                                    const slice = value / total;
                                    const angle = slice * Math.PI * 2;
                                    const endAngle = startAngle + angle;
                                    const midAngle = startAngle + angle / 2;
                                    const labelRadius = radius + (angle > Math.PI / 6 ? 45 : 40);
                                    const labelX = cx + labelRadius * Math.cos(midAngle);
                                    const labelY = cy + labelRadius * Math.sin(midAngle);
                                    const percentage = Math.round(slice * 100);
                                    startAngle = endAngle;
                                    return { item, idx, value, slice, angle, endAngle, midAngle, labelX, labelY, labelRadius, percentage };
                                });

                                const arcs = arcData.map((arc, idx) => {
                                    const x1 = cx + radius * Math.cos(arc.midAngle - arc.angle / 2);
                                    const y1 = cy + radius * Math.sin(arc.midAngle - arc.angle / 2);
                                    const x2 = cx + radius * Math.cos(arc.midAngle + arc.angle / 2);
                                    const y2 = cy + radius * Math.sin(arc.midAngle + arc.angle / 2);
                                    const largeArc = arc.angle > Math.PI ? 1 : 0;
                                    const path = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;
                                    const color = arc.item.color || colorPalette[idx % colorPalette.length];
                                    return { path, color, labelX: arc.labelX, labelY: arc.labelY, label: `${arc.percentage}%`, name: arc.item.name, amount: arc.value, percentage: arc.percentage };
                                });

                                return (
                                    <svg width="100%" height="100%" viewBox="0 0 340 340" className="drop-shadow-sm">
                                        {arcs.map((a, i) => (
                                            <motion.g key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.1 }}>
                                                <path
                                                    d={a.path}
                                                    fill={a.color}
                                                    stroke="#ffffff"
                                                    strokeWidth="2"
                                                    className="transition-opacity cursor-pointer"
                                                    opacity={hoveredCategory ? (hoveredCategory === a.name ? 1 : 0.45) : 1}
                                                    onMouseMove={(e) => {
                                                        const rect = e.currentTarget.ownerSVGElement.getBoundingClientRect();
                                                        const x = e.clientX - rect.left + 10;
                                                        const y = e.clientY - rect.top + 10;
                                                        setCategoryHover({ x, y, category: a.name || 'Category', amount: Math.round(a.amount || 0), percentage: a.percentage });
                                                        setHoveredCategory(a.name || null);
                                                    }}
                                                    onMouseLeave={() => { setCategoryHover(null); setHoveredCategory(null); }}
                                                />
                                                {a.label && a.percentage > 0 && (
                                                    <text x={a.labelX} y={a.labelY} fontSize="11" fontWeight="700" textAnchor="middle" fill={a.color} style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.1))', pointerEvents: 'none' }}>
                                                        {a.label}
                                                    </text>
                                                )}
                                            </motion.g>
                                        ))}
                                        <circle cx={cx} cy={cy} r="40" fill="#ffffff" stroke="#e5e7eb" strokeWidth="2" />
                                        <text x={cx} y={cy - 5} fontSize="14" fontWeight="bold" textAnchor="middle" fill="#374151">Total</text>
                                        <text x={cx} y={cy + 15} fontSize="18" fontWeight="bold" textAnchor="middle" fill="#1f2937">${Math.round(total).toLocaleString()}</text>
                                    </svg>
                                );
                            })()}
                        </div>
                        <div className="w-full bg-white rounded-2xl p-6 shadow-xl border border-slate-200">
                            <div className="space-y-4">
                                {data.slice().sort((a, b) => (b.value || 0) - (a.value || 0)).map((item, idx) => {
                                    const colorPalette = ['#ef4444', '#f97316', '#eab308', '#84cc16', '#22c55e', '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e'];
                                    const color = item.color || colorPalette[idx % colorPalette.length];
                                    return (
                                        <div key={idx} className={`flex items-center justify-between p-3 rounded-xl transition-all border border-transparent ${hoveredCategory === item.name ? 'bg-white shadow-md scale-[1.02] z-10 border-slate-100' : 'bg-slate-50 hover:bg-slate-100'}`} onMouseEnter={() => setHoveredCategory(item.name || null)} onMouseLeave={() => setHoveredCategory(null)}>
                                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                                <div className="w-3 h-3 rounded-full flex-shrink-0 shadow-sm" style={{ backgroundColor: color }}></div>
                                                <span className="text-sm font-bold text-slate-700 truncate">{item.name || 'Other'}</span>
                                            </div>
                                            <div className="ml-4"><span className="text-sm font-black text-slate-900">${Number(item.value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};

// Custom Report Builder Component
export const CustomReportBuilder = ({ transactions, onClose }) => {
    const [dateRange, setDateRange] = useState({ start: null, end: null });
    const [selectedCategories, setSelectedCategories] = useState([]);
    const [isExporting, setIsExporting] = useState(false);

    const availableCategories = useMemo(() => {
        if (!transactions || transactions.length === 0) return [];
        const categories = new Set();
        transactions.forEach((tx) => {
            categories.add(tx.category || tx.personal_finance_category?.primary || "Other");
        });
        return Array.from(categories).sort();
    }, [transactions]);

    const filteredTransactions = useMemo(() => {
        if (!transactions || transactions.length === 0) return [];
        let filtered = [...transactions];
        if (dateRange.start && dateRange.end) {
            const start = new Date(dateRange.start); const end = new Date(dateRange.end); end.setHours(23, 59, 59, 999);
            filtered = filtered.filter((tx) => {
                const d = new Date(tx.date || tx.createdAt || tx.transaction_date);
                return d >= start && d <= end;
            });
        }
        if (selectedCategories.length > 0) {
            filtered = filtered.filter((tx) => selectedCategories.includes(tx.category || tx.personal_finance_category?.primary || "Other"));
        }
        return filtered.sort((a, b) => new Date(b.date || b.createdAt || b.transaction_date) - new Date(a.date || a.createdAt || a.transaction_date));
    }, [transactions, dateRange, selectedCategories]);

    const summary = useMemo(() => {
        let income = 0; let expenses = 0;
        filteredTransactions.forEach((tx) => {
            const amount = Math.abs(Number(tx.amount) || 0);
            const type = String(tx.type || tx.transaction_type || "").toLowerCase();
            if (type === "income" || type === "credit" || (amount > 0 && type !== "debit" && type !== "expense")) income += amount;
            else expenses += amount;
        });
        return { income, expenses, net: income - expenses, count: filteredTransactions.length };
    }, [filteredTransactions]);

    const handleExport = async () => {
        if (!dateRange.start || !dateRange.end || filteredTransactions.length === 0) return;
        setIsExporting(true);
        try {
            const doc = new jsPDF();
            const margin = 15; let y = margin;
            doc.setFontSize(20); doc.setFont(undefined, "bold"); doc.text("Custom Financial Report", margin, y); y += 10;
            doc.setFontSize(10); doc.setFont(undefined, "normal"); doc.text(`Generated: ${format(new Date(), "MM/dd/yyyy hh:mm a")}`, margin, y); y += 8;
            doc.setFont(undefined, "bold"); doc.text("Date Range:", margin, y); doc.setFont(undefined, "normal"); doc.text(`${format(new Date(dateRange.start), "MM/dd/yyyy")} - ${format(new Date(dateRange.end), "MM/dd/yyyy")}`, margin + 35, y); y += 8;
            if (selectedCategories.length > 0) {
                doc.setFont(undefined, "bold"); doc.text("Categories:", margin, y); doc.setFont(undefined, "normal");
                const text = selectedCategories.join(", "); const split = doc.splitTextToSize(text, doc.internal.pageSize.getWidth() - margin * 2 - 35);
                doc.text(split, margin + 35, y); y += split.length * 5 + 3;
            }
            y += 5; doc.setFontSize(12); doc.setFont(undefined, "bold"); doc.text("Summary", margin, y); y += 8;
            doc.setFontSize(10); doc.setFont(undefined, "normal");
            doc.text(`Total Income: $${summary.income.toLocaleString()}`, margin + 5, y); y += 6;
            doc.text(`Total Expenses: $${summary.expenses.toLocaleString()}`, margin + 5, y); y += 6;
            doc.setFont(undefined, "bold"); doc.text(`Net Amount: $${summary.net.toLocaleString()}`, margin + 5, y); y += 6;
            doc.setFont(undefined, "normal"); doc.text(`Total Transactions: ${summary.count}`, margin + 5, y); y += 10;

            const tableData = filteredTransactions.map(tx => [
                format(new Date(tx.date || tx.createdAt || tx.transaction_date), "MM/dd/yyyy"),
                tx.merchant || tx.merchant_name || tx.description || "N/A",
                tx.category || tx.personal_finance_category?.primary || "Other",
                `$${Math.abs(Number(tx.amount)).toLocaleString()}`,
                (String(tx.type || "").toLowerCase() === "income" ? "Income" : "Expense")
            ]);

            (doc).autoTable({
                startY: y,
                head: [["Date", "Merchant", "Category", "Amount", "Type"]],
                body: tableData,
                theme: "striped",
                headStyles: { fillColor: [79, 70, 229], fontSize: 9 },
                bodyStyles: { fontSize: 8 },
            });

            doc.save(`Financial_Report_${format(new Date(dateRange.start), "MM-dd-yyyy")}_to_${format(new Date(dateRange.end), "MM-dd-yyyy")}.pdf`);
            setIsExporting(false);
        } catch (error) { console.error(error); setIsExporting(false); }
    };

    return (
        <div className="relative rounded-2xl h-full overflow-hidden bg-white border border-slate-200 shadow-xl">
            <Card className="bg-transparent border-0">
                <CardHeader className="flex flex-row items-center justify-between pb-4">
                    <CardTitle className="flex items-center gap-2 text-lg font-bold"><FileDown className="w-5 h-5" />Custom Report Builder</CardTitle>
                    <Button variant="ghost" size="icon" onClick={onClose}><X className="w-4 h-4" /></Button>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div>
                        <label className="text-sm font-medium mb-2 block">Date Range</label>
                        <div className="flex gap-2">
                            <DatePicker value={dateRange.start} onChange={(v) => setDateRange({ ...dateRange, start: v })} placeholder="Start" triggerClassName="w-full" />
                            <DatePicker value={dateRange.end} onChange={(v) => setDateRange({ ...dateRange, end: v })} placeholder="End" triggerClassName="w-full" />
                        </div>
                    </div>
                    <div>
                        <label className="text-sm font-medium mb-4 block">Categories</label>
                        <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                            {availableCategories.map(cat => (
                                <Badge key={cat} variant={selectedCategories.includes(cat) ? "default" : "outline"} className="cursor-pointer" onClick={() => setSelectedCategories(selectedCategories.includes(cat) ? selectedCategories.filter(c => c !== cat) : [...selectedCategories, cat])}>{cat}</Badge>
                            ))}
                        </div>
                    </div>
                    <Button onClick={handleExport} className="w-full mt-4" disabled={isExporting || !dateRange.start || !dateRange.end}>
                        {isExporting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Generating...</> : <><FileDown className="w-4 h-4 mr-2" />Export to PDF</>}
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
};
