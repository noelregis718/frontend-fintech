import React, { createContext, useContext, useState } from "react";
import { cn } from "../../lib/utils";

const SidebarContext = createContext();

const SidebarProvider = ({ children }) => {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <SidebarContext.Provider value={{ isOpen, setIsOpen }}>
      {children}
    </SidebarContext.Provider>
  );
};

const useSidebar = () => {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider");
  }
  return context;
};

const Sidebar = React.forwardRef(({ className, children, ...props }, ref) => {
  const { isOpen } = useSidebar();

  return (
    <aside
      ref={ref}
      className={cn(
        // Transparent background with specified color and opacity
        "flex flex-col h-screen sticky top-0 transition-all duration-300 relative",
        isOpen ? "w-64 px-3 pt-3 pb-5" : "w-16 px-2 pt-3 pb-5",
        className
      )}
      style={{
        backgroundColor: '#ffffff',
        boxShadow: '4px 0 12px rgba(0, 0, 0, 0.08), 2px 0 4px rgba(0, 0, 0, 0.05), 1px 0 2px rgba(0, 0, 0, 0.03)'
      }}
      {...props}
    >
      {/* Elevated border line with shadow effect */}
      <div
        className="absolute top-0 right-0 bottom-0 w-[1px] pointer-events-none"
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.2)',
          boxShadow: '2px 0 8px rgba(0, 0, 0, 0.08), 1px 0 4px rgba(0, 0, 0, 0.05), 0 0 2px rgba(0, 0, 0, 0.03)'
        }}
      />
      <div className="flex flex-col flex-1">
        {children}
      </div>
    </aside>
  );
});
Sidebar.displayName = "Sidebar";

const SidebarHeader = React.forwardRef(({ className, children, ...props }, ref) => {
  const { isOpen } = useSidebar();

  return (
    <div
      ref={ref}
      // More breathing room; align with clean, airy header - no border for merged look
      className={cn("flex items-center", isOpen ? "h-12 px-5 mb-6" : "h-auto px-2 py-2 mb-2", className)}
      {...props}
    >
      {children}
    </div>
  );
});
SidebarHeader.displayName = "SidebarHeader";

const SidebarContent = React.forwardRef(({ className, children, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex flex-1 flex-col gap-2 overflow-y-auto pr-1 custom-scrollbar", className)}
    {...props}
  >
    {children}
  </div>
));
SidebarContent.displayName = "SidebarContent";

const SidebarGroup = React.forwardRef(({ className, children, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex flex-col gap-2", className)}
    {...props}
  >
    {children}
  </div>
));
SidebarGroup.displayName = "SidebarGroup";

const SidebarGroupContent = React.forwardRef(({ className, children, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex flex-col gap-2", className)}
    {...props}
  >
    {children}
  </div>
));
SidebarGroupContent.displayName = "SidebarGroupContent";

const SidebarMenu = React.forwardRef(({ className, children, ...props }, ref) => (
  <nav
    ref={ref}
    className={cn("flex flex-col gap-2", className)}
    {...props}
  >
    {children}
  </nav>
));
SidebarMenu.displayName = "SidebarMenu";

const SidebarMenuItem = React.forwardRef(({ className, children, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex flex-col", className)}
    {...props}
  >
    {children}
  </div>
));
SidebarMenuItem.displayName = "SidebarMenuItem";

const SidebarMenuButton = React.forwardRef(({ className, children, asChild = false, active = false, ...props }, ref) => {
  const { isOpen } = useSidebar();

  // neutral base and a distinct active style to mirror the purple selected state in the screenshot
  const baseClasses = cn(
    "flex items-center rounded-lg py-2.5 text-sm font-medium transition-colors text-gray-700 hover:bg-gray-50 hover:text-gray-900 focus:outline-none",
    isOpen ? "gap-3 px-4" : "gap-0 px-2 justify-center w-full",
    className
  );

  const activeClasses = cn(
    // light purple background for active state (matches image)
    "flex items-center rounded-lg py-2.5 text-sm font-medium bg-purple-100 text-gray-900",
    isOpen ? "gap-3 px-4" : "gap-0 px-2 justify-center w-full",
    className
  );

  const classes = active ? activeClasses : baseClasses;

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children, {
      ref,
      className: cn(classes, children.props.className),
      ...props,
    });
  }

  return (
    <button ref={ref} className={classes} {...props}>
      {children}
    </button>
  );
});
SidebarMenuButton.displayName = "SidebarMenuButton";

const SidebarTrigger = React.forwardRef(({ className, children, ...props }, ref) => (
  <button
    ref={ref}
    className={cn("flex items-center justify-center", className)}
    {...props}
  >
    {children || (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="3" y1="6" x2="21" y2="6" />
        <line x1="3" y1="12" x2="21" y2="12" />
        <line x1="3" y1="18" x2="21" y2="18" />
      </svg>
    )}
  </button>
));
SidebarTrigger.displayName = "SidebarTrigger";

export {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarTrigger,
  SidebarProvider,
  useSidebar,
};
