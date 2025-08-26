import React from 'react';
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
  Star
} from 'lucide-react';

export default function Features() {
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
              <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-xl">A</span>
              </div>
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
                onClick={() => navigate('/')}
                className="text-gray-700 hover:text-gray-900 transition-colors"
              >
                Home
              </button>
              <span className="text-purple-600 font-semibold">Features</span>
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
                className="px-6 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-blue-700 transition-all flex items-center space-x-2"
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
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Left Column - Hero Content */}
            <div>
              {/* AI Tag */}
              <div className="inline-flex items-center space-x-2 bg-purple-50 text-purple-700 px-4 py-2 rounded-full mb-8">
                <Zap className="w-4 h-4" />
                <span className="text-sm font-medium">AI-Powered Financial Management</span>
              </div>

              {/* Main Headline */}
              <h1 className="text-5xl md:text-6xl font-bold mb-6 leading-tight">
                <span className="text-gray-900">Your Personal</span>
                <br />
                <span className="text-purple-600">AI CFO for</span>
                <br />
                <span className="text-gray-900">Smarter Money</span>
                <br />
                <span className="text-gray-900">Decisions</span>
              </h1>

              {/* Description */}
              <p className="text-xl text-gray-600 mb-8 leading-relaxed">
                Ankfin transforms how you manage money with AI-powered insights, automated savings, and intelligent financial planning. Take control of your financial future today.
              </p>

              {/* Call-to-Action Buttons */}
              <div className="flex flex-col sm:flex-row items-start space-y-4 sm:space-y-0 sm:space-x-6 mb-12">
                <button 
                  onClick={() => navigate('/signup')}
                  className="px-8 py-4 bg-white border-2 border-gray-300 text-gray-700 rounded-xl font-semibold text-lg hover:bg-gray-50 transition-all flex items-center space-x-3"
                >
                  <span>Start Free Trial</span>
                  <ArrowRight className="w-5 h-5 text-purple-600" />
                </button>
                <button 
                  onClick={() => navigate('/pricing')}
                  className="px-8 py-4 bg-white border-2 border-gray-300 text-gray-700 rounded-xl font-semibold text-lg hover:bg-gray-50 transition-all flex items-center space-x-3"
                >
                  <span>View Pricing</span>
                  <ArrowRight className="w-5 h-5 text-purple-600" />
                </button>
              </div>

              {/* Trust Badges */}
              <div className="flex flex-wrap items-center space-x-8 space-y-4">
                <div className="flex items-center space-x-2 text-green-600">
                  <Shield className="w-5 h-5" />
                  <span className="text-sm font-medium">Bank-Level Security</span>
                </div>
                <div className="flex items-center space-x-2 text-green-600">
                  <CheckCircle className="w-5 h-5" />
                  <span className="text-sm font-medium">SOC2 Compliant</span>
                </div>
                <div className="flex items-center space-x-2 text-green-600">
                  <Users className="w-5 h-5" />
                  <span className="text-sm font-medium">10K+ Users</span>
                </div>
              </div>
            </div>

            {/* Right Column - Dashboard Preview Card */}
            <div className="flex justify-center lg:justify-end">
              <div className="bg-white rounded-2xl p-8 shadow-xl border border-gray-100 w-full max-w-md">
                {/* Card Header */}
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">Monthly Overview</h3>
                    <p className="text-gray-500 text-sm">December 2024</p>
                  </div>
                  <div className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-medium">
                    +12.5%
                  </div>
                </div>

                {/* Financial Metrics */}
                <div className="grid grid-cols-2 gap-4 mb-8">
                  {/* Saved Amount */}
                  <div className="bg-green-50 rounded-xl p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <Wallet className="w-5 h-5 text-green-600" />
                    </div>
                    <div className="text-2xl font-bold text-gray-900">$2,847</div>
                    <div className="text-sm text-gray-600">Saved</div>
                  </div>

                  {/* Goals Progress */}
                  <div className="bg-blue-50 rounded-xl p-4">
                    <div className="flex items-center space-x-2 mb-2">
                      <Zap className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="text-2xl font-bold text-gray-900">67%</div>
                    <div className="text-sm text-gray-600">Goals</div>
                  </div>
                </div>

                {/* AI Recommendation */}
                <div className="bg-purple-50 rounded-xl p-4">
                  <div className="flex items-center space-x-2 mb-3">
                    <Lightbulb className="w-5 h-5 text-purple-600" />
                    <span className="font-semibold text-gray-900">AI Recommendation</span>
                    <div className="bg-purple-600 text-white px-2 py-1 rounded-full text-xs font-medium">
                      New
                    </div>
                  </div>
                  <p className="text-gray-700 text-sm mb-4 italic">
                    "You can save an extra $340 this month by optimizing your subscription spending."
                  </p>
                  <button className="w-full bg-purple-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-purple-700 transition-colors">
                    Apply Recommendation
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Features Section */}
      <section className="px-6 py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          {/* Section Header */}
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Everything You Need to Master Your Finances
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              From AI-powered insights to automated savings, Ankfin provides all the tools you need to achieve your financial goals.
            </p>
          </div>

          {/* Feature Cards - 2 rows, 3 columns */}
          <div className="grid md:grid-cols-3 gap-8">
            {/* Row 1 - Card 1 - AI Personal CFO */}
            <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-shadow">
              <div className="w-16 h-16 bg-purple-600 rounded-xl flex items-center justify-center mb-6">
                <Lightbulb className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">AI Personal CFO</h3>
              <p className="text-gray-600 leading-relaxed">
                Get personalized financial advice powered by advanced AI that learns your spending patterns and goals.
              </p>
            </div>

            {/* Row 1 - Card 2 - Smart Split Engine */}
            <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-shadow">
              <div className="w-16 h-16 bg-blue-600 rounded-xl flex items-center justify-center mb-6">
                <Zap className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Smart Split Engine</h3>
              <p className="text-gray-600 leading-relaxed">
                Automatically allocate your income across savings, bills, and goals based on AI optimization.
              </p>
            </div>

            {/* Row 1 - Card 3 - Goal Buckets */}
            <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-shadow">
              <div className="w-16 h-16 bg-green-600 rounded-xl flex items-center justify-center mb-6">
                <TrendingUp className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Goal Buckets</h3>
              <p className="text-gray-600 leading-relaxed">
                Set and track multiple financial goals with non-custodial wallets that keep your money secure.
              </p>
            </div>

            {/* Row 2 - Card 4 - Intelligent Forecasting */}
            <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-shadow">
              <div className="w-16 h-16 bg-orange-600 rounded-xl flex items-center justify-center mb-6">
                <BarChart3 className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Intelligent Forecasting</h3>
              <p className="text-gray-600 leading-relaxed">
                See your financial future with AI-powered predictions and scenario planning.
              </p>
            </div>

            {/* Row 2 - Card 5 - Subscription Manager */}
            <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-shadow">
              <div className="w-16 h-16 bg-red-600 rounded-xl flex items-center justify-center mb-6">
                <FileText className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Subscription Manager</h3>
              <p className="text-gray-600 leading-relaxed">
                Track, optimize, and cancel unwanted subscriptions with AI-powered recommendations.
              </p>
            </div>

            {/* Row 2 - Card 6 - Financial Marketplace */}
            <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-shadow">
              <div className="w-16 h-16 bg-blue-600 rounded-xl flex items-center justify-center mb-6">
                <CreditCard className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Financial Marketplace</h3>
              <p className="text-gray-600 leading-relaxed">
                Discover the best financial products tailored to your profile and goals.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="px-6 py-20 bg-purple-50">
        <div className="max-w-7xl mx-auto">
          {/* Section Header */}
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Trusted by Thousands of Smart Savers
            </h2>
          </div>

          {/* Testimonial Cards */}
          <div className="grid md:grid-cols-3 gap-8">
            {/* Testimonial Card 1 - Sarah Chen */}
            <div className="bg-white rounded-2xl p-8 shadow-lg relative">
              <div className="flex items-center space-x-4 mb-6">
                <div className="w-12 h-12 bg-purple-600 rounded-full flex items-center justify-center">
                  <span className="text-white font-bold text-lg">SC</span>
                </div>
                <div>
                  <h4 className="font-bold text-gray-900">Sarah Chen</h4>
                  <p className="text-gray-600 text-sm">Marketing Manager</p>
                </div>
              </div>
              <p className="text-gray-700 italic mb-6 leading-relaxed">
                "Ankfin helped me save $15,000 for my house down payment in just 8 months. The AI recommendations were spot-on."
              </p>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <div className="bg-green-600 text-white px-3 py-1 rounded-full text-sm font-medium">
                  $15,000 saved
                </div>
              </div>
            </div>

            {/* Testimonial Card 2 - Michael Rodriguez */}
            <div className="bg-white rounded-2xl p-8 shadow-lg relative">
              <div className="flex items-center space-x-4 mb-6">
                <div className="w-12 h-12 bg-purple-600 rounded-full flex items-center justify-center">
                  <span className="text-white font-bold text-lg">MR</span>
                </div>
                <div>
                  <h4 className="font-bold text-gray-900">Michael Rodriguez</h4>
                  <p className="text-gray-600 text-sm">Software Engineer</p>
                </div>
              </div>
              <p className="text-gray-700 italic mb-6 leading-relaxed">
                "The split engine automatically optimizes my paycheck. I'm saving 30% more without even thinking about it."
              </p>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <div className="bg-green-600 text-white px-3 py-1 rounded-full text-sm font-medium">
                  30% increase
                </div>
              </div>
            </div>

            {/* Testimonial Card 3 - Emily Johnson */}
            <div className="bg-white rounded-2xl p-8 shadow-lg relative">
              <div className="flex items-center space-x-4 mb-6">
                <div className="w-12 h-12 bg-purple-600 rounded-full flex items-center justify-center">
                  <span className="text-white font-bold text-lg">EJ</span>
                </div>
                <div>
                  <h4 className="font-bold text-gray-900">Emily Johnson</h4>
                  <p className="text-gray-600 text-sm">Small Business Owner</p>
                </div>
              </div>
              <p className="text-gray-700 italic mb-6 leading-relaxed">
                "As a business owner, I need clear financial insights. Ankfin gives me both personal and business clarity."
              </p>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <div className="bg-green-600 text-white px-3 py-1 rounded-full text-sm font-medium">
                  200% ROI
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-6 py-20 bg-gradient-to-r from-purple-600 to-pink-600">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6 leading-tight">
            Ready to Transform Your Financial Life?
          </h2>
          <p className="text-xl text-white mb-12 leading-relaxed">
            Join thousands of users who are already building wealth with AI-powered insights.
          </p>
          
          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-6 mb-8">
            <button 
              onClick={() => navigate('/signup')}
              className="px-8 py-4 bg-transparent border-2 border-white text-white rounded-xl font-semibold text-lg hover:bg-white hover:text-purple-600 transition-all flex items-center space-x-3"
            >
              <span>Start Your Free Trial</span>
              <ArrowRight className="w-5 h-5" />
            </button>
            <button 
              onClick={() => navigate('/pricing')}
              className="px-8 py-4 bg-transparent border-2 border-white text-white rounded-xl font-semibold text-lg hover:bg-white hover:text-purple-600 transition-all flex items-center space-x-3"
            >
              <span>View Pricing Plans</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>

          {/* Disclaimer */}
          <p className="text-white text-sm opacity-90">
            No credit card required • 30-day free trial • Cancel anytime
          </p>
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
                <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-blue-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-lg">A</span>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Ankfin</h3>
                  <p className="text-gray-500 text-sm">Your AI-powered Financial Operating System</p>
                </div>
              </div>

              {/* Right Side - Navigation Columns */}
              <div className="flex justify-between w-full">
                {/* Product Column */}
                <div>
                  <h4 className="font-bold text-gray-900 mb-3 text-sm">Product</h4>
                  <ul className="space-y-1">
                    <li><a href="#features" className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Features</a></li>
                    <li><a href="#pricing" className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Pricing</a></li>
                    <li><a href="#security" className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Security</a></li>
                  </ul>
                </div>

                {/* Company Column */}
                <div>
                  <h4 className="font-bold text-gray-900 mb-3 text-sm">Company</h4>
                  <ul className="space-y-1">
                    <li><a href="#about" className="text-gray-500 hover:text-gray-700 transition-colors text-sm">About</a></li>
                    <li><a href="#blog" className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Blog</a></li>
                    <li><a href="#careers" className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Careers</a></li>
                  </ul>
                </div>

                {/* Legal Column */}
                <div>
                  <h4 className="font-bold text-gray-900 mb-3 text-sm">Legal</h4>
                  <ul className="space-y-1">
                    <li><a href="#privacy" className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Privacy</a></li>
                    <li><a href="#terms" className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Terms</a></li>
                    <li><a href="#security" className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Security</a></li>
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
