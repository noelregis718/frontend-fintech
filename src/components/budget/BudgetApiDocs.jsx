import React from 'react';

const BudgetApiDocs = ({ userId }) => {
  const sampleResponse = {
    success: true,
    data: {
      id: "3f38b4b4-db11-4a69-beb1-9203e264f225",
      userId: userId || "f7bae0ef-9437-4d56-a199-d5cfe1ce1a0c",
      totalAmount: "3500",
      period: "monthly",
      startDate: "2025-11-01T00:00:00.000Z",
      endDate: "2025-11-30T00:00:00.000Z",
      isActive: true,
      autoRollover: false,
      notes: null,
      createdAt: "2025-11-05T06:10:25.686Z",
      updatedAt: "2025-11-05T06:10:25.686Z",
      categories: []
    }
  };

  return (
    <div className="mb-4">
      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
          <div className="font-semibold text-gray-900">Budget API Endpoints</div>
          <span className="text-xs text-gray-500">read-only preview</span>
        </div>
        <div className="p-4 space-y-4">
          <div className="rounded-lg border border-gray-200">
            <div className="px-3 py-2 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
              <div className="text-sm">
                <span className="inline-flex items-center px-2 py-0.5 rounded bg-green-100 text-green-800 font-medium mr-2">GET</span>
                <span className="font-mono text-gray-900">/api/budgets/{'{userId}'}</span>
              </div>
              <div className="text-xs text-gray-500">Get user's current budget</div>
            </div>
            <div className="p-3 text-sm text-gray-700">
              <div className="mb-2"><span className="font-semibold">Path params</span>: <span className="font-mono">userId</span> (string)</div>
              <div className="mb-2 font-semibold">Sample response</div>
              <pre className="bg-gray-900 text-gray-100 text-xs rounded-lg p-3 overflow-auto max-h-64">
{JSON.stringify(sampleResponse, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BudgetApiDocs;


