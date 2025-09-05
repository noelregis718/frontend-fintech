import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowRight, 
  Mail, 
  Phone, 
  MessageCircle, 
  MapPin, 
  Clock, 
  Shield,
  Twitter,
  Linkedin,
  Github,
  HelpCircle,
  ChevronDown
} from 'lucide-react';

export default function Contact() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    company: '',
    inquiryType: 'General Inquiry',
    subject: '',
    message: ''
  });

  const [isInquiryOpen, setIsInquiryOpen] = useState(false);
  const inquiryRef = useRef(null);
  const inquiryOptions = [
    'General Inquiry',
    'Technical Support',
    'Billing Question',
    'Feature Request',
    'Partnership'
  ];

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (inquiryRef.current && !inquiryRef.current.contains(event.target)) {
        setIsInquiryOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header / Navigation Bar */}
      <header className="px-6 py-4 border-b border-gray-100">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          {/* Left Side - Logo and Brand */}
          <div className="flex items-center space-x-3">
            <button 
              onClick={() => navigate('/')}
              className="flex items-center space-x-3 hover:opacity-80 transition-opacity"
            >
              <img src="/ankfin-logo.png" alt="Ankfin" className="w-12 h-12 object-contain" />
              <div>
                <h1 className="text-2xl font-bold" style={{color: '#5E4184'}}>Ankfin</h1>
                <p className="text-sm text-gray-500">Your AI CFO</p>
              </div>
            </button>
          </div>

          {/* Right Side - Navigation Links and Buttons */}
          <div className="flex items-center space-x-8">
            <nav className="flex items-center space-x-6">
              <button 
                onClick={() => navigate('/features')}
                className="text-gray-700 hover:text-gray-900 transition-colors"
              >
                Features
              </button>
              <button 
                onClick={() => navigate('/pricing')}
                className="text-gray-700 hover:text-gray-900 transition-colors"
              >
                Pricing
              </button>
              <span className="text-purple-600 font-semibold">Contact</span>
            </nav>
            <div className="flex items-center space-x-4">
              <button 
                onClick={() => navigate('/signup?tab=signin')}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Sign In
              </button>
              <button 
                onClick={() => navigate('/signup?tab=signup')}
                className="px-6 py-2 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-purple-900 transition-all flex items-center space-x-2"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="px-8 md:px-16 py-12">
        <div className="max-w-6xl mx-auto">
          {/* Hero Section */}
          <div className="text-center mb-12">
            {/* Help Button */}
            <div className="mb-6">
              <button className="inline-flex items-center space-x-2 bg-purple-100 text-purple-700 px-4 py-2 rounded-full text-sm font-medium border border-purple-200 hover:bg-purple-200 transition-colors">
                <HelpCircle className="w-4 h-4" />
                <span>We're here to help</span>
              </button>
            </div>
            
            <h1 className="text-3xl md:text-4xl font-bold mb-5">
              <span className="text-gray-900">Get in Touch with </span>
              <span className="text-purple-600">Our Team</span>
            </h1>
            <p className="text-base md:text-lg text-gray-600 max-w-2xl mx-auto">
              Have questions about Ankfin? Need help getting started? Our team of financial technology experts is here to help you succeed.
            </p>
          </div>

          {/* Contact Options Cards */}
          <div className="grid md:grid-cols-3 gap-6 mb-16">
            {/* Email Support Card */}
            <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-200 hover:shadow-xl hover:border-purple-200 transition-all duration-300 cursor-pointer text-center">
              <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Mail className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-1">Email Support</h3>
              <p className="text-gray-600 mb-3 text-sm">Get help from our support team</p>
              <div className="text-base font-bold text-gray-900 mb-1">support@ankfin.com</div>
              <div className="text-xs text-gray-500">24/7 response</div>
            </div>

            {/* Phone Support Card */}
            <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-200 hover:shadow-xl hover:border-purple-200 transition-all duration-300 cursor-pointer text-center">
              <div className="w-12 h-12 bg-green-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Phone className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-1">Phone Support</h3>
              <p className="text-gray-600 mb-3 text-sm">Talk to our experts directly</p>
              <div className="text-base font-bold text-gray-900 mb-1">+1 (555) 123-4567</div>
              <div className="text-xs text-gray-500">Mon-Fri 9AM-6PM EST</div>
            </div>

            {/* Live Chat Card */}
            <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-200 text-center">
              <div className="w-12 h-12 bg-purple-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                <MessageCircle className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-1">Live Chat</h3>
              <p className="text-gray-600 mb-3 text-sm">Instant help when you need it</p>
              <div className="text-base font-bold text-gray-900 mb-1">Available in app</div>
              <div className="text-xs text-gray-500">Response in 2 minutes</div>
            </div>
          </div>

          {/* Two Column Layout */}
          <div className="grid lg:grid-cols-2 gap-12">
            {/* Left Column - Contact Form */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-3">Send us a Message</h2>
              <p className="text-gray-600 mb-8">
                Fill out the form and we'll get back to you within 24 hours. For urgent matters, please use our live chat or phone support.
              </p>

              <form onSubmit={handleSubmit} className="space-y-5 overflow-visible">
                {/* Name Fields */}
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      First Name <span className="text-red-500">*</span>
                    </label>
                                         <input
                       type="text"
                       name="firstName"
                       value={formData.firstName}
                       onChange={handleInputChange}
                       placeholder="Enter your first name"
                       className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent placeholder-gray-400"
                       required
                     />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Last Name <span className="text-red-500">*</span>
                    </label>
                                         <input
                       type="text"
                       name="lastName"
                       value={formData.lastName}
                       onChange={handleInputChange}
                       placeholder="Enter your last name"
                       className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent placeholder-gray-400"
                       required
                     />
                  </div>
                </div>

                {/* Email Field */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                                     <input
                     type="email"
                     name="email"
                     value={formData.email}
                     onChange={handleInputChange}
                     placeholder="Enter your email address"
                     className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent placeholder-gray-400"
                     required
                   />
                </div>

                {/* Company Field */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Company (Optional)
                  </label>
                  <input
                    type="text"
                    name="company"
                    value={formData.company}
                    onChange={handleInputChange}
                    placeholder="Your Company Name"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                {/* Inquiry Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Inquiry Type <span className="text-red-500">*</span>
                  </label>
                  <div ref={inquiryRef} className="relative isolate overflow-visible">
                    <button
                      type="button"
                      onClick={() => setIsInquiryOpen((v) => !v)}
                      className={`w-full px-4 py-3 border rounded-lg bg-white text-left flex items-center justify-between transition-all focus:outline-none focus:ring-2 focus:ring-purple-500 ${isInquiryOpen ? 'border-purple-500' : 'border-gray-300 hover:border-gray-400'}`}
                    >
                      <span className="text-gray-900">{formData.inquiryType}</span>
                      <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${isInquiryOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {isInquiryOpen && (
                      <div className="absolute z-50 mt-2 w-full rounded-xl border border-gray-200 bg-white shadow-xl ring-1 ring-black/5 overflow-hidden">
                        {inquiryOptions.map((label) => (
                          <button
                            key={label}
                            type="button"
                            onClick={() => {
                              setFormData((prev) => ({ ...prev, inquiryType: label }));
                              setIsInquiryOpen(false);
                            }}
                            className={`w-full text-left px-4 py-3 text-gray-700 hover:bg-gray-50 focus:bg-gray-50 transition-colors ${formData.inquiryType === label ? 'bg-gray-100 font-semibold' : ''}`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Subject Field */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Subject <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="subject"
                    value={formData.subject}
                    onChange={handleInputChange}
                    placeholder="How can we help you?"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    required
                  />
                </div>

                {/* Message Field */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Message <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="message"
                    value={formData.message}
                    onChange={handleInputChange}
                    placeholder="Tell us more about your inquiry..."
                    rows={5}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                    required
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className="w-full px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-xl font-semibold text-sm md:text-base hover:from-purple-700 hover:to-purple-900 transition-all flex items-center justify-center space-x-3"
                >
                  <span>Send Message</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>

            {/* Right Column - Locations and Business Hours */}
            <div className="space-y-8">
              {/* Our Locations Section (no outer container) */}
              <div>
                <h3 className="text-xl font-bold text-gray-900 mb-6">Our Locations</h3>
                
                <div className="space-y-6">
                  {/* San Francisco */}
                  <div className="rounded-2xl border border-gray-200 bg-white p-4 md:p-5 flex items-start space-x-4 hover:shadow-md transition-shadow">
                    <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-5 h-5 text-purple-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h4 className="font-bold text-gray-900">San Francisco</h4>
                        <span className="bg-gray-200 text-gray-600 px-2.5 py-0.5 rounded-full text-xs font-medium">Headquarters</span>
                      </div>
                      <div className="space-y-1">
                        <p className="text-gray-600">123 Market Street, Suite 500</p>
                        <p className="text-gray-600">San Francisco, CA 94103</p>
                      </div>
                    </div>
                  </div>

                  {/* New York */}
                  <div className="rounded-2xl border border-gray-200 bg-white p-4 md:p-5 flex items-start space-x-4 hover:shadow-md transition-shadow">
                    <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-5 h-5 text-purple-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h4 className="font-bold text-gray-900">New York</h4>
                        <span className="bg-gray-200 text-gray-600 px-2.5 py-0.5 rounded-full text-xs font-medium">East Coast Office</span>
                      </div>
                      <div className="space-y-1">
                        <p className="text-gray-600">456 Broadway, Floor 12</p>
                        <p className="text-gray-600">New York, NY 10013</p>
                      </div>
                    </div>
                  </div>

                  {/* London */}
                  <div className="rounded-2xl border border-gray-200 bg-white p-4 md:p-5 flex items-start space-x-4 hover:shadow-md transition-shadow">
                    <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-5 h-5 text-purple-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h4 className="font-bold text-gray-900">London</h4>
                        <span className="bg-gray-200 text-gray-600 px-2.5 py-0.5 rounded-full text-xs font-medium">European Office</span>
                      </div>
                      <div className="space-y-1">
                        <p className="text-gray-600">789 Canary Wharf</p>
                        <p className="text-gray-600">London, UK E14 5AB</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Business Hours Card */}
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-200 transition-all duration-300 hover:shadow-xl hover:border-purple-200 hover:-translate-y-0.5 cursor-pointer">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                    <Clock className="w-4 h-4 text-purple-600" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">Business Hours</h3>
                </div>
                
                <div className="space-y-4 mb-6">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">Monday - Friday</span>
                    <span className="font-medium text-gray-900">9:00 AM - 6:00 PM EST</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">Saturday</span>
                    <span className="font-medium text-gray-900">10:00 AM - 4:00 PM EST</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">Sunday</span>
                    <span className="font-medium text-gray-900">Closed</span>
                  </div>
                </div>
                
                <div className="border-t border-gray-200 mb-4"></div>
                
                <p className="text-gray-600 text-sm">
                  Email support is available 24/7 with responses within 24 hours.
                </p>
              </div>

              {/* Follow Us Card */}
              <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-200 transition-all duration-300 hover:shadow-xl hover:border-purple-200 hover:-translate-y-0.5 cursor-pointer">
                <h3 className="text-xl font-bold text-gray-900 mb-5">Follow Us</h3>
                
                <div className="flex space-x-4">
                  <button className="flex items-center space-x-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors">
                    <Twitter className="w-5 h-5" />
                    <span>Twitter</span>
                  </button>
                  <button className="flex items-center space-x-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors">
                    <Linkedin className="w-5 h-5" />
                    <span>LinkedIn</span>
                  </button>
                  <button className="flex items-center space-x-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors">
                    <Github className="w-5 h-5" />
                    <span>GitHub</span>
                  </button>
                </div>
              </div>

              {/* Security Notice Card */}
              <div className="bg-purple-50 rounded-2xl p-6 shadow-lg border border-purple-200 transition-all duration-300 hover:shadow-xl hover:border-purple-300 hover:-translate-y-0.5 cursor-pointer">
                <div className="flex items-center space-x-3">
                  {/* Gradient-stroked shield icon */}
                  <svg
                    className="w-6 h-6 flex-shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <defs>
                      <linearGradient id="securityShieldGradient" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#6D28D9" />
                        <stop offset="100%" stopColor="#4C1D95" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M12 22s8-4 8-10V6l-8-4-8 4v6c0 6 8 10 8 10z"
                      stroke="url(#securityShieldGradient)"
                      strokeWidth="2.25"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="none"
                    />
                  </svg>
                  <h3 className="text-xl font-bold text-gray-900">Security Notice</h3>
                </div>
                <p className="text-gray-700 leading-relaxed mt-3">
                  We take your privacy seriously. All communications are encrypted and we never share your personal information with third parties. For security-related inquiries, please use our secure contact form above.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-100">
        {/* Main Footer Content */}
        <div className="px-6 py-12">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col lg:flex-row justify-between items-start space-y-8 lg:space-y-0">
              {/* Left Side - Brand Information */}
              <div className="flex items-center space-x-3">
                <img src="/ankfin-logo.png" alt="Ankfin" className="w-16 h-16 object-contain" />
                <div>
                  <h3 className="text-xl font-bold" style={{color: '#5E4184'}}>Ankfin</h3>
                  <p className="text-gray-500 text-sm">Your AI-powered Financial Operating System</p>
                </div>
              </div>

              {/* Right Side - Navigation Columns */}
              <div className="flex w-full">
                {/* Product Column */}
                <div className="flex-1">
                  <h4 className="font-bold text-gray-900 mb-3 text-sm">Product</h4>
                  <ul className="space-y-1">
                    <li><button onClick={() => navigate('/features')} className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Features</button></li>
                    <li><button onClick={() => navigate('/pricing')} className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Pricing</button></li>
                  </ul>
                </div>

                {/* Company Column */}
                <div className="flex-1">
                  <h4 className="font-bold text-gray-900 mb-3 text-sm">Company</h4>
                  <ul className="space-y-1">
                    <li><button onClick={() => navigate('/about')} className="text-gray-500 hover:text-gray-700 transition-colors text-sm">About</button></li>
                    <li><button onClick={() => navigate('/contact')} className="text-gray-500 hover:text-gray-700 transition-colors text-sm">Contact</button></li>
                  </ul>
                </div>

                {/* Legal Column */}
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

        {/* Copyright Section */}
        <div className="border-t border-gray-200 px-6 py-6">
          <div className="max-w-7xl mx-auto text-center">
            <p className="text-sm text-gray-500">
              © 2025 AnkFin. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
