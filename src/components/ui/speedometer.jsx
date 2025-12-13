import React from 'react';
import { motion } from 'framer-motion';

/**
 * Speedometer component for displaying budget usage
 * @param {number} value - Current spent amount
 * @param {number} maxValue - Total budget
 * @param {number} [size=200] - Size of the speedometer
 * @param {number} [strokeWidth=20] - Width of the stroke
 * @param {boolean} [showLabels=true] - Whether to show labels
 * @param {string} [budgetLabel="Budget"] - Label for budget
 * @param {string} [spentLabel="Spent"] - Label for spent amount
 */
export function Speedometer({
  value = 0,
  maxValue = 0,
  size = 200,
  strokeWidth = 20,
  showLabels = true,
  budgetLabel = "Budget",
  spentLabel = "Spent"
}) {
  const percentage = maxValue > 0 ? Math.min((value / maxValue) * 100, 100) : 0;
  const overBudget = value > maxValue;
  const overBudgetAmount = overBudget ? value - maxValue : 0;
  
  // Speedometer goes from -135deg to 135deg (270 degrees total)
  const startAngle = -135;
  const endAngle = 135;
  const angleRange = endAngle - startAngle;
  const currentAngle = startAngle + (percentage / 100) * angleRange;
  
  const radius = (size - strokeWidth) / 2;
  const centerX = size / 2;
  const centerY = size / 2;
  
  // Calculate arc path
  const getArcPath = (start, end, radius) => {
    const startRad = (start * Math.PI) / 180;
    const endRad = (end * Math.PI) / 180;
    const x1 = centerX + radius * Math.cos(startRad);
    const y1 = centerY + radius * Math.sin(startRad);
    const x2 = centerX + radius * Math.cos(endRad);
    const y2 = centerY + radius * Math.sin(endRad);
    const largeArc = end - start > 180 ? 1 : 0;
    return `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}`;
  };
  
  // Get color based on percentage
  const getColor = () => {
    if (percentage >= 100) return '#EF4444'; // Red
    if (percentage >= 80) return '#F59E0B'; // Amber
    return '#10B981'; // Green
  };
  
  const color = getColor();
  const circumference = Math.PI * radius * (angleRange / 180);
  const strokeDashoffset = circumference * (1 - percentage / 100);
  
  return (
    <div className="relative flex flex-col items-center">
      {/* Labels above speedometer */}
      {showLabels && (
        <div className="w-full flex justify-between items-center mb-2 px-2">
          <div className="flex flex-col">
            <span className="text-xs text-gray-500">{budgetLabel}</span>
            <span className="text-sm font-semibold text-gray-900">
              ${maxValue.toFixed(2)}
            </span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-xs text-gray-500">{spentLabel}</span>
            <span 
              className="text-sm font-semibold"
              style={{ color: color }}
            >
              ${value.toFixed(2)}
            </span>
            {overBudget && (
              <span className="text-xs font-medium text-red-600 mt-0.5">
                Over: ${overBudgetAmount.toFixed(2)}
              </span>
            )}
          </div>
        </div>
      )}
      
      {/* Speedometer SVG */}
      <svg width={size} height={size * 0.7} viewBox={`0 0 ${size} ${size * 0.7}`} className="overflow-visible">
        {/* Background arc */}
        <path
          d={getArcPath(startAngle, endAngle, radius)}
          fill="none"
          stroke="#E5E7EB"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        
        {/* Progress arc */}
        <motion.path
          d={getArcPath(startAngle, endAngle, radius)}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.5, ease: "easeOut" }}
        />
        
        {/* Needle */}
        <motion.g
          initial={{ rotate: startAngle }}
          animate={{ rotate: currentAngle }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          style={{ transformOrigin: `${centerX}px ${centerY}px` }}
        >
          <line
            x1={centerX}
            y1={centerY}
            x2={centerX + radius * 0.7 * Math.cos((currentAngle * Math.PI) / 180)}
            y2={centerY + radius * 0.7 * Math.sin((currentAngle * Math.PI) / 180)}
            stroke={color}
            strokeWidth={3}
            strokeLinecap="round"
          />
          <circle
            cx={centerX}
            cy={centerY}
            r={6}
            fill={color}
          />
        </motion.g>
        
        {/* Percentage text in center */}
        <text
          x={centerX}
          y={centerY + 10}
          textAnchor="middle"
          className="text-2xl font-bold"
          fill={color}
        >
          {percentage.toFixed(0)}%
        </text>
      </svg>
    </div>
  );
}

