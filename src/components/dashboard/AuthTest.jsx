import React, { useState } from 'react';
import { AuthService } from '../../services/api/authService';
import { ENV } from '../../config/environment';

export default function AuthTest() {
  const [email, setEmail] = useState('user@example.com');
  const [password, setPassword] = useState('password123');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const testLogin = async () => {
    setLoading(true);
    setResult(null);
    
    try {
      console.log('🔐 Testing login with:', { email, password });
      console.log('🌐 Environment:', {
        postmanMockUrl: ENV.postmanMockUrl,
        usePostmanMock: ENV.usePostmanMock,
        apiUrl: ENV.apiUrl
      });
      
      const response = await AuthService.login({ email, password });
      
      console.log('✅ Login successful:', response);
      setResult({
        success: true,
        data: response.data,
        status: response.status
      });
    } catch (error) {
      console.error('❌ Login failed:', error);
      setResult({
        success: false,
        error: error.message,
        status: error.response?.status,
        details: error.response?.data
      });
    } finally {
      setLoading(false);
    }
  };

  const testRegister = async () => {
    setLoading(true);
    setResult(null);
    
    try {
      console.log('📝 Testing registration with:', { email, password });
      
      const response = await AuthService.register({ 
        email, 
        password,
        full_name: 'Test User'
      });
      
      console.log('✅ Registration successful:', response);
      setResult({
        success: true,
        data: response.data,
        status: response.status
      });
    } catch (error) {
      console.error('❌ Registration failed:', error);
      setResult({
        success: false,
        error: error.message,
        status: error.response?.status,
        details: error.response?.data
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-lg">
      <h3 className="text-xl font-semibold mb-4">🔐 Authentication Test</h3>
      
      <div className="space-y-4">
        {/* Environment Info */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <h4 className="font-medium mb-2">Environment Configuration</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
            <div><strong>Postman Mock URL:</strong> {ENV.postmanMockUrl || 'Not configured'}</div>
            <div><strong>Using Postman Mock:</strong> {ENV.usePostmanMock ? 'Yes' : 'No'}</div>
            <div><strong>API URL:</strong> {ENV.apiUrl}</div>
            <div><strong>Node Env:</strong> {ENV.nodeEnv}</div>
          </div>
        </div>

        {/* Test Form */}
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="user@example.com"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="password123"
            />
          </div>

          <div className="flex space-x-3">
            <button
              onClick={testLogin}
              disabled={loading}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
            >
              {loading ? 'Testing...' : 'Test Login'}
            </button>
            
            <button
              onClick={testRegister}
              disabled={loading}
              className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
            >
              {loading ? 'Testing...' : 'Test Register'}
            </button>
          </div>
        </div>

        {/* Results */}
        {result && (
          <div className="mt-4">
            <h4 className="font-medium mb-2">
              {result.success ? '✅ Test Result' : '❌ Test Result'}
            </h4>
            
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm mb-3">
                <div><strong>Status:</strong> {result.status}</div>
                <div><strong>Success:</strong> {result.success ? 'Yes' : 'No'}</div>
              </div>
              
              {result.success ? (
                <div>
                  <div className="font-medium text-green-600 mb-2">Response Data:</div>
                  <pre className="bg-white p-2 rounded text-xs overflow-auto max-h-32">
                    {JSON.stringify(result.data, null, 2)}
                  </pre>
                </div>
              ) : (
                <div>
                  <div className="font-medium text-red-600 mb-2">Error Details:</div>
                  <div className="text-red-600 mb-2">{result.error}</div>
                  {result.details && (
                    <pre className="bg-white p-2 rounded text-xs overflow-auto max-h-32">
                      {JSON.stringify(result.details, null, 2)}
                    </pre>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Troubleshooting Tips */}
        <div className="bg-yellow-50 p-4 rounded-lg">
          <h4 className="font-medium text-yellow-800 mb-2">🔧 Troubleshooting Tips</h4>
          <ul className="text-sm text-yellow-700 space-y-1">
            <li>• Check browser console for detailed error logs</li>
            <li>• Verify your Postman Mock Server URL in .env.local</li>
            <li>• Ensure your mock server has the correct endpoints</li>
            <li>• Check for CORS errors in browser console</li>
            <li>• Verify the API response format matches expected structure</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
