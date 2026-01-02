import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ArrowUp, ArrowDown } from 'lucide-react';

// A small utility function to generate random numbers in a range
const getRandom = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// A function to generate a smooth SVG path from data points
// Y-axis is inverted: higher values at top (y=0), lower values at bottom (y=height)
const generateSmoothPath = (points, width, height) => {
    if (!points || points.length < 2) {
        return `M 0 ${height}`;
    }

    const xStep = width / (points.length - 1);
    const pathData = points.map((point, i) => {
        const x = i * xStep;
        // Inverted Y: higher values (100%) at top (y=0), lower values (0%) at bottom (y=height)
        // Scale point to height, with a small padding from top/bottom
        const y = (height * 0.1) + (height * 0.8) * (1 - point / 100);
        return [x, y];
    });

    let path = `M ${pathData[0][0]} ${pathData[0][1]}`;

    for (let i = 0; i < pathData.length - 1; i++) {
        const x1 = pathData[i][0];
        const y1 = pathData[i][1];
        const x2 = pathData[i + 1][0];
        const y2 = pathData[i + 1][1];
        const midX = (x1 + x2) / 2;
        path += ` C ${midX},${y1} ${midX},${y2} ${x2},${y2}`;
    }

    return path;
};

// The main Stats Widget Component, adapted for Predictive Velocity
export const StatsWidget = ({ chartData, amount, change, showFullWidget = false }) => {
    const [stats, setStats] = useState({
        amount: amount || 0,
        change: change || 0,
        chartData: chartData || [30, 55, 45, 75, 60, 85, 70],
    });
    const linePathRef = useRef(null);
    const areaPathRef = useRef(null);

    // Update stats when props change
    useEffect(() => {
        setStats(prev => ({
            amount: amount !== undefined ? amount : prev.amount,
            change: change !== undefined ? change : prev.change,
            chartData: chartData || prev.chartData,
        }));
    }, [chartData, amount, change]);

    // SVG viewbox dimensions
    const svgWidth = 150;
    const svgHeight = 60;

    // Normalize chart data to 0-100 range for the path generation
    // Chart data is expected to be in 0-15k range (thousands)
    const normalizedChartData = useMemo(() => {
        if (!stats.chartData || stats.chartData.length === 0) return [30, 55, 45, 75, 60, 85, 70];
        // Normalize to 0-100 range based on 15k max
        const maxValue = 15; // Maximum is 15k
        return stats.chartData.map(val => {
            // Convert from 0-15k range to 0-100 percentage
            return (val / maxValue) * 100;
        });
    }, [stats.chartData]);

    // Generate the SVG path for the line, memoized for performance
    const linePath = useMemo(() => generateSmoothPath(normalizedChartData, svgWidth, svgHeight), [normalizedChartData]);

    // Generate the SVG path for the gradient area
    const areaPath = useMemo(() => {
        if (!linePath.startsWith("M")) return "";
        return `${linePath} L ${svgWidth} ${svgHeight} L 0 ${svgHeight} Z`;
    }, [linePath]);

    // Animate the line graph on change
    useEffect(() => {
        const path = linePathRef.current;
        const area = areaPathRef.current;

        if (path && area) {
            const length = path.getTotalLength();
            // --- Animate Line ---
            path.style.transition = 'none';
            path.style.strokeDasharray = length + ' ' + length;
            path.style.strokeDashoffset = length;

            // --- Animate Area ---
            area.style.transition = 'none';
            area.style.opacity = '0';

            // Trigger reflow to apply initial styles before transition
            path.getBoundingClientRect();

            // --- Start Transitions ---
            path.style.transition = 'stroke-dashoffset 0.8s ease-in-out, stroke 0.5s ease';
            path.style.strokeDashoffset = '0';

            area.style.transition = 'opacity 0.8s ease-in-out 0.2s, fill 0.5s ease'; // Delay start
            area.style.opacity = '1';
        }
    }, [linePath]); // Re-run animation when the path data changes

    const isPositiveChange = stats.change >= 0;
    const changeColorClass = isPositiveChange ? 'text-green-600' : 'text-orange-600';
    // Use purple color for bills chart to match the design
    const graphStrokeColor = '#8B5CF6';
    const gradientId = 'areaGradientPurple';

    // If showFullWidget is true, show the full widget with text
    if (showFullWidget) {
        return (
            <div className="w-full max-w-md bg-card text-card-foreground rounded-3xl shadow-lg p-6 border">
                <div className="flex justify-between items-center">
                    <div className="flex flex-col w-1/2">
                        <div className="flex items-center text-muted-foreground text-md">
                            <span>This Week</span>
                            <span className={`ml-2 flex items-center font-semibold ${changeColorClass}`}>
                                {Math.abs(stats.change)}%
                                {isPositiveChange ? <ArrowUp size={16} className="ml-1" /> : <ArrowDown size={16} className="ml-1" />}
                            </span>
                        </div>
                        <p className="text-4xl font-bold text-foreground mt-2">
                            ${stats.amount}
                        </p>
                    </div>
                    <div className="w-1/2 h-16">
                        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-full" preserveAspectRatio="none">
                            <defs>
                                <linearGradient id="areaGradientPurple" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.4}/>
                                    <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <path
                                ref={areaPathRef}
                                d={areaPath}
                                fill={`url(#${gradientId})`}
                            />
                            <path
                                ref={linePathRef}
                                d={linePath}
                                fill="none"
                                stroke={graphStrokeColor}
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    </div>
                </div>
            </div>
        );
    }

    // Otherwise, show just the chart (for Predictive Velocity)
    // Calculate Y-axis values - descending order (15k at top, 0k at bottom)
    const yAxisLabels = [15, 10, 5, 0]; // In thousands, descending
    
    return (
        <div className="w-full h-full relative">
            {/* Y-axis labels - descending order */}
            <div className="absolute left-0 top-0 bottom-0 flex flex-col justify-between text-[10px] text-gray-500 pr-2" style={{ width: '30px' }}>
                {yAxisLabels.map((label, index) => (
                    <span key={index} className="text-right">${label}k</span>
                ))}
            </div>
            {/* Chart with left margin for Y-axis */}
            <div className="ml-8 h-full">
                <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-full" preserveAspectRatio="none">
                    <defs>
                        {/* Purple gradient for bills chart */}
                        <linearGradient id="areaGradientPurple" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.4}/>
                            <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0}/>
                        </linearGradient>
                    </defs>
                    <path
                        ref={areaPathRef}
                        d={areaPath}
                        fill={`url(#${gradientId})`}
                    />
                    <path
                        ref={linePathRef}
                        d={linePath}
                        fill="none"
                        stroke={graphStrokeColor}
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </svg>
            </div>
        </div>
    );
};

