import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function OnboardingStep2() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto px-6 pt-8 pb-24">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">How Your AI CFO Works</h1>
            <p className="text-sm text-gray-500 mt-1">Understanding automation and intelligence</p>
          </div>
          <div className="text-xs px-3 py-1 rounded-full bg-purple-100 text-purple-700 group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-purple-200/50 hover:bg-purple-200">Step 2 of 7</div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-purple-200 overflow-hidden mb-6">
          <div className="h-full bg-purple-600" style={{width: '35%'}} />
        </div>

        {/* Card Container */}
        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="px-8 py-10">
            <p className="text-gray-600 text-center max-w-4xl mx-auto">
              Your AI analyzes spending patterns, predicts cash flow, and automatically optimizes your
              finances 24/7.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
              {/* Split Engine */}
              <div className="rounded-2xl border border-purple-200 bg-purple-50 p-6 hover:shadow-lg hover:border-purple-300 transition-all duration-300 cursor-pointer">
                <div className="flex items-start gap-3">
                  <div className="text-purple-600 text-xl">🕘</div>
                  <div>
                    <div className="font-semibold text-gray-900">Split Engine</div>
                    <p className="text-sm text-gray-600 mt-1">
                      Automatically divides every paycheck into bills, savings, and spending buckets based on your goals and spending patterns.
                    </p>
                    <div className="inline-block mt-3 text-xs px-2 py-1 rounded-full bg-purple-100 text-purple-700">Always Active</div>
                  </div>
                </div>
              </div>

              {/* Cash Flow Forecasting */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 hover:shadow-lg hover:border-emerald-300 transition-all duration-300 cursor-pointer">
                <div className="flex items-start gap-3">
                  <div className="text-emerald-600 text-xl">📈</div>
                  <div>
                    <div className="font-semibold text-gray-900">Cash Flow Forecasting</div>
                    <p className="text-sm text-gray-600 mt-1">
                      Predicts your future cash flow using machine learning, helping you avoid surprises and plan ahead.
                    </p>
                    <div className="inline-block mt-3 text-xs px-2 py-1 rounded-full bg-emerald-100 text-emerald-700">94% Accuracy</div>
                  </div>
                </div>
              </div>

              {/* Goal Automation */}
              <div className="rounded-2xl border border-cyan-200 bg-cyan-50 p-6 hover:shadow-lg hover:border-cyan-300 transition-all duration-300 cursor-pointer">
                <div className="flex items-start gap-3">
                  <div className="text-cyan-600 text-xl">🎯</div>
                  <div>
                    <div className="font-semibold text-gray-900">Goal Automation</div>
                    <p className="text-sm text-gray-600 mt-1">
                      Creates separate savings buckets for each goal and automatically transfers money based on your priorities.
                    </p>
                    <div className="inline-block mt-3 text-xs px-2 py-1 rounded-full bg-cyan-100 text-cyan-700">Smart Transfers</div>
                  </div>
                </div>
              </div>

              {/* Behavioral Nudges */}
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 hover:shadow-lg hover:border-amber-300 transition-all duration-300 cursor-pointer">
                <div className="flex items-start gap-3">
                  <div className="text-amber-600 text-xl">✨</div>
                  <div>
                    <div className="font-semibold text-gray-900">Behavioral Nudges</div>
                    <p className="text-sm text-gray-600 mt-1">
                      Sends smart reminders and suggestions to help you build healthy financial habits and avoid overspending.
                    </p>
                    <div className="inline-block mt-3 text-xs px-2 py-1 rounded-full bg-amber-100 text-amber-700">Personalized</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="fixed left-0 right-0 bottom-0 border-t border-gray-200 bg-white">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => navigate('/onboarding/step-1')} className="text-sm text-gray-500 hover:text-gray-700">Back</button>
              <button onClick={() => navigate('/app')} className="text-sm text-gray-500 hover:text-gray-700">Skip Setup</button>
            </div>
            <button
              onClick={() => navigate('/onboarding/step-3')}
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


