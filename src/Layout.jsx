import React from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "./utils";
import { 
  AppWindow as Home,
  MessageCircle, 
  Target, 
  ArrowUpRight,
  CreditCard,
  Bell,
  Receipt,
  Zap,
  Settings,
  Brain,
  Wallet,
  Briefcase, // New import
  ShieldCheck, // New import
  FileText, // New import
  LogOut // New import
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarProvider,
  SidebarTrigger,
} from "./components/ui/sidebar";
import { Badge } from "./components/ui/badge";
import { Button } from "./components/ui/button";
import { useAuth } from "./services/auth/AuthContext";
import { useNavigate } from "react-router-dom";

const navigationItems = [
  {
    title: "Dashboard",
    url: createPageUrl("Dashboard"),
    icon: Home,
  },
  {
    title: "AI Assistant",
    url: createPageUrl("Chat"),
    icon: Brain,
    badge: "AI"
  },
  {
    title: "Cash Flow",
    url: createPageUrl("CashFlow"),
    icon: ArrowUpRight,
  },
  {
    title: "Smart Buckets",
    url: createPageUrl("SmartSavingsBuckets"),
    icon: Wallet,
    badge: "New"
  },
  {
    title: "Bills & Auto-Pay",
    url: createPageUrl("Bills"),
    icon: Receipt,
  },
  {
    title: "Goals",
    url: createPageUrl("Goals"),
    icon: Target,
  },
  {
    title: "Marketplace",
    url: createPageUrl("Marketplace"),
    icon: Briefcase,
    badge: "Hot"
  },
  {
    title: "Receipt Capture",
    url: createPageUrl("Receipts"),
    icon: FileText,
  }
  ,
  {
    title: "User",
    url: "/user",
    icon: Settings,
  }
];

