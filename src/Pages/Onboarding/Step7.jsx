import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, ArrowRight } from 'lucide-react';

export default function OnboardingStep7() {
  const navigate = useNavigate();

  const handleComplete = () => {
    // Mark onboarding as completed
    localStorage.setItem('ankfin_onboarding_completed', 'true');
    navigate('/app');
  };

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto px-6 pt-8 pb-24">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Setup Complete!</h1>
            <p className="text-sm text-gray-500 mt-1">You're all set to start your financial journey</p>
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
            {/* Success Icon - Smaller */}
            <div className="flex items-center justify-center mb-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="w-10 h-10 text-green-600" />
              </div>
            </div>

            <h2 className="text-xl font-bold text-gray-900 mb-2">Welcome to AnkFin!</h2>
            <p className="text-gray-600 max-w-xl mx-auto mb-6">
              Your AI-powered financial assistant is now ready to help you achieve your financial goals.
            </p>

            {/* Compact Success Message */}
            <div className="bg-green-50 rounded-lg p-4 border border-green-200 mb-6 max-w-md mx-auto">
              <div className="flex items-center justify-center gap-2 text-green-700">
                <CheckCircle className="w-5 h-5" />
                <span className="text-sm font-medium">Setup completed successfully!</span>
              </div>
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
              className="inline-flex items-center justify-center px-5 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-purple-800 text-white text-sm font-semibold hover:from-purple-700 hover:to-purple-900 transition-all"
            >
              Go to Dashboard
              <ArrowRight className="w-4 h-4 ml-2" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
