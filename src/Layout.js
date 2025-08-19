import React from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "./utils";
import { 
  Home, 
  MessageCircle, 
  Target, 
  TrendingUp, 
  CreditCard,
  Bell,
  Receipt,
  Zap,
  Settings,
  Brain,
  Wallet,
  Briefcase, // New import
  ShieldCheck, // New import
  FileText // New import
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
    icon: TrendingUp,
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
];

export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  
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
         <Sidebar className="border-r bg-white w-56 flex flex-col h-screen">
          <SidebarHeader className="p-3 border-b flex-shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center shadow-md relative">
                <Zap className="w-5 h-5 text-white" />
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
              </div>
              <div>
                <h2 className="font-bold text-base text-purple-600">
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
                  {navigationItems.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton 
                        asChild 
                                                 className={`
                           rounded-lg transition-all duration-200 w-full
                           ${(location.pathname === item.url || (location.pathname === '/' && item.title === 'Dashboard')) ? 
                             'bg-purple-600 text-white' : 
                             'text-gray-600 hover:text-gray-900 hover:bg-slate-100'
                           }
                         `}
                         style={{
                           backgroundColor: (location.pathname === item.url || (location.pathname === '/' && item.title === 'Dashboard')) ? '#9333ea' : 'transparent',
                           color: (location.pathname === item.url || (location.pathname === '/' && item.title === 'Dashboard')) ? 'white' : '#4b5563',
                           border: (location.pathname === item.url || (location.pathname === '/' && item.title === 'Dashboard')) ? '2px solid #7c3aed' : 'none'
                         }}
                         onClick={() => console.log('Clicked:', item.title, 'URL:', item.url, 'Current:', location.pathname)}
                      >
                                                                          <Link to={item.url} className="flex items-center gap-2 px-3 py-2 w-full">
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
              <Button size="sm" className="w-full bg-purple-600 hover:bg-purple-700 font-bold">
                Upgrade Now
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
