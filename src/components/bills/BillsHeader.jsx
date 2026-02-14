import React from 'react';
import { motion } from 'framer-motion';
import { Plus, Loader2 } from 'lucide-react';
import { Button } from '../ui/button';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../ui/select';

const BillsHeader = ({
    isScanning,
    onScanClick,
    onAddClick,
    onAutopayClick,
    filterStatus,
    setFilterStatus
}) => {
    return (
        <div className="space-y-4">
            {/* Page Header */}
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="mb-1 pb-0 border-b border-gray-300 -mx-6 px-6"
            >
                <div className="flex items-end justify-between gap-4 w-full pt-1">
                    <div className="flex flex-col">
                        <h1 className="text-[17.5px] font-bold text-gray-900 leading-tight">
                            Bills Manager
                        </h1>
                        <p className="text-gray-600 text-[13.5px] font-medium leading-tight pb-3">
                            Track your bills, manage payments, and never miss a due date.
                        </p>
                    </div>
                    <div className="flex gap-3 mb-3">
                        <Button
                            onClick={onScanClick}
                            disabled={isScanning}
                            variant="outline"
                            className="bg-white text-gray-800 border-gray-300 hover:bg-gray-50"
                        >
                            {isScanning ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Scanning...
                                </>
                            ) : (
                                'AI Bill Scan'
                            )}
                        </Button>
                        <Button
                            onClick={onAddClick}
                            variant="outline"
                            className="bg-white text-gray-800 border-gray-300 hover:bg-gray-50"
                        >
                            <Plus className="w-4 h-4 mr-2" />
                            Add Bill
                        </Button>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default BillsHeader;
