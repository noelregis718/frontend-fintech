import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, Scale, Shield, AlertCircle } from 'lucide-react';

export default function Terms() {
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
              <span className="text-xl font-bold text-gray-900">Terms of Service</span>
            </div>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <section className="px-6 py-16 bg-gradient-to-br from-purple-50 to-indigo-50">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            Terms of Service
          </h1>
          <p className="text-xl text-gray-600 mb-8 leading-relaxed">
            Please read these terms carefully before using Ankfin. By using our service, 
            you agree to be bound by these terms and conditions.
          </p>
          <p className="text-sm text-gray-500">Last updated: August 2025</p>
        </div>
      </section>

      {/* Key Points */}
      <section className="px-6 py-16 bg-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-gray-900 mb-12 text-center">Key Terms</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <FileText className="w-10 h-10 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">Service Agreement</h3>
              <p className="text-gray-600 leading-relaxed">
                By using Ankfin, you agree to our terms and acknowledge that you understand 
                the nature of our AI-powered financial services.
              </p>
            </div>
            <div className="text-center">
              <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Shield className="w-10 h-10 text-emerald-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">User Responsibilities</h3>
              <p className="text-gray-600 leading-relaxed">
                You are responsible for maintaining the security of your account and 
                providing accurate information for our services.
              </p>
            </div>
            <div className="text-center">
              <div className="w-20 h-20 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Scale className="w-10 h-10 text-purple-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">Legal Compliance</h3>
              <p className="text-gray-600 leading-relaxed">
                Our services comply with applicable financial regulations and we maintain 
                the highest standards of legal and ethical conduct.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Terms Content */}
      <section className="px-6 py-16 bg-gray-50">
        <div className="max-w-4xl mx-auto">
          <div className="prose prose-lg max-w-none">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">1. Acceptance of Terms</h2>
            <p className="text-gray-600 mb-6 leading-relaxed">
              By accessing and using Ankfin's services, you accept and agree to be bound by the terms 
              and provision of this agreement. If you do not agree to abide by the above, please do 
              not use this service.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 mb-6">2. Description of Service</h2>
            <p className="text-gray-600 mb-6 leading-relaxed">
              Ankfin provides AI-powered financial management services including but not limited to:
            </p>
            <ul className="list-disc list-inside text-gray-600 mb-8 space-y-2">
              <li>Automated savings and bill payment services</li>
              <li>Cash flow forecasting and financial analytics</li>
              <li>AI-powered financial recommendations and insights</li>
              <li>Goal tracking and automated transfers</li>
              <li>Financial product recommendations</li>
            </ul>

            <h2 className="text-2xl font-bold text-gray-900 mb-6">3. User Accounts and Security</h2>
            <p className="text-gray-600 mb-6 leading-relaxed">
              You are responsible for maintaining the confidentiality of your account credentials 
              and for all activities that occur under your account. You agree to:
            </p>
            <ul className="list-disc list-inside text-gray-600 mb-8 space-y-2">
              <li>Provide accurate and complete information when creating your account</li>
              <li>Keep your login credentials secure and confidential</li>
              <li>Notify us immediately of any unauthorized use of your account</li>
              <li>Be responsible for all activities that occur under your account</li>
            </ul>

            <h2 className="text-2xl font-bold text-gray-900 mb-6">4. Financial Information and Third-Party Services</h2>
            <p className="text-gray-600 mb-6 leading-relaxed">
              Our services may require access to your financial accounts through third-party providers. 
              You acknowledge that:
            </p>
            <ul className="list-disc list-inside text-gray-600 mb-8 space-y-2">
              <li>We use read-only access to your financial data</li>
              <li>We do not store your banking credentials</li>
              <li>Third-party services are subject to their own terms and conditions</li>
              <li>You grant us permission to access your financial data for service provision</li>
            </ul>

            <h2 className="text-2xl font-bold text-gray-900 mb-6">5. AI and Automated Services</h2>
            <p className="text-gray-600 mb-6 leading-relaxed">
              Our AI-powered services are designed to assist with financial management but do not 
              replace professional financial advice. You understand that:
            </p>
            <ul className="list-disc list-inside text-gray-600 mb-8 space-y-2">
              <li>AI recommendations are based on algorithms and historical data</li>
              <li>You retain full control over your financial decisions</li>
              <li>We are not liable for financial losses resulting from AI recommendations</li>
              <li>You should consult with financial professionals for major decisions</li>
            </ul>

            <h2 className="text-2xl font-bold text-gray-900 mb-6">6. Limitation of Liability</h2>
            <p className="text-gray-600 mb-6 leading-relaxed">
              To the maximum extent permitted by law, Ankfin shall not be liable for any indirect, 
              incidental, special, consequential, or punitive damages, including without limitation, 
              loss of profits, data, use, goodwill, or other intangible losses.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 mb-6">7. Termination</h2>
            <p className="text-gray-600 mb-6 leading-relaxed">
              We may terminate or suspend your account and access to our services immediately, 
              without prior notice, for any reason, including if you breach these terms.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 mb-6">8. Changes to Terms</h2>
            <p className="text-gray-600 mb-6 leading-relaxed">
              We reserve the right to modify these terms at any time. We will notify users of 
              any material changes via email or through our service. Continued use of our 
              services after such modifications constitutes acceptance of the updated terms.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 mb-6">9. Contact Information</h2>
            <p className="text-gray-600 mb-6 leading-relaxed">
              If you have any questions about these Terms of Service, please contact us at:
            </p>
            <div className="bg-purple-50 rounded-lg p-6">
              <p className="text-gray-700">
                <strong>Email:</strong> ventureai2025@gmail.com<br />
                <strong>Address:</strong> Ankfin Legal Team, 123 Financial District, San Francisco, CA 94105
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Important Notice */}
      <section className="px-6 py-16 bg-white">
        <div className="max-w-4xl mx-auto">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-6">
            <div className="flex items-start space-x-3">
              <AlertCircle className="w-6 h-6 text-amber-600 flex-shrink-0 mt-1" />
              <div>
                <h3 className="text-lg font-semibold text-amber-800 mb-2">Important Notice</h3>
                <p className="text-amber-700 leading-relaxed">
                  These terms constitute a legal agreement between you and Ankfin. Please read them 
                  carefully and consider consulting with a legal professional if you have any questions 
                  about your rights and obligations under this agreement.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-6 py-16 bg-gradient-to-r from-purple-600 to-purple-800">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-6">Questions About Our Terms?</h2>
          <p className="text-xl text-purple-100 mb-8">
            Our legal team is available to help clarify any questions you may have.
          </p>
          <button 
            onClick={() => navigate('/contact')}
            className="inline-flex items-center justify-center px-8 py-3 rounded-lg bg-gradient-to-r from-purple-600 to-purple-800 text-white font-semibold hover:from-purple-700 hover:to-purple-900 transition-all shadow-lg hover:shadow-xl"
          >
            Contact Legal Team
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
