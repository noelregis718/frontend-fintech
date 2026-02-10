import React, { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Loader2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { ReceiptService } from '../../services/api/receiptService';

const ReceiptSearch = ({ onSearchResults }) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearching, setIsSearching] = useState(false);

    // Check if the search query looks like a UUID (receipt ID)
    const isReceiptId = (query) => {
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        return uuidRegex.test(query.trim());
    };

    const handleSearch = useCallback(async () => {
        if (!searchQuery || searchQuery.trim().length < 2) {
            toast.error('Enter a receipt ID or vendor name (at least 2 characters)');
            return;
        }

        const query = searchQuery.trim();

        // If it looks like a receipt ID, open it directly
        if (isReceiptId(query)) {
            window.open(`/receipt/${encodeURIComponent(query)}`, '_blank');
            return;
        }

        // Otherwise, search by vendor name
        setIsSearching(true);
        try {
            const result = await ReceiptService.searchReceipts({
                vendorName: query,
                limit: 50
            });

            if (result.success && result.data && result.data.length > 0) {
                onSearchResults(result.data, result.message);
                toast.success(result.message || `Found ${result.data.length} receipts`);
            } else {
                onSearchResults([], result.message || 'No receipts found');
                toast.error(result.message || 'No receipts found matching your search');
            }
        } catch (error) {
            console.error('Search error:', error);
            onSearchResults([], 'Search failed');
            toast.error('Search failed. Please try again.');
        } finally {
            setIsSearching(false);
        }
    }, [searchQuery, onSearchResults]);

    const onKeyDown = (e) => {
        if (e.key === 'Enter') {
            handleSearch();
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -5 }}
            transition={{ duration: 0.3 }}
            className="bg-white rounded-[20px] border border-gray-100 shadow-xl p-6 hover:shadow-2xl transition-all duration-300"
        >
            <Card className="relative z-10 bg-transparent shadow-none border-0">
                <CardHeader className="p-0 mb-5">
                    <CardTitle className="text-slate-900 text-lg font-bold tracking-tight">
                        Search Receipts
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="flex gap-3 items-center">
                        <div className="relative flex-1 group">
                            <Input
                                placeholder="Enter receipt ID or vendor name"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={onKeyDown}
                                disabled={isSearching}
                                className="bg-slate-50 border-slate-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 rounded-md h-11 text-slate-900 font-medium transition-all"
                            />
                        </div>
                        <Button
                            onClick={handleSearch}
                            disabled={isSearching}
                            className="bg-white hover:bg-slate-50 text-slate-900 border border-slate-200 h-11 px-6 rounded-md font-bold text-[13px] tracking-tight transition-all shadow-lg hover:shadow-indigo-500/10 active:scale-95"
                        >
                            {isSearching ? (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : null}
                            Search
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
};

export default ReceiptSearch;
