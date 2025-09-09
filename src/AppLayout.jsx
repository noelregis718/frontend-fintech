import React, { Suspense } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Layout from './Layout';

// Lazy load pages
const Dashboard = React.lazy(() => import('./Pages/Dashboard'));
const Transactions = React.lazy(() => import('./Pages/Transactions'));
const Bills = React.lazy(() => import('./Pages/Bills'));
const Goals = React.lazy(() => import('./Pages/Goals'));
const Analytics = React.lazy(() => import('./Pages/Analytics'));
const CashFlow = React.lazy(() => import('./Pages/CashFlow'));
const Chat = React.lazy(() => import('./Pages/Chat'));
const Marketplace = React.lazy(() => import('./Pages/Marketplace'));
const PlaidAccounts = React.lazy(() => import('./Pages/PlaidAccounts'));
const Receipts = React.lazy(() => import('./Pages/Receipts'));
const SmartSavingsBuckets = React.lazy(() => import('./Pages/SmartSavingsBuckets'));
const Taxes = React.lazy(() => import('./Pages/Taxes'));
const Upgrade = React.lazy(() => import('./Pages/Upgrade'));
const UserPage = React.lazy(() => import('./Pages/User'));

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
      return <Analytics />;
    case '/cash-flow':
      return <CashFlow />;
    case '/chat':
      return <Chat />;
    case '/marketplace':
      return <Marketplace />;
    case '/plaid-accounts':
      return <PlaidAccounts />;
    case '/receipts':
      return <Receipts />;
    case '/smart-savings-buckets':
      return <SmartSavingsBuckets />;
    case '/taxes':
      return <Taxes />;
    case '/upgrade':
      return <Upgrade />;
    case '/user':
      return <UserPage />;
    default:
      return <Dashboard />; // Default to dashboard
  }
};

export default function AppLayout() {
  const location = useLocation();
  
  console.log('🔄 AppLayout: Rendering for path:', location.pathname);
  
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
