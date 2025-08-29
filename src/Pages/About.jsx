import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield, Zap, Users, Target, Globe } from 'lucide-react';

export default function About() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button 
                onClick={() => navigate(-1)} 
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                <span>Back</span>
              </button>
              <div className="h-6 w-px bg-gray-300" />
              <img src="/ankfin-logo.png" alt="Ankfin" className="w-8 h-8 object-contain" />
              <span className="text-xl font-bold text-gray-900">About Ankfin</span>
            </div>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <section className="px-6 py-16 bg-gradient-to-br from-purple-50 to-indigo-50">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            Your AI-Powered Financial Operating System
          </h1>
          <p className="text-xl text-gray-600 mb-8 leading-relaxed">
            We're building the future of personal finance management, where artificial intelligence 
            works 24/7 to optimize your money and help you achieve your financial goals.
          </p>
        </div>
      </section>

      {/* Mission Section */}
      <section className="px-6 py-16 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-6">Our Mission</h2>
              <p className="text-lg text-gray-600 mb-6 leading-relaxed">
                To democratize financial intelligence by making advanced AI-powered money management 
                accessible to everyone, regardless of their financial knowledge or background.
              </p>
              <p className="text-lg text-gray-600 leading-relaxed">
                We believe that everyone deserves a personal CFO that never sleeps, never makes 
                emotional decisions, and always has your best financial interests at heart.
              </p>
            </div>
            <div className="bg-purple-50 rounded-2xl p-8 hover:shadow-lg hover:border-purple-200 transition-all duration-300 cursor-pointer">
              <div className="grid grid-cols-2 gap-6">
                <div className="text-center">
                  <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Target className="w-8 h-8 text-purple-600" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">Goal-Oriented</h3>
                  <p className="text-sm text-gray-600">Every feature designed to help you achieve your financial goals</p>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Zap className="w-8 h-8 text-purple-600" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">Automation First</h3>
                  <p className="text-sm text-gray-600">Smart automation handles the complexity so you don't have to</p>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Shield className="w-8 h-8 text-purple-600" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">Bank-Level Security</h3>
                  <p className="text-sm text-gray-600">Your data is protected with enterprise-grade security</p>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Users className="w-8 h-8 text-purple-600" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">User-Centric</h3>
                  <p className="text-sm text-gray-600">Built by financial experts for real people</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Story Section */}
      <section className="px-6 py-16 bg-gray-50">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">Our Story</h2>
          <div className="prose prose-lg max-w-none">
            <p className="text-gray-600 mb-6 leading-relaxed">
              Ankfin was born from a simple observation: most people struggle with money management 
              not because they lack intelligence, but because they lack the time, tools, and expertise 
              to make optimal financial decisions consistently.
            </p>
            <p className="text-gray-600 mb-6 leading-relaxed">
              Our founders, a team of financial technology experts and AI researchers, recognized 
              that artificial intelligence could bridge this gap. By combining advanced machine 
              learning with deep financial expertise, we could create a system that works tirelessly 
              to optimize every aspect of your financial life.
            </p>
            <p className="text-gray-600 leading-relaxed">
              Today, Ankfin serves thousands of users who trust our AI to manage their finances, 
              from automated savings and bill payments to intelligent investment recommendations 
              and cash flow optimization.
            </p>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="px-6 py-16 bg-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-gray-900 mb-12 text-center">Our Values</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Shield className="w-10 h-10 text-emerald-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">Trust & Transparency</h3>
              <p className="text-gray-600 leading-relaxed">
                We believe in complete transparency about how we handle your money and data. 
                Every decision our AI makes is explainable and auditable.
              </p>
            </div>
            <div className="text-center">
              <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Globe className="w-10 h-10 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">Accessibility</h3>
              <p className="text-gray-600 leading-relaxed">
                Financial intelligence shouldn't be a luxury. We're committed to making 
                advanced financial management accessible to everyone, regardless of income or background.
              </p>
            </div>
            <div className="text-center">
              <div className="w-20 h-20 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Zap className="w-10 h-10 text-purple-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">Innovation</h3>
              <p className="text-gray-600 leading-relaxed">
                We continuously push the boundaries of what's possible with AI and financial 
                technology, always seeking better ways to serve our users.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-6 py-16 bg-gradient-to-r from-purple-600 to-purple-800">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-6">Ready to Experience the Future of Finance?</h2>
          <p className="text-xl text-purple-100 mb-8">
            Join thousands of users who trust Ankfin to manage their financial future.
          </p>
          <button 
            onClick={() => navigate('/signup')}
            className="inline-flex items-center justify-center px-8 py-3 rounded-lg bg-gradient-to-r from-purple-600 to-purple-800 text-white font-semibold hover:from-purple-700 hover:to-purple-900 transition-all shadow-lg hover:shadow-xl"
          >
            Get Started Today
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-100">
        <div className="px-6 py-12">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col lg:flex-row justify-between items-start space-y-8 lg:space-y-0">
              <div className="flex items-center space-x-3">
                <img src="/ankfin-logo.png" alt="Ankfin" className="w-16 h-16 object-contain" />
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Ankfin</h3>
                  <p className="text-gray-500 text-sm">Your AI-powered Financial Operating System</p>
                </div>
              </div>
              <div className="flex w-full">
                <div className="flex-1">
                  <h4 className="font-bold text-gray-900 mb-3 text-sm">Product</h4>
                  <ul className="space-y-1">
                    <li><button onClick={() => navigate('/features')} className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Features</button></li>
                    <li><button onClick={() => navigate('/pricing')} className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Pricing</button></li>
                  </ul>
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-gray-900 mb-3 text-sm">Company</h4>
                  <ul className="space-y-1">
                    <li><button onClick={() => navigate('/about')} className="text-gray-500 hover:text-gray-700 transition-colors text-sm">About</button></li>
                    <li><button onClick={() => navigate('/contact')} className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Contact</button></li>
                  </ul>
                </div>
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
        <div className="border-t border-gray-200 px-6 py-6">
          <div className="max-w-7xl mx-auto text-center">
            <p className="text-sm text-gray-500">© 2025 AnkFin. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
