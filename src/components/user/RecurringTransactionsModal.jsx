import React from 'react';
import { createPortal } from 'react-dom';
import { X, Clock } from 'lucide-react';

const RecurringTransactionsModal = ({
    isOpen,
    onClose,
    recurringData,
    recurringLoading,
    fetchRecurringData
}) => {
    if (!isOpen || typeof document === 'undefined') return null;

    return createPortal(
        <div className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60" onClick={onClose}>
            <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[80vh] overflow-hidden border border-gray-200" onClick={(e) => e.stopPropagation()}>
                {/* Modal Header */}
                <div className="bg-white border-b border-gray-200 p-6">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-bold text-gray-900">♻ Recurring Transactions</h2>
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
                    {!recurringData && !recurringLoading && (
                        <div className="text-center py-8">
                            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Clock className="w-8 h-8 text-gray-700" />
                            </div>
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Load Recurring Transactions</h3>
                            <p className="text-gray-600 mb-6">Click the button below to fetch your recurring transaction streams (bills/subscriptions) from connected accounts.</p>
                            <button
                                onClick={fetchRecurringData}
                                className="bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-300 px-6 py-2 rounded-lg transition-all font-medium"
                            >
                                Load Recurring Data
                            </button>
                        </div>
                    )}

                    {recurringLoading && (
                        <div className="text-center py-8">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
                            <p className="text-gray-600">Loading recurring transactions data...</p>
                        </div>
                    )}

                    {recurringData && (
                        <div className="space-y-6">
                            {recurringData.available === false ? (
                                <div className="text-center py-8">
                                    <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <Clock className="w-8 h-8 text-yellow-600" />
                                    </div>
                                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Feature Coming Soon</h3>
                                    <p className="text-gray-600 mb-4">{recurringData.message}</p>
                                    {recurringData.description && (
                                        <p className="text-gray-500 text-sm mb-4">{recurringData.description}</p>
                                    )}
                                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                        <p className="text-sm text-blue-800">
                                            <strong>Note:</strong> The recurring transactions feature is currently being developed.
                                            This will allow you to view your recurring bills, subscriptions, and salary payments from your connected bank accounts.
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-4">
                                        <div className="flex items-center gap-2 mb-2">
                                            <Clock className="w-5 h-5 text-green-600" />
                                            <h4 className="font-semibold text-green-900">Recurring Transactions Data</h4>
                                        </div>
                                        <p className="text-sm text-green-700">
                                            Successfully loaded from Plaid Item ID: <code className="bg-green-100 px-2 py-1 rounded text-xs">{recurringData.plaidItemId}</code>
                                        </p>
                                    </div>

                                    {/* Display actual recurring transactions data */}
                                    <div className="space-y-4">
                                        {/* Inflow streams (salary, income) */}
                                        {recurringData.inflow_streams && Array.isArray(recurringData.inflow_streams) && recurringData.inflow_streams.length > 0 && (
                                            <div>
                                                <h5 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                                                    <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                                                    Income Streams
                                                </h5>
                                                <div className="space-y-3">
                                                    {recurringData.inflow_streams.map((stream, index) => (
                                                        <div key={index} className="bg-white border border-gray-200 rounded-xl p-4">
                                                            <div className="flex items-center justify-between mb-2">
                                                                <h6 className="font-medium text-gray-900">{stream.description || 'Income Stream'}</h6>
                                                                <span className="text-sm text-green-600 font-semibold">
                                                                    ${stream.average_amount || stream.amount || '0.00'}
                                                                </span>
                                                            </div>
                                                            <div className="grid grid-cols-2 gap-4 text-sm">
                                                                <div>
                                                                    <span className="text-gray-600">Frequency:</span>
                                                                    <p className="font-medium text-gray-900">{stream.frequency || 'Unknown'}</p>
                                                                </div>
                                                                <div>
                                                                    <span className="text-gray-600">Account:</span>
                                                                    <p className="font-medium text-gray-900">{stream.account_id || 'N/A'}</p>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Outflow streams (bills, subscriptions) */}
                                        {recurringData.outflow_streams && Array.isArray(recurringData.outflow_streams) && recurringData.outflow_streams.length > 0 && (
                                            <div>
                                                <h5 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                                                    <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                                                    Recurring Bills & Subscriptions
                                                </h5>
                                                <div className="space-y-3">
                                                    {recurringData.outflow_streams.map((stream, index) => (
                                                        <div key={index} className="bg-white border border-gray-200 rounded-xl p-4">
                                                            <div className="flex items-center justify-between mb-2">
                                                                <h6 className="font-medium text-gray-900">{stream.description || 'Recurring Bill'}</h6>
                                                                <span className="text-sm text-red-600 font-semibold">
                                                                    -${stream.average_amount || stream.amount || '0.00'}
                                                                </span>
                                                            </div>
                                                            <div className="grid grid-cols-2 gap-4 text-sm">
                                                                <div>
                                                                    <span className="text-gray-600">Frequency:</span>
                                                                    <p className="font-medium text-gray-900">{stream.frequency || 'Unknown'}</p>
                                                                </div>
                                                                <div>
                                                                    <span className="text-gray-600">Account:</span>
                                                                    <p className="font-medium text-gray-900">{stream.account_id || 'N/A'}</p>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* If no streams found */}
                                        {(!recurringData.inflow_streams || recurringData.inflow_streams.length === 0) &&
                                            (!recurringData.outflow_streams || recurringData.outflow_streams.length === 0) && (
                                                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-center">
                                                    <p className="text-yellow-800">No recurring transactions found for this account.</p>
                                                </div>
                                            )}
                                    </div>

                                    {/* Raw data for debugging */}
                                    <details className="mt-4">
                                        <summary className="cursor-pointer text-sm text-gray-600 hover:text-gray-800">
                                            View Raw Data
                                        </summary>
                                        <pre className="bg-gray-100 rounded-lg p-4 text-xs overflow-x-auto mt-2">
                                            {JSON.stringify(recurringData, null, 2)}
                                        </pre>
                                    </details>

                                    <div className="flex justify-end mt-4">
                                        <button
                                            onClick={fetchRecurringData}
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

export default RecurringTransactionsModal;
