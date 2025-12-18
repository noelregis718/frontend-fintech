import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Shield,
  CheckCircle,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { AuthService } from '../services/api/authService';
import { setToken, setRefreshToken } from '../services/storage/tokenStorage';
import tokenRefreshService from '../services/auth/tokenRefreshService';
import { extractTokensFromResponse } from '../utils/tokenUtils';
import { useAuth } from '../services/auth/AuthContext';
import toast from 'react-hot-toast';

export default function VerifyOTP() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { dispatch } = useAuth();
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [sessionToken, setSessionToken] = useState('');
  const [error, setError] = useState('');

  // Extract sessionToken from URL on component mount
  useEffect(() => {
    const tokenFromUrl = searchParams.get('sessionToken');
    if (tokenFromUrl) {
      setSessionToken(tokenFromUrl);
    } else {
      // If no session token, redirect back to login
      toast.error('Invalid session. Please try logging in again.');
      setTimeout(() => {
        navigate('/signup?tab=signin');
      }, 2000);
    }
  }, [searchParams, navigate]);

  const handleOTPVerification = async (e) => {
    e.preventDefault();
    
    if (!otpCode || otpCode.length !== 6) {
      setError('Please enter a valid 6-digit code');
      toast.error('Please enter a valid 6-digit code');
      return;
    }

    if (!sessionToken) {
      setError('Session token not found. Please try logging in again.');
      toast.error('Session token not found. Please try logging in again.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await AuthService.verify2FA(otpCode, sessionToken);
      
      // Extract tokens from verification response
      const { accessToken: token, refreshToken: refresh, user } = extractTokensFromResponse(res);
      
      if (!token) {
        throw new Error('Invalid server response - no access token found');
      }
      
      // Store tokens
      setToken(token);
      if (refresh) {
        setRefreshToken(refresh);
      }
      
      // Start automatic token refresh
      tokenRefreshService.resetTimer();
      
      // Update auth context if dispatch is available
      if (dispatch) {
        dispatch({ type: 'LOGIN_SUCCESS', payload: { user, token } });
      }
      
      toast.success('Two-factor authentication verified successfully');
      
      // Redirect to onboarding step 1 after successful verification
      setTimeout(() => {
        navigate('/onboarding/step-1');
      }, 1000);
      
    } catch (e) {
      const backendMessage = e?.response?.data?.error?.message || e?.response?.data?.message || e?.message || '2FA verification failed';
      setError(backendMessage);
      toast.error(backendMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (!sessionToken) {
      toast.error('Session token not found. Please try logging in again.');
      return;
    }

    setResendLoading(true);
    try {
      const res = await AuthService.resend2FA(sessionToken);
      const message = res?.data?.message || res?.data?.data?.message || 'Verification code resent successfully';
      toast.success(message);
    } catch (e) {
      const backendMessage = e?.response?.data?.error?.message || e?.response?.data?.message || e?.message || 'Failed to resend verification code';
      toast.error(backendMessage);
    } finally {
      setResendLoading(false);
    }
  };

  const handleBackToLogin = () => {
    navigate('/signup?tab=signin');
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

        {/* OTP Verification Card */}
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-full bg-purple-100 flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-purple-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Two-Factor Authentication
            </h1>
            <p className="text-gray-600">
              Enter the 6-digit code from your authenticator app
            </p>
          </div>

          {/* Info Box */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <p className="text-sm text-gray-700 mb-2">
              Enter the 6-digit code from your authenticator app
            </p>
            <p className="text-xs text-gray-600">
              Please check your authenticator app for the verification code.
            </p>
          </div>

          {/* OTP Form */}
          <form onSubmit={handleOTPVerification} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Verification Code
              </label>
              <input
                type="text"
                value={otpCode}
                onChange={(e) => {
                  // Only allow numbers and limit to 6 digits
                  const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                  setOtpCode(value);
                  setError(''); // Clear error when user types
                }}
                onKeyDown={(e) => {
                  // Trigger verify when Enter is pressed and code is 6 digits
                  if (e.key === 'Enter' && otpCode.length === 6 && !loading) {
                    e.preventDefault();
                    handleOTPVerification(e);
                  }
                }}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-center text-2xl tracking-widest font-semibold"
                placeholder="000000"
                maxLength="6"
                autoFocus
                disabled={loading}
              />
              {error && (
                <p className="mt-2 text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-4 h-4" />
                  {error}
                </p>
              )}
            </div>

            {/* Resend Button */}
            <div className="text-center">
              <button
                type="button"
                onClick={handleResendOTP}
                disabled={resendLoading || !sessionToken}
                className="text-sm text-purple-600 hover:text-purple-800 underline disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mx-auto"
              >
                {resendLoading ? (
                  <>
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Sending...
                  </>
                ) : (
                  "Didn't receive the code? Resend"
                )}
              </button>
            </div>

            {/* Verify Button */}
            <button
              type="submit"
              disabled={loading || otpCode.length !== 6 || !sessionToken}
              className="w-full py-3 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-purple-900 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Verifying...
                </>
              ) : (
                'Verify'
              )}
            </button>
          </form>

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

