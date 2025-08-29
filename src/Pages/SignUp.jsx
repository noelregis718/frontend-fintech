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
        <div className="hidden lg:flex lg:w-1/2 bg-white p-12">
          <div className="max-w-md ml-auto">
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
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Welcome to Your Financial Operating System
            </h2>

            {/* Description */}
            <p className="text-base text-gray-600 mb-8 leading-relaxed">
              Join thousands who've automated their finances with AI-powered insights and proactive money management.
            </p>

            {/* Key Features/Benefits */}
            <div className="space-y-4 mb-8">
              {/* Bank-Level Security */}
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                  <Shield className="w-4 h-4 text-green-600" />
                </div>
                <div>
                  <p className="text-base text-gray-900 font-medium">Bank-Level Security</p>
                  <p className="text-sm text-gray-600">256-bit encryption and SOC2 compliance.</p>
                </div>
              </div>

              {/* Non-Custodial */}
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                  <Lock className="w-4 h-4 text-purple-600" />
                </div>
                <div>
                  <p className="text-base text-gray-900 font-medium">Non-Custodial</p>
                  <p className="text-sm text-gray-600">Your money stays in your bank accounts.</p>
                </div>
              </div>

              {/* GDPR Compliant */}
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-teal-100 rounded-full flex items-center justify-center">
                  <Globe className="w-4 h-4 text-teal-600" />
                </div>
                <div>
                  <p className="text-base text-gray-900 font-medium">GDPR Compliant</p>
                  <p className="text-sm text-gray-600">Your data is protected and private.</p>
                </div>
              </div>
            </div>

            {/* Average User Results Card */}
            <div className="bg-purple-100 rounded-xl p-6 hover:bg-purple-200 transition-all duration-300 cursor-pointer shadow-lg hover:shadow-xl">
              <h3 className="font-bold text-gray-900 mb-4 text-base">Average User Results</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-2xl font-bold text-purple-600">$1,547</div>
                  <div className="text-sm text-gray-600">More saved monthly</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-600">18%</div>
                  <div className="text-sm text-gray-600">Efficiency increase</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Sign Up/Sign In Form */}
        <div className="w-full lg:w-1/2 flex items-start justify-center pt-16 pb-8 px-8 bg-purple-50">
          <div className="w-full max-w-lg">
            {/* Form Container */}
            <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 p-6">
              {/* Top Navigation/Toggle */}
              <div className="flex mb-6 bg-gray-100 rounded-xl p-1">
                <button 
                  onClick={() => setActiveTab('signup')}
                  className={`flex-1 py-3 px-4 text-base font-semibold rounded-lg transition-all duration-300 ${
                    activeTab === 'signup' 
                      ? 'bg-gradient-to-r from-purple-600 to-purple-800 text-white shadow-lg' 
                      : 'text-gray-700 hover:text-gray-900'
                  }`}
                >
                  Create Account
                </button>
                <button 
                  onClick={() => setActiveTab('signin')}
                  className={`flex-1 py-3 px-4 text-base font-semibold rounded-lg transition-all duration-300 ${
                    activeTab === 'signin' 
                      ? 'bg-gradient-to-r from-purple-600 to-purple-800 text-white shadow-lg' 
                      : 'text-gray-700 hover:text-gray-900'
                  }`}
                >
                  Sign In
                </button>
              </div>

              {activeTab === 'signup' ? (
                <>
                  {/* Sign Up Form */}
                  <h2 className="text-xl font-bold text-gray-900 mb-2">Create Your Account</h2>
                  <p className="text-sm text-gray-600 mb-6">Get started with your AI CFO in under 3 minutes.</p>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Name Fields Row */}
                    <div className="grid grid-cols-2 gap-4">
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
                          placeholder="Create a strong password"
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
                      className="w-full py-3 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-purple-900 transition-all text-sm shadow-lg hover:shadow-xl"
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
                  <h2 className="text-xl font-bold text-gray-900 mb-2">Sign in to your account</h2>
                  <p className="text-sm text-gray-600 mb-6">Use your email and password to continue.</p>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Email Address Field */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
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
                          placeholder="Your password"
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
                      className="w-full py-3 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-purple-900 transition-all text-sm shadow-lg hover:shadow-xl"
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
