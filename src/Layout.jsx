import React from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "./utils";
import { 
  Home, // House icon for Dashboard
  MessageCircle, 
  Target, // Target icon for Goals
  TrendingUp, // Bar chart with upward trend for Cash Flow
  CreditCard,
  Bell,
  Receipt,
  Settings,
  Brain,
  Wallet,
  Briefcase, // New import
  ShieldCheck, // New import
  FileText, // New import
  LogOut, // New import
  BarChart, // Simple bar chart for Cash Flow
  BarChart2, // Alternative bar chart for Cash Flow
  BarChart3, // Analytics import
  LineChart, // NewAnalytics import
  Layers, // Three stacked bars for Accounts
  CreditCard as Cards, // Alternative for accounts
  Search, // Search action icon
  PanelLeft as DashboardIcon, // Dashboard enlarge icon matching screenshot
  ChevronRight // Compressed/expand icon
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
import UserAvatar from "./components/common/UserAvatar";

const navigationItems = [
  {
    title: "Dashboard",
    url: createPageUrl("Dashboard"),
    icon: Home, // House icon matching the reference image
  },
  {
    title: "Analytics",
    url: createPageUrl("NewAnalytics"),
    icon: LineChart,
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
    icon: BarChart, // Three vertical bars chart matching the reference image
  },
  {
    title: "Bills Manager",
    url: createPageUrl("Bills"),
    icon: Receipt,
  },
  {
    title: "Goal Buckets",
    url: createPageUrl("Goals"),
    icon: Target, // Target/bullseye icon matching the reference image
  },
  {
    title: "Receipt Capture",
    url: createPageUrl("Receipts"),
    icon: FileText,
  },
  {
    title: "User",
    url: "/user",
    icon: Layers, // Three stacked bars matching the reference image
  }
];

const Layout = React.memo(function Layout({ children, currentPageName }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);
  const [isSearchOpen, setIsSearchOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [isSidebarMinimized, setIsSidebarMinimized] = React.useState(false);
  
  // Get auth context - must be called at top level
  let authContext = null;
  try {
    authContext = useAuth();
  } catch (error) {
    console.error('❌ Error accessing AuthContext:', error);
  }
  
  // Safely destructure auth context with fallbacks
  const { dispatch, isAuthenticated, logout } = authContext || {};
  
  // Memoize navigation items to prevent unnecessary re-renders
  const memoizedNavigationItems = React.useMemo(() => {
    return navigationItems.map((item) => ({
      ...item,
      isActive: location.pathname === item.url || (location.pathname === '/' && item.title === 'Dashboard')
    }));
  }, [location.pathname]);

  // Memoize logout handler
  const handleLogout = React.useCallback(() => {
    if (!logout) {
      console.warn('⚠️ Logout function not available');
      navigate('/');
      return;
    }
    
    setIsLoggingOut(true);
    console.log('🚪 User clicked logout button');
    
    logout().then(() => {
      console.log('🚪 Logout function completed');
    }).catch((error) => {
      console.error('❌ Logout error:', error);
    }).finally(() => {
      console.log('🚪 Navigating to landing page...');
      navigate('/');
      setIsLoggingOut(false);
    });
  }, [logout, navigate]);

  // Search functionality
  const handleSearchClick = React.useCallback(() => {
    setIsSearchOpen(!isSearchOpen);
    if (!isSearchOpen) {
      // Focus search input when opened
      setTimeout(() => {
        const searchInput = document.getElementById('search-input');
        if (searchInput) searchInput.focus();
      }, 100);
    }
  }, [isSearchOpen]);

  const handleSearchSubmit = React.useCallback((e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      console.log('🔍 Searching for:', searchQuery);
      // Add search functionality here - could navigate to search results page
      // For now, just log the query
    }
  }, [searchQuery]);

  // Dashboard enlarge functionality
  const handleDashboardEnlarge = React.useCallback(() => {
    setIsSidebarMinimized(!isSidebarMinimized);
    console.log('📊 Dashboard enlarge clicked, sidebar minimized:', !isSidebarMinimized);
  }, [isSidebarMinimized]);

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
     <Sidebar className={isSidebarMinimized ? "w-16" : "w-64"}>
          <SidebarHeader className="p-3 border-b flex-shrink-0">
            {!isSidebarMinimized ? (
              <div className="flex items-center justify-between w-full">
                {/* Logo */}
                <div className="w-10 h-10 rounded-lg flex items-center justify-center shadow-md relative bg-white border border-gray-200">
                  <img 
                    src="/ankfin-logo.png" 
                    alt="Ankfin Logo" 
                    className="w-8 h-8 object-contain"
                  />
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                </div>
                
                {/* Global Action Icons */}
                <div className="flex items-center gap-3">
                  <button 
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    onClick={handleSearchClick}
                    title="Search"
                  >
                    <Search className="w-4 h-4 text-gray-600" />
                  </button>
                  <button 
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    onClick={handleDashboardEnlarge}
                    title="Dashboard"
                  >
                    <DashboardIcon className="w-4 h-4 text-gray-600" />
                  </button>
                </div>
              </div>
            ) : (
              /* Minimized state - show compressed/expand icon */
              <div className="flex items-center justify-center w-full">
                <button 
                  className="w-12 h-12 rounded-lg flex items-center justify-center shadow-md bg-white border border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={handleDashboardEnlarge}
                  title="Click to expand sidebar"
                >
                  <ChevronRight className="w-6 h-6 text-gray-600 hover:text-gray-900" />
                </button>
              </div>
            )}
            
            {/* Search Input - appears below header when search is clicked */}
            {isSearchOpen && !isSidebarMinimized && (
              <div className="mt-3 px-2">
                <form onSubmit={handleSearchSubmit}>
                  <input
                    id="search-input"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search..."
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    onBlur={() => {
                      // Close search after a delay if no input
                      setTimeout(() => {
                        if (!searchQuery.trim()) {
                          setIsSearchOpen(false);
                        }
                      }, 200);
                    }}
                  />
                </form>
              </div>
            )}
          </SidebarHeader>
          
                     <SidebarContent className="p-2 flex-1 overflow-y-auto max-h-[calc(100vh-120px)] flex flex-col">
            {!isSidebarMinimized ? (
              <SidebarGroup>
                <SidebarGroupContent>
                                  <SidebarMenu className="space-y-2">
                                    {memoizedNavigationItems.map((item) => (
                                      <SidebarMenuItem key={item.title}>
                                        <SidebarMenuButton asChild active={item.isActive}>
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
                                    ))}
                                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            ) : (
              /* Minimized state - only show icons with better visibility */
              <SidebarGroup>
                <SidebarGroupContent>
                  <SidebarMenu className="space-y-1">
                    {memoizedNavigationItems.map((item) => (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton asChild active={item.isActive}>
                          <Link 
                            to={item.url} 
                            className="flex items-center justify-center w-full p-3 hover:bg-gray-100 rounded-lg transition-colors" 
                            title={item.title}
                          >
                            <item.icon className={`w-5 h-5 flex-shrink-0 ${item.isActive ? 'text-white' : 'text-gray-600 hover:text-gray-900'}`} />
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            )}

          </SidebarContent>
          
          {/* Premium and Logout section at the bottom */}
          {!isSidebarMinimized && isAuthenticated && (
            <div className="mt-auto p-2">
              {/* Logout button in sidebar */}
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="w-full flex items-center gap-3 text-sm"
              >
                <LogOut className="w-4 h-4" />
                {isLoggingOut ? 'Logging out...' : 'Logout'}
              </Button>
            </div>
          )}
          
          {/* Minimized state bottom - only show logout icon */}
          {isSidebarMinimized && isAuthenticated && (
            <div className="mt-auto p-2">
              <button 
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="w-full flex items-center justify-center p-3 hover:bg-gray-100 rounded-lg transition-colors"
                title="Logout"
              >
                <LogOut className="w-5 h-5 text-gray-600 hover:text-gray-900" />
              </button>
            </div>
          )}
          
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
                {isAuthenticated && (
                  <>
                    <UserAvatar size="sm" onClick={() => navigate('/user')} refreshTrigger={0} />
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={handleLogout}
                      disabled={isLoggingOut}
                    >
                      {isLoggingOut ? 'Logging out...' : 'Logout'}
                    </Button>
                  </>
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
});

export default Layout;
