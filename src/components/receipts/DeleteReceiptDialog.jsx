import React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../ui/dialog';
import { Button } from '../ui/button';
import { Loader2 } from 'lucide-react';
import { format } from 'date-fns';

const DeleteReceiptDialog = ({
    open,
    onOpenChange,
    receipt,
    isDeleting,
    onConfirm,
    onCancel
}) => {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md bg-white rounded-lg shadow-2xl border-0 p-0 overflow-hidden" showCloseButton={true}>
                <div className="bg-gradient-to-br from-red-50 to-red-100/50 px-6 pt-8 pb-6">
                    <div className="flex flex-col items-center text-center">
                        <DialogTitle className="text-2xl font-bold text-gray-900 mb-2">Delete Receipt?</DialogTitle>
                        <DialogDescription className="text-gray-600 text-base">This action cannot be undone</DialogDescription>
                    </div>
                </div>

                <div className="px-6 py-6 bg-white">
                    <p className="text-gray-700 text-center mb-6">
                        Are you sure you want to delete this receipt? All associated data will be permanently removed.
                    </p>

                    {receipt && (
                        <div className="bg-gradient-to-br from-gray-50 to-white border border-gray-200 rounded-xl p-5 mb-6 shadow-sm">
                            <div className="flex items-start gap-4">
                                <div className="flex-1 min-w-0">
                                    <h4 className="text-lg font-semibold text-gray-900 mb-2 truncate">
                                        {receipt.vendorName || 'Unknown Vendor'}
                                    </h4>
                                    <div className="space-y-1.5">
                                        {receipt.amount != null && (
                                            <div className="flex items-center gap-2">
                                                <span className="text-base font-semibold text-gray-900">
                                                    {receipt.currency || 'USD'} {typeof receipt.amount === 'number' ? receipt.amount.toFixed(2) : receipt.amount}
                                                </span>
                                            </div>
                                        )}
                                        {receipt.date && (
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm text-gray-600">
                                                    {(() => {
                                                        const d = new Date(receipt.date);
                                                        return isNaN(d.getTime()) ? 'Unknown date' : format(d, 'MMM d, yyyy');
                                                    })()}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className="px-6 pb-6 pt-4 bg-gray-50/50 border-t border-gray-100">
                    <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
                        <Button
                            variant="outline"
                            onClick={onCancel}
                            disabled={isDeleting}
                            className="bg-white text-gray-700 border-gray-300"
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={onConfirm}
                            disabled={isDeleting}
                            className="bg-gradient-to-r from-red-600 to-red-700 text-white"
                        >
                            {isDeleting ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Deleting...
                                </>
                            ) : (
                                'Delete Receipt'
                            )}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default DeleteReceiptDialog;
