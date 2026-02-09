import React from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { Button } from '../ui/button';

const MemorizationSettingsSection = ({
    memoryEnabled,
    memoryLoading,
    handleToggleMemory,
    handleClearMemory,
    isClearingMemory
}) => {
    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Memorization Settings</h2>
            </div>

            <div className="bg-slate-50 rounded-xl border border-slate-200 p-6 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                <div className="flex items-center justify-between">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <h3 className="text-lg font-semibold text-gray-900">Personalized Memorization</h3>
                            {memoryLoading && <Loader2 className="w-4 h-4 animate-spin text-purple-600" />}
                        </div>
                        <p className="text-gray-500 max-w-md">
                            Allow the AI assistant to remember your preferences and conversation patterns to provide personalized assistance.
                            Disabling this will clear existing memories.
                        </p>
                    </div>

                    <button
                        onClick={handleToggleMemory}
                        disabled={memoryLoading}
                        className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 ${memoryEnabled ? 'bg-purple-600' : 'bg-gray-200'
                            }`}
                    >
                        <span
                            className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${memoryEnabled ? 'translate-x-6' : 'translate-x-1'
                                }`}
                        />
                    </button>
                </div>

                <div className="mt-6 pt-6 border-t border-gray-100 flex items-center justify-between">
                    <div>
                        <h4 className="text-sm font-medium text-gray-900">Clear Data</h4>
                        <p className="text-sm text-gray-500">Permanently delete all learned preferences and conversation history.</p>
                    </div>
                    <Button
                        variant="destructive"
                        size="sm"
                        onClick={handleClearMemory}
                        disabled={isClearingMemory}
                    >
                        {isClearingMemory ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Trash2 className="w-4 h-4 mr-2" />}
                        Clear Data
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default MemorizationSettingsSection;
