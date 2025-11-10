import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../services/auth/AuthContext';
import { hasCompletedOnboarding } from '../../services/storage/onboardingStorage';
import { Bot, Mail, CheckCircle, AlertTriangle, Loader2 } from 'lucide-react';
import { AuthService } from '../../services/api/authService';
import toast from 'react-hot-toast';

export default function OnboardingStep1() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const [resendState, setResendState] = useState({
    loading: false,
    status: null,
    message: ''
  });

  // Redirect logic:
  // - If not authenticated: go to signup
  // - If authenticated AND onboarding already completed: go to dashboard
  useEffect(() => {
    if (!isAuthenticated || !user) {
      console.log('🚫 User not authenticated, redirecting to signup');
      navigate('/signup?tab=signup');
      return;
    }

    const completed = hasCompletedOnboarding(user) || user?.onboardingCompleted || user?.onboarding_completed;
    if (completed) {
      console.log('✅ Onboarding already completed — redirecting to dashboard');
      navigate('/app');
      return;
    }
  }, [isAuthenticated, user, navigate, location]);

  // Show loading while checking authentication
  if (!isAuthenticated || !user) {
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
          <div className="h-full w-1/4 bg-purple-600" />
        </div>

        {/* Card Container */}
        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="px-8 py-12 text-center">
            <p className="text-base text-gray-600 max-w-3xl mx-auto">
              Ankfin is designed to think with you by forecasting cash flow, automating savings, and
              managing money proactively.
            </p>

            {/* Email Verification Reminder */}
            <div className="mt-8 mb-10 max-w-3xl mx-auto">
              <div className="rounded-2xl border border-purple-200 bg-purple-50 p-6 text-left shadow-sm">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-white border border-purple-200 flex items-center justify-center">
                    <Mail className="w-6 h-6 text-purple-600" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <div>
                      <p className="text-sm font-semibold text-purple-700 uppercase tracking-wide">Verify your email</p>
                      <h2 className="text-lg font-semibold text-gray-900">Check {user?.email || 'your inbox'} to confirm your account</h2>
                    </div>
                    <p className="text-sm text-gray-600">
                      We&apos;ve sent a verification link to your email. Click the button inside that email to activate your Ankfin account.
                      You&apos;ll need to verify before continuing with onboarding.
                    </p>
                    <div className="flex flex-wrap items-center gap-3 mt-4">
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
                        className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-purple-800 text-white text-sm font-semibold hover:from-purple-700 hover:to-purple-900 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {resendState.loading ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Sending...
                          </>
                        ) : (
                          'Resend verification email'
                        )}
                      </button>
                      <p className="text-xs text-gray-500">
                        Didn&apos;t get the email? Check spam or promotions folders.
                      </p>
                    </div>
                    {resendState.status === 'success' && (
                      <div className="flex items-center gap-2 text-sm text-green-600 mt-3">
                        <CheckCircle className="w-4 h-4" />
                        <span>{resendState.message}</span>
                      </div>
                    )}
                    {resendState.status === 'error' && (
                      <div className="flex items-center gap-2 text-sm text-red-600 mt-3">
                        <AlertTriangle className="w-4 h-4" />
                        <span>{resendState.message}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Center Icon */}
            <div className="flex items-center justify-center mt-8 mb-6">
              <div className="w-20 h-20 rounded-2xl flex items-center justify-center">
                <Bot className="w-10 h-10 text-purple-600" />
              </div>
            </div>

            {/* Feature Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
              {/* AI-Powered */}
              <div className="rounded-2xl border border-purple-200 bg-purple-50 p-6 text-center hover:shadow-lg hover:border-purple-300 transition-all duration-300 cursor-pointer">
                <div className="text-purple-600 text-2xl mb-3">🧠</div>
                <div className="font-semibold text-gray-900">AI-Powered</div>
                <div className="text-sm text-gray-600 mt-2">Smart forecasting and optimization</div>
              </div>

              {/* Automated */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center hover:shadow-lg hover:border-emerald-300 transition-all duration-300 cursor-pointer">
                <div className="text-emerald-600 text-2xl mb-3">⚡</div>
                <div className="font-semibold text-gray-900">Automated</div>
                <div className="text-sm text-gray-600 mt-2">Hands-off money management</div>
              </div>

              {/* Secure */}
              <div className="rounded-2xl border border-cyan-200 bg-cyan-50 p-6 text-center hover:shadow-lg hover:border-cyan-300 transition-all duration-300 cursor-pointer">
                <div className="text-cyan-600 text-2xl mb-3">🛡️</div>
                <div className="font-semibold text-gray-900">Secure</div>
                <div className="text-sm text-gray-600 mt-2">Bank-level security & privacy</div>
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
              onClick={() => navigate('/onboarding/step-2')}
              className="inline-flex items-center justify-center px-5 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-purple-800 text-white text-sm font-semibold hover:from-purple-700 hover:to-purple-900 transition-all"
            >
              Continue
              <span className="ml-2">→</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


