import React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
    ArrowUpRight,
    ArrowDownRight,
    ChevronRight,
    TrendingUp
} from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "../../ui/card";
import { Button } from "../../ui/button";
import { formatCurrency } from "./AnalyticsUtils";

// Debt & Credit Utilization Card Component
export const FinancialHealthScoreHub = ({ score, healthLevel, drivers = [], loading = false }) => {
    const size = 280;
    const center = size / 2;
    const radius = 115;
    const strokeWidth = 22;

    if (loading && score === undefined) {
        return (
            <div className="flex flex-col items-center h-full relative p-8">
                <div className="w-[280px] h-[280px] rounded-full border border-slate-200 bg-white shadow-sm flex items-center justify-center animate-pulse">
                    <div className="text-slate-300 text-xs font-black uppercase">Syncing Health...</div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col items-center h-full relative">
            <div className="relative z-20 flex flex-col items-center">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[290px] h-[290px] rounded-full border border-slate-200 bg-white shadow-[0_10px_40px_rgba(0,0,0,0.04)] z-0" />
                <div className="relative z-10" style={{ width: size, height: size }}>
                    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible">
                        <defs>
                            <linearGradient id="blueGaugeGradient" x1="0%" y1="100%" x2="100%" y2="0%">
                                <stop offset="0%" stopColor="#60a5fa" />
                                <stop offset="100%" stopColor="#2563eb" />
                            </linearGradient>
                            <filter id="gaugeGlow" x="-20%" y="-20%" width="140%" height="140%">
                                <feGaussianBlur stdDeviation="3.5" result="blur" />
                                <feComposite in="SourceGraphic" in2="blur" operator="over" />
                            </filter>
                        </defs>
                        <circle cx={center} cy={center} r={radius} fill="none" stroke="#F1F5F9" strokeWidth={strokeWidth} strokeLinecap="round" />
                        <motion.circle
                            cx={center}
                            cy={center}
                            r={radius}
                            fill="none"
                            stroke="url(#blueGaugeGradient)"
                            strokeWidth={strokeWidth}
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: score / 100 }}
                            transition={{ duration: 2, ease: "easeOut" }}
                            strokeLinecap="round"
                            filter="url(#gaugeGlow)"
                            style={{ rotate: "-90deg", transformOrigin: "center" }}
                        />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <p className="text-[11px] font-black text-slate-500 uppercase tracking-widest mb-1.5 leading-tight">
                            FINANCIAL HEALTH<br />SCORE
                        </p>
                        <span className="text-[76px] font-black text-[#1e293b] leading-none mb-1.5">
                            {score}
                        </span>
                        <div className="px-5 py-1 rounded-md text-[11px] font-black uppercase tracking-widest shadow-sm inline-block" style={{ backgroundColor: "#eef2ff", color: "#2563eb" }}>
                            {healthLevel}
                        </div>
                    </div>
                </div>
            </div>
            <Card className="border-0 shadow-xl bg-white rounded-2xl overflow-hidden w-full -mt-[26px] z-10">
                <CardContent className="pt-16 pb-3.5 px-6 flex flex-col items-center">
                    <div className="w-full text-left -mt-4">
                        <h3 className="text-[21px] font-extrabold text-[#111827] leading-tight mb-2">
                            What's driving your score
                        </h3>
                        <div className="space-y-[1px] mb-0">
                            {drivers && drivers.length > 0 ? (
                                drivers.slice(0, 5).map((driver, index) => (
                                    <div key={index} className="flex items-center gap-3">
                                        <span className={`text-[22px] font-black w-6 flex justify-center ${driver.type === 'positive' ? 'text-[#10b981]' : 'text-[#f43f5e]'}`}>•</span>
                                        <span className="text-[16px] font-bold text-[#374151]">
                                            {driver.label && driver.detail ? driver.label.replace(driver.detail, '').replace(/\s+/g, ' ').trim() : driver.label}
                                            {driver.detail && <span className={`font-black ml-1 ${driver.type === 'positive' ? 'text-[#10b981]' : 'text-[#ef4444]'}`}>{driver.detail}</span>}
                                        </span>
                                    </div>
                                ))
                            ) : (
                                <p className="text-slate-400 text-sm">No significant drivers detected.</p>
                            )}
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

export const KPITile = ({ title, value, subValue, icon: Icon, color, trend, iconBg, chartData, chartColor, isGlassy, className, loading = false }) => {
    if (loading) {
        return (
            <div className={`relative p-3 rounded-xl bg-white border border-slate-100 shadow-sm flex items-center justify-between min-h-[85px] animate-pulse ${className || ''}`}>
                <div className="space-y-2">
                    <div className="h-3 w-20 bg-slate-100 rounded" />
                    <div className="h-6 w-24 bg-slate-200 rounded" />
                </div>
                <div className="h-10 w-10 bg-slate-100 rounded-full" />
            </div>
        );
    }
    return (
        <div className={`relative p-3 rounded-xl group overflow-hidden transition-all duration-300 hover:translate-y-[-2px] hover:shadow-2xl flex items-center justify-between min-h-[85px] ${className || ''}`}
            style={{
                backgroundColor: isGlassy ? 'rgba(255, 255, 255, 0.45)' : 'rgba(255, 255, 255, 0.7)',
                backdropFilter: isGlassy ? 'blur(12px) saturate(120%)' : 'none',
                WebkitBackdropFilter: isGlassy ? 'blur(12px) saturate(120%)' : 'none',
                border: isGlassy ? '1.5px solid rgba(255, 255, 255, 0.6)' : '1px solid rgba(255, 255, 255, 0.4)',
                boxShadow: isGlassy ? '0 12px 40px 0 rgba(31, 38, 135, 0.12)' : '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)'
            }}>
            {isGlassy && <div className="absolute inset-0 bg-gradient-to-br from-white/30 via-transparent to-transparent pointer-events-none z-0" />}
            {!isGlassy && <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-white/20 to-transparent rounded-bl-full pointer-events-none" />}
            <div className="relative z-10 flex-1 space-y-1">
                <div className="flex items-center gap-2">
                    {Icon && <Icon className={`w-4 h-4 ${color.startsWith('#') ? '' : color}`} style={{ color: color.startsWith('#') ? color : undefined }} />}
                    <h3 className="text-lg font-bold text-slate-900 tracking-tight">{title}</h3>
                </div>
                <div className="text-xl font-black text-slate-900 tracking-tight flex items-baseline gap-1.5">
                    {value}
                    {!!trend && (
                        <span className={`flex items-center gap-0.5 text-[8px] font-bold px-1 py-0.5 rounded-full ${trend > 0 ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                            {trend > 0 ? <ArrowUpRight className="w-2 h-2" /> : <ArrowDownRight className="w-2 h-2" />}
                            {Math.abs(trend)}%
                        </span>
                    )}
                </div>
                <div className="text-[11px] font-bold text-slate-400 leading-tight pr-2">{subValue}</div>
            </div>
            <div className="relative w-28 h-12 overflow-hidden mr-[-8px]">
                {chartData && chartData.length > 0 && (
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData}>
                            <defs>
                                <linearGradient id={`gradient-${title.replace(/\s+/g, '')}`} x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={chartColor} stopOpacity={0.4} />
                                    <stop offset="95%" stopColor={chartColor} stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <Tooltip
                                content={({ active, payload }) => {
                                    if (active && payload && payload.length) {
                                        return (
                                            <div className="bg-white/90 backdrop-blur-sm border border-slate-200 px-2 py-1 rounded-lg shadow-xl text-[10px] font-black text-slate-700">
                                                {payload[0].value.toFixed(1)}
                                            </div>
                                        );
                                    }
                                    return null;
                                }}
                                cursor={false}
                            />
                            <Area type="monotone" dataKey="value" stroke={chartColor} strokeWidth={2} fillOpacity={1} fill={`url(#gradient-${title.replace(/\s+/g, '')})`} isAnimationActive={false} />
                        </AreaChart>
                    </ResponsiveContainer>
                )}
            </div>
        </div>
    );
};

export const SpendingPaceCard = ({ onViewBreakdown, paceData = null, loading = false }) => {
    if (loading && !paceData) {
        return (
            <Card className="border-0 shadow-xl bg-white rounded-2xl p-4 flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl cursor-pointer">
                <div className="flex items-center justify-center h-36">
                    <div className="animate-pulse text-slate-400">Loading...</div>
                </div>
            </Card>
        );
    }

    if (!paceData) {
        return (
            <Card className="border-0 shadow-xl bg-white rounded-2xl p-4 flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl cursor-pointer">
                <div className="flex items-center gap-2 mb-1.5">
                    <span className="font-extrabold text-[16px] text-[#111827]">Spending Pace</span>
                </div>
                <div className="flex-1">
                    <p className="text-sm text-slate-500">No data available</p>
                </div>
            </Card>
        );
    }

    const { trend_percentage, days_until_limit, budget_utilization, status } = paceData;
    const isIncreasing = trend_percentage > 0;
    const statusColor = status === 'on_track' ? 'text-emerald-600' : status === 'at_risk' ? 'text-amber-600' : 'text-rose-600';
    const statusText = status.replace('_', ' ');

    return (
        <Card
            onClick={onViewBreakdown}
            className="border-0 shadow-xl bg-white rounded-2xl p-4 pb-3.5 flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl cursor-pointer"
        >
            <div className="flex items-center gap-2 mb-2">
                <span className="font-extrabold text-[17px] text-[#111827]">Spending Pace</span>
            </div>
            <div className="flex-1">
                <h3 className="text-[26px] font-bold leading-tight text-[#111827] mb-2.5">
                    You're spending{' '}
                    <span className={`font-black ${isIncreasing ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {Math.abs(trend_percentage)}%
                    </span>{' '}
                    <span className={`font-bold ${statusColor}`}>{statusText}</span>{' '}
                    than last month
                </h3>
                <p className="text-[13.5px] text-slate-700 font-medium mb-3">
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

                {/* Budget Progress Bar */}
                <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                        <span className="text-[11px] font-bold text-slate-500">Budget Used</span>
                        <span className="text-[11px] font-bold text-slate-700">{budget_utilization}%</span>
                    </div>
                    <div className="w-full bg-slate-100 h-[5px] rounded-full overflow-hidden">
                        <div
                            className={`h-full transition-all duration-500 ${budget_utilization > 100 ? 'bg-rose-500' :
                                budget_utilization > 80 ? 'bg-amber-500' :
                                    'bg-emerald-500'
                                }`}
                            style={{ width: `${Math.min(budget_utilization, 100)}%` }}
                        />
                    </div>
                </div>

                <button onClick={(e) => { e.stopPropagation(); onViewBreakdown?.(); }} className="mt-2.5 text-[14px] font-bold text-[#3730a3] flex items-center gap-1.5 hover:opacity-80 transition-opacity">
                    View Spending Breakdown <ChevronRight className="w-4 h-4" />
                </button>
            </div>
        </Card>
    );
};

export const SavingsRateCard = ({ rate = 0, benchmark, loading = false }) => {
    if (loading) {
        return (
            <Card className="border-0 shadow-xl bg-white rounded-2xl p-4 flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl cursor-pointer">
                <div className="flex items-center justify-center h-24">
                    <div className="animate-pulse text-slate-400 text-xs">Syncing...</div>
                </div>
            </Card>
        );
    }
    const isNegative = rate < 0;
    const benchmarkText = benchmark
        ? `${benchmark.label} save ${benchmark.min}-${benchmark.max}%`
        : "Most people with your income save 8-12%";

    return (
        <Card className="border-0 shadow-xl bg-white rounded-2xl p-4 flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl cursor-pointer">
            <div className="mb-2">
                <span className="font-extrabold text-[17px] text-[#111827]">Savings Rate</span>
            </div>
            <div className="flex-1 space-y-1.5">
                <h3 className="text-[30px] font-black text-[#111827] leading-tight flex items-baseline gap-2">
                    <span className={isNegative ? "text-rose-600" : "text-emerald-600"}>
                        {rate}%
                    </span>
                    <span className="text-[15px] font-medium text-slate-500">this month</span>
                </h3>
                <p className="text-[14px] text-slate-600 font-medium leading-tight">
                    {benchmarkText}
                </p>
            </div>
        </Card>
    );
};

export const FocusCard = ({ type = 1, title = "This Week's Priority", data }) => {
    const navigate = useNavigate();
    const categoryFocus = data?.category_focus || {};
    const weeklyComparison = data?.weekly_comparison || {};
    const rawCategory = categoryFocus.category || "Spending";
    const percentageStr = categoryFocus.percentage_change ? `${categoryFocus.percentage_change}%` : "";
    const cleanCategoryName = rawCategory.replace(new RegExp(percentageStr, 'g'), '').replace(/\s+/g, ' ').trim();
    const topCategory = {
        name: cleanCategoryName.charAt(0).toUpperCase() + cleanCategoryName.slice(1),
        pctChange: weeklyComparison.spending_change_percentage || 0,
        dollarChange: weeklyComparison.spending_change_amount || 0,
        subStatus: categoryFocus.percentage_change ? `${categoryFocus.percentage_change > 0 ? '+' : ''}${categoryFocus.percentage_change}%` : "0%"
    };
    const isPositive = topCategory.dollarChange > 0;
    const colorClass = isPositive ? "text-[#059669]" : "text-[#10b981]";

    return (
        <Card className="border-0 shadow-xl bg-white rounded-2xl p-5 flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl cursor-pointer min-h-[200px]">
            <div className="flex items-center justify-between mb-4">
                <span className="font-extrabold text-[19px] text-[#111827]">{title}</span>
            </div>
            {type === 1 ? (
                <div className="flex flex-col h-full">
                    <Button onClick={() => navigate('/goals', { state: { openAddGoal: true } })} className="w-full bg-[#eef2ff] hover:bg-[#e0e7ff] text-[#3730a3] border-0 font-extrabold rounded-xl h-12 text-[16px] shadow-sm transition-all mb-5">
                        Set Up Auto-Save
                    </Button>
                    <div className="w-1/3 h-1.5 bg-[#10b981] rounded-full mb-4"></div>
                    <h4 className="text-[17px] font-medium text-[#4b5563] mb-3">This week <span className="text-slate-400">vs</span> last week</h4>
                    <div className="flex items-start justify-between">
                        <div className="w-1/2 pr-.4 space-y-0.5">
                            <div className="flex items-center justify-between">
                                <span className="font-bold text-[16px] text-[#111827]">Spending.</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className={`${colorClass} font-bold text-[19px]`}>{isPositive ? '+' : ''} ${Math.abs(topCategory.dollarChange)}</span>
                            </div>
                        </div>
                        <div className="space-y-0.5 text-right w-1/2">
                            <div className="font-medium text-[16px] text-[#4b5563]">{topCategory.name}</div>
                            <div className="font-bold text-[16px] text-[#4b5563]">{topCategory.subStatus}</div>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="space-y-3">
                    <p className="text-[17px] font-medium leading-relaxed text-[#374151]">
                        Your <span className="font-bold text-[#111827]">{categoryFocus.category || "dining spending"}</span> is up <span className="text-[#059669] font-bold">{categoryFocus.percentage_change || 30}%</span> compared to last week. Try to cut back by <span className="font-bold text-[#111827]">${categoryFocus.recommendation_amount || 35}</span> to stay on track.
                    </p>
                    <Button className="w-full bg-[#f1f5f9] hover:bg-[#e2e8f0] text-[#475569] border-0 font-extrabold rounded-2xl h-12 text-[17px] shadow-sm transition-all">
                        {categoryFocus.action_label || "Review Expenses"}
                    </Button>
                </div>
            )}
        </Card>
    );
};

export const RefundsSnapshotCard = ({ amount = 0 }) => {
    const data = [{ value: 10 }, { value: 25 }, { value: 18 }, { value: 30 }, { value: 25 }, { value: 40 }, { value: 35 }, { value: 50 }];
    return (
        <Card className="border-0 shadow-xl bg-white rounded-2xl p-4 flex flex-row items-center justify-between min-h-[100px] relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl cursor-pointer">
            <div className="space-y-0.5 z-10">
                <h3 className="font-extrabold text-[17px] text-[#111827]">Refunds</h3>
                <p className="text-[30px] font-black text-[#111827] mb-0">${amount}</p>
                <p className="text-[14px] text-slate-400 font-medium">Recovered Funds</p>
            </div>
            <div className="w-32 h-16 opacity-80">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data}>
                        <defs>
                            <linearGradient id="refundsGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <Area type="monotone" dataKey="value" stroke="#6366f1" strokeWidth={2} fill="url(#refundsGradient)" isAnimationActive={true} />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </Card>
    );
};

// Debt & Credit Utilization Card Component
const toTitleCase = (str) => {
    if (!str) return "";
    return str.toLowerCase().split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
};

export const DebtCreditUtilizationCard = ({ liabilities, creditHealth, accounts = [], loading = false }) => {
    const colors = ["bg-teal-400", "bg-orange-400", "bg-rose-400", "bg-blue-400", "bg-purple-400", "bg-indigo-400"];


    const mappedCards = React.useMemo(() => {
        console.log('🚀 DebtCreditUtilizationCard: Incoming Liabilities:', liabilities);
        console.log('🚀 DebtCreditUtilizationCard: Incoming Accounts:', accounts);

        if (!liabilities) return [];

        const processedIds = new Set();

        const all = [
            ...(liabilities.credit || []).map(l => {
                const matchedAccount = accounts.find(a => a.account_id === l.account_id);
                processedIds.add(l.account_id);
                const accountName = toTitleCase(matchedAccount?.name || matchedAccount?.official_name || l.name || "Credit Card");

                // Fallback balance logic: If current balance is missing from both liability and account,
                // check if statement balance exists. This handles cases where data is incomplete.
                const currentBalance = l.balances?.current ?? matchedAccount?.balances?.current ?? l.last_statement_balance ?? 0;
                const limitAmount = l.balances?.limit ?? matchedAccount?.balances?.limit ?? (l.balances?.available ? (l.balances.current + l.balances.available) : 0);

                return {
                    id: l.account_id,
                    name: accountName,
                    current: currentBalance,
                    limit: limitAmount || (currentBalance > 0 ? currentBalance : 1), // Avoid division by zero
                    paid: l.last_payment_amount || 0,
                    lastPaymentDate: l.last_payment_date || null,
                    leftToPay: l.last_statement_balance || 0,
                    minPayment: l.minimum_payment_amount || 0,
                    nextDueDate: l.next_payment_due_date || null,
                    isOverdue: l.is_overdue || false,
                    apr: l.aprs?.find(a => a.apr_type === 'purchase_apr')?.apr_percentage || l.aprs?.[0]?.apr_percentage || 0,
                    type: 'credit'
                };
            }),
            ...(liabilities.mortgage || []).map(l => {
                const matchedAccount = accounts.find(a => a.account_id === l.account_id);
                processedIds.add(l.account_id);
                const accountName = toTitleCase(matchedAccount?.name || matchedAccount?.official_name || l.name || "Mortgage");

                const currentBalance = l.balances?.current ?? matchedAccount?.balances?.current ?? 0;

                return {
                    id: l.account_id,
                    name: accountName,
                    current: currentBalance,
                    limit: currentBalance + (l.next_payment_due_date ? 1000 : 0),
                    paid: l.last_payment_amount || 0,
                    lastPaymentDate: l.last_payment_date || null,
                    leftToPay: l.next_payment_amount || 0,
                    minPayment: l.minimum_payment_amount || 0,
                    nextDueDate: l.next_payment_due_date || null,
                    isOverdue: l.is_overdue || false,
                    apr: l.interest_rate?.percentage || l.interest_rate_percentage || 0,
                    type: 'mortgage'
                };
            }),
            ...(liabilities.student || []).map(l => {
                const matchedAccount = accounts.find(a => a.account_id === l.account_id);
                processedIds.add(l.account_id);
                const accountName = toTitleCase(matchedAccount?.name || matchedAccount?.official_name || l.name || "Student Loan");

                const currentBalance = l.balances?.current ?? matchedAccount?.balances?.current ?? 0;

                return {
                    id: l.account_id,
                    name: accountName,
                    current: currentBalance,
                    limit: currentBalance + 1,
                    paid: l.last_payment_amount || 0,
                    lastPaymentDate: l.last_payment_date || null,
                    leftToPay: l.minimum_payment_amount || 0,
                    minPayment: l.minimum_payment_amount || 0,
                    nextDueDate: l.next_payment_due_date || null,
                    isOverdue: l.is_overdue || false,
                    apr: l.interest_rate_percentage || 0,
                    type: 'student'
                };
            })
        ];

        // Fallback: If liabilities object is empty or missing accounts, 
        // sweep the general accounts list for any 'credit' type accounts not yet processed.
        accounts.forEach(acc => {
            if (!processedIds.has(acc.account_id) &&
                (acc.type === 'credit' || acc.type === 'loan' || acc.subtype === 'credit card')) {
                all.push({
                    id: acc.account_id,
                    name: toTitleCase(acc.name || acc.official_name || "Credit Account"),
                    current: acc.balances?.current || 0,
                    limit: acc.balances?.limit || (acc.balances?.available ? (acc.balances.current + acc.balances.available) : 0),
                    paid: 0,
                    lastPaymentDate: null,
                    leftToPay: 0,
                    minPayment: 0,
                    nextDueDate: null,
                    isOverdue: false,
                    apr: 0,
                    type: acc.type === 'loan' ? 'mortgage' : 'credit'
                });
                processedIds.add(acc.account_id);
            }
        });

        console.log('🚀 DebtCreditUtilizationCard: Final Mapped Cards:', all);

        return all.map((card, i) => {
            const pct = Math.min(100, Math.round((card.current / (card.limit || 1)) * 100));
            const status = pct < 30 ? 'Low' : pct < 60 ? 'Moderate' : 'High';
            const statusColor = pct < 30 ? 'text-emerald-600' : pct < 60 ? 'text-amber-600' : 'text-rose-600';

            return {
                ...card,
                color: colors[i % colors.length],
                pct,
                status,
                statusColor
            };
        });
    }, [liabilities, accounts]);

    const cards = mappedCards.length > 0 ? mappedCards : [];

    const { avgUtilization, avgApr } = React.useMemo(() => {
        if (cards.length === 0) return { avgUtilization: 0, avgApr: 0 };

        // Utilization Calculation: (Total Current / Total Limit) * 100
        const totalBalance = cards.reduce((sum, c) => sum + c.current, 0);
        const totalLimit = cards.reduce((sum, c) => sum + (c.limit || 0), 0);
        let calculatedUtilization = creditHealth?.averageUtilization ?? creditHealth?.avg_utilization ?? 0;

        // If backend doesn't provide utilization or it's 0, calculate it from the cards
        if (!calculatedUtilization && totalLimit > 0) {
            calculatedUtilization = (totalBalance / totalLimit) * 100;
        }

        // APR Calculation: Prioritize backend average if available
        let calculatedApr = creditHealth?.averageApr ?? creditHealth?.avg_apr ?? creditHealth?.average_apr ?? 0;

        // If backend provided 0 (or is missing), calculate from cards
        if (calculatedApr === 0) {
            if (totalBalance === 0) {
                // Simple average if no balances
                const aprsWithValues = cards.filter(c => (c.apr || 0) > 0);
                if (aprsWithValues.length > 0) {
                    calculatedApr = aprsWithValues.reduce((sum, c) => sum + c.apr, 0) / aprsWithValues.length;
                } else {
                    calculatedApr = cards.reduce((sum, c) => sum + (c.apr || 0), 0) / cards.length;
                }
            } else {
                // Weighted average by balance
                const weightedSum = cards.reduce((sum, c) => sum + (c.current * (c.apr || 0)), 0);
                calculatedApr = weightedSum / totalBalance;

                // If weighted average is still 0 (e.g. balance is on 0% APR account), 
                // but other accounts have APRs, use simple average of non-zero APRs as last resort
                if (calculatedApr === 0) {
                    const nonZeroAprs = cards.filter(c => (c.apr || 0) > 0).map(c => c.apr);
                    if (nonZeroAprs.length > 0) {
                        calculatedApr = nonZeroAprs.reduce((a, b) => a + b, 0) / nonZeroAprs.length;
                    }
                }
            }
        }

        return {
            avgApr: calculatedApr || 0,
            avgUtilization: Math.round(calculatedUtilization || 0)
        };
    }, [cards, creditHealth]);

    const healthStatus = avgUtilization < 30 ? "Excellent" : avgUtilization < 60 ? "Healthy" : "High";
    const healthColor = avgUtilization < 60 ? "text-emerald-600" : "text-amber-600";

    if (loading) {
        return (
            <div className="relative rounded-2xl h-[500px] w-full bg-white border border-slate-200 shadow-xl overflow-hidden p-6 space-y-6">
                <div className="h-6 w-48 bg-slate-100 rounded animate-pulse" />
                <div className="space-y-6">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="space-y-2">
                            <div className="flex justify-between">
                                <div className="h-4 w-32 bg-slate-50 rounded animate-pulse" />
                                <div className="h-4 w-24 bg-slate-50 rounded animate-pulse" />
                            </div>
                            <div className="h-2.5 w-full bg-slate-50 rounded-full animate-pulse" />
                        </div>
                    ))}
                </div>
                <div className="mt-8 h-40 w-full bg-slate-50 rounded-2xl animate-pulse" />
            </div>
        );
    }

    if (cards.length === 0) {
        return (
            <div className="relative rounded-2xl h-full bg-white border border-slate-200 shadow-xl p-8 flex flex-col items-center justify-center text-center">
                <h3 className="text-lg font-bold text-slate-900">No active liabilities found</h3>
                <p className="text-sm text-slate-500 max-w-[200px]">Connect your credit accounts to track utilization and interest.</p>
            </div>
        );
    }

    return (
        <div className="relative rounded-2xl h-full bg-white border border-slate-200 shadow-xl">
            <Card className="relative z-10 bg-transparent shadow-none border-0 h-full flex flex-col">
                <CardHeader className="p-6 pb-0">
                    <CardTitle className="text-lg font-bold text-[#111827] tracking-tight">Debt & Credit Utilization</CardTitle>
                </CardHeader>
                <CardContent className="pt-2 px-6 pb-6 flex-1 flex flex-col">
                    <div className="space-y-6 flex-1 mt-2">
                        {cards.map((card, i) => (
                            <div key={i} className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-[15px] font-bold text-[#111827] tracking-tight">{card.name}</span>
                                </div>

                                <div className="relative h-[9px] w-full bg-[#f1f5f9] rounded-full overflow-hidden">
                                    <div className={`h-full ${card.color} transition-all duration-1000 shadow-sm`} style={{ width: `${card.pct}%` }} />
                                </div>

                                <div className="flex flex-col gap-1">
                                    <div className="flex items-center gap-2 text-[10px] font-black tracking-tight whitespace-nowrap">
                                        <span className="text-[#10b981]">
                                            Paid: ${card.paid.toLocaleString()}
                                            {card.lastPaymentDate && (
                                                <span className="text-[#10b981]/70 ml-1">
                                                    ({new Date(card.lastPaymentDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })})
                                                </span>
                                            )}
                                        </span>
                                        <span className="text-slate-300">|</span>
                                        <span className="text-[#64748b]">Min: ${card.minPayment.toLocaleString()}</span>
                                        <span className="text-slate-300">|</span>
                                        <span className="text-[#ef4444]">Left: ${card.leftToPay.toLocaleString()}</span>
                                    </div>

                                    <div className="flex items-center gap-2 text-[10px] font-black tracking-tight flex-wrap">
                                        {card.nextDueDate && (
                                            <span className={card.isOverdue ? "text-[#ef4444]" : "text-[#64748b]"}>
                                                Due: {new Date(card.nextDueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                            </span>
                                        )}
                                        {(card.nextDueDate) && <span className="text-slate-300">|</span>}
                                        <div className="flex items-center gap-1">
                                            <span className="text-[#111827]">{card.pct}% Utilization</span>
                                            <span className={card.statusColor}>({card.status})</span>
                                        </div>
                                        <span className="text-slate-300">|</span>
                                        <span className="text-[#64748b]">{card.apr}% Apr</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="mt-6 mx-0 bg-[#f1f5f9] rounded-lg p-6 border border-slate-200 shadow-sm">
                        <div className="grid grid-cols-2 gap-0 relative">
                            {/* Vertical Separator */}
                            <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-slate-300 -translate-x-1/2" />

                            <div className="space-y-1 pr-4">
                                <div className="text-[12px] font-black text-[#64748b] tracking-tighter">Avg. Utilization</div>
                                <div className="flex flex-col">
                                    <span className="text-lg font-bold text-[#111827] tracking-tight">{avgUtilization}%</span>
                                    <span className={`text-[11px] font-black ${healthColor} -mt-0.5`}>{healthStatus}</span>
                                </div>
                            </div>
                            <div className="space-y-1 text-right pl-4">
                                <div className="text-[12px] font-black text-[#64748b] tracking-tighter">Avg. Apr</div>
                                <div className="flex items-baseline justify-end gap-1">
                                    <span className="text-lg font-bold text-[#111827] tracking-tight">{avgApr.toFixed(2)}%</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

// Savings & Investment Contributions Component
export const SavingsInvestmentCard = ({ goals = [] }) => {
    const { chartData, chartConfig, metrics, activeGoals } = React.useMemo(() => {
        const validGoals = (goals || []).filter(g => g.currentAmount > 0 || g.targetAmount > 0 || g.current_amount > 0 || g.target_amount > 0);
        if (validGoals.length === 0) {
            return { chartData: [], chartConfig: {}, metrics: { totalSaved: 0, totalTarget: 0, monthlyRate: 0, projectedYearly: 0 }, activeGoals: [] };
        }
        const topGoals = validGoals.sort((a, b) => (Number(b.currentAmount || b.current_amount) || 0) - (Number(a.currentAmount || a.current_amount) || 0)).slice(0, 3);
        const goalColors = ["#ef4444", "#3b82f6", "#22c55e", "#8b5cf6", "#f97316"];
        const config = {};
        topGoals.forEach((g, idx) => {
            const key = `goal_${idx}`;
            config[key] = { label: g.title || g.name || "Goal", color: goalColors[idx % goalColors.length], id: g.id };
        });
        const months = [];
        const today = new Date();
        for (let i = 11; i >= 0; i--) {
            const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
            months.push({ date: d, monthLabel: d.toLocaleDateString('en-US', { month: 'short' }), idx: i });
        }
        const data = months.map(m => {
            const point = { month: m.monthLabel };
            topGoals.forEach((g, i) => {
                const key = `goal_${i}`;
                const current = Number(g.currentAmount || g.current_amount || 0);
                const monthly = Number(g.monthlyContribution || g.monthly_contribution || 0);
                const monthsAgo = 11 - m.idx;
                point[key] = Math.max(0, current - (monthly * monthsAgo));
            });
            return point;
        });
        const totalSaved = validGoals.reduce((sum, g) => sum + (Number(g.currentAmount || g.current_amount || 0)), 0);
        const monthlyRate = validGoals.reduce((sum, g) => sum + (Number(g.monthlyContribution || g.monthly_contribution || 0)), 0);
        return {
            chartData: data, chartConfig: config,
            metrics: { totalSaved, totalTarget: validGoals.reduce((sum, g) => sum + (Number(g.targetAmount || g.target_amount || 0)), 0), monthlyRate, projectedYearly: monthlyRate * 12 },
            activeGoals: topGoals
        };
    }, [goals]);

    return (
        <div className="relative rounded-2xl h-full bg-white border border-slate-200 shadow-xl">
            <Card className="relative z-10 bg-transparent shadow-none border-0 h-full flex flex-col">
                <CardHeader className="p-6 pb-2">
                    <CardTitle className="text-lg font-bold text-slate-900 tracking-tight">Savings & Investment Contributions</CardTitle>
                </CardHeader>
                <CardContent className="pt-2 px-6 pb-6 flex-1 flex flex-col">
                    <div className="bg-slate-50 rounded-2xl p-5 shadow-inner border border-slate-200">
                        <div className="relative w-full h-[200px]">
                            {chartData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                                        <defs>
                                            {Object.entries(chartConfig).map(([key, cfg]) => (
                                                <linearGradient key={key} id={`grad_${key}`} x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor={cfg.color} stopOpacity={0.4} />
                                                    <stop offset="95%" stopColor={cfg.color} stopOpacity={0.1} />
                                                </linearGradient>
                                            ))}
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                        <XAxis dataKey="month" axisLine={true} tickLine={true} stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 10, fontWeight: 'bold' }} tickMargin={8} />
                                        <YAxis axisLine={true} tickLine={true} stroke="#94a3b8" tick={{ fill: '#64748b', fontSize: 10, fontWeight: 'bold' }} tickFormatter={(val) => `$${val >= 1000 ? (val / 1000).toFixed(1) + 'k' : val}`} width={35} />
                                        {Object.keys(chartConfig).map((key) => (
                                            <Area key={key} type="monotone" dataKey={key} stackId="1" stroke={chartConfig[key].color} fill={`url(#grad_${key})`} strokeWidth={2} />
                                        ))}
                                    </AreaChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="h-full w-full flex flex-col items-center justify-center text-slate-400">
                                    <p className="text-xs font-bold tracking-widest">No Active Savings Goals</p>
                                </div>
                            )}
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-2 mt-4 pt-4 border-t border-slate-200">
                            {activeGoals.map((g, i) => (
                                <div key={i} className="flex items-center gap-1.5">
                                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: chartConfig[`goal_${i}`]?.color }} />
                                    <span className="text-[10px] font-black text-slate-900 truncate max-w-[100px]">{toTitleCase(g.title || g.name)}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="mt-8 px-1">
                        <div className="grid grid-cols-2 gap-8 mb-6">
                            <div>
                                <div className="text-2xl font-black text-slate-900 tracking-tighter">${(metrics.totalSaved || 0).toLocaleString()}</div>
                                <div className="text-[12px] font-black text-[#64748b] tracking-tighter">Total Saved</div>
                            </div>
                            <div>
                                <div className="text-2xl font-black text-slate-900 tracking-tighter flex items-baseline gap-1">
                                    ${(metrics.monthlyRate || 0).toLocaleString()}<span className="text-xs text-[#64748b] font-black">/mo</span>
                                </div>
                                <div className="text-[12px] font-black text-[#64748b] tracking-tighter">Contribution Rate</div>
                            </div>
                        </div>

                        <div className="mt-1">
                            <div className="flex justify-between items-center mb-1.5">
                                <span className="text-[12px] font-black text-[#64748b] tracking-tighter">Global Goal Progress</span>
                                <span className="text-[12px] font-black text-slate-900">
                                    {Math.round((metrics.totalSaved / (metrics.totalTarget || 1)) * 100)}%
                                </span>
                            </div>
                            <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200 shadow-inner">
                                <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${Math.min(100, (metrics.totalSaved / (metrics.totalTarget || 1)) * 100)}%` }}
                                    transition={{ duration: 1, ease: "easeOut" }}
                                    className="h-full bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-full shadow-sm"
                                />
                            </div>
                            <div className="flex justify-between mt-2 text-[12px] font-black text-[#64748b] tracking-tighter">
                                <span>${(metrics.totalSaved || 0).toLocaleString()} Saved</span>
                                <span>Target: ${(metrics.totalTarget || 0).toLocaleString()}</span>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};
