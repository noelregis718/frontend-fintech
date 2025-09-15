import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, Scale, Shield, AlertCircle, BookOpen, Gavel, User, CreditCard, Brain, XCircle, RotateCcw, Edit3, Mail, MapPin, ChevronDown, ChevronUp, CheckCircle, Clock, Users, Zap, Target, Star, Heart, Sparkles, ScrollText, Layers, Compass, Globe, Lock, Eye, Database, Settings, Award, TrendingUp, BarChart3, PieChart, Activity, MessageCircle, Crown, Calendar, Play, Pause, Monitor } from 'lucide-react';

export default function Terms() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    
    const interval = setInterval(() => {
      setIsAnimating(true);
      setTimeout(() => {
        setCurrentStep((prev) => (prev + 1) % 8);
        setIsAnimating(false);
      }, 300);
    }, 4000);

    return () => clearInterval(interval);
  }, [isPaused]);

  const termsSteps = [
    {
      id: 'acceptance',
      title: 'Acceptance of Terms',
      icon: CheckCircle,
      color: 'from-emerald-500 to-emerald-600',
      bgColor: 'from-emerald-50 to-emerald-100',
      borderColor: 'border-emerald-200',
      content: "By accessing and using Ankfin's services, you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to abide by the above, please do not use this service."
    },
    {
      id: 'description',
      title: 'Description of Service',
      icon: Settings,
      color: 'from-blue-500 to-blue-600',
      bgColor: 'from-blue-50 to-blue-100',
      borderColor: 'border-blue-200',
      content: "Ankfin provides AI-powered financial management services including but not limited to:",
      list: [
        'Automated savings and bill payment services',
        'Cash flow forecasting and financial analytics',
        'AI-powered financial recommendations and insights',
        'Goal tracking and automated transfers',
        'Goal buckets for organized savings and financial planning'
      ]
    },
    {
      id: 'accounts',
      title: 'User Accounts and Security',
      icon: Shield,
      color: 'from-purple-500 to-purple-600',
      bgColor: 'from-purple-50 to-purple-100',
      borderColor: 'border-purple-200',
      content: "You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. You agree to:",
      list: [
        'Provide accurate and complete information when creating your account',
        'Keep your login credentials secure and confidential',
        'Notify us immediately of any unauthorized use of your account',
        'Be responsible for all activities that occur under your account'
      ]
    },
    {
      id: 'financial',
      title: 'Financial Information and Third-Party Services',
      icon: CreditCard,
      color: 'from-orange-500 to-orange-600',
      bgColor: 'from-orange-50 to-orange-100',
      borderColor: 'border-orange-200',
      content: "Our services may require access to your financial accounts through third-party providers. You acknowledge that:",
      list: [
        'We use read-only access to your financial data',
        'We do not store your banking credentials',
        'Third-party services are subject to their own terms and conditions',
        'You grant us permission to access your financial data for service provision'
      ]
    },
    {
      id: 'ai',
      title: 'AI and Automated Services',
      icon: Brain,
      color: 'from-blue-500 to-blue-600',
      bgColor: 'from-blue-50 to-blue-100',
      borderColor: 'border-blue-200',
      content: "Our AI-powered services are designed to assist with financial management but do not replace professional financial advice. You understand that:",
      list: [
        'AI recommendations are based on algorithms and historical data',
        'You retain full control over your financial decisions',
        'We are not liable for financial losses resulting from AI recommendations',
        'Marketplace for financial products and services'
      ]
    },
    {
      id: 'liability',
      title: 'Limitation of Liability',
      icon: XCircle,
      color: 'from-red-500 to-red-600',
      bgColor: 'from-red-50 to-red-100',
      borderColor: 'border-red-200',
      content: "To the maximum extent permitted by law, Ankfin shall not be liable for any indirect, incidental, special, consequential, or punitive damages, including without limitation, loss of profits, data, use, goodwill, or other intangible losses."
    },
    {
      id: 'termination',
      title: 'Termination',
      icon: RotateCcw,
      color: 'from-pink-500 to-pink-600',
      bgColor: 'from-pink-50 to-pink-100',
      borderColor: 'border-pink-200',
      content: "We may terminate or suspend your account and access to our services immediately, with notice, for any reason, including if you breach these terms."
    },
    {
      id: 'changes',
      title: 'Changes to Terms',
      icon: Edit3,
      color: 'from-teal-500 to-teal-600',
      bgColor: 'from-teal-50 to-teal-100',
      borderColor: 'border-teal-200',
      content: "These terms may be updated from time to time. When we make significant changes, we will inform you through email or notifications in the app. By continuing to use our platform after updates, you accept the revised terms."
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-purple-50/20">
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
                  <h1 className="text-3xl font-bold text-white">Terms of Service</h1>
                  <p className="text-white/60 text-sm">Interactive Legal Journey</p>
                  <p className="text-white/50 text-xs mt-1">Last Updated: August 2025</p>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-4"></div>
          </div>
        </div>
      </div>


      {/* Interactive Carousel Section */}
      <section className="px-12 md:px-24 py-20 bg-gradient-to-br from-gray-50 via-white to-purple-50/30 relative overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0">
          <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-purple-100 rounded-full opacity-20 blur-3xl animate-pulse"></div>
          <div className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-purple-100 rounded-full opacity-15 blur-3xl animate-pulse" style={{animationDelay: '1.5s'}}></div>
        </div>
        
        <div className="relative max-w-7xl mx-auto">
          {/* Progress Indicator */}
          <div className="text-center mb-16">
            <div className="inline-flex items-center space-x-2 bg-white/80 backdrop-blur-sm text-purple-700 px-6 py-3 rounded-full text-sm font-medium mb-8 shadow-lg border border-purple-100 transition-all duration-300 hover:bg-purple-50 hover:shadow-xl hover:scale-105 hover:-translate-y-1 cursor-pointer group">
              <Monitor className="w-4 h-4 group-hover:rotate-12 transition-transform duration-300" />
              <span>Step {currentStep + 1} of {termsSteps.length}</span>
              {isPaused && <span className="text-xs text-gray-500 ml-2">(Paused - Click slide to resume)</span>}
            </div>
            <div className="flex justify-center space-x-2 mb-8">
              {termsSteps.map((_, index) => (
                <div
                  key={index}
                  className={`w-3 h-3 rounded-full transition-all duration-300 ${
                    index === currentStep 
                      ? 'bg-purple-600 scale-125' 
                      : index < currentStep 
                        ? 'bg-purple-300' 
                        : 'bg-gray-200'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Main Carousel Content */}
          <div className="relative">
            <div className={`transition-all duration-500 ${isAnimating ? 'opacity-0 scale-95' : 'opacity-100 scale-100'}`}>
              {termsSteps.map((step, index) => (
                <div
                  key={step.id}
                  className={`${index === currentStep ? 'block' : 'hidden'}`}
                >
                  <div 
                    className="bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden cursor-pointer transition-all duration-300 hover:shadow-3xl hover:scale-[1.02]"
                    onClick={() => setIsPaused(!isPaused)}
                  >
                    {/* Header */}
                    <div className={`bg-gradient-to-r ${step.color} p-8 text-white relative overflow-hidden`}>
                      <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16"></div>
                      <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full translate-y-12 -translate-x-12"></div>
                      <div className="relative flex items-center justify-between">
                        <div className="flex items-center space-x-6">
                          <div className="w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                            <step.icon className="w-10 h-10 text-white" />
                          </div>
                          <div>
                            <h2 className="text-3xl font-bold mb-2">
                              {index + 1}. {step.title}
                            </h2>
                            <p className="text-white/80 text-lg">
                              {index === 0 && "Understanding our agreement"}
                              {index === 1 && "What services we provide"}
                              {index === 2 && "Your account security"}
                              {index === 3 && "Financial data handling"}
                              {index === 4 && "AI-powered assistance"}
                              {index === 5 && "Our liability limits"}
                              {index === 6 && "Service termination"}
                              {index === 7 && "Terms modifications"}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-4xl font-bold text-white/20">
                            {String(index + 1).padStart(2, '0')}
                          </div>
                          {isPaused && (
                            <div className="mt-2 flex items-center justify-center">
                              <Play className="w-6 h-6 text-white/60" />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-12">
                      <div className={`bg-gradient-to-br ${step.bgColor} rounded-2xl p-8 border ${step.borderColor}`}>
                        <p className="text-lg text-gray-700 leading-relaxed mb-8">
                          {step.content}
                        </p>
                        {step.list && (
                          <div className="space-y-4">
                            <h4 className="text-lg font-semibold text-gray-800 mb-4">Key Points:</h4>
                            <ul className="space-y-3">
                              {step.list.map((item, itemIndex) => (
                                <li key={itemIndex} className="flex items-start space-x-3">
                                  <div className={`w-6 h-6 bg-gradient-to-br ${step.color} rounded-full flex items-center justify-center flex-shrink-0 mt-0.5`}>
                                    <CheckCircle className="w-4 h-4 text-white" />
                                  </div>
                                  <span className="text-gray-700">{item}</span>
                                </li>
                              ))}
            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Navigation Controls */}
          <div className="flex justify-center items-center space-x-8 mt-12">
            <button
              onClick={() => {
                setIsAnimating(true);
                setTimeout(() => {
                  setCurrentStep((prev) => (prev - 1 + termsSteps.length) % termsSteps.length);
                  setIsAnimating(false);
                }, 300);
              }}
              className="flex items-center space-x-2 bg-white/80 backdrop-blur-sm text-gray-600 hover:text-purple-600 px-6 py-3 rounded-xl border border-gray-200 hover:border-purple-200 transition-all duration-200 hover:shadow-lg"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Previous</span>
            </button>
            
            <div className="flex space-x-2">
              {termsSteps.map((_, index) => (
                <button
                  key={index}
                  onClick={() => {
                    setIsAnimating(true);
                    setTimeout(() => {
                      setCurrentStep(index);
                      setIsAnimating(false);
                    }, 300);
                  }}
                  className={`w-3 h-3 rounded-full transition-all duration-300 ${
                    index === currentStep 
                      ? 'bg-purple-600 scale-125' 
                      : 'bg-gray-300 hover:bg-purple-400'
                  }`}
                />
              ))}
            </div>
            
            <button
              onClick={() => {
                setIsAnimating(true);
                setTimeout(() => {
                  setCurrentStep((prev) => (prev + 1) % termsSteps.length);
                  setIsAnimating(false);
                }, 300);
              }}
              className="flex items-center space-x-2 bg-white/80 backdrop-blur-sm text-gray-600 hover:text-purple-600 px-6 py-3 rounded-xl border border-gray-200 hover:border-purple-200 transition-all duration-200 hover:shadow-lg"
            >
              <span>Next</span>
              <ArrowLeft className="w-5 h-5 rotate-180" />
            </button>
          </div>
        </div>
      </section>

      {/* Contact & Summary Section */}
      <section className="px-12 md:px-24 py-20 bg-white relative overflow-hidden">
        {/* Background Elements */}
        <div className="absolute inset-0">
          <div className="absolute top-20 left-10 w-32 h-32 bg-purple-100 rounded-full opacity-30 blur-2xl animate-pulse"></div>
          <div className="absolute bottom-20 right-10 w-40 h-40 bg-purple-100 rounded-full opacity-20 blur-2xl animate-pulse" style={{animationDelay: '1s'}}></div>
        </div>
        
        <div className="relative max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Contact Information */}
              <div>
              <div className="inline-flex items-center space-x-2 bg-purple-50 text-purple-700 px-4 py-2 rounded-full text-sm font-medium mb-6 shadow-sm border border-purple-100 transition-all duration-300 hover:bg-purple-100 hover:shadow-md hover:scale-105 cursor-pointer">
                <Mail className="w-4 h-4" />
                <span>Contact Information</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6 leading-tight">
                Questions About Our 
                <span className="bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent"> Terms?</span>
              </h2>
              <p className="text-lg text-gray-600 leading-relaxed mb-8">
                Our legal team is available to help clarify any questions you may have about our terms of service.
              </p>
              <div className="bg-gradient-to-br from-purple-50 to-white rounded-2xl p-8 shadow-lg border border-purple-100 transition-all duration-300 hover:shadow-2xl hover:-translate-y-2 hover:border-purple-200 cursor-pointer group">
                <h3 className="text-xl font-bold text-gray-900 mb-6 group-hover:text-purple-700 transition-colors duration-300">Get in Touch</h3>
                <div className="space-y-4">
                  <div className="flex items-center space-x-3 group-hover:translate-x-2 transition-transform duration-300">
                    <Mail className="w-5 h-5 text-purple-600 group-hover:scale-110 transition-transform duration-300" />
                    <span className="text-gray-700 group-hover:text-purple-600 transition-colors duration-300">ventureai2025@gmail.com</span>
                  </div>
                  <div className="flex items-center space-x-3 group-hover:translate-x-2 transition-transform duration-300">
                    <MapPin className="w-5 h-5 text-purple-600 group-hover:scale-110 transition-transform duration-300" />
                    <span className="text-gray-700 group-hover:text-purple-600 transition-colors duration-300">New York, USA</span>
                  </div>
            </div>
          </div>
        </div>
            
            {/* Summary Card */}
            <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-3xl p-8 shadow-2xl border border-amber-200 relative overflow-hidden transition-all duration-300 hover:shadow-3xl hover:-translate-y-3 hover:border-amber-300 cursor-pointer group">
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-amber-500 to-orange-500 group-hover:from-orange-500 group-hover:to-red-500 transition-all duration-300"></div>
              <div className="text-center">
                <div className="w-20 h-20 bg-gradient-to-br from-amber-500 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
                  <AlertCircle className="w-10 h-10 text-white group-hover:scale-110 transition-transform duration-300" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4 group-hover:text-amber-700 transition-colors duration-300">Important Notice</h3>
                <p className="text-gray-600 leading-relaxed mb-6 group-hover:text-gray-700 transition-colors duration-300">
                  These terms constitute a legal agreement between you and Ankfin. Please read them 
                  carefully if you have any questions 
                  about your rights and obligations under this agreement.
                </p>
                <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4 border border-amber-200 group-hover:bg-white/80 group-hover:border-amber-300 transition-all duration-300">
                  <p className="text-sm text-gray-600 group-hover:text-gray-700 transition-colors duration-300">
                    <strong>Last Updated:</strong> August 2025
                  </p>
                </div>
              </div>
            </div>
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

