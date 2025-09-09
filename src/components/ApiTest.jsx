import React, { useState } from 'react';
import { AuthService } from '../services/api/authService';
import { ENV } from '../config/environment';
import toast from 'react-hot-toast';
import { setToken as persistToken, setRefreshToken } from '../services/storage/tokenStorage';
import tokenRefreshService from '../services/auth/tokenRefreshService';

export default function ApiTest() {
  const [testResults, setTestResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const testApiConnection = async () => {
    setLoading(true);
    setTestResults(null);

    try {
      // Test basic API connection
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'https://ankfin.com/api/'}`, {
        method: 'GET'
      });
      const data = await response.json();

      setTestResults({
        success: true,
        message: 'API Connection Successful',
        data: data
      });

      toast.success('API connection test successful!');
    } catch (error) {
      setTestResults({
        success: false,
        message: 'API Connection Failed',
        error: error.message
      });

      toast.error('API connection test failed!');
    } finally {
      setLoading(false);
    }
  };

  const testDirectApiCall = async () => {
    setLoading(true);
    setTestResults(null);

    try {
      // Test direct API call to auth endpoint
      const response = await fetch(`${ENV.apiUrl}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'testdemo@ankfin.com',
          password: 'Demo123!'
        })
      });

      const data = await response.json();

      setTestResults({
        success: response.ok,
        message: response.ok ? 'Direct API Call Successful' : 'Direct API Call Failed',
        data: data,
        status: response.status
      });

      if (response.ok) {
        toast.success('Direct API call successful!');
      } else {
        toast.error('Direct API call failed!');
      }
    } catch (error) {
      setTestResults({
        success: false,
        message: 'Direct API Call Failed',
        error: error.message
      });

      toast.error('Direct API call failed!');
    } finally {
      setLoading(false);
    }
  };

  const testLogin = async () => {
    setLoading(true);
    setTestResults(null);

    try {
      console.log('🔍 ApiTest - About to call AuthService.login');
      const response = await AuthService.login({
        email: 'testdemo@ankfin.com',
        password: 'Demo123!'
      });

      console.log('🔍 ApiTest - AuthService.login response:', response);

      setTestResults({
        success: true,
        message: 'Login Test Successful',
        data: response.data
      });

      toast.success('Login test successful!');
    } catch (error) {
      console.error('🔍 ApiTest - AuthService.login error:', error);
      setTestResults({
        success: false,
        message: 'Login Test Failed',
        error: error.response?.data?.message || error.message
      });

      toast.error('Login test failed!');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async () => {
    setLoading(true);
    setTestResults(null);

    try {
      const response = await AuthService.login({
        email: 'testdemo@ankfin.com',
        password: 'Demo123!'
      });

      // Store tokens and redirect to dashboard
      const payload = response?.data?.data || response?.data || {};
      const token = payload?.tokens?.access_token || payload?.access_token || payload?.token;
      const refreshToken = payload?.tokens?.refresh_token || payload?.refresh_token || null;
      const user = payload?.user || payload;

      if (token) {
        persistToken(token);
        if (refreshToken) setRefreshToken(refreshToken);
        tokenRefreshService.resetTimer();
        setTestResults({
          success: true,
          message: 'Quick Login Successful - Redirecting to Dashboard',
          data: { user: user, token: token.substring(0, 20) + '...' }
        });

        toast.success('Login successful! Redirecting...');

        // Redirect to dashboard after a short delay
        setTimeout(() => {
          window.location.href = '/app';
        }, 2000);
      } else {
        throw new Error('No token received from server');
      }
    } catch (error) {
      setTestResults({
        success: false,
        message: 'Quick Login Failed',
        error: error.response?.data?.message || error.message
      });

      toast.error('Quick login failed!');
    } finally {
      setLoading(false);
    }
  };

  const clearCache = () => {
    // Clear localStorage
    localStorage.clear();
    // Clear sessionStorage
    sessionStorage.clear();
    // Unregister service worker if it exists
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(registrations => {
        registrations.forEach(registration => {
          registration.unregister();
        });
      });
    }
    toast.success('Cache cleared! Please refresh the page.');
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-lg max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">API Connection Test</h2>

      {/* Debug Info */}
      <div className="mb-4 p-3 bg-gray-100 rounded-lg text-sm">
        <h3 className="font-semibold mb-2">Current Configuration:</h3>
        <p><strong>API URL:</strong> {ENV.apiUrl}</p>
        <p><strong>MSW Enabled:</strong> {process.env.REACT_APP_MSW || 'false'}</p>
        <p><strong>Environment:</strong> {process.env.NODE_ENV || 'development'}</p>
      </div>

      <div className="space-y-4">
        <div className="flex space-x-4 flex-wrap">
          <button
            onClick={testApiConnection}
            disabled={loading}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
          >
            {loading ? 'Testing...' : 'Test API Connection'}
          </button>

          <button
            onClick={testDirectApiCall}
            disabled={loading}
            className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600 disabled:opacity-50"
          >
            {loading ? 'Testing...' : 'Test Direct API Call'}
          </button>

          <button
            onClick={testLogin}
            disabled={loading}
            className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
          >
            {loading ? 'Testing...' : 'Test AuthService Login'}
          </button>

          <button
            onClick={clearCache}
            className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
          >
            Clear Cache & SW
          </button>

          <button
            onClick={quickLogin}
            disabled={loading}
            className="px-4 py-2 bg-yellow-500 text-white rounded hover:bg-yellow-600 disabled:opacity-50"
          >
            {loading ? 'Logging in...' : 'Quick Login & Go to Dashboard'}
          </button>
        </div>

        {testResults && (
          <div className={`p-4 rounded-lg ${testResults.success ? 'bg-green-100 border border-green-300' : 'bg-red-100 border border-red-300'
            }`}>
            <h3 className={`font-semibold ${testResults.success ? 'text-green-800' : 'text-red-800'
              }`}>
              {testResults.message}
            </h3>

            {testResults.data && (
              <pre className="mt-2 text-sm bg-gray-100 p-2 rounded overflow-auto">
                {JSON.stringify(testResults.data, null, 2)}
              </pre>
            )}

            {testResults.error && (
              <p className="mt-2 text-sm text-red-600">
                Error: {testResults.error}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
