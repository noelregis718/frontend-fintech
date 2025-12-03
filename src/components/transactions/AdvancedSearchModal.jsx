import React, { useState, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Badge } from '../ui/badge';
import { Card, CardContent } from '../ui/card';
import { Search, X, Plus, Filter, DollarSign, Calendar, Tag, Building } from 'lucide-react';
import { toast } from 'react-hot-toast';

const defaultCategories = [
  'Food & Dining', 'Transportation', 'Shopping', 'Entertainment', 
  'Bills & Utilities', 'Healthcare', 'Education', 'Travel', 
  'Household', 'Other'
];

const defaultMerchants = [
  'Amazon', 'Uber', 'Lyft', 'Starbucks', 'McDonald\'s', 'Walmart', 
  'Target', 'Netflix', 'Spotify', 'Apple', 'Google', 'Microsoft'
];

export default function AdvancedSearchModal({ isOpen, onClose, onSearch, loading = false }) {
  const [searchCriteria, setSearchCriteria] = useState({
    query: '',
    category: '',
    minAmount: '',
    maxAmount: '',
    merchants: [],
    tags: [],
    limit: 25,
    offset: 0
  });

  const [newMerchant, setNewMerchant] = useState('');
  const [newTag, setNewTag] = useState('');

  const handleInputChange = useCallback((field, value) => {
    setSearchCriteria(prev => ({
      ...prev,
      [field]: value
    }));
  }, []);

  const addMerchant = useCallback(() => {
    if (newMerchant.trim() && !searchCriteria.merchants.includes(newMerchant.trim())) {
      setSearchCriteria(prev => ({
        ...prev,
        merchants: [...prev.merchants, newMerchant.trim()]
      }));
      setNewMerchant('');
    }
  }, [newMerchant, searchCriteria.merchants]);

  const removeMerchant = useCallback((merchant) => {
    setSearchCriteria(prev => ({
      ...prev,
      merchants: prev.merchants.filter(m => m !== merchant)
    }));
  }, []);

  const addTag = useCallback(() => {
    if (newTag.trim() && !searchCriteria.tags.includes(newTag.trim())) {
      setSearchCriteria(prev => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()]
      }));
      setNewTag('');
    }
  }, [newTag, searchCriteria.tags]);

  const removeTag = useCallback((tag) => {
    setSearchCriteria(prev => ({
      ...prev,
      tags: prev.tags.filter(t => t !== tag)
    }));
  }, []);

  const handleSearch = useCallback(async () => {
    // Validate search criteria
    const criteria = {
      ...searchCriteria,
      minAmount: searchCriteria.minAmount ? parseFloat(searchCriteria.minAmount) : undefined,
      maxAmount: searchCriteria.maxAmount ? parseFloat(searchCriteria.maxAmount) : undefined,
      limit: parseInt(searchCriteria.limit) || 25,
      offset: parseInt(searchCriteria.offset) || 0
    };

    // Remove empty fields
    Object.keys(criteria).forEach(key => {
      if (criteria[key] === '' || criteria[key] === undefined || 
          (Array.isArray(criteria[key]) && criteria[key].length === 0)) {
        delete criteria[key];
      }
    });

    if (Object.keys(criteria).length === 0) {
      toast.error('Please enter at least one search criteria');
      return;
    }

    await onSearch(criteria);
  }, [searchCriteria, onSearch]);

  const handleReset = useCallback(() => {
    setSearchCriteria({
      query: '',
      category: '',
      minAmount: '',
      maxAmount: '',
      merchants: [],
      tags: [],
      limit: 25,
      offset: 0
    });
    setNewMerchant('');
    setNewTag('');
  }, []);

  const handleClose = useCallback(() => {
    onClose();
    handleReset();
  }, [onClose, handleReset]);

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] w-[95vw] overflow-hidden flex flex-col bg-white rounded-2xl shadow-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Search className="w-5 h-5 text-blue-600" />
            Advanced Transaction Search
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-1">
          <div className="space-y-6">
            {/* Basic Search */}
            <Card>
              <CardContent className="pt-4">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Search className="w-4 h-4" />
                  Basic Search
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="query">Search Query</Label>
                    <Input
                      id="query"
                      value={searchCriteria.query}
                      onChange={(e) => handleInputChange('query', e.target.value)}
                      placeholder="Search in descriptions, merchants..."
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="category">Category</Label>
                    <Select
                      value={searchCriteria.category}
                      onValueChange={(value) => handleInputChange('category', value)}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {defaultCategories.map(cat => (
                          <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Amount Range */}
            <Card>
              <CardContent className="pt-4">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <DollarSign className="w-4 h-4" />
                  Amount Range
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="minAmount">Minimum Amount</Label>
                    <Input
                      id="minAmount"
                      type="number"
                      step="0.01"
                      min="0"
                      value={searchCriteria.minAmount}
                      onChange={(e) => handleInputChange('minAmount', e.target.value)}
                      placeholder="0.00"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="maxAmount">Maximum Amount</Label>
                    <Input
                      id="maxAmount"
                      type="number"
                      step="0.01"
                      min="0"
                      value={searchCriteria.maxAmount}
                      onChange={(e) => handleInputChange('maxAmount', e.target.value)}
                      placeholder="0.00"
                      className="mt-1"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Merchants */}
            <Card>
              <CardContent className="pt-4">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Building className="w-4 h-4" />
                  Merchants
                </h3>
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <Input
                      value={newMerchant}
                      onChange={(e) => setNewMerchant(e.target.value)}
                      placeholder="Add merchant name"
                      className="flex-1"
                      onKeyPress={(e) => e.key === 'Enter' && addMerchant()}
                    />
                    <Button onClick={addMerchant} size="sm" variant="outline">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                  
                  {/* Quick add buttons */}
                  <div className="flex flex-wrap gap-2">
                    {defaultMerchants.map(merchant => (
                      <Button
                        key={merchant}
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          if (!searchCriteria.merchants.includes(merchant)) {
                            setSearchCriteria(prev => ({
                              ...prev,
                              merchants: [...prev.merchants, merchant]
                            }));
                          }
                        }}
                        disabled={searchCriteria.merchants.includes(merchant)}
                      >
                        {merchant}
                      </Button>
                    ))}
                  </div>

                  {/* Selected merchants */}
                  {searchCriteria.merchants.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {searchCriteria.merchants.map(merchant => (
                        <Badge key={merchant} variant="secondary" className="flex items-center gap-1">
                          {merchant}
                          <button
                            onClick={() => removeMerchant(merchant)}
                            className="ml-1 hover:text-red-600"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Tags */}
            <Card>
              <CardContent className="pt-4">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Tag className="w-4 h-4" />
                  Tags
                </h3>
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <Input
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      placeholder="Add tag"
                      className="flex-1"
                      onKeyPress={(e) => e.key === 'Enter' && addTag()}
                    />
                    <Button onClick={addTag} size="sm" variant="outline">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>

                  {/* Selected tags */}
                  {searchCriteria.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {searchCriteria.tags.map(tag => (
                        <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                          {tag}
                          <button
                            onClick={() => removeTag(tag)}
                            className="ml-1 hover:text-red-600"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Pagination */}
            <Card>
              <CardContent className="pt-4">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Filter className="w-4 h-4" />
                  Results
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="limit">Results per page</Label>
                    <Select
                      value={searchCriteria.limit.toString()}
                      onValueChange={(value) => handleInputChange('limit', parseInt(value))}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="10">10</SelectItem>
                        <SelectItem value="25">25</SelectItem>
                        <SelectItem value="50">50</SelectItem>
                        <SelectItem value="100">100</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="offset">Starting from</Label>
                    <Input
                      id="offset"
                      type="number"
                      min="0"
                      value={searchCriteria.offset}
                      onChange={(e) => handleInputChange('offset', parseInt(e.target.value) || 0)}
                      placeholder="0"
                      className="mt-1"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <DialogFooter className="flex gap-2 flex-shrink-0 bg-white border-t pt-4">
          <Button variant="outline" onClick={handleReset} disabled={loading}>
            Reset
          </Button>
          <Button variant="outline" onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button 
            onClick={handleSearch} 
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {loading ? 'Searching...' : 'Search Transactions'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
