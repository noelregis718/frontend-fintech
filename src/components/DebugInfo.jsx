import React, { useState } from 'react';
import { ENV } from '../config/environment';
import { API_CONFIG } from '../config/api';

export default function DebugInfo() {
  const [testResult, setTestResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const testDirectFetch = async () => {
    setLoading(true);
    setTestResult(null);
    
    try {
      console.log('🔍 Testing direct fetch to backend...');
      const response = await fetch('http://3.83.201.164:3003/api/auth/login', {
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
      
      setTestResult({
        success: response.ok,
        status: response.status,
        data: data
      });
      
      console.log('🔍 Direct fetch result:', { success: response.ok, status: response.status, data });
    } catch (error) {
      setTestResult({
        success: false,
        error: error.message
      });
      console.error('🔍 Direct fetch error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 bg-gray-100 rounded-lg">
      <h3 className="text-lg font-semibold mb-4">Debug Information</h3>
      
      <div className="mb-4">
        <h4 className="font-medium mb-2">Current Configuration:</h4>
        <div className="text-sm space-y-1">
          <p><strong>NODE_ENV:</strong> {process.env.NODE_ENV}</p>
          <p><strong>REACT_APP_MSW:</strong> {process.env.REACT_APP_MSW}</p>
          <p><strong>REACT_APP_API_URL:</strong> {process.env.REACT_APP_API_URL}</p>
          <p><strong>ENV.useMsw:</strong> {ENV.useMsw ? 'true' : 'false'}</p>
          <p><strong>ENV.apiUrl:</strong> {ENV.apiUrl}</p>
          <p><strong>API_CONFIG.baseURL:</strong> {API_CONFIG.baseURL}</p>
        </div>
      </div>
      
      <div className="mb-4">
        <button
          onClick={testDirectFetch}
          disabled={loading}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
        >
          {loading ? 'Testing...' : 'Test Direct Fetch to Backend'}
        </button>
      </div>
      
      {testResult && (
        <div className={`p-3 rounded ${
          testResult.success ? 'bg-green-100 border border-green-300' : 'bg-red-100 border border-red-300'
        }`}>
          <h4 className="font-medium">Test Result:</h4>
          <p><strong>Success:</strong> {testResult.success ? 'Yes' : 'No'}</p>
          {testResult.status && <p><strong>Status:</strong> {testResult.status}</p>}
          {testResult.error && <p><strong>Error:</strong> {testResult.error}</p>}
          {testResult.data && (
            <pre className="mt-2 text-xs bg-white p-2 rounded overflow-auto max-h-32">
              {JSON.stringify(testResult.data, null, 2)}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
