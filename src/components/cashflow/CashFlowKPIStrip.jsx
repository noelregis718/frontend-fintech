import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '../ui/card';

// Helper to format currency safely
const formatCurrency = (value) => {
    if (value === null || value === undefined || Number.isNaN(Number(value))) return "$0";
    const num = Number(value);
    const sign = num < 0 ? "-" : "";
    return `${sign}$${Math.abs(num).toLocaleString()}`;
};

// Helper to format dates as "APR 28"
const formatShortDate = (iso) => {
    if (!iso) return "--";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "--";
    return d.toLocaleDateString("en-US", { month: "short", day: "2-digit" });
};

const CashFlowKPIStrip = ({ forecastData, runwayData, financialHealthData }) => {
    const baseForecast = forecastData?.forecasts?.base || {};
    const summary = baseForecast.summary || forecastData?.summary || {};
    const runway = baseForecast.runway || {};

    const netCashFlow = Number(summary.netCashFlow ?? summary.net_change ?? 0);
    const runwayDays = (runwayData && runwayData.runwayDays != null)
        ? Number(runwayData.runwayDays)
        : Number(runway.runwayDays ?? forecastData?.runwayDays ?? 0);

    const normalizedForecastPoints = useMemo(() => {
        const rawPoints = baseForecast.projections || baseForecast.forecast || forecastData?.forecast || [];
        if (!Array.isArray(rawPoints) || !rawPoints.length) return [];

        return rawPoints
            .map((p) => {
                const dateStr = p.date || p.startDate || p.periodStart || p.periodDate;
                const d = dateStr ? new Date(dateStr) : null;
                const validDate = d && !Number.isNaN(d.getTime()) ? d : null;
                const balance = Number(p.endingBalance ?? p.runningBalance ?? p.startingBalance ?? p.balance ?? 0);
                return { date: validDate, balance };
            })
            .filter((p) => p.date);
    }, [baseForecast, forecastData]);

    const status = useMemo(() => {
        if (runwayData?.severity) {
            const sev = runwayData.severity.toLowerCase();
            let tone = "neutral";
            if (['healthy', 'good'].includes(sev)) tone = "good";
            else if (['warning', 'watch'].includes(sev)) tone = "warning";
            else if (['critical', 'at_risk', 'bad'].includes(sev)) tone = "bad";

            return {
                label: runwayData.severity.charAt(0).toUpperCase() + runwayData.severity.slice(1).replace('_', ' '),
                tone
            };
        }
        if (!forecastData) return { label: "Loading", tone: "neutral" };
        if (runwayDays >= 60 && netCashFlow >= 0) return { label: "Healthy", tone: "good" };
        if (runwayDays >= 30 && netCashFlow >= -100) return { label: "Watch", tone: "warning" };
        if (runwayDays > 0) return { label: "At Risk", tone: "bad" };
        return { label: "Unknown", tone: "neutral" };
    }, [forecastData, runwayDays, netCashFlow, runwayData]);

    const nextBreakPointDate = useMemo(() => {
        if (runwayData?.runwayDays != null) {
            const d = new Date();
            d.setHours(0, 0, 0, 0);
            d.setDate(d.getDate() + Number(runwayData.runwayDays));
            return d.toISOString();
        }
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (runway.runwayDate) {
            const d = new Date(runway.runwayDate);
            if (!Number.isNaN(d.getTime()) && d >= today) return runway.runwayDate;
        }

        if (!normalizedForecastPoints.length) {
            if (runwayDays > 0) {
                const approx = new Date(today);
                approx.setDate(approx.getDate() + runwayDays);
                return approx.toISOString();
            }
            return forecastData?.generatedAt || null;
        }

        const futurePoints = normalizedForecastPoints
            .filter((p) => p.date >= today)
            .sort((a, b) => a.date - b.date);

        if (!futurePoints.length) {
            if (runwayDays > 0) {
                const approx = new Date(today);
                approx.setDate(approx.getDate() + runwayDays);
                return approx.toISOString();
            }
            return forecastData?.generatedAt || null;
        }

        const breakPoint = futurePoints.find((p) => p.balance <= 0);
        return (breakPoint || futurePoints[0]).date.toISOString();
    }, [forecastData, normalizedForecastPoints, runway.runwayDate, runwayData, runwayDays]);

    const safeToSpendToday = useMemo(() => {
        if (!normalizedForecastPoints.length) {
            if (!forecastData) return 0;
            const period = (forecastData.period || "monthly").toLowerCase();
            const days = period === "weekly" ? 7 : period === "yearly" ? 365 : 30;
            const income = Number(summary.totalIncome ?? forecastData.incomePrediction ?? 0);
            const expenses = Number(summary.totalExpenses ?? forecastData.expensePrediction ?? 0);
            return Math.max(0, Math.round((income - expenses) / days));
        }
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const futurePoints = normalizedForecastPoints
            .filter((p) => p.date >= today)
            .sort((a, b) => a.date - b.date);

        if (!futurePoints.length) return 0;
        const minPoint = futurePoints.reduce((min, p) => (p.balance < min.balance ? p : min), futurePoints[0]);
        if (minPoint.balance <= 0) return 0;

        const daysUntilMin = Math.max(1, Math.round((minPoint.date.getTime() - futurePoints[0].date.getTime()) / (24 * 60 * 60 * 1000)));
        return Math.max(0, Math.round(minPoint.balance / daysUntilMin));
    }, [normalizedForecastPoints, forecastData, summary]);

    const toneClass = status.tone === "good" ? "text-emerald-500" : status.tone === "warning" ? "text-amber-500" : status.tone === "bad" ? "text-rose-500" : "text-slate-600";

    return (
        <motion.div
            whileHover={{ y: -5 }}
            transition={{ duration: 0.3 }}
            className="relative rounded-2xl overflow-hidden hover:shadow-2xl transition-all duration-300 bg-white border border-slate-100 shadow-xl"
        >
            <Card className="relative z-10 bg-transparent shadow-none border-0">
                <CardContent className="flex flex-col items-stretch justify-between gap-4 px-6 py-3 md:flex-row md:items-center md:gap-10">
                    <div className="flex flex-wrap items-center gap-6 md:gap-12">
                        <KPIItem label="Cashflow Status" value={status.label} valueClass={toneClass} />
                        <KPIItem label="Cushion Days" value={runwayDays || "--"} suffix={runwayDays ? "Days" : ""} />
                        <KPIItem label="Next Break Point" value={formatShortDate(nextBreakPointDate || runway.runwayDate || forecastData?.generatedAt)} />
                        <KPIItem label="Safe to Spend Today" value={formatCurrency(financialHealthData?.safeToSpendToday || financialHealthData?.safeToSpend || 0)} />
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
};

const KPIItem = ({ label, value, valueClass = "text-slate-900", suffix }) => (
    <div className="flex flex-col justify-center">
        <div className="text-[18.5px] font-black text-slate-900 tracking-tight mb-2 leading-none">{label}</div>
        <div className={`mt-1 flex items-baseline gap-1.5 text-[27px] font-black tracking-tight leading-none ${valueClass}`}>
            {value}
            {suffix && <span className="text-sm font-bold text-slate-800 tracking-tight">{suffix}</span>}
        </div>
    </div>
);

export default CashFlowKPIStrip;
