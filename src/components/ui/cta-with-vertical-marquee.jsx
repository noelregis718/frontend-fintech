import React, { useEffect, useRef } from "react";
import { cn } from "../../lib/utils";

function VerticalMarquee({
  children,
  pauseOnHover = false,
  reverse = false,
  className,
  speed = 30,
  onItemsRef,
}) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (onItemsRef && containerRef.current) {
      const items = Array.from(containerRef.current.querySelectorAll('.marquee-item'));
      onItemsRef(items);
    }
  }, [onItemsRef]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "group flex flex-col overflow-hidden",
        className
      )}
      style={{
        "--duration": `${speed}s`,
      }}
    >
      <div
        className={cn(
          "flex shrink-0 flex-col animate-marquee-vertical",
          reverse && "[animation-direction:reverse]",
          pauseOnHover && "group-hover:[animation-play-state:paused]"
        )}
      >
        {children}
      </div>
      <div
        className={cn(
          "flex shrink-0 flex-col animate-marquee-vertical",
          reverse && "[animation-direction:reverse]",
          pauseOnHover && "group-hover:[animation-play-state:paused]"
        )}
        aria-hidden="true"
      >
        {children}
      </div>
    </div>
  );
}

const marqueeItems = [
  "Bills Management",
  "Expense Tracking",
  "Multi-Account Sync",
  "Custom Budgets",
  "Cash Flow Forecasting",
  "Goal Buckets",
  "AI Financial Insights",
  "Automated Savings",
  "Marketplace",
  "Agentic Chat",
];

export default function CTAWithVerticalMarquee({ onGetStarted, onScheduleDemo }) {
  const marqueeRef = useRef(null);

  useEffect(() => {
    const marqueeContainer = marqueeRef.current;
    if (!marqueeContainer) return;

    const updateOpacity = () => {
      const items = marqueeContainer.querySelectorAll('.marquee-item');
      const containerRect = marqueeContainer.getBoundingClientRect();
      const centerY = containerRect.top + containerRect.height / 2;

      items.forEach((item) => {
        const itemRect = item.getBoundingClientRect();
        const itemCenterY = itemRect.top + itemRect.height / 2;
        const distance = Math.abs(centerY - itemCenterY);
        const maxDistance = containerRect.height / 2;
        const normalizedDistance = Math.min(distance / maxDistance, 1);
        const opacity = 1 - normalizedDistance * 0.75;
        item.style.opacity = opacity.toString();
      });
    };

    const animationFrame = () => {
      updateOpacity();
      requestAnimationFrame(animationFrame);
    };

    const frame = requestAnimationFrame(animationFrame);

    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="min-h-[600px] bg-purple-50 text-gray-900 flex items-center justify-center px-6 md:px-10 lg:px-12 py-12 overflow-hidden">
      <div className="w-full max-w-7xl animate-fade-in-up">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-24 items-center lg:mx-12">
          {/* Left Marquee */}
          <div ref={marqueeRef} className="relative h-[600px] lg:h-[700px] flex items-center justify-center animate-fade-in-up [animation-delay:400ms] lg:order-1">
            <div className="relative w-full h-full">
              <VerticalMarquee speed={20} className="h-full">
                {marqueeItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="text-2xl md:text-3xl lg:text-4xl font-light tracking-tight py-6 marquee-item text-purple-600"
                  >
                    {item}
                  </div>
                ))}
              </VerticalMarquee>
              
              {/* Top vignette */}
              <div className="pointer-events-none absolute top-0 left-0 right-0 h-64 bg-gradient-to-b from-purple-50 via-purple-50/50 to-transparent z-10"></div>
              
              {/* Bottom vignette */}
              <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-64 bg-gradient-to-t from-purple-50 via-purple-50/50 to-transparent z-10"></div>
            </div>
          </div>

          {/* Right Content */}
          <div className="space-y-6 max-w-xl lg:order-2">
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-medium leading-tight tracking-tight text-gray-900 animate-fade-in-up [animation-delay:200ms]">
              Ready to Meet AI CFO?
            </h1>
            <p className="text-base md:text-lg text-gray-600 leading-relaxed animate-fade-in-up [animation-delay:400ms]">
              Join thousands who have automated their finances and gained financial peace of mind. Get started in minutes with no credit card required.
            </p>
            <div className="flex flex-wrap gap-4 animate-fade-in-up [animation-delay:600ms]">
              <button
                onClick={onGetStarted}
                className="group relative px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg font-medium overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-lg"
              >
                <span className="relative z-10">GET STARTED</span>
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-700"></div>
              </button>
              <button
                onClick={onScheduleDemo}
                className="group relative px-6 py-3 bg-white text-gray-900 rounded-lg font-medium overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-lg border-2 border-gray-300"
              >
                <span className="relative z-10">SCHEDULE DEMO</span>
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-purple-100/20 to-transparent translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-700"></div>
              </button>
            </div>
            <div className="text-sm text-gray-600 animate-fade-in-up [animation-delay:800ms]">
              <span>No credit card required</span>
              <span className="mx-2">•</span>
              <span>Setup in under 3 minutes</span>
              <span className="mx-2">•</span>
              <span>Bank-level security</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

