import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { 
  FileText, 
  ArrowLeft, 
  Download, 
  Calendar, 
  DollarSign, 
  Building2,
  Tag,
  CreditCard,
  Loader2
} from 'lucide-react';
import { format } from 'date-fns';
import { useAuth } from '../services/auth/AuthContext';
import { ReceiptService } from '../services/api/receiptService';
import { toast } from 'react-hot-toast';

export default function ReceiptViewer() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login');
      return;
    }

    if (id && isAuthenticated) {
      fetchReceipt();
    }
  }, [id, isAuthenticated, authLoading, navigate]);

  const fetchReceipt = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await ReceiptService.getReceiptById(id);
      const receiptData = response?.data || response;
      
      if (receiptData) {
        setReceipt(receiptData);
      } else {
        setError('Receipt not found');
      }
    } catch (err) {
      console.error('Error fetching receipt:', err);
      setError('Failed to load receipt');
      toast.error('Failed to load receipt');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenReceipt = () => {
    if (receipt?.imageUrl) {
      // Open receipt in new tab
      window.open(receipt.imageUrl, '_blank');
      toast.success('Receipt opened in new tab');
    } else {
      toast.error('Receipt image not available');
    }
  };

  const handleBack = () => {
    navigate('/receipts');
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen p-6 bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-indigo-600" />
          <p className="text-gray-600">Loading receipt...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen p-6 bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <FileText className="w-8 h-8 text-red-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Error Loading Receipt</h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button onClick={handleBack} variant="outline">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Receipts
          </Button>
        </div>
      </div>
    );
  }

  if (!receipt) {
    return (
      <div className="min-h-screen p-6 bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <FileText className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Receipt Not Found</h3>
          <p className="text-gray-600 mb-4">The requested receipt could not be found.</p>
          <Button onClick={handleBack} variant="outline">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Receipts
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 bg-slate-50">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button onClick={handleBack} variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Receipts
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Receipt Details</h1>
              <p className="text-gray-600">Receipt ID: {receipt.id}</p>
            </div>
          </div>
          <Button onClick={handleOpenReceipt} variant="outline">
            <FileText className="w-4 h-4 mr-2" />
            Open Receipt
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Receipt Image */}
          <Card className="bg-white shadow-sm border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                Receipt Image
              </CardTitle>
            </CardHeader>
            <CardContent>
              {receipt.imageUrl ? (
                <div className="border rounded-lg overflow-hidden">
                  <img 
                    src={receipt.imageUrl} 
                    alt="Receipt" 
                    className="w-full h-auto max-h-[500px] object-contain"
                  />
                </div>
              ) : (
                <div className="flex items-center justify-center h-64 bg-gray-50 rounded-lg">
                  <div className="text-center">
                    <FileText className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                    <p className="text-gray-500">No image available</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Receipt Details */}
          <Card className="bg-white shadow-sm border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                Receipt Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Status */}
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Status</span>
                <Badge className={`${
                  receipt.processingStatus === 'completed' ? 'bg-green-100 text-green-800' :
                  receipt.processingStatus === 'processing' ? 'bg-blue-100 text-blue-800' :
                  receipt.processingStatus === 'failed' ? 'bg-red-100 text-red-800' :
                  receipt.processingStatus === 'reviewed' ? 'bg-purple-100 text-purple-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {receipt.processingStatus || 'pending'}
                </Badge>
              </div>

              {/* Amount */}
              {(receipt.amount ?? 0) > 0 && (
                <div className="flex items-center gap-3">
                  <DollarSign className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Amount</p>
                    <p className="text-lg font-semibold text-gray-900">
                      {receipt.currency || 'USD'} {(receipt.amount).toFixed(2)}
                    </p>
                  </div>
                </div>
              )}

              {/* Vendor */}
              {receipt.vendorName && (
                <div className="flex items-center gap-3">
                  <Building2 className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Vendor</p>
                    <p className="font-medium text-gray-900">{receipt.vendorName}</p>
                  </div>
                </div>
              )}

              {/* Date */}
              {receipt.date && (
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Date</p>
                    <p className="font-medium text-gray-900">
                      {(() => { 
                        const d = new Date(receipt.date); 
                        return isNaN(d.getTime()) ? '-' : format(d, 'MMM d, yyyy'); 
                      })()}
                    </p>
                  </div>
                </div>
              )}

              {/* Category */}
              {receipt.category && (
                <div className="flex items-center gap-3">
                  <Tag className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Category</p>
                    <p className="font-medium text-gray-900 capitalize">{receipt.category}</p>
                  </div>
                </div>
              )}

              {/* Payment Method */}
              {receipt.payment_method && (
                <div className="flex items-center gap-3">
                  <CreditCard className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Payment Method</p>
                    <p className="font-medium text-gray-900 capitalize">{receipt.payment_method}</p>
                  </div>
                </div>
              )}

              {/* Tax Amount */}
              {(receipt.taxAmount ?? 0) > 0 && (
                <div className="flex items-center gap-3">
                  <DollarSign className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Tax Amount</p>
                    <p className="font-medium text-gray-900">
                      {receipt.currency || 'USD'} {(receipt.taxAmount).toFixed(2)}
                    </p>
                  </div>
                </div>
              )}

              {/* Tip Amount */}
              {(receipt.tipAmount ?? 0) > 0 && (
                <div className="flex items-center gap-3">
                  <DollarSign className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Tip Amount</p>
                    <p className="font-medium text-gray-900">
                      {receipt.currency || 'USD'} {(receipt.tipAmount).toFixed(2)}
                    </p>
                  </div>
                </div>
              )}

              {/* Upload Date */}
              {receipt.uploadDate && (
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Uploaded</p>
                    <p className="font-medium text-gray-900">
                      {(() => { 
                        const d = new Date(receipt.uploadDate); 
                        return isNaN(d.getTime()) ? '-' : format(d, 'MMM d, yyyy h:mm a'); 
                      })()}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
