import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, CheckCircle, XCircle, TrendingUp, DollarSign, Calendar, Target } from 'lucide-react';
import { Button } from '../ui/button';

/**
 * ConfirmationPrompt Component
 * 
 * Displays a confirmation modal for write operations in the chat.
 * Follows existing UI patterns from BillsPage and other confirmation flows.
 * 
 * @param {Object} operation - The pending operation from metadata
 * @param {Function} onConfirm - Callback when user confirms
 * @param {Function} onCancel - Callback when user cancels
 * @param {boolean} isExecuting - Whether the operation is currently executing
 */
const ConfirmationPrompt = ({ operation, onConfirm, onCancel, isExecuting = false }) => {
    if (!operation) return null;

    const { toolName, toolArgs } = operation;

    // Determine the icon and color based on operation type
    const getOperationStyle = () => {
        switch (toolName) {
            case 'createSavingsGoal':
                return {
                    icon: Target,
                    color: 'green',
                    bgColor: 'bg-green-50',
                    borderColor: 'border-green-200',
                    iconColor: 'text-green-600',
                    buttonColor: 'bg-green-600 hover:bg-green-700'
                };
            case 'updateSavingsGoal':
                return {
                    icon: TrendingUp,
                    color: 'blue',
                    bgColor: 'bg-blue-50',
                    borderColor: 'border-blue-200',
                    iconColor: 'text-blue-600',
                    buttonColor: 'bg-blue-600 hover:bg-blue-700'
                };
            case 'deleteSavingsGoal':
                return {
                    icon: AlertTriangle,
                    color: 'red',
                    bgColor: 'bg-red-50',
                    borderColor: 'border-red-200',
                    iconColor: 'text-red-600',
                    buttonColor: 'bg-red-600 hover:bg-red-700'
                };
            case 'contributeToGoal':
                return {
                    icon: DollarSign,
                    color: 'green',
                    bgColor: 'bg-green-50',
                    borderColor: 'border-green-200',
                    iconColor: 'text-green-600',
                    buttonColor: 'bg-green-600 hover:bg-green-700'
                };
            case 'toggleGoalStatus':
                return {
                    icon: CheckCircle,
                    color: 'purple',
                    bgColor: 'bg-purple-50',
                    borderColor: 'border-purple-200',
                    iconColor: 'text-purple-600',
                    buttonColor: 'bg-purple-600 hover:bg-purple-700'
                };
            default:
                return {
                    icon: AlertTriangle,
                    color: 'yellow',
                    bgColor: 'bg-yellow-50',
                    borderColor: 'border-yellow-200',
                    iconColor: 'text-yellow-600',
                    buttonColor: 'bg-yellow-600 hover:bg-yellow-700'
                };
        }
    };

    const style = getOperationStyle();
    const Icon = style.icon;

    // Render operation-specific details
    const renderOperationDetails = () => {
        switch (toolName) {
            case 'createSavingsGoal':
                return (
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">Goal Name:</span>
                            <span className="font-semibold text-gray-900">{toolArgs.title}</span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">Target Amount:</span>
                            <span className="font-semibold text-gray-900">${toolArgs.targetAmount?.toLocaleString()}</span>
                        </div>
                        {toolArgs.targetDate && (
                            <div className="flex items-center justify-between">
                                <span className="text-sm text-gray-600">Target Date:</span>
                                <span className="font-semibold text-gray-900">
                                    {new Date(toolArgs.targetDate).toLocaleDateString()}
                                </span>
                            </div>
                        )}
                        {toolArgs.monthlyContribution > 0 && (
                            <div className="flex items-center justify-between">
                                <span className="text-sm text-gray-600">Monthly Contribution:</span>
                                <span className="font-semibold text-gray-900">${toolArgs.monthlyContribution?.toLocaleString()}</span>
                            </div>
                        )}
                    </div>
                );

            case 'updateSavingsGoal':
                return (
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">Goal:</span>
                            <span className="font-semibold text-gray-900">{toolArgs.goalName}</span>
                        </div>
                        {toolArgs.targetAmount && (
                            <div className="flex items-center justify-between">
                                <span className="text-sm text-gray-600">New Target:</span>
                                <span className="font-semibold text-gray-900">${toolArgs.targetAmount?.toLocaleString()}</span>
                            </div>
                        )}
                        {toolArgs.targetDate && (
                            <div className="flex items-center justify-between">
                                <span className="text-sm text-gray-600">New Date:</span>
                                <span className="font-semibold text-gray-900">
                                    {new Date(toolArgs.targetDate).toLocaleDateString()}
                                </span>
                            </div>
                        )}
                    </div>
                );

            case 'deleteSavingsGoal':
                return (
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">Goal Name:</span>
                            <span className="font-semibold text-gray-900">{toolArgs.goalName}</span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">Current Progress:</span>
                            <span className="font-semibold text-gray-900">
                                ${toolArgs.currentAmount?.toLocaleString()} / ${toolArgs.targetAmount?.toLocaleString()}
                            </span>
                        </div>
                        <div className="mt-3 p-3 bg-red-100 border border-red-200 rounded-lg">
                            <p className="text-xs text-red-800 font-medium">
                                ⚠️ This action cannot be undone. Your progress data will be permanently deleted.
                            </p>
                        </div>
                    </div>
                );

            case 'contributeToGoal':
                const newTotal = toolArgs.currentAmount + toolArgs.amount;
                const percentComplete = ((newTotal / toolArgs.targetAmount) * 100).toFixed(1);
                return (
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">Goal:</span>
                            <span className="font-semibold text-gray-900">{toolArgs.goalName}</span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">Contribution Amount:</span>
                            <span className="font-semibold text-green-600 text-lg">+${toolArgs.amount?.toLocaleString()}</span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">Current Progress:</span>
                            <span className="text-sm text-gray-700">
                                ${toolArgs.currentAmount?.toLocaleString()} / ${toolArgs.targetAmount?.toLocaleString()}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">New Total:</span>
                            <span className="font-semibold text-gray-900">
                                ${newTotal?.toLocaleString()} ({percentComplete}%)
                            </span>
                        </div>
                        <div className="mt-2">
                            <div className="w-full bg-gray-200 rounded-full h-2">
                                <div
                                    className="bg-green-600 h-2 rounded-full transition-all duration-300"
                                    style={{ width: `${Math.min(percentComplete, 100)}%` }}
                                />
                            </div>
                        </div>
                    </div>
                );

            case 'toggleGoalStatus':
                const actionLabels = {
                    activate: 'Activate',
                    deactivate: 'Pause',
                    lock: 'Lock',
                    unlock: 'Unlock'
                };
                return (
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">Goal:</span>
                            <span className="font-semibold text-gray-900">{toolArgs.goalName}</span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">Action:</span>
                            <span className="font-semibold text-gray-900">{actionLabels[toolArgs.action] || toolArgs.action}</span>
                        </div>
                        {toolArgs.currentStatus && (
                            <div className="flex items-center justify-between">
                                <span className="text-sm text-gray-600">Current Status:</span>
                                <span className="text-sm text-gray-700">{toolArgs.currentStatus}</span>
                            </div>
                        )}
                    </div>
                );

            default:
                return (
                    <div className="text-sm text-gray-700">
                        <pre className="whitespace-pre-wrap text-xs bg-gray-50 p-2 rounded">
                            {JSON.stringify(toolArgs, null, 2)}
                        </pre>
                    </div>
                );
        }
    };

    const getActionLabel = () => {
        switch (toolName) {
            case 'createSavingsGoal':
                return 'Create Goal';
            case 'updateSavingsGoal':
                return 'Update Goal';
            case 'deleteSavingsGoal':
                return 'Delete Goal';
            case 'contributeToGoal':
                return 'Add Contribution';
            case 'toggleGoalStatus':
                return 'Update Status';
            default:
                return 'Confirm';
        }
    };

    return createPortal(
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
                onClick={onCancel}
            >
                <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                    className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden"
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* Header */}
                    <div className={`${style.bgColor} ${style.borderColor} border-b px-6 py-4`}>
                        <div className="flex items-start gap-3">
                            <div className={`${style.iconColor} flex-shrink-0 mt-0.5`}>
                                <Icon className="w-6 h-6" />
                            </div>
                            <div className="flex-1">
                                <h3 className="text-lg font-semibold text-gray-900">
                                    Confirm Action
                                </h3>
                                <p className="text-sm text-gray-600 mt-1">
                                    Please review the details and confirm to proceed
                                </p>
                            </div>
                            <button
                                onClick={onCancel}
                                className="text-gray-400 hover:text-gray-600 transition-colors"
                                disabled={isExecuting}
                            >
                                <XCircle className="w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="px-6 py-5">
                        {renderOperationDetails()}
                    </div>

                    {/* Actions */}
                    <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex gap-3 justify-end">
                        <Button
                            variant="outline"
                            onClick={onCancel}
                            disabled={isExecuting}
                            className="min-w-[100px]"
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={() => onConfirm(operation)}
                            disabled={isExecuting}
                            className={`${style.buttonColor} text-white min-w-[120px] disabled:opacity-50 disabled:cursor-not-allowed`}
                        >
                            {isExecuting ? (
                                <div className="flex items-center gap-2">
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    <span>Processing...</span>
                                </div>
                            ) : (
                                <div className="flex items-center gap-2">
                                    <CheckCircle className="w-4 h-4" />
                                    <span>{getActionLabel()}</span>
                                </div>
                            )}
                        </Button>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>,
        document.body
    );
};

export default ConfirmationPrompt;
