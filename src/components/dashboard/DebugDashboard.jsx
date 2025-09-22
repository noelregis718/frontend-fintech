import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";

export default function DebugDashboard() {
  const [results, setResults] = useState({});
  const [loading, setLoading] = useState(false);

  const testEndpoint = async (name, url) => {
    setLoading(true);
    try {
      console.log(`Testing ${name}...`);
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer mock_access_token_123456'
        }
      });
      
      const data = await response.json();
      console.log(`${name} response:`, data);
      
      setResults(prev => ({
        ...prev,
        [name]: { success: true, status: response.status, data }
      }));
    } catch (error) {
      console.error(`${name} error:`, error);
      setResults(prev => ({
        ...prev,
        [name]: { success: false, error: error.message }
      }));
    } finally {
      setLoading(false);
    }
  };

  const testAll = () => {
    const baseUrl = 'https://19f82e2b-ce7e-403c-a676-69fc4049de80.mock.pstmn.io';
    
    testEndpoint('User Profile', `${baseUrl}/api/users/profile`);
    testEndpoint('Transactions', `${baseUrl}/api/transactions?limit=10`);
    testEndpoint('Savings Goals', `${baseUrl}/api/savings-goals?is_active=true&limit=5`);
    testEndpoint('Bills', `${baseUrl}/api/bills?status=upcoming&limit=5`);
    testEndpoint('Cash Flow', `${baseUrl}/api/cash-flow/forecast?period=monthly`);
  };

  return (
    <Card className="border-2 border-red-500">
      <CardHeader>
        <CardTitle className="text-red-600">🔧 Debug Dashboard</CardTitle>
      </CardHeader>
      <CardContent>
        <Button onClick={testAll} disabled={loading} className="mb-4">
          {loading ? 'Testing...' : 'Test All Endpoints'}
        </Button>
        
        <div className="space-y-2">
          {Object.entries(results).map(([name, result]) => (
            <div key={name} className={`p-2 rounded ${result.success ? 'bg-green-100' : 'bg-red-100'}`}>
              <strong>{name}:</strong> {result.success ? `✅ ${result.status}` : `❌ ${result.error}`}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
