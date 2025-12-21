import { cn } from "../../lib/utils"

export function AnimatedCircularProgressBar({
  max = 100,
  min = 0,
  value = 0,
  gaugePrimaryColor,
  gaugeSecondaryColor,
  className,
}) {
  // Calculate circle size from className or default to 100px
  const getCircleSize = () => {
    if (className?.includes('!w-12') || className?.includes('w-12')) return { size: '48px', num: 48 };
    if (className?.includes('!w-14') || className?.includes('w-14')) return { size: '56px', num: 56 };
    if (className?.includes('!w-16') || className?.includes('w-16')) return { size: '64px', num: 64 };
    if (className?.includes('!w-20') || className?.includes('w-20')) return { size: '80px', num: 80 };
    if (className?.includes('!w-24') || className?.includes('w-24')) return { size: '96px', num: 96 };
    if (className?.includes('!w-32') || className?.includes('w-32')) return { size: '128px', num: 128 };
    return { size: '100px', num: 100 };
  };

  const { size: circleSize, num: circleSizeNum } = getCircleSize();
  const radius = circleSizeNum * 0.45;
  const circumference = 2 * Math.PI * radius;
  const percentPx = circumference / 100;
  const currentPercent = ((value - min) / (max - min)) * 100;
  
  // Adjust stroke width and text size based on circle size
  const strokeWidth = circleSizeNum <= 48 ? "5" : circleSizeNum <= 60 ? "6" : circleSizeNum <= 80 ? "7" : circleSizeNum <= 96 ? "8" : "10";
  const textSize = circleSizeNum <= 48 ? "text-[10px]" : circleSizeNum <= 60 ? "text-[11px]" : circleSizeNum <= 80 ? "text-xs" : circleSizeNum <= 96 ? "text-sm" : "text-2xl";

  return (
    <div
      className={cn("relative size-40 text-2xl font-semibold", className, textSize)}
      style={
        {
          "--circle-size": circleSize,
          "--circumference": circumference,
          "--percent-to-px": `${percentPx}px`,
          "--gap-percent": "5",
          "--offset-factor": "0",
          "--transition-length": "1s",
          "--transition-step": "200ms",
          "--delay": "0s",
          "--percent-to-deg": "3.6deg",
          transform: "translateZ(0)",
        }
      }
    >
      <svg
        fill="none"
        className="size-full"
        strokeWidth="2"
        viewBox="0 0 100 100"
      >
        {currentPercent <= 90 && currentPercent >= 0 && (
          <circle
            cx="50"
            cy="50"
            r="45"
            strokeWidth={strokeWidth}
            strokeDashoffset="0"
            strokeLinecap="round"
            strokeLinejoin="round"
            className=" opacity-100"
            style={
              {
                stroke: gaugeSecondaryColor,
                "--stroke-percent": 90 - currentPercent,
                "--offset-factor-secondary": "calc(1 - var(--offset-factor))",
                strokeDasharray:
                  "calc(var(--stroke-percent) * var(--percent-to-px)) var(--circumference)",
                transform:
                  "rotate(calc(1turn - 90deg - (var(--gap-percent) * var(--percent-to-deg) * var(--offset-factor-secondary)))) scaleY(-1)",
                transition: "all var(--transition-length) ease var(--delay)",
                transformOrigin:
                  "calc(var(--circle-size) / 2) calc(var(--circle-size) / 2)",
              }
            }
          />
        )}
        <circle
          cx="50"
          cy="50"
          r="45"
          strokeWidth={strokeWidth}
          strokeDashoffset="0"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="opacity-100"
          style={
            {
              stroke: gaugePrimaryColor,
              "--stroke-percent": currentPercent,
              strokeDasharray:
                "calc(var(--stroke-percent) * var(--percent-to-px)) var(--circumference)",
              transition:
                "var(--transition-length) ease var(--delay),stroke var(--transition-length) ease var(--delay)",
              transitionProperty: "stroke-dasharray,transform",
              transform:
                "rotate(calc(-90deg + var(--gap-percent) * var(--offset-factor) * var(--percent-to-deg)))",
              transformOrigin:
                "calc(var(--circle-size) / 2) calc(var(--circle-size) / 2)",
            }
          }
        />
      </svg>
      {circleSizeNum >= 48 && (
        <span
          data-current-value={currentPercent}
          className="absolute inset-0 m-auto size-fit ease-linear font-semibold"
          style={{ 
            color: gaugePrimaryColor,
            transitionDuration: "var(--transition-length)",
            transitionDelay: "var(--delay)",
            opacity: 1,
            fontSize: circleSizeNum <= 56 ? '10px' : circleSizeNum <= 60 ? '11px' : circleSizeNum <= 80 ? '12px' : '16px'
          }}
        >
          {Math.round(currentPercent)}%
        </span>
      )}
    </div>
  )
}
