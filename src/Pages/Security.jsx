import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield, Lock, Eye, Database, CheckCircle, AlertTriangle, Server, Key, Fingerprint, Wifi, WifiOff, UserCheck, Calendar, Clock, Zap, Target, Sparkles, Heart, Star, Globe, Layers, Compass, Activity, BarChart3, PieChart, TrendingUp, Award, Settings, BookOpen, Mail, MapPin, ChevronRight, ChevronDown, Search, Filter, BookOpen as BookOpenIcon, Key as KeyIcon, Fingerprint as FingerprintIcon, Server as ServerIcon, Wifi as WifiIcon, WifiOff as WifiOffIcon, UserCheck as UserCheckIcon, Calendar as CalendarIcon } from 'lucide-react';

export default function Security() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsAnimating(true);
      setTimeout(() => {
        setIsAnimating(false);
      }, 500);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const securityTabs = [
    { id: 'overview', title: 'Security Overview', icon: Shield },
    { id: 'features', title: 'Security Features', icon: Lock },
    { id: 'standards', title: 'Security Standards', icon: Award },
    { id: 'protection', title: 'Data Protection', icon: Database },
    { id: 'incident', title: 'Incident Response', icon: AlertTriangle }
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
                  <h1 className="text-3xl font-bold text-white">Security</h1>
                  <p className="text-white/60 text-sm">Advanced Protection System</p>
                  <p className="text-white/50 text-xs mt-1">Last Updated: August 2025</p>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-4"></div>
          </div>
        </div>
      </div>


      {/* Tabbed Security Interface */}
      <section className="px-16 md:px-32 py-16 bg-gradient-to-br from-gray-50 via-white to-purple-50/30 relative overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0">
          <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-purple-100 rounded-full opacity-20 blur-3xl animate-pulse"></div>
          <div className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-purple-100 rounded-full opacity-15 blur-3xl animate-pulse" style={{animationDelay: '1.5s'}}></div>
        </div>
        
        <div className="relative max-w-7xl mx-auto">
          {/* Tab Navigation */}
          <div className="text-center mb-16">
            <div className="inline-flex items-center space-x-2 bg-white/80 backdrop-blur-sm text-purple-700 px-6 py-3 rounded-full text-sm font-medium mb-8 shadow-lg border border-purple-100 transition-all duration-300 hover:bg-purple-50 hover:shadow-xl hover:scale-105 cursor-pointer group">
              <Layers className="w-4 h-4 group-hover:text-purple-600" />
              <span className="group-hover:text-purple-700">Security Dashboard</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4 leading-tight">
              Security 
              <span className="bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent"> Overview</span>
            </h2>
            <p className="text-base text-gray-600 max-w-3xl mx-auto leading-relaxed">
              Explore our comprehensive security measures through interactive tabs.
            </p>
          </div>

          {/* Tab Navigation */}
          <div className="flex flex-wrap justify-center gap-4 mb-12">
            {securityTabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-3 px-6 py-4 rounded-2xl font-medium transition-all duration-300 ${
                    activeTab === tab.id
                      ? 'bg-purple-600 text-white shadow-lg scale-105'
                      : 'bg-white/80 backdrop-blur-sm text-gray-600 hover:bg-purple-50 hover:text-purple-600 hover:shadow-md'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{tab.title}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden">
            {activeTab === 'overview' && (
              <div className="p-12">
                <div className="grid lg:grid-cols-2 gap-12 items-center">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-3">Security Overview</h3>
                    <p className="text-sm text-gray-600 leading-relaxed mb-4">
                      Our multi-layered security approach ensures your financial data is protected with 
                      enterprise-grade security measures and continuous monitoring.
                    </p>
                    <div className="space-y-4">
                      <div className="flex items-center space-x-3">
                        <CheckCircle className="w-6 h-6 text-green-500" />
                        <span className="text-gray-700">256-bit AES encryption</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <CheckCircle className="w-6 h-6 text-green-500" />
                        <span className="text-gray-700">Read-only data access</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <CheckCircle className="w-6 h-6 text-green-500" />
                        <span className="text-gray-700">24/7 security monitoring</span>
                      </div>
                    </div>
                  </div>
                  <div className="bg-gradient-to-br from-purple-50 to-white rounded-2xl p-8 border border-purple-100">
                    <div className="text-center">
                      <div className="w-24 h-24 bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                        <Shield className="w-12 h-12 text-white" />
                      </div>
                      <h4 className="text-lg font-bold text-gray-900 mb-2">Security Status</h4>
                      <div className="text-4xl font-bold text-green-600 mb-2">100%</div>
                      <p className="text-gray-600">Maximum Protection Active</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'features' && (
              <div className="p-12">
                <h3 className="text-xl font-bold text-gray-900 mb-4 text-center">Security Features</h3>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                  <div className="text-center group">
                    <div className="w-20 h-20 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                      <Lock className="w-10 h-10 text-white" />
              </div>
                    <h4 className="text-base font-bold text-gray-900 mb-2">256-bit Encryption</h4>
                    <p className="text-xs text-gray-600 leading-relaxed">
                All data is encrypted in transit and at rest using AES-256 encryption, the same 
                standard used by banks and government agencies.
              </p>
            </div>
                  <div className="text-center group">
                    <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                      <Eye className="w-10 h-10 text-white" />
              </div>
                    <h4 className="text-base font-bold text-gray-900 mb-2">Read-Only Access</h4>
                    <p className="text-xs text-gray-600 leading-relaxed">
                We never store your banking credentials and only access your financial data 
                with read-only permissions through secure APIs.
              </p>
            </div>
                  <div className="text-center group">
                    <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                      <Database className="w-10 h-10 text-white" />
              </div>
                    <h4 className="text-base font-bold text-gray-900 mb-2">Secure Infrastructure</h4>
                    <p className="text-xs text-gray-600 leading-relaxed">
                Our infrastructure is hosted on enterprise-grade cloud platforms with 
                multiple layers of security and redundancy.
              </p>
            </div>
                  <div className="text-center group">
                    <div className="w-20 h-20 bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                      <Shield className="w-10 h-10 text-white" />
              </div>
                    <h4 className="text-base font-bold text-gray-900 mb-2">Security Standards</h4>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      We maintain the highest standards of data security, availability, and confidentiality 
                      through rigorous security practices and regular audits.
              </p>
            </div>
                  <div className="text-center group">
                    <div className="w-20 h-20 bg-gradient-to-br from-red-500 to-red-600 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                      <AlertTriangle className="w-10 h-10 text-white" />
              </div>
                    <h4 className="text-base font-bold text-gray-900 mb-2">24/7 Monitoring</h4>
                    <p className="text-xs text-gray-600 leading-relaxed">
                Our security team monitors our systems around the clock to detect and 
                respond to any potential threats immediately.
              </p>
            </div>
                  <div className="text-center group">
                    <div className="w-20 h-20 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                      <Server className="w-10 h-10 text-white" />
              </div>
                    <h4 className="text-base font-bold text-gray-900 mb-2">Regular Audits</h4>
                    <p className="text-xs text-gray-600 leading-relaxed">
                We undergo regular third-party security audits and penetration testing 
                to ensure our systems remain secure.
              </p>
            </div>
          </div>
        </div>
            )}

            {activeTab === 'standards' && (
              <div className="p-12">
                <h3 className="text-xl font-bold text-gray-900 mb-4 text-center">Security Standards & Certifications</h3>
          <div className="grid md:grid-cols-3 gap-8">
                  <div className="bg-gradient-to-br from-emerald-50 to-white rounded-2xl p-8 border border-emerald-100">
                    <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center">
                      <Award className="w-4 h-4 text-emerald-600 mr-2" />
                      Industry Certifications
                    </h4>
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-emerald-600" />
                        <span className="text-gray-700">Bank-Level Security Standards</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-emerald-600" />
                        <span className="text-gray-700">Enterprise-Grade Encryption</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-emerald-600" />
                        <span className="text-gray-700">Multi-Layer Security</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-emerald-600" />
                        <span className="text-gray-700">Data Privacy Protection</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-emerald-600" />
                        <span className="text-gray-700">Secure Data Handling</span>
                </div>
              </div>
            </div>
                  <div className="bg-gradient-to-br from-blue-50 to-white rounded-2xl p-8 border border-blue-100">
                    <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center">
                      <Settings className="w-4 h-4 text-blue-600 mr-2" />
                      Security Practices
                    </h4>
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                        <CheckCircle className="w-6 h-6 text-blue-600" />
                        <span className="text-gray-700">Advanced Access Controls</span>
                </div>
                <div className="flex items-center space-x-3">
                        <CheckCircle className="w-6 h-6 text-blue-600" />
                  <span className="text-gray-700">Regular Security Training</span>
                </div>
                <div className="flex items-center space-x-3">
                        <CheckCircle className="w-6 h-6 text-blue-600" />
                  <span className="text-gray-700">Incident Response Plan</span>
                </div>
                <div className="flex items-center space-x-3">
                        <CheckCircle className="w-6 h-6 text-blue-600" />
                        <span className="text-gray-700">Automated Security Monitoring</span>
                </div>
                <div className="flex items-center space-x-3">
                        <CheckCircle className="w-6 h-6 text-blue-600" />
                        <span className="text-gray-700">Vulnerability Assessment</span>
                </div>
              </div>
            </div>
                  <div className="bg-gradient-to-br from-purple-50 to-white rounded-2xl p-8 border border-purple-100">
                    <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center">
                      <BarChart3 className="w-4 h-4 text-purple-600 mr-2" />
                      Compliance & Auditing
                    </h4>
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                        <CheckCircle className="w-6 h-6 text-purple-600" />
                  <span className="text-gray-700">Annual Security Audits</span>
                </div>
                <div className="flex items-center space-x-3">
                        <CheckCircle className="w-6 h-6 text-purple-600" />
                  <span className="text-gray-700">Penetration Testing</span>
                </div>
                <div className="flex items-center space-x-3">
                        <CheckCircle className="w-6 h-6 text-purple-600" />
                  <span className="text-gray-700">Vulnerability Assessments</span>
                </div>
                <div className="flex items-center space-x-3">
                        <CheckCircle className="w-6 h-6 text-purple-600" />
                  <span className="text-gray-700">Third-party Risk Management</span>
                </div>
                <div className="flex items-center space-x-3">
                        <CheckCircle className="w-6 h-6 text-purple-600" />
                  <span className="text-gray-700">Continuous Monitoring</span>
                </div>
              </div>
            </div>
          </div>
        </div>
            )}

            {activeTab === 'protection' && (
              <div className="p-12">
                <h3 className="text-xl font-bold text-gray-900 mb-4 text-center">Your Data Protection Rights</h3>
          <div className="grid md:grid-cols-2 gap-8">
                  <div className="bg-gradient-to-br from-emerald-50 to-white rounded-2xl p-8 border border-emerald-100 hover:shadow-lg hover:border-emerald-200 transition-all duration-300 cursor-pointer">
                    <div className="flex items-center mb-6">
                      <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center mr-4">
                        <Database className="w-6 h-6 text-white" />
                      </div>
                      <h4 className="text-base font-bold text-gray-900">Data Control</h4>
                    </div>
                    <ul className="space-y-3 text-gray-600">
                      <li className="flex items-center space-x-3">
                        <CheckCircle className="w-5 h-5 text-emerald-500" />
                        <span>Access your data anytime</span>
                      </li>
                      <li className="flex items-center space-x-3">
                        <CheckCircle className="w-5 h-5 text-emerald-500" />
                        <span>Delete your account and data</span>
                      </li>
                      <li className="flex items-center space-x-3">
                        <CheckCircle className="w-5 h-5 text-emerald-500" />
                        <span>Control data sharing preferences</span>
                      </li>
              </ul>
            </div>
                  <div className="bg-gradient-to-br from-blue-50 to-white rounded-2xl p-8 border border-blue-100 hover:shadow-lg hover:border-blue-200 transition-all duration-300 cursor-pointer">
                    <div className="flex items-center mb-6">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center mr-4">
                        <Shield className="w-6 h-6 text-white" />
                      </div>
                      <h4 className="text-base font-bold text-gray-900">Privacy Protection</h4>
                    </div>
                    <ul className="space-y-3 text-gray-600">
                      <li className="flex items-center space-x-3">
                        <CheckCircle className="w-5 h-5 text-blue-500" />
                        <span>We never sell your data</span>
                      </li>
                      <li className="flex items-center space-x-3">
                        <CheckCircle className="w-5 h-5 text-blue-500" />
                        <span>Limited data sharing with partners</span>
                      </li>
                      <li className="flex items-center space-x-3">
                        <CheckCircle className="w-5 h-5 text-blue-500" />
                        <span>Transparent data usage policies</span>
                      </li>
                      <li className="flex items-center space-x-3">
                        <CheckCircle className="w-5 h-5 text-blue-500" />
                        <span>Regular privacy audits</span>
                      </li>
              </ul>
            </div>
          </div>
        </div>
            )}

            {activeTab === 'incident' && (
              <div className="p-12">
                <h3 className="text-xl font-bold text-gray-900 mb-4 text-center">Security Incident Response</h3>
                <div className="bg-gradient-to-br from-amber-50 to-white rounded-2xl p-8 border border-amber-100">
                  <p className="text-sm text-gray-600 mb-4 leading-relaxed text-center">
              In the unlikely event of a security incident, we have a comprehensive response plan 
              that includes immediate containment, investigation, and notification procedures.
            </p>
                  <div className="grid md:grid-cols-3 gap-8">
                    <div className="text-center group">
                      <div className="w-20 h-20 bg-gradient-to-br from-red-500 to-red-600 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                        <AlertTriangle className="w-10 h-10 text-white" />
                </div>
                      <h4 className="text-base font-bold text-gray-900 mb-2">Immediate Response</h4>
                      <p className="text-xs text-gray-600">Contain and assess the incident within 24 hours</p>
              </div>
                    <div className="text-center group">
                      <div className="w-20 h-20 bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                        <Eye className="w-10 h-10 text-white" />
                </div>
                      <h4 className="text-base font-bold text-gray-900 mb-2">Investigation</h4>
                      <p className="text-xs text-gray-600">Thorough analysis and impact assessment</p>
              </div>
                    <div className="text-center group">
                      <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                        <Shield className="w-10 h-10 text-white" />
                </div>
                      <h4 className="text-base font-bold text-gray-900 mb-2">Notification</h4>
                      <p className="text-xs text-gray-600">Transparent communication with affected users</p>
              </div>
            </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Completely Unique CTA Section */}
      <section className="px-16 md:px-32 py-16 bg-white relative overflow-hidden">
        {/* Unique Background Pattern */}
        <div className="absolute inset-0">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-purple-50/50 via-white to-blue-50/50"></div>
          <div className="absolute top-20 left-20 w-32 h-32 bg-purple-100 rounded-full opacity-30 blur-2xl animate-pulse"></div>
          <div className="absolute bottom-20 right-20 w-40 h-40 bg-blue-100 rounded-full opacity-20 blur-2xl animate-pulse" style={{animationDelay: '1s'}}></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-purple-50 rounded-full opacity-10 blur-3xl animate-pulse" style={{animationDelay: '2s'}}></div>
        </div>
        
        <div className="relative max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Left Side - Contact Information */}
            <div>
              <div className="inline-flex items-center space-x-2 bg-purple-50 text-purple-700 px-4 py-2 rounded-full text-sm font-medium mb-6 shadow-sm border border-purple-100 transition-all duration-300 hover:bg-purple-100 hover:shadow-md hover:scale-105 cursor-pointer">
                <Mail className="w-4 h-4" />
                <span>Security Support</span>
              </div>
              <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-3 leading-tight">
                Need Security 
                <span className="bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent"> Assistance?</span>
              </h2>
              <p className="text-sm text-gray-600 leading-relaxed mb-4">
                Our dedicated security team is here to help you understand our protection measures 
                and answer any questions about your data security.
              </p>
              
              {/* Contact Cards */}
              <div className="space-y-4">
                <div className="bg-gradient-to-r from-emerald-50 to-emerald-100 rounded-2xl p-6 border border-emerald-200 hover:shadow-lg hover:border-emerald-300 transition-all duration-300 cursor-pointer group">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                      <Mail className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-gray-900">Email Support</h4>
                      <p className="text-xs text-gray-600">ventureai2025@gmail.com</p>
                    </div>
                  </div>
                </div>
                
                <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-2xl p-6 border border-blue-200 hover:shadow-lg hover:border-blue-300 transition-all duration-300 cursor-pointer group">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                      <Clock className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-gray-900">Response Time</h4>
                      <p className="text-xs text-gray-600">Within 24 hours guaranteed</p>
                    </div>
                  </div>
                </div>
                
                <div className="bg-gradient-to-r from-purple-50 to-purple-100 rounded-2xl p-6 border border-purple-200 hover:shadow-lg hover:border-purple-300 transition-all duration-300 cursor-pointer group">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                      <Shield className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-gray-900">Security Level</h4>
                      <p className="text-xs text-gray-600">Bank-grade protection active</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Right Side - Interactive Security Status */}
            <div className="relative">
              <div className="bg-gradient-to-br from-gray-50 to-white rounded-3xl p-8 shadow-2xl border border-gray-100 relative overflow-hidden">
                {/* Decorative Elements */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-purple-500/10 to-blue-500/10 rounded-full -translate-y-16 translate-x-16"></div>
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-br from-emerald-500/10 to-purple-500/10 rounded-full translate-y-12 -translate-x-12"></div>
                
                <div className="relative text-center">
                  <div className="w-24 h-24 bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                    <CheckCircle className="w-12 h-12 text-white" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">Security Status</h3>
                  <div className="text-5xl font-bold text-green-600 mb-2">100%</div>
                  <p className="text-gray-600 mb-8">Maximum Protection Active</p>
                  
                  {/* Security Metrics */}
                  <div className="grid grid-cols-2 gap-4 mb-8">
                    <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4 border border-gray-200">
                      <div className="text-2xl font-bold text-blue-600">256-bit</div>
                      <div className="text-sm text-gray-600">Encryption</div>
                    </div>
                    <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4 border border-gray-200">
                      <div className="text-2xl font-bold text-purple-600">24/7</div>
                      <div className="text-sm text-gray-600">Monitoring</div>
                    </div>
                  </div>
                  
          <button 
            onClick={() => navigate('/contact')}
                    className="w-full bg-gradient-to-r from-purple-600 to-purple-800 text-white font-semibold py-4 px-6 rounded-xl hover:from-purple-700 hover:to-purple-900 transition-all duration-200 shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center justify-center space-x-2"
          >
                    <Mail className="w-5 h-5" />
                    <span>Contact Security Team</span>
          </button>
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

