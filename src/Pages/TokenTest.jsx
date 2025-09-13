import React from 'react';
import TokenDebugger from '../components/TokenDebugger';

const TokenTest = () => {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="container mx-auto py-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Token System Test</h1>
          <p className="text-gray-600">Test and debug the refresh token functionality</p>
        </div>
        <TokenDebugger />
      </div>
    </div>
  );
};

export default TokenTest;
