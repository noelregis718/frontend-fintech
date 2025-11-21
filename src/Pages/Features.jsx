import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowRight, 
  Zap, 
  Shield, 
  CheckCircle, 
  Users,
  Wallet,
  Lightbulb,
  TrendingUp,
  BarChart3,
  FileText,
  CreditCard,
  Star,
  Target
} from 'lucide-react';
import { Brain } from 'lucide-react';
import { Navbar1 } from '../components/ui/navbar-1';
import Footer7 from '../components/ui/footer-7';

export default function Features() {
  const navigate = useNavigate();

  const handlePricingNavigation = () => {
    navigate('/pricing');
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 100);
  };
  const goto = (path) => { navigate(path); if (typeof window !== 'undefined') { window.scrollTo({ top: 0, behavior: 'smooth' }); } };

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
        
        {/* Navbar */}
        <div className="relative z-10">
          <Navbar1 />
        </div>

        {/* Hero Section */}
        <main className="px-6 md:px-10 lg:px-12 pt-32 pb-2 relative z-10 min-h-[600px]">
          <div className="max-w-4xl mx-auto">
            <div className="text-center">
              {/* Main Headline */}
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 leading-tight text-gray-900">
                All the Tools You Need to Take
                <br />
                Charge of Your Finances
              </h1>

              {/* Description */}
              <p className="text-base md:text-lg text-gray-600 mb-8 leading-relaxed max-w-2xl mx-auto">
                Explore Ankfin's powerful features designed to make financial
                <br />
                management simple, intuitive, and user-friendly.
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-8">
                <button
                  onClick={() => window.open('https://cal.com/noel-regis/30min', '_blank', 'noopener,noreferrer')}
                  className="px-8 py-3 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-xl font-semibold text-base hover:from-purple-700 hover:to-purple-900 transition-all flex items-center space-x-2 shadow-lg hover:shadow-xl"
                >
                  <span>Schedule Meeting</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => navigate('/about')}
                  className="px-8 py-3 bg-white text-gray-900 rounded-xl font-semibold text-base hover:bg-gray-50 transition-all flex items-center space-x-2 shadow-lg hover:shadow-xl border-2 border-gray-300"
                >
                  <span>Learn More</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Finance Simple Section */}
      <section className="px-6 md:px-10 lg:px-12 pt-2 pb-20 bg-white">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-center text-3xl md:text-4xl lg:text-5xl font-bold leading-tight mb-12" style={{ color: 'rgb(11, 7, 7)' }}>
            Making Finance simple & accessible.<br />Fewer tools. Better results.
          </h2>
          
          {/* Image Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto items-start">
            {/* Image 1 */}
            <div className="w-full flex flex-col pt-4 md:pt-6 pb-8 md:pb-12">
              <img 
                decoding="auto"
                src="/1.png" 
                alt="Feature Image" 
                className="w-full h-auto rounded-xl hover:scale-105 transition-transform duration-300 cursor-pointer"
              />
            </div>
            
            {/* Image 2 - 4.png in center */}
            <div className="w-full rounded-xl overflow-hidden flex items-center justify-center" style={{ aspectRatio: 'auto' }}>
              <img 
                decoding="auto"
                src="/4.png" 
                alt="Feature Image" 
                className="w-full h-auto rounded-xl hover:scale-105 transition-transform duration-300 cursor-pointer object-contain max-h-full"
              />
            </div>
            
            {/* Image 3 */}
            <div className="w-full flex flex-col pt-4 md:pt-6 pb-8 md:pb-12">
              <img 
                decoding="auto"
                src="/2.png" 
                alt="Feature Image" 
                className="w-full h-auto rounded-xl hover:scale-105 transition-transform duration-300 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Smart Savings Section */}
      <section className="px-6 md:px-10 lg:px-12 py-16 bg-white">
        <div className="max-w-7xl mx-auto lg:mx-auto">
          {/* Section Header */}
          <header className="text-center mb-12 lg:mx-12">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 mb-4">
              Whether it's a vacation or an emergency fund,<br />we'll help you get there faster.
            </h2>
          </header>

          {/* Bento Grid Layout */}
          <div className="grid md:grid-cols-6 gap-6 lg:mx-12">
            {/* Top Row - 3 equal images */}
            {/* Savings Goals - 10.png */}
            <img src="/10.png" alt="Savings Goals" className="w-full h-auto md:col-span-2 rounded-xl hover:scale-105 transition-transform duration-300 cursor-pointer" />

            {/* AI Savings Recommendations - 11.png */}
            <img src="/11.png" alt="AI Savings Recommendations" className="w-full h-auto md:col-span-2 rounded-xl hover:scale-105 transition-transform duration-300 cursor-pointer" />

            {/* Round-Up Savings - 8.png */}
            <img src="/8.png" alt="Round-Up Savings" className="w-full h-auto md:col-span-2 rounded-xl hover:scale-105 transition-transform duration-300 cursor-pointer" />

            {/* Bottom Row - 2 larger images */}
            {/* Automated Savings Transfers - 12.png */}
            <img src="/12.png" alt="Automated Savings Transfers" className="w-full h-auto md:col-span-3 rounded-xl hover:scale-105 transition-transform duration-300 cursor-pointer" />

            {/* Goal Progress Tracking - 13.png */}
            <img src="/13.png" alt="Goal Progress Tracking" className="w-full h-auto md:col-span-3 rounded-xl hover:scale-105 transition-transform duration-300 cursor-pointer" />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-6 md:px-10 lg:px-12 py-12 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl lg:mx-12">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3 leading-tight">
              Smart savings made simple.
            </h2>
            <p className="text-base md:text-lg text-gray-600 mb-6">
              Try Ankfin on your next financial goal today.
            </p>
            <button 
              onClick={() => navigate('/signup')}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-xl font-semibold text-sm md:text-base hover:from-purple-700 hover:to-purple-900 transition-all shadow-lg hover:shadow-xl"
            >
              Save More
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer7 />
    </div>
  );
}
