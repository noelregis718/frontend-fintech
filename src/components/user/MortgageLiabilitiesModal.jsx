import React from 'react';
import { createPortal } from 'react-dom';
import { X, CreditCard } from 'lucide-react';

const MortgageLiabilitiesModal = ({
    isOpen,
    onClose,
    mortgageData,
    mortgageLoading,
    fetchMortgageData
}) => {
    if (!isOpen || typeof document === 'undefined') return null;

    return createPortal(
        <div className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60" onClick={onClose}>
            <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[80vh] overflow-hidden border border-gray-200" onClick={(e) => e.stopPropagation()}>
                {/* Modal Header */}
                <div className="bg-white border-b border-gray-200 p-6">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-bold text-gray-900">💳 Mortgage & Liabilities</h2>
                        <button
                            onClick={onClose}
                            className="text-gray-600 hover:bg-gray-100 rounded-md p-1 transition-colors"
                        >
                            <X className="w-6 h-6" />
                        </button>
                    </div>
                </div>

                {/* Modal Content */}
                <div className="p-6 max-h-[60vh] overflow-y-auto">
                    {!mortgageData && !mortgageLoading && (
                        <div className="text-center py-8">
                            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <CreditCard className="w-8 h-8 text-gray-700" />
                            </div>
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Load Mortgage Data</h3>
                            <p className="text-gray-600 mb-6">Click the button below to fetch your mortgage and liabilities information from connected accounts.</p>
                            <button
                                onClick={fetchMortgageData}
                                className="bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-300 px-6 py-2 rounded-lg transition-all font-medium"
                            >
                                Load Mortgage Data
                            </button>
                        </div>
                    )}

                    {mortgageLoading && (
                        <div className="text-center py-8">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
                            <p className="text-gray-600">Loading mortgage and liabilities data...</p>
                        </div>
                    )}

                    {mortgageData && (
                        <div className="space-y-6">
                            {mortgageData.available === false ? (
                                <div className="text-center py-8">
                                    <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <CreditCard className="w-8 h-8 text-yellow-600" />
                                    </div>
                                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Feature Coming Soon</h3>
                                    <p className="text-gray-600 mb-4">{mortgageData.message}</p>
                                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                        <p className="text-sm text-blue-800">
                                            <strong>Note:</strong> The mortgage and liabilities data feature is currently being developed.
                                            This will allow you to view your credit cards, mortgages, and student loans from your connected bank accounts.
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-4">
                                        <div className="flex items-center gap-2 mb-2">
                                            <CreditCard className="w-5 h-5 text-green-600" />
                                            <h4 className="font-semibold text-green-900">Mortgage & Liabilities Data</h4>
                                        </div>
                                        <p className="text-sm text-green-700">
                                            Successfully loaded from Plaid Item ID: <code className="bg-green-100 px-2 py-1 rounded text-xs">{mortgageData.plaidItemId}</code>
                                        </p>
                                    </div>

                                    {/* Display actual liabilities data */}
                                    <div className="space-y-4">
                                        {mortgageData.liabilities && Array.isArray(mortgageData.liabilities) && mortgageData.liabilities.length > 0 ? (
                                            mortgageData.liabilities.map((liability, index) => (
                                                <div key={index} className="bg-white border border-gray-200 rounded-xl p-4">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <h5 className="font-semibold text-gray-900">{liability.type || 'Liability'}</h5>
                                                        <span className="text-sm text-gray-500">{liability.account_id || 'N/A'}</span>
                                                    </div>
                                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                                        <div>
                                                            <span className="text-gray-600">Current Balance:</span>
                                                            <p className="font-semibold text-gray-900">
                                                                ${liability.balance?.current || liability.current_balance || '0.00'}
                                                            </p>
                                                        </div>
                                                        <div>
                                                            <span className="text-gray-600">Available Credit:</span>
                                                            <p className="font-semibold text-gray-900">
                                                                ${liability.balance?.available || liability.available_credit || 'N/A'}
                                                            </p>
                                                        </div>
                                                        {liability.apr && (
                                                            <div>
                                                                <span className="text-gray-600">APR:</span>
                                                                <p className="font-semibold text-gray-900">{liability.apr}%</p>
                                                            </div>
                                                        )}
                                                        {liability.minimum_payment && (
                                                            <div>
                                                                <span className="text-gray-600">Min Payment:</span>
                                                                <p className="font-semibold text-gray-900">${liability.minimum_payment}</p>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-center">
                                                <p className="text-yellow-800">No liabilities data found for this account.</p>
                                            </div>
                                        )}
                                    </div>

                                    {/* Raw data for debugging */}
                                    <details className="mt-4">
                                        <summary className="cursor-pointer text-sm text-gray-600 hover:text-gray-800">
                                            View Raw Data
                                        </summary>
                                        <pre className="bg-gray-100 rounded-lg p-4 text-xs overflow-x-auto mt-2">
                                            {JSON.stringify(mortgageData, null, 2)}
                                        </pre>
                                    </details>

                                    <div className="flex justify-end mt-4">
                                        <button
                                            onClick={fetchMortgageData}
                                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-all font-medium text-sm"
                                        >
                                            Refresh Data
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
};

export default MortgageLiabilitiesModal;
