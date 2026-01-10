import React, { useMemo } from 'react';
import { Group } from '@visx/group';
import { Treemap, hierarchy, treemapSquarify } from '@visx/hierarchy';
import { scaleLinear } from '@visx/scale';
import { withTooltip, TooltipWithBounds, defaultStyles } from '@visx/tooltip';
import { localPoint } from '@visx/event';

const color1 = '#dc2626'; // Red-600
const color2 = '#16a34a'; // Green-600
const background = 'transparent';

const tooltipStyles = {
    ...defaultStyles,
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    color: 'white',
    padding: '8px 12px',
    borderRadius: '8px',
    fontSize: '12px',
    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
};

const TreemapChart = withTooltip(
    ({
        width,
        height,
        data,
        totalSpending,
        margin = { top: 0, left: 0, right: 0, bottom: 0 },
        tooltipOpen,
        tooltipLeft,
        tooltipTop,
        tooltipData,
        showTooltip,
        hideTooltip,
    }) => {
        const xMax = width - margin.left - margin.right;
        const yMax = height - margin.top - margin.bottom;

        const root = useMemo(() => {
            if (!data) return null;
            return hierarchy(data)
                .sum((d) => d.value || 0)
                .sort((a, b) => (b.value || 0) - (a.value || 0));
        }, [data]);

        const colorScale = useMemo(() => {
            if (!root) return null;
            const values = root.descendants().filter(d => d.depth === 2).map(d => d.value);
            return scaleLinear({
                domain: [Math.min(...values), Math.max(...values)],
                range: [color2, color1],
            });
        }, [root]);

        if (width < 10) return null;

        return (
            <div style={{ position: 'relative' }}>
                <svg width={width} height={height}>
                    <rect width={width} height={height} rx={14} fill={background} />
                    <Treemap
                        top={margin.top}
                        root={root}
                        size={[xMax, yMax]}
                        tile={treemapSquarify}
                        round
                    >
                        {(treemap) => (
                            <Group>
                                {treemap.descendants().map((node, i) => {
                                    const nodeWidth = node.x1 - node.x0;
                                    const nodeHeight = node.y1 - node.y0;

                                    if (node.depth === 1) {
                                        return (
                                            <Group key={`node-${i}`} top={node.y0 + margin.top} left={node.x0 + margin.left}>
                                                {/* TradingView Sector Style Header Bar - Dark Slate */}
                                                <rect
                                                    width={nodeWidth}
                                                    height={Math.min(nodeHeight, 22)}
                                                    fill="#0f172a"
                                                    stroke="#0f172a"
                                                    strokeWidth={1}
                                                />
                                                <text
                                                    x={8}
                                                    y={15}
                                                    fontSize={9}
                                                    fontWeight={900}
                                                    fill="#94a3b8" // Slate-400 for sub-headers
                                                    style={{ pointerEvents: 'none', textTransform: 'uppercase', letterSpacing: '0.1em' }}
                                                >
                                                    {nodeWidth > 40 ? node.data.name : ''}
                                                </text>
                                                {/* Main Sector Outline - Solid thick border for categories */}
                                                <rect
                                                    width={nodeWidth}
                                                    height={nodeHeight}
                                                    stroke="#020617" // Deep Slate-950
                                                    strokeWidth={3}
                                                    fill="transparent"
                                                    className="pointer-events-none"
                                                />
                                            </Group>
                                        );
                                    }

                                    if (node.depth === 2) {
                                        const padding = 1.5;
                                        const rectWidth = Math.max(0, nodeWidth - padding * 2);
                                        const rectHeight = Math.max(0, nodeHeight - padding * 2);

                                        return (
                                            <Group
                                                key={`node-${i}`}
                                                top={node.y0 + margin.top + padding}
                                                left={node.x0 + margin.left + padding}
                                                onMouseMove={(event) => {
                                                    const coords = localPoint(event.target.ownerSVGElement, event);
                                                    showTooltip({
                                                        tooltipData: node.data,
                                                        tooltipTop: coords.y,
                                                        tooltipLeft: coords.x,
                                                    });
                                                }}
                                                onMouseLeave={() => hideTooltip()}
                                                style={{ cursor: 'pointer' }}
                                            >
                                                <rect
                                                    width={rectWidth}
                                                    height={rectHeight}
                                                    stroke="rgba(0,0,0,0.4)"
                                                    strokeWidth={1}
                                                    fill={colorScale(node.value || 0)}
                                                    className="transition-opacity hover:opacity-90"
                                                />
                                                {rectWidth > 30 && rectHeight > 25 && (
                                                    <foreignObject width={rectWidth} height={rectHeight}>
                                                        <div className="flex flex-col items-center justify-center h-full p-2 text-center pointer-events-none overflow-hidden">
                                                            {/* MERCHANT NAME - BIG AND BOLD */}
                                                            <span className={`text-white font-black leading-tight break-all uppercase drop-shadow-sm ${rectWidth > 150 ? 'text-xl' : rectWidth > 100 ? 'text-lg' : 'text-xs'
                                                                }`}>
                                                                {node.data.name}
                                                            </span>

                                                            {/* PERCENTAGE SHARE - THE "TRADING VIEW" LOOK */}
                                                            <span className={`text-white/90 font-bold mt-1 ${rectWidth > 100 ? 'text-sm' : 'text-[10px]'
                                                                }`}>
                                                                {((node.value / totalSpending) * 100).toFixed(2)}%
                                                            </span>

                                                            {/* PRICE - SMALLER BUT VISIBLE */}
                                                            {rectHeight > 60 && (
                                                                <span className="text-white/60 font-medium text-[9px] mt-0.5">
                                                                    ${Math.round(node.value).toLocaleString()}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </foreignObject>
                                                )}
                                            </Group>
                                        );
                                    }

                                    return null;
                                })}
                            </Group>
                        )}
                    </Treemap>
                </svg>

                {tooltipOpen && tooltipData && (
                    <TooltipWithBounds top={tooltipTop} left={tooltipLeft} style={tooltipStyles}>
                        <div className="space-y-1">
                            <div className="font-black text-white text-sm uppercase tracking-wider">{tooltipData.name}</div>
                            <div className="text-white/60 text-xs font-bold uppercase">{tooltipData.category}</div>
                            <div className="h-[1px] bg-white/10 my-1" />
                            <div className="flex items-baseline gap-2">
                                <span className="text-white font-black text-lg">${Math.round(tooltipData.value).toLocaleString()}</span>
                                <span className="text-white/50 text-[10px] font-bold">({((tooltipData.value / totalSpending) * 100).toFixed(1)}% of Total)</span>
                            </div>
                        </div>
                    </TooltipWithBounds>
                )}
            </div>
        );
    }
);

export { TreemapChart };
