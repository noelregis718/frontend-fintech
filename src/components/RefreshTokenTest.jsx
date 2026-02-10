import React, { useState, useEffect } from 'react';
import { getToken, getRefreshToken, setToken, setRefreshToken } from '../services/storage/tokenStorage';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { CheckCircle, AlertCircle, RefreshCw } from 'lucide-react';

const RefreshTokenTest = () => {
  const [tokenStatus, setTokenStatus] = useState({
    accessToken: null,
    refreshToken: null,
    accessTokenPresent: false,
    refreshTokenPresent: false
  });

  const updateTokenStatus = () => {
    const accessToken = getToken();
    const refreshToken = getRefreshToken();
    
    setTokenStatus({
      accessToken,
      refreshToken,
      accessTokenPresent: !!accessToken,
      refreshTokenPresent: !!refreshToken
    });
  };

  useEffect(() => {
    updateTokenStatus();
    const interval = setInterval(updateTokenStatus, 1000);
    return () => clearInterval(interval);
  }, []);

  const testTokenStorage = () => {
    console.log('🧪 Testing token storage...');
    
    // Test access token storage
    const testAccessToken = 'test_access_token_' + Date.now();
    setToken(testAccessToken);
    console.log('🧪 Stored test access token:', testAccessToken);
    
    // Test refresh token storage
    const testRefreshToken = 'test_refresh_token_' + Date.now();
    setRefreshToken(testRefreshToken);
    console.log('🧪 Stored test refresh token:', testRefreshToken);
    
    // Update status
    setTimeout(updateTokenStatus, 100);
  };

  const clearTokens = () => {
    localStorage.removeItem('ankfin_token');
    localStorage.removeItem('ankfin_refresh_token');
    updateTokenStatus();
    console.log('🧪 Cleared all tokens');
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <RefreshCw className="w-5 h-5 text-blue-500" />
          Refresh Token Storage Test
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Current Token Status */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-3 bg-blue-50 rounded-lg">
            <h3 className="font-semibold text-gray-800 mb-2">Access Token</h3>
            {tokenStatus.accessTokenPresent ? (
              <div className="space-y-2">
                <Badge className="bg-green-100 text-green-800">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Present
                </Badge>
                <p className="text-sm text-gray-600">
                  Length: {tokenStatus.accessToken?.length || 0}
                </p>
                <p className="text-xs text-gray-500 break-all">
                  {tokenStatus.accessToken?.substring(0, 30)}...
                </p>
              </div>
            ) : (
              <Badge className="bg-red-100 text-red-800">
                <AlertCircle className="w-3 h-3 mr-1" />
                Missing
              </Badge>
            )}
          </div>

          <div className="p-3 bg-green-50 rounded-lg">
            <h3 className="font-semibold text-gray-800 mb-2">Refresh Token</h3>
            {tokenStatus.refreshTokenPresent ? (
              <div className="space-y-2">
                <Badge className="bg-green-100 text-green-800">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Present
                </Badge>
                <p className="text-sm text-gray-600">
                  Length: {tokenStatus.refreshToken?.length || 0}
                </p>
                <p className="text-xs text-gray-500 break-all">
                  {tokenStatus.refreshToken?.substring(0, 30)}...
                </p>
              </div>
            ) : (
              <Badge className="bg-red-100 text-red-800">
                <AlertCircle className="w-3 h-3 mr-1" />
                Missing
              </Badge>
            )}
          </div>
        </div>

        {/* Test Controls */}
        <div className="flex gap-2">
          <Button onClick={testTokenStorage} className="flex-1">
            Test Token Storage
          </Button>
          <Button onClick={updateTokenStatus} variant="outline">
            <RefreshCw className="w-4 h-4 mr-1" />
            Refresh
          </Button>
          <Button onClick={clearTokens} variant="outline" className="text-red-600">
            Clear Tokens
          </Button>
        </div>

        {/* Instructions */}
        <div className="p-3 bg-yellow-50 rounded-lg">
          <h3 className="font-semibold text-gray-800 mb-2">How to Test</h3>
          <ol className="text-sm text-gray-600 space-y-1 list-decimal list-inside">
            <li>Click "Test Token Storage" to verify storage functions work</li>
            <li>Try logging in/signing up and check if both tokens appear</li>
            <li>Watch the console for detailed token extraction logs</li>
            <li>Both tokens should be present after successful login</li>
          </ol>
        </div>
      </CardContent>
    </Card>
  );
};

export default RefreshTokenTest;
