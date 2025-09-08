import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { ReceiptService } from '../../services/api/receiptService';
import { AuthService } from '../../services/api/authService';
import { TransactionService } from '../../services/api/transactionService';
import { BillService } from '../../services/api/billService';
import { SavingsGoalService } from '../../services/api/savingsGoalService';
import { getToken, setToken } from '../../services/storage/tokenStorage';
import { ENV } from '../../config/environment';
import toast from 'react-hot-toast';

export default function PostmanTest() {
  const [results, setResults] = useState({});
  const [loading, setLoading] = useState(false);

  // Force login function
  const forceLogin = async () => {
    console.log('🔐 Force login initiated...');
    
    try {
      // First try to register a new user
      console.log('📝 Attempting to register new user...');
      try {
        const registerRes = await AuthService.register({
          full_name: 'Test User',
          email: 'test@example.com',
          password: 'password123'
        });
        console.log('✅ Registration response:', registerRes);
      } catch (registerError) {
        console.log('⚠️ Registration failed (user might already exist):', registerError?.response?.data?.message);
        console.log('⚠️ Registration error details:', registerError);
      }

      // Now try to login
      console.log('🔐 Attempting to login...');
      try {
        const loginRes = await AuthService.login({ 
          email: 'test@example.com', 
          password: 'password123' 
        });
        console.log('✅ Login response:', loginRes);
        console.log('✅ Login response data:', loginRes?.data);
        
        const payload = loginRes?.data?.data || loginRes?.data || {};
        console.log('✅ Login payload:', payload);
        
        const accessToken = payload?.tokens?.access_token || payload?.access_token;
        console.log('✅ Access token found:', accessToken ? 'Yes' : 'No');
        
        if (accessToken) {
          setToken(accessToken);
          console.log('✅ Force login successful, token stored');
          
          // Verify token was stored
          const storedToken = getToken();
          console.log('✅ Stored token verification:', storedToken ? 'Present' : 'Missing');
          
          return true;
        } else {
          console.error('❌ No token in login response');
          console.error('❌ Full login response:', loginRes);
          return false;
        }
      } catch (loginError) {
        console.error('❌ Force login failed:', loginError);
        console.error('❌ Login error response:', loginError?.response?.data);
        console.error('❌ Login error status:', loginError?.response?.status);
        return false;
      }
    } catch (error) {
      console.error('❌ Force login general error:', error);
      return false;
    }
  };

  // Direct login test function
  const testDirectLogin = async () => {
    console.log('🧪 Testing direct login to backend...');
    
    try {
      const response = await fetch(`${ENV.apiUrl}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'password123'
        })
      });
      
      console.log('🧪 Direct login response status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ Direct login successful:', data);
        return data;
      } else {
        const errorData = await response.json();
        console.error('❌ Direct login failed:', errorData);
        return null;
      }
    } catch (error) {
      console.error('❌ Direct login error:', error);
      return null;
    }
  };

  // Debug function to check current token state
  const debugTokenState = () => {
    const token = getToken();
    const refreshToken = localStorage.getItem('ankfin_refresh_token');
    
    console.log('🔍 Current Token State:');
    console.log('  - Access Token:', token ? 'Present' : 'Missing');
    console.log('  - Refresh Token:', refreshToken ? 'Present' : 'Missing');
    console.log('  - Token Value:', token);
    console.log('  - Token Length:', token ? token.length : 0);
    
    return token;
  };

  // Enhanced token verification
  const verifyToken = async (token) => {
    console.log('🔍 Verifying token:', token ? 'Present' : 'Missing');
    
    if (!token) {
      console.log('❌ No token to verify');
      return false;
    }
    
    try {
      console.log('🔍 Making verification request...');
      const response = await fetch(`${ENV.apiUrl}/users/profile`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      console.log('🔍 Verification response status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ Token verification successful:', data);
        return true;
      } else {
        const errorData = await response.json();
        console.log('❌ Token verification failed:', errorData);
        return false;
      }
    } catch (error) {
      console.error('❌ Token verification error:', error);
      return false;
    }
  };

  const testAllEndpoints = async () => {
    setLoading(true);
    const newResults = {};

    try {
      // Debug current token state
      console.log('🔍 === TOKEN STATE DEBUG ===');
      const currentToken = debugTokenState();
      console.log('🔍 === END TOKEN STATE DEBUG ===');

      // Test 0: Check backend connectivity (no auth required)
      try {
        console.log('🌐 Testing backend connectivity...');
        
        // Try multiple endpoints to test connectivity
        const baseUrl = ENV.apiUrl.replace(/\/$/, ''); // Remove trailing slash
        const endpoints = [
          `${baseUrl}/`,
          `${baseUrl}/health`,
          `${baseUrl}/status`,
          `${baseUrl}/ping`
        ];
        
        let connected = false;
        let responseData = null;
        let statusCode = null;
        
        for (const endpoint of endpoints) {
          try {
            console.log(`🔍 Trying endpoint: ${endpoint}`);
            const response = await fetch(endpoint, {
              method: 'GET',
              headers: {
                'Content-Type': 'application/json'
              }
            });
            
            statusCode = response.status;
            if (response.ok) {
              responseData = await response.json();
              console.log(`✅ Backend connectivity test successful via ${endpoint}:`, responseData);
              connected = true;
              break;
            } else {
              console.log(`⚠️ Endpoint ${endpoint} returned status: ${response.status}`);
            }
          } catch (error) {
            console.log(`❌ Endpoint ${endpoint} failed:`, error.message);
          }
        }
        
        if (connected) {
          newResults.connectivity = { 
            status: 'success', 
            message: 'Backend is reachable and responding',
            data: responseData
          };
        } else {
          newResults.connectivity = { 
            status: 'warning', 
            message: `Backend responded but no public endpoints found (last status: ${statusCode})`,
            statusCode: statusCode
          };
        }
      } catch (connectivityError) {
        console.error('❌ Backend connectivity test failed:', connectivityError);
        newResults.connectivity = { 
          status: 'error', 
          message: `Cannot reach backend: ${connectivityError.message}`
        };
      }

      // Test 0.5: Test direct login to backend
      console.log('🧪 Testing direct login...');
      const directLoginResult = await testDirectLogin();
      if (directLoginResult) {
        newResults.directLogin = { 
          status: 'success', 
          message: 'Direct login to backend successful',
          data: directLoginResult
        };
      } else {
        newResults.directLogin = { 
          status: 'error', 
          message: 'Direct login to backend failed'
        };
      }

      // Test 1: Force login and verify token
      console.log('🔐 Testing authentication...');
      
      if (!currentToken) {
        console.log('🔐 No token found, forcing login...');
        const loginSuccess = await forceLogin();
        if (loginSuccess) {
          newResults.login = { status: 'success', message: 'Force login successful' };
        } else {
          newResults.login = { status: 'error', message: 'Force login failed' };
          // If login fails, we can't test other endpoints
          setResults(newResults);
          setLoading(false);
          return;
        }
      } else {
        // Verify the token is still valid
        console.log('🔍 Verifying existing token...');
        const tokenValid = await verifyToken(currentToken);
        
        if (tokenValid) {
          newResults.login = { status: 'success', message: 'Token verified successfully' };
        } else {
          console.log('⚠️ Token verification failed, forcing new login...');
          const loginSuccess = await forceLogin();
          if (loginSuccess) {
            newResults.login = { status: 'success', message: 'Token refreshed via force login' };
          } else {
            newResults.login = { status: 'error', message: 'Token verification failed and force login failed' };
            setResults(newResults);
            setLoading(false);
            return;
          }
        }
      }

      // Get the current token after login
      const finalToken = getToken();
      console.log('🔐 Current token after login:', finalToken ? 'Present' : 'Missing');

      // Test 2: Test receipts endpoint
      try {
        console.log('📄 Testing receipts endpoint...');
        const receiptsRes = await ReceiptService.getReceipts();
        console.log('✅ Receipts response:', receiptsRes);
        newResults.receipts = { 
          status: 'success', 
          message: `Found ${receiptsRes?.data?.data?.length || 0} receipts`,
          data: receiptsRes?.data?.data || []
        };
      } catch (receiptsError) {
        console.error('❌ Receipts test failed:', receiptsError);
        newResults.receipts = { 
          status: 'error', 
          message: `Receipts failed: ${receiptsError?.response?.data?.message || receiptsError?.message}`,
          statusCode: receiptsError?.response?.status
        };
      }

      // Test 3: Test transactions endpoint
      try {
        console.log('💰 Testing transactions endpoint...');
        const transactionsRes = await TransactionService.getTransactions();
        console.log('✅ Transactions response:', transactionsRes);
        newResults.transactions = { 
          status: 'success', 
          message: `Found ${transactionsRes?.data?.data?.length || 0} transactions`,
          data: transactionsRes?.data?.data || []
        };
      } catch (transactionsError) {
        console.error('❌ Transactions test failed:', transactionsError);
        newResults.transactions = { 
          status: 'error', 
          message: `Transactions failed: ${transactionsError?.response?.data?.message || transactionsError?.message}`,
          statusCode: transactionsError?.response?.status
        };
      }

      // Test 4: Test bills endpoint
      try {
        console.log('📋 Testing bills endpoint...');
        const billsRes = await BillService.getBills();
        console.log('✅ Bills response:', billsRes);
        newResults.bills = { 
          status: 'success', 
          message: `Found ${billsRes?.data?.data?.length || 0} bills`,
          data: billsRes?.data?.data || []
        };
      } catch (billsError) {
        console.error('❌ Bills test failed:', billsError);
        newResults.bills = { 
          status: 'error', 
          message: `Bills failed: ${billsError?.response?.data?.message || billsError?.message}`,
          statusCode: billsError?.response?.status
        };
      }

      // Test 5: Test savings goals endpoint
      try {
        console.log('🎯 Testing savings goals endpoint...');
        const goalsRes = await SavingsGoalService.getGoals();
        console.log('✅ Savings goals response:', goalsRes);
        newResults.goals = { 
          status: 'success', 
          message: `Found ${goalsRes?.data?.data?.length || 0} savings goals`,
          data: goalsRes?.data?.data || []
        };
      } catch (goalsError) {
        console.error('❌ Savings goals test failed:', goalsError);
        newResults.goals = { 
          status: 'error', 
          message: `Savings goals failed: ${goalsError?.response?.data?.message || goalsError?.message}`,
          statusCode: goalsError?.response?.status
        };
      }

    } catch (error) {
      console.error('❌ Test failed:', error);
      newResults.general = { status: 'error', message: error.message };
    }

    setResults(newResults);
    setLoading(false);
  };

  return (
    <Card className="col-span-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          🔧 Real Backend API Test
          <Badge variant={loading ? "secondary" : "outline"}>
            {loading ? "Testing..." : "Ready"}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-4 gap-4">
          <Button 
            onClick={testAllEndpoints} 
            disabled={loading}
            className="w-full"
          >
            {loading ? "Testing All Endpoints..." : "Test All Backend Endpoints"}
          </Button>
          
          <Button 
            onClick={forceLogin} 
            disabled={loading}
            variant="outline"
            className="w-full"
          >
            {loading ? "Logging In..." : "Force Login"}
          </Button>
          
          <Button 
            onClick={testDirectLogin} 
            disabled={loading}
            variant="outline"
            className="w-full"
          >
            {loading ? "Testing..." : "Test Direct Login"}
          </Button>
          
          <Button 
            onClick={() => {
              debugTokenState();
              alert('Check console for token state details');
            }} 
            disabled={loading}
            variant="outline"
            className="w-full"
          >
            Check Token State
          </Button>
        </div>

        {Object.keys(results).length > 0 && (
          <div className="space-y-3">
            <h4 className="font-semibold">Live Backend Test Results:</h4>
            {Object.entries(results).map(([key, result]) => (
              <div key={key} className="p-3 rounded-lg border">
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant={result.status === 'success' ? 'default' : result.status === 'warning' ? 'secondary' : 'destructive'}>
                    {result.status === 'success' ? '✅' : result.status === 'warning' ? '⚠️' : '❌'} {key}
                  </Badge>
                </div>
                <p className="text-sm">{result.message}</p>
                {result.statusCode && (
                  <p className="text-xs text-gray-500">Status: {result.statusCode}</p>
                )}
                {result.data && Array.isArray(result.data) && (
                  <p className="text-xs text-gray-500">
                    Data: {result.data.length} items
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