export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);
  
  // Safely get auth context with error handling
  let authContext;
  try {
    authContext = useAuth();
  } catch (error) {
    console.error('❌ Error accessing AuthContext:', error);
    authContext = null;
  }
  
  // Safely destructure auth context with fallbacks
  const { dispatch, isAuthenticated, logout } = authContext || {};
  
  // Debug: Log current location and navigation items
  console.log('Current location:', location.pathname);
  console.log('Navigation items:', navigationItems.map(item => ({ title: item.title, url: item.url, isActive: location.pathname === item.url })));
  
  // Force re-render when location changes
  React.useEffect(() => {
    console.log('Location changed to:', location.pathname);
  }, [location.pathname]);

  return (
    <SidebarProvider>
      <style>
        {`
          :root {
            --background: 248 249 250; /* Light Gray */
            --foreground: 17 24 39; /* Dark Gray */
            --card: 255 255 255; /* White */
            --card-foreground: 17 24 39;
            --primary: 79 70 229; /* Indigo */
            --primary-foreground: 255 255 255;
            --border: 229 231 235; /* Light Border */
            --ring: 79 70 229;
          }
          
          body {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
            background-color: rgb(var(--background));
            color: rgb(var(--foreground));
          }

          /* Custom scrollbar styling */
          .overflow-y-auto::-webkit-scrollbar {
            width: 6px;
          }
          
          .overflow-y-auto::-webkit-scrollbar-track {
            background: #f1f5f9;
            border-radius: 3px;
          }
          
          .overflow-y-auto::-webkit-scrollbar-thumb {
            background: #cbd5e1;
            border-radius: 3px;
          }
          
          .overflow-y-auto::-webkit-scrollbar-thumb:hover {
            background: #94a3b8;
          }

          /* Remove any yellow borders */
          * {
            border-color: transparent !important;
          }
          
          .border-gray-200 {
            border-color: #e5e7eb !important;
          }
          
          .border-white\/20 {
            border-color: rgba(255, 255, 255, 0.2) !important;
          }
        `}
      </style>
       <div className="min-h-screen flex w-full bg-slate-50">
     <Sidebar>
          <SidebarHeader className="p-3 border-b flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center shadow-md relative bg-white border border-gray-200">
                <img 
                  src="/ankfin-logo.png" 
                  alt="Ankfin Logo" 
                  className="w-8 h-8 object-contain"
                />
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
              </div>
              <div>
                <h2 className="font-bold text-base" style={{color: '#5E4184'}}>
                  Ankfin
                </h2>
                <p className="text-xs text-gray-500">Personal CFO</p>
              </div>
            </div>
          </SidebarHeader>
          
                     <SidebarContent className="p-2 flex-1 overflow-y-auto max-h-[calc(100vh-120px)]">
            <SidebarGroup>
              <SidebarGroupContent>
                                <SidebarMenu className="space-y-2">
                                  {navigationItems.map((item) => {
                                    const isActive = location.pathname === item.url || (location.pathname === '/' && item.title === 'Dashboard');
                                    return (
                                      <SidebarMenuItem key={item.title}>
                                        <SidebarMenuButton asChild active={isActive} onClick={() => console.log('Clicked:', item.title)}>
                                          <Link to={item.url} className="flex items-center gap-3 w-full">
                                            <item.icon className="w-4 h-4 flex-shrink-0" />
                                            <span className="font-medium text-sm">{item.title}</span>
                                            {item.badge && (
                                              <Badge className={`ml-auto text-xs font-medium ${
                                                item.badge === "AI" ? "bg-yellow-400 text-yellow-900" :
                                                item.badge === "New" ? "bg-green-500 text-white" :
                                                "bg-red-500 text-white"
                                              }`}>
                                                {item.badge}
                                              </Badge>
                                            )}
                                          </Link>
                                        </SidebarMenuButton>
                                      </SidebarMenuItem>
                                    );
                                  })}
                                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            <div className="mt-6 p-3 bg-purple-50 border border-purple-200 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Badge className="bg-purple-600 text-white text-xs font-bold">
                  PREMIUM
                </Badge>
                <Zap className="w-4 h-4 text-purple-600" />
              </div>
              <p className="text-sm text-gray-700 mb-3 leading-relaxed">
                Unlock full AI autopilot, advanced forecasting & unlimited buckets.
              </p>
              <Button size="sm" className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold">
                Upgrade Now
              </Button>
            </div>
            
            {/* Logout Button */}
            <div className="mt-4 pt-4 border-t border-gray-200">
              <Button 
                size="sm" 
                variant="outline"
                className="w-full text-gray-600 hover:text-red-600 hover:border-red-300 hover:bg-red-50"
                disabled={isLoggingOut}
                onClick={() => {
                  if (!logout) {
                    console.warn('⚠️ Logout function not available');
                    navigate('/');
                    return;
                  }
                  
                  setIsLoggingOut(true);
                  console.log('🚪 User clicked logout button');
                  
                  // Call logout function
                  logout().then(() => {
                    console.log('🚪 Logout function completed');
                  }).catch((error) => {
                    console.error('❌ Logout error:', error);
                  }).finally(() => {
                    // Always navigate to landing page after logout attempt
                    console.log('🚪 Navigating to landing page...');
                    navigate('/');
                    setIsLoggingOut(false);
                  });
                }}
              >
                <LogOut className="w-4 h-4 mr-2" />
                {isLoggingOut ? 'Logging out...' : 'Logout'}
              </Button>
            </div>
          </SidebarContent>
        </Sidebar>

        <main className="flex-1 flex flex-col bg-slate-50">
          <header className="bg-white border-b px-6 py-4 md:hidden">
            <div className="flex items-center justify-between">
              <SidebarTrigger className="hover:bg-slate-100 p-2 rounded-lg transition-colors duration-200 text-gray-800" />
              <div className="flex items-center gap-3">
                <Button variant="ghost" size="icon" className="relative text-gray-600 hover:bg-slate-100">
                  <Bell className="w-5 h-5" />
                  <Badge className="absolute -top-1 -right-1 w-3 h-3 p-0 bg-red-500 animate-pulse border-2 border-white" />
                </Button>
                {isAuthenticated && dispatch && (
                  <Button variant="outline" size="sm" onClick={() => dispatch({ type: 'LOGOUT' })}>
                    Logout
                  </Button>
                )}
              </div>
            </div>
          </header>

          <div className="flex-1 overflow-auto">
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}
