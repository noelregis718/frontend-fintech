import React from "react";
import { cn } from "../../lib/utils";

const Checkbox = React.forwardRef(({ className, checked, ...props }, ref) => (
  <input
    type="checkbox"
    ref={ref}
    checked={checked}
    className={cn(
      "h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500",
      className
    )}
    {...props}
  />
));
Checkbox.displayName = "Checkbox";

export { Checkbox };
