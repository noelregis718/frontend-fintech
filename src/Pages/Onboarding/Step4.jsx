import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function OnboardingStep4() {
  const navigate = useNavigate();
  const [monthlyIncome, setMonthlyIncome] = useState('5,000');
  const [payFrequency, setPayFrequency] = useState('Monthly');
  const [risk, setRisk] = useState('Moderate – Balanced approach');

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto px-6 pt-8 pb-24">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Tell Us About Your Income</h1>
            <p className="text-sm text-gray-500 mt-1">Help us understand your financial situation</p>
          </div>
          <div className="text-xs px-3 py-1 rounded-full bg-purple-100 text-purple-700">Step 4 of 7</div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-purple-200 overflow-hidden mb-6">
          <div className="h-full bg-purple-600" style={{width: '58%'}} />
        </div>

        {/* Card Container */}
        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="px-8 py-10">
            <p className="text-center text-gray-600 mb-10">This helps our AI create accurate forecasts and optimize your money allocation.</p>

            <div className="max-w-lg mx-auto space-y-6">
              {/* Monthly Income */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Monthly Income</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">$</span>
                  <input
                    type="text"
                    value={monthlyIncome}
                    onChange={(e) => setMonthlyIncome(e.target.value)}
                    className="w-full pl-7 pr-10 py-3 rounded-lg border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">○</span>
                </div>
              </div>

              {/* Pay Frequency */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Pay Frequency</label>
                <div className="relative">
                  <select
                    value={payFrequency}
                    onChange={(e) => setPayFrequency(e.target.value)}
                    className="appearance-none w-full pr-8 pl-4 py-3 rounded-lg border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option>Weekly</option>
                    <option>Bi-Weekly</option>
                    <option>Monthly</option>
                    <option>Semi-Monthly</option>
                  </select>
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">▾</span>
                </div>
              </div>

              {/* Risk Tolerance */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Risk Tolerance</label>
                <div className="relative">
                  <select
                    value={risk}
                    onChange={(e) => setRisk(e.target.value)}
                    className="appearance-none w-full pr-8 pl-4 py-3 rounded-lg border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option>Conservative – Safety first</option>
                    <option>Moderate – Balanced approach</option>
                    <option>Aggressive – Higher risk, higher reward</option>
                  </select>
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">▾</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="fixed left-0 right-0 bottom-0 border-t border-gray-200 bg-white">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => navigate('/onboarding/step-3')} className="text-sm text-gray-500 hover:text-gray-700">Back</button>
              <button onClick={() => navigate('/app')} className="text-sm text-gray-500 hover:text-gray-700">Skip Setup</button>
            </div>
            <button onClick={() => navigate('/onboarding/step-5')} className="inline-flex items-center justify-center px-5 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-purple-800 text-white text-sm font-semibold hover:from-purple-700 hover:to-purple-900 transition-all">Continue<span className="ml-2">→</span></button>
          </div>
        </div>
      </div>
    </div>
  );
}


