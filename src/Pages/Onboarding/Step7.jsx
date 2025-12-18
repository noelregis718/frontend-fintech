import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../services/auth/AuthContext';
import { hasCompletedOnboarding, getOnboardingRedirectRoute } from '../../services/storage/onboardingStorage';
import { trackOnboardingProgress } from '../../utils/onboardingProgress';
import userService from '../../services/api/userService';
import { CheckCircle, ArrowRight, Target } from 'lucide-react';

export default function OnboardingStep7() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [checkingProgress, setCheckingProgress] = useState(true);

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
          if (step && step !== 'step7' && step !== 'completed') {
            const redirectRoute = getOnboardingRedirectRoute(user, progressResponse.data);
            if (redirectRoute !== '/onboarding/step-7') {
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
        setCheckingProgress(false);
      }
    };

    checkProgress();
  }, [isAuthenticated, user, navigate]);

  const handleComplete = async () => {
    try {
      // Mark onboarding as completed
      if (user) {
        // Update backend
        const response = await trackOnboardingProgress('completed', user, true);
        
        // Also try the completeOnboarding method
        await userService.completeOnboarding();
        
        console.log('✅ Onboarding marked as completed');
      }
      
      // Navigate to dashboard
      navigate('/app');
    } catch (error) {
      console.error('❌ Failed to complete onboarding:', error);
      // Still navigate even if tracking fails
      navigate('/app');
    }
  };

  if (checkingProgress) {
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
      <div className="max-w-6xl mx-auto px-6 pt-10 pb-16">
        {/* Header */}
        <div className="flex items-start justify-between mb-5">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">You're All Set!</h1>
            <p className="text-sm text-gray-500 mt-1">Your AI CFO is now active</p>
          </div>
          <div className="text-xs px-3 py-1 rounded-full bg-purple-100 text-purple-700 group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-purple-200/50 hover:bg-purple-200">Step 7 of 7</div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-purple-200 overflow-hidden mb-6">
          <div className="h-full bg-purple-600" style={{width: '100%'}} />
        </div>

        {/* Main Content - Compact Design */}
        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="px-8 py-10 text-center">
            {/* Introductory Message */}
            <p className="text-base text-gray-600 max-w-2xl mx-auto mb-6">
              Start chatting with your AI financial assistant and let automation handle the rest.
            </p>

            {/* Central Success Icon */}
            <div className="flex items-center justify-center mb-6">
              <div className="w-18 h-18 bg-teal-500 rounded-2xl flex items-center justify-center">
                <CheckCircle className="w-10 h-10 text-white" />
              </div>
            </div>

            {/* Feature Status Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-2xl mx-auto mb-6">
              {/* Split Engine Active Card */}
              <div className="bg-green-50 border border-green-200 rounded-xl p-5 text-center">
                <div className="flex justify-center mb-3">
                  <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center">
                    <CheckCircle className="w-5 h-5 text-white" />
                  </div>
                </div>
                <h3 className="font-bold text-gray-900 mb-2">Split Engine Active</h3>
                <p className="text-sm text-gray-600">Your paychecks will be automatically sorted</p>
              </div>

              {/* Goals Configured Card */}
              <div className="bg-purple-50 border border-purple-200 rounded-xl p-5 text-center">
                <div className="flex justify-center mb-3">
                  <div className="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center">
                    <Target className="w-5 h-5 text-white" />
                  </div>
                </div>
                <h3 className="font-bold text-gray-900 mb-2">Goals Configured</h3>
                <p className="text-sm text-gray-600">0 savings buckets created</p>
              </div>
            </div>

            {/* Call-to-Action Section */}
            <div className="bg-purple-50 border border-purple-200 rounded-xl p-5 max-w-3xl mx-auto">
              <h3 className="font-bold text-gray-900 mb-2">Start chatting with your AI CFO</h3>
              <p className="text-sm text-gray-600">
                Ask questions like "Can I afford dinner tonight?" or "How am I doing on my vacation fund?"
              </p>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="fixed left-0 right-0 bottom-0 border-t border-gray-200 bg-white">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => navigate('/onboarding/step-6')} 
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Back
              </button>
            </div>
            <button 
              onClick={handleComplete}
              className="inline-flex items-center justify-center px-6 py-3 rounded-lg bg-gradient-to-r from-purple-600 to-purple-800 text-white text-base font-semibold hover:from-purple-700 hover:to-purple-900 transition-all"
            >
              Complete Setup
              <ArrowRight className="w-5 h-5 ml-2" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
