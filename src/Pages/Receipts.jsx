import React, { useState, useEffect } from 'react';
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
import { FileText, Upload, Camera, Loader2, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Pagination from '../components/common/Pagination';
import SkeletonList from '../components/common/SkeletonList';
import { format } from 'date-fns';
import { useReceipts } from '../hooks/useReceipts';
import { toast } from 'react-hot-toast';

const ReceiptUploader = ({ onUploadSuccess }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [fileName, setFileName] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [extractedData, setExtractedData] = useState(null);
  const [confidence, setConfidence] = useState(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setSelectedFile(file);
    setFileName(file.name);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setFileUrl(url);
    // Initialize editable fields so user can save without running OCR
    const today = new Date().toISOString().slice(0, 10);
    setExtractedData({ vendor_name: '', amount: 0, date: today, category: 'other', payment_method: 'cash' });
  };

  const resetSelection = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl('');
    setFileName('');
    setFileUrl('');
    setExtractedData(null);
    setConfidence(null);
  };

  const extractData = async () => {
    if (!selectedFile) return;
    setIsProcessing(true);
    try {
      const toBase64 = (file) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const base64 = await toBase64(selectedFile);
      const today = new Date().toISOString().slice(0, 10);
      const res = await ReceiptService.uploadReceipt({
        image: base64,
        metadata: { filename: selectedFile.name, upload_source: 'web' }
      });
      const payload = res?.data?.data || {};
      setFileUrl(payload?.image_url || '');
      const output = payload?.extracted_data || null;
      if (output) {
        const normalized = {
          vendor_name: output.vendor || output.vendor_name || '',
          amount: typeof output.total_amount === 'number' ? output.total_amount : (output.amount ?? 0),
          date: output.date || today,
          category: output.category || 'other',
          payment_method: output.payment_method || 'cash'
        };
        setExtractedData(prev => ({ ...(prev || {}), ...normalized }));
        setConfidence(payload?.confidence_score || 0.8);
        toast.success('Data extracted successfully!');
      }
    } catch (error) {
      console.error('Error processing receipt:', error);
      toast.error('Failed to extract data from receipt. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const saveReceipt = async () => {
    if (!extractedData || !fileUrl) return;
    setIsProcessing(true);
    try {
      const safeDate = extractedData.date && !isNaN(Date.parse(extractedData.date))
        ? extractedData.date
        : new Date().toISOString().slice(0, 10);
      const res = await ReceiptService.uploadReceipt({
        vendor_name: extractedData.vendor_name,
        amount: extractedData.amount,
        date: safeDate,
        category: extractedData.category,
        payment_method: extractedData.payment_method,
        image_url: fileUrl,
        confidence_score: confidence
      });
      
      if (res?.data?.data) {
        onUploadSuccess(res.data.data);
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
    <Card className="bg-white rounded-2xl shadow-sm border-0">
      <CardHeader className="pb-0">
        <CardTitle className="flex items-center gap-3 text-xl text-gray-900">
          <Camera className="w-6 h-6 text-indigo-600" />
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
                  <p className="text-xl font-semibold text-gray-800">Upload Receipt Image</p>
                  <p className="text-sm text-gray-500">PNG, JPG up to 10MB</p>
                </div>
                <div className="mt-4">
                  <span className="inline-block">
                    <span className="inline-flex items-center justify-center h-10 px-5 rounded-md bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-sm font-medium">Choose File</span>
                  </span>
                </div>
                <input id="receipt-upload" type="file" className="hidden" onChange={handleFileChange} accept="image/png, image/jpeg" />
              </div>
            </div>
          </label>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div>
                <div className="text-gray-700 font-semibold mb-3">Receipt Preview</div>
                <div className="border rounded-xl bg-gray-50 p-6">
                  <img src={previewUrl} alt="Receipt preview" className="mx-auto max-h-[440px] object-contain" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="text-gray-700 font-semibold">Extracted Data</div>
                  {confidence != null && (
                    <Badge className="bg-yellow-100 text-gray-800">{Math.round((confidence || 0.8) * 100)}% Confidence</Badge>
                  )}
                </div>

                <div className="space-y-5">
                  <div className="space-y-2">
                    <Label>Vendor</Label>
                    <Input
                      value={extractedData?.vendor_name || ''}
                      onChange={(e) => setExtractedData({ ...extractedData, vendor_name: e.target.value })}
                      className="bg-gray-100 border-gray-200 focus:border-gray-200 focus:ring-0"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Amount ($)</Label>
                      <Input
                        type="number"
                        value={extractedData?.amount ?? 0}
                        onChange={(e) => setExtractedData({ ...extractedData, amount: parseFloat(e.target.value || '0') })}
                        className="bg-gray-100 border-gray-200 focus:border-gray-200 focus:ring-0"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Date</Label>
                      <Input
                        type="date"
                        value={extractedData?.date || ''}
                        onChange={(e) => setExtractedData({ ...extractedData, date: e.target.value })}
                        className="bg-gray-100 border-gray-200 focus:border-gray-200 focus:ring-0"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Category</Label>
                      <Select
                        value={extractedData?.category || 'other'}
                        onValueChange={(v) => setExtractedData({ ...extractedData, category: v })}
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
                        onValueChange={(v) => setExtractedData({ ...extractedData, payment_method: v })}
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
              <Button onClick={extractData} disabled={isProcessing} variant="secondary" className="bg-gray-200 hover:bg-gray-300 text-gray-900">
                {isProcessing && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Extract Data
              </Button>
              <Button type="button" onClick={resetSelection} variant="secondary" className="bg-gray-200 hover:bg-gray-300 text-gray-900">
                Cancel
              </Button>
              <Button onClick={saveReceipt} disabled={isProcessing || !selectedFile} variant="secondary" className="bg-gray-200 hover:bg-gray-300 text-gray-900 ml-auto">
                Save Receipt & Create Transaction
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default function ReceiptsPage() {
  // Get authentication state from AuthContext
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  
  // State for upload modal
  const [showUploadModal, setShowUploadModal] = useState(false);
  
  // Use the hook for backend integration - only execute when authenticated
  const { 
    receipts, 
    loading: receiptsLoading, 
    error: receiptsError, 
    uploadReceipt, 
    updateReceipt,
    deleteReceipt,
    createTransactionFromReceipt,
    refetch 
  } = useReceipts({}, isAuthenticated);

  // Show loading state while AuthContext is initializing
  if (authLoading) {
    return (
      <div className="min-h-screen p-6 bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading receipt capture...</p>
        </div>
      </div>
    );
  }

  // Show message if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen p-6 bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <FileText className="w-6 h-6 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Authentication Required</h3>
          <p className="text-gray-600">Please log in to access your receipts.</p>
        </div>
      </div>
    );
  }



  // Trigger receipts fetch when authentication becomes available
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      // Add a longer delay to prevent rate limiting
      const timeoutId = setTimeout(() => {
        refetch();
      }, 2000);
      
      return () => clearTimeout(timeoutId);
    }
  }, [isAuthenticated, authLoading, refetch]);

  // Handle receipts errors
  useEffect(() => {
    if (receiptsError) {
      console.error('❌ Receipts Error:', receiptsError.message);
      console.error('❌ Status:', receiptsError?.response?.status || 'No status');
      
      // Check for different types of errors
      if (receiptsError.message?.includes('Authentication failed') || receiptsError.message?.includes('401') || receiptsError?.response?.status === 401) {
        toast.error('Authentication expired. Please refresh the page or log in again.');
      } else if (receiptsError.message?.includes('Rate limit') || receiptsError?.response?.status === 429) {
        toast.error('Too many requests. Please wait a moment and try again.');
        // Auto-retry after a longer delay for rate limiting
        setTimeout(() => {
          refetch();
        }, 10000);
      } else if (receiptsError.request && !receiptsError.response) {
        // Network/CORS error
        toast.error('Network error. Please check your connection and try again.');
      } else {
        toast.error(`Failed to load receipts: ${receiptsError?.response?.data?.message || receiptsError?.message || 'Unknown error'}`);
      }
    }
  }, [receiptsError, refetch]);



  const handleReceiptSaved = async (created) => {
    if (created) {
      toast.success('Receipt uploaded successfully!');
      await refetch();
    }
  };

  return (
    <div className="min-h-screen p-6 bg-slate-50">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Receipt Capture</h1>
            <p className="text-gray-600 mt-2">
              Upload and manage your receipts with AI-powered extraction
            </p>
          </div>
          <Button onClick={() => setShowUploadModal(true)} className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white">
            <Upload className="w-4 h-4" />
            Upload Receipt
          </Button>
        </div>



        <ReceiptUploader onUploadSuccess={handleReceiptSaved} />

        <Card className="bg-white shadow-sm border-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-gray-900">
              <FileText className="w-5 h-5 text-indigo-600" />
              Recent Receipts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {receiptsLoading ? (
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
              ) : receipts.length === 0 ? (
                <p className="text-center text-gray-500 py-8">No receipts processed yet.</p>
              ) : (
                <AnimatePresence>
                  {receipts.map(receipt => (
                    <motion.div
                      key={receipt.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-slate-50"
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-slate-100 rounded-lg">
                          <FileText className="w-5 h-5 text-gray-600" />
                        </div>
                        <div className="flex items-center gap-6 text-sm">
                          <span className="text-gray-500">$</span>
                          <span className="text-gray-900 font-semibold">{(receipt.amount ?? 0).toFixed(2)}</span>
                          <span className="text-gray-400">|</span>
                          <span className="text-gray-600">{(() => { const d = new Date(receipt.date); return isNaN(d.getTime()) ? '-' : format(d, 'MMM d, yyyy'); })()}</span>
                          <span className="bg-slate-100 text-gray-800 rounded-full px-3 py-1 capitalize">{receipt.category || 'other'}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="bg-yellow-100 text-gray-800 text-sm rounded-full px-3 py-1">
                          {Math.round(((receipt.ocr_confidence ?? 0.8) * 100))}%
                        </span>
                        <FileText className="w-4 h-4 text-gray-500" />
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
              <div className="pt-2">
                <Pagination onPrev={() => {}} onNext={() => {}} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
