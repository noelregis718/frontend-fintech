import React, { useContext, useEffect, useMemo, useState } from "react";
import { cn } from "../../lib/utils";

const SelectContext = React.createContext(null);

const Select = React.forwardRef(({ className, children, value, onValueChange }, ref) => {
  const [open, setOpen] = useState(false);
  const [selectedLabel, setSelectedLabel] = useState("");

  const handleSelect = (newValue, label) => {
    if (onValueChange) onValueChange(newValue);
    setSelectedLabel(label ?? String(newValue ?? ""));
    setOpen(false);
  };

  const ctx = useMemo(
    () => ({ value, open, setOpen, onSelect: handleSelect, selectedLabel, setSelectedLabel }),
    [value, open, selectedLabel]
  );

  return (
    <div ref={ref} className={cn("relative w-full", className)}>
      <SelectContext.Provider value={ctx}>{children}</SelectContext.Provider>
    </div>
  );
});
Select.displayName = "Select";

const SelectTrigger = React.forwardRef(({ className, children, ...props }, ref) => {
  const { open, setOpen } = useContext(SelectContext) || {};
  return (
    <button
      type="button"
      ref={ref}
      onClick={() => setOpen && setOpen(!open)}
      className={cn(
        "flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-0 focus:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
});
SelectTrigger.displayName = "SelectTrigger";

const SelectValue = React.forwardRef(({ className, placeholder, ...props }, ref) => {
  const { selectedLabel } = useContext(SelectContext) || {};
  return (
    <span ref={ref} className={cn("block truncate", className)} {...props}>
      {selectedLabel || placeholder}
    </span>
  );
});
SelectValue.displayName = "SelectValue";

const SelectContent = React.forwardRef(({ className, children, ...props }, ref) => {
  const { open } = useContext(SelectContext) || {};
  return (
    <div
      ref={ref}
      className={cn(
        "absolute top-full left-0 right-0 mt-1 z-50 w-full overflow-hidden rounded-md border bg-white text-gray-900 shadow-md",
        open ? "block" : "hidden",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
});
SelectContent.displayName = "SelectContent";

const SelectItem = React.forwardRef(({ className, children, value, ...props }, ref) => {
  const ctx = useContext(SelectContext) || {};
  const isSelected = ctx.value === value;
  const labelText = typeof children === "string" ? children : React.Children.toArray(children).join(" ");

  useEffect(() => {
    if (isSelected && ctx.setSelectedLabel) {
      ctx.setSelectedLabel(labelText);
    }
  }, [isSelected, labelText, ctx]);

  return (
    <div
      ref={ref}
      role="option"
      aria-selected={isSelected}
      onClick={() => ctx.onSelect && ctx.onSelect(value, labelText)}
      className={cn(
        "relative flex w-full cursor-pointer select-none items-center rounded-sm py-2 pl-8 pr-2 text-sm outline-none hover:bg-gray-100 focus:bg-gray-100 focus:text-gray-900",
        isSelected ? "bg-gray-100" : "",
        className
      )}
      {...props}
    >
      {isSelected && <span className="absolute left-3 text-gray-700">✓</span>}
      <span>{children}</span>
    </div>
  );
});
SelectItem.displayName = "SelectItem";

export { Select, SelectTrigger, SelectValue, SelectContent, SelectItem };
