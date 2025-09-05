import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, PiggyBank, Divide } from 'lucide-react';

function SplitRow({ icon, title, desc, percent, amount, color }) {
  const colorMap = {
    rose: 'bg-rose-100 text-rose-600',
    emerald: 'bg-emerald-100 text-emerald-600',
    indigo: 'bg-indigo-100 text-indigo-600',
    slate: 'bg-slate-100 text-slate-600',
  };
  const badge = colorMap[color || 'slate'];

  return (
    <div className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white px-5 py-4 hover:shadow-lg hover:border-gray-300 transition-all duration-300 cursor-pointer">
      <div className="flex items-start gap-3">
        <span className={`flex h-8 w-8 items-center justify-center rounded-full ${badge}`}>{icon}</span>
        <div>
          <div className="font-semibold text-gray-900">{title}</div>
          <div className="text-xs text-gray-500 mt-1">{desc}</div>
        </div>
      </div>
      <div className="text-right">
        <div className="text-sm font-semibold text-gray-900">{percent}</div>
        <div className="text-xs text-gray-500">{amount}</div>
      </div>
    </div>
  );
}

export default function OnboardingStep6() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto px-6 pt-8 pb-24">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Configure Your Split Engine</h1>
            <p className="text-sm text-gray-500 mt-1">Automatic money sorting</p>
          </div>
          <div className="text-xs px-3 py-1 rounded-full bg-purple-100 text-purple-700 group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-purple-200/50 hover:bg-purple-200">Step 6 of 7</div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-purple-200 overflow-hidden mb-6">
          <div className="h-full bg-purple-600" style={{width: '85%'}} />
        </div>

        {/* Card Container */}
        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="px-8 py-10 text-center">
            <p className="text-gray-600 max-w-3xl mx-auto">
              Every paycheck will be automatically divided into bills, savings, and spending buckets.
            </p>

            {/* Center Logo - Custom split engine logo */}
            <div className="flex items-center justify-center mt-8 mb-6">
              <div className="w-20 h-20 flex items-center justify-center">
                <img 
                  src="/789.png" 
                  alt="Split Engine" 
                  className="w-16 h-16 object-contain"
                />
              </div>
            </div>

            <p className="text-gray-600 mb-8">Configure how your paycheck should be automatically divided. You can adjust these anytime.</p>

            <div className="space-y-4 text-left max-w-3xl mx-auto">
              <SplitRow 
                icon={<CreditCard className="w-5 h-5" />}
                title="Bills & Essentials" 
                desc="Rent, utilities, groceries" 
                percent="50%" 
                amount="$2500" 
                color="rose" 
              />
              <SplitRow 
                icon={<PiggyBank className="w-5 h-5" />}
                title="Savings & Goals" 
                desc="Emergency fund, goals" 
                percent="30%" 
                amount="$1500" 
                color="emerald" 
              />
              <SplitRow icon="$" title="Discretionary Spending" desc="Entertainment, dining" percent="20%" amount="$1000" color="indigo" />
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="fixed left-0 right-0 bottom-0 border-t border-gray-200 bg-white">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => navigate('/onboarding/step-5')} className="text-sm text-gray-500 hover:text-gray-700">Back</button>
              <button onClick={() => navigate('/app')} className="text-sm text-gray-500 hover:text-gray-700">Skip Setup</button>
            </div>
            <button onClick={() => navigate('/onboarding/step-7')} className="inline-flex items-center justify-center px-5 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-purple-800 text-white text-sm font-semibold hover:from-purple-700 hover:to-purple-900 transition-all">
              Continue<span className="ml-2">→</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


