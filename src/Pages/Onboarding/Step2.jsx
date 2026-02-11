import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../services/auth/AuthContext';
import { hasCompletedOnboarding, getOnboardingRedirectRoute } from '../../services/storage/onboardingStorage';
import { trackOnboardingProgress } from '../../utils/onboardingProgress';
import userService from '../../services/api/userService';
import { ChevronDown } from 'lucide-react';

export default function OnboardingStep2() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(true);
  const [monthlyIncome, setMonthlyIncome] = useState('5,000');
  const [payFrequency, setPayFrequency] = useState('Monthly');
  const [risk, setRisk] = useState('Moderate – Balanced approach');
  const [isRiskOpen, setIsRiskOpen] = useState(false);
  const [isPayFrequencyOpen, setIsPayFrequencyOpen] = useState(false);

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
          if (step && step !== 'step2') {
            const redirectRoute = getOnboardingRedirectRoute(user, progressResponse.data);
            if (redirectRoute !== '/onboarding/step-2') {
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
        setLoading(false);
      }
    };

    checkProgress();
  }, [isAuthenticated, user, navigate]);

  // Save income data to backend AND localStorage when continue is clicked
  const handleContinue = async () => {
    // Convert income string to number (remove commas and dollar signs)
    const incomeValue = parseFloat(monthlyIncome.replace(/[,$]/g, ''));

    // Map risk to backend format
    const riskMapping = {
      'Conservative – Safety first': 'low',
      'Moderate – Balanced approach': 'medium',
      'Aggressive – Higher risk, higher reward': 'high'
    };

    // Map pay frequency to backend format
    const payFreqMapping = {
      'Weekly': 'weekly',
      'Bi-Weekly': 'bi-weekly',
      'Monthly': 'monthly',
      'Semi-Monthly': 'semi-monthly'
    };

    const incomeData = {
      monthlyIncome: incomeValue,
      payFrequency: payFreqMapping[payFrequency] || 'bi-weekly',
      riskTolerance: riskMapping[risk] || 'medium',
      timestamp: new Date().toISOString()
    };

    try {
      // Save to localStorage (backward compatibility)
      localStorage.setItem('ankfin_user_income', JSON.stringify(incomeData));

      // Save to backend (NEW - persists across devices)
      await userService.updateProfile({
        monthlyIncome: incomeValue,
        payFrequency: incomeData.payFrequency,
        riskTolerance: incomeData.riskTolerance
      });

      console.log('Income data saved to backend:', incomeData);
    } catch (error) {
      console.error('Error saving income data:', error);
      // Continue anyway - data is in localStorage
    }

    // Track progress before navigating
    if (user) {
      await trackOnboardingProgress('step3', user, false);
    }

    navigate('/onboarding/step-3');
  };

  const riskOptions = [
    'Conservative – Safety first',
    'Moderate – Balanced approach',
    'Aggressive – Higher risk, higher reward'
  ];

  const payFrequencyOptions = [
    'Weekly',
    'Bi-Weekly',
    'Monthly',
    'Semi-Monthly'
  ];

  if (loading) {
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
      <div className="max-w-6xl mx-auto px-6 pt-6 pb-18">
        {/* Header */}
        <div className="flex items-start justify-between mb-5">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Tell Us About Your Income</h1>
            <p className="text-sm text-gray-500 mt-1">Help us understand your financial situation</p>
          </div>
          <div className="text-xs px-3 py-1 rounded-full bg-purple-100 text-purple-700 group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-purple-200/50 hover:bg-purple-200">Step 2 of 6</div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-purple-200 overflow-hidden mb-8">
          <div className="h-full bg-purple-600 transition-all duration-300" style={{ width: '33.3%' }} />
        </div>

        {/* Card Container */}
        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="px-8 py-10">
            <p className="text-center text-base text-gray-600 mb-10">This helps our AI create accurate forecasts and optimize your money allocation.</p>

            <div className="max-w-lg mx-auto space-y-5">
              {/* Monthly Income */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Monthly Income</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">$</span>
                  <input
                    type="text"
                    value={monthlyIncome}
                    onChange={(e) => setMonthlyIncome(e.target.value)}
                    className="w-full pl-7 pr-10 py-3 rounded-lg border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all duration-200 hover:border-purple-300 hover:bg-white hover:shadow-md hover:shadow-purple-100"
                  />
                </div>
              </div>

              {/* Pay Frequency */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Pay Frequency</label>
                <div className="relative">
                  <button
                    onClick={() => setIsPayFrequencyOpen(!isPayFrequencyOpen)}
                    className="w-full flex items-center justify-between pr-4 pl-4 py-3 rounded-lg border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 text-left transition-all duration-200 hover:border-purple-300 hover:bg-white hover:shadow-md hover:shadow-purple-100"
                  >
                    <span>{payFrequency}</span>
                    <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${isPayFrequencyOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isPayFrequencyOpen && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                      {payFrequencyOptions.map((option, index) => (
                        <button
                          key={index}
                          onClick={() => {
                            setPayFrequency(option);
                            setIsPayFrequencyOpen(false);
                          }}
                          className={`w-full px-4 py-3 text-left text-sm hover:bg-gray-50 transition-colors duration-150 ${index === 0 ? 'rounded-t-lg' : ''
                            } ${index === payFrequencyOptions.length - 1 ? 'rounded-b-lg' : ''
                            } ${payFrequency === option ? 'bg-purple-50 text-purple-700' : 'text-gray-700'
                            }`}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Risk Tolerance */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Risk Tolerance</label>
                <div className="relative">
                  <button
                    onClick={() => setIsRiskOpen(!isRiskOpen)}
                    className="w-full flex items-center justify-between pr-4 pl-4 py-3 rounded-lg border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 text-left transition-all duration-200 hover:border-purple-300 hover:bg-white hover:shadow-md hover:shadow-purple-100"
                  >
                    <span>{risk}</span>
                    <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${isRiskOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isRiskOpen && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                      {riskOptions.map((option, index) => (
                        <button
                          key={index}
                          onClick={() => {
                            setRisk(option);
                            setIsRiskOpen(false);
                          }}
                          className={`w-full px-4 py-3 text-left text-sm hover:bg-gray-50 transition-colors duration-150 ${index === 0 ? 'rounded-t-lg' : ''
                            } ${index === riskOptions.length - 1 ? 'rounded-b-lg' : ''
                            } ${risk === option ? 'bg-purple-50 text-purple-700' : 'text-gray-700'
                            }`}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="fixed left-0 right-0 bottom-0 border-t border-gray-200 bg-white">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={async () => {
                  if (user) {
                    await trackOnboardingProgress('step1', user, false);
                  }
                  navigate('/onboarding/step-1');
                }}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Back
              </button>
            </div>
            <button onClick={handleContinue} className="inline-flex items-center justify-center px-5 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-purple-800 text-white text-sm font-semibold hover:from-purple-700 hover:to-purple-900 transition-all">Continue<span className="ml-2">→</span></button>
          </div>
        </div>
      </div>
    </div>
  );
}
