import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../services/auth/AuthContext';
import { hasCompletedOnboarding, getOnboardingRedirectRoute } from '../../services/storage/onboardingStorage';
import { trackOnboardingProgress } from '../../utils/onboardingProgress';
import userService from '../../services/api/userService';
import { Bot, Mail, CheckCircle, AlertTriangle, Loader2, X, Shield } from 'lucide-react';
import { AuthService } from '../../services/api/authService';
import toast from 'react-hot-toast';
import { createPortal } from 'react-dom';

export default function OnboardingStep1() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(true);
  const [currentStep, setCurrentStep] = useState('step1');
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [resendState, setResendState] = useState({
    loading: false,
    status: null,
    message: ''
  });
  const [hasConsented, setHasConsented] = useState(false);

  // Check if email is verified and show modal if not
  useEffect(() => {
    if (user && !user.emailVerified && !user.email_verified) {
      setShowVerificationModal(true);
    }
  }, [user]);

  // Fetch onboarding progress and redirect if needed
  useEffect(() => {
    const checkProgress = async () => {
      if (!isAuthenticated || !user) {
        console.log('🚫 User not authenticated, redirecting to signup');
        navigate('/signup?tab=signup');
        return;
      }

      try {
        // Fetch current onboarding progress from backend
        const progressResponse = await userService.getOnboardingProgress();

        if (progressResponse.success && progressResponse.data) {
          const { currentStep: step, completed } = progressResponse.data;
          setCurrentStep(step || 'step1');

          // If onboarding is completed, go to dashboard
          if (completed || progressResponse.data?.completed === true) {
            console.log('✅ Onboarding already completed — redirecting to dashboard');
            navigate('/app');
            return;
          }

          // If user is on a different step, redirect them
          if (step && step !== 'step1' && step !== 'email_verified') {
            const redirectRoute = getOnboardingRedirectRoute(user, progressResponse.data);
            console.log(`🔄 User is on ${step}, redirecting to ${redirectRoute}`);
            navigate(redirectRoute);
            return;
          }
        }
      } catch (error) {
        console.error('❌ Failed to fetch onboarding progress:', error);
        // Fallback: check local data
        const completed = hasCompletedOnboarding(user) || user?.onboardingCompleted || user?.onboarding_completed;
        if (completed) {
          navigate('/app');
          return;
        }
      } finally {
        setLoading(false);
      }
    };

    checkProgress();
  }, [isAuthenticated, user, navigate, location]);

  // Show loading while checking authentication and progress
  if (!isAuthenticated || !user || loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto px-6 pt-6 pb-20">
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Welcome to Your Financial Operating System</h1>
            <p className="text-sm text-gray-500 mt-1">Meet your AI CFO that never sleeps</p>
          </div>
          <div className="text-xs px-3 py-1 rounded-full bg-purple-100 text-purple-700 group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-purple-200/50 hover:bg-purple-200">Step 1 of 6</div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-purple-200 overflow-hidden mb-8">
          <div className="h-full bg-purple-600 transition-all duration-300" style={{ width: '16.6%' }} />
        </div>

        {/* Card Container */}
        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="px-8 py-12 text-center">
            <p className="text-base text-gray-600 max-w-3xl mx-auto">
              AnkFin is designed to think with you by forecasting cash flow, automating savings, and
              managing money proactively.
            </p>


            {/* Feature Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
              {/* AI-Powered */}
              <div className="rounded-2xl border border-purple-200 bg-purple-50 p-6 text-center hover:shadow-lg hover:border-purple-300 transition-all duration-300 cursor-pointer">
                <div className="font-semibold text-gray-900">AI-Powered</div>
                <div className="text-sm text-gray-600 mt-2">Smart forecasting and optimization</div>
              </div>

              {/* Automated */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center hover:shadow-lg hover:border-emerald-300 transition-all duration-300 cursor-pointer">
                <div className="font-semibold text-gray-900">Automated</div>
                <div className="text-sm text-gray-600 mt-2">Hands-off money management</div>
              </div>

              {/* Secure */}
              <div className="rounded-2xl border border-cyan-200 bg-cyan-50 p-6 text-center hover:shadow-lg hover:border-cyan-300 transition-all duration-300 cursor-pointer">
                <div className="font-semibold text-gray-900">Secure</div>
                <div className="text-sm text-gray-600 mt-2">Bank-level security & privacy</div>
              </div>
            </div>

            {/* Premium Data Consent Section */}
            <div className="mt-10 p-8 rounded-3xl bg-slate-50 border border-slate-200 text-left relative overflow-hidden group hover:border-purple-200 transition-all duration-500 shadow-sm hover:shadow-xl hover:-translate-y-1">

              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                Data Connectivity & Privacy Consent
              </h3>

              <div className="space-y-4 text-sm text-gray-600 leading-relaxed">
                <p>
                  To provide you with real-time financial insights and automated account management, AnkFin utilizes world-class infrastructure:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm transition-all hover:shadow-md">
                    <span className="block font-bold text-gray-900 mb-1">Financial Data (Plaid)</span>
                    We connect securely to your bank via <span className="text-purple-600 font-medium">Plaid</span> to analyze transactions and identify recurring patterns. Your credentials are never stored on our servers.
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm transition-all hover:shadow-md">
                    <span className="block font-bold text-gray-900 mb-1">Banking Services (Unit)</span>
                    We partner with <span className="text-indigo-600 font-medium">Unit</span> to provide modern banking features, secure KYC verification, and integrated financial operations.
                  </div>
                </div>

                <p className="pt-2">
                  By continuing, you acknowledge that you have read and agree to our <span className="text-purple-600 cursor-pointer hover:underline font-medium">Terms of Service</span> and <span className="text-purple-600 cursor-pointer hover:underline font-medium">Privacy Policy</span>, and you consent to sharing necessary data with our partners for these purposes.
                </p>
              </div>

              <div className="mt-8 flex items-center gap-4 p-5 bg-white rounded-2xl border border-slate-100 shadow-sm cursor-pointer hover:border-purple-200 transition-all group/consent" onClick={() => setHasConsented(!hasConsented)}>
                <div className={`w-6 h-6 rounded-md border-2 flex items-center justify-center transition-all duration-300 ${hasConsented ? 'bg-purple-600 border-purple-600 shadow-lg shadow-purple-200 scale-110' : 'bg-slate-50 border-slate-200'}`}>
                  {hasConsented && (
                    <svg className="w-4 h-4 text-white animate-in zoom-in-50 duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={4}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
                <span className={`text-sm font-medium transition-colors ${hasConsented ? 'text-gray-900' : 'text-gray-500'}`}>
                  I consent to the connection and processing of my financial data by Plaid and Unit.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="fixed left-0 right-0 bottom-0 border-t border-gray-200 bg-white">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => navigate('/signup?tab=signup')} className="text-sm text-gray-500 hover:text-gray-700">Back</button>
            </div>
            <button
              onClick={async () => {
                // Track progress before navigating
                if (user) {
                  await trackOnboardingProgress('step2', user, false);
                }
                navigate('/onboarding/step-2');
              }}
              disabled={!hasConsented}
              className={`inline-flex items-center justify-center px-6 py-2.5 rounded-xl text-white text-sm font-bold shadow-lg transition-all duration-300 ${hasConsented
                ? 'bg-gradient-to-r from-purple-600 via-purple-700 to-indigo-600 hover:shadow-purple-200 hover:scale-[1.02] active:scale-[0.98]'
                : 'bg-gray-400 cursor-not-allowed grayscale'
                }`}
            >
              Continue
              <span className="ml-2">→</span>
            </button>
          </div>
        </div>
      </div>

      {/* Email Verification Modal */}
      {showVerificationModal && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200"
          onClick={() => setShowVerificationModal(false)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl w-full max-w-md relative border border-gray-100 animate-in zoom-in-95 duration-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Decorative gradient background */}
            <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-br from-purple-50 via-indigo-50 to-purple-50 opacity-50"></div>

            {/* Close Button */}
            <button
              onClick={() => setShowVerificationModal(false)}
              className="absolute top-5 right-5 p-2 text-gray-400 hover:text-gray-700 hover:bg-white/80 rounded-full transition-all duration-200 z-10 shadow-sm hover:shadow-md"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Content */}
            <div className="relative p-10">
              {/* Header */}
              <div className="text-center mb-8">
                <p className="text-[11px] font-black text-purple-600 uppercase tracking-[0.2em] mb-3">Verify Your Email</p>
                <h2 className="text-2xl font-black text-slate-900 mb-2 leading-tight">
                  Check <span className="text-purple-600">{user?.email || 'your inbox'}</span>
                </h2>
                <p className="text-lg font-bold text-slate-500">to confirm your account</p>
              </div>

              {/* Description */}
              <div className="bg-slate-50 rounded-2xl p-6 mb-8 border border-slate-100/50 shadow-sm inner-shadow">
                <p className="text-[14px] text-slate-600 leading-relaxed font-medium text-center">
                  We&apos;ve sent a verification link to your email. Click the button inside that email to activate your account and continue your onboarding.
                </p>
              </div>

              {/* Resend Button */}
              <div className="space-y-6">
                <button
                  onClick={async () => {
                    if (!user?.email) {
                      toast.error('Missing email address for verification. Please sign out and try again.');
                      return;
                    }
                    setResendState({ loading: true, status: null, message: '' });
                    try {
                      const response = await AuthService.resendVerification({ email: user.email });
                      const message = response?.data?.message || 'Verification email resent successfully.';
                      setResendState({ loading: false, status: 'success', message });
                      toast.success(message);
                    } catch (error) {
                      const message = error?.response?.data?.message || error?.message || 'Failed to resend verification email';
                      setResendState({ loading: false, status: 'error', message });
                      toast.error(message);
                    }
                  }}
                  disabled={resendState.loading}
                  className="w-full inline-flex items-center justify-center px-8 py-4 rounded-md bg-slate-300 text-slate-900 text-sm font-black hover:bg-slate-400 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed border border-slate-400 shadow-sm hover:shadow-md hover:scale-[1.01] active:scale-[0.99]"
                >
                  {resendState.loading ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-3 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    'Resend verification email'
                  )}
                </button>

                <p className="text-[11px] text-slate-400 text-center font-bold uppercase tracking-wider">
                  Didn&apos;t get the email? Check spam or promotions.
                </p>
              </div>

              {/* Status Messages - Modernized */}
              {resendState.status === 'success' && (
                <div className="flex items-center gap-3 text-sm text-emerald-700 mt-8 p-4 bg-emerald-50 rounded-2xl border border-emerald-100 shadow-sm animate-in fade-in slide-in-from-top-4 duration-500">
                  <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                    <CheckCircle className="w-5 h-5 text-emerald-600" />
                  </div>
                  <span className="font-bold">{resendState.message}</span>
                </div>
              )}
              {resendState.status === 'error' && (
                <div className="flex items-center gap-3 text-sm text-rose-700 mt-8 p-4 bg-rose-50 rounded-2xl border border-rose-100 shadow-sm animate-in fade-in slide-in-from-top-4 duration-500">
                  <div className="w-8 h-8 rounded-full bg-rose-100 flex items-center justify-center flex-shrink-0">
                    <AlertTriangle className="w-5 h-5 text-rose-600" />
                  </div>
                  <span className="font-bold">{resendState.message}</span>
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}


