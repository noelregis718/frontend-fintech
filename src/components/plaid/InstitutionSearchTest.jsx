import React, { useState } from 'react';
import { PlaidService } from '../../services/api/plaidService';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Search, Loader2, CheckCircle, XCircle } from 'lucide-react';

/**
 * InstitutionSearchTest Component - Test component for Plaid institution search
 * This component allows testing the GET /api/plaid/institutions/search endpoint
 */
export default function InstitutionSearchTest() {
  const [query, setQuery] = useState('chime');
  const [products, setProducts] = useState('transactions,auth');
  const [countryCodes, setCountryCodes] = useState('US');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSearch = async () => {
    if (!query.trim()) {
      setError('Please enter a search query');
      return;
    }

    setLoading(true);
    setError(null);
    setResults(null);

    try {
      console.log('🔍 Testing institution search with:', { query, products, countryCodes });
      
      const options = {};
      if (products.trim()) {
        options.products = products.trim();
      }
      if (countryCodes.trim()) {
        options.country_codes = countryCodes.trim();
      }

      const response = await PlaidService.searchInstitutions(query.trim(), options);
      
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

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Search className="w-5 h-5" />
          Plaid Institution Search Test
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search Form */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              Query <span className="text-red-500">*</span>
            </label>
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g., chime, bank of america"
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Products</label>
            <Input
              value={products}
              onChange={(e) => setProducts(e.target.value)}
              placeholder="transactions,auth,balance"
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Country Codes</label>
            <Input
              value={countryCodes}
              onChange={(e) => setCountryCodes(e.target.value)}
              placeholder="US,CA"
              className="w-full"
            />
          </div>
        </div>

        <Button 
          onClick={handleSearch} 
          disabled={loading || !query.trim()}
          className="w-full"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Searching...
            </>
          ) : (
            <>
              <Search className="w-4 h-4 mr-2" />
              Search Institutions
            </>
          )}
        </Button>

        {/* Error Display */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center gap-2">
              <XCircle className="w-5 h-5 text-red-600" />
              <span className="text-red-800 font-medium">Error</span>
            </div>
            <p className="text-red-700 mt-1">{error}</p>
          </div>
        )}

        {/* Results Display */}
        {results && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              <span className="text-green-800 font-medium">
                Found {results.total} institution{results.total !== 1 ? 's' : ''}
              </span>
            </div>

            <div className="grid gap-4">
              {results.data?.map((institution) => (
                <Card key={institution.id} className="border-l-4 border-l-blue-500">
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg">{institution.name}</h3>
                        <p className="text-sm text-gray-600 mb-3">ID: {institution.id}</p>
                        
                        <div className="space-y-2">
                          <h4 className="font-medium text-sm">Supported Products:</h4>
                          <div className="flex flex-wrap gap-2">
                            {institution.products?.map((product) => (
                              <Badge key={product} variant="secondary" className="text-xs">
                                {product}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Raw Response */}
            <details className="mt-4">
              <summary className="cursor-pointer text-sm font-medium text-gray-700 hover:text-gray-900">
                View Raw Response
              </summary>
              <pre className="mt-2 p-4 bg-gray-100 rounded-lg text-xs overflow-auto">
                {JSON.stringify(results, null, 2)}
              </pre>
            </details>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
