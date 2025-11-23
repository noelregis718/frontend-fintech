import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Mail,
  CheckCircle,
  AlertCircle,
  Loader
} from 'lucide-react';
import { AuthService } from '../services/api/authService';
import { useAuth } from '../services/auth/AuthContext';
import { getOnboardingRedirectRoute } from '../services/storage/onboardingStorage';
import { trackOnboardingProgress } from '../utils/onboardingProgress';
import toast from 'react-hot-toast';

export default function VerifyEmail() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, refreshUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState('');
  const [verificationStatus, setVerificationStatus] = useState('pending'); // pending, success, error
  const [errorMessage, setErrorMessage] = useState('');

  // Extract token from URL on component mount
  useEffect(() => {
    const tokenFromUrl = searchParams.get('token');
    if (tokenFromUrl) {
      setToken(tokenFromUrl);
      // Auto-verify email when token is present
      handleEmailVerification(tokenFromUrl);
    } else {
      setVerificationStatus('error');
      setErrorMessage('Invalid or missing verification token');
    }
  }, [searchParams]);

  const handleEmailVerification = async (verificationToken) => {
    setLoading(true);
    setVerificationStatus('pending');

    try {
      const response = await AuthService.verifyEmail({
        token: verificationToken
      });

      // Display success message from backend
      const message = response?.data?.message || 'Email verified successfully';
      toast.success(message);

      setVerificationStatus('success');

      // Refresh user data to get updated email_verified status
      if (refreshUser) {
        await refreshUser();
      }

      // Track onboarding progress - user should start at step1 after verification
      if (user) {
        await trackOnboardingProgress('step1', user, false);
      }

      // Redirect based on onboarding status after successful verification
      setTimeout(() => {
        // If user is logged in and has onboarding data, redirect to appropriate onboarding step
        if (user) {
          const redirectRoute = getOnboardingRedirectRoute(user);
          navigate(redirectRoute);
        } else {
          // If not logged in, redirect to signin page
          navigate('/signup?tab=signin');
        }
      }, 2000);

    } catch (error) {
      const errorMessage = error?.response?.data?.message || error?.message || 'Failed to verify email';
      toast.error(errorMessage);

      setVerificationStatus('error');
      setErrorMessage(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleRetryVerification = () => {
    if (token) {
      handleEmailVerification(token);
    }
  };

  const handleBackToLogin = () => {
    navigate('/signup?tab=signin');
  };

  const handleResendVerification = () => {
    // This would typically require the user's email
    // For now, redirect to signup page
    navigate('/signup?tab=signup');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Back Button */}
        <button
          onClick={handleBackToLogin}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-800 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm font-medium">Back to Login</span>
        </button>

        {/* Email Verification Card */}
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
          {/* Header */}
          <div className="text-center mb-8">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${verificationStatus === 'success' ? 'bg-green-100' :
                verificationStatus === 'error' ? 'bg-red-100' : 'bg-purple-100'
              }`}>
              {verificationStatus === 'success' ? (
                <CheckCircle className="w-8 h-8 text-green-600" />
              ) : verificationStatus === 'error' ? (
                <AlertCircle className="w-8 h-8 text-red-600" />
              ) : loading ? (
                <Loader className="w-8 h-8 text-purple-600 animate-spin" />
              ) : (
                <Mail className="w-8 h-8 text-purple-600" />
              )}
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              {verificationStatus === 'success' ? 'Email Verified!' :
                verificationStatus === 'error' ? 'Verification Failed' : 'Verifying Email'}
            </h1>
            <p className="text-gray-600">
              {verificationStatus === 'success' ? 'Your email has been successfully verified' :
                verificationStatus === 'error' ? 'We encountered an issue verifying your email' :
                  'Please wait while we verify your email address'}
            </p>
          </div>

          {/* Status Content */}
          <div className="space-y-6">
            {verificationStatus === 'pending' && (
              <div className="text-center">
                <div className="flex items-center justify-center gap-2 text-purple-600 mb-4">
                  <Loader className="w-5 h-5 animate-spin" />
                  <span className="text-sm font-medium">Verifying your email...</span>
                </div>
                <p className="text-sm text-gray-600">
                  This may take a few moments. Please don't close this page.
                </p>
              </div>
            )}

            {verificationStatus === 'success' && (
              <div className="text-center space-y-4">
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center justify-center gap-2 text-green-600 mb-2">
                    <CheckCircle className="w-5 h-5" />
                    <span className="font-medium">Verification Successful</span>
                  </div>
                  <p className="text-sm text-green-700">
                    Your email has been verified successfully. {user ? 'Redirecting you back to complete your account setup...' : 'You can now sign in to your account.'}
                  </p>
                </div>
                <p className="text-sm text-gray-600">
                  {user ? 'Redirecting to onboarding...' : 'Redirecting to login page...'}
                </p>
              </div>
            )}

            {verificationStatus === 'error' && (
              <div className="space-y-4">
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center justify-center gap-2 text-red-600 mb-2">
                    <AlertCircle className="w-5 h-5" />
                    <span className="font-medium">Verification Failed</span>
                  </div>
                  <p className="text-sm text-red-700">
                    {errorMessage}
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="space-y-3">
                  <button
                    onClick={handleRetryVerification}
                    className="w-full py-3 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-purple-900 transition-all text-sm shadow-lg hover:shadow-xl"
                  >
                    Try Again
                  </button>

                  <button
                    onClick={handleResendVerification}
                    className="w-full py-3 bg-gray-100 text-gray-700 rounded-lg font-semibold hover:bg-gray-200 transition-all text-sm"
                  >
                    Resend Verification Email
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="mt-6 text-center">
            <p className="text-xs text-gray-600">
              Need help?{' '}
              <button
                onClick={handleBackToLogin}
                className="text-purple-600 hover:text-purple-700 font-medium"
              >
                Contact support
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
