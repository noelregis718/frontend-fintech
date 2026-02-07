import React, { useState } from 'react';
import { PlaidService } from '../../services/api/plaidService';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { Search, Loader2, CheckCircle, XCircle, Building2, CreditCard, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * InstitutionSearchModal Component - Modal for searching Plaid institutions
 * Allows users to search for financial institutions and view their details
 */
export default function InstitutionSearchModal({ isOpen, onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSearch = async () => {
    if (!query.trim()) {
      setError('Please enter a bank or institution name');
      return;
    }

    setLoading(true);
    setError(null);
    setResults(null);

    try {
      console.log('🔍 Searching institutions for:', query);

      const response = await PlaidService.searchInstitutions(query.trim());

      if (response.success) {
        setResults(response.data);
        console.log('✅ Institution search successful:', response.data);
      } else {
        setError(response.error || 'Search failed');
        console.error('❌ Institution search failed:', response.error);
      }
    } catch (err) {
      setError(err.message || 'An error occurred during search');
      console.error('❌ Institution search error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const handleClose = () => {
    setQuery('');
    setResults(null);
    setError(null);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl max-h-[70vh] overflow-hidden flex flex-col" showCloseButton={false}>
        <DialogHeader className="px-4 pt-3 pb-3">
          <DialogTitle className="flex items-center justify-between text-lg">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-600" />
              Search Financial Institutions
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClose}
              className="h-7 w-7 hover:bg-gray-100 -mr-1"
            >
              <X className="w-3 h-3" />
            </Button>
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-4 py-4 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100 hover:scrollbar-thumb-gray-400">
          <div className="space-y-4">
            {/* Search Form */}
            <div className="flex gap-3">
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Enter bank name (e.g., Chase, Bank of America, Chime)"
                className="flex-1 border-gray-200"
                disabled={loading}
              />
              <Button
                onClick={handleSearch}
                disabled={loading || !query.trim()}
                className="px-6 min-w-[100px]"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Searching
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4 mr-2" />
                    Search
                  </>
                )}
              </Button>
            </div>

            {/* Error Display */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-50 border border-red-200 rounded-lg p-4"
              >
                <div className="flex items-center gap-2">
                  <XCircle className="w-5 h-5 text-red-600" />
                  <span className="text-red-800 font-medium">Error</span>
                </div>
                <p className="text-red-700 mt-1">{error}</p>
              </motion.div>
            )}

            {/* Results Display */}
            <AnimatePresence>
              {results && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-4"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <span className="text-green-800 font-medium">
                      Found {results.total} institution{results.total !== 1 ? 's' : ''}
                    </span>
                  </div>

                  <div className="grid gap-4">
                    {results.data?.map((institution, index) => (
                      <motion.div
                        key={institution.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                      >
                        <Card className="border-l-4 border-l-blue-500 hover:shadow-md transition-shadow">
                          <CardContent className="p-4">
                            <div className="flex items-start gap-3">
                              <div className="p-2 bg-blue-100 rounded-lg flex-shrink-0">
                                <Building2 className="w-5 h-5 text-blue-600" />
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between mb-3">
                                  <div className="min-w-0 flex-1">
                                    <h3 className="font-semibold text-base text-gray-900 truncate">
                                      {institution.name}
                                    </h3>
                                    <p className="text-sm text-gray-600 mt-1">
                                      Institution ID: {institution.id}
                                    </p>
                                  </div>
                                  <Badge variant="outline" className="text-xs ml-3 flex-shrink-0">
                                    {institution.products?.length || 0} products
                                  </Badge>
                                </div>

                                <div className="space-y-2">
                                  <div>
                                    <h4 className="font-medium text-sm text-gray-700 mb-2 flex items-center gap-2">
                                      <CreditCard className="w-4 h-4" />
                                      Supported Products
                                    </h4>
                                    <div className="flex flex-wrap gap-2">
                                      {institution.products?.map((product) => (
                                        <Badge
                                          key={product}
                                          variant="secondary"
                                          className="text-xs bg-blue-50 text-blue-700 border-blue-200 px-2 py-1"
                                        >
                                          {product.replace(/_/g, ' ')}
                                        </Badge>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    ))}
                  </div>

                  {results.total === 0 && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-center py-12 text-gray-500"
                    >
                      <Building2 className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                      <p className="text-lg font-medium">No institutions found for "{query}"</p>
                      <p className="text-sm mt-2">Try a different search term or check your spelling</p>
                    </motion.div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Quick Search Suggestions */}
            {!results && !error && (
              <div className="bg-gray-50 rounded-lg p-5">
                <h4 className="font-medium text-gray-700 mb-4">Popular Searches</h4>
                <div className="flex flex-wrap gap-2">
                  {['Chase', 'Bank of America', 'Wells Fargo', 'Chime', 'Capital One'].map((suggestion) => (
                    <Button
                      key={suggestion}
                      variant="outline"
                      size="sm"
                      onClick={() => setQuery(suggestion)}
                      className="text-xs hover:bg-blue-50 hover:border-blue-200"
                    >
                      {suggestion}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
