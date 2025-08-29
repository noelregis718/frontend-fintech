import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function OnboardingStep1() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto px-6 pt-8 pb-24">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Welcome to Your Financial Operating System</h1>
            <p className="text-sm text-gray-500 mt-1">Meet your AI CFO that never sleeps</p>
          </div>
          <div className="text-xs px-3 py-1 rounded-full bg-purple-100 text-purple-700">Step 1 of 7</div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-purple-200 overflow-hidden mb-6">
          <div className="h-full w-1/4 bg-purple-600" />
        </div>

        {/* Card Container */}
        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="px-8 py-10 text-center">
            <p className="text-gray-600 max-w-3xl mx-auto">
              Ankfin is designed to think with you by forecasting cash flow, automating savings, and
              managing money proactively.
            </p>

            {/* Center Icon */}
            <div className="flex items-center justify-center mt-8 mb-6">
              <div className="w-20 h-20 rounded-2xl bg-purple-600/90 flex items-center justify-center text-white text-2xl">
                🤖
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
              <button onClick={() => navigate('/app')} className="text-sm text-gray-500 hover:text-gray-700">Skip Setup</button>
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


