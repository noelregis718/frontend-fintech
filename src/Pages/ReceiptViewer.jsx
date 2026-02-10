import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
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
import DatePicker from '../components/ui/date-picker';
import { ReceiptService } from '../services/api/receiptService';
import { toast } from 'react-hot-toast';
import { motion } from 'framer-motion';

export default function ReceiptViewer() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    vendorName: '',
    amount: '',
    category: '',
    date: '',
    taxAmount: '',
    tipAmount: '',
    notes: ''
  });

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
        // Prefill form
        setForm({
          vendorName: receiptData.vendorName || '',
          amount: receiptData.amount ?? '',
          category: receiptData.category || '',
          date: receiptData.date ? new Date(receiptData.date).toISOString().slice(0, 10) : '',
          taxAmount: receiptData.taxAmount ?? '',
          tipAmount: receiptData.tipAmount ?? '',
          notes: receiptData.notes || ''
        });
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

  const handleChange = (field) => (e) => {
    setForm(prev => ({ ...prev, [field]: e.target.value }));
  };

  const handleSave = async () => {
    if (!id) return;
    try {
      setSaving(true);
      const payload = {
        // Accept both canonical and alias keys
        vendorName: form.vendorName || undefined,
        merchant: form.vendorName || undefined,
        amount: form.amount !== '' ? Number(form.amount) : undefined,
        total: form.amount !== '' ? Number(form.amount) : undefined,
        category: form.category || undefined,
        date: form.date || undefined,
        taxAmount: form.taxAmount !== '' ? Number(form.taxAmount) : undefined,
        tipAmount: form.tipAmount !== '' ? Number(form.tipAmount) : undefined,
        notes: form.notes || undefined
      };
      const res = await ReceiptService.patchReceipt(id, payload);
      const updated = res?.data || res;
      const message = res?.message || res?.data?.message || 'Receipt metadata updated successfully';
      toast.success(message);

      // Always reload from API to ensure we display canonical values and types
      await fetchReceipt();

      // Refresh the receipts page (parent window if opened in new tab, or current window)
      setTimeout(() => {
        if (window.opener && !window.opener.closed) {
          // We're in a new tab - refresh the parent window's receipts page
          try {
            window.opener.location.href = '/receipts';
            setTimeout(() => {
              if (!window.opener.closed) {
                window.opener.location.reload();
              }
            }, 300);
          } catch (e) {
            console.log('Could not access parent window');
          }
        } else {
          // We're in the same window - navigate to receipts and reload
          navigate('/receipts');
          setTimeout(() => {
            window.location.reload();
          }, 300);
        }
      }, 500); // Small delay to show the success toast
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to update receipt';
      toast.error(msg);
    } finally {
      setSaving(false);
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
      <div className="min-h-screen p-6 bg-[#f2ebfa] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-indigo-600" />
          <p className="text-gray-600">Loading receipt...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen p-6 bg-[#f2ebfa] flex items-center justify-center">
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
      <div className="min-h-screen p-6 bg-[#f2ebfa] flex items-center justify-center">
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
    <div className="min-h-screen p-6 bg-[#f2ebfa]">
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
            </div>
          </div>
          <Button onClick={handleOpenReceipt} variant="outline">
            <FileText className="w-4 h-4 mr-2" />
            Open Receipt
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Receipt Image */}
          <motion.div
            whileHover={{
              y: -5,
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)"
            }}
            transition={{
              duration: 0.3,
              ease: "easeInOut"
            }}
            className="h-full"
          >
            <Card className="bg-white shadow-xl border-0 h-full">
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
          </motion.div>

          {/* Receipt Details */}
          <motion.div
            whileHover={{
              y: -5,
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)"
            }}
            transition={{
              duration: 0.3,
              ease: "easeInOut"
            }}
            className="h-full"
          >
            <Card className="bg-white shadow-xl border-0 h-full">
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
                  <Badge className={`${receipt.processingStatus === 'completed' ? 'bg-green-100 text-green-800' :
                    receipt.processingStatus === 'processing' ? 'bg-blue-100 text-blue-800' :
                      receipt.processingStatus === 'failed' ? 'bg-red-100 text-red-800' :
                        receipt.processingStatus === 'reviewed' ? 'bg-purple-100 text-purple-800' :
                          'bg-yellow-100 text-yellow-800'
                    }`}>
                    {receipt.processingStatus || 'pending'}
                  </Badge>
                </div>

                {/* Amount */}
                {(() => { const val = typeof receipt.amount === 'number' ? receipt.amount : parseFloat(receipt.amount) || 0; return val > 0; })() && (
                  <div className="flex items-center gap-3">
                    <DollarSign className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="text-sm text-gray-500">Amount</p>
                      <p className="text-lg font-semibold text-gray-900">
                        {receipt.currency || 'USD'} {(() => { const n = typeof receipt.amount === 'number' ? receipt.amount : parseFloat(receipt.amount) || 0; return n.toFixed(2); })()}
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
                {(() => { const val = typeof receipt.taxAmount === 'number' ? receipt.taxAmount : parseFloat(receipt.taxAmount) || 0; return val > 0; })() && (
                  <div className="flex items-center gap-3">
                    <DollarSign className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="text-sm text-gray-500">Tax Amount</p>
                      <p className="font-medium text-gray-900">
                        {receipt.currency || 'USD'} {(() => { const n = typeof receipt.taxAmount === 'number' ? receipt.taxAmount : parseFloat(receipt.taxAmount) || 0; return n.toFixed(2); })()}
                      </p>
                    </div>
                  </div>
                )}

                {/* Tip Amount */}
                {(() => { const val = typeof receipt.tipAmount === 'number' ? receipt.tipAmount : parseFloat(receipt.tipAmount) || 0; return val > 0; })() && (
                  <div className="flex items-center gap-3">
                    <DollarSign className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="text-sm text-gray-500">Tip Amount</p>
                      <p className="font-medium text-gray-900">
                        {receipt.currency || 'USD'} {(() => { const n = typeof receipt.tipAmount === 'number' ? receipt.tipAmount : parseFloat(receipt.tipAmount) || 0; return n.toFixed(2); })()}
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
          </motion.div>

          {/* Edit Metadata */}
          <motion.div
            whileHover={{
              y: -5,
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)"
            }}
            transition={{
              duration: 0.3,
              ease: "easeInOut"
            }}
            className="lg:col-span-2"
          >
            <Card className="bg-white shadow-xl border-0">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-indigo-600" />
                  Edit Metadata
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label className="text-gray-700">Merchant</Label>
                    <Input value={form.vendorName} onChange={handleChange('vendorName')} placeholder="Vendor name" />
                  </div>
                  <div>
                    <Label className="text-gray-700">Total</Label>
                    <Input type="number" step="0.01" value={form.amount} onChange={handleChange('amount')} placeholder="0.00" />
                  </div>
                  <div>
                    <Label className="text-gray-700">Category</Label>
                    <Input value={form.category} onChange={handleChange('category')} placeholder="e.g. dining" />
                  </div>
                  <div>
                    <Label className="text-gray-700">Date</Label>
                    <DatePicker value={form.date} onChange={handleChange('date')} placeholder="Select date" />
                  </div>
                  <div>
                    <Label className="text-gray-700">Tax</Label>
                    <Input type="number" step="0.01" value={form.taxAmount} onChange={handleChange('taxAmount')} placeholder="0.00" />
                  </div>
                  <div>
                    <Label className="text-gray-700">Tip</Label>
                    <Input type="number" step="0.01" value={form.tipAmount} onChange={handleChange('tipAmount')} placeholder="0.00" />
                  </div>
                  <div className="md:col-span-3">
                    <Label className="text-gray-700">Notes</Label>
                    <Input value={form.notes} onChange={handleChange('notes')} placeholder="Optional notes" />
                  </div>
                </div>
                <div className="mt-4 flex justify-end">
                  <Button onClick={handleSave} disabled={saving}>
                    {saving ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
