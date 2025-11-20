import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowRight, 
  MapPin, 
  Clock, 
  Shield,
  Twitter,
  Linkedin,
  Github,
  ChevronDown,
  Mail
} from 'lucide-react';
import { Navbar1 } from '../components/ui/navbar-1';
import Footer7 from '../components/ui/footer-7';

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
      {/* Combined Navbar and Hero Section with Continuous Aurora Background */}
      <div className="relative">
        {/* Aurora Background */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div
            className={`
            [--white-gradient:repeating-linear-gradient(100deg,var(--white)_0%,var(--white)_7%,var(--transparent)_10%,var(--transparent)_12%,var(--white)_16%)]
            [--aurora:repeating-linear-gradient(100deg,var(--purple-600)_10%,var(--purple-400)_15%,var(--purple-500)_20%,var(--purple-300)_25%,var(--purple-600)_30%)]
            [background-image:var(--white-gradient),var(--aurora)]
            [background-size:300%,_200%]
            [background-position:50%_50%,50%_50%]
            filter blur-[10px] invert
            after:content-[""] after:absolute after:inset-0 after:[background-image:var(--white-gradient),var(--aurora)] 
            after:[background-size:200%,_100%] 
            after:animate-aurora after:[background-attachment:fixed] after:mix-blend-difference
            pointer-events-none
            absolute -inset-[10px] opacity-50 will-change-transform
            [mask-image:radial-gradient(ellipse_at_100%_0%,black_10%,var(--transparent)_70%)]
            h-full w-full min-h-[700px]
            `}
          ></div>
        </div>
        
        {/* Header / Navigation Bar */}
        <div className="relative z-10">
          <Navbar1 />
        </div>

        {/* Main Content */}
        <main className="px-6 md:px-10 lg:px-12 py-12 relative z-10">
        <div className="max-w-7xl mx-auto">
          {/* Hero Section */}
          <div className="text-center mb-12 lg:mx-12">
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6">
              <span className="text-gray-900">Let's talk about your</span>
              <br />
              <span className="text-purple-600">financial journey</span>
            </h1>
            <p className="text-base md:text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
              We're here to answer your questions, guide your steps, and help<br />
              you take control of your money with confidence.
            </p>
          </div>

          {/* Two Column Layout */}
          <div className="grid lg:grid-cols-2 gap-12 lg:mx-12">
            {/* Left Column - Contact Form */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-3">Send us a Message</h2>
              <p className="text-gray-600 mb-8">
                Fill out the form and we'll get back to you within 24 hours.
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
                    <span className="text-xs text-gray-500 ml-2">(Max 100 words)</span>
                  </label>
                  <textarea
                    name="message"
                    value={formData.message}
                    onChange={handleInputChange}
                    placeholder="Tell us more about your inquiry..."
                    rows={5}
                    maxLength={100}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                    required
                  />
                  <div className="text-xs text-gray-500 mt-1 text-right">
                    {formData.message.split(' ').filter(word => word.length > 0).length}/100 words
                  </div>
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
              {/* Our Locations and Email Section */}
              <div className="grid grid-cols-2 gap-4">
                {/* Our Locations - Half Size */}
                <div className="bg-white rounded-2xl p-4 md:p-5 shadow-lg border border-gray-200 transition-all duration-300 hover:shadow-xl hover:border-purple-200 hover:-translate-y-0.5">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                      <MapPin className="w-4 h-4 text-purple-600" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900">Our Locations</h3>
                  </div>
                  
                  <div className="space-y-3">
                    {/* New York */}
                    <div className="flex items-start space-x-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-1.5 flex-wrap">
                          <h4 className="font-bold text-gray-900 text-sm">New York</h4>
                          <span className="bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full text-xs font-medium">East Coast Office</span>
                        </div>
                        <p className="text-xs text-gray-600 leading-relaxed">456 Broadway, Floor 12, New York, NY 10016</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Email Section - Half Size */}
                <div className="bg-white rounded-2xl p-4 md:p-5 shadow-lg border border-gray-200 transition-all duration-300 hover:shadow-xl hover:border-purple-200 hover:-translate-y-0.5">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                      <Mail className="w-4 h-4 text-purple-600" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900">Email</h3>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 mb-1.5">Reach out at</p>
                    <p className="text-sm font-semibold text-gray-900">ventureai2025@gmail.com</p>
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
                  We take your privacy seriously. All communications are encrypted and we never share your personal information with third parties. For security-related inquiries, please use our secure contact form.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
      </div>

      {/* Footer */}
      <Footer7 />
    </div>
  );
}
