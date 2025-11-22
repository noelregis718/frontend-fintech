import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../services/auth/AuthContext';
import { hasCompletedOnboarding, getOnboardingRedirectRoute } from '../../services/storage/onboardingStorage';
import { trackOnboardingProgress } from '../../utils/onboardingProgress';
import userService from '../../services/api/userService';
import { TrendingUp, Target, Sparkles, Clock } from 'lucide-react';

export default function OnboardingStep6() {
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
          if (step && step !== 'step6') {
            const redirectRoute = getOnboardingRedirectRoute(user, progressResponse.data);
            if (redirectRoute !== '/onboarding/step-6') {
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

  const features = [
    {
      icon: <Clock className="w-6 h-6" />,
      title: "Split Engine",
      description: "Automatically divides every paycheck into bills, savings, and spending buckets based on your goals and spending patterns.",
      tag: "Always Active",
      tagColor: "bg-purple-600 text-white",
      bgColor: "bg-purple-50",
      iconColor: "text-purple-600"
    },
    {
      icon: <TrendingUp className="w-6 h-6" />,
      title: "Cash Flow Forecasting",
      description: "Predicts your future cash flow using machine learning, helping you avoid surprises and plan ahead.",
      tag: "94% Accuracy",
      tagColor: "bg-green-600 text-white",
      bgColor: "bg-green-50",
      iconColor: "text-green-600"
    },
    {
      icon: <Target className="w-6 h-6" />,
      title: "Goal Automation",
      description: "Creates separate savings buckets for each goal and automatically transfers money based on your priorities.",
      tag: "Smart Transfers",
      tagColor: "bg-blue-600 text-white",
      bgColor: "bg-blue-50",
      iconColor: "text-blue-600"
    },
    {
      icon: <Sparkles className="w-6 h-6" />,
      title: "Behavioral Nudges",
      description: "Sends smart reminders and suggestions to help you build healthy financial habits and avoid overspending.",
      tag: "Personalized",
      tagColor: "bg-orange-600 text-white",
      bgColor: "bg-orange-50",
      iconColor: "text-orange-600"
    }
  ];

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
      <div className="max-w-6xl mx-auto px-6 pt-8 pb-16">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">How Your AI CFO Works</h1>
            <p className="text-sm text-gray-500 mt-1">Understanding automation and intelligence</p>
          </div>
          <div className="text-xs px-3 py-1 rounded-full bg-purple-100 text-purple-700 group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-purple-200/50 hover:bg-purple-200">Step 6 of 7</div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-purple-200 overflow-hidden mb-6">
          <div className="h-full bg-purple-600" style={{width: '85%'}} />
        </div>

        {/* Main Content - Compact Design */}
        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="px-8 py-8 text-center">
            <p className="text-base text-gray-600 max-w-2xl mx-auto mb-6">
              Your AI analyzes spending patterns, predicts cash flow, and automatically optimizes your finances 24/7.
            </p>

            {/* Compact Feature Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mx-auto">
              {features.map((feature, index) => (
                <div
                  key={index}
                  className={`${feature.bgColor} rounded-xl border border-gray-200 p-5 text-left transition-all duration-300 hover:shadow-md hover:scale-102`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 ${feature.bgColor} rounded-lg flex items-center justify-center ${feature.iconColor}`}>
                      {feature.icon}
                    </div>
                    <div className="flex-1">
                      <h3 className="text-base font-semibold text-gray-900 mb-1">{feature.title}</h3>
                      <p className="text-sm text-gray-600 mb-2">{feature.description}</p>
                      <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${feature.tagColor}`}>
                        {feature.tag}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="fixed left-0 right-0 bottom-0 border-t border-gray-200 bg-white">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => navigate('/onboarding/step-5')} 
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Back
              </button>
              <button 
                onClick={() => navigate('/app')} 
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Skip Setup
              </button>
            </div>
            <button 
              onClick={async () => {
                if (user) {
                  await trackOnboardingProgress('step6', user, false);
                }
                navigate('/onboarding/step-7');
              }}
              className="inline-flex items-center justify-center px-5 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-purple-800 text-white text-sm font-semibold hover:from-purple-700 hover:to-purple-900 transition-all"
            >
              Continue<span className="ml-2">→</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}