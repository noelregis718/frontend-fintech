import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, CheckCircle, Lock, Loader2 } from 'lucide-react';
import { PlaidService } from '../../services/api/plaidService';
import { toast } from 'react-hot-toast';

export default function OnboardingStep3() {
  const navigate = useNavigate();
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);

  const handleConnectAccount = async () => {
    setIsConnecting(true);
    
    try {
      console.log('🚀 Starting Plaid account connection...');
      
      // Step 1: Create link token using documented endpoint
      const linkTokenResponse = await PlaidService.createLinkToken({
        userId: 'current_user', // This should be replaced with actual user ID
        clientName: 'AnkFin',
        products: ['transactions', 'accounts', 'auth'],
        countryCodes: ['US'],
        language: 'en'
      });
      
      console.log('✅ Link token created:', linkTokenResponse.data);
      
      if (linkTokenResponse.data?.link_token) {
        // In a real implementation, you would use Plaid Link here
        // For now, we'll simulate the connection process
        toast.success('Link token created successfully!');
        
        // Simulate successful connection
        setTimeout(() => {
          setIsConnected(true);
          setIsConnecting(false);
          toast.success('Account connected successfully!');
        }, 2000);
      } else {
        throw new Error('No link token received');
      }
      
    } catch (error) {
      console.error('❌ Error connecting account:', error);
      setIsConnecting(false);
      
      if (error.response?.status === 500) {
        toast.error('Server error. Please try again later.');
      } else if (error.response?.status === 401) {
        toast.error('Authentication required. Please log in again.');
      } else {
        toast.error('Failed to connect account. Please try again.');
      }
    }
  };
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto px-6 pt-8 pb-24">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Connect Your Financial Accounts</h1>
            <p className="text-sm text-gray-500 mt-1">Secure, encrypted, and private</p>
          </div>
          <div className="text-xs px-3 py-1 rounded-full bg-purple-100 text-purple-700 group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-purple-200/50 hover:bg-purple-200">Step 3 of 7</div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-purple-200 overflow-hidden mb-6">
          <div className="h-full bg-purple-600" style={{width: '45%'}} />
        </div>

        {/* Card Container */}
        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="px-8 py-10 text-center">
            <p className="text-gray-600 max-w-3xl mx-auto">
              We use bank-level security to safely connect your accounts and provide real-time insights.
            </p>

            {/* Center Lock Icon */}
            <div className="flex items-center justify-center mt-8 mb-6">
              <div className="w-20 h-20 rounded-2xl flex items-center justify-center">
                <Lock className="w-10 h-10 text-purple-600" />
              </div>
            </div>

            {/* Security badges */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-center mb-8 max-w-md mx-auto">
              <div className="flex items-center justify-center space-x-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <div className="text-sm text-gray-900 font-medium">256-bit Encryption</div>
              </div>
              <div className="flex items-center justify-center space-x-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <div className="text-sm text-gray-900 font-medium">Read-Only Access</div>
              </div>
            </div>

            {/* Connect Accounts Panel */}
            <div className="rounded-2xl border border-purple-200 bg-purple-50 text-left p-6 max-w-3xl mx-auto">
              <div className="flex items-center gap-3 text-gray-800 font-semibold">
                <CreditCard className="w-5 h-5 text-purple-600" />
                <span>Connect Your Accounts</span>
              </div>
              <p className="text-sm text-gray-600 mt-2">
                We'll securely connect to your bank accounts to provide real-time insights and automation.
                We never store your banking credentials.
              </p>

              {/* Connect Account Button */}
              <div className="mt-6">
                {isConnected ? (
                  <div className="w-full bg-green-100 border border-green-200 text-green-800 py-3 px-6 rounded-lg font-semibold flex items-center justify-center">
                    <CheckCircle className="w-5 h-5 mr-2" />
                    Account Connected Successfully
                  </div>
                ) : (
                  <button 
                    onClick={handleConnectAccount}
                    disabled={isConnecting}
                    className="w-full bg-gradient-to-r from-purple-600 to-purple-800 text-white py-3 px-6 rounded-lg font-semibold hover:from-purple-700 hover:to-purple-900 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                  >
                    {isConnecting ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Connecting...
                      </>
                    ) : (
                      'Connect Account'
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="fixed left-0 right-0 bottom-0 border-t border-gray-200 bg-white">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => navigate('/onboarding/step-2')} className="text-sm text-gray-500 hover:text-gray-700">Back</button>
              <button onClick={() => navigate('/app')} className="text-sm text-gray-500 hover:text-gray-700">Skip Setup</button>
            </div>
            <button onClick={() => navigate('/onboarding/step-4')} className="inline-flex items-center justify-center px-5 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-purple-800 text-white text-sm font-semibold hover:from-purple-700 hover:to-purple-900 transition-all">
              Continue<span className="ml-2">→</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


