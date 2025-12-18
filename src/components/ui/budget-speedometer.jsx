"use client";

import { motion, useReducedMotion } from "framer-motion";

/**
 * Budget Speedometer component - adapted from animated dashboard card
 * @param {number} budgetValue - Total budget amount
 * @param {number} spentValue - Total spent amount
 * @param {string} [borderColor="border-border/30"] - Border color class
 * @param {string} [backgroundColor="bg-muted/20"] - Background color class
 * @param {number} [outerDotsCount=48] - Number of outer dots
 * @param {number} [innerDotsCount=36] - Number of inner dots
 * @param {boolean} [enableAnimations=true] - Enable animations
 */
export function BudgetSpeedometer({
  budgetValue = 0,
  spentValue = 0,
  borderColor = "border-border/30",
  backgroundColor = "bg-muted/20",
  outerDotsCount = 48,
  innerDotsCount = 36,
  enableAnimations = true,
}) {
  const shouldReduceMotion = useReducedMotion();
  const shouldAnimate = enableAnimations && !shouldReduceMotion;

  // Calculate percentage
  const percentage = budgetValue > 0 ? Math.min((spentValue / budgetValue) * 100, 100) : 0;
  const overBudget = spentValue > budgetValue;
  const overBudgetAmount = overBudget ? spentValue - budgetValue : 0;

  // Generate circular dots positions
  const generateDots = (count, radius, centerX, centerY) => {
    const dots = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * 2 * Math.PI;
      const x = Math.round((centerX + radius * Math.cos(angle)) * 1000) / 1000;
      const y = Math.round((centerY + radius * Math.sin(angle)) * 1000) / 1000;
      dots.push({ x, y, angle, delay: i * 0.02 });
    }
    return dots;
  };

  const outerDots = generateDots(outerDotsCount, 185, 203, 200);
  const innerDots = generateDots(innerDotsCount, 155, 203, 200);

  // Animation variants
  const containerVariants = {
    hidden: {
      opacity: 0,
      y: 20,
      scale: 0.95
    },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        type: "spring",
        stiffness: 300,
        damping: 30,
        staggerChildren: 0.08,
        delayChildren: 0.1,
      }
    }
  };

  const dotVariants = {
    hidden: {
      opacity: 0,
      scale: 0,
    },
    visible: {
      opacity: 0.6,
      scale: 1,
      transition: {
        duration: 0.5,
        ease: "easeOut",
      }
    }
  };

  // Get color based on percentage
  const getSpentColor = () => {
    if (percentage >= 100) return '#EF4444'; // Red
    if (percentage >= 80) return '#F59E0B'; // Amber
    return '#10B981'; // Green
  };

  const spentColor = getSpentColor();

  return (
    <motion.div
      className="w-full"
      initial={shouldAnimate ? "hidden" : "visible"}
      animate="visible"
      variants={shouldAnimate ? containerVariants : {}}
    >
      <motion.div
        className={`${backgroundColor} ${borderColor} border rounded-xl overflow-hidden shadow-lg`}
      >
        {/* Middle Section - Dots */}
        <div className="relative pl-4 pr-8 pb-4 pt-8 overflow-hidden">
          {/* Blur backgrounds */}
          <div className={`absolute inset-0 ${backgroundColor} backdrop-blur-[2px] rounded-lg`} />

          {/* Dots Container - Smaller size */}
          <div className="relative w-[16rem] h-[16rem] mx-auto">
            <svg className="w-full h-full" viewBox="0 0 448 448">
              {/* Outer dots */}
              {outerDots.map((dot, index) => (
                <motion.circle
                  key={`outer-${index}`}
                  cx={dot.x}
                  cy={dot.y}
                  r="8"
                  fill="currentColor"
                  style={{ color: '#5A8CEF' }}
                  variants={shouldAnimate ? dotVariants : {}}
                  initial="hidden"
                  animate="visible"
                />
              ))}

              {/* Inner dots */}
              {innerDots.map((dot, index) => (
                <motion.circle
                  key={`inner-${index}`}
                  cx={dot.x}
                  cy={dot.y}
                  r="8"
                  fill="currentColor"
                  style={{ color: '#4B7A63' }}
                  variants={shouldAnimate ? dotVariants : {}}
                  initial="hidden"
                  animate="visible"
                />
              ))}
            </svg>

            {/* Center Text Overlay */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none -mt-20 -ml-10">
              <div className="text-center" style={{ zIndex: 20 }}>
                <motion.div 
                  className="text-lg font-medium text-foreground mb-1"
                  initial={shouldAnimate ? { opacity: 0, y: -10, scale: 0.95 } : {}}
                  animate={shouldAnimate ? { opacity: 1, y: 0, scale: 1 } : {}}
                  transition={{ 
                    delay: 0.3,
                    type: "spring",
                    stiffness: 400,
                    damping: 25,
                    mass: 0.6
                  }}
                >
                  TOTAL
                </motion.div>
                <motion.div 
                  className="text-4xl font-bold text-foreground"
                  initial={shouldAnimate ? { opacity: 0, y: 20, scale: 0.8, filter: "blur(4px)" } : {}}
                  animate={shouldAnimate ? { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" } : {}}
                  transition={{ 
                    delay: 0.5,
                    type: "spring",
                    stiffness: 300,
                    damping: 28,
                    mass: 0.8
                  }}
                >
                  ${budgetValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </motion.div>
              </div>
            </div>
          </div>

          {/* Gradient fade overlay for bottom half */}
          <div
            className="absolute -inset-4 pointer-events-none rounded-xl"
            style={{
              background: 'linear-gradient(to bottom, transparent 0%, transparent 35%, rgb(from var(--card) r g b / 0.8) 45%, rgb(from var(--card) r g b / 0.9) 55%, rgb(from var(--card) r g b / 1) 65%)',
              zIndex: 5
            }}
          />

          {/* Bottom Section - Budget and Spent */}
          <div className="absolute bottom-0 left-0 right-0 px-6 pb-2 pt-4" style={{ zIndex: 10 }}>
            <div className="flex items-start justify-between mb-4">
              {/* Budget Section */}
              <div className="flex flex-col items-center gap-2">
                <div className="flex items-center gap-2">
                  <motion.div
                    className="w-0.5 h-4 rounded-full"
                    style={{ backgroundColor: '#5A8CEF' }}
                    initial={shouldAnimate ? { opacity: 0, scaleY: 0 } : {}}
                    animate={shouldAnimate ? { opacity: 1, scaleY: 1 } : {}}
                    transition={{ delay: 0.4, type: "spring" }}
                  />
                  <motion.div
                    className="text-sm font-medium text-muted-foreground"
                    initial={shouldAnimate ? { opacity: 0, y: 20 } : {}}
                    animate={shouldAnimate ? { opacity: 1, y: 0 } : {}}
                    transition={{ delay: 0.5 }}
                  >
                  Budget
                  </motion.div>
                </div>
                <div className="flex flex-col">
                  <motion.div
                    className="text-xl font-bold text-foreground text-left"
                    initial={shouldAnimate ? { opacity: 0, y: -10 } : {}}
                    animate={shouldAnimate ? { opacity: 1, y: 0 } : {}}
                    transition={{ delay: 0.6 }}
                  >
                    ${budgetValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </motion.div>
                </div>
              </div>

              {/* Spent Section */}
              <div className="flex flex-col items-center gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <motion.div
                    className="w-0.5 h-4 rounded-full"
                    style={{ backgroundColor: spentColor }}
                    initial={shouldAnimate ? { opacity: 0, scaleY: 0 } : {}}
                    animate={shouldAnimate ? { opacity: 1, scaleY: 1 } : {}}
                    transition={{ delay: 0.8, type: "spring" }}
                  />
                  <motion.div
                    className="text-sm font-medium text-muted-foreground"
                    initial={shouldAnimate ? { opacity: 0, y: 20 } : {}}
                    animate={shouldAnimate ? { opacity: 1, y: 0 } : {}}
                    transition={{ delay: 0.9 }}
                  >
                    Spent
                  </motion.div>
                </div>
                <div className="flex flex-col">
                  <motion.div
                    className="text-xl font-bold text-left"
                    style={{ color: spentColor }}
                    initial={shouldAnimate ? { opacity: 0, y: -10 } : {}}
                    animate={shouldAnimate ? { opacity: 1, y: 0 } : {}}
                    transition={{ delay: 1.0 }}
                  >
                    ${spentValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </motion.div>
                  {overBudget && (
                    <motion.div
                      className="text-xs font-medium text-left text-red-600"
                      initial={shouldAnimate ? { opacity: 0, y: -10 } : {}}
                      animate={shouldAnimate ? { opacity: 1, y: 0 } : {}}
                      transition={{ delay: 1.1 }}
                    >
                      Over: ${overBudgetAmount.toFixed(2)}
                    </motion.div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

