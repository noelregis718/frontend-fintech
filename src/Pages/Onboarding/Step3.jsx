import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, CheckCircle, Lock } from 'lucide-react';
import { toast } from 'react-hot-toast';
import PlaidLink from '../../components/plaid/PlaidLink';
import { useAuth } from '../../services/auth/AuthContext';
import { hasCompletedOnboarding, getOnboardingRedirectRoute } from '../../services/storage/onboardingStorage';
import { trackOnboardingProgress } from '../../utils/onboardingProgress';
import userService from '../../services/api/userService';
import { getProgressPercentage } from '../../utils/onboardingHelpers';
import { PlaidService } from '../../services/api/plaidService';

export default function OnboardingStep3() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  // Check for existing bank connections
  useEffect(() => {
    const checkExistingConnections = async () => {
      if (!isAuthenticated || !user) return;
      
      try {
        const response = await PlaidService.getItems();
        if (response.success && response.data) {
          // Check if there are any connected items
          let items = [];
          if (Array.isArray(response.data)) {
            items = response.data;
          } else if (response.data.items && Array.isArray(response.data.items)) {
            items = response.data.items;
          } else if (response.data.data && Array.isArray(response.data.data)) {
            items = response.data.data;
          }
          
          if (items && items.length > 0) {
            setIsConnected(true);
          }
        }
      } catch (error) {
        console.error('❌ Failed to check existing connections:', error);
      }
    };

    checkExistingConnections();
  }, [isAuthenticated, user]);

  // Fetch onboarding progress and redirect if needed
  useEffect(() => {
    const checkProgress = async () => {
      if (!isAuthenticated || !user) {
        navigate('/signup?tab=signup');
        return;
      }

      try {
        const progressResponse = await userService.getOnboardingProgress();
        
        if (progressResponse.success && progressResponse.data) {
          const { currentStep: step, completed } = progressResponse.data;

          if (completed || progressResponse.data?.completed === true) {
            navigate('/app');
            return;
          }

          // If user is on a different step, redirect them
          // Allow both step3 and bank_connected to stay on step3 page
          if (step && step !== 'step3' && step !== 'bank_connected') {
            const redirectRoute = getOnboardingRedirectRoute(user, progressResponse.data);
            if (redirectRoute !== '/onboarding/step-3') {
              navigate(redirectRoute);
              return;
            }
          }
          
          // If user has already connected bank and moved past step3, redirect to next step
          if (step === 'bank_connected' || (step && ['step4', 'step5', 'step6', 'step7'].includes(step))) {
            const redirectRoute = getOnboardingRedirectRoute(user, progressResponse.data);
            if (redirectRoute !== '/onboarding/step-3') {
              navigate(redirectRoute);
              return;
            }
          }
        }
      } catch (error) {
        console.error('❌ Failed to fetch onboarding progress:', error);
        const completed = hasCompletedOnboarding(user);
        if (completed) {
          navigate('/app');
          return;
        }
      } finally {
        setLoading(false);
      }
    };

    checkProgress();
  }, [isAuthenticated, user, navigate]);

  // Success handler for PlaidLink component
  const handlePlaidSuccess = async (data, metadata) => {
    console.log('✅ Plaid connection successful:', data, metadata);
    setIsConnected(true);
    toast.success(`Successfully connected ${metadata?.institution?.name || 'bank account'}! You can now continue to the next step.`);
    
    // Track bank connection progress - update to step4 since bank is now connected
    if (user) {
      await trackOnboardingProgress('step4', user, false);
    }
  };

  // Error handler for PlaidLink component
  const handlePlaidError = (error) => {
    console.error('❌ Plaid connection error:', error);
    setIsConnected(false);
    toast.error(`Failed to connect account: ${error?.message || error || 'Unknown error'}`);
  };

  // Exit handler for PlaidLink component
  const handlePlaidExit = (error, metadata) => {
    console.log('🚪 Plaid link exited:', error, metadata);
    if (error) {
      toast.error('Account connection was cancelled or failed');
    }
  };

  // Handle continue button click - requires bank connection
  const handleContinue = async () => {
    if (!isConnected) {
      toast.error('Please connect your bank account to continue.');
      return;
    }
    
    // Track step4 progress
    if (user) {
      await trackOnboardingProgress('step4', user, false);
    }
    navigate('/onboarding/step-4');
  };
  if (loading) {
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
      <div className="max-w-6xl mx-auto px-6 pt-8 pb-24">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Connect Your Financial Accounts</h1>
            <p className="text-sm text-gray-500 mt-1">Secure, encrypted, and private</p>
          </div>
          <div className="text-xs px-3 py-1 rounded-full bg-purple-100 text-purple-700 group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-purple-200/50 hover:bg-purple-200">Step 3 of 7</div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-purple-200 overflow-hidden mb-6">
          <div className="h-full bg-purple-600 transition-all duration-300" style={{width: '42.9%'}} />
        </div>

        {/* Card Container */}
        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="px-8 py-10 text-center">
            <p className="text-gray-600 max-w-3xl mx-auto">
              We use bank-level security to safely connect your accounts and provide real-time insights.
            </p>

            {/* Center Lock Icon */}
            <div className="flex items-center justify-center mt-8 mb-6">
              <div className="w-20 h-20 rounded-2xl flex items-center justify-center">
                <Lock className="w-10 h-10 text-purple-600" />
              </div>
            </div>

            {/* Security badges */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-center mb-8 max-w-md mx-auto">
              <div className="flex items-center justify-center space-x-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <div className="text-sm text-gray-900 font-medium">256-bit Encryption</div>
              </div>
              <div className="flex items-center justify-center space-x-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <div className="text-sm text-gray-900 font-medium">Read-Only Access</div>
              </div>
            </div>

            {/* Connect Accounts Panel */}
            <div className="rounded-2xl border border-purple-200 bg-purple-50 text-left p-6 max-w-3xl mx-auto">
              <div className="flex items-center gap-3 text-gray-800 font-semibold">
                <CreditCard className="w-5 h-5 text-purple-600" />
                <span>Connect Your Accounts</span>
              </div>
              <p className="text-sm text-gray-600 mt-2">
                We'll securely connect to your bank accounts to provide real-time insights and automation.
                We never store your banking credentials.
              </p>

              {/* Connect Account Button */}
              <div className="mt-6">
                {isConnected ? (
                  <div className="w-full bg-green-100 border border-green-200 text-green-800 py-3 px-6 rounded-lg font-semibold flex items-center justify-center">
                    <CheckCircle className="w-5 h-5 mr-2" />
                    Account Connected Successfully
                  </div>
                ) : (
                  <PlaidLink
                    onSuccess={handlePlaidSuccess}
                    onError={handlePlaidError}
                    onExit={handlePlaidExit}
                    className="w-full bg-gradient-to-r from-purple-600 to-purple-800 text-white py-3 px-6 rounded-lg font-semibold hover:from-purple-700 hover:to-purple-900 transition-all shadow-lg hover:shadow-xl"
                    buttonText="Connect Account"
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="fixed left-0 right-0 bottom-0 border-t border-gray-200 bg-white">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => navigate('/onboarding/step-2')} className="text-sm text-gray-500 hover:text-gray-700">Back</button>
            </div>
            <button 
              onClick={handleContinue} 
              disabled={!isConnected}
              className="inline-flex items-center justify-center px-5 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-purple-800 text-white text-sm font-semibold hover:from-purple-700 hover:to-purple-900 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Continue<span className="ml-2">→</span>
            </button>
          </div>
          {!isConnected && (
            <div className="max-w-6xl mx-auto px-6 pb-3 text-xs text-red-500">
              Please connect your bank account to continue.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


