import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowRight, 
  Zap, 
  Shield, 
  Lock, 
  CheckCircle, 
  Star, 
  Smartphone, 
  MessageCircle,
  Clock,
  BarChart3,
  MessageSquare,
  Cloud,
  CreditCard,
  Calendar
} from 'lucide-react';

export default function LandingPage() {
  const navigate = useNavigate();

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
              <button 
                onClick={() => navigate('/pricing')}
                className="text-gray-700 hover:text-gray-900 transition-colors"
              >
                Pricing
              </button>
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
      <main className="px-6 pt-12 pb-20">
        <div className="max-w-4xl mx-auto text-center">
          {/* AI & Automation Tag */}
          <div className="inline-flex items-center space-x-2 bg-purple-100 text-purple-700 px-4 py-2 rounded-full mb-8">
            <Zap className="w-4 h-4 text-purple-700" />
            <span className="text-sm font-medium">Powered by AI & Automation</span>
          </div>

          {/* Main Headline */}
          <h1 className="text-5xl md:text-6xl font-bold mb-6">
            <span className="text-gray-900">Your Personal </span>
            <span className="bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent">Financial CFO</span>
          </h1>

          {/* Sub-headline / Description */}
          <p className="text-xl text-gray-600 mb-12 max-w-3xl mx-auto leading-relaxed">
            Ankfin isn't just another money app. It's a Financial Operating System that thinks with you by forecasting cash flow, automating savings, and managing money proactively.
          </p>

          {/* Call-to-Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-6 mb-12">
            <button 
              onClick={() => navigate('/signup')}
              className="px-8 py-4 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-xl font-semibold text-lg hover:from-purple-700 hover:to-purple-900 transition-all flex items-center space-x-3 shadow-lg hover:shadow-xl"
            >
              <Smartphone className="w-5 h-5" />
              <span>Start Your AI CFO</span>
              <ArrowRight className="w-5 h-5" />
            </button>
            <button 
              onClick={() => navigate('/features')}
              className="px-8 py-4 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold text-lg hover:bg-gray-50 transition-all flex items-center space-x-3"
            >
              <MessageCircle className="w-5 h-5" />
              <span>See How It Works</span>
            </button>
          </div>

          {/* Trust / Feature Badges */}
          <div className="flex flex-wrap justify-center items-center gap-8 mb-8">
            <div className="flex items-center space-x-2 text-teal-600">
              <Shield className="w-5 h-5" />
              <span className="text-sm font-medium">Bank-Level Security</span>
            </div>
            <div className="flex items-center space-x-2 text-teal-600">
              <Lock className="w-5 h-5" />
              <span className="text-sm font-medium">SOC2 & GDPR Compliant</span>
            </div>
            <div className="flex items-center space-x-2 text-teal-600">
              <CheckCircle className="w-5 h-5" />
              <span className="text-sm font-medium">Non-Custodial</span>
            </div>
            <div className="flex items-center space-x-2 text-teal-600">
              <Star className="w-5 h-5" />
              <span className="text-sm font-medium">Trusted by 50k+ Users</span>
            </div>
          </div>
        </div>
      </main>

      {/* Financial Intelligence Section */}
      <section className="px-6 pt-8 pb-20 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          {/* Section Header */}
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Financial Intelligence That Never Sleeps
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Our AI-powered features work 24/7 to optimize your finances automatically.
            </p>
          </div>

          {/* Feature Cards */}
          <div className="grid md:grid-cols-3 gap-8">
            {/* Card 1 - Split Engine */}
            <div className="bg-purple-50 rounded-2xl p-8 hover:shadow-lg transition-shadow">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mb-6">
                <Clock className="w-8 h-8 text-purple-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Split Engine</h3>
              <p className="text-gray-600 mb-6 leading-relaxed">
                Automatically divides every paycheck into buckets for bills, savings, taxes, and spending. No thinking required.
              </p>
              <ul className="space-y-3">
                <li className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                  <span className="text-gray-700">Smart categorization rules</span>
                </li>
                <li className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                  <span className="text-gray-700">Learns from your behavior</span>
                </li>
                <li className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                  <span className="text-gray-700">Reversible transfers</span>
                </li>
              </ul>
            </div>

            {/* Card 2 - AI Forecasting */}
            <div className="bg-green-50 rounded-2xl p-8 hover:shadow-lg transition-shadow">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-6">
                <BarChart3 className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">AI Forecasting</h3>
              <p className="text-gray-600 mb-6 leading-relaxed">
                Predicts your cash flow, identifies savings gaps, and answers "can I afford this?" before you even ask.
              </p>
              <ul className="space-y-3">
                <li className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                  <span className="text-gray-700">Prophet ML models</span>
                </li>
                <li className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                  <span className="text-gray-700">Real-time updates</span>
                </li>
                <li className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                  <span className="text-gray-700">Clear, actionable insights</span>
                </li>
              </ul>
            </div>

            {/* Card 3 - AI Chat CFO */}
            <div className="bg-blue-50 rounded-2xl p-8 hover:shadow-lg transition-shadow">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-6">
                <MessageSquare className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">AI Chat CFO</h3>
              <p className="text-gray-600 mb-6 leading-relaxed">
                Natural conversations with your personal CFO. Get instant answers, advice, and financial guidance anytime.
              </p>
              <ul className="space-y-3">
                <li className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                  <span className="text-gray-700">GPT-4o powered</span>
                </li>
                <li className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                  <span className="text-gray-700">Connected to live data</span>
                </li>
                <li className="flex items-center space-x-3">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                  <span className="text-gray-700">Triggers actions</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Automation First Section */}
      <section className="px-6 py-20 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Left Column - Content */}
            <div>
              {/* Automation First Tag */}
              <div className="inline-flex items-center space-x-2 bg-orange-50 text-gray-700 px-4 py-2 rounded-full mb-8">
                <Zap className="w-4 h-4 text-orange-600" />
                <span className="text-sm font-medium">Automation First</span>
              </div>

              {/* Main Heading */}
              <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6 leading-tight">
                The Less You Think About Money, The Better
              </h2>

              {/* Description */}
              <p className="text-xl text-gray-600 mb-12 leading-relaxed">
                Our Financial Operating System runs in the background, making smart decisions and optimizing your finances while you focus on what matters most.
              </p>

              {/* Feature Highlights */}
              <div className="space-y-8">
                {/* Goal Buckets */}
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <CheckCircle className="w-6 h-6 text-purple-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Goal Buckets</h3>
                    <p className="text-gray-600">Smart savings goals with automated transfers and progress tracking.</p>
                  </div>
                </div>

                {/* Non-Custodial Savings */}
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <Cloud className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Non-Custodial Savings</h3>
                    <p className="text-gray-600">Your money stays in your accounts while we optimize automatically.</p>
                  </div>
                </div>

                {/* Smart Marketplace */}
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <CreditCard className="w-6 h-6 text-orange-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Smart Marketplace</h3>
                    <p className="text-gray-600">Personalized financial product recommendations at the right time.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column - Monthly Analysis Card */}
            <div className="flex justify-center lg:justify-end">
              <div className="bg-purple-50 border border-purple-200 rounded-2xl p-8 w-full max-w-md hover:shadow-lg hover:shadow-purple-200/50 transition-all duration-300 cursor-pointer">
                {/* Card Header */}
                <div className="flex justify-between items-start mb-8">
                  <h3 className="text-2xl font-bold text-gray-900">Monthly Analysis</h3>
                  <div className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-medium">
                    +18% efficiency
                  </div>
                </div>

                {/* Financial Metrics */}
                <div className="space-y-6 mb-8">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">Income optimized:</span>
                    <span className="text-gray-900 font-semibold">$5,200</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">Auto-saved:</span>
                    <span className="text-green-600 font-semibold">$1,547</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">Bills paid:</span>
                    <span className="text-blue-600 font-semibold">$2,340</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">Safe to spend:</span>
                    <span className="text-orange-600 font-semibold">$1,313</span>
                  </div>
                </div>

                {/* Summary Statement */}
                <p className="text-sm text-gray-600">
                  AI optimized your finances and saved you $247 this month.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action Section */}
      <section className="px-6 py-20 bg-purple-50">
        <div className="max-w-4xl mx-auto text-center">
          {/* Main Heading */}
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            Ready to Meet Your AI CFO?
          </h2>

          {/* Description */}
          <p className="text-xl text-gray-600 mb-12 max-w-2xl mx-auto leading-relaxed">
            Join thousands of users who've automated their finances and gained financial peace of mind.
          </p>

          {/* Call-to-Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-6 mb-12">
            <button 
              onClick={() => navigate('/signup')}
              className="px-8 py-4 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-xl font-semibold text-lg hover:from-purple-700 hover:to-purple-900 transition-all flex items-center space-x-3 shadow-lg hover:shadow-xl"
            >
              <Smartphone className="w-5 h-5" />
              <span>Get Started</span>
            </button>
            <button 
              onClick={() => navigate('/demo')}
              className="px-8 py-4 bg-white border-2 border-gray-300 text-gray-700 rounded-xl font-semibold text-lg hover:bg-gray-50 transition-all flex items-center space-x-3"
            >
              <Calendar className="w-5 h-5" />
              <span>Schedule Demo</span>
            </button>
          </div>

          {/* Trust Information */}
          <div className="text-sm text-gray-600">
            <span>No credit card required</span>
            <span className="mx-2">•</span>
            <span>Setup in under 3 minutes</span>
            <span className="mx-2">•</span>
            <span>Bank-level security</span>
          </div>
        </div>
      </section>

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
