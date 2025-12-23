import React, { useMemo, useRef, useEffect, useState } from 'react';

// Generate a smooth SVG path from data points
const generateSmoothPath = (points, width, height) => {
  if (!points || points.length < 2) {
    return `M 0 ${height}`;
  }

  const xStep = width / (points.length - 1);
  const pathData = points.map((point, i) => {
    const x = i * xStep;
    // Scale point to height, with a small padding from top/bottom
    const y = height - (point / 100) * (height * 0.8) - (height * 0.1);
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

export function SavingsGraph({ data = null, width = 120, height = 40 }) {
  // Use ONLY real data passed in; if none, treat as empty (no synthetic fallback).
  const rawData = useMemo(() => {
    if (data && Array.isArray(data) && data.length) return data;
    return [];
  }, [data]);

  // Normalize raw values to 0–100 for drawing
  const chartData = useMemo(() => {
    if (!rawData.length) return [];
    const max = Math.max(...rawData);
    if (!Number.isFinite(max) || max <= 0) {
      return rawData.map(() => 0);
    }
    return rawData.map((v) => (v / max) * 100);
  }, [rawData]);

  const linePathRef = useRef(null);
  const areaPathRef = useRef(null);
  const [isHovered, setIsHovered] = useState(false);

  // Generate the SVG path for the line
  const linePath = useMemo(() => generateSmoothPath(chartData, width, height), [chartData, width, height]);

  // Generate the SVG path for the gradient area
  const areaPath = useMemo(() => {
    if (!linePath.startsWith("M")) return "";
    return `${linePath} L ${width} ${height} L 0 ${height} Z`;
  }, [linePath, width, height]);

  // Animate the line graph on mount/change
  useEffect(() => {
    const path = linePathRef.current;
    const area = areaPathRef.current;

    if (path && area) {
      const length = path.getTotalLength();
      // Animate Line
      path.style.transition = 'none';
      path.style.strokeDasharray = length + ' ' + length;
      path.style.strokeDashoffset = length;

      // Animate Area
      area.style.transition = 'none';
      area.style.opacity = '0';

      // Trigger reflow
      path.getBoundingClientRect();

      // Start Transitions
      path.style.transition = 'stroke-dashoffset 0.8s ease-in-out';
      path.style.strokeDashoffset = '0';

      area.style.transition = 'opacity 0.8s ease-in-out 0.2s';
      area.style.opacity = '1';
    }
  }, [linePath]);

  const hoverLabel = useMemo(() => {
    if (!rawData || !rawData.length) return "";
    const nonZero = rawData.some((v) => Number(v) > 0);
    if (!nonZero) return "";
    return rawData
      .map((v) => {
        const num = Number(v) || 0;
        return `$${num.toLocaleString()}`;
      })
      .join(" • ");
  }, [rawData]);

  return (
    <div
      className="w-full h-full flex items-center justify-center relative"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full" preserveAspectRatio="none">
        <defs>
          <linearGradient id="savingsAreaGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#a855f7" stopOpacity={0.4} />
            <stop offset="100%" stopColor="#a855f7" stopOpacity={0} />
          </linearGradient>
        </defs>
        <path
          ref={areaPathRef}
          d={areaPath}
          fill="url(#savingsAreaGradient)"
        />
        <path
          ref={linePathRef}
          d={linePath}
          fill="none"
          stroke="#a855f7"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {isHovered && hoverLabel && (
        <div className="absolute top-0 left-1/2 -translate-x-1/2 mt-0.5 max-w-[180px] rounded-md border border-slate-200 bg-white/95 px-2 py-1 text-[10px] text-slate-700 shadow-sm pointer-events-none">
          <span className="font-semibold">Savings:</span>{" "}
          <span>{hoverLabel}</span>
        </div>
      )}
    </div>
  );
}

