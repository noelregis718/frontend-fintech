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
  Star,
  Target
} from 'lucide-react';
import { Brain } from 'lucide-react';

export default function Features() {
  const navigate = useNavigate();

  const handlePricingNavigation = () => {
    navigate('/pricing');
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 100);
  };
  const goto = (path) => { navigate(path); if (typeof window !== 'undefined') { window.scrollTo({ top: 0, behavior: 'smooth' }); } };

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
                 <h1 className="text-2xl font-bold" style={{color: '#5E4184'}}>Ankfin</h1>
                 <p className="text-sm text-gray-500 text-left">AI CFO</p>
               </div>
            </button>
          </div>

          {/* Right Side - Navigation Links and Buttons */}
          <div className="flex items-center space-x-8">
            <nav className="flex items-center space-x-6">
              <span className="text-purple-600 font-semibold">Features</span>
              <button 
                onClick={handlePricingNavigation}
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
      <main className="px-6 md:px-10 py-20">
        <div className="max-w-5xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-14 items-center justify-items-center">
            {/* Left Column - Hero Content */}
            <div>
              {/* AI Tag */}
              <div className="inline-flex items-center space-x-2 bg-purple-100 text-purple-700 px-4 py-2 rounded-full mb-8 transition-all duration-200 hover:bg-purple-200 hover:shadow-md hover:-translate-y-0.5 cursor-pointer">
                <Zap className="w-4 h-4 text-purple-700" />
                <span className="text-sm font-medium">AI-Powered Financial Management</span>
              </div>

              {/* Main Headline */}
              <h1 className="text-3xl md:text-4xl font-bold mb-5 leading-tight">
                <span className="text-gray-900">Your Personal </span>
                <span className="text-purple-600">AI CFO for</span>
                <br />
                <span className="text-gray-900">Smarter Money</span>
                <br />
                <span className="text-gray-900">Decisions</span>
              </h1>

              {/* Description */}
              <p className="text-base md:text-lg text-gray-600 mb-6 leading-relaxed max-w-xl">
                Ankfin transforms how you manage money and changes your perspective on financial planning with AI-powered insights, automated savings, and intelligent financial planning. Take control of your financial future today.
              </p>

              {/* Call-to-Action Buttons */}
              <div className="flex flex-col sm:flex-row items-start space-y-3 sm:space-y-0 sm:space-x-4 mb-8">
                <button 
                  onClick={() => navigate('/signup')}
                  className="px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-xl font-semibold text-sm md:text-base hover:from-purple-700 hover:to-purple-900 transition-all flex items-center space-x-3 shadow-md"
                >
                  <span>Start Free Trial</span>
                  <ArrowRight className="w-4 h-4 text-white" />
                </button>
                <button 
                  onClick={handlePricingNavigation}
                  className="px-6 py-3 bg-white border-2 border-gray-300 text-gray-700 rounded-xl font-semibold text-sm md:text-base hover:bg-gray-50 transition-all flex items-center space-x-3"
                >
                  <span>View Pricing</span>
                  <ArrowRight className="w-4 h-4 text-purple-600" />
                </button>
              </div>

              {/* Trust Badges */}
              <div className="flex items-center space-x-8">
                <div className="group flex items-center space-x-2 text-gray-700 cursor-pointer transition-all duration-200 hover:text-green-700 hover:-translate-y-0.5">
                  <Shield className="w-5 h-5 text-green-600 transition-colors group-hover:text-green-700" />
                  <span className="text-sm">Bank-Level Security</span>
                </div>
              </div>
            </div>

            {/* Right Column - Monthly Overview Card (styled to match design) */}
            <div className="flex justify-center lg:justify-center">
              <div className="relative">
                {/* Cascading shadow layers: top-left and bottom-right offsets */}
                <div className="absolute inset-0 -translate-x-4 -translate-y-4 rounded-[28px] bg-purple-300/40 shadow-xl"></div>
                <div className="absolute inset-0 translate-x-4 translate-y-4 rounded-[28px] bg-purple-300/50 shadow-2xl"></div>
                
                {/* Main card */}
                <div className="relative rounded-[26px] p-6 sm:p-7 shadow-2xl border border-purple-200 w-full max-w-lg"
                  style={{ background: 'linear-gradient(180deg, rgba(255,255,255,1) 75%, rgba(238,229,255,0.6) 100%)' }}>
                  {/* Card Header */}
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <h3 className="text-lg sm:text-xl font-bold text-gray-900">Monthly Overview</h3>
                      <p className="text-gray-500 text-sm">August 2025</p>
                    </div>
                    <div className="bg-green-100 text-green-600 px-3 py-1 rounded-full text-sm font-medium border border-green-200">
                      +12.5%
                    </div>
                  </div>

                  {/* Financial Metrics */}
                  <div className="grid grid-cols-2 gap-4 mb-6 sm:mb-8">
                    {/* Saved Amount */}
                    <div className="bg-green-50 rounded-[20px] p-4 sm:p-5 shadow-sm">
                      <div className="flex items-center space-x-2 mb-1.5">
                        <Wallet className="w-4 h-4 text-green-600" />
                        <span className="text-xs font-medium text-gray-700">Saved</span>
                      </div>
                      <div className="text-2xl sm:text-3xl font-bold text-gray-900">$2,847</div>
                    </div>
                    
                    {/* Goals Progress */}
                    <div className="bg-blue-50 rounded-[20px] p-4 sm:p-5 shadow-sm">
                      <div className="flex items-center space-x-2 mb-1.5">
                        <Zap className="w-4 h-4 text-blue-600" />
                        <span className="text-xs font-medium text-gray-700">Goals</span>
                      </div>
                      <div className="text-2xl sm:text-3xl font-bold text-gray-900">67%</div>
                    </div>
                  </div>

                  {/* AI Recommendation Header (separate pill) */}
                  <div className="flex items-center justify-between rounded-full bg-purple-100/60 border border-purple-200 px-4 py-2 mb-3 shadow-sm">
                    <div className="flex items-center space-x-2">
                      <Brain className="w-5 h-5 text-purple-600" />
                      <span className="font-semibold text-gray-900 text-sm">AI Recommendation</span>
                    </div>
                    <div className="bg-white/80 text-gray-700 px-3 py-1 rounded-full text-xs font-medium border border-gray-200">
                      New
                    </div>
                  </div>

                  {/* AI Recommendation Content Box */}
                  <p className="text-gray-700 text-sm mb-4">
                    "You can save an extra $340 this month by optimizing your subscription spending."
                  </p>
                  <button onClick={() => navigate('/signup?tab=signup')} className="w-full bg-gradient-to-r from-purple-600 to-purple-800 hover:from-purple-700 hover:to-purple-900 text-white py-3 px-4 rounded-xl text-sm font-semibold transition-all shadow-md">
                    Apply Recommendation
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Features Section */}
      <section className="px-8 md:px-20 py-16 bg-gray-50">
        <div className="max-w-5xl mx-auto">
          {/* Section Header */}
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
              Everything You Need to Master Your Finances
            </h2>
            <p className="text-base md:text-lg text-gray-600 max-w-2xl mx-auto">
              From AI-powered insights to automated savings, Ankfin provides all the tools you need to achieve your financial goals.
            </p>
          </div>

          {/* Feature Cards - 2 rows, 3 columns */}
          <div className="grid md:grid-cols-3 gap-8">
            {/* Row 1 - Card 1 - AI Personal CFO */}
            <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow">
              <div className="w-12 h-12 bg-purple-600 rounded-xl flex items-center justify-center mb-5">
                <Brain className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">AI Personal CFO</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Get personalized financial advice powered by advanced AI that learns your spending patterns and goals.
              </p>
            </div>

            {/* Row 1 - Card 2 - Smart Split Engine */}
            <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow">
              <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center mb-5">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Smart Split Engine</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Automatically allocate your income across savings, bills, and goals based on AI optimization.
              </p>
            </div>

            {/* Row 1 - Card 3 - Goal Buckets */}
            <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow">
              <div className="w-12 h-12 bg-green-600 rounded-xl flex items-center justify-center mb-5">
                <Target className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Goal Buckets</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Set and track multiple financial goals with non-custodial wallets that keep your money secure.
              </p>
            </div>

            {/* Row 2 - Card 4 - Intelligent Forecasting */}
            <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow">
              <div className="w-12 h-12 bg-orange-600 rounded-xl flex items-center justify-center mb-5">
                <BarChart3 className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Intelligent Forecasting</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                See your financial future with AI-powered predictions and scenario planning.
              </p>
            </div>

            {/* Row 2 - Card 5 - Subscription Manager */}
            <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow">
              <div className="w-12 h-12 bg-red-600 rounded-xl flex items-center justify-center mb-5">
                <CreditCard className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Subscription Manager</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Track, optimize, and cancel unwanted subscriptions with AI-powered recommendations.
              </p>
            </div>

            {/* Row 2 - Card 6 - Financial Marketplace */}
            <div className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-5 bg-gradient-to-br from-indigo-500 to-violet-600">
                <Wallet className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Financial Marketplace</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Discover the best financial products tailored to your profile and goals.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="px-8 md:px-20 py-16" style={{ background: 'linear-gradient(135deg, #F2F0FF 0%, #EEEAFB 100%)' }}>
        <div className="max-w-5xl mx-auto">
          {/* Section Header */}
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
              Trusted by Thousands of Smart Savers
            </h2>
          </div>

          {/* Testimonial Cards */}
          <div className="grid md:grid-cols-3 gap-6">
            {/* Testimonial Card 1 - Sarah Chen */}
            <div className="bg-white rounded-2xl p-6 shadow-lg relative transition-transform duration-200 hover:-translate-y-1 hover:shadow-2xl">
              <div className="flex items-center space-x-4 mb-5">
                <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center">
                  <span className="text-white font-bold text-base">SC</span>
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 text-sm md:text-base">Sarah Chen</h4>
                  <p className="text-gray-600 text-xs">Marketing Manager</p>
                </div>
              </div>
              <p className="text-gray-700 italic mb-5 leading-relaxed text-sm">
                "Ankfin's AI insights helped me understand my spending patterns better. I'm now saving $200 more each month without feeling restricted."
              </p>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <div className="bg-green-600 text-white px-2.5 py-0.5 rounded-full text-xs font-medium">
                  $200/month saved
                </div>
              </div>
            </div>

            {/* Testimonial Card 2 - Michael Rodriguez */}
            <div className="bg-white rounded-2xl p-6 shadow-lg relative transition-transform duration-200 hover:-translate-y-1 hover:shadow-2xl">
              <div className="flex items-center space-x-4 mb-5">
                <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center">
                  <span className="text-white font-bold text-base">MR</span>
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 text-sm md:text-base">Michael Rodriguez</h4>
                  <p className="text-gray-600 text-xs">Software Engineer</p>
                </div>
              </div>
              <p className="text-gray-700 italic mb-5 leading-relaxed text-sm">
                "The split engine automatically optimizes my paycheck. I'm saving 30% more without even thinking about it."
              </p>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <div className="bg-green-600 text-white px-2.5 py-0.5 rounded-full text-xs font-medium">
                  30% increase
                </div>
              </div>
            </div>

            {/* Testimonial Card 3 - Emily Johnson */}
            <div className="bg-white rounded-2xl p-6 shadow-lg relative transition-transform duration-200 hover:-translate-y-1 hover:shadow-2xl">
              <div className="flex items-center space-x-4 mb-5">
                <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center">
                  <span className="text-white font-bold text-base">EJ</span>
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 text-sm md:text-base">Emily Johnson</h4>
                  <p className="text-gray-600 text-xs">Small Business Owner</p>
                </div>
              </div>
              <p className="text-gray-700 italic mb-5 leading-relaxed text-sm">
                "As a business owner, I need clear financial insights. Ankfin gives me both personal and business clarity."
              </p>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <div className="bg-green-600 text-white px-2.5 py-0.5 rounded-full text-xs font-medium">
                  200% ROI
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-10 md:px-20 py-16 bg-gradient-to-r from-purple-600 to-pink-600">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-5 leading-tight">
            Ready to Transform Your Financial Life?
          </h2>
          <p className="text-base md:text-lg text-white mb-10 leading-relaxed">
            Join other people who are already building wealth with AI-powered insights.
          </p>
          
          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center space-y-3 sm:space-y-0 sm:space-x-5 mb-6">
            <button 
              onClick={() => navigate('/signup')}
              className="px-6 py-3 bg-transparent border-2 border-white text-white rounded-xl font-semibold text-sm md:text-base hover:bg-white hover:text-purple-600 transition-all flex items-center space-x-3"
            >
              <span>Start Your Free Trial</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button 
              onClick={handlePricingNavigation}
              className="px-6 py-3 bg-transparent border-2 border-white text-white rounded-xl font-semibold text-sm md:text-base hover:bg-white hover:text-purple-600 transition-all flex items-center space-x-3"
            >
              <span>View Pricing Plans</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Disclaimer */}
          <p className="text-white text-xs md:text-sm opacity-90">
            14-day free trial • Cancel anytime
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
                <img src="/ankfin-logo.png" alt="Ankfin" className="w-16 h-16 object-contain" />
                <div>
                  <button 
                    onClick={() => navigate('/')}
                    className="text-xl font-bold hover:opacity-80 transition-opacity cursor-pointer"
                    style={{color: '#5E4184'}}
                  >
                    Ankfin
                  </button>
                  <p className="text-gray-500 text-sm">AI-powered Financial Operating System</p>
                </div>
              </div>

              {/* Right Side - Navigation Columns */}
              <div className="flex w-full">
                {/* Product Column */}
                <div className="flex-1">
                  <h4 className="font-bold text-gray-900 mb-3 text-sm">Product</h4>
                  <ul className="space-y-1">
                    <li><button onClick={() => goto('/features')} className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Features</button></li>
                    <li><button onClick={() => goto('/pricing')} className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Pricing</button></li>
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
