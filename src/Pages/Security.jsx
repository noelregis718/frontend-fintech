import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield, Lock, Eye, Database, CheckCircle, AlertTriangle, Server } from 'lucide-react';

export default function Security() {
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
              <span className="text-xl font-bold text-gray-900">Security</span>
            </div>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <section className="px-6 py-16 bg-gradient-to-br from-emerald-50 to-blue-50">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            Bank-Level Security
          </h1>
          <p className="text-xl text-gray-600 mb-8 leading-relaxed">
            Your financial data is protected with the same security standards used by major banks 
            and financial institutions worldwide.
          </p>
          <div className="inline-flex items-center space-x-2 bg-emerald-100 text-emerald-700 px-4 py-2 rounded-full">
            <Shield className="w-5 h-5" />
            <span className="font-semibold">SOC 2 Type II Compliant</span>
          </div>
        </div>
      </section>

      {/* Security Features */}
      <section className="px-6 py-16 bg-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-gray-900 mb-12 text-center">How We Protect Your Data</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Lock className="w-10 h-10 text-emerald-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">256-bit Encryption</h3>
              <p className="text-gray-600 leading-relaxed">
                All data is encrypted in transit and at rest using AES-256 encryption, the same 
                standard used by banks and government agencies.
              </p>
            </div>
            <div className="text-center">
              <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Eye className="w-10 h-10 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">Read-Only Access</h3>
              <p className="text-gray-600 leading-relaxed">
                We never store your banking credentials and only access your financial data 
                with read-only permissions through secure APIs.
              </p>
            </div>
            <div className="text-center">
              <div className="w-20 h-20 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Database className="w-10 h-10 text-purple-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">Secure Infrastructure</h3>
              <p className="text-gray-600 leading-relaxed">
                Our infrastructure is hosted on enterprise-grade cloud platforms with 
                multiple layers of security and redundancy.
              </p>
            </div>
            <div className="text-center">
              <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Shield className="w-10 h-10 text-amber-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">SOC 2 Compliance</h3>
              <p className="text-gray-600 leading-relaxed">
                We maintain SOC 2 Type II compliance, ensuring the highest standards of 
                data security, availability, and confidentiality.
              </p>
            </div>
            <div className="text-center">
              <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertTriangle className="w-10 h-10 text-red-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">24/7 Monitoring</h3>
              <p className="text-gray-600 leading-relaxed">
                Our security team monitors our systems around the clock to detect and 
                respond to any potential threats immediately.
              </p>
            </div>
            <div className="text-center">
              <div className="w-20 h-20 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Server className="w-10 h-10 text-indigo-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">Regular Audits</h3>
              <p className="text-gray-600 leading-relaxed">
                We undergo regular third-party security audits and penetration testing 
                to ensure our systems remain secure.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Security Standards */}
      <section className="px-6 py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-gray-900 mb-12 text-center">Security Standards & Certifications</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div>
              <h3 className="text-2xl font-bold text-gray-900 mb-6">Industry Certifications</h3>
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-emerald-600" />
                  <span className="text-gray-700">SOC 2 Type II Certified</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-emerald-600" />
                  <span className="text-gray-700">ISO 27001 Compliant</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-emerald-600" />
                  <span className="text-gray-700">PCI DSS Level 1</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-emerald-600" />
                  <span className="text-gray-700">GDPR Compliant</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-emerald-600" />
                  <span className="text-gray-700">CCPA Compliant</span>
                </div>
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold text-gray-900 mb-6">Security Practices</h3>
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-emerald-600" />
                  <span className="text-gray-700">Multi-factor Authentication</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-emerald-600" />
                  <span className="text-gray-700">Regular Security Training</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-emerald-600" />
                  <span className="text-gray-700">Incident Response Plan</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-emerald-600" />
                  <span className="text-gray-700">Data Backup & Recovery</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-emerald-600" />
                  <span className="text-gray-700">Zero-Trust Architecture</span>
                </div>
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold text-gray-900 mb-6">Compliance & Auditing</h3>
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-emerald-600" />
                  <span className="text-gray-700">Annual Security Audits</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-emerald-600" />
                  <span className="text-gray-700">Penetration Testing</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-emerald-600" />
                  <span className="text-gray-700">Vulnerability Assessments</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-emerald-600" />
                  <span className="text-gray-700">Third-party Risk Management</span>
                </div>
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-emerald-600" />
                  <span className="text-gray-700">Continuous Monitoring</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Data Protection */}
      <section className="px-6 py-16 bg-white">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">Your Data Protection Rights</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-emerald-50 rounded-lg p-6 hover:shadow-lg hover:border-emerald-200 transition-all duration-300 cursor-pointer">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Data Control</h3>
              <ul className="space-y-2 text-gray-600">
                <li>• Access your data anytime</li>
                <li>• Export your data in standard formats</li>
                <li>• Delete your account and data</li>
                <li>• Control data sharing preferences</li>
              </ul>
            </div>
            <div className="bg-blue-50 rounded-lg p-6 hover:shadow-lg hover:border-blue-200 transition-all duration-300 cursor-pointer">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Privacy Protection</h3>
              <ul className="space-y-2 text-gray-600">
                <li>• We never sell your data</li>
                <li>• Limited data sharing with partners</li>
                <li>• Transparent data usage policies</li>
                <li>• Regular privacy audits</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Security Incident Response */}
      <section className="px-6 py-16 bg-gray-50">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">Security Incident Response</h2>
          <div className="bg-white rounded-lg p-8 shadow-sm hover:shadow-lg hover:border-gray-200 transition-all duration-300 cursor-pointer">
            <p className="text-gray-600 mb-6 leading-relaxed">
              In the unlikely event of a security incident, we have a comprehensive response plan 
              that includes immediate containment, investigation, and notification procedures.
            </p>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <AlertTriangle className="w-8 h-8 text-red-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Immediate Response</h3>
                <p className="text-sm text-gray-600">Contain and assess the incident within 1 hour</p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Eye className="w-8 h-8 text-amber-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Investigation</h3>
                <p className="text-sm text-gray-600">Thorough analysis and impact assessment</p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Shield className="w-8 h-8 text-blue-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Notification</h3>
                <p className="text-sm text-gray-600">Transparent communication with affected users</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-6 py-16 bg-gradient-to-r from-purple-600 to-purple-800">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-6">Questions About Security?</h2>
          <p className="text-xl text-purple-100 mb-8">
            Our security team is available to answer any questions about how we protect your data.
          </p>
          <button 
            onClick={() => navigate('/contact')}
            className="inline-flex items-center justify-center px-8 py-3 rounded-lg bg-gradient-to-r from-purple-600 to-purple-800 text-white font-semibold hover:from-purple-700 hover:to-purple-900 transition-all shadow-lg hover:shadow-xl"
          >
            Contact Security Team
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
