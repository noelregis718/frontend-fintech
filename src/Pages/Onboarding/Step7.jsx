import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../services/auth/AuthContext';
import { markOnboardingCompleted } from '../../services/storage/onboardingStorage';
import userService from '../../services/api/userService';
import { CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function OnboardingStep7() {
  const navigate = useNavigate();
  const { user, dispatch } = useAuth();

  const handleCompleteSetup = async () => {
    try {
      console.log('🎉 Completing onboarding for user:', user?.email);
      
      const userId = user?.id || user?._id || user?.email;
      
      // Try to mark onboarding as completed on backend
      const result = await userService.completeOnboarding(userId);
      
      // Mark as completed locally (always do this as backup)
      if (userId) {
        markOnboardingCompleted(userId);
      }
      
      // Update user context to mark onboarding as completed
      if (user) {
        const updatedUser = { 
          ...user, 
          onboardingCompleted: true,
          onboarding_completed: true 
        };
        
        dispatch({ 
          type: 'UPDATE_USER', 
          payload: updatedUser
        });
      }
      
      if (result.fallback) {
        console.log('⚠️ Using local storage for onboarding completion (backend not available)');
      } else {
        console.log('✅ Onboarding marked as completed on backend');
      }
      
      toast.success('Welcome to AnkFin! Your setup is complete.');
      
      // Navigate to dashboard
      navigate('/app');
    } catch (error) {
      console.error('❌ Error completing onboarding:', error);
      
      // Even if there's an error, mark locally and continue
      const userId = user?.id || user?._id || user?.email;
      if (userId) {
        markOnboardingCompleted(userId);
      }
      
      toast.error('There was an issue completing setup. Redirecting to dashboard...');
      navigate('/app');
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto px-6 pt-8 pb-24">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">You're All Set!</h1>
            <p className="text-sm text-gray-500 mt-1">AI CFO is now active</p>
          </div>
          <div className="text-xs px-3 py-1 rounded-full bg-purple-100 text-purple-700 group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-purple-200/50 hover:bg-purple-200">Step 7 of 7</div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-purple-200 overflow-hidden mb-6">
          <div className="h-full bg-purple-600" style={{width: '100%'}} />
        </div>

        {/* Card Container */}
        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="px-8 py-10 text-center">
            <p className="text-gray-600 max-w-3xl mx-auto">
              Start chatting with your AI financial assistant and let automation handle the rest.
            </p>

            {/* Center Check Icon */}
            <div className="flex items-center justify-center mt-8 mb-8">
              <div className="w-24 h-24 rounded-3xl bg-green-500 flex items-center justify-center text-white shadow-lg">
                <CheckCircle className="w-14 h-14" />
              </div>
            </div>

            {/* Two status cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center hover:shadow-lg hover:border-emerald-300 transition-all duration-300 cursor-pointer">
                <div className="flex justify-center mb-2">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  </div>
                </div>
                <div className="font-semibold text-gray-900">Split Engine Active</div>
                <div className="text-sm text-gray-600 mt-2">Your paychecks will be automatically sorted</div>
              </div>
              <div className="rounded-2xl border border-purple-200 bg-purple-50 p-6 text-center hover:shadow-lg hover:border-purple-300 transition-all duration-300 cursor-pointer">
                <div className="text-purple-600 text-2xl mb-2">🎯</div>
                <div className="font-semibold text-gray-900">Goals Configured</div>
                <div className="text-sm text-gray-600 mt-2">0 savings buckets created</div>
              </div>
            </div>

            {/* Chat prompt banner */}
            <div className="rounded-2xl bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-100 mt-8 p-6 text-center hover:shadow-lg hover:border-purple-200 transition-all duration-300 cursor-pointer">
              <div className="font-semibold text-gray-900">Start chatting with your AI CFO</div>
              <div className="text-sm text-gray-600 mt-1">Ask questions like "Can I afford dinner tonight?" or "How am I doing on my vacation fund?"</div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="fixed left-0 right-0 bottom-0 border-t border-gray-200 bg-white">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => navigate('/onboarding/step-6')} className="text-sm text-gray-500 hover:text-gray-700">Back</button>
              <button onClick={() => navigate('/app')} className="text-sm text-gray-500 hover:text-gray-700">Skip Setup</button>
            </div>
            <button onClick={handleCompleteSetup} className="inline-flex items-center justify-center px-5 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-purple-800 text-white text-sm font-semibold hover:from-purple-700 hover:to-purple-900 transition-all">Complete Setup<span className="ml-2">→</span></button>
          </div>
        </div>
      </div>
    </div>
  );
}


