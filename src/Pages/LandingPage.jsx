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
  Calendar,
  Sparkles,
  Bot,
  RefreshCw,
  Target,
  PiggyBank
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
              <img src="/ankfin-logo.png" alt="Ankfin" className="w-16 h-16 object-contain" />
              <div>
                <h1 className="text-2xl font-bold" style={{color: '#5E4184'}}>Ankfin</h1>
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
                onClick={() => navigate('/signup?tab=signin')}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Sign In
              </button>
              <button 
                onClick={() => navigate('/signup?tab=signup')}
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
          {/* AI & Automation Tag - Enhanced Interactive Version */}
          <div className="group relative inline-flex items-center space-x-2 bg-gradient-to-r from-purple-100 via-blue-50 to-purple-100 text-purple-700 px-4 py-2 rounded-full mb-8 cursor-pointer transform transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-purple-200/50 border border-purple-200/50 hover:border-purple-300/70 overflow-hidden">
            {/* Animated background gradient on hover */}
            <div className="absolute inset-0 bg-gradient-to-r from-purple-200 via-blue-100 to-purple-200 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            
            {/* Animated icon with pulse effect */}
            <div className="relative z-10">
              <Sparkles className="w-4 h-4 text-purple-700 group-hover:text-purple-800 transition-all duration-300 group-hover:animate-pulse" />
            </div>
            
            {/* Text with enhanced typography */}
            <span className="relative z-10 text-sm font-medium tracking-wide group-hover:text-purple-800 transition-colors duration-300">
              Powered by AI & Automation
            </span>
            
            {/* Subtle sparkle effect on hover */}
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-400 rounded-full opacity-0 group-hover:opacity-100 group-hover:animate-ping transition-all duration-500"></div>
            
            {/* Hover tooltip/info */}
            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-3 px-4 py-2 bg-gray-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none whitespace-nowrap z-20">
              <span>Smart algorithms & machine learning</span>
              <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
            </div>
          </div>

          {/* Main Headline */}
          <h1 className="text-5xl md:text-6xl font-bold mb-6">
            <span className="text-gray-900">Your Personal </span>
            <span className="bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent">Financial CFO</span>
          </h1>

          {/* Sub-headline / Description */}
          <p className="text-base text-gray-700 mb-12 max-w-2xl mx-auto leading-relaxed text-left">
            Ankfin isn't just another money app. It's a Financial Operating System that thinks with<br />
            you by forecasting cash flow, automating savings, and managing money proactively.
          </p>

          {/* Call-to-Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-6 mb-12">
            <button 
              onClick={() => navigate('/signup')}
              className="px-8 py-4 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-xl font-semibold text-lg hover:from-purple-700 hover:to-purple-900 transition-all flex items-center space-x-3 shadow-lg hover:shadow-xl"
            >
              <Bot className="w-5 h-5" />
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
          <div className="flex flex-wrap justify-center items-center gap-8 mb-4">
            <div className="flex items-center space-x-2 group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-green-200/50">
              <Shield className="w-5 h-5 text-green-600 group-hover:text-green-800 group-hover:animate-pulse transition-all duration-300" />
              <span className="text-sm font-medium text-gray-700 group-hover:text-gray-900 transition-colors duration-300">Bank-Level Security</span>
            </div>
            <div className="flex items-center space-x-2 group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-green-200/50">
              <CheckCircle className="w-5 h-5 text-green-600 group-hover:text-green-800 group-hover:animate-pulse transition-all duration-300" />
              <span className="text-sm font-medium text-gray-700 group-hover:text-gray-900 transition-colors duration-300">Non-Custodial</span>
            </div>
            <div className="flex items-center space-x-2 group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-amber-200/50">
              <Star className="w-5 h-5 text-amber-600 group-hover:text-amber-800 group-hover:animate-pulse transition-all duration-300" />
              <span className="text-sm font-medium text-gray-700 group-hover:text-gray-900 transition-colors duration-300">Trusted by 50k+ Users</span>
            </div>
          </div>
        </div>
      </main>

      {/* Financial Intelligence Section */}
      <section className="px-6 pt-4 pb-20 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          {/* Section Header */}
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
              Financial Intelligence That Never Sleeps
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Our AI-powered features work 24/7 to optimize your finances automatically.
            </p>
          </div>

          {/* Feature Cards */}
          <div className="grid md:grid-cols-3 gap-6">
            {/* Card 1 - Split Engine */}
            <div className="bg-purple-50 border border-purple-200 rounded-2xl p-8 hover:shadow-lg transition-shadow">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mb-8">
                <Clock className="w-8 h-8 text-purple-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-6">Split Engine</h3>
              <p className="text-gray-600 mb-8 leading-relaxed">
                Automatically divides every paycheck into buckets for bills, savings, taxes, and spending. No thinking required.
              </p>
              <ul className="space-y-4">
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
            <div className="bg-green-50 border border-green-200 rounded-2xl p-8 hover:shadow-lg transition-shadow">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-8">
                <BarChart3 className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-6">AI Forecasting</h3>
              <p className="text-gray-600 mb-8 leading-relaxed">
                Predicts your cash flow, identifies savings gaps, and answers "can I afford this?" before you even ask.
              </p>
              <ul className="space-y-4">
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
            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-8 hover:shadow-lg transition-shadow">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-8">
                <MessageCircle className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-6">AI Chat CFO</h3>
              <p className="text-gray-600 mb-8 leading-relaxed">
                Natural conversations with your personal CFO. Get instant answers, advice, and financial guidance anytime.
              </p>
              <ul className="space-y-4">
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
      <section className="px-6 py-16 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Column - Content */}
            <div>
              {/* Automation First Tag */}
              <div className="group relative inline-flex items-center space-x-2 bg-gradient-to-r from-orange-50 via-amber-50 to-orange-50 text-orange-700 px-3 py-1.5 rounded-full mb-6 cursor-pointer transform transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-orange-200/50 border border-orange-200/50 hover:border-orange-300/70 overflow-hidden">
                {/* Animated background gradient on hover */}
                <div className="absolute inset-0 bg-gradient-to-r from-orange-200 via-amber-100 to-orange-200 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                
                {/* Animated icon with pulse effect */}
                <div className="relative z-10">
                  <Zap className="w-3.5 h-3.5 text-orange-700 group-hover:text-orange-800 transition-all duration-300 group-hover:animate-pulse" />
                </div>
                
                {/* Text with enhanced typography */}
                <span className="relative z-10 text-xs font-medium tracking-wide group-hover:text-orange-800 transition-colors duration-300">
                  Automation First
                </span>
                
                {/* Subtle sparkle effect on hover */}
                <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-yellow-400 rounded-full opacity-0 group-hover:opacity-100 group-hover:animate-ping transition-all duration-500"></div>
                
                {/* Hover tooltip/info */}
                <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-3 px-4 py-2 bg-gray-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none whitespace-nowrap z-20">
                  <span>Smart workflows & automated processes</span>
                  <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                </div>
              </div>

              {/* Main Heading */}
              <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4 leading-tight">
                The Less You Think About Money, The Better
              </h2>

              {/* Description */}
              <p className="text-base text-gray-600 mb-8 leading-relaxed">
                Our Financial Operating System runs in the background, making smart decisions and optimizing your finances while you focus on what matters most.
              </p>

              {/* Feature Highlights */}
              <div className="space-y-6">
                {/* Goal Buckets */}
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0 group cursor-pointer transition-all duration-300 hover:scale-110 hover:shadow-lg hover:shadow-purple-200/50 hover:bg-purple-200">
                    <Target className="w-6 h-6 text-purple-600 group-hover:text-purple-800 transition-all duration-300 group-hover:animate-pulse" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-1">Goal Buckets</h3>
                    <p className="text-gray-600 text-sm">Smart savings goals with automated transfers and progress tracking.</p>
                  </div>
                </div>

                {/* Non-Custodial Savings */}
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 group cursor-pointer transition-all duration-300 hover:scale-110 hover:shadow-lg hover:shadow-green-200/50 hover:bg-green-200">
                    <PiggyBank className="w-6 h-6 text-green-600 group-hover:text-green-800 transition-all duration-300 group-hover:animate-pulse" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-1">Non-Custodial Savings</h3>
                    <p className="text-gray-600 text-sm">Your money stays in your accounts while we optimize automatically.</p>
                  </div>
                </div>

                {/* Smart Marketplace */}
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center flex-shrink-0 group cursor-pointer transition-all duration-300 hover:scale-110 hover:shadow-lg hover:shadow-orange-200/50 hover:bg-orange-200">
                    <CreditCard className="w-6 h-6 text-orange-600 group-hover:text-orange-800 transition-all duration-300 group-hover:animate-pulse" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-1">Smart Marketplace</h3>
                    <p className="text-gray-600 text-sm">Personalized financial product recommendations at the right time.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column - Monthly Analysis Card */}
            <div className="flex justify-center lg:justify-end">
              <div className="bg-purple-50 border border-purple-200 rounded-2xl p-6 w-full max-w-md hover:shadow-lg hover:shadow-purple-200/50 transition-all duration-300 cursor-pointer">
                {/* Card Header */}
                <div className="flex justify-between items-start mb-6">
                  <h3 className="text-xl font-bold text-gray-900">Monthly Analysis</h3>
                  <div className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-medium">
                    +18% efficiency
                  </div>
                </div>

                {/* Financial Metrics */}
                <div className="space-y-4 mb-6">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700 text-sm">Income optimized:</span>
                    <span className="text-gray-900 font-semibold">$5,200</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700 text-sm">Auto-saved:</span>
                    <span className="text-green-600 font-semibold">$1,547</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700 text-sm">Bills paid:</span>
                    <span className="text-blue-600 font-semibold">$2,340</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700 text-sm">Safe to spend:</span>
                    <span className="text-orange-600 font-semibold">$1,313</span>
                  </div>
                </div>

                {/* Summary Statement */}
                <p className="text-xs text-gray-600 flex items-center space-x-2">
                  <Bot className="w-4 h-4 text-gray-600" />
                  <span>AI optimized your finances and saved you $247 this month.</span>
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
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
            Ready to Meet Your AI CFO?
          </h2>

          {/* Description */}
          <div className="bg-purple-50 px-10 py-6 rounded-lg mb-3">
            <p className="text-lg text-gray-700 text-center">
              Join thousands of users who've automated their finances and gained financial peace of mind.
            </p>
          </div>

          {/* Call-to-Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-6 mb-6">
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
                <img src="/ankfin-logo.png" alt="Ankfin" className="w-20 h-20 object-contain" />
                <div>
                  <h3 className="text-xl font-bold" style={{color: '#5E4184'}}>Ankfin</h3>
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
