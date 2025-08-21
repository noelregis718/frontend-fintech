import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './Layout';
import ProtectedRoute from './services/auth/ProtectedRoute';
import Login from './Pages/Login';
const Register = React.lazy(() => import('./Pages/Register'));

// Lazy pages
const Dashboard = React.lazy(() => import('./Pages/Dashboard'));
const Chat = React.lazy(() => import('./Pages/Chat'));
const Goals = React.lazy(() => import('./Pages/Goals'));
const SmartSavingsBuckets = React.lazy(() => import('./Pages/SmartSavingsBuckets'));
const CashFlow = React.lazy(() => import('./Pages/CashFlow'));
const Bills = React.lazy(() => import('./Pages/Bills'));
const Marketplace = React.lazy(() => import('./Pages/Marketplace'));
const Receipts = React.lazy(() => import('./Pages/Receipts'));
const Taxes = React.lazy(() => import('./Pages/Taxes'));
const Upgrade = React.lazy(() => import('./Pages/Upgrade'));
const Analytics = React.lazy(() => import('./Pages/Analytics'));
const PlaidAccounts = React.lazy(() => import('./Pages/PlaidAccounts'));
const Transactions = React.lazy(() => import('./Pages/Transactions'));

// Import CSS
import './index.css';

function App() {
  return (
    <Router>
      <Layout>
        <React.Suspense fallback={null}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/chat" element={<ProtectedRoute><Chat /></ProtectedRoute>} />
          <Route path="/goals" element={<ProtectedRoute><Goals /></ProtectedRoute>} />
          <Route path="/smart-savings-buckets" element={<ProtectedRoute><SmartSavingsBuckets /></ProtectedRoute>} />
          <Route path="/cashflow" element={<ProtectedRoute><CashFlow /></ProtectedRoute>} />
          <Route path="/bills" element={<ProtectedRoute><Bills /></ProtectedRoute>} />
          <Route path="/marketplace" element={<ProtectedRoute requiredSubscription="premium"><Marketplace /></ProtectedRoute>} />
          <Route path="/receipts" element={<ProtectedRoute><Receipts /></ProtectedRoute>} />
          <Route path="/taxes" element={<ProtectedRoute><Taxes /></ProtectedRoute>} />
          <Route path="/analytics" element={<ProtectedRoute requiredSubscription="premium"><Analytics /></ProtectedRoute>} />
          <Route path="/accounts" element={<ProtectedRoute requiredSubscription="premium"><PlaidAccounts /></ProtectedRoute>} />
          <Route path="/transactions" element={<ProtectedRoute><Transactions /></ProtectedRoute>} />
          <Route path="/upgrade" element={<Upgrade />} />
        </Routes>
        </React.Suspense>
      </Layout>
    </Router>
  );
}

export default App;
