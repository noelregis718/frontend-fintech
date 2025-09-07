import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield, Lock, Eye, Database, Users, CheckCircle, FileText, Settings, Mail, Phone, MapPin, Heart, Star, Globe, Zap, Target, Sparkles, Clock, Award, ChevronRight, ChevronDown, Search, Filter, BookOpen, Key, Fingerprint, Server, Wifi, WifiOff, UserCheck, Calendar, BarChart3 } from 'lucide-react';

export default function Privacy() {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState('overview');
  const [searchTerm, setSearchTerm] = useState('');

  const sections = [
    { id: 'overview', title: 'Overview', icon: BookOpen, keywords: ['overview', 'privacy', 'commitment', 'promise', 'security', 'protection'] },
    { id: 'collection', title: 'Data Collection', icon: Database, keywords: ['collection', 'data', 'information', 'gather', 'collect', 'account', 'financial'] },
    { id: 'usage', title: 'Data Usage', icon: BarChart3, keywords: ['usage', 'use', 'data', 'services', 'insights', 'analytics', 'improve'] },
    { id: 'sharing', title: 'Data Sharing', icon: Users, keywords: ['sharing', 'share', 'sell', 'third', 'parties', 'consent', 'legal'] },
    { id: 'rights', title: 'Your Rights', icon: Shield, keywords: ['rights', 'control', 'access', 'delete', 'update', 'choices', 'privacy'] },
    { id: 'retention', title: 'Data Retention', icon: Clock, keywords: ['retention', 'retain', 'keep', 'delete', 'anonymize', 'legal', 'regulatory'] },
    { id: 'contact', title: 'Contact', icon: Mail, keywords: ['contact', 'email', 'support', 'questions', 'help', 'team'] }
  ];

  // Filter sections based on search term
  const filteredSections = useMemo(() => {
    if (!searchTerm.trim()) return sections;
    
    const searchLower = searchTerm.toLowerCase();
    return sections.filter(section => 
      section.title.toLowerCase().includes(searchLower) ||
      section.keywords.some(keyword => keyword.includes(searchLower))
    );
  }, [searchTerm]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-purple-50/20">
      {/* Unique Header Design */}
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
                  <h1 className="text-3xl font-bold text-white">Privacy Policy</h1>
                  <p className="text-white/60 text-sm">Your data protection matters</p>
                  <p className="text-white/50 text-xs mt-1">Last Updated: August 2025</p>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="relative">
                <Search className="w-5 h-5 text-white/60 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search privacy topics..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="bg-white/10 backdrop-blur-sm text-white placeholder-white/60 border border-white/20 rounded-xl pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-white/30"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Unique Dashboard-Style Layout */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid lg:grid-cols-4 gap-8">
          {/* Sidebar Navigation */}
          <div className="lg:col-span-1">
            <div className="sticky top-8">
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/20">
                <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center">
                  <div className="w-5 h-5 mr-2 bg-gradient-to-br from-purple-500 to-purple-700 rounded flex items-center justify-center">
                    <UserCheck className="w-3 h-3 text-white" />
                  </div>
                  Privacy Topics
                </h3>
                <nav className="space-y-2">
                  {filteredSections.length > 0 ? (
                    filteredSections.map((section) => {
                      const Icon = section.icon;
                      return (
                        <button
                          key={section.id}
                          onClick={() => setActiveSection(section.id)}
                          className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-left transition-all duration-200 ${
                            activeSection === section.id
                              ? 'bg-purple-100 text-purple-700 shadow-sm'
                              : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                          }`}
                        >
                          <Icon className="w-5 h-5" />
                          <span className="font-medium">{section.title}</span>
                          {activeSection === section.id && (
                            <ChevronRight className="w-4 h-4 ml-auto" />
                          )}
                        </button>
                      );
                    })
                  ) : (
                    <div className="text-center py-8">
                      <Search className="w-8 h-8 text-gray-400 mx-auto mb-3" />
                      <p className="text-gray-500 text-sm">No topics found</p>
                      <p className="text-gray-400 text-xs mt-1">Try a different search term</p>
                    </div>
                  )}
                </nav>
              </div>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="lg:col-span-3">
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-white/20 overflow-hidden">
              {/* Content Header */}
              <div className="bg-gradient-to-r from-purple-600 to-purple-700 p-8 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-3xl font-bold mb-2">
                      {sections.find(s => s.id === activeSection)?.title}
                    </h2>
                    <p className="text-purple-100">
                      {activeSection === 'overview' && 'Understanding our privacy commitment'}
                      {activeSection === 'collection' && 'What information we gather'}
                      {activeSection === 'usage' && 'How we use your data'}
                      {activeSection === 'sharing' && 'When and how we share information'}
                      {activeSection === 'rights' && 'Your control over personal data'}
                      {activeSection === 'retention' && 'How long we keep your data'}
                      {activeSection === 'contact' && 'Get in touch with our privacy team'}
                    </p>
                  </div>
                  <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center">
                    {React.createElement(sections.find(s => s.id === activeSection)?.icon || BookOpen, {
                      className: "w-8 h-8 text-white"
                    })}
                  </div>
                </div>
              </div>

              {/* Dynamic Content */}
              <div className="p-8">
                {activeSection === 'overview' && (
                  <div className="space-y-8">
                    <div className="grid md:grid-cols-3 gap-6">
                      <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 p-6 rounded-xl border border-emerald-200">
                        <div className="w-12 h-12 bg-emerald-500 rounded-xl flex items-center justify-center mb-4">
                          <Shield className="w-6 h-6 text-white" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 mb-2">Bank-Level Security</h3>
                        <p className="text-gray-600 text-sm">256-bit encryption and enterprise-grade protection</p>
                      </div>
                      <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-xl border border-blue-200">
                        <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center mb-4">
                          <Eye className="w-6 h-6 text-white" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 mb-2">Read-Only Access</h3>
                        <p className="text-gray-600 text-sm">We never store banking credentials</p>
                      </div>
                      <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-xl border border-purple-200">
                        <div className="w-12 h-12 bg-purple-500 rounded-xl flex items-center justify-center mb-4">
                          <Users className="w-6 h-6 text-white" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 mb-2">Your Control</h3>
                        <p className="text-gray-600 text-sm">Complete control over your data</p>
                      </div>
                    </div>
                    <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-8 rounded-xl border border-purple-200">
                      <h3 className="text-2xl font-bold text-gray-900 mb-4">Our Privacy Promise</h3>
                      <p className="text-lg text-gray-600 leading-relaxed">
                        Your privacy is our priority. We protect and handle your personal information 
                        with the highest standards of security and transparency. We never sell your data, 
                        and you always maintain control over your information.
                      </p>
                    </div>
                  </div>
                )}

                {activeSection === 'collection' && (
                  <div className="space-y-6">
                    <div className="bg-gray-50 p-6 rounded-xl">
                      <h3 className="text-xl font-bold text-gray-900 mb-4">Information We Collect</h3>
                      <p className="text-gray-600 mb-6">
                        We collect information you provide directly to us, such as when you create an account, 
                        use our services, or contact us for support. This may include:
                      </p>
                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="flex items-center space-x-3">
                          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                          <span className="text-gray-700">Account information (name, email, phone)</span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                          <span className="text-gray-700">Financial account information (with consent)</span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                          <span className="text-gray-700">Transaction data from connected accounts</span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                          <span className="text-gray-700">Usage data and analytics</span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                          <span className="text-gray-700">Communication preferences</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeSection === 'usage' && (
                  <div className="space-y-6">
                    <div className="bg-gray-50 p-6 rounded-xl">
                      <h3 className="text-xl font-bold text-gray-900 mb-4">How We Use Your Information</h3>
                      <p className="text-gray-600 mb-6">
                        We use the information we collect to provide, maintain, and improve our services:
                      </p>
                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="flex items-center space-x-3">
                          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                          <span className="text-gray-700">Personalized financial insights</span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                          <span className="text-gray-700">Automated savings optimization</span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                          <span className="text-gray-700">Cash flow forecasts and analytics</span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                          <span className="text-gray-700">Service updates and notifications</span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                          <span className="text-gray-700">AI algorithm improvements</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeSection === 'sharing' && (
                  <div className="space-y-6">
                    <div className="bg-red-50 p-6 rounded-xl border border-red-200">
                      <div className="flex items-center space-x-3 mb-4">
                        <WifiOff className="w-6 h-6 text-red-600" />
                        <h3 className="text-xl font-bold text-gray-900">We Don't Sell Your Data</h3>
                      </div>
                      <p className="text-gray-600 mb-6">
                        We do not sell, trade, or rent your personal information to third parties. We may share 
                        your information only in the following limited circumstances:
                      </p>
                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="flex items-center space-x-3">
                          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                          <span className="text-gray-700">With your explicit consent</span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                          <span className="text-gray-700">To comply with legal obligations</span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                          <span className="text-gray-700">To protect our rights and prevent fraud</span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                          <span className="text-gray-700">With trusted service providers</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeSection === 'rights' && (
                  <div className="space-y-6">
                    <div className="bg-green-50 p-6 rounded-xl border border-green-200">
                      <h3 className="text-xl font-bold text-gray-900 mb-4">Your Rights and Choices</h3>
                      <p className="text-gray-600 mb-6">
                        You have the right to:
                      </p>
                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="flex items-center space-x-3">
                          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                          <span className="text-gray-700">Access and update your information</span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                          <span className="text-gray-700">Delete your account and data</span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                          <span className="text-gray-700">Opt out of marketing communications</span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                          <span className="text-gray-700">Request a copy of your data</span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                          <span className="text-gray-700">Disconnect linked accounts anytime</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeSection === 'retention' && (
                  <div className="space-y-6">
                    <div className="bg-orange-50 p-6 rounded-xl border border-orange-200">
                      <h3 className="text-xl font-bold text-gray-900 mb-4">Data Retention</h3>
                      <p className="text-gray-600 leading-relaxed">
                        We retain your information for as long as your account is active or as needed to provide 
                        our services. When you delete your account, we will delete or anonymize your personal 
                        information within 30 days, except where we are required to retain it for legal or 
                        regulatory purposes.
                      </p>
                    </div>
                  </div>
                )}

                {activeSection === 'contact' && (
                  <div className="space-y-6">
                    <div className="bg-purple-50 p-6 rounded-xl border border-purple-200">
                      <h3 className="text-xl font-bold text-gray-900 mb-4">Contact Us</h3>
                      <p className="text-gray-600 mb-6">
                        If you have any questions about this Privacy Policy or our data practices, please contact us:
                      </p>
                      <div className="grid md:grid-cols-2 gap-6">
                        <div className="flex items-center space-x-3">
                          <Mail className="w-5 h-5 text-purple-600" />
                          <span className="text-gray-700">ventureai2025@gmail.com</span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <MapPin className="w-5 h-5 text-purple-600" />
                          <span className="text-gray-700">New York, USA</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Unique CTA Section */}
      <section className="px-6 py-16 bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-transparent via-white/5 to-transparent"></div>
        </div>
        <div className="relative max-w-7xl mx-auto">
          <div className="bg-white/10 backdrop-blur-sm rounded-3xl p-12 border border-white/20">
            <div className="text-center">
              <div className="inline-flex items-center space-x-2 bg-white/20 backdrop-blur-sm text-white px-6 py-3 rounded-full text-sm font-medium mb-8 transition-all duration-300 hover:bg-white/30 hover:shadow-lg hover:scale-105 cursor-pointer">
                <Heart className="w-4 h-4" />
                <span>Need Help?</span>
              </div>
              <h2 className="text-4xl md:text-5xl font-bold text-white mb-8 leading-tight">
                Questions About Your Privacy?
              </h2>
              <p className="text-xl text-white/80 mb-12 max-w-4xl mx-auto leading-relaxed">
                Our privacy team is here to help answer any questions you may have about how we protect your data.
              </p>
              <div className="flex flex-col sm:flex-row gap-6 justify-center">
                <button 
                  onClick={() => navigate('/contact')}
                  className="inline-flex items-center justify-center px-8 py-4 rounded-xl bg-white text-purple-700 font-semibold hover:bg-gray-50 transition-all duration-200 shadow-lg hover:shadow-xl hover:-translate-y-0.5"
                >
                  <Mail className="w-5 h-5 mr-2" />
                  Contact Us
                </button>
                <button 
                  onClick={() => navigate('/security')}
                  className="inline-flex items-center justify-center px-8 py-4 rounded-xl bg-white/20 backdrop-blur-sm text-white font-semibold hover:bg-white/30 transition-all duration-200 shadow-lg hover:shadow-xl hover:-translate-y-0.5 border border-white/30"
                >
                  <Shield className="w-5 h-5 mr-2" />
                  Security Details
                </button>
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
