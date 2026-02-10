import React from 'react';
import { createPortal } from 'react-dom';
import { ScrollArea } from '../ui/scroll-area';

const CreditPackages = ({
    isOpen,
    onClose,
    packages,
    onPurchase,
    purchasingPackageId,
    creditPackagesLoading,
    creditPackagesError
}) => {
    if (!isOpen) return null;

    return createPortal(
        <div
            className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
            onClick={onClose}
        >
            <div
                className="w-[95vw] max-w-md bg-white border border-gray-200 rounded-xl shadow-2xl max-h-[80vh] flex flex-col"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between p-4 border-b border-gray-200">
                    <div>
                        <h2 className="text-sm font-semibold text-gray-900">Clarity Credit Packages</h2>
                        <p className="text-xs text-gray-500">
                            Choose a package to purchase additional AI conversations.
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-1 rounded-full text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                    >
                        ✕
                    </button>
                </div>
                <div className="flex-1 min-h-0">
                    <ScrollArea className="h-[60vh] pr-2">
                        <div className="p-4 space-y-2">
                            {creditPackagesLoading && (
                                <p className="text-xs text-gray-500">Loading packages…</p>
                            )}
                            {!creditPackagesLoading && creditPackagesError && (
                                <p className="text-xs text-red-500">{creditPackagesError}</p>
                            )}
                            {!creditPackagesLoading &&
                                !creditPackagesError &&
                                packages &&
                                packages.map((pkg) => (
                                    <button
                                        key={pkg.id}
                                        type="button"
                                        onClick={() => onPurchase(pkg)}
                                        className={`w-full text-left px-3 py-2 rounded-md border text-xs bg-white shadow-sm flex flex-col cursor-pointer transition ${pkg.popular
                                            ? "border-indigo-300 bg-indigo-50/70"
                                            : "border-gray-200 hover:border-indigo-200 hover:bg-indigo-50/40"
                                            }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="font-semibold text-gray-800">{pkg.name}</span>
                                            {pkg.popular && (
                                                <span className="text-[10px] font-semibold text-indigo-700">
                                                    Popular
                                                </span>
                                            )}
                                        </div>
                                        <span className="text-gray-600">
                                            {pkg.credits} convos • ${pkg.priceUsd}
                                        </span>
                                        {purchasingPackageId === pkg.id && (
                                            <div className="mt-0.5">
                                                <span className="text-[10px] text-indigo-600">Processing...</span>
                                            </div>
                                        )}
                                    </button>
                                ))}
                        </div>
                    </ScrollArea>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default CreditPackages;
