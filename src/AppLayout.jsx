import React, { Suspense, useEffect, useState } from 'react';
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import Layout from './Layout';
import { useAuth } from './services/auth/AuthContext';
import userService from './services/api/userService';
import { getOnboardingRedirectRoute, hasCompletedOnboarding } from './services/storage/onboardingStorage';

// Lazy load pages
const Dashboard = React.lazy(() => import('./Pages/Dashboard'));
const Transactions = React.lazy(() => import('./Pages/Transactions'));
const Bills = React.lazy(() => import('./Pages/Bills'));
const Goals = React.lazy(() => import('./Pages/Goals'));
const AnalyticsV2 = React.lazy(() => import('./Pages/AnalyticsV2'));
const NewCashFlow = React.lazy(() => import('./Pages/NewCashFlow'));
// const Budget = React.lazy(() => import('./Pages/Budget')); // Replaced with BudgetDashboard
const BudgetDashboard = React.lazy(() => import('./Pages/BudgetDashboard'));
const Chat = React.lazy(() => import('./Pages/Chat'));
const PlaidAccounts = React.lazy(() => import('./Pages/PlaidAccounts'));
const Receipts = React.lazy(() => import('./Pages/Receipts'));
const Taxes = React.lazy(() => import('./Pages/Taxes'));
const Upgrade = React.lazy(() => import('./Pages/Upgrade'));
const UserPage = React.lazy(() => import('./Pages/User'));
const CardDetails = React.lazy(() => import('./Pages/CardDetails'));

// Route to component mapping
const getComponentForPath = (pathname) => {
  switch (pathname) {
    case '/app':
      return <Dashboard />;
    case '/transactions':
      return <Transactions />;
    case '/bills':
      return <Bills />;
    case '/goals':
      return <Goals />;
    case '/analytics':
      return <AnalyticsV2 />;
    case '/cash-flow':
      return <NewCashFlow />;
    case '/budget':
      return <BudgetDashboard />;
    case '/budget-dashboard':
      return <BudgetDashboard />;
    case '/chat':
      return <Chat />;

    case '/plaid-accounts':
      return <PlaidAccounts />;
    case '/receipts':
      return <Receipts />;
    case '/taxes':
      return <Taxes />;
    case '/upgrade':
      return <Upgrade />;
    case '/user':
      return <UserPage />;
    case '/card-details':
      return <CardDetails />;
    default:
      return <Dashboard />; // Default to dashboard
  }
};

export default function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [checkingProgress, setCheckingProgress] = useState(true);

  // Global Onboarding Enforcement
  useEffect(() => {
    const enforceOnboarding = async () => {
      if (authLoading) return;

      if (!isAuthenticated || !user) {
        navigate('/signup?tab=signup');
        return;
      }

      // If user is already marked as completed in local state, we're good
      if (hasCompletedOnboarding(user)) {
        setCheckingProgress(false);
        return;
      }

      try {
        // Double check with backend for the latest status
        const progressResponse = await userService.getOnboardingProgress();

        if (progressResponse.success && progressResponse.data) {
          if (progressResponse.data.completed) {
            setCheckingProgress(false);
          } else {
            // Redirect to the appropriate onboarding route
            const redirectRoute = getOnboardingRedirectRoute(user, progressResponse.data);
            if (redirectRoute !== '/app' && !location.pathname.startsWith('/onboarding')) {
              console.log('🛑 AppLayout: User has not finished onboarding. Redirecting to:', redirectRoute);
              navigate(redirectRoute);
            } else {
              setCheckingProgress(false);
            }
          }
        } else {
          // If API fails, fall back to what we know locally
          setCheckingProgress(false);
        }
      } catch (error) {
        console.error('❌ AppLayout: Failed to check onboarding progress:', error);
        setCheckingProgress(false);
      }
    };

    enforceOnboarding();
  }, [isAuthenticated, user, authLoading, navigate, location.pathname]);

  console.log('🔄 AppLayout: Rendering for path:', location.pathname);

  if (checkingProgress || authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Verifying access...</p>
        </div>
      </div>
    );
  }

  return (
    <Layout>
      <Suspense fallback={
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
        </div>
      }>
        {getComponentForPath(location.pathname)}
      </Suspense>
    </Layout>
  );
}
