import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield, Zap, Users, Target, Globe, Sparkles, TrendingUp, CheckCircle, Heart, Lightbulb, Rocket, Star, Award, Clock } from 'lucide-react';

export default function About() {
  const navigate = useNavigate();

  const handleFeaturesNavigation = () => {
    navigate('/features');
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 100);
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header (match Privacy page style) */}
      <div className="relative bg-gradient-to-r from-slate-900 via-purple-900 to-slate-900 overflow-hidden">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="absolute inset-0">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-transparent via-white/5 to-transparent"></div>
        </div>
        <div className="relative max-w-7xl mx-auto px-6 py-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-6">
              <button 
                onClick={() => navigate(-1)} 
                className="flex items-center space-x-2 text-white/80 hover:text-white transition-all duration-200 hover:bg-white/10 px-4 py-2 rounded-xl backdrop-blur-sm"
              >
                <ArrowLeft className="w-5 h-5" />
                <span className="text-sm font-medium">Back</span>
              </button>
              <div className="h-8 w-px bg-white/20" />
              <div className="flex items-center space-x-4">
                <div>
                  <h1 className="text-3xl font-bold text-white">About Ankfin</h1>
                  <p className="text-white/60 text-sm">Learn about our mission and values</p>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-4"></div>
          </div>
        </div>
      </div>

      

      {/* Mission Section - Storytelling */}
      <section className="px-12 md:px-24 py-16 bg-white relative overflow-hidden">
        {/* Background Elements */}
        <div className="absolute inset-0">
          <div className="absolute top-20 left-10 w-32 h-32 bg-purple-100 rounded-full opacity-30 blur-2xl"></div>
          <div className="absolute bottom-20 right-10 w-40 h-40 bg-purple-100 rounded-full opacity-20 blur-2xl"></div>
        </div>
        
        <div className="relative max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6 leading-tight">
              Democratizing Financial 
              <span className="bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent"> Intelligence</span>
            </h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto leading-relaxed">
              We believe everyone deserves access to world-class financial management, regardless of their background or expertise.
            </p>
          </div>
          
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div className="space-y-6">
              <div className="group">
                <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100 hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-purple-500 to-purple-600 rounded-bl-2xl opacity-10"></div>
                  <div className="flex items-start space-x-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-300">
                      <TrendingUp className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 mb-3">Accessible AI-Powered Management</h3>
                      <p className="text-gray-600 leading-relaxed">
                        To democratize financial intelligence by making advanced AI-powered money management 
                        accessible to everyone, regardless of their financial knowledge or background.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="group">
                <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100 hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-purple-500 to-purple-600 rounded-bl-2xl opacity-10"></div>
                  <div className="flex items-start space-x-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-300">
                      <Users className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 mb-3">Your Personal CFO</h3>
                      <p className="text-gray-600 leading-relaxed">
                        We believe that everyone deserves a personal CFO that never sleeps, never makes 
                        emotional decisions, and always has your best financial interests at heart.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-purple-50 to-white rounded-2xl p-8 shadow-2xl border border-purple-100 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-purple-500 to-purple-600"></div>
              <h3 className="text-2xl font-bold text-gray-900 mb-8 text-center">Our Core Principles</h3>
              <div className="grid grid-cols-2 gap-6">
                <div className="text-center group">
                  <div className="w-16 h-16 bg-gradient-to-br from-purple-100 to-purple-200 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                    <Target className="w-8 h-8 text-purple-600" />
                  </div>
                  <h4 className="text-base font-bold text-gray-900 mb-2">Goal-Oriented</h4>
                  <p className="text-sm text-gray-600 leading-relaxed">Every feature designed to help you achieve your financial goals</p>
                </div>
                <div className="text-center group">
                  <div className="w-16 h-16 bg-gradient-to-br from-purple-100 to-purple-200 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                    <Zap className="w-8 h-8 text-purple-600" />
                  </div>
                  <h4 className="text-base font-bold text-gray-900 mb-2">Automation First</h4>
                  <p className="text-sm text-gray-600 leading-relaxed">Smart automation handles the complexity so you don't have to</p>
                </div>
                <div className="text-center group">
                  <div className="w-16 h-16 bg-gradient-to-br from-purple-100 to-purple-200 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                    <Shield className="w-8 h-8 text-purple-600" />
                  </div>
                  <h4 className="text-base font-bold text-gray-900 mb-2">Bank-Level Security</h4>
                  <p className="text-sm text-gray-600 leading-relaxed">Your data is protected with enterprise-grade security</p>
                </div>
                <div className="text-center group">
                  <div className="w-16 h-16 bg-gradient-to-br from-purple-100 to-purple-200 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                    <Users className="w-8 h-8 text-purple-600" />
                  </div>
                  <h4 className="text-base font-bold text-gray-900 mb-2">User-Centric</h4>
                  <p className="text-sm text-gray-600 leading-relaxed">Designed with real users in mind, making complex finance simple</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Story Section - Timeline Design */}
      <section className="px-12 md:px-24 py-16 bg-white relative overflow-hidden">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <div className="inline-flex items-center space-x-2 bg-purple-50 text-purple-700 px-4 py-2 rounded-full text-sm font-medium mb-6 shadow-sm border border-purple-100 transition-all duration-300 hover:bg-purple-100 hover:shadow-md hover:scale-105 cursor-pointer">
              <Lightbulb className="w-4 h-4" />
              <span>Our Journey</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6 leading-tight">
              The Story Behind 
              <span className="bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent"> Ankfin</span>
            </h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto leading-relaxed">
              From observation to innovation, discover how we're transforming financial intelligence
            </p>
          </div>
          
          {/* Timeline Container */}
          <div className="relative">
            {/* Vertical Timeline Line */}
            <div className="absolute left-1/2 transform -translate-x-1/2 w-1 h-full bg-gradient-to-b from-purple-500 to-purple-600 hidden lg:block"></div>
            
            {/* Timeline Items */}
            <div className="space-y-16">
              {/* Step 1 - The Observation */}
              <div className="relative flex flex-col lg:flex-row items-center gap-8">
                <div className="w-full lg:w-5/12">
                  <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100 hover:shadow-xl transition-all duration-300 relative">
                    <div className="flex items-start space-x-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg">
                        <span className="text-xl font-bold text-white">1</span>
                      </div>
                      <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 mb-2">The Observation</h3>
                        <p className="text-sm text-purple-600 font-medium mb-4">Where it all began</p>
                        <p className="text-gray-600 leading-relaxed">
                          Ankfin was born from a simple observation: most people struggle with money management 
                          not because they lack intelligence, but because they lack the time, tools, and expertise 
                          to make optimal financial decisions consistently.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Timeline Dot */}
                <div className="hidden lg:block w-4 h-4 bg-purple-500 rounded-full border-4 border-white shadow-lg z-10"></div>
                
                <div className="w-full lg:w-5/12"></div>
              </div>
              
              {/* Step 2 - The Vision */}
              <div className="relative flex flex-col lg:flex-row items-center gap-8">
                <div className="w-full lg:w-5/12"></div>
                
                {/* Timeline Dot */}
                <div className="hidden lg:block w-4 h-4 bg-purple-500 rounded-full border-4 border-white shadow-lg z-10"></div>
                
                <div className="w-full lg:w-5/12">
                  <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl p-8 shadow-lg border border-purple-200 hover:shadow-xl transition-all duration-300 relative">
                    <div className="flex items-start space-x-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg">
                        <span className="text-xl font-bold text-white">2</span>
                      </div>
                      <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 mb-2">The Vision</h3>
                        <p className="text-sm text-purple-600 font-medium mb-4">AI-powered solution</p>
                        <p className="text-gray-600 leading-relaxed">
                          Our founder, along with a team of developers, recognized that artificial intelligence 
                          could bridge this gap. By combining advanced machine learning with deep financial 
                          expertise, we have created a system that works tirelessly to optimize every aspect 
                          of your financial life.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Step 3 - The Impact */}
              <div className="relative flex flex-col lg:flex-row items-center gap-8">
                <div className="w-full lg:w-5/12">
                  <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100 hover:shadow-xl transition-all duration-300 relative">
                    <div className="flex items-start space-x-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg">
                        <span className="text-xl font-bold text-white">3</span>
                      </div>
                      <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 mb-2">The Impact</h3>
                        <p className="text-sm text-purple-600 font-medium mb-4">Transforming lives today</p>
                        <p className="text-gray-600 leading-relaxed">
                          Our goal is to revolutionize financial management through AI innovation, making 
                          sophisticated financial tools accessible to everyone. We envision a future where 
                          financial stress is eliminated through intelligent automation and personalized insights.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Timeline Dot */}
                <div className="hidden lg:block w-4 h-4 bg-purple-500 rounded-full border-4 border-white shadow-lg z-10"></div>
                
                <div className="w-full lg:w-5/12"></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Values Section - Enhanced */}
      <section className="px-12 md:px-24 py-16 bg-white relative overflow-hidden">
        {/* Background Elements */}
        <div className="absolute inset-0">
          <div className="absolute top-20 right-20 w-40 h-40 bg-purple-100 rounded-full opacity-20 blur-2xl"></div>
          <div className="absolute bottom-20 left-20 w-32 h-32 bg-purple-100 rounded-full opacity-15 blur-2xl"></div>
        </div>
        
        <div className="relative max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <div className="inline-flex items-center space-x-2 bg-purple-50 text-purple-700 px-4 py-2 rounded-full text-sm font-medium mb-6 shadow-sm border border-purple-100 transition-all duration-300 hover:bg-purple-100 hover:shadow-md hover:scale-105 cursor-pointer">
              <Star className="w-4 h-4" />
              <span>Our Values</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6 leading-tight">
              What Drives Us 
              <span className="bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent"> Forward</span>
            </h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto leading-relaxed">
              Our core values guide every decision we make and every feature we build.
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <div className="group">
              <div className="bg-white rounded-2xl p-8 shadow-xl border border-gray-100 hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 text-center relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-emerald-500 to-emerald-600"></div>
                <div className="absolute top-8 right-8 w-16 h-16 bg-gradient-to-br from-emerald-100 to-emerald-200 rounded-full opacity-30"></div>
                
                <div className="w-20 h-20 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                  <Shield className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-4">Trust & Transparency</h3>
                <p className="text-gray-600 leading-relaxed">
                  We believe in complete transparency about how we handle your money and data. 
                  Every decision our AI makes is explainable and auditable.
                </p>
              </div>
            </div>
            
            <div className="group">
              <div className="bg-white rounded-2xl p-8 shadow-xl border border-gray-100 hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 text-center relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-500 to-blue-600"></div>
                <div className="absolute top-8 right-8 w-16 h-16 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full opacity-30"></div>
                
                <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                  <Globe className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-4">Accessibility</h3>
                <p className="text-gray-600 leading-relaxed">
                  Financial intelligence shouldn't be a luxury. We're committed to making 
                  advanced financial management accessible to everyone, regardless of income or background.
                </p>
              </div>
            </div>
            
            <div className="group">
              <div className="bg-white rounded-2xl p-8 shadow-xl border border-gray-100 hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 text-center relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-purple-500 to-purple-600"></div>
                <div className="absolute top-8 right-8 w-16 h-16 bg-gradient-to-br from-purple-100 to-purple-200 rounded-full opacity-30"></div>
                
                <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300 shadow-lg">
                  <Zap className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-4">Innovation</h3>
                <p className="text-gray-600 leading-relaxed">
                  We continuously push the boundaries of what's possible with AI and financial 
                  technology, always seeking better ways to serve our users.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-12 md:px-24 py-16 bg-gradient-to-br from-purple-600 via-purple-700 to-purple-800 relative overflow-hidden">
        <div className="absolute inset-0 bg-black opacity-10"></div>
        <div className="relative max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center space-x-2 bg-white/20 backdrop-blur-sm text-white px-4 py-2 rounded-full text-sm font-medium mb-6 transition-all duration-300 hover:bg-white/30 hover:shadow-lg hover:scale-105 cursor-pointer">
            <Sparkles className="w-4 h-4" />
            <span>Join the Future</span>
          </div>
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-6 leading-tight">
            Ready to Experience the Future of Finance?
          </h2>
          <p className="text-lg text-purple-100 mb-10 max-w-3xl mx-auto leading-relaxed">
            Join other people who trust Ankfin to manage their financial future with AI-powered intelligence.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <button 
              onClick={() => navigate('/signup')}
              className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-white text-purple-700 font-semibold hover:bg-gray-50 transition-all duration-200 shadow-lg hover:shadow-xl hover:-translate-y-0.5"
            >
              Get Started Today
            </button>
            <button 
              onClick={handleFeaturesNavigation}
              className="inline-flex items-center justify-center px-6 py-3 rounded-xl border-2 border-white/30 text-white font-semibold hover:bg-white/10 transition-all duration-200 backdrop-blur-sm"
            >
              Learn More
            </button>
          </div>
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
