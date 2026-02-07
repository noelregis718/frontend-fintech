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
      <div className="max-w-6xl mx-auto px-6 pt-12 pb-20">
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Welcome to Your Financial Operating System</h1>
            <p className="text-sm text-gray-500 mt-1">Meet your AI CFO that never sleeps</p>
          </div>
          <div className="text-xs px-3 py-1 rounded-full bg-purple-100 text-purple-700 group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-purple-200/50 hover:bg-purple-200">Step 1 of 7</div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-purple-200 overflow-hidden mb-8">
          <div className="h-full bg-purple-600 transition-all duration-300" style={{ width: '14.3%' }} />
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
              <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                <Shield className="w-24 h-24 text-purple-600" />
              </div>

              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center">
                  <Shield className="w-4 h-4 text-purple-600" />
                </div>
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

              <div className="mt-6 flex items-center gap-3 p-4 bg-white rounded-2xl border border-slate-100 shadow-sm cursor-pointer" onClick={() => setHasConsented(!hasConsented)}>
                <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${hasConsented ? 'bg-purple-600 border-purple-600' : 'bg-white border-gray-300'}`}>
                  {hasConsented && <CheckCircle className="w-4 h-4 text-white" />}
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
              <button onClick={() => navigate(-1)} className="text-sm text-gray-500 hover:text-gray-700">Back</button>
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
            <div className="relative p-8">
              {/* Header */}
              <div className="flex items-start gap-5 mb-6">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center flex-shrink-0 shadow-lg shadow-purple-200">
                  <Mail className="w-8 h-8 text-white" />
                </div>
                <div className="flex-1 pt-1">
                  <p className="text-xs font-bold text-purple-600 uppercase tracking-wider mb-2">VERIFY YOUR EMAIL</p>
                  <h2 className="text-xl font-bold text-gray-900 leading-tight">
                    Check <span className="text-purple-600">{user?.email || 'your inbox'}</span> to confirm your account
                  </h2>
                </div>
              </div>

              {/* Description */}
              <div className="bg-gray-50 rounded-xl p-4 mb-6 border border-gray-100">
                <p className="text-sm text-gray-700 leading-relaxed">
                  We&apos;ve sent a verification link to your email. Click the button inside that email to activate your AnkFin account.
                  You&apos;ll need to verify before continuing with onboarding.
                </p>
              </div>

              {/* Resend Button */}
              <div className="space-y-4">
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
                  className="w-full inline-flex items-center justify-center px-6 py-3.5 rounded-xl bg-gradient-to-r from-purple-600 via-purple-700 to-indigo-600 text-white text-sm font-bold hover:from-purple-700 hover:via-purple-800 hover:to-indigo-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-purple-200 hover:shadow-xl hover:shadow-purple-300 hover:scale-[1.02] active:scale-[0.98]"
                >
                  {resendState.loading ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Mail className="w-4 h-4 mr-2" />
                      Resend verification email
                    </>
                  )}
                </button>

                <p className="text-xs text-gray-500 text-center">
                  Didn&apos;t get the email? Check spam or promotions folders.
                </p>
              </div>

              {/* Status Messages */}
              {resendState.status === 'success' && (
                <div className="flex items-center gap-3 text-sm text-green-700 mt-5 p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl border border-green-200 shadow-sm animate-in slide-in-from-top-2 duration-200">
                  <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  </div>
                  <span className="font-medium">{resendState.message}</span>
                </div>
              )}
              {resendState.status === 'error' && (
                <div className="flex items-center gap-3 text-sm text-red-700 mt-5 p-4 bg-gradient-to-r from-red-50 to-rose-50 rounded-xl border border-red-200 shadow-sm animate-in slide-in-from-top-2 duration-200">
                  <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                  </div>
                  <span className="font-medium">{resendState.message}</span>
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


