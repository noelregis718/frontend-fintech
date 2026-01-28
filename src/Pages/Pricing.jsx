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
  ChevronUp,
  Minus,
  ArrowUpRight,
  Check
} from 'lucide-react';
import { Navbar1 } from '../components/ui/navbar-1';
import Footer7 from '../components/ui/footer-7';

export default function Pricing() {
  const navigate = useNavigate();

  const handleFeaturesNavigation = () => {
    navigate('/features');
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 100);
  };
  const goto = (path) => { navigate(path); if (typeof window !== 'undefined') { window.scrollTo({ top: 0, behavior: 'smooth' }); } };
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
      answer: "Yes, we offer a 30-day money-back guarantee if you're not completely satisfied with AnkFin."
    }
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Combined Navbar and Hero Section with Continuous Aurora Background */}
      <div className="relative">
        {/* Aurora Background */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div
            className={`
            [--white-gradient:repeating-linear-gradient(100deg,var(--white)_0%,var(--white)_7%,var(--transparent)_10%,var(--transparent)_12%,var(--white)_16%)]
            [--aurora:repeating-linear-gradient(100deg,var(--purple-600)_10%,var(--purple-400)_15%,var(--purple-500)_20%,var(--purple-300)_25%,var(--purple-600)_30%)]
            [background-image:var(--white-gradient),var(--aurora)]
            [background-size:300%,_200%]
            [background-position:50%_50%,50%_50%]
            filter blur-[10px] invert
            after:content-[""] after:absolute after:inset-0 after:[background-image:var(--white-gradient),var(--aurora)] 
            after:[background-size:200%,_100%] 
            after:animate-aurora after:[background-attachment:fixed] after:mix-blend-difference
            pointer-events-none
            absolute -inset-[10px] opacity-50 will-change-transform
            [mask-image:radial-gradient(ellipse_at_100%_0%,black_10%,var(--transparent)_70%)]
            h-full w-full min-h-[700px]
            `}
          ></div>
        </div>

        {/* Header / Navigation Bar */}
        <div className="relative z-10">
          <Navbar1 />
        </div>

        {/* Hero Section */}
        <main className="px-6 md:px-10 lg:px-12 pt-16 pb-8 relative z-10">
          <div className="max-w-7xl mx-auto">
            {/* Top Banner */}
            <div className="text-center mb-6 lg:mx-12">
              <div className="inline-flex items-center space-x-2 bg-purple-50 text-purple-700 px-5 py-2.5 rounded-full mb-8 transition-all duration-300 hover:bg-purple-100 hover:shadow-lg hover:-translate-y-0.5 cursor-pointer">

                <span className="font-medium">14-day free trial on all paid plans</span>
              </div>
            </div>

            {/* Main Headline */}
            <div className="text-center mb-10 lg:mx-12">
              <h1 className="text-4xl md:text-5xl font-bold mb-5">
                <span className="text-gray-900">Choose your Financial</span>
                <br />
                <span className="text-purple-600">Operating System</span>
              </h1>
              <p className="text-base md:text-lg text-gray-600 max-w-2xl mx-auto">
                From basic budgeting to advanced wealth management, we have a plan that grows with your financial journey.
              </p>
            </div>

            {/* Billing Toggle */}
            <div className="flex justify-center items-center space-x-4 mb-12 lg:mx-12">
              <span className={`text-base ${billingPeriod === 'monthly' ? 'text-gray-900' : 'text-gray-500'}`}>
                Monthly
              </span>
              <button
                onClick={() => setBillingPeriod(billingPeriod === 'monthly' ? 'annual' : 'monthly')}
                className={`relative inline-flex h-7 w-14 items-center rounded-full transition-colors ${billingPeriod === 'annual' ? 'bg-purple-600' : 'bg-gray-300'
                  }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${billingPeriod === 'annual' ? 'translate-x-8' : 'translate-x-1'
                    }`}
                />
              </button>
              <div className="flex items-center space-x-3">
                <span className={`text-base ${billingPeriod === 'annual' ? 'text-gray-900' : 'text-gray-500'}`}>
                  Annual
                </span>
                {billingPeriod === 'annual' && (
                  <div className="bg-green-600 text-white px-2.5 py-0.5 rounded-lg text-xs font-medium">
                    Save up to 17%
                  </div>
                )}
              </div>
            </div>

            {/* Pricing Cards */}
            <div className="grid md:grid-cols-3 gap-6 mb-16 lg:mx-12">
              {/* Free Plan */}
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-200">
                <div className="text-left mb-6">
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">Free</h3>
                  <div className="text-4xl font-bold text-gray-900 mb-4">
                    $0<span className="text-xl text-gray-500 font-normal">/month</span>
                  </div>
                  <p className="text-gray-600 mb-6">Perfect for getting started with your financial journey.</p>
                  <button
                    onClick={() => navigate('/signup')}
                    className="w-full py-3 border border-gray-200 rounded-lg text-gray-900 font-medium hover:border-gray-400 transition-colors flex items-center justify-center space-x-2 bg-white group"
                  >
                    <span>Get Started</span>
                    <ArrowUpRight className="w-4 h-4 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>

                <div className="space-y-6">
                  <div>
                    <h4 className="font-bold text-gray-900 mb-3">What's included:</h4>
                    <ul className="space-y-2">
                      <li className="flex items-start space-x-3">
                        <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                        <span className="text-gray-700">Connect 2 bank accounts</span>
                      </li>
                      <li className="flex items-start space-x-3">
                        <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                        <span className="text-gray-700">Basic AI financial insights</span>
                      </li>
                      <li className="flex items-start space-x-3">
                        <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                        <span className="text-gray-700">Goal tracking (up to 3 goals)</span>
                      </li>
                      <li className="flex items-start space-x-3">
                        <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                        <span className="text-gray-700">Monthly spending reports</span>
                      </li>
                      <li className="flex items-start space-x-3">
                        <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                        <span className="text-gray-700">Basic Split Engine</span>
                      </li>
                      <li className="flex items-start space-x-3">
                        <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                        <span className="text-gray-700">Mobile app access</span>
                      </li>
                      <li className="flex items-start space-x-3">
                        <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                        <span className="text-gray-700">Email support</span>
                      </li>
                    </ul>
                  </div>

                  <div>
                    <div className="border-t border-gray-200 my-4"></div>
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
              <div className="bg-white rounded-2xl p-6 shadow-xl border-2 border-purple-600 relative">
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <div className="bg-purple-600 text-white px-3 py-1.5 rounded-full text-xs font-semibold">
                    Most Popular
                  </div>
                </div>

                <div className="text-left mb-6">
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">Pro</h3>
                  <div className="mb-4">
                    <div className="text-4xl font-bold text-gray-900">
                      ${billingPeriod === 'annual' ? '99' : '9.99'}<span className="text-xl text-gray-500 font-normal">{billingPeriod === 'annual' ? '/year' : '/month'}</span>
                    </div>
                    {billingPeriod === 'annual' && (
                      <div className="flex items-center space-x-2 mt-1">
                        <span className="text-sm text-gray-500 line-through">$119.88</span>
                        <span className="text-sm text-green-600 font-medium">Save 17%</span>
                      </div>
                    )}
                  </div>
                  <p className="text-gray-600 mb-6">Advanced tools for serious savers and investors.</p>
                  <button
                    onClick={() => navigate('/signup')}
                    className="w-full py-3 border border-gray-200 rounded-lg text-gray-900 font-medium hover:border-gray-400 transition-colors flex items-center justify-center space-x-2 bg-white group"
                  >
                    <span>Start Pro Trial</span>
                    <ArrowUpRight className="w-4 h-4 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>

                <div>
                  <h4 className="font-bold text-gray-900 mb-3">What's included:</h4>
                  <ul className="space-y-2">
                    <li className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">Connect 5+ accounts</span>
                    </li>
                    <li className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">Advanced AI personal CFO</span>
                    </li>
                    <li className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">10+ goals & buckets</span>
                    </li>
                    <li className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">Real-time spending alerts</span>
                    </li>
                    <li className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">Advanced Split Engine</span>
                    </li>
                    <li className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">Investment tracking & recommendations</span>
                    </li>
                    <li className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">Bill negotiation service</span>
                    </li>
                    <li className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">Receipt scanning & categorization</span>
                    </li>
                    <li className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">Custom financial reports</span>
                    </li>
                    <li className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">Priority email & chat support</span>
                    </li>
                    <li className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">Early access to new features</span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Premium Plan */}
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-200">
                <div className="text-left mb-6">
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">Premium</h3>
                  <div className="mb-4">
                    <div className="text-4xl font-bold text-gray-900">
                      ${billingPeriod === 'annual' ? '199' : '19.99'}<span className="text-xl text-gray-500 font-normal">{billingPeriod === 'annual' ? '/year' : '/month'}</span>
                    </div>
                    {billingPeriod === 'annual' && (
                      <div className="flex items-center space-x-2 mt-1">
                        <span className="text-sm text-gray-500 line-through">$239.88</span>
                        <span className="text-sm text-green-600 font-medium">Save 17%</span>
                      </div>
                    )}
                  </div>
                  <p className="text-gray-600 mb-6">Complete financial operating system for power users.</p>
                  <button
                    onClick={() => navigate('/signup')}
                    className="w-full py-3 border border-gray-200 rounded-lg text-gray-900 font-medium hover:border-gray-400 transition-colors flex items-center justify-center space-x-2 bg-white group"
                  >
                    <span>Go Premium</span>
                    <ArrowUpRight className="w-4 h-4 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>

                <div>
                  <h4 className="font-bold text-gray-900 mb-3">What's included:</h4>
                  <ul className="space-y-2">
                    <li className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">Everything in Pro</span>
                    </li>
                    <li className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">Tax optimization strategies</span>
                    </li>
                    <li className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">Dedicated financial advisor access</span>
                    </li>
                    <li className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">Custom investment portfolios</span>
                    </li>
                    <li className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">Advanced market insights</span>
                    </li>
                    <li className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">White-glove onboarding</span>
                    </li>
                    <li className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">Custom integrations</span>
                    </li>
                    <li className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">Advanced security features</span>
                    </li>
                    <li className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">Phone support</span>
                    </li>
                    <li className="flex items-start space-x-3">
                      <Check className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">Quarterly financial reviews</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Feature Comparison Table */}
            <div className="mb-20 lg:mx-12">
              <div className="text-center mb-8">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">Compare All Features</h2>
                <p className="text-base md:text-lg text-gray-600">See exactly what's included in each plan.</p>
              </div>

              <div className="rounded-3xl border border-gray-200 bg-white shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200">
                        <th className="text-left p-5 font-semibold text-gray-900">Features</th>
                        <th className="text-center p-5 font-semibold text-gray-900">Free</th>
                        <th className="text-center p-5">
                          <span className="inline-flex items-center px-4 py-1.5 rounded-full bg-gradient-to-r from-purple-600 to-purple-800 text-white font-semibold">Pro</span>
                        </th>
                        <th className="text-center p-5 font-semibold text-gray-900">Premium</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-t border-gray-100">
                        <td className="p-5 text-gray-900">AI & Automation</td>
                        <td></td>
                        <td></td>
                        <td></td>
                      </tr>
                      <tr className="border-b border-gray-100">
                        <td className="p-5 text-gray-900">AI Personal CFO</td>
                        <td className="p-5 text-center text-gray-400">—</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                      </tr>
                      <tr className="border-b border-gray-100">
                        <td className="p-5 text-gray-900">Smart Savings Recommendations</td>
                        <td className="p-5 text-center text-gray-600">Basic</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                      </tr>
                      <tr className="border-b border-gray-100">
                        <td className="p-5 text-gray-900">Automated Bill Categorization</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                      </tr>
                      <tr className="border-b border-gray-100">
                        <td className="p-5 text-gray-900">Predictive Spending Alerts</td>
                        <td className="p-5 text-center text-gray-400">—</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                      </tr>
                      <tr className="border-b border-gray-100">
                        <td className="p-5 text-gray-900">Investment Optimization</td>
                        <td className="p-5 text-center text-gray-400">—</td>
                        <td className="p-5 text-center text-gray-600">Basic</td>
                        <td className="p-5 text-center text-gray-900">Advanced</td>
                      </tr>

                      <tr className="bg-gray-50">
                        <td className="p-5 font-semibold text-gray-900">Accounts & Connections</td>
                        <td></td>
                        <td></td>
                        <td></td>
                      </tr>
                      <tr className="border-b border-gray-100">
                        <td className="p-5 text-gray-900">Bank Account Connections</td>
                        <td className="p-5 text-center text-gray-900">2 accounts</td>
                        <td className="p-5 text-center text-gray-900">Unlimited</td>
                        <td className="p-5 text-center text-gray-900">Unlimited</td>
                      </tr>
                      <tr className="border-b border-gray-100">
                        <td className="p-5 text-gray-900">Investment Account Sync</td>
                        <td className="p-5 text-center text-gray-400">—</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                      </tr>

                      <tr className="bg-gray-50">
                        <td className="p-5 font-semibold text-gray-900">Goals & Planning</td>
                        <td></td>
                        <td></td>
                        <td></td>
                      </tr>
                      <tr className="border-b border-gray-100">
                        <td className="p-5 text-gray-900">Savings Goals</td>
                        <td className="p-5 text-center text-gray-900">3 goals</td>
                        <td className="p-5 text-center text-gray-900">6 goals</td>
                        <td className="p-5 text-center text-gray-900">10 goals</td>
                      </tr>
                      <tr className="border-b border-gray-100">
                        <td className="p-5 text-gray-900">Non-custodial Goal Buckets</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                      </tr>
                      <tr className="border-b border-gray-100">
                        <td className="p-5 text-gray-900">Advanced Goal Analytics</td>
                        <td className="p-5 text-center text-gray-400">—</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                      </tr>
                      <tr className="border-b border-gray-100">
                        <td className="p-5 text-gray-900">Custom Goal Categories</td>
                        <td className="p-5 text-center text-gray-400">—</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                      </tr>

                      <tr className="bg-gray-50">
                        <td className="p-5 font-semibold text-gray-900">Support & Services</td>
                        <td></td>
                        <td></td>
                        <td></td>
                      </tr>
                      <tr className="border-b border-gray-100">
                        <td className="p-5 text-gray-900">Email Support</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                      </tr>
                      <tr className="border-b border-gray-100">
                        <td className="p-5 text-gray-900">Priority Support</td>
                        <td className="p-5 text-center text-gray-400">—</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                      </tr>
                      <tr className="border-b border-gray-100">
                        <td className="p-5 text-gray-900">Phone Support</td>
                        <td className="p-5 text-center text-gray-400">—</td>
                        <td className="p-5 text-center text-gray-400">—</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                      </tr>
                      <tr>
                        <td className="p-5 text-gray-900">White-glove Onboarding</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                        <td className="p-5 text-center text-green-600">✓</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* FAQ Section */}
            <section className="mb-16">
              <div className="max-w-7xl mx-auto lg:mx-12">
                <div className="flex flex-col lg:flex-row gap-12 lg:gap-20">
                  {/* Left Content Block */}
                  <div className="flex-1">
                    <div className="mb-8">
                      <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-4">
                        Frequently asked questions
                      </h2>
                      <p className="text-lg md:text-xl lg:text-2xl text-gray-600 leading-relaxed mb-6">
                        Find quick answers to common questions about using AnkFin, security, transfers, savings, and more.
                      </p>
                      {/* Have More Questions Button */}
                      <button
                        onClick={() => navigate('/contact')}
                        className="inline-flex items-center justify-center px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-full font-medium hover:from-purple-700 hover:to-purple-900 transition-all shadow-lg hover:shadow-xl"
                      >
                        <span>Have More Questions</span>
                        <ArrowRight className="ml-2 w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  {/* Right Accordion Block */}
                  <div className="flex-1 space-y-4">
                    {faqs.map((faq, index) => {
                      const isExpanded = expandedFaq === index;
                      return (
                        <div
                          key={index}
                          className="border border-gray-200 rounded-lg overflow-hidden bg-white"
                        >
                          <button
                            onClick={() => toggleFaq(index)}
                            className="w-full px-4 py-4 flex items-center justify-between text-left hover:bg-gray-50 transition-colors"
                          >
                            <h3 className="text-base md:text-lg font-semibold text-gray-900 pr-4">
                              {faq.question}
                            </h3>
                            <div className="flex-shrink-0 relative w-6 h-6">
                              <Minus
                                className={`absolute inset-0 w-6 h-6 text-gray-600 transition-all ${isExpanded ? 'opacity-100 rotate-0' : 'opacity-100 -rotate-90'
                                  }`}
                              />
                            </div>
                          </button>
                          <div
                            className={`overflow-hidden transition-all duration-300 ${isExpanded ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
                              }`}
                          >
                            <div className="px-4 pb-4">
                              <p className="text-sm md:text-base text-gray-600 leading-relaxed">
                                {faq.answer}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* CTA Section */}
            <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl p-8 text-center mb-0 lg:mx-12">
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-5">
                Ready to Take Control of Your Finances?
              </h2>
              <p className="text-base md:text-lg text-white mb-6">
                Join thousands of users who have already transformed their financial lives with AnkFin.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center space-y-3 sm:space-y-0 sm:space-x-5 mb-5">
                <button
                  onClick={() => navigate('/signup')}
                  className="px-6 py-3 bg-transparent border-2 border-white text-white rounded-xl font-semibold text-sm md:text-base hover:bg-white hover:text-purple-600 transition-all flex items-center space-x-3"
                >
                  <span>Start Your Free Trial</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={handleFeaturesNavigation}
                  className="px-6 py-3 bg-transparent border-2 border-white text-white rounded-xl font-semibold text-sm md:text-base hover:bg-white hover:text-purple-600 transition-all flex items-center space-x-3"
                >
                  <span>Learn More</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <p className="text-white text-xs md:text-sm opacity-90">
                14-day free trial • Cancel anytime
              </p>
            </div>
          </div>
        </main>
      </div>

      {/* Footer */}
      <Footer7 />
    </div>
  );
}
