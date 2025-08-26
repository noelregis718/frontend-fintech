import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Shield, 
  Lock, 
  Globe, 
  Eye,
  EyeOff,
  CheckCircle
} from 'lucide-react';

export default function SignUp() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('signup'); // 'signup' or 'signin'
  const [formData, setFormData] = useState({
    firstName: 'John',
    lastName: 'Doe',
    email: 'john@example.com',
    password: 'Create a strong password'
  });
  const [showPassword, setShowPassword] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // Handle form submission
    console.log('Form submitted:', formData);
    navigate('/onboarding/step-1');
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Main Content */}
      <div className="flex min-h-screen">
        {/* Left Column - Promotional Content */}
        <div className="hidden lg:flex lg:w-1/2 bg-white p-8">
          <div className="max-w-sm ml-auto">
            {/* Back to Home Link */}
            <button 
              onClick={() => navigate('/')}
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors mb-6"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="text-sm">Back to Home</span>
            </button>

            {/* Brand Identity */}
            <div className="flex items-center space-x-2 mb-6">
              <img src="/ankfin-logo.png" alt="Ankfin" className="w-9 h-9 object-contain" />
              <div>
                <h1 className="text-lg font-bold text-gray-900">Ankfin</h1>
                <p className="text-xs text-gray-500">Your AI CFO</p>
              </div>
            </div>

            {/* Main Headline */}
            <h2 className="text-2xl font-bold text-gray-900 mb-3">
              Welcome to Your Financial Operating System
            </h2>

            {/* Description */}
            <p className="text-sm text-gray-600 mb-6 leading-relaxed">
              Join thousands who've automated their finances with AI-powered insights and proactive money management.
            </p>

            {/* Key Features/Benefits */}
            <div className="space-y-3 mb-6">
              {/* Bank-Level Security */}
              <div className="flex items-center space-x-2">
                <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                  <Shield className="w-3 h-3 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-900 font-medium">Bank-Level Security</p>
                  <p className="text-xs text-gray-600">256-bit encryption and SOC2 compliance.</p>
                </div>
              </div>

              {/* Non-Custodial */}
              <div className="flex items-center space-x-2">
                <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center">
                  <Lock className="w-3 h-3 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-900 font-medium">Non-Custodial</p>
                  <p className="text-xs text-gray-600">Your money stays in your bank accounts.</p>
                </div>
              </div>

              {/* GDPR Compliant */}
              <div className="flex items-center space-x-2">
                <div className="w-6 h-6 bg-teal-100 rounded-full flex items-center justify-center">
                  <Globe className="w-3 h-3 text-teal-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-900 font-medium">GDPR Compliant</p>
                  <p className="text-xs text-gray-600">Your data is protected and private.</p>
                </div>
              </div>
            </div>

            {/* Average User Results Card */}
            <div className="bg-purple-50 rounded-lg p-4">
              <h3 className="font-bold text-gray-900 mb-3 text-sm">Average User Results</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-xl font-bold text-purple-600">$1,547</div>
                  <div className="text-xs text-gray-600">More saved monthly</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-green-600">18%</div>
                  <div className="text-xs text-gray-600">Efficiency increase</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Sign Up/Sign In Form */}
        <div className="w-full lg:w-1/2 flex items-center justify-center p-6">
          <div className="w-full max-w-sm">
            {/* Form Container */}
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
              {/* Top Navigation/Toggle */}
              <div className="flex mb-6">
                <button 
                  onClick={() => setActiveTab('signup')}
                  className={`flex-1 py-2 px-3 text-sm font-semibold rounded-lg transition-colors ${
                    activeTab === 'signup' 
                      ? 'bg-purple-600 text-white' 
                      : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  Create Account
                </button>
                <button 
                  onClick={() => setActiveTab('signin')}
                  className={`flex-1 py-2 px-3 text-sm font-semibold rounded-lg transition-colors ${
                    activeTab === 'signin' 
                      ? 'bg-purple-600 text-white' 
                      : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  Sign In
                </button>
              </div>

              {activeTab === 'signup' ? (
                <>
                  {/* Sign Up Form */}
                  <h2 className="text-xl font-bold text-gray-900 mb-1">Create Your Account</h2>
                  <p className="text-sm text-gray-600 mb-6">Get started with your AI CFO in under 3 minutes.</p>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    {/* First Name Field */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        First Name
                      </label>
                      <input
                        type="text"
                        name="firstName"
                        value={formData.firstName}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                        required
                      />
                    </div>

                    {/* Last Name Field */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Last Name
                      </label>
                      <input
                        type="text"
                        name="lastName"
                        value={formData.lastName}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                        required
                      />
                    </div>

                    {/* Email Address Field */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Email Address
                      </label>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                        required
                      />
                    </div>

                    {/* Password Field */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Password
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? "text" : "password"}
                          name="password"
                          value={formData.password}
                          onChange={handleInputChange}
                          className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      className="w-full py-2 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 transition-colors text-sm"
                    >
                      Create Account & Start
                    </button>

                    {/* Legal Disclaimer */}
                    <p className="text-xs text-gray-600 text-center">
                      By continuing, you agree to our{' '}
                      <a href="#terms" className="text-purple-600 hover:text-purple-700 font-medium">
                        Terms of Service
                      </a>{' '}
                      and{' '}
                      <a href="#privacy" className="text-purple-600 hover:text-purple-700 font-medium">
                        Privacy Policy
                      </a>
                      .
                    </p>
                  </form>
                </>
              ) : (
                <>
                  {/* Sign In Form */}
                  <h2 className="text-xl font-bold text-gray-900 mb-1">Sign in to your account</h2>
                  <p className="text-sm text-gray-600 mb-6">Use your email and password to continue.</p>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Email Address Field */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Email Address
                      </label>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                        required
                      />
                    </div>

                    {/* Password Field */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Password
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? "text" : "password"}
                          name="password"
                          value={formData.password}
                          onChange={handleInputChange}
                          className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      className="w-full py-2 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 transition-colors text-sm"
                    >
                      Sign in
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
