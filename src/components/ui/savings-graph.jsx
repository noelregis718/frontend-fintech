import React, { useMemo, useRef, useEffect } from 'react';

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
  // Default data if none provided
  const chartData = useMemo(() => {
    if (data && Array.isArray(data)) return data;
    return [30, 55, 45, 75, 60, 85, 70];
  }, [data]);

  const linePathRef = useRef(null);
  const areaPathRef = useRef(null);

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

  return (
    <div className="w-full h-full flex items-center justify-center">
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
    </div>
  );
}

