import React, { useContext, useEffect, useMemo, useState } from "react";
import { cn } from "../../lib/utils";

const SelectContext = React.createContext(null);

const Select = React.forwardRef(({ className, children, value, onValueChange }, ref) => {
  const [open, setOpen] = useState(false);
  const [selectedLabel, setSelectedLabel] = useState("");
  const internalRef = React.useRef(null);

  const setRefs = React.useCallback(
    (node) => {
      internalRef.current = node;
      if (typeof ref === "function") {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [ref]
  );

  const handleSelect = (newValue, label) => {
    if (onValueChange) onValueChange(newValue);
    setSelectedLabel(label ?? String(newValue ?? ""));
    setOpen(false);
  };

  const ctx = useMemo(
    () => ({ value, open, setOpen, onSelect: handleSelect, selectedLabel, setSelectedLabel }),
    [value, open, selectedLabel]
  );

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event) => {
      if (internalRef.current && !internalRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [open]);

  return (
    <div ref={setRefs} className={cn("relative w-full", className)}>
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
        "relative flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 pr-8 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-0 focus:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
      <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-gray-500">
        <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z" /></svg>
      </span>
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
        "absolute top-full left-0 right-0 mt-1 z-50 w-full overflow-hidden rounded-lg border border-gray-200 bg-white/95 backdrop-blur-sm text-gray-900 shadow-lg ring-1 ring-black/5",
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

const SelectItem = React.forwardRef(({ className, children, value, textValue, ...props }, ref) => {
  const ctx = useContext(SelectContext) || {};
  const isSelected = ctx.value === value;

  const labelText = useMemo(() => {
    if (textValue) return textValue;
    if (typeof children === "string") return children;

    // Fallback for complex children if no textValue provided:
    // try to flatten children but it's risky. Join strings if possible.
    try {
      return React.Children.toArray(children)
        .map(child => typeof child === 'string' ? child : (child?.props?.children || ''))
        .filter(Boolean)
        .join(" ") || String(value || "");
    } catch (e) {
      return String(value || "");
    }
  }, [children, textValue, value]);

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
        "relative flex w-full cursor-pointer select-none items-center rounded-md py-2 pl-9 pr-3 text-sm outline-none hover:bg-gray-50 focus:bg-gray-50 focus:text-gray-900 transition-colors",
        isSelected ? "bg-gray-50" : "",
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
