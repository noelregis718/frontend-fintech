import React, { Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import ProtectedRoute from './services/auth/ProtectedRoute';
import Layout from './Layout';
import AppLayout from './AppLayout';
import { FinancialDataProvider } from './contexts/FinancialDataContext';

// Lazy load pages
const LandingPage = React.lazy(() => import('./Pages/LandingPage'));
const Features = React.lazy(() => import('./Pages/Features'));
const Pricing = React.lazy(() => import('./Pages/Pricing'));
const Contact = React.lazy(() => import('./Pages/Contact'));
// const Login = React.lazy(() => import('./Pages/Login')); // Removed - using SignUp page for both sign up and sign in
const Register = React.lazy(() => import('./Pages/Register'));
const SignUp = React.lazy(() => import('./Pages/SignUp'));
const ResetPassword = React.lazy(() => import('./Pages/ResetPassword'));
const VerifyEmail = React.lazy(() => import('./Pages/VerifyEmail'));
const VerifyOTP = React.lazy(() => import('./Pages/VerifyOTP'));
const OnboardingStep1 = React.lazy(() => import('./Pages/Onboarding/Step1'));
const OnboardingStep2 = React.lazy(() => import('./Pages/Onboarding/Step2'));
const OnboardingStep3 = React.lazy(() => import('./Pages/Onboarding/Step3'));
const OnboardingStep4 = React.lazy(() => import('./Pages/Onboarding/Step4'));
const OnboardingStep5 = React.lazy(() => import('./Pages/Onboarding/Step5'));
const OnboardingStep6 = React.lazy(() => import('./Pages/Onboarding/Step6'));
const OnboardingStep7 = React.lazy(() => import('./Pages/Onboarding/Step7'));
const Dashboard = React.lazy(() => import('./Pages/Dashboard'));
const Transactions = React.lazy(() => import('./Pages/Transactions'));
const Bills = React.lazy(() => import('./Pages/Bills'));
const Goals = React.lazy(() => import('./Pages/Goals'));
const Analytics = React.lazy(() => import('./Pages/Analytics'));
const NewAnalytics = React.lazy(() => import('./Pages/NewAnalytics'));
// const Budget = React.lazy(() => import('./Pages/Budget')); // Replaced with BudgetDashboard
const BudgetDashboard = React.lazy(() => import('./Pages/BudgetDashboard'));
const Chat = React.lazy(() => import('./Pages/Chat'));
const PlaidAccounts = React.lazy(() => import('./Pages/PlaidAccounts'));
const Receipts = React.lazy(() => import('./Pages/Receipts'));
const ReceiptViewer = React.lazy(() => import('./Pages/ReceiptViewer'));
const SmartSavingsBuckets = React.lazy(() => import('./Pages/SmartSavingsBuckets'));
const Taxes = React.lazy(() => import('./Pages/Taxes'));
const Upgrade = React.lazy(() => import('./Pages/Upgrade'));
const UserPage = React.lazy(() => import('./Pages/User'));
const About = React.lazy(() => import('./Pages/About'));
const Privacy = React.lazy(() => import('./Pages/Privacy'));
const Terms = React.lazy(() => import('./Pages/Terms'));
const Security = React.lazy(() => import('./Pages/Security'));

function App() {
  return (
    <Router>
      <Suspense fallback={null}>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/features" element={<Features />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/about" element={<About />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/security" element={<Security />} />
          {/* <Route path="/login" element={<Login />} /> */} {/* Removed - using SignUp page for both sign up and sign in */}
          <Route path="/register" element={<Register />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/verify-otp" element={<VerifyOTP />} />
          <Route path="/onboarding/step-1" element={<OnboardingStep1 />} />
          <Route path="/onboarding/step-2" element={<OnboardingStep2 />} />
          <Route path="/onboarding/step-3" element={<OnboardingStep3 />} />
          <Route path="/onboarding/step-4" element={<OnboardingStep4 />} />
          <Route path="/onboarding/step-5" element={<OnboardingStep5 />} />
          <Route path="/onboarding/step-6" element={<OnboardingStep6 />} />
          <Route path="/onboarding/step-7" element={<OnboardingStep7 />} />

          {/* App Routes - Single Layout with nested routes */}
          <Route path="/app/*" element={<AppLayout />} />
          <Route path="/transactions/*" element={<AppLayout />} />
          <Route path="/bills/*" element={<AppLayout />} />
          <Route path="/goals/*" element={<AppLayout />} />
          <Route path="/analytics/*" element={<AppLayout />} />
          <Route path="/new-analytics/*" element={<AppLayout />} />
          <Route path="/cash-flow/*" element={<AppLayout />} />
          <Route path="/budget/*" element={<AppLayout />} />
          <Route path="/budget-dashboard/*" element={<AppLayout />} />
          <Route path="/chat/*" element={<AppLayout />} />
          <Route path="/plaid-accounts/*" element={<AppLayout />} />
          <Route path="/receipts/*" element={<AppLayout />} />
          <Route path="/receipt/:id" element={<ReceiptViewer />} />
          {/* Smart Savings Buckets route removed */}
          <Route path="/taxes/*" element={<AppLayout />} />
          <Route path="/upgrade/*" element={<AppLayout />} />
          <Route path="/user/*" element={<AppLayout />} />
        </Routes>
      </Suspense>
    </Router>
  );
}

export default App;
