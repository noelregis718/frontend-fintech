import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function OnboardingStep3() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto px-6 pt-8 pb-24">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Connect Your Financial Accounts</h1>
            <p className="text-sm text-gray-500 mt-1">Secure, encrypted, and private</p>
          </div>
          <div className="text-xs px-3 py-1 rounded-full bg-purple-100 text-purple-700">Step 3 of 7</div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-purple-200 overflow-hidden mb-6">
          <div className="h-full bg-purple-600" style={{width: '45%'}} />
        </div>

        {/* Card Container */}
        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="px-8 py-10 text-center">
            <p className="text-gray-600 max-w-3xl mx-auto">
              We use bank-level security to safely connect your accounts and provide real-time insights.
            </p>

            {/* Center Lock Icon */}
            <div className="flex items-center justify-center mt-8 mb-6">
              <div className="w-20 h-20 rounded-2xl bg-purple-600/90 flex items-center justify-center text-white text-2xl">🔒</div>
            </div>

            {/* Security badges */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center mb-8">
              <div>
                <div className="text-emerald-600 text-xl mb-2">✔</div>
                <div className="text-sm text-gray-900 font-medium">256-bit Encryption</div>
              </div>
              <div>
                <div className="text-emerald-600 text-xl mb-2">✔</div>
                <div className="text-sm text-gray-900 font-medium">Read-Only Access</div>
              </div>
              <div>
                <div className="text-emerald-600 text-xl mb-2">✔</div>
                <div className="text-sm text-gray-900 font-medium">SOC2 Compliant</div>
              </div>
            </div>

            {/* Connect Accounts Panel */}
            <div className="rounded-2xl border border-purple-200 bg-purple-50 text-left p-6 max-w-3xl mx-auto">
              <div className="flex items-center gap-2 text-gray-800 font-semibold">
                <span>▤</span>
                <span>Connect Your Accounts</span>
              </div>
              <p className="text-sm text-gray-600 mt-2">
                We'll securely connect to your bank accounts to provide real-time insights and automation.
                We never store your banking credentials.
              </p>

              {/* Bank options */}
              <div className="space-y-3 mt-4">
                <button className="w-full text-left rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm hover:bg-gray-50 flex items-center gap-3">
                  <span className="inline-block w-6 h-6 rounded bg-gray-200" />
                  <span>Chase Bank</span>
                </button>
                <button className="w-full text-left rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm hover:bg-gray-50 flex items-center gap-3">
                  <span className="inline-block w-6 h-6 rounded bg-gray-200" />
                  <span>Bank of America</span>
                </button>
                <button className="w-full text-left rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm hover:bg-gray-50 flex items-center gap-3">
                  <span className="inline-block w-6 h-6 rounded bg-gray-200" />
                  <span>Other Banks (2000+ supported)</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="fixed left-0 right-0 bottom-0 border-t border-gray-200 bg-white">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => navigate('/onboarding/step-2')} className="text-sm text-gray-500 hover:text-gray-700">Back</button>
              <button className="text-sm text-gray-500 hover:text-gray-700">Skip Setup</button>
            </div>
            <button onClick={() => navigate('/onboarding/step-4')} className="inline-flex items-center justify-center px-5 py-2 rounded-lg bg-purple-700 text-white text-sm font-semibold hover:bg-purple-800">
              Continue<span className="ml-2">→</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


