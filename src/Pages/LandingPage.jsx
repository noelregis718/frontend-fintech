import React from 'react';
import FloatingChatButton from '../components/chat/FloatingChatButton';
import { useNavigate } from 'react-router-dom';
import { Navbar1 } from '../components/ui/navbar-1';
import CTAWithVerticalMarquee from '../components/ui/cta-with-vertical-marquee';
import Footer7 from '../components/ui/footer-7';
import { AuroraBackground } from '../components/ui/aurora-background';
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
  PiggyBank,
  Folder,
  Bell,
  Play
} from 'lucide-react';

export default function LandingPage() {
  const navigate = useNavigate();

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
        
        {/* Navbar */}
        <div className="relative z-10">
          <Navbar1 />
        </div>

        {/* Hero Section */}
        <main className="px-6 pt-12 pb-20 relative z-10 min-h-[600px]">
          <div className="max-w-4xl mx-auto text-center">
            {/* Tag/Badge */}
            <div className="flex justify-center mb-8">
              <div className="inline-flex items-center space-x-2 bg-white border border-gray-300 rounded-3xl px-4 py-2">
                <div className="w-2 h-2 bg-purple-600 rounded-full"></div>
                <span className="text-sm font-medium text-gray-900">Smart AI for Your Finances</span>
              </div>
            </div>

            {/* Main Headline */}
            <h1 className="text-5xl md:text-6xl font-bold mb-6">
              <span className="text-gray-900">Your Personal</span>
              <br />
              <span className="bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent">Financial CFO</span>
            </h1>

            {/* Description - Three Lines */}
            <p className="text-base md:text-lg text-gray-600 mb-12 max-w-3xl mx-auto leading-relaxed text-center">
              Ankfin isn't just another money app. It's a Financial Operating System<br />
              that thinks with you by forecasting cash flow, automating savings,<br />
              and managing money proactively.
            </p>

            {/* Call-to-Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-6">
              <button
                onClick={() => navigate('/signup')}
                className="px-8 py-4 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-xl font-semibold text-lg hover:from-purple-700 hover:to-purple-900 transition-all flex items-center space-x-3 shadow-lg hover:shadow-xl"
              >
                <Bot className="w-5 h-5" />
                <span>Start AI CFO</span>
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
          </div>
        </main>
      </div>

      {/* Expense Tracking Section */}
      <section className="px-6 md:px-10 lg:px-12 py-16 bg-white overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center lg:mx-12">
            {/* Left Column - Content */}
            <div>
              {/* Header Stack */}
              <div className="space-y-6 mb-8">
                {/* Financial Management Badge */}
                <div className="inline-flex items-center gap-3 px-4 py-2 bg-white border border-gray-300 rounded-3xl">
                  <div className="w-2 h-2 bg-purple-600 rounded"></div>
                  <p className="text-sm font-medium text-gray-900">Financial Management</p>
                </div>

                {/* Main Heading */}
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 leading-tight">
                  Expense Tracking
                </h2>

                {/* Description */}
                <p className="text-base md:text-lg text-gray-600 leading-relaxed">
                  Automatically track, categorize, and analyze all your expenses in real-time, across all connected accounts.
                </p>
              </div>

              {/* Advantages */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
                {/* Real-Time Updates */}
                <div className="flex items-center gap-3 px-4 py-3 bg-white border border-gray-200 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-blue-500 flex-shrink-0" />
                  <p className="text-sm text-gray-600">Real-Time Updates</p>
                </div>

                {/* Automatic Categorization */}
                <div className="flex items-center gap-3 px-4 py-3 bg-white border border-gray-200 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-blue-500 flex-shrink-0" />
                  <p className="text-sm text-gray-600">Automatic Categorization</p>
                </div>

                {/* Unified Account View */}
                <div className="flex items-center gap-3 px-4 py-3 bg-white border border-gray-200 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-blue-500 flex-shrink-0" />
                  <p className="text-sm text-gray-600">Unified Account View</p>
                </div>

                {/* Detailed Spending Insights */}
                <div className="flex items-center gap-3 px-4 py-3 bg-white border border-gray-200 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-blue-500 flex-shrink-0" />
                  <p className="text-sm text-gray-600">Detailed Spending Insights</p>
                </div>
              </div>

              {/* Track Your Expenses Button */}
              <button
                onClick={() => navigate('/signup')}
                className="px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg font-medium text-sm hover:from-purple-700 hover:to-purple-900 transition-all shadow-lg hover:shadow-xl"
              >
                Track Your Expenses
              </button>
            </div>

            {/* Right Column - Image */}
            <div className="relative">
              <div className="relative rounded-xl overflow-hidden shadow-lg">
                <img 
                  src="/5.png" 
                  alt="Expense Tracking Dashboard" 
                  className="w-full h-auto object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Multi-Account Sync Section */}
      <section className="px-6 md:px-10 lg:px-12 py-16 bg-white overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center lg:mx-12">
            {/* Left Column - Image */}
            <div className="relative order-2 lg:order-1">
              <div className="relative rounded-xl overflow-hidden shadow-lg">
                <img 
                  src="/7.png" 
                  alt="Multi-Account Sync Dashboard" 
                  className="w-full h-auto object-contain"
                />
              </div>
            </div>

            {/* Right Column - Content */}
            <div className="order-1 lg:order-2">
              {/* Header Stack */}
              <div className="space-y-6 mb-8">
                {/* Synchronization Badge */}
                <div className="inline-flex items-center gap-3 px-4 py-2 bg-white border border-gray-300 rounded-3xl">
                  <div className="w-2 h-2 bg-purple-600 rounded"></div>
                  <p className="text-sm font-medium text-gray-900">Synchronization</p>
                </div>

                {/* Main Heading */}
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 leading-tight">
                  Multi-Account Sync
                </h2>

                {/* Description */}
                <p className="text-base md:text-lg text-gray-600 leading-relaxed">
                  Effortlessly link all your bank accounts, credit cards, and payment platforms in one dashboard for a unified view of your finances.
                </p>
              </div>

              {/* Advantages */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
                {/* All Accounts in One Place */}
                <div className="flex items-center gap-3 px-4 py-3 bg-white border border-gray-200 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-blue-500 flex-shrink-0" />
                  <p className="text-sm text-gray-600">All Accounts in One Place</p>
                </div>

                {/* Financial Management */}
                <div className="flex items-center gap-3 px-4 py-3 bg-white border border-gray-200 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-blue-500 flex-shrink-0" />
                  <p className="text-sm text-gray-600">Financial Management</p>
                </div>

                {/* Real-Time Synchronization */}
                <div className="flex items-center gap-3 px-4 py-3 bg-white border border-gray-200 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-blue-500 flex-shrink-0" />
                  <p className="text-sm text-gray-600">Real-Time Synchronization</p>
                </div>

                {/* Financial Overview */}
                <div className="flex items-center gap-3 px-4 py-3 bg-white border border-gray-200 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-blue-500 flex-shrink-0" />
                  <p className="text-sm text-gray-600">Financial Overview</p>
                </div>
              </div>

              {/* Sync Your Accounts Button */}
              <button
                onClick={() => navigate('/signup')}
                className="px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg font-medium text-sm hover:from-purple-700 hover:to-purple-900 transition-all shadow-lg hover:shadow-xl"
              >
                Sync Your Accounts
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Custom Budgets Section */}
      <section className="px-6 md:px-10 lg:px-12 py-16 bg-white overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center lg:mx-12">
            {/* Left Column - Content */}
            <div>
              {/* Header Stack */}
              <div className="space-y-6 mb-8">
                {/* Budget Badge */}
                <div className="inline-flex items-center gap-3 px-4 py-2 bg-white border border-gray-300 rounded-3xl">
                  <div className="w-2 h-2 bg-purple-600 rounded"></div>
                  <p className="text-sm font-medium text-gray-900">Budget</p>
                </div>

                {/* Main Heading */}
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 leading-tight">
                  Custom Budgets
                </h2>

                {/* Description */}
                <p className="text-base md:text-lg text-gray-600 leading-relaxed">
                  Create personalized budgets for specific categories like groceries, entertainment, and transportation, and monitor your spending against these limits.
                </p>
              </div>

              {/* Advantages */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
                {/* Personalized Spending Limits */}
                <div className="flex items-center gap-3 px-4 py-3 bg-white border border-gray-200 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-blue-500 flex-shrink-0" />
                  <p className="text-sm text-gray-600">Personalized Spending Limits</p>
                </div>

                {/* Real-Time Budget Tracking */}
                <div className="flex items-center gap-3 px-4 py-3 bg-white border border-gray-200 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-blue-500 flex-shrink-0" />
                  <p className="text-sm text-gray-600">Real-Time Budget Tracking</p>
                </div>

                {/* Flexible Adjustments */}
                <div className="flex items-center gap-3 px-4 py-3 bg-white border border-gray-200 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-blue-500 flex-shrink-0" />
                  <p className="text-sm text-gray-600">Flexible Adjustments</p>
                </div>

                {/* Visual Spending Alerts */}
                <div className="flex items-center gap-3 px-4 py-3 bg-white border border-gray-200 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-blue-500 flex-shrink-0" />
                  <p className="text-sm text-gray-600">Visual Spending Alerts</p>
                </div>
              </div>

              {/* Create Your Budget Button */}
              <button
                onClick={() => navigate('/signup')}
                className="px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg font-medium text-sm hover:from-purple-700 hover:to-purple-900 transition-all shadow-lg hover:shadow-xl"
              >
                Create Your Budget
              </button>
            </div>

            {/* Right Column - Image */}
            <div className="relative">
              <div className="relative rounded-xl overflow-hidden shadow-lg">
                <img 
                  src="/9.png" 
                  alt="Custom Budgets Dashboard" 
                  className="w-full h-auto object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action Section */}
      <section className="w-full">
        <CTAWithVerticalMarquee
          onGetStarted={() => navigate('/signup')}
          onScheduleDemo={() => window.open('https://cal.com/noel-regis/30min', '_blank', 'noopener,noreferrer')}
        />
      </section>

      {/* Footer */}
      <Footer7 />
      {/* Floating AI Chat */}
      <FloatingChatButton />
    </div>
  );
}
