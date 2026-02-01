import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Sidebar,
  SidebarProvider,
  SidebarHeader,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  useSidebar,
} from './components/ui/sidebar';
import { cn } from './lib/utils';
import {
  LayoutDashboard,
  FileText,
  Target,
  BarChart3,
  TrendingUp,
  Wallet,
  MessageSquare,
  ReceiptText,
  User,
  LogOut,
  PanelLeft,
  ChevronRight,
  Brain,
  DollarSign,
  FolderOpen,
  Home,
  ScrollText,
} from 'lucide-react';
import { useAuth } from './services/auth/AuthContext';
import AIWidget from './components/AIWidget';

const menuItems = [
  { icon: Home, label: 'Dashboard', path: '/app' },
  { icon: Brain, label: 'AI Assistant', path: '/chat' },
  { icon: BarChart3, label: 'Cash Flow', path: '/cash-flow' },
  { icon: Wallet, label: 'Budget', path: '/budget' },
  { icon: ScrollText, label: 'Bills Manager', path: '/bills' },
  { icon: Target, label: 'Goal Buckets', path: '/goals' },
  { icon: ReceiptText, label: 'Receipt Capture', path: '/receipts' },
  { icon: TrendingUp, label: 'Analytics', path: '/analytics' },
  { icon: User, label: 'User', path: '/user' },
];

function MenuItemsList({ menuItems, location, navigate }) {
  const { isOpen } = useSidebar();

  return (
    <>
      {menuItems.map((item) => {
        const Icon = item.icon;
        const isActive = location.pathname === item.path ||
          (item.path === '/app' && location.pathname === '/');

        return (
          <SidebarMenuItem key={item.path}>
            <SidebarMenuButton
              active={isActive}
              onClick={() => navigate(item.path)}
              className="w-full"
              title={item.label}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {isOpen && <span className="truncate">{item.label}</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}
    </>
  );
}

function SidebarHeaderContent() {
  const { isOpen, setIsOpen } = useSidebar();

  return (
    <div className="flex items-center justify-between w-full gap-2">
      {isOpen && (
        <>
          <div className="flex items-center justify-center flex-shrink-0 ml-[-12px]">
            <img src="/ankfin-logo.png" alt="AnkFin" className="w-10 h-10 object-contain" />
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="ml-auto flex items-center justify-center rounded-lg px-3 py-2 hover:bg-gray-50 transition-colors mr-[-20px]"
            aria-label="Minimize sidebar"
          >
            <PanelLeft className="w-4 h-4 text-gray-600" />
          </button>
        </>
      )}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="w-full flex items-center justify-center rounded-lg px-3 py-2 bg-gray-100 hover:bg-gray-200 border border-gray-300 transition-colors shadow-sm"
          aria-label="Expand sidebar"
        >
          <ChevronRight className="w-4 h-4 text-gray-700" />
        </button>
      )}
    </div>
  );
}

function SidebarLogoutSection({ onLogout, isLoggingOut }) {
  const { isOpen } = useSidebar();

  return (
    <div className={cn("border-t border-gray-200", isOpen ? "p-4" : "p-2")}>
      <button
        onClick={onLogout}
        disabled={isLoggingOut}
        className={cn(
          "w-full flex items-center rounded-lg px-4 py-2.5 text-sm font-medium transition-colors bg-gray-100 text-gray-700 hover:bg-gray-200",
          isOpen ? "gap-3" : "gap-0 justify-center",
          isLoggingOut && "opacity-50 cursor-not-allowed"
        )}
        title={isLoggingOut ? 'Logging out...' : 'Logout'}
      >
        <LogOut className="w-4 h-4 flex-shrink-0" />
        {isOpen && <span className="truncate">{isLoggingOut ? 'Logging out...' : 'Logout'}</span>}
      </button>
    </div>
  );
}

export default function Layout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (!logout) {
      navigate('/');
      return;
    }
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/');
    } catch (e) {
      // ignore
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full overflow-hidden" style={{ backgroundColor: 'rgba(255, 255, 255, 1)' }}>
        <Sidebar>
          <SidebarHeader>
            <SidebarHeaderContent />
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu>
                  <MenuItemsList menuItems={menuItems} location={location} navigate={navigate} />
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <div className="mt-auto">
            <SidebarLogoutSection onLogout={handleLogout} isLoggingOut={isLoggingOut} />
          </div>
        </Sidebar>
        <main className="flex-1 overflow-y-auto custom-scrollbar" style={{ backgroundColor: 'rgba(255, 255, 255, 1)' }}>
          {children}
        </main>
        {location.pathname !== '/chat' && <AIWidget />}
      </div>
    </SidebarProvider>
  );
}
