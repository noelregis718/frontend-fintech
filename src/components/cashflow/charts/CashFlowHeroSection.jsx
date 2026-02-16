import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Card, CardHeader, CardTitle, CardContent } from '../../ui/card';
import ModernDropdown from '../../ui/modern-dropdown';
import { Loader2 } from 'lucide-react';
import CashFlowBalanceChart from './CashFlowBalanceChart';
import CashFlowRSIChart from './CashFlowRSIChart';
import { processChartData, colorUtils } from './chartUtils';

const CashFlowHeroSection = ({ forecastData, forecastPeriod, setForecastPeriod, loading, graphLoading }) => {
    const chartData = useMemo(() => processChartData(forecastData), [forecastData]);

    const chartStats = useMemo(() => {
        const base = chartData.filter((d) => !d.isCross);
        const maxAbsNet = Math.max(1, ...base.map((d) => Math.abs(Number(d.net || 0))));
        const maxPosBal = Math.max(1, ...base.map((d) => Math.max(Number(d.balance || 0), 0)));
        const maxNegBalAbs = Math.max(1, ...base.map((d) => Math.abs(Math.min(Number(d.balance || 0), 0))));
        return { maxAbsNet, maxPosBal, maxNegBalAbs };
    }, [chartData]);

    const barChartData = useMemo(() => {
        return chartData.map((d) => {
            // Use d.net directly as the movement for the period (Income - Expense)
            return { ...d, balanceDelta: d.net };
        });
    }, [chartData]);

    const gradientStops = useMemo(() => {
        const n = chartData.length;
        const denom = Math.max(1, n - 1);
        const stops = { posLine: [], negLine: [], posFill: [], negFill: [] };

        chartData.forEach((d, i) => {
            const offset = `${(i / denom) * 100}%`;
            const posIntensity = colorUtils.clamp01(Math.max(0, d.balance) / chartStats.maxPosBal);
            const negIntensity = colorUtils.clamp01(Math.abs(Math.min(0, d.balance)) / chartStats.maxNegBalAbs);

            stops.posLine.push({ offset, color: colorUtils.getProfitColor(posIntensity), opacity: 1 });
            stops.negLine.push({ offset, color: colorUtils.getLossColor(negIntensity), opacity: 1 });
            stops.posFill.push({ offset, color: colorUtils.getProfitColor(posIntensity), opacity: 0.2 + 0.4 * posIntensity });
            stops.negFill.push({ offset, color: colorUtils.getLossColor(negIntensity), opacity: 0.2 + 0.4 * negIntensity });

            // Combined line color for a single continuous path
            const combinedColor = d.balance >= 0 ? colorUtils.getProfitColor(posIntensity) : colorUtils.getLossColor(negIntensity);
            stops.combinedLine = stops.combinedLine || [];
            stops.combinedLine.push({ offset, color: combinedColor, opacity: 1 });
        });
        return stops;
    }, [chartData, chartStats]);

    const dropdownOptions = [
        { value: 'daily', label: 'Daily' },
        { value: 'weekly', label: 'Weekly' },
        { value: 'monthly', label: 'Monthly' },
        { value: 'yearly', label: 'Yearly' }
    ];

    return (
        <motion.div
            whileHover={{ y: -5 }}
            transition={{ duration: 0.3 }}
            className="relative rounded-2xl overflow-hidden flex flex-col min-h-[520px] hover:shadow-2xl transition-all duration-300 bg-white border border-slate-100 shadow-xl"
        >
            <Card className="relative z-10 bg-transparent border-0 shadow-none rounded-2xl flex flex-col min-h-[520px]">
                <CardHeader className="pb-2 px-6 pt-6">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-[18.5px] font-black text-slate-900 tracking-tight">Cash Flow Forecast</CardTitle>
                        <div className="w-64">
                            <ModernDropdown value={forecastPeriod} onChange={setForecastPeriod} options={dropdownOptions} />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="pt-6 px-4 pb-4 flex-1 relative">
                    {(loading || graphLoading) && (
                        <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/30 backdrop-blur-[2px] rounded-b-[24px]">
                            <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
                        </div>
                    )}
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }} className="h-full min-h-[420px]">
                        <CashFlowBalanceChart chartData={chartData} chartStats={chartStats} gradientStops={gradientStops} />
                        <CashFlowRSIChart barChartData={barChartData} />
                    </motion.div>
                </CardContent>
            </Card>
        </motion.div>
    );
};

export default CashFlowHeroSection;
