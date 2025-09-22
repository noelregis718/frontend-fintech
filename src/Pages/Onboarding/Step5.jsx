import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

function GoalCard({ title, target, priority, color, checked, onChange }) {
  const badgeClasses = {
    red: 'bg-rose-100 text-rose-700',
    amber: 'bg-amber-100 text-amber-700',
    slate: 'bg-slate-100 text-slate-600',
  }[color || 'slate'];

  return (
    <label className={`flex items-start gap-3 rounded-2xl border bg-white px-5 py-4 cursor-pointer transition-all duration-200 hover:scale-[1.02] hover:shadow-lg hover:shadow-purple-100/50 ${checked ? 'border-purple-300 shadow-sm' : 'border-gray-200 hover:border-purple-200'}`}>
      <input type="checkbox" className="mt-1 h-4 w-4 rounded border-gray-300" checked={checked} onChange={onChange} />
      <div className="flex-1">
        <div className="flex items-center justify-between">
          <div className="font-semibold text-gray-900">{title}</div>
          {priority && (
            <span className={`text-xs px-2 py-1 rounded-full ${badgeClasses}`}>{priority}</span>
          )}
        </div>
        <div className="text-xs text-gray-500 mt-1">{target} target</div>
      </div>
    </label>
  );
}

export default function OnboardingStep5() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState({ emergency: true, down: false, invest: false, vacation: false, car: false });

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto px-6 pt-8 pb-24">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Set Your Financial Goals</h1>
            <p className="text-sm text-gray-500 mt-1">What are you working towards?</p>
          </div>
          <div className="text-xs px-3 py-1 rounded-full bg-purple-100 text-purple-700 group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-purple-200/50 hover:bg-purple-200">Step 5 of 7</div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-purple-200 overflow-hidden mb-6">
          <div className="h-full bg-purple-600" style={{width: '72%'}} />
        </div>

        {/* Card Container */}
        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="px-8 py-10">
            <p className="text-center text-gray-600 max-w-3xl mx-auto">
              We'll create smart savings buckets and automate transfers to help you reach your goals.
            </p>
            <p className="text-center text-gray-600 mt-6">Select the financial goals you'd like to work towards. We'll create smart savings buckets for each one.</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
              <GoalCard
                title="Emergency Fund"
                target="$10,000"
                priority="high priority"
                color="red"
                checked={selected.emergency}
                onChange={() => setSelected(s => ({...s, emergency: !s.emergency}))}
              />
              <GoalCard
                title="Vacation"
                target="$5,000"
                priority="medium priority"
                color="amber"
                checked={selected.vacation}
                onChange={() => setSelected(s => ({...s, vacation: !s.vacation}))}
              />
              <GoalCard
                title="Down Payment"
                target="$50,000"
                priority="high priority"
                color="red"
                checked={selected.down}
                onChange={() => setSelected(s => ({...s, down: !s.down}))}
              />
              <GoalCard
                title="New Car"
                target="$25,000"
                priority="medium priority"
                color="amber"
                checked={selected.car}
                onChange={() => setSelected(s => ({...s, car: !s.car}))}
              />
              <GoalCard
                title="Investment Portfolio"
                target="$15,000"
                priority="low priority"
                color="slate"
                checked={selected.invest}
                onChange={() => setSelected(s => ({...s, invest: !s.invest}))}
              />
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="fixed left-0 right-0 bottom-0 border-t border-gray-200 bg-white">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => navigate('/onboarding/step-4')} className="text-sm text-gray-500 hover:text-gray-700">Back</button>
              <button onClick={() => navigate('/app')} className="text-sm text-gray-500 hover:text-gray-700">Skip Setup</button>
            </div>
            <button onClick={() => navigate('/onboarding/step-6')} className="inline-flex items-center justify-center px-5 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-purple-800 text-white text-sm font-semibold hover:from-purple-700 hover:to-purple-900 transition-all">Continue<span className="ml-2">→</span></button>
          </div>
        </div>
      </div>
    </div>
  );
}


