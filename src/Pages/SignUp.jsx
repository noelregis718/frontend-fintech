import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  ArrowLeft, 
  Shield, 
  Lock, 
  Globe, 
  Eye,
  EyeOff,
  CheckCircle,
  X,
  Loader2
} from 'lucide-react';
import { AuthService } from '../services/api/authService';
import { useAuth } from '../services/auth/AuthContext';
import { setToken as persistToken, setRefreshToken } from '../services/storage/tokenStorage';
import { setStoredUser } from '../services/storage/userStorage';
import tokenRefreshService from '../services/auth/tokenRefreshService';
import { extractTokensFromResponse } from '../utils/tokenUtils';
import { hasCompletedOnboarding, getOnboardingRedirectRoute } from '../services/storage/onboardingStorage';
import userService from '../services/api/userService';
import toast from 'react-hot-toast';

export default function SignUp() {
  const navigate = useNavigate();
  const location = useLocation();
  const { dispatch } = useAuth();
  const [activeTab, setActiveTab] = useState('signin'); // 'signup' or 'signin' - Default to Sign In tab for demo
  const [loading, setLoading] = useState(false);
  const [forgotPasswordLoading, setForgotPasswordLoading] = useState(false);
  const [resendVerificationLoading, setResendVerificationLoading] = useState(false);
  
  // Check if user came from sign in button or signup button
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    if (searchParams.get('tab') === 'signin') {
      setActiveTab('signin');
    } else if (searchParams.get('tab') === 'signup') {
      setActiveTab('signup');
    }
    // Default is already set to 'signin' in useState
  }, [location]);
  
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: 'testdemo@ankfin.com', // Pre-fill with working demo credentials
    password: 'Demo123!' // Pre-fill with working demo credentials
  });
  const [showPassword, setShowPassword] = useState(false);
  
  // 2FA verification state
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [twoFACode, setTwoFACode] = useState('');
  const [sessionToken, setSessionToken] = useState('');
  const [twoFALoading, setTwoFALoading] = useState(false);
  const [resend2FALoading, setResend2FALoading] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleForgotPassword = async () => {
    const email = formData.email?.trim();
    if (!email) {
      toast.error('Enter your email first');
      return;
    }

    setForgotPasswordLoading(true);
    try {
      const response = await AuthService.forgotPassword({ email });
      const message = response?.data?.message || 'If an account with that email exists, a reset link has been sent.';
      toast.success(message);
      setTimeout(() => {
        toast.success('Please check your email for the reset link');
      }, 2000);
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Failed to request password reset');
    } finally {
      setForgotPasswordLoading(false);
    }
  };

  const handleResendVerification = async () => {
    const email = formData.email?.trim();
    if (!email) {
      toast.error('Enter your email first');
      return;
    }

    setResendVerificationLoading(true);
    try {
      const response = await AuthService.resendVerification({ email });
      const message = response?.data?.message || 'Verification email sent';
      toast.success(message);
      setTimeout(() => {
        toast.success('Check your inbox for the verification link');
      }, 2000);
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Failed to resend verification email');
    } finally {
      setResendVerificationLoading(false);
    }
  };

  const validatePassword = (password) => {
    const minLength = password.length >= 8;
    const hasLower = /[a-z]/.test(password);
    const hasUpper = /[A-Z]/.test(password);
    const hasNumber = /\d/.test(password);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    
    return minLength && hasLower && hasUpper && hasNumber && hasSpecial;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
            try {
          console.log('🔍 SignUp Component - Starting authentication:', {
            activeTab,
            email: formData.email,
            apiUrl: process.env.REACT_APP_API_URL,
            msw: process.env.REACT_APP_MSW
          });
          
          if (activeTab === 'signup') {
        // Validate password for signup
        if (!validatePassword(formData.password)) {
          toast.error('Password must be at least 8 characters with uppercase, lowercase, number, and special character');
          setLoading(false);
          return;
        }

        // Handle signup
        const signupData = {
          fullName: `${formData.firstName} ${formData.lastName}`,
          email: formData.email,
          password: formData.password,
          acceptTerms: true
        };
        
        console.log('🔄 Attempting signup with:', signupData.email);
        const response = await AuthService.register(signupData);
        
        // Extract token and user data from response for new users
        const { accessToken: token, refreshToken, user } = extractTokensFromResponse(response);
        
        console.log('🔄 SignUp - Token extraction result:', {
          hasAccessToken: !!token,
          hasRefreshToken: !!refreshToken,
          accessTokenLength: token?.length || 0,
          refreshTokenLength: refreshToken?.length || 0
        });
        
        if (token) {
          // Store tokens and update auth context for new user
          persistToken(token);
          if (refreshToken) {
            console.log('🔄 SignUp - Storing refresh token');
            setRefreshToken(refreshToken);
          } else {
            console.warn('⚠️ SignUp - No refresh token to store');
          }
          tokenRefreshService.resetTimer();
          dispatch({ type: 'LOGIN_SUCCESS', payload: { user, token } });
          if (user) {
            setStoredUser(user);
          }
          
          toast.success('Account created successfully! Welcome to AnkFin!');
          
          // Show email verification message
          setTimeout(() => {
            toast.success('Please check your email to verify your account');
          }, 2000);
          
          // New users ALWAYS go through onboarding flow
          console.log('🆕 New user signup - directing to onboarding');
          navigate('/onboarding/step-1');
        } else {
          // Fallback: if no token, switch to sign in tab
          toast.success('Account created successfully! Please sign in.');
          setActiveTab('signin');
        }
        
                } else {
            // Handle signin
            const loginData = {
              email: formData.email,
              password: formData.password
            };

            console.log('🔄 Attempting login with:', loginData.email);
            console.log('🔍 Login data:', loginData);
            console.log('🔍 AuthService.login about to be called');
            
            const response = await AuthService.login(loginData);
            console.log('🔍 AuthService.login response:', response);
        
        // Check if 2FA is required
        const responseData = response?.data?.data || response?.data;
        const requires2FA = responseData?.requires2FA || responseData?.requires_2fa || responseData?.sessionToken;
        const sessionTokenFromResponse = responseData?.sessionToken || responseData?.session_token;
        
        if (requires2FA && sessionTokenFromResponse) {
          // Store session token and show 2FA modal
          setSessionToken(sessionTokenFromResponse);
          setShow2FAModal(true);
          setLoading(false);
          return;
        }
        
        // Extract token and user data from response
        const { accessToken: token, refreshToken, user } = extractTokensFromResponse(response);
        
        console.log('🔄 Login - Token extraction result:', {
          hasAccessToken: !!token,
          hasRefreshToken: !!refreshToken,
          accessTokenLength: token?.length || 0,
          refreshTokenLength: refreshToken?.length || 0
        });
        
        if (token) {
          // Store tokens and update auth context
          persistToken(token);
          if (refreshToken) {
            console.log('🔄 Login - Storing refresh token');
            setRefreshToken(refreshToken);
          } else {
            console.warn('⚠️ Login - No refresh token to store');
          }
          tokenRefreshService.resetTimer();
          dispatch({ type: 'LOGIN_SUCCESS', payload: { user, token } });
          if (user) {
            setStoredUser(user);
          }
          
          toast.success('Login successful!');
          
          // Check onboarding progress and redirect accordingly
          try {
            // Fetch onboarding progress from backend
            const progressResponse = await userService.getOnboardingProgress();
            
            console.log('🔄 Onboarding progress check:', {
              currentStep: progressResponse.data?.currentStep,
              completed: progressResponse.data?.completed,
              emailVerified: progressResponse.data?.emailVerified
            });
            
            // If onboarding is completed, always go to dashboard
            if (progressResponse.data?.completed === true) {
              console.log('✅ Onboarding completed - redirecting to dashboard');
              navigate('/app');
              return;
            }
            
            // Otherwise, determine the correct route based on progress
            const redirectRoute = getOnboardingRedirectRoute(user, progressResponse.data);
            
            console.log('🔄 Redirecting to:', redirectRoute);
            navigate(redirectRoute);
          } catch (error) {
            console.error('❌ Failed to check onboarding progress:', error);
            // Fallback: check if onboarding is completed
            if (hasCompletedOnboarding(user) || user?.onboardingCompleted || user?.onboarding_completed) {
              console.log('✅ Onboarding completed (fallback) - redirecting to dashboard');
              navigate('/app');
            } else {
              console.log('🔄 No onboarding data - redirecting to step 1');
              navigate('/onboarding/step-1');
            }
          }
        } else {
          throw new Error('No token received from server');
        }
      }
            } catch (error) {
          // Check if error indicates 2FA is required
          const errorData = error?.response?.data;
          const requires2FA = errorData?.requires2FA || errorData?.requires_2fa;
          const sessionTokenFromError = errorData?.sessionToken || errorData?.session_token;
          
          if (requires2FA && sessionTokenFromError) {
            setSessionToken(sessionTokenFromError);
            setShow2FAModal(true);
            setLoading(false);
            return;
          }
          
          console.error('❌ Authentication error:', error);
          console.error('❌ Error details:', {
            message: error.message,
            status: error.response?.status,
            statusText: error.response?.statusText,
            data: error.response?.data,
            config: error.config
          });
          
          const backendMessage =
            error.response?.data?.error?.message ||
            error.response?.data?.message ||
            error.message;
          
          // Handle specific error cases for login
          if (activeTab === 'signin') {
            const status = error.response?.status;
            let messageToShow = backendMessage;

            if (!messageToShow) {
              if (status === 401) {
                messageToShow = 'Invalid email or password. Please check your credentials.';
              } else if (status === 404) {
                messageToShow = 'No account found with this email address.';
              } else {
                messageToShow = error?.message || 'Login failed. Please try again.';
              }
            }

            toast.error(messageToShow);
          } else {
            // For signup errors, use toast
            const errorMessage = backendMessage || 'Authentication failed';
            toast.error(errorMessage);
          }
    } finally {
      setLoading(false);
    }
  };

  const handle2FAVerify = async () => {
    if (!twoFACode || twoFACode.length !== 6) {
      toast.error('Please enter a valid 6-digit code');
      return;
    }

    setTwoFALoading(true);
    try {
      const res = await AuthService.verify2FA(twoFACode, sessionToken);
      
      // Extract tokens from verification response
      const { accessToken: token, refreshToken, user } = extractTokensFromResponse(res);
      
      if (!token) {
        throw new Error('Invalid server response - no access token found');
      }
      
      persistToken(token);
      if (refreshToken) {
        setRefreshToken(refreshToken);
      }
      
      tokenRefreshService.resetTimer();
      dispatch({ type: 'LOGIN_SUCCESS', payload: { user, token } });
      if (user) {
        setStoredUser(user);
      }
      
      toast.success('Two-factor authentication verified successfully');
      setShow2FAModal(false);
      setTwoFACode('');
      setSessionToken('');
      navigate('/app');
    } catch (e) {
      const backendMessage = e?.response?.data?.error?.message || e?.response?.data?.message || e?.message || '2FA verification failed';
      toast.error(backendMessage);
    } finally {
      setTwoFALoading(false);
    }
  };

  const handle2FACancel = () => {
    setShow2FAModal(false);
    setTwoFACode('');
    setSessionToken('');
  };

  const handleResend2FA = async () => {
    if (!sessionToken) {
      toast.error('Session token not found. Please try logging in again.');
      return;
    }

    setResend2FALoading(true);
    try {
      const res = await AuthService.resend2FA(sessionToken);
      const message = res?.data?.message || res?.data?.data?.message || 'Verification code resent successfully';
      toast.success(message);
    } catch (e) {
      const backendMessage = e?.response?.data?.error?.message || e?.response?.data?.message || e?.message || 'Failed to resend verification code';
      toast.error(backendMessage);
    } finally {
      setResend2FALoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Main Content */}
      <div className="flex min-h-screen">
        {/* Left Column - Promotional Content */}
        <div className="hidden lg:flex lg:w-1/2 bg-white p-12">
          <div className="max-w-md ml-auto">
            {/* Back to Home Link */}
            <button 
              onClick={() => navigate('/')}
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors mb-6"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="text-sm">Back to Home</span>
            </button>

            {/* Brand Identity */}
            <div className="flex items-center space-x-2 mb-6">
              <img src="/ankfin-logo.png" alt="Ankfin" className="w-16 h-16 object-contain" />
              <div>
                <h1 className="text-2xl font-bold" style={{color: '#5E4184'}}>Ankfin</h1>
                <p className="text-xs text-gray-500 text-left">AI CFO</p>
              </div>
            </div>

            {/* Main Headline */}
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Welcome to Your Financial Operating System
            </h2>

            {/* Description */}
            <p className="text-base text-gray-600 mb-8 leading-relaxed">
              Join thousands who've automated their finances with AI-powered insights and proactive money management.
            </p>

            {/* Key Features/Benefits */}
            <div className="space-y-4 mb-8">
              {/* Bank-Level Security */}
              <div className="flex items-start space-x-3">
                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 group cursor-pointer transition-all duration-300 hover:scale-110 hover:shadow-lg hover:shadow-green-200/50 hover:bg-green-200">
                  <Shield className="w-5 h-5 text-green-600 group-hover:text-green-800 transition-all duration-300 group-hover:animate-pulse" />
                </div>
                <div>
                  <p className="text-base text-gray-900 font-medium">Bank-Level Security</p>
                  <p className="text-sm text-gray-600">256-bit encryption.</p>
                </div>
              </div>

              {/* Non-Custodial */}
              <div className="flex items-start space-x-3">
                <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0 group cursor-pointer transition-all duration-300 hover:scale-110 hover:shadow-lg hover:shadow-purple-200/50 hover:bg-purple-200">
                  <Lock className="w-5 h-5 text-purple-600 group-hover:text-purple-800 transition-all duration-300 group-hover:animate-pulse" />
                </div>
                <div>
                  <p className="text-base text-gray-900 font-medium">Non-Custodial</p>
                  <p className="text-sm text-gray-600">Your money stays in your bank accounts.</p>
                </div>
              </div>
            </div>

            {/* Average User Results Card */}
            <div className="bg-purple-100 rounded-xl p-6 hover:bg-purple-200 transition-all duration-300 cursor-pointer shadow-lg hover:shadow-xl">
              <h3 className="font-bold text-gray-900 mb-4 text-base">Average User Results</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-2xl font-bold text-purple-600">$1,547</div>
                  <div className="text-sm text-gray-600">More saved monthly</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-600">18%</div>
                  <div className="text-sm text-gray-600">Efficiency increase</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Sign Up/Sign In Form */}
        <div className="w-full lg:w-1/2 flex items-start justify-center pt-16 pb-8 px-8 bg-purple-50">
          <div className="w-full max-w-lg">
            {/* Form Container */}
            <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 p-6">
              {/* Top Navigation/Toggle */}
              <div className="flex mb-6 bg-gray-100 rounded-xl p-1">
                <button 
                  onClick={() => setActiveTab('signup')}
                  className={`flex-1 py-3 px-4 text-base font-semibold rounded-lg transition-all duration-300 ${
                    activeTab === 'signup' 
                      ? 'bg-gradient-to-r from-purple-600 to-purple-800 text-white shadow-lg' 
                      : 'text-gray-700 hover:text-gray-900'
                  }`}
                >
                  Create Account
                </button>
                <button 
                  onClick={() => setActiveTab('signin')}
                  className={`flex-1 py-3 px-4 text-base font-semibold rounded-lg transition-all duration-300 ${
                    activeTab === 'signin' 
                      ? 'bg-gradient-to-r from-purple-600 to-purple-800 text-white shadow-lg' 
                      : 'text-gray-700 hover:text-gray-900'
                  }`}
                >
                  Sign In
                </button>
              </div>

              {activeTab === 'signup' ? (
                <>
                  {/* Sign Up Form */}
                  <h2 className="text-xl font-bold text-gray-900 mb-2">Create Your Account</h2>
                  <p className="text-sm text-gray-600 mb-6">Get started with your AI CFO in under 3 minutes.</p>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Name Fields Row */}
                    <div className="grid grid-cols-2 gap-4">
                      {/* First Name Field */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          First Name
                        </label>
                        <input
                          type="text"
                          name="firstName"
                          value={formData.firstName}
                          onChange={handleInputChange}
                          placeholder="Enter your first name"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                          required
                        />
                      </div>

                      {/* Last Name Field */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Last Name
                        </label>
                        <input
                          type="text"
                          name="lastName"
                          value={formData.lastName}
                          onChange={handleInputChange}
                          placeholder="Enter your last name"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                          required
                        />
                      </div>
                    </div>

                    {/* Email Address Field */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Email Address
                      </label>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        placeholder="Enter your email address"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                        required
                      />
                    </div>

                    {/* Password Field */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Password
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? "text" : "password"}
                          name="password"
                          value={formData.password}
                          onChange={handleInputChange}
                          placeholder="Enter a strong password (8+ chars, Aa1!)"
                          className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                          required
                          minLength={8}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-purple-900 transition-all text-sm shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading ? 'Creating Account...' : 'Create Account & Start'}
                    </button>

                    {/* Resend Verification */}
                    <div className="text-center">
                      <button
                        type="button"
                        onClick={handleResendVerification}
                        className="text-sm text-purple-700 hover:text-purple-800 font-medium"
                        disabled={loading || resendVerificationLoading}
                      >
                        {resendVerificationLoading ? 'Resending verification…' : 'Resend verification email'}
                      </button>
                    </div>

                    {/* Legal Disclaimer */}
                    <p className="text-xs text-gray-600 text-center">
                      By continuing, you agree to our{' '}
                      <a href="#terms" className="text-purple-600 hover:text-purple-700 font-medium">
                        Terms of Service
                      </a>{' '}
                      and{' '}
                      <a href="#privacy" className="text-purple-600 hover:text-purple-700 font-medium">
                        Privacy Policy
                      </a>
                      .
                    </p>
                  </form>
                </>
              ) : (
                <>
                  {/* Sign In Form */}
                  <h2 className="text-xl font-bold text-gray-900 mb-2">Sign in to your account</h2>
                  <p className="text-sm text-gray-600 mb-6">Use your email and password to continue.</p>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Email Address Field */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Email Address
                      </label>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm border-gray-300"
                        required
                      />
                    </div>

                    {/* Password Field */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Password
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? "text" : "password"}
                          name="password"
                          value={formData.password}
                          onChange={handleInputChange}
                          placeholder="Enter your password"
                    className="w-full px-3 py-2 pr-10 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm border-gray-300"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-purple-900 transition-all text-sm shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading ? 'Signing In...' : 'Sign in'}
                    </button>
                    <div className="text-right mt-2">
                      <button
                        type="button"
                        onClick={handleForgotPassword}
                        className="text-sm text-purple-700 hover:text-purple-800 font-medium"
                        disabled={loading || forgotPasswordLoading || resendVerificationLoading}
                      >
                        Forgot password?
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2FA Verification Modal */}
      {show2FAModal && createPortal(
        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
            onClick={handle2FACancel}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                    <Shield className="w-5 h-5 text-purple-600" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900">Two-Factor Authentication</h3>
                </div>
                <button 
                  onClick={handle2FACancel}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm text-gray-700 mb-2">
                    Enter the 6-digit code from your authenticator app
                  </p>
                  <p className="text-xs text-gray-600">
                    Please check your authenticator app for the verification code.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Verification Code
                  </label>
                  <input
                    type="text"
                    value={twoFACode}
                    onChange={(e) => {
                      // Only allow numbers and limit to 6 digits
                      const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                      setTwoFACode(value);
                    }}
                    onKeyDown={(e) => {
                      // Trigger verify when Enter is pressed and code is 6 digits
                      if (e.key === 'Enter' && twoFACode.length === 6 && !twoFALoading) {
                        e.preventDefault();
                        handle2FAVerify();
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm text-center text-lg tracking-widest"
                    placeholder="000000"
                    maxLength="6"
                    autoFocus
                  />
                  <div className="text-center mt-3">
                    <button
                      type="button"
                      onClick={handleResend2FA}
                      disabled={resend2FALoading}
                      className="text-sm text-purple-600 hover:text-purple-800 underline disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1 mx-auto"
                    >
                      {resend2FALoading ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" />
                          Sending...
                        </>
                      ) : (
                        "Didn't receive the code? Resend"
                      )}
                    </button>
                  </div>
                </div>
              </div>
              
              <div className="flex gap-3 mt-6">
                <button
                  onClick={handle2FACancel}
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-lg hover:from-gray-600 hover:to-gray-700 transition-all shadow-sm hover:shadow-md text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handle2FAVerify}
                  disabled={twoFALoading || twoFACode.length !== 6}
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {twoFALoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    'Verify'
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}
