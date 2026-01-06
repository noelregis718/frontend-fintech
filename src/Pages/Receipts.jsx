import React, { useState, useEffect, useRef } from 'react';
import { ReceiptService } from '../services/api/receiptService';
import { TransactionService } from '../services/api/transactionService';
import { useAuth } from '../services/auth/AuthContext';
// Backend integration: upload image as base64 and let backend OCR extract
// If backend exposes direct upload URL, replace this with that call.
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { FileText, Upload, Camera, Loader2, CheckCircle, Download, Search, Trash2, DollarSign, Calendar, BarChart3, TrendingUp, Users, Target, AlertTriangle, Tag } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Pagination from '../components/common/Pagination';
import SkeletonList from '../components/common/SkeletonList';
import { format } from 'date-fns';
import { useReceipts } from '../hooks/useReceipts';
import { useDataRefresh } from '../hooks/useDataRefresh';
import { toast } from 'react-hot-toast';
import DatePicker from '../components/ui/datePicker';
import PageWrapper from '../components/layout/PageWrapper';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../components/ui/dialog';

// Unified search component for both receipt ID and vendor name
const UnifiedReceiptSearch = ({ onSearchResults }) => {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [isSearching, setIsSearching] = React.useState(false);

  // Check if the search query looks like a UUID (receipt ID)
  const isReceiptId = (query) => {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    return uuidRegex.test(query.trim());
  };

  const handleSearch = React.useCallback(async () => {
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
      // Don't let search errors trigger the error boundary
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
    <div 
      className="relative rounded-[24px] overflow-hidden"
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        border: '1px solid rgba(255, 255, 255, 0.3)',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
      }}
    >
      {/* Shiny effect overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />
      
    <Card className="relative z-10 bg-transparent shadow-none border-0">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-2xl font-medium text-gray-700 tracking-tight">
          <Search className="w-5 h-5 text-gray-700" />
          Search Receipts
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex gap-3 items-center">
          <Input
            placeholder="Enter receipt ID or vendor name"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={onKeyDown}
            disabled={isSearching}
          />
          <Button 
            onClick={handleSearch} 
            variant="outline"
            className="bg-gray-100 text-gray-800 border-gray-300 hover:bg-gray-200"
            disabled={isSearching}
          >
            {isSearching ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin text-gray-500" />
            ) : (
              <Search className="w-4 h-4 mr-2 text-gray-500" />
            )}
            {isSearching ? 'Searching...' : 'Search'}
          </Button>
        </div>
      </CardContent>
    </Card>
    </div>
  );
};

// Receipt Analytics Component
const ReceiptAnalytics = ({ refreshKey = 0 }) => {
  const [analytics, setAnalytics] = React.useState(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState(null);

  const fetchAnalytics = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await ReceiptService.getReceiptsAnalytics();
      if (result.success && result.data) {
        setAnalytics(result.data);
      } else {
        setError(result.message || 'Failed to load analytics');
      }
    } catch (err) {
      console.error('Analytics error:', err);
      setError('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics, refreshKey]);

  // All hooks are now called before any conditional returns
  if (loading) {
    return (
      <div 
        className="relative rounded-[24px] overflow-hidden"
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.5)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          border: '1px solid rgba(255, 255, 255, 0.3)',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
        }}
      >
        {/* Shiny effect overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />
        
      <Card className="relative z-10 bg-transparent shadow-none border-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-2xl font-medium text-gray-700 tracking-tight">
            <BarChart3 className="w-5 h-5 text-gray-700" />
            Receipt Analytics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
            <span className="ml-2 text-gray-600">Loading analytics...</span>
          </div>
        </CardContent>
      </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div 
        className="relative rounded-[24px] overflow-hidden"
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.5)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          border: '1px solid rgba(255, 255, 255, 0.3)',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
        }}
      >
        {/* Shiny effect overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />
        
      <Card className="relative z-10 bg-transparent shadow-none border-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-2xl font-medium text-gray-700 tracking-tight">
            <BarChart3 className="w-5 h-5 text-gray-700" />
            Receipt Analytics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-red-500 mb-4">{error}</p>
            <Button onClick={fetchAnalytics} variant="outline">
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
      </div>
    );
  }

  if (!analytics) {
    return null;
  }

  return (
    <div 
      className="relative rounded-[24px] overflow-hidden"
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        border: '1px solid rgba(255, 255, 255, 0.3)',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
      }}
    >
      {/* Shiny effect overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />
      
    <Card className="relative z-10 bg-transparent shadow-none border-0">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-2xl font-medium text-gray-700 tracking-tight">
          <BarChart3 className="w-5 h-5 text-gray-700" />
          Receipt Analytics
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Total Receipts */}
          <motion.div
            whileHover={{ 
              scale: 1.02,
              boxShadow: "0 8px 25px rgba(0, 0, 0, 0.1)"
            }}
            transition={{ 
              duration: 0.2,
              ease: "easeInOut"
            }}
            className="relative rounded-[24px] overflow-hidden"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.5)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
            }}
          >
            {/* Shiny effect overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

            <div className="relative z-10 p-4 flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-700">Total Receipts</p>
                <p className="text-2xl font-bold text-gray-900">{analytics.totalReceipts || 0}</p>
              </div>
              <FileText className="w-6 h-6 text-gray-900" />
            </div>
          </motion.div>

          {/* Total Amount */}
          <motion.div
            whileHover={{ 
              scale: 1.02,
              boxShadow: "0 8px 25px rgba(0, 0, 0, 0.1)"
            }}
            transition={{ 
              duration: 0.2,
              ease: "easeInOut"
            }}
            className="relative rounded-[24px] overflow-hidden"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.5)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
            }}
          >
            {/* Shiny effect overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

            <div className="relative z-10 p-4 flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-700">Total Amount</p>
                <p className="text-2xl font-bold text-gray-900">${analytics.totalAmount || 0}</p>
              </div>
              <DollarSign className="w-6 h-6 text-gray-900" />
            </div>
          </motion.div>

          {/* Average Amount */}
          <motion.div
            whileHover={{ 
              scale: 1.02,
              boxShadow: "0 8px 25px rgba(0, 0, 0, 0.1)"
            }}
            transition={{ 
              duration: 0.2,
              ease: "easeInOut"
            }}
            className="relative rounded-[24px] overflow-hidden"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.5)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
            }}
          >
            {/* Shiny effect overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

            <div className="relative z-10 p-4 flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-700">Average Amount</p>
                <p className="text-2xl font-bold text-gray-900">${analytics.averageAmount || 0}</p>
              </div>
              <TrendingUp className="w-6 h-6 text-gray-900" />
            </div>
          </motion.div>

          {/* Matched Transactions */}
          <div 
            className="relative rounded-[24px] overflow-hidden"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.5)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
            }}
          >
            {/* Shiny effect overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

            <div className="relative z-10 p-4 flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-700">Matched Transactions</p>
                <p className="text-2xl font-bold text-gray-900">{analytics.matchedTransactions || 0}</p>
              </div>
              <Target className="w-6 h-6 text-gray-900" />
            </div>
          </div>
        </div>

        {/* Processing Stats */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Successful */}
          <motion.div
            whileHover={{ 
              scale: 1.02,
              boxShadow: "0 8px 25px rgba(0, 0, 0, 0.1)"
            }}
            transition={{ 
              duration: 0.2,
              ease: "easeInOut"
            }}
            className="relative rounded-[24px] overflow-hidden"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.5)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
            }}
          >
            {/* Shiny effect overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

            <div className="relative z-10 p-4">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="w-5 h-5 text-gray-900" />
              <span className="font-medium text-gray-900">Successful</span>
            </div>
              <p className="text-2xl font-bold text-gray-900">
                {analytics.processingStats?.successful || 0}
              </p>
            </div>
          </motion.div>
          
          {/* Pending */}
          <motion.div
            whileHover={{ 
              scale: 1.02,
              boxShadow: "0 8px 25px rgba(0, 0, 0, 0.1)"
            }}
            transition={{ 
              duration: 0.2,
              ease: "easeInOut"
            }}
            className="relative rounded-[24px] overflow-hidden"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.5)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
            }}
          >
            {/* Shiny effect overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

            <div className="relative z-10 p-4">
              <div className="flex items-center gap-2 mb-2">
                <Loader2 className="w-5 h-5 text-gray-900" />
                <span className="font-medium text-gray-900">Pending</span>
              </div>
              <p className="text-2xl font-bold text-gray-900">
                {analytics.processingStats?.pending || 0}
              </p>
            </div>
          </motion.div>
          
          {/* Failed */}
          <motion.div
            whileHover={{ 
              scale: 1.02,
              boxShadow: "0 8px 25px rgba(0, 0, 0, 0.1)"
            }}
            transition={{ 
              duration: 0.2,
              ease: "easeInOut"
            }}
            className="relative rounded-[24px] overflow-hidden"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.5)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
            }}
          >
            {/* Shiny effect overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />

            <div className="relative z-10 p-4">
              <div className="flex items-center gap-2 mb-2">
                <Trash2 className="w-5 h-5 text-gray-900" />
                <span className="font-medium text-gray-900">Failed</span>
              </div>
              <p className="text-2xl font-bold text-gray-900">
                {analytics.processingStats?.failed || 0}
              </p>
            </div>
          </motion.div>
        </div>

        {/* Top Merchants */}
        {analytics.merchants && Object.keys(analytics.merchants).length > 0 && (
          <div className="mt-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Merchants</h3>
            <div className="space-y-2">
              {Object.entries(analytics.merchants).map(([merchant, amount]) => (
                <div key={merchant} className="flex items-center justify-between p-3 bg-transparent rounded-lg">
                  <span className="font-medium text-gray-900">{merchant}</span>
                  <span className="font-bold text-indigo-600">${amount}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
    </div>
  );
};

const ReceiptUploader = ({ onUploadSuccess }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [fileName, setFileName] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [extractedData, setExtractedData] = useState(null);
  const [confidence, setConfidence] = useState(null);
  const [isDataExtracted, setIsDataExtracted] = useState(false);
  const [pollingInterval, setPollingInterval] = useState(null);
  const [hasUserEdits, setHasUserEdits] = useState(false); // Track if user made manual edits
  const hasUserEditsRef = useRef(false); // Use ref for polling function

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollingInterval) {
        clearInterval(pollingInterval);
      }
    };
  }, [pollingInterval]);



  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    // Validate file type
    const allowedTypes = ['image/png', 'image/jpeg', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Please select a PNG, JPG, or PDF file.');
      return;
    }
    
    // Validate file size (10MB limit)
    const maxSize = 10 * 1024 * 1024; // 10MB in bytes
    if (file.size > maxSize) {
      toast.error('File size must be less than 10MB.');
      return;
    }
    
    setSelectedFile(file);
    setFileName(file.name);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setFileUrl(url);
    // Initialize editable fields so user can save without running OCR
    const today = new Date().toISOString().slice(0, 10);
    setExtractedData({ vendor_name: '', amount: 0, date: today, category: 'other', payment_method: 'cash' });
    setHasUserEdits(false); // Reset user edits flag on new file selection
    hasUserEditsRef.current = false; // Reset ref
  };

  const resetSelection = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (pollingInterval) clearInterval(pollingInterval);
    setSelectedFile(null);
    setPreviewUrl('');
    setFileName('');
    setFileUrl('');
    setExtractedData(null);
    setConfidence(null);
    setIsDataExtracted(false);
    setPollingInterval(null);
    setHasUserEdits(false); // Reset user edits flag
    hasUserEditsRef.current = false; // Reset ref
  };

  // Handler for manual form edits
  const handleFormFieldChange = (field, value) => {
    console.log('📝 User editing field:', field, 'new value:', value);
    setHasUserEdits(true); // Mark that user has made edits
    hasUserEditsRef.current = true; // Update ref for polling function
    setExtractedData({ ...extractedData, [field]: value });
  };

  // Poll for OCR completion
  const pollForOCRCompletion = (receiptId) => {
    console.log('🔄 Starting OCR polling for receipt:', receiptId);
    let attempts = 0;
    const maxAttempts = 30; // Poll for up to 30 seconds (every 1 second)
    
    const interval = setInterval(async () => {
      attempts++;
      console.log(`🔄 OCR polling attempt ${attempts}/${maxAttempts} for receipt:`, receiptId);
      
      try {
        const response = await ReceiptService.getReceiptById(receiptId);
        console.log('📋 Polling response (raw):', response);
        
        const receipt = response?.data || response;
        console.log('📋 Polling response (receipt):', receipt);
        
        if (receipt && receipt.processingStatus === 'completed') {
          console.log('✅ OCR processing completed!', receipt);
          clearInterval(interval);
          setPollingInterval(null);
          
          // Only update form if user hasn't made manual edits
          if (!hasUserEditsRef.current) {
            // Update form with extracted data
            const extractedInfo = {
              vendor_name: receipt.vendorName || '',
              amount: receipt.amount || 0,
              taxAmount: receipt.taxAmount || 0,
              tipAmount: receipt.tipAmount || 0,
              date: receipt.uploadDate ? new Date(receipt.uploadDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
              category: receipt.category || 'other',
              payment_method: receipt.payment_method || 'cash',
              receiptId: receipt.id
            };
            
            console.log('🔄 Updating form with completed OCR data:', extractedInfo);
            setExtractedData(extractedInfo);
            setIsDataExtracted(true);
            
            // Set confidence
            let confidence = 0.8;
            if (receipt.confidence !== undefined) {
              confidence = receipt.confidence;
            } else if (receipt.ocrConfidence !== undefined) {
              confidence = receipt.ocrConfidence;
            }
            setConfidence(confidence);
            
            toast.success('Data extraction completed!');
          } else {
            console.log('⚠️ User has made manual edits - preserving user changes');
            toast.success('Data extraction completed! Your manual edits have been preserved.');
          }
        } else if (receipt && receipt.processingStatus === 'failed') {
          console.log('❌ OCR processing failed');
          clearInterval(interval);
          setPollingInterval(null);
          toast.error('Data extraction failed. Please try again.');
        } else if (attempts >= maxAttempts) {
          console.log('⏰ OCR polling timeout');
          clearInterval(interval);
          setPollingInterval(null);
          toast('Data extraction is taking longer than expected. Please check back later.', { icon: '⚠️' });
        } else {
          console.log(`⏳ Still waiting... Status: ${receipt?.processingStatus || 'unknown'}`);
        }
      } catch (error) {
        console.error('❌ Error polling for OCR completion:', error);
        if (attempts >= maxAttempts) {
          clearInterval(interval);
          setPollingInterval(null);
          toast.error('Failed to check extraction status.');
        }
      }
    }, 1000); // Poll every second
    
    setPollingInterval(interval);
    console.log('✅ Polling interval started:', interval);
  };

  const extractData = async () => {
    if (!selectedFile) return;
    setIsProcessing(true);
    setHasUserEdits(false); // Reset user edits flag when starting extraction
    hasUserEditsRef.current = false; // Reset ref
    try {
      // Upload the file to backend for OCR processing
      const metadata = {
        vendorName: extractedData?.vendor_name || '',
        amount: extractedData?.amount || 0,
        taxAmount: extractedData?.taxAmount || 0,
        tipAmount: extractedData?.tipAmount || 0,
        date: extractedData?.date || new Date().toISOString().slice(0, 10),
        currency: 'USD',
        mimeType: selectedFile.type || 'image/jpeg'
      };
      
      console.log('🔄 Uploading receipt for OCR processing...');
      const response = await ReceiptService.uploadReceipt(selectedFile, metadata);
      console.log('📋 Raw upload response:', JSON.stringify(response, null, 2));
      
      // Now response should be { success: true, data: {...} }
      const receipt = response?.data || {};
      console.log('📋 Extracted receipt data:', JSON.stringify(receipt, null, 2));
      
      if (receipt && receipt.id) {
        console.log('📋 Processing receipt data:', receipt);
        setFileUrl(receipt.imageUrl || '');
        
        // Handle both raw DB record and formatted response
        const vendorName = receipt.vendorName || receipt.vendor_name || '';
        const amount = receipt.amount || 0;
        const uploadDate = receipt.uploadDate || receipt.createdAt || receipt.created_at;
        
        // Set initial extracted data from upload response
        const initialData = {
          vendor_name: vendorName,
          amount: typeof amount === 'string' ? parseFloat(amount) : amount,
          taxAmount: receipt.taxAmount || 0,
          tipAmount: receipt.tipAmount || 0,
          date: uploadDate ? new Date(uploadDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
          category: receipt.category || 'other',
          payment_method: receipt.payment_method || 'cash',
          receiptId: receipt.id
        };
        
        console.log('🔄 Setting initial extracted data:', initialData);
        setExtractedData(initialData);
        
        // Check if OCR is already completed (synchronous processing)
        if (receipt.processingStatus === 'completed') {
          console.log('✅ OCR already completed synchronously');
          setIsDataExtracted(true);
          
          // Set confidence
          let confidence = 0.8;
          if (receipt.confidence !== undefined) {
            confidence = receipt.confidence;
          } else if (receipt.ocrConfidence !== undefined) {
            confidence = receipt.ocrConfidence;
          }
          setConfidence(confidence);
          
          toast.success('Receipt uploaded and data extracted successfully!');
        } else {
          console.log('🔄 OCR processing in progress, starting polling...');
          toast('Receipt uploaded. Extracting data...', { icon: 'ℹ️' });
          
          // Start polling for OCR completion
          pollForOCRCompletion(receipt.id);
        }
      }
    } catch (error) {
      console.error('Error processing receipt:', error);
      toast.error('Failed to upload receipt. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const saveReceipt = async () => {
    if (!extractedData) return;
    
    // If we already have a receiptId, update the existing receipt
    if (extractedData.receiptId) {
      console.log('🔄 Updating existing receipt:', extractedData.receiptId);
      setIsProcessing(true);
      
      try {
        const safeDate = extractedData.date && !isNaN(Date.parse(extractedData.date))
          ? extractedData.date
          : new Date().toISOString().slice(0, 10);
        
        const updateData = {
          vendorName: extractedData.vendor_name,
          amount: extractedData.amount,
          taxAmount: extractedData.taxAmount || 0,
          tipAmount: extractedData.tipAmount || 0,
          date: safeDate,
          category: extractedData.category || 'other',
          payment_method: extractedData.payment_method || 'cash',
          currency: 'USD'
        };
        
        console.log('💾 Updating receipt with data:', updateData);
        
        const response = await ReceiptService.updateReceipt(extractedData.receiptId, updateData);

        // Handle response - updateReceipt returns the data directly or wrapped in response.data
        const updated = response?.data || response;
        
        toast.success('Receipt updated successfully!');

        // Reset selection so upload area shows Choose file
        resetSelection();

        // Full page refresh to show the updated receipt in the receipts section
        setTimeout(() => {
          window.location.reload();
        }, 500); // Small delay to show the success toast
      } catch (error) {
        // Suppress duplicate error toast if success already shown or fallback succeeded
        console.error('Error updating receipt (suppressed):', error?.message || error);
      } finally {
        setIsProcessing(false);
      }
      return;
    }
    
    // If no receiptId, upload as new receipt
    if (!selectedFile) return;
    setIsProcessing(true);
    try {
      const safeDate = extractedData.date && !isNaN(Date.parse(extractedData.date))
        ? extractedData.date
        : new Date().toISOString().slice(0, 10);
      
      const metadata = {
        vendorName: extractedData.vendor_name,
        amount: extractedData.amount,
        taxAmount: extractedData.taxAmount || 0,
        tipAmount: extractedData.tipAmount || 0,
        date: safeDate,
        category: extractedData.category || 'other',
        payment_method: extractedData.payment_method || 'cash',
        currency: 'USD',
        mimeType: selectedFile.type || 'image/jpeg'
      };
      
      console.log('💾 Saving receipt with metadata:', metadata);
      console.log('💾 Extracted data being saved:', extractedData);
      
      const response = await ReceiptService.uploadReceipt(selectedFile, metadata);
      
      if (response?.data) {
        onUploadSuccess(response.data);
        resetSelection();
        toast.success('Receipt saved successfully!');
      }
    } catch (error) {
      console.error('Error saving receipt:', error);
      toast.error('Failed to save receipt. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div 
      className="relative rounded-[24px] overflow-hidden"
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        border: '1px solid rgba(255, 255, 255, 0.3)',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
      }}
    >
      {/* Shiny effect overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />
      
    <Card className="relative z-10 bg-transparent rounded-2xl shadow-none border-0">
      <CardHeader className="pb-0">
        <CardTitle className="flex items-center gap-3 text-2xl font-medium text-gray-700 tracking-tight">
          <Camera className="w-6 h-6 text-gray-700" />
          Upload Receipt
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4">
        {!selectedFile ? (
          <label htmlFor="receipt-upload" className="block cursor-pointer">
            <div className="w-full">
              <div
                className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center bg-white min-h-[360px] w-full flex flex-col items-center justify-center"
                style={{ borderStyle: 'dashed', borderWidth: 2, borderColor: '#cbd5e1' }}
              >
                <div className="p-4">
                  <Upload className="w-16 h-16 text-gray-400" />
                </div>
                <div className="space-y-2">
                  <p className="text-xl font-semibold text-gray-800">Upload Receipt</p>
                  <p className="text-sm text-gray-500">PNG, JPG, PDF up to 10MB</p>
                </div>
                <div className="mt-4">
                  <span className="inline-block">
                    <span className="inline-flex items-center justify-center h-10 px-5 rounded-md bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-sm font-medium">Choose File</span>
                  </span>
                </div>
                <input id="receipt-upload" type="file" className="hidden" onChange={handleFileChange} accept="image/png, image/jpeg, application/pdf" />
              </div>
            </div>
          </label>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div>
                <div className="text-gray-700 font-semibold mb-3">Receipt Preview</div>
                <div className="border rounded-xl bg-gray-50 p-6">
                  {selectedFile?.type === 'application/pdf' ? (
                    <div className="flex flex-col items-center justify-center h-[440px] text-center">
                      <FileText className="w-16 h-16 text-gray-400 mb-4" />
                      <p className="text-lg font-semibold text-gray-700 mb-2">PDF Document</p>
                      <p className="text-sm text-gray-500 mb-4">{fileName}</p>
                      <a 
                        href={previewUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
                      >
                        <FileText className="w-4 h-4 mr-2" />
                        Open PDF
                      </a>
                    </div>
                  ) : (
                    <img src={previewUrl} alt="Receipt preview" className="mx-auto max-h-[440px] object-contain" />
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="text-gray-700 font-semibold">Extracted Data</div>
                  {pollingInterval ? (
                    <Badge className="bg-blue-100 text-blue-800">
                      <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                      Extracting...
                    </Badge>
                  ) : confidence != null ? (
                    <Badge className="bg-yellow-100 text-gray-800">{Math.round((confidence || 0.8) * 100)}% Confidence</Badge>
                  ) : null}
                </div>

                <div className="space-y-5">
                  <div className="space-y-2">
                    <Label>Vendor</Label>
                    <Input
                      value={extractedData?.vendor_name || ''}
                      onChange={(e) => handleFormFieldChange('vendor_name', e.target.value)}
                      className="bg-gray-100 border-gray-200 focus:border-gray-200 focus:ring-0"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Amount ($)</Label>
                      <Input
                        type="number"
                        value={extractedData?.amount ?? 0}
                        onChange={(e) => handleFormFieldChange('amount', parseFloat(e.target.value || '0'))}
                        className="bg-gray-100 border-gray-200 focus:border-gray-200 focus:ring-0"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Date</Label>
                      <DatePicker
                        value={extractedData?.date || ''}
                        onChange={(val) => handleFormFieldChange('date', val)}
                        placeholder="Select date"
                        className="bg-gray-100 border-gray-200 focus:border-gray-200 focus:ring-0"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Category</Label>
                      <Select
                        value={extractedData?.category || 'other'}
                        onValueChange={(v) => handleFormFieldChange('category', v)}
                      >
                        <SelectTrigger className="bg-gray-100 border-gray-200 focus:!ring-0 focus:!outline-none">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {['other','food','transport','entertainment','bills','shopping','health','education'].map((c) => (
                            <SelectItem key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Payment Method</Label>
                      <Select
                        value={extractedData?.payment_method || 'cash'}
                        onValueChange={(v) => handleFormFieldChange('payment_method', v)}
                      >
                        <SelectTrigger className="bg-gray-100 border-gray-200 focus:!ring-0 focus:!outline-none">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {['cash','card','digital'].map((m) => (
                            <SelectItem key={m} value={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <Button 
                onClick={extractData} 
                disabled={isProcessing || isDataExtracted || pollingInterval} 
                variant="secondary" 
                className="bg-gray-200 hover:bg-gray-300 text-gray-900"
              >
                {isProcessing && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {pollingInterval && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {isDataExtracted ? 'Data Extracted' : 
                 pollingInterval ? 'Extracting...' : 
                 'Extract Data'}
              </Button>
              <Button type="button" onClick={resetSelection} variant="secondary" className="bg-gray-200 hover:bg-gray-300 text-gray-900">
                Cancel
              </Button>
              <Button 
                onClick={saveReceipt} 
                disabled={isProcessing || !selectedFile} 
                variant="secondary" 
                className="bg-gray-200 hover:bg-gray-300 text-gray-900 ml-auto"
              >
                {isDataExtracted ? 'Update Receipt' : 'Save Receipt & Create Transaction'}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
    </div>
  );
};

export default function ReceiptsPage() {
  // Get authentication state from AuthContext
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  
  // Add error boundary state
  const [hasError, setHasError] = useState(false);
  
  // Search state management
  const [searchResults, setSearchResults] = useState([]);
  const [isSearchMode, setIsSearchMode] = useState(false);
  const [searchMessage, setSearchMessage] = useState('');
  const [tempReceipts, setTempReceipts] = useState(null);
  const [lastUpdatedReceiptId, setLastUpdatedReceiptId] = useState(null);
  const [analyticsRefreshKey, setAnalyticsRefreshKey] = useState(0);
  
  // Delete confirmation dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [receiptToDelete, setReceiptToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  
  
  // Use the hook for backend integration - call unconditionally at top level
  const receiptsHookData = useReceipts({ 
    limit: 10, // 10 receipts per page as requested
    page: 1
  }, isAuthenticated);

  // Safely destructure with fallbacks
  const { 
    receipts = [], 
    allReceipts = [], // Get all receipts for total count
    loading: receiptsLoading = false, 
    error: receiptsError = null, 
    uploadReceipt = () => Promise.resolve(), 
    refetch = () => Promise.resolve(),
    // Pagination state and functions
    currentPage = 1,
    totalPages = 1,
    goToNextPage = () => {},
    goToPrevPage = () => {},
    hasNextPage = false,
    hasPrevPage = false
  } = receiptsHookData || {};

  // Clear optimistic state when the backend-refreshed list includes the updated receipt
  useEffect(() => {
    if (lastUpdatedReceiptId && Array.isArray(receipts) && receipts.some(r => r.id === lastUpdatedReceiptId)) {
      setTempReceipts(null);
      setLastUpdatedReceiptId(null);
    }
  }, [receipts, lastUpdatedReceiptId]);

  // Error boundary effect - only set hasError for critical errors
  useEffect(() => {
    if (receiptsError) {
      console.error('❌ Receipts error detected:', receiptsError);
      // Only set hasError for critical errors, not for search or network issues
      if (receiptsError.message?.includes('Authentication failed') || 
          receiptsError.message?.includes('401') || 
          receiptsError?.status === 401 ||
          receiptsError.message?.includes('500') ||
          receiptsError?.status === 500) {
        setHasError(true);
      } else {
        // For other errors (like 404, network issues), don't trigger error boundary
        setHasError(false);
      }
    } else {
      setHasError(false);
    }
  }, [receiptsError]);

  // Debug: Log receipts data
  useEffect(() => {
    console.log('🔍 Receipts Page - Current state:', {
      receiptsCount: receipts?.length || 0,
      allReceiptsCount: allReceipts?.length || 0,
      receiptsLoading,
      receiptsError: receiptsError?.message,
      isAuthenticated,
      authLoading,
      currentPage,
      totalPages,
      hasNextPage,
      hasPrevPage,
      hasError,
      receipts: receipts?.slice(0, 2) // Log first 2 receipts for debugging
    });
    
    // Log detailed receipt data for debugging
    if (receipts && receipts.length > 0) {
      console.log('📋 First receipt detailed data:', receipts[0]);
      console.log('📋 Receipt fields:', {
        vendorName: receipts[0].vendorName,
        category: receipts[0].category,
        payment_method: receipts[0].payment_method,
        amount: receipts[0].amount,
        date: receipts[0].date
      });
    }
  }, [receipts, allReceipts, receiptsLoading, receiptsError, isAuthenticated, authLoading, currentPage, totalPages, hasNextPage, hasPrevPage, hasError]);

  // Trigger receipts fetch when authentication becomes available
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      console.log('🔄 Triggering immediate receipts refetch on auth ready');
      refetch();
    }
  }, [isAuthenticated, authLoading, refetch]);

  // Subscribe to automatic data refresh (every 15 minutes or on token refresh)
  useDataRefresh(() => {
    if (isAuthenticated && !authLoading) {
      console.log('🔄 Receipts: Auto-refreshing receipts data...');
      refetch();
      fetchAnalytics();
    }
  }, [isAuthenticated, authLoading, refetch]);

  // Listen for receipt update events from ReceiptViewer or other components
  useEffect(() => {
    let lastTriggerTime = 0;
    
    const handleReceiptUpdate = (event) => {
      console.log('🔄 Receipt updated event received:', event.detail);
      const now = Date.now();
      // Prevent duplicate refreshes within 500ms
      if (now - lastTriggerTime < 500) {
        console.log('⏭️ Skipping duplicate refresh');
        return;
      }
      lastTriggerTime = now;
      
      if (isAuthenticated && !authLoading) {
        console.log('✅ Triggering receipts list refresh...');
        // Clear temp receipts to show fresh data
        setTempReceipts(null);
        setLastUpdatedReceiptId(null);
        // Refresh the receipts list to show updated receipt
        refetch().then(() => {
          console.log('✅ Receipts list refreshed successfully');
          setAnalyticsRefreshKey(k => k + 1);
        }).catch(err => {
          console.error('❌ Error refreshing receipts:', err);
        });
      }
    };

    const handleStorageChange = (e) => {
      if (e.key === 'receipts_refresh_trigger') {
        console.log('🔄 Receipts refresh triggered via localStorage (storage event)');
        handleReceiptUpdate({ detail: {} });
      }
    };

    // Listen for custom event
    window.addEventListener('receiptUpdated', handleReceiptUpdate, true);
    // Listen for storage events (cross-tab communication)
    window.addEventListener('storage', handleStorageChange);
    
    // Also check localStorage periodically for same-tab updates (more aggressive)
    const checkInterval = setInterval(() => {
      const trigger = localStorage.getItem('receipts_refresh_trigger');
      if (trigger) {
        const triggerTime = parseInt(trigger, 10);
        const now = Date.now();
        // If trigger was set in the last 3 seconds, refresh
        if (now - triggerTime < 3000 && now - lastTriggerTime > 500) {
          console.log('🔄 Receipts refresh triggered via localStorage check');
          lastTriggerTime = now;
          if (isAuthenticated && !authLoading) {
            setTempReceipts(null);
            setLastUpdatedReceiptId(null);
            refetch().then(() => {
              console.log('✅ Receipts list refreshed successfully');
              setAnalyticsRefreshKey(k => k + 1);
            }).catch(err => {
              console.error('❌ Error refreshing receipts:', err);
            });
          }
          // Clear the trigger after a delay to allow multiple checks
          setTimeout(() => {
            localStorage.removeItem('receipts_refresh_trigger');
          }, 1000);
        }
      }
    }, 200); // Check every 200ms for faster response

    return () => {
      window.removeEventListener('receiptUpdated', handleReceiptUpdate, true);
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(checkInterval);
    };
  }, [isAuthenticated, authLoading, refetch]);

  // Handle receipts errors
  useEffect(() => {
    if (receiptsError) {
      console.error('❌ Receipts Error:', receiptsError.message);
      console.error('❌ Status:', receiptsError?.status || 'No status');
      
      // Check for different types of errors
      if (receiptsError.message?.includes('Authentication failed') || receiptsError.message?.includes('401') || receiptsError?.status === 401) {
        toast.error('Authentication expired. Please refresh the page or log in again.');
      } else if (receiptsError.message?.includes('Rate limit') || receiptsError?.status === 429) {
        toast.error('Too many requests. Please wait a moment and try again.');
        // Auto-retry after a longer delay for rate limiting
        setTimeout(() => {
          refetch();
        }, 10000);
      } else if (receiptsError.status === 404) {
        toast.error('Receipts endpoint not found. Please contact support.');
      } else if (receiptsError.message?.includes('Network error')) {
        toast.error('Network error. Please check your connection and try again.');
      } else {
        toast.error(`Failed to load receipts: ${receiptsError?.message || 'Unknown error'}`);
      }
    }
  }, [receiptsError, refetch]);

  // Show error state only for critical errors
  if (hasError && receiptsError && (receiptsError?.status === 401 || receiptsError?.status === 500)) {
    return (
      <PageWrapper contentClassName="flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Something went wrong</h1>
          <p className="text-gray-600 mb-6">Please reload the page.</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-purple-600 hover:bg-purple-700 text-white font-medium py-2 px-6 rounded-lg transition-colors"
          >
            Reload
          </button>
        </div>
      </PageWrapper>
    );
  }

  // Show loading state while AuthContext is initializing
  if (authLoading) {
    return (
      <PageWrapper contentClassName="flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading receipt capture...</p>
        </div>
      </PageWrapper>
    );
  }

  // Show message if not authenticated
  if (!isAuthenticated) {
    return (
      <PageWrapper contentClassName="flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <FileText className="w-6 h-6 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Authentication Required</h3>
          <p className="text-gray-600">Please log in to access your receipts.</p>
        </div>
      </PageWrapper>
    );
  }

  const handleReceiptSaved = async (created) => {
    if (created) {
      toast.success('Receipt captured successfully');
      await refetch();
    }
  };

  const handleReceiptClick = (receipt) => {
    // Open receipt in a new tab with receipt details
    const receiptUrl = `/receipt/${receipt.id}`;
    window.open(receiptUrl, '_blank');
  };

  const handleReceiptOpen = (e, receipt) => {
    e.stopPropagation(); // Prevent triggering the receipt click
    if (receipt.imageUrl) {
      // Open receipt in new tab
      window.open(receipt.imageUrl, '_blank');
      toast.success('Receipt opened in new tab');
    } else {
      toast.error('Receipt image not available');
    }
  };

  const onDeleteClick = (e, receipt) => {
    e.stopPropagation();
    if (!receipt?.id) return;
    
    // Open the delete confirmation dialog
    setReceiptToDelete(receipt);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!receiptToDelete?.id) return;
    
    setIsDeleting(true);
    try {
      const res = await ReceiptService.deleteReceipt(receiptToDelete.id);
      const message = res?.message || res?.data?.message || 'Receipt deleted successfully';
      toast.success(message);
      // Immediate UI updates
      setTempReceipts(prev => (Array.isArray(prev) ? prev.filter(r => r.id !== receiptToDelete.id) : prev));
      await refetch();
      // Refresh analytics without page reload
      setAnalyticsRefreshKey(k => k + 1);
      
      // Close dialog and reset state
      setDeleteDialogOpen(false);
      setReceiptToDelete(null);
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to delete receipt';
      toast.error(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setReceiptToDelete(null);
  };

  // Handle search results
  const handleSearchResults = (results, message) => {
    try {
      setSearchResults(results);
      setSearchMessage(message);
      setIsSearchMode(true);
      // Clear any error state when search succeeds
      setHasError(false);
    } catch (error) {
      console.error('Error handling search results:', error);
      // Don't let search result handling errors trigger the error boundary
    }
  };

  // Clear search and return to normal view
  const clearSearch = () => {
    setSearchResults([]);
    setSearchMessage('');
    setIsSearchMode(false);
    // Also clear any error state when clearing search
    setHasError(false);
  };

  return (
    <PageWrapper contentClassName="space-y-6 w-full">
        {/* Page Header */}
        <div>
          <h1 className="text-lg font-bold text-gray-900 mb-1">Receipt Capture</h1>
          <p className="text-gray-600 text-sm mb-0">
            Upload and manage your receipts with AI-powered extraction
          </p>
        </div>

        {/* Receipts Page Content Container */}
        <div 
          className="rounded-[24px] border border-gray-200 p-6 shadow-sm"
          style={{
            backgroundColor: 'rgba(107, 114, 128, 0.05)' // Grey with 5% opacity
          }}
        >
          <div className="space-y-6">
        {/* Unified search for both receipt ID and vendor name */}
        <UnifiedReceiptSearch onSearchResults={handleSearchResults} />

        {/* Receipt Analytics */}
        <ReceiptAnalytics refreshKey={analyticsRefreshKey} />

        <ReceiptUploader onUploadSuccess={handleReceiptSaved} />

            <div 
              className="relative rounded-[24px] overflow-hidden"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.5)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
              }}
            >
          {/* Shiny effect overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-[24px] pointer-events-none" />
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent rounded-t-[24px] pointer-events-none" />
          
        <Card className="relative z-10 bg-transparent shadow-none border-0">
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-2xl font-medium text-gray-700 tracking-tight">
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-gray-700" />
                {isSearchMode ? 'Search Results' : 'Recent Receipts'}
                {isSearchMode && (
                  <Button 
                    onClick={clearSearch} 
                    variant="outline" 
                    size="sm"
                    className="ml-2"
                  >
                    Clear Search
                  </Button>
                )}
              </div>
              {isSearchMode ? (
                <div className="text-sm text-gray-500">
                  {searchResults.length} results • {searchMessage}
                </div>
              ) : (
                allReceipts && allReceipts.length > 0 && (
                <div className="text-sm text-gray-500">
                  Page {currentPage} of {totalPages} • {allReceipts.length} receipts
                </div>
                )
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2.5">
              {isSearchMode ? (
                // Display search results
                searchResults.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-gray-500 mb-4">No receipts found matching your search.</p>
                    <p className="text-sm text-gray-400">Try a different vendor name or check your spelling.</p>
                  </div>
                ) : (
                  <AnimatePresence>
                    {searchResults.map(receipt => (
                      <motion.div
                        key={receipt.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center justify-between p-2.5 border rounded-lg hover:bg-slate-50 cursor-pointer transition-colors"
                        onClick={() => handleReceiptClick(receipt)}
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-slate-100 rounded-lg">
                            <FileText className="w-4 h-4 text-gray-600" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-0.5">
                              <h3 className="font-medium text-gray-900">{receipt.vendorName || 'Unknown Vendor'}</h3>
                              <Badge variant={receipt.processingStatus === 'completed' ? 'default' : 'secondary'}>
                                {receipt.processingStatus || 'pending'}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-3 text-sm text-gray-500">
                              <span className="flex items-center gap-1">
                                <DollarSign className="w-3.5 h-3.5" />
                                ${receipt.amount || '0.00'} {receipt.currency || 'USD'}
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5" />
                                {receipt.uploadDate ? format(new Date(receipt.uploadDate), 'MMM dd, yyyy') : 'Unknown date'}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => handleReceiptOpen(e, receipt)}
                            className="text-gray-500 hover:text-gray-700"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => onDeleteClick(e, receipt)}
                            className="text-red-500 hover:text-red-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                )
              ) : receiptsLoading ? (
                <SkeletonList rows={6} />
              ) : receiptsError ? (
                <div className="text-center py-8">
                  <div className="text-red-500 mb-4">
                    <FileText className="w-12 h-12 mx-auto" />
                  </div>
                  <p className="text-gray-600 mb-4">Failed to load receipts</p>
                  <Button onClick={refetch} variant="outline">
                    Retry
                  </Button>
                </div>
              ) : !(tempReceipts || receipts)?.length ? (
                <div className="text-center py-8">
                  <p className="text-gray-500 mb-4">No receipts processed yet.</p>
                  <p className="text-sm text-gray-400">Upload your first receipt to get started!</p>
                </div>
              ) : (
                <AnimatePresence>
                  {(tempReceipts || receipts).map(receipt => (
                    <motion.div
                      key={receipt.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="flex items-center justify-between p-2.5 border rounded-lg hover:bg-slate-50 cursor-pointer transition-colors"
                      onClick={() => handleReceiptClick(receipt)}
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-slate-100 rounded-lg">
                          <FileText className="w-4 h-4 text-gray-600" />
                        </div>
                        <div className="flex items-center gap-3 text-sm">
                          <span className="text-gray-500">{receipt.currency || 'USD'}</span>
                          {(receipt.amount ?? 0) > 0 && (
                            <span className="text-gray-900 font-semibold">{(receipt.amount).toFixed(2)}</span>
                          )}
                          {receipt.taxAmount > 0 && (
                            <>
                              <span className="text-gray-400">|</span>
                              <span className="text-xs text-gray-500">Tax: {(receipt.taxAmount).toFixed(2)}</span>
                            </>
                          )}
                          {receipt.tipAmount > 0 && (
                            <>
                              <span className="text-gray-400">|</span>
                              <span className="text-xs text-gray-500">Tip: {(receipt.tipAmount).toFixed(2)}</span>
                            </>
                          )}
                          <span className="text-gray-400">|</span>
                          <span className="text-gray-600 line-clamp-1 max-w-[26ch]">{receipt.vendorName || 'Unknown Vendor'}</span>
                          <span className="text-gray-400">|</span>
                          <span className="text-gray-600">{(() => { const d = new Date(receipt.date); return isNaN(d.getTime()) ? '-' : format(d, 'MMM d, yyyy'); })()}</span>
                          <span className="text-gray-400">|</span>
                          <span className="text-gray-600 capitalize">
                            {receipt.payment_method || 'cash'}
                          </span>
                          <span className="text-gray-400">|</span>
                          <span className="text-gray-600 capitalize">
                            {receipt.category || 'other'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-sm rounded-full px-3 py-1 ${
                          receipt.processingStatus === 'completed' ? 'bg-green-100 text-green-800' :
                          receipt.processingStatus === 'processing' ? 'bg-blue-100 text-blue-800' :
                          receipt.processingStatus === 'failed' ? 'bg-red-100 text-red-800' :
                          receipt.processingStatus === 'reviewed' ? 'bg-purple-100 text-purple-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {receipt.processingStatus || 'pending'}
                        </span>
                        {receipt.imageUrl && (
                          <button
                            onClick={(e) => handleReceiptOpen(e, receipt)}
                            className="p-1 hover:bg-gray-100 rounded transition-colors"
                            title="Open Receipt"
                          >
                  <FileText className="w-3.5 h-3.5 text-gray-500 hover:text-gray-700" />
                          </button>
                        )}
                        <button
                          onClick={(e) => onDeleteClick(e, receipt)}
                          className="p-1 hover:bg-red-50 rounded transition-colors"
                          title="Delete Receipt"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-red-500 hover:text-red-600" />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
              {receipts && receipts.length > 0 && (
                <div className="pt-2">
                  <Pagination 
                    page={currentPage}
                    onPrev={goToPrevPage}
                    onNext={goToNextPage}
                    disabledPrev={!hasPrevPage}
                    disabledNext={!hasNextPage}
                  />
                </div>
              )}
            </div>
          </CardContent>
        </Card>
        </div>
          </div>
        </div>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onOpenChange={(open) => {
          setDeleteDialogOpen(open);
          if (!open) {
            setReceiptToDelete(null);
            setIsDeleting(false);
          }
        }}>
          <DialogContent className="max-w-md bg-white rounded-2xl shadow-2xl border-0 p-0 overflow-hidden" showCloseButton={true}>
            {/* Header Section with Icon */}
            <div className="bg-gradient-to-br from-red-50 to-red-100/50 px-6 pt-8 pb-6">
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-lg mb-4 ring-4 ring-red-100/50">
                  <AlertTriangle className="w-8 h-8 text-red-600" />
                </div>
                <DialogTitle className="text-2xl font-bold text-gray-900 mb-2">
                  Delete Receipt?
                </DialogTitle>
                <DialogDescription className="text-gray-600 text-base">
                  This action cannot be undone
                </DialogDescription>
              </div>
            </div>

            {/* Content Section */}
            <div className="px-6 py-6 bg-white">
              <p className="text-gray-700 text-center mb-6">
                Are you sure you want to delete this receipt? All associated data will be permanently removed.
              </p>
              
              {/* Receipt Details Card */}
              {receiptToDelete && (
                <div className="bg-gradient-to-br from-gray-50 to-white border border-gray-200 rounded-xl p-5 mb-6 shadow-sm">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <FileText className="w-6 h-6 text-indigo-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-lg font-semibold text-gray-900 mb-2 truncate">
                        {receiptToDelete.vendorName || 'Unknown Vendor'}
                      </h4>
                      <div className="space-y-1.5">
                        {receiptToDelete.amount && (
                          <div className="flex items-center gap-2">
                            <DollarSign className="w-4 h-4 text-gray-400" />
                            <span className="text-base font-semibold text-gray-900">
                              {receiptToDelete.currency || 'USD'} {typeof receiptToDelete.amount === 'number' ? receiptToDelete.amount.toFixed(2) : receiptToDelete.amount}
                            </span>
                          </div>
                        )}
                        {receiptToDelete.date && (
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-gray-400" />
                            <span className="text-sm text-gray-600">
                              {(() => {
                                const d = new Date(receiptToDelete.date);
                                return isNaN(d.getTime()) ? 'Unknown date' : format(d, 'MMM d, yyyy');
                              })()}
                            </span>
                          </div>
                        )}
                        {receiptToDelete.category && (
                          <div className="flex items-center gap-2">
                            <Tag className="w-4 h-4 text-gray-400" />
                            <span className="text-sm text-gray-600 capitalize">
                              {receiptToDelete.category}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer with Buttons */}
            <div className="px-6 pb-6 pt-4 bg-gray-50/50 border-t border-gray-100">
              <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
                <Button
                  variant="outline"
                  onClick={handleDeleteCancel}
                  disabled={isDeleting}
                  className="bg-white hover:bg-gray-50 text-gray-700 border-gray-300 hover:border-gray-400 font-medium px-6 py-2.5 rounded-lg transition-all duration-200 shadow-sm hover:shadow"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleDeleteConfirm}
                  disabled={isDeleting}
                  className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white font-medium px-6 py-2.5 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete Receipt
                    </>
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

    </PageWrapper>
  );
}
