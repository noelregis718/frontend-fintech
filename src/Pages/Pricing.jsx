import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowRight, 
  Zap, 
  Shield, 
  CheckCircle, 
  Users,
  Wallet,
  Lightbulb,
  TrendingUp,
  BarChart3,
  FileText,
  CreditCard,
  Star,
  Crown,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

export default function Pricing() {
  const navigate = useNavigate();
  const [billingPeriod, setBillingPeriod] = useState('monthly');
  const [expandedFaq, setExpandedFaq] = useState(null);

  const toggleFaq = (index) => {
    setExpandedFaq(expandedFaq === index ? null : index);
  };

  const faqs = [
    {
      question: "Is there a free trial?",
      answer: "Yes! All paid plans come with a 30-day free trial. No credit card required to start."
    },
    {
      question: "Can I change plans anytime?",
      answer: "Absolutely. You can upgrade, downgrade, or cancel your plan at any time from your account settings."
    },
    {
      question: "Is my financial data secure?",
      answer: "Your security is our top priority. We use bank-level 256-bit encryption and are SOC2 and GDPR compliant."
    },
    {
      question: "Do you store my bank credentials?",
      answer: "No, we never store your bank login details. We use secure, read-only connections through trusted partners like Plaid."
    },
    {
      question: "What payment methods do you accept?",
      answer: "We accept all major credit cards, debit cards, and PayPal. All payments are processed securely."
    },
    {
      question: "Can I get a refund?",
      answer: "Yes, we offer a 30-day money-back guarantee if you're not completely satisfied with Ankfin."
    }
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Header / Navigation Bar */}
      <header className="px-6 py-4 border-b border-gray-100">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          {/* Left Side - Logo and Brand */}
          <div className="flex items-center space-x-3">
            <button 
              onClick={() => navigate('/')}
              className="flex items-center space-x-3 hover:opacity-80 transition-opacity"
            >
              <img src="/ankfin-logo.png" alt="Ankfin" className="w-12 h-12 object-contain" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Ankfin</h1>
                <p className="text-sm text-gray-500">Your AI CFO</p>
              </div>
            </button>
          </div>

          {/* Right Side - Navigation Links and Buttons */}
          <div className="flex items-center space-x-8">
            <nav className="flex items-center space-x-6">
              <button 
                onClick={() => navigate('/features')}
                className="text-gray-700 hover:text-gray-900 transition-colors"
              >
                Features
              </button>
              <span className="text-purple-600 font-semibold">Pricing</span>
              <button 
                onClick={() => navigate('/contact')}
                className="text-gray-700 hover:text-gray-900 transition-colors"
              >
                Contact
              </button>
            </nav>
            <div className="flex items-center space-x-4">
              <button 
                onClick={() => navigate('/login')}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Sign In
              </button>
              <button 
                onClick={() => navigate('/signup')}
                className="px-6 py-2 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-purple-900 transition-all flex items-center space-x-2"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="px-6 py-20">
        <div className="max-w-7xl mx-auto">
          {/* Top Banner */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center space-x-2 bg-purple-50 text-purple-700 px-6 py-3 rounded-full mb-8">
              <Zap className="w-5 h-5" />
              <span className="font-medium">30-day free trial on all paid plans</span>
            </div>
          </div>

          {/* Main Headline */}
          <div className="text-center mb-12">
            <h1 className="text-5xl md:text-6xl font-bold mb-6">
              <span className="text-gray-900">Choose your Financial</span>
              <br />
              <span className="text-purple-600">Operating System</span>
            </h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              From basic budgeting to advanced wealth management, we have a plan that grows with your financial journey.
            </p>
          </div>

          {/* Billing Toggle */}
          <div className="flex justify-center items-center space-x-4 mb-16">
            <span className={`text-lg ${billingPeriod === 'monthly' ? 'text-gray-900' : 'text-gray-500'}`}>
              Monthly
            </span>
            <button
              onClick={() => setBillingPeriod(billingPeriod === 'monthly' ? 'annual' : 'monthly')}
              className={`relative inline-flex h-8 w-16 items-center rounded-full transition-colors ${
                billingPeriod === 'annual' ? 'bg-purple-600' : 'bg-gray-300'
              }`}
            >
              <span
                className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
                  billingPeriod === 'annual' ? 'translate-x-9' : 'translate-x-1'
                }`}
              />
            </button>
            <div className="flex items-center space-x-3">
            <span className={`text-lg ${billingPeriod === 'annual' ? 'text-gray-900' : 'text-gray-500'}`}>
              Annual
            </span>
              {billingPeriod === 'annual' && (
                <div className="bg-green-600 text-white px-3 py-1 rounded-lg text-sm font-medium">
                  Save up to 17%
                </div>
              )}
            </div>
          </div>

          {/* Pricing Cards */}
          <div className="grid md:grid-cols-3 gap-8 mb-20">
            {/* Free Plan */}
            <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-200">
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-blue-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <Zap className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Free</h3>
                <p className="text-gray-600 mb-4">Perfect for getting started with your financial journey.</p>
                <div className="text-4xl font-bold text-gray-900 mb-6">Free</div>
                <button 
                  onClick={() => navigate('/signup')}
                  className="w-full px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-colors"
                >
                  Get Started Free
                </button>
              </div>

              <div className="space-y-6">
                <div>
                  <h4 className="font-bold text-gray-900 mb-3">What's included:</h4>
                  <ul className="space-y-2">
                    <li className="flex items-center space-x-3">
                      <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                      <span className="text-gray-700">Connect 2 bank accounts</span>
                    </li>
                    <li className="flex items-center space-x-3">
                      <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                      <span className="text-gray-700">Basic AI financial insights</span>
                    </li>
                    <li className="flex items-center space-x-3">
                      <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                      <span className="text-gray-700">Goal tracking (up to 3 goals)</span>
                    </li>
                    <li className="flex items-center space-x-3">
                      <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                      <span className="text-gray-700">Monthly spending reports</span>
                    </li>
                    <li className="flex items-center space-x-3">
                      <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                      <span className="text-gray-700">Basic Split Engine</span>
                    </li>
                    <li className="flex items-center space-x-3">
                      <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                      <span className="text-gray-700">Mobile app access</span>
                    </li>
                    <li className="flex items-center space-x-3">
                      <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                      <span className="text-gray-700">Email support</span>
                    </li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-bold text-gray-900 mb-3">Limitations:</h4>
                  <ul className="space-y-2">
                    <li className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-gray-400 rounded-full flex-shrink-0"></div>
                      <span className="text-gray-700">Limited AI recommendations</span>
                    </li>
                    <li className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-gray-400 rounded-full flex-shrink-0"></div>
                      <span className="text-gray-700">Basic forecasting</span>
                    </li>
                    <li className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-gray-400 rounded-full flex-shrink-0"></div>
                      <span className="text-gray-700">No premium integrations</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Pro Plan */}
            <div className="bg-white rounded-2xl p-8 shadow-xl border-2 border-purple-600 relative">
              <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                <div className="bg-purple-600 text-white px-4 py-2 rounded-full text-sm font-semibold">
                  Most Popular
                </div>
              </div>
              
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-purple-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <Star className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Pro</h3>
                <p className="text-gray-600 mb-4">Advanced tools for serious savers and investors.</p>
                <div className="mb-6">
                  <div className="text-4xl font-bold text-gray-900">
                    ${billingPeriod === 'annual' ? '99' : '9.99'}{billingPeriod === 'annual' ? '/year' : '/month'}
                  </div>
                  {billingPeriod === 'annual' && (
                    <div className="flex items-center justify-center space-x-2 mt-2">
                      <span className="text-lg text-gray-500 line-through">$119.88/year</span>
                      <span className="text-sm text-green-600 font-medium">Save 17%</span>
                    </div>
                  )}
                </div>
                <button 
                  onClick={() => navigate('/signup')}
                  className="w-full px-6 py-3 bg-purple-600 text-white rounded-xl font-semibold hover:bg-purple-700 transition-colors"
                >
                  Start Pro Trial
                </button>
              </div>

              <div>
                <h4 className="font-bold text-gray-900 mb-3">What's included:</h4>
                <ul className="space-y-2">
                  <li className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="text-gray-700">Connect unlimited accounts</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="text-gray-700">Advanced AI personal CFO</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="text-gray-700">Unlimited goals & buckets</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="text-gray-700">Real-time spending alerts</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="text-gray-700">Advanced Split Engine</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="text-gray-700">Investment tracking & recommendations</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="text-gray-700">Bill negotiation service</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="text-gray-700">Receipt scanning & categorization</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="text-gray-700">Custom financial reports</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="text-gray-700">Priority email & chat support</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="text-gray-700">Early access to new features</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Premium Plan */}
            <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-200">
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-orange-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <Crown className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Premium</h3>
                <p className="text-gray-600 mb-4">Complete financial operating system for power users.</p>
                <div className="mb-6">
                  <div className="text-4xl font-bold text-gray-900">
                    ${billingPeriod === 'annual' ? '199' : '19.99'}{billingPeriod === 'annual' ? '/year' : '/month'}
                  </div>
                  {billingPeriod === 'annual' && (
                    <div className="flex items-center justify-center space-x-2 mt-2">
                      <span className="text-lg text-gray-500 line-through">$239.88/year</span>
                      <span className="text-sm text-green-600 font-medium">Save 17%</span>
                    </div>
                  )}
                </div>
                <button 
                  onClick={() => navigate('/signup')}
                  className="w-full px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-colors"
                >
                  Go Premium
                </button>
              </div>

              <div>
                <h4 className="font-bold text-gray-900 mb-3">What's included:</h4>
                <ul className="space-y-2">
                  <li className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="text-gray-700">Everything in Pro</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="text-gray-700">Tax optimization strategies</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="text-gray-700">Dedicated financial advisor access</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="text-gray-700">Custom investment portfolios</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="text-gray-700">Advanced market insights</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="text-gray-700">Multi-currency support</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="text-gray-700">White-glove onboarding</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="text-gray-700">Custom integrations</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="text-gray-700">Advanced security features</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="text-gray-700">Phone support</span>
                  </li>
                  <li className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="text-gray-700">Quarterly financial reviews</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Feature Comparison Table */}
          <div className="mb-20">
            <div className="text-center mb-12">
              <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
                Compare All Features
              </h2>
              <p className="text-xl text-gray-600">
                See exactly what's included in each plan.
              </p>
            </div>

            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left p-6 font-semibold text-gray-900">Features</th>
                      <th className="text-center p-6 font-semibold text-gray-900">Free</th>
                      <th className="text-center p-6">
                        <div className="inline-flex items-center justify-center">
                          <div className="bg-purple-600 text-white px-6 py-2 rounded-full font-semibold">
                            Pro
                          </div>
                        </div>
                      </th>
                      <th className="text-center p-6 font-semibold text-gray-900">Premium</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* AI & Automation */}
                    <tr className="bg-gray-50">
                      <td className="p-6 font-semibold text-gray-900">AI & Automation</td>
                      <td></td>
                      <td></td>
                      <td></td>
                    </tr>
                    <tr className="border-b border-gray-200">
                      <td className="p-6 text-gray-900">AI Personal CFO</td>
                      <td className="p-6 text-center text-gray-500">—</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                    </tr>
                    <tr className="border-b border-gray-200">
                      <td className="p-6 text-gray-900">Smart Savings Recommendations</td>
                      <td className="p-6 text-center text-gray-500">Basic</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                    </tr>
                    <tr className="border-b border-gray-200">
                      <td className="p-6 text-gray-900">Automated Bill Categorization</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                    </tr>
                    <tr className="border-b border-gray-200">
                      <td className="p-6 text-gray-900">Predictive Spending Alerts</td>
                      <td className="p-6 text-center text-gray-500">—</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                    </tr>

                    {/* Investment Optimization */}
                    <tr className="bg-gray-50">
                      <td className="p-6 font-semibold text-gray-900">Investment Optimization</td>
                      <td className="p-6 text-center text-gray-500">—</td>
                      <td className="p-6 text-center text-gray-500">Basic</td>
                      <td className="p-6 text-center text-gray-900">Advanced</td>
                    </tr>

                    {/* Accounts & Connections */}
                    <tr className="bg-gray-50">
                      <td className="p-6 font-semibold text-gray-900">Accounts & Connections</td>
                      <td></td>
                      <td></td>
                      <td></td>
                    </tr>
                    <tr className="border-b border-gray-200">
                      <td className="p-6 text-gray-900">Bank Account Connections</td>
                      <td className="p-6 text-center text-gray-900">2 accounts</td>
                      <td className="p-6 text-center text-gray-900">Unlimited</td>
                      <td className="p-6 text-center text-gray-900">Unlimited</td>
                    </tr>
                    <tr className="border-b border-gray-200">
                      <td className="p-6 text-gray-900">Credit Card Tracking</td>
                      <td className="p-6 text-center text-gray-900">1 card</td>
                      <td className="p-6 text-center text-gray-900">Unlimited</td>
                      <td className="p-6 text-center text-gray-900">Unlimited</td>
                    </tr>
                    <tr className="border-b border-gray-200">
                      <td className="p-6 text-gray-900">Investment Account Sync</td>
                      <td className="p-6 text-center text-gray-500">—</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                    </tr>
                    <tr className="border-b border-gray-200">
                      <td className="p-6 text-gray-900">Crypto Wallet Integration</td>
                      <td className="p-6 text-center text-gray-500">—</td>
                      <td className="p-6 text-center text-gray-500">—</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                    </tr>
                    <tr className="border-b border-gray-200">
                      <td className="p-6 text-gray-900">International Accounts</td>
                      <td className="p-6 text-center text-gray-500">—</td>
                      <td className="p-6 text-center text-gray-500">—</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                    </tr>

                    {/* Goals & Planning */}
                    <tr className="bg-gray-50">
                      <td className="p-6 font-semibold text-gray-900">Goals & Planning</td>
                      <td></td>
                      <td></td>
                      <td></td>
                    </tr>
                    <tr className="border-b border-gray-200">
                      <td className="p-6 text-gray-900">Savings Goals</td>
                      <td className="p-6 text-center text-gray-900">3 goals</td>
                      <td className="p-6 text-center text-gray-900">Unlimited</td>
                      <td className="p-6 text-center text-gray-900">Unlimited</td>
                    </tr>
                    <tr className="border-b border-gray-200">
                      <td className="p-6 text-gray-900">Non-custodial Goal Buckets</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                    </tr>
                    <tr className="border-b border-gray-200">
                      <td className="p-6 text-gray-900">Advanced Goal Analytics</td>
                      <td className="p-6 text-center text-gray-500">—</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                    </tr>
                    <tr className="border-b border-gray-200">
                      <td className="p-6 text-gray-900">Custom Goal Categories</td>
                      <td className="p-6 text-center text-gray-500">—</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                    </tr>
                    <tr className="border-b border-gray-200">
                      <td className="p-6 text-gray-900">Goal Sharing & Collaboration</td>
                      <td className="p-6 text-center text-gray-500">—</td>
                      <td className="p-6 text-center text-gray-500">—</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                    </tr>

                    {/* Support & Services */}
                    <tr className="bg-gray-50">
                      <td className="p-6 font-semibold text-gray-900">Support & Services</td>
                      <td></td>
                      <td></td>
                      <td></td>
                    </tr>
                    <tr className="border-b border-gray-200">
                      <td className="p-6 text-gray-900">Email Support</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                    </tr>
                    <tr className="border-b border-gray-200">
                      <td className="p-6 text-gray-900">Priority Support</td>
                      <td className="p-6 text-center text-gray-500">—</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                    </tr>
                    <tr className="border-b border-gray-200">
                      <td className="p-6 text-gray-900">Phone Support</td>
                      <td className="p-6 text-center text-gray-500">—</td>
                      <td className="p-6 text-center text-gray-500">—</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                    </tr>
                    <tr className="border-b border-gray-200">
                      <td className="p-6 text-gray-900">Financial Advisor Access</td>
                      <td className="p-6 text-center text-gray-500">—</td>
                      <td className="p-6 text-center text-gray-500">—</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                    </tr>
                    <tr className="border-b border-gray-200">
                      <td className="p-6 text-gray-900">White-glove Onboarding</td>
                      <td className="p-6 text-center text-gray-500">—</td>
                      <td className="p-6 text-center text-gray-500">—</td>
                      <td className="p-6 text-center text-gray-900">✓</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* FAQ Section */}
          <div className="mb-20">
            <div className="text-center mb-12">
              <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {/* FAQ Item 1 */}
              <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200 hover:shadow-xl hover:border-purple-200 transition-all duration-300 cursor-pointer">
                <h3 className="font-bold text-gray-900 text-lg mb-3">Is there a free trial?</h3>
                <p className="text-gray-600 leading-relaxed">Yes! All paid plans come with a 30-day free trial. No credit card required to start.</p>
              </div>

              {/* FAQ Item 2 */}
              <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200 hover:shadow-xl hover:border-purple-200 transition-all duration-300 cursor-pointer">
                <h3 className="font-bold text-gray-900 text-lg mb-3">Can I change plans anytime?</h3>
                <p className="text-gray-600 leading-relaxed">Absolutely. You can upgrade, downgrade, or cancel your plan at any time from your account settings.</p>
              </div>

              {/* FAQ Item 3 */}
              <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200 hover:shadow-xl hover:border-purple-200 transition-all duration-300 cursor-pointer">
                <h3 className="font-bold text-gray-900 text-lg mb-3">Is my financial data secure?</h3>
                <p className="text-gray-600 leading-relaxed">Your security is our top priority. We use bank-level 256-bit encryption and are SOC2 and GDPR compliant.</p>
              </div>

              {/* FAQ Item 4 */}
              <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200 hover:shadow-xl hover:border-purple-200 transition-all duration-300 cursor-pointer">
                <h3 className="font-bold text-gray-900 text-lg mb-3">Do you store my bank credentials?</h3>
                <p className="text-gray-600 leading-relaxed">No, we never store your bank login details. We use secure, read-only connections through trusted partners like Plaid.</p>
              </div>

              {/* FAQ Item 5 */}
              <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200 hover:shadow-xl hover:border-purple-200 transition-all duration-300 cursor-pointer">
                <h3 className="font-bold text-gray-900 text-lg mb-3">What payment methods do you accept?</h3>
                <p className="text-gray-600 leading-relaxed">We accept all major credit cards, debit cards, and PayPal. All payments are processed securely.</p>
              </div>

              {/* FAQ Item 6 */}
              <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200 hover:shadow-xl hover:border-purple-200 transition-all duration-300 cursor-pointer">
                <h3 className="font-bold text-gray-900 text-lg mb-3">Can I get a refund?</h3>
                <p className="text-gray-600 leading-relaxed">Yes, we offer a 30-day money-back guarantee if you're not completely satisfied with Ankfin.</p>
                </div>
            </div>
          </div>

          {/* CTA Section */}
          <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl p-12 text-center mb-2">
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
              Ready to Take Control of Your Finances?
            </h2>
            <p className="text-xl text-white mb-8">
              Join thousands of users who have already transformed their financial lives with Ankfin.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-6 mb-6">
              <button 
                onClick={() => navigate('/signup')}
                className="px-8 py-4 bg-transparent border-2 border-white text-white rounded-xl font-semibold text-lg hover:bg-white hover:text-purple-600 transition-all flex items-center space-x-3"
              >
                <span>Start Your Free Trial</span>
                <ArrowRight className="w-5 h-5" />
              </button>
              <button 
                onClick={() => navigate('/features')}
                className="px-8 py-4 bg-transparent border-2 border-white text-white rounded-xl font-semibold text-lg hover:bg-white hover:text-purple-600 transition-all flex items-center space-x-3"
              >
                <span>Learn More</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
            <p className="text-white text-sm opacity-90">
              No credit card required • Cancel anytime • 30-day money-back guarantee
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-100">
        {/* Main Footer Content */}
        <div className="px-6 py-12">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col lg:flex-row justify-between items-start space-y-8 lg:space-y-0">
              {/* Left Side - Brand Information */}
              <div className="flex items-center space-x-3">
                <img src="/ankfin-logo.png" alt="Ankfin" className="w-16 h-16 object-contain" />
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Ankfin</h3>
                  <p className="text-gray-500 text-sm">Your AI-powered Financial Operating System</p>
                </div>
              </div>

              {/* Right Side - Navigation Columns */}
              <div className="flex w-full">
                {/* Product Column */}
                <div className="flex-1">
                  <h4 className="font-bold text-gray-900 mb-3 text-sm">Product</h4>
                  <ul className="space-y-1">
                    <li><button onClick={() => navigate('/features')} className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Features</button></li>
                    <li><button onClick={() => navigate('/pricing')} className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Pricing</button></li>
                  </ul>
                </div>

                {/* Company Column */}
                <div className="flex-1">
                  <h4 className="font-bold text-gray-900 mb-3 text-sm">Company</h4>
                  <ul className="space-y-1">
                    <li><button onClick={() => navigate('/about')} className="text-gray-500 hover:text-gray-700 transition-colors text-sm">About</button></li>
                    <li><button onClick={() => navigate('/contact')} className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Contact</button></li>
                  </ul>
                </div>

                {/* Legal Column */}
                <div className="flex-1">
                  <h4 className="font-bold text-gray-900 mb-3 text-sm">Legal</h4>
                  <ul className="space-y-1">
                    <li><button onClick={() => navigate('/privacy')} className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Privacy</button></li>
                    <li><button onClick={() => navigate('/terms')} className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Terms</button></li>
                    <li><button onClick={() => navigate('/security')} className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Security</button></li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Copyright Section */}
        <div className="border-t border-gray-200 px-6 py-6">
          <div className="max-w-7xl mx-auto text-center">
            <p className="text-sm text-gray-500">
              © 2025 AnkFin. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
