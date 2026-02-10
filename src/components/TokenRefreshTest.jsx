import React, { useState, useEffect } from 'react';
import { useAuth } from '../services/auth/AuthContext';
import { getToken, getRefreshToken, setToken, setRefreshToken } from '../services/storage/tokenStorage';
import tokenRefreshService from '../services/auth/tokenRefreshService';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { CheckCircle, AlertCircle, RefreshCw, Clock, Play, Pause } from 'lucide-react';

const TokenRefreshTest = () => {
  const { user, isAuthenticated } = useAuth();
  const [tokenStatus, setTokenStatus] = useState({
    accessToken: null,
    refreshToken: null,
    accessTokenPresent: false,
    refreshTokenPresent: false,
    refreshServiceRunning: false
  });

  const updateTokenStatus = () => {
    const accessToken = getToken();
    const refreshToken = getRefreshToken();
    
    setTokenStatus({
      accessToken,
      refreshToken,
      accessTokenPresent: !!accessToken,
      refreshTokenPresent: !!refreshToken,
      refreshServiceRunning: !!tokenRefreshService.refreshTimer
    });
  };

  useEffect(() => {
    updateTokenStatus();
    const interval = setInterval(updateTokenStatus, 1000);
    return () => clearInterval(interval);
  }, []);

  const testTokenRefresh = async () => {
    console.log('🧪 Testing manual token refresh...');
    try {
      const result = await tokenRefreshService.refreshNow();
      if (result) {
        console.log('✅ Manual token refresh successful:', result);
        updateTokenStatus();
      } else {
        console.error('❌ Manual token refresh failed');
      }
    } catch (error) {
      console.error('❌ Manual token refresh error:', error);
    }
  };

  const startRefreshService = () => {
    console.log('🧪 Starting refresh service...');
    tokenRefreshService.startAutomaticRefresh();
    updateTokenStatus();
  };

  const stopRefreshService = () => {
    console.log('🧪 Stopping refresh service...');
    tokenRefreshService.stopAutomaticRefresh();
    updateTokenStatus();
  };

  const resetRefreshService = () => {
    console.log('🧪 Resetting refresh service...');
    tokenRefreshService.resetTimer();
    updateTokenStatus();
  };

  const testTokenStorage = () => {
    console.log('🧪 Testing token storage...');
    
    // Test access token storage
    const testAccessToken = 'test_access_token_' + Date.now();
    setToken(testAccessToken);
    
    // Test refresh token storage
    const testRefreshToken = 'test_refresh_token_' + Date.now();
    setRefreshToken(testRefreshToken);
    
    updateTokenStatus();
    console.log('🧪 Test tokens stored');
  };

  const clearTokens = () => {
    localStorage.removeItem('ankfin_token');
    localStorage.removeItem('ankfin_refresh_token');
    updateTokenStatus();
    console.log('🧪 All tokens cleared');
  };

  if (!isAuthenticated) {
    return (
      <Card className="w-full max-w-4xl mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-orange-500" />
            Token Refresh Test
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-600">Please log in to test the token refresh functionality.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <RefreshCw className="w-5 h-5 text-blue-500" />
          Token Refresh System Test
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Current Status */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-3 bg-blue-50 rounded-lg">
            <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              Access Token
            </h3>
            {tokenStatus.accessTokenPresent ? (
              <div className="space-y-2">
                <Badge className="bg-green-100 text-green-800">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Present
                </Badge>
                <p className="text-sm text-gray-600">
                  Length: {tokenStatus.accessToken?.length || 0}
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
            <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
              <RefreshCw className="w-4 h-4" />
              Refresh Token
            </h3>
            {tokenStatus.refreshTokenPresent ? (
              <div className="space-y-2">
                <Badge className="bg-green-100 text-green-800">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Present
                </Badge>
                <p className="text-sm text-gray-600">
                  Length: {tokenStatus.refreshToken?.length || 0}
                </p>
              </div>
            ) : (
              <Badge className="bg-red-100 text-red-800">
                <AlertCircle className="w-3 h-3 mr-1" />
                Missing
              </Badge>
            )}
          </div>

          <div className="p-3 bg-purple-50 rounded-lg">
            <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Refresh Service
            </h3>
            {tokenStatus.refreshServiceRunning ? (
              <div className="space-y-2">
                <Badge className="bg-green-100 text-green-800">
                  <Play className="w-3 h-3 mr-1" />
                  Running
                </Badge>
                <p className="text-sm text-gray-600">
                  Auto-refresh active
                </p>
              </div>
            ) : (
              <Badge className="bg-red-100 text-red-800">
                <Pause className="w-3 h-3 mr-1" />
                Stopped
              </Badge>
            )}
          </div>
        </div>

        {/* Test Controls */}
        <div className="space-y-4">
          <h3 className="font-semibold text-gray-800">Test Controls</h3>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            <Button onClick={testTokenStorage} variant="outline" size="sm">
              Test Storage
            </Button>
            <Button onClick={testTokenRefresh} variant="outline" size="sm" disabled={!tokenStatus.refreshTokenPresent}>
              Manual Refresh
            </Button>
            <Button onClick={startRefreshService} variant="outline" size="sm" disabled={!tokenStatus.refreshTokenPresent}>
              Start Service
            </Button>
            <Button onClick={stopRefreshService} variant="outline" size="sm">
              Stop Service
            </Button>
          </div>
          
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={resetRefreshService} variant="outline" size="sm">
              Reset Service
            </Button>
            <Button onClick={clearTokens} variant="outline" size="sm" className="text-red-600">
              Clear Tokens
            </Button>
          </div>
        </div>

        {/* Instructions */}
        <div className="p-3 bg-yellow-50 rounded-lg">
          <h3 className="font-semibold text-gray-800 mb-2">How to Test</h3>
          <ol className="text-sm text-gray-600 space-y-1 list-decimal list-inside">
            <li>Ensure both tokens are present (green badges above)</li>
            <li>Click "Start Service" to begin automatic refresh</li>
            <li>Click "Manual Refresh" to test immediate token refresh</li>
            <li>Watch console logs for detailed refresh process</li>
            <li>Refresh service should stay "Running" (green badge)</li>
          </ol>
        </div>

        {/* User Info */}
        <div className="p-3 bg-gray-50 rounded-lg">
          <h3 className="font-semibold text-gray-800 mb-2">User Information</h3>
          <p className="text-sm text-gray-600">Email: {user?.email || 'Unknown'}</p>
          <p className="text-sm text-gray-600">Name: {user?.full_name || 'Unknown'}</p>
          <p className="text-sm text-gray-600">Authenticated: {isAuthenticated ? 'Yes' : 'No'}</p>
        </div>
      </CardContent>
    </Card>
  );
};

export default TokenRefreshTest;
