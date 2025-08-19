import React from "react";
import { cn } from "../../lib/utils";

const Switch = React.forwardRef(({ className, checked, ...props }, ref) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    data-state={checked ? "checked" : "unchecked"}
    className={cn(
      // Full-bleed track with no inner gap and rounded edges
      "peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full overflow-hidden border-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=unchecked]:bg-input",
      className
    )}
    ref={ref}
    {...props}
  >
    <span
      data-state={checked ? "checked" : "unchecked"}
      className={cn(
        // Thumb sized to track height so it touches edges; translate equals trackWidth - thumbWidth
        "pointer-events-none block h-6 w-6 rounded-full bg-white shadow ring-0 transition-transform data-[state=checked]:translate-x-[20px] data-[state=unchecked]:translate-x-0"
      )}
    />
  </button>
));
Switch.displayName = "Switch";

export { Switch };
