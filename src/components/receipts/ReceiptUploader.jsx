import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Loader2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import DatePicker from '../ui/date-picker';
import { ReceiptService } from '../../services/api/receiptService';

const ReceiptUploader = ({ onUploadSuccess }) => {
    const [isProcessing, setIsProcessing] = useState(false);
    const [fileName, setFileName] = useState('');
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState('');
    const [extractedData, setExtractedData] = useState(null);
    const [confidence, setConfidence] = useState(null);
    const [isDataExtracted, setIsDataExtracted] = useState(false);
    const [pollingInterval, setPollingInterval] = useState(null);
    const [hasUserEdits, setHasUserEdits] = useState(false);
    const hasUserEditsRef = useRef(false);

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

        const allowedTypes = ['image/png', 'image/jpeg', 'application/pdf'];
        if (!allowedTypes.includes(file.type)) {
            toast.error('Please select a PNG, JPG, or PDF file.');
            return;
        }

        const maxSize = 10 * 1024 * 1024;
        if (file.size > maxSize) {
            toast.error('File size must be less than 10MB.');
            return;
        }

        setSelectedFile(file);
        setFileName(file.name);
        const url = URL.createObjectURL(file);
        setPreviewUrl(url);

        const today = new Date().toISOString().slice(0, 10);
        setExtractedData({ vendor_name: '', amount: 0, date: today, category: 'other', payment_method: 'cash' });
        setHasUserEdits(false);
        hasUserEditsRef.current = false;
    };

    const resetSelection = () => {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        if (pollingInterval) clearInterval(pollingInterval);
        setSelectedFile(null);
        setPreviewUrl('');
        setFileName('');
        setExtractedData(null);
        setConfidence(null);
        setIsDataExtracted(false);
        setPollingInterval(null);
        setHasUserEdits(false);
        hasUserEditsRef.current = false;
    };

    const handleFormFieldChange = (field, value) => {
        setHasUserEdits(true);
        hasUserEditsRef.current = true;
        setExtractedData(prev => ({ ...prev, [field]: value }));
    };

    const pollForOCRCompletion = (receiptId) => {
        let attempts = 0;
        const maxAttempts = 30;

        const interval = setInterval(async () => {
            attempts++;
            try {
                const response = await ReceiptService.getReceiptById(receiptId);
                const receipt = response?.data || response;

                if (receipt && receipt.processingStatus === 'completed') {
                    clearInterval(interval);
                    setPollingInterval(null);

                    if (!hasUserEditsRef.current) {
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
                        setExtractedData(extractedInfo);
                        setIsDataExtracted(true);
                        setConfidence(receipt.confidence ?? receipt.ocrConfidence ?? 0.8);
                        toast.success('Data extraction completed');
                    } else {
                        toast.success('Data extraction completed. Your manual edits have been preserved');
                    }
                } else if (receipt && receipt.processingStatus === 'failed') {
                    clearInterval(interval);
                    setPollingInterval(null);
                    toast.error('Data extraction failed. Please try again.');
                } else if (attempts >= maxAttempts) {
                    clearInterval(interval);
                    setPollingInterval(null);
                    toast('Data extraction is taking longer than expected. Please check back later.', { icon: '⚠️' });
                }
            } catch (error) {
                if (attempts >= maxAttempts) {
                    clearInterval(interval);
                    setPollingInterval(null);
                    toast.error('Failed to check extraction status.');
                }
            }
        }, 1000);

        setPollingInterval(interval);
    };

    const extractData = async () => {
        if (!selectedFile) return;
        setIsProcessing(true);
        setHasUserEdits(false);
        hasUserEditsRef.current = false;
        try {
            const metadata = {
                vendorName: extractedData?.vendor_name || '',
                amount: extractedData?.amount || 0,
                taxAmount: extractedData?.taxAmount || 0,
                tipAmount: extractedData?.tipAmount || 0,
                date: extractedData?.date || new Date().toISOString().slice(0, 10),
                currency: 'USD',
                mimeType: selectedFile.type || 'image/jpeg'
            };

            const response = await ReceiptService.uploadReceipt(selectedFile, metadata);
            const receipt = response?.data || {};

            if (receipt && receipt.id) {
                const initialData = {
                    vendor_name: receipt.vendorName || receipt.vendor_name || '',
                    amount: parseFloat(receipt.amount || 0),
                    taxAmount: receipt.taxAmount || 0,
                    tipAmount: receipt.tipAmount || 0,
                    date: (receipt.uploadDate || receipt.createdAt) ? new Date(receipt.uploadDate || receipt.createdAt).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
                    category: receipt.category || 'other',
                    payment_method: receipt.payment_method || 'cash',
                    receiptId: receipt.id
                };
                setExtractedData(initialData);

                if (receipt.processingStatus === 'completed') {
                    setIsDataExtracted(true);
                    setConfidence(receipt.confidence ?? receipt.ocrConfidence ?? 0.8);
                    toast.success('Receipt uploaded and data extracted successfully');
                } else {
                    toast('Receipt uploaded. Extracting data...', { icon: 'ℹ️' });
                    pollForOCRCompletion(receipt.id);
                }
            }
        } catch (error) {
            toast.error('Failed to upload receipt. Please try again.');
        } finally {
            setIsProcessing(false);
        }
    };

    const saveReceipt = async () => {
        if (!extractedData) return;
        setIsProcessing(true);
        try {
            const safeDate = extractedData.date && !isNaN(Date.parse(extractedData.date))
                ? extractedData.date
                : new Date().toISOString().slice(0, 10);

            const dataToSave = {
                vendorName: extractedData.vendor_name,
                amount: extractedData.amount,
                taxAmount: extractedData.taxAmount || 0,
                tipAmount: extractedData.tipAmount || 0,
                date: safeDate,
                category: extractedData.category || 'other',
                payment_method: extractedData.payment_method || 'cash',
                currency: 'USD'
            };

            if (extractedData.receiptId) {
                await ReceiptService.updateReceipt(extractedData.receiptId, dataToSave);
                toast.success('Receipt updated successfully');
                resetSelection();
                setTimeout(() => window.location.reload(), 500);
            } else if (selectedFile) {
                const response = await ReceiptService.uploadReceipt(selectedFile, { ...dataToSave, mimeType: selectedFile.type });
                if (response?.data) {
                    onUploadSuccess(response.data);
                    resetSelection();
                    toast.success('Receipt saved successfully');
                }
            }
        } catch (error) {
            toast.error('Failed to save receipt. Please try again.');
        } finally {
            setIsProcessing(false);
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
                <CardHeader className="p-0 mb-6">
                    <CardTitle className="text-slate-900 text-lg font-bold tracking-tight">
                        Capture Receipt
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
                                    <div className="space-y-2">
                                        <p className="mb-2 text-sm text-slate-900 font-black">Click to upload receipt</p>
                                        <p className="text-[13px] text-slate-500 font-medium tracking-tight">PNG, JPG, or PDF (MAX. 10MB)</p>
                                    </div>
                                    <div className="mt-4">
                                        <span className="inline-flex items-center justify-center h-10 px-5 rounded-md bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-sm font-medium">Choose File</span>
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
                                    <div className="border rounded-lg bg-gray-50 p-6">
                                        {selectedFile?.type === 'application/pdf' ? (
                                            <div className="flex flex-col items-center justify-center h-[440px] text-center">
                                                <p className="text-lg font-semibold text-gray-700 mb-2">PDF Document</p>
                                                <p className="text-sm text-gray-500 mb-4">{fileName}</p>
                                                <a href={previewUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">Open PDF</a>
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
                                            <Badge className="bg-blue-100 text-blue-800"><Loader2 className="w-3 h-3 mr-1 animate-spin" />Extracting...</Badge>
                                        ) : confidence != null ? (
                                            <Badge className="bg-yellow-100 text-gray-800">{Math.round(confidence * 100)}% Confidence</Badge>
                                        ) : null}
                                    </div>

                                    <div className="space-y-5">
                                        <div className="space-y-2">
                                            <Label>Vendor</Label>
                                            <Input value={extractedData?.vendor_name || ''} onChange={(e) => handleFormFieldChange('vendor_name', e.target.value)} className="bg-gray-100 border-gray-200" />
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <Label>Amount ($)</Label>
                                                <Input type="number" value={extractedData?.amount ?? 0} onChange={(e) => handleFormFieldChange('amount', parseFloat(e.target.value || '0'))} className="bg-gray-100 border-gray-200" />
                                            </div>
                                            <div className="space-y-2">
                                                <Label>Date</Label>
                                                <DatePicker value={extractedData?.date || ''} onChange={(val) => handleFormFieldChange('date', val)} placeholder="Select date" className="bg-gray-100 border-gray-200" />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <Label>Category</Label>
                                                <Select value={extractedData?.category || 'other'} onValueChange={(v) => handleFormFieldChange('category', v)}>
                                                    <SelectTrigger className="bg-gray-100 border-gray-200"><SelectValue /></SelectTrigger>
                                                    <SelectContent>
                                                        {['other', 'food', 'transport', 'entertainment', 'bills', 'shopping', 'health', 'education'].map((c) => (
                                                            <SelectItem key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                            <div className="space-y-2">
                                                <Label>Payment Method</Label>
                                                <Select value={extractedData?.payment_method || 'cash'} onValueChange={(v) => handleFormFieldChange('payment_method', v)}>
                                                    <SelectTrigger className="bg-gray-100 border-gray-200"><SelectValue /></SelectTrigger>
                                                    <SelectContent>
                                                        {['cash', 'card', 'digital'].map((m) => (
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
                                <Button onClick={extractData} disabled={isProcessing || !selectedFile} className="bg-slate-900 text-white font-black uppercase text-[10px] tracking-widest transition-all shadow-lg active:scale-95">
                                    {isProcessing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                                    {isProcessing ? 'Processing' : 'Extract Data'}
                                </Button>
                                <Button type="button" onClick={resetSelection} variant="secondary" className="bg-gray-200 text-gray-900">Cancel</Button>
                                <Button onClick={saveReceipt} disabled={isProcessing || !selectedFile} variant="secondary" className="bg-gray-200 text-gray-900 ml-auto">
                                    {isDataExtracted ? 'Update Receipt' : 'Save Receipt & Create Transaction'}
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </motion.div>
    );
};

export default ReceiptUploader;
