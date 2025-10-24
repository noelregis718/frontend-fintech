import React, { useState } from 'react';
import { PlaidService } from '../../services/api/plaidService';
import { getDefaultLinkTokenPayload } from '../../config/plaid';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { toast } from 'react-hot-toast';

export default function PlaidDebugger() {
  const [debugInfo, setDebugInfo] = useState(null);
  const [loading, setLoading] = useState(false);

  const runDebugTest = async () => {
    setLoading(true);
    setDebugInfo(null);

    try {
      console.log('🔍 Starting Plaid debug test...');
      
      // Check environment variables
      const envCheck = {
        hasClientId: !!process.env.REACT_APP_PLAID_CLIENT_ID,
        hasSecret: !!process.env.REACT_APP_PLAID_SECRET,
        env: process.env.REACT_APP_PLAID_ENV,
        clientIdLength: process.env.REACT_APP_PLAID_CLIENT_ID?.length || 0,
        secretLength: process.env.REACT_APP_PLAID_SECRET?.length || 0
      };

      console.log('🔍 Environment check:', envCheck);

      // Test payload generation
      const payload = getDefaultLinkTokenPayload({
        redirect_uri: window.location.origin,
        webhook: `${window.location.origin}/api/plaid/webhook`
      });

      console.log('🔍 Generated payload:', payload);

      // Test API call
      console.log('🔄 Testing PlaidService.createLinkToken...');
      const response = await PlaidService.createLinkToken(payload);

      console.log('🔍 API Response:', response);

      setDebugInfo({
        timestamp: new Date().toISOString(),
        environment: envCheck,
        payload,
        response,
        success: response.success
      });

      if (response.success) {
        toast.success('Debug test completed successfully!');
      } else {
        const errorMessage = typeof response.error === 'string' ? response.error : response.error?.message || 'Unknown error';
        toast.error(`Debug test failed: ${errorMessage}`);
      }

    } catch (error) {
      console.error('❌ Debug test error:', error);
      
      setDebugInfo({
        timestamp: new Date().toISOString(),
        error: {
          message: error.message,
          status: error.response?.status,
          data: error.response?.data,
          stack: error.stack
        },
        success: false
      });

      toast.error(`Debug test failed: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle>Plaid Integration Debugger</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button 
          onClick={runDebugTest} 
          disabled={loading}
          className="w-full"
        >
          {loading ? 'Running Debug Test...' : 'Run Plaid Debug Test'}
        </Button>

        {debugInfo && (
          <div className="mt-4">
            <h3 className="text-lg font-semibold mb-2">Debug Results:</h3>
            <div className="bg-gray-100 p-4 rounded-lg">
              <pre className="text-sm overflow-auto max-h-96">
                {JSON.stringify(debugInfo, null, 2)}
              </pre>
            </div>
          </div>
        )}

        <div className="mt-4 p-4 bg-blue-50 rounded-lg">
          <h4 className="font-semibold text-blue-800 mb-2">Environment Variables Required:</h4>
          <ul className="text-sm text-blue-700 space-y-1">
            <li>• REACT_APP_PLAID_CLIENT_ID (should be 24 characters)</li>
            <li>• REACT_APP_PLAID_SECRET (should be 32 characters)</li>
            <li>• REACT_APP_PLAID_ENV (sandbox, development, or production)</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
