import React, { useState, useEffect } from 'react';
import { useAuth } from '../services/auth/AuthContext';
import { getToken, getRefreshToken, setToken, setRefreshToken } from '../services/storage/tokenStorage';
import { AuthService } from '../services/api/authService';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { AlertCircle, CheckCircle, RefreshCw, Eye, EyeOff } from 'lucide-react';

const TokenDebugger = () => {
  const { user, isAuthenticated } = useAuth();
  const [email, setEmail] = useState('test@example.com');
  const [password, setPassword] = useState('password123');
  const [showTokens, setShowTokens] = useState(false);
  const [debugInfo, setDebugInfo] = useState(null);
  const [testResult, setTestResult] = useState(null);

  const updateDebugInfo = () => {
    const accessToken = getToken();
    const refreshToken = getRefreshToken();
    
    setDebugInfo({
      accessToken: accessToken ? {
        present: true,
        preview: accessToken.substring(0, 20) + '...',
        length: accessToken.length,
        full: accessToken
      } : { present: false },
      refreshToken: refreshToken ? {
        present: true,
        preview: refreshToken.substring(0, 20) + '...',
        length: refreshToken.length,
        full: refreshToken
      } : { present: false },
      localStorage: {
        ankfin_token: localStorage.getItem('ankfin_token') ? 'Present' : 'Missing',
        ankfin_refresh_token: localStorage.getItem('ankfin_refresh_token') ? 'Present' : 'Missing'
      }
    });
  };

  useEffect(() => {
    updateDebugInfo();
    const interval = setInterval(updateDebugInfo, 1000);
    return () => clearInterval(interval);
  }, []);

  const testLogin = async () => {
    setTestResult({ status: 'testing', message: 'Testing login...' });
    
    try {
      console.log('🧪 Testing login with:', { email, password });
      const response = await AuthService.login({ email, password });
      console.log('🧪 Login response:', response);
      
      // Extract tokens exactly like the real code does
      const payload = response?.data?.data || response?.data || {};
      const token = payload?.tokens?.access_token || payload?.access_token || payload?.token;
      const refreshToken = payload?.tokens?.refresh_token || payload?.refresh_token || null;
      
      console.log('🧪 Extracted tokens:', { 
        token: token ? 'Present' : 'Missing', 
        refreshToken: refreshToken ? 'Present' : 'Missing' 
      });
      
      if (token) {
        setToken(token);
        if (refreshToken) setRefreshToken(refreshToken);
        updateDebugInfo();
        
        setTestResult({ 
          status: 'success', 
          message: 'Login successful! Tokens stored.',
          details: {
            tokenLength: token.length,
            refreshTokenLength: refreshToken?.length || 0,
            payload: payload
          }
        });
      } else {
        setTestResult({ 
          status: 'error', 
          message: 'No token found in response',
          details: { response, payload }
        });
      }
    } catch (error) {
      console.error('🧪 Login test failed:', error);
      setTestResult({ 
        status: 'error', 
        message: error?.response?.data?.message || error?.message || 'Login failed',
        details: { error: error.response?.data }
      });
    }
  };

  const testApiCall = async () => {
    setTestResult({ status: 'testing', message: 'Testing API call...' });
    
    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:3001'}/users/profile`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${getToken()}`,
          'Content-Type': 'application/json'
        }
      });
      
      console.log('🧪 API call response status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        setTestResult({ 
          status: 'success', 
          message: 'API call successful!',
          details: { data }
        });
      } else {
        const errorData = await response.text();
        setTestResult({ 
          status: 'error', 
          message: `API call failed with status ${response.status}`,
          details: { status: response.status, error: errorData }
        });
      }
    } catch (error) {
      console.error('🧪 API call test failed:', error);
      setTestResult({ 
        status: 'error', 
        message: error?.message || 'API call failed',
        details: { error }
      });
    }
  };

  const clearTokens = () => {
    localStorage.removeItem('ankfin_token');
    localStorage.removeItem('ankfin_refresh_token');
    updateDebugInfo();
    setTestResult({ status: 'info', message: 'Tokens cleared' });
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-blue-500" />
            Token Debugger
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Current Token Status */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3 bg-blue-50 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-2">Access Token</h3>
              {debugInfo?.accessToken?.present ? (
                <div className="space-y-2">
                  <Badge className="bg-green-100 text-green-800">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Present
                  </Badge>
                  <p className="text-sm text-gray-600">
                    Preview: <code className="bg-gray-200 px-1 rounded">{debugInfo.accessToken.preview}</code>
                  </p>
                  <p className="text-sm text-gray-600">Length: {debugInfo.accessToken.length}</p>
                  {showTokens && (
                    <div className="text-xs bg-gray-100 p-2 rounded break-all">
                      {debugInfo.accessToken.full}
                    </div>
                  )}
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
              {debugInfo?.refreshToken?.present ? (
                <div className="space-y-2">
                  <Badge className="bg-green-100 text-green-800">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Present
                  </Badge>
                  <p className="text-sm text-gray-600">
                    Preview: <code className="bg-gray-200 px-1 rounded">{debugInfo.refreshToken.preview}</code>
                  </p>
                  <p className="text-sm text-gray-600">Length: {debugInfo.refreshToken.length}</p>
                  {showTokens && (
                    <div className="text-xs bg-gray-100 p-2 rounded break-all">
                      {debugInfo.refreshToken.full}
                    </div>
                  )}
                </div>
              ) : (
                <Badge className="bg-red-100 text-red-800">
                  <AlertCircle className="w-3 h-3 mr-1" />
                  Missing
                </Badge>
              )}
            </div>
          </div>

          {/* LocalStorage Status */}
          <div className="p-3 bg-gray-50 rounded-lg">
            <h3 className="font-semibold text-gray-800 mb-2">LocalStorage Status</h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>ankfin_token: <Badge className={debugInfo?.localStorage?.ankfin_token === 'Present' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>{debugInfo?.localStorage?.ankfin_token}</Badge></div>
              <div>ankfin_refresh_token: <Badge className={debugInfo?.localStorage?.ankfin_refresh_token === 'Present' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>{debugInfo?.localStorage?.ankfin_refresh_token}</Badge></div>
            </div>
          </div>

          {/* Test Controls */}
          <div className="space-y-4">
            <div className="flex gap-2">
              <Button onClick={() => setShowTokens(!showTokens)} variant="outline" size="sm">
                {showTokens ? <EyeOff className="w-4 h-4 mr-1" /> : <Eye className="w-4 h-4 mr-1" />}
                {showTokens ? 'Hide' : 'Show'} Full Tokens
              </Button>
              <Button onClick={updateDebugInfo} variant="outline" size="sm">
                <RefreshCw className="w-4 h-4 mr-1" />
                Refresh
              </Button>
              <Button onClick={clearTokens} variant="outline" size="sm" className="text-red-600">
                Clear Tokens
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Input
                  type="email"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <Input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <Button onClick={testLogin} className="w-full">
                  Test Login
                </Button>
              </div>
              <div className="space-y-2">
                <Button onClick={testApiCall} className="w-full" disabled={!debugInfo?.accessToken?.present}>
                  Test API Call
                </Button>
              </div>
            </div>
          </div>

          {/* Test Results */}
          {testResult && (
            <div className={`p-3 rounded-lg ${
              testResult.status === 'success' ? 'bg-green-50 border border-green-200' :
              testResult.status === 'error' ? 'bg-red-50 border border-red-200' :
              testResult.status === 'testing' ? 'bg-blue-50 border border-blue-200' :
              'bg-gray-50 border border-gray-200'
            }`}>
              <h3 className="font-semibold text-gray-800 mb-2">Test Result</h3>
              <p className="text-sm mb-2">{testResult.message}</p>
              {testResult.details && (
                <details className="text-xs">
                  <summary className="cursor-pointer text-gray-600">View Details</summary>
                  <pre className="mt-2 bg-gray-100 p-2 rounded overflow-auto">
                    {JSON.stringify(testResult.details, null, 2)}
                  </pre>
                </details>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default TokenDebugger;
