import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { useAuth } from '../services/auth/AuthContext';
import { useReceipts } from '../hooks/useReceipts';
import { useDataRefresh } from '../hooks/useDataRefresh';
import { ReceiptService } from '../services/api/receiptService';
import PageWrapper from '../components/layout/PageWrapper';

// Extracted Components
import ReceiptSearch from '../components/receipts/ReceiptSearch';
import ReceiptAnalytics from '../components/receipts/ReceiptAnalytics';
import ReceiptUploader from '../components/receipts/ReceiptUploader';
import ReceiptList from '../components/receipts/ReceiptList';
import DeleteReceiptDialog from '../components/receipts/DeleteReceiptDialog';

export default function ReceiptsPage() {
  const { isAuthenticated, loading: authLoading } = useAuth();

  // Page State
  const [searchResults, setSearchResults] = useState([]);
  const [isSearchMode, setIsSearchMode] = useState(false);
  const [searchMessage, setSearchMessage] = useState('');
  const [tempReceipts, setTempReceipts] = useState(null);
  const [analyticsRefreshKey, setAnalyticsRefreshKey] = useState(0);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [receiptToDelete, setReceiptToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Data Hook
  const {
    receipts = [],
    allReceipts = [],
    loading: receiptsLoading = false,
    error: receiptsError = null,
    refetch = () => Promise.resolve(),
    currentPage = 1,
    totalPages = 1,
    goToNextPage = () => { },
    goToPrevPage = () => { },
    hasNextPage = false,
    hasPrevPage = false
  } = useReceipts({ limit: 10, page: 1 }, isAuthenticated);

  // Auth/Initial Load Effect
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      refetch();
    }
  }, [isAuthenticated, authLoading, refetch]);

  // Data Refresh Sync
  useDataRefresh(() => {
    if (isAuthenticated && !authLoading) {
      refetch();
      setAnalyticsRefreshKey(k => k + 1);
    }
  }, [isAuthenticated, authLoading, refetch]);

  // Event Listeners for External Updates
  useEffect(() => {
    const handleRefresh = () => {
      if (isAuthenticated && !authLoading) {
        setTempReceipts(null);
        refetch().then(() => setAnalyticsRefreshKey(k => k + 1));
      }
    };

    window.addEventListener('receiptUpdated', handleRefresh, true);
    return () => window.removeEventListener('receiptUpdated', handleRefresh, true);
  }, [isAuthenticated, authLoading, refetch]);

  // Handlers
  const handleSearchResults = (results, message) => {
    setSearchResults(results);
    setSearchMessage(message);
    setIsSearchMode(true);
  };

  const clearSearch = () => {
    setIsSearchMode(false);
    setSearchResults([]);
  };

  const handleReceiptSaved = async () => {
    toast.success('Receipt captured successfully');
    await refetch();
    setAnalyticsRefreshKey(k => k + 1);
  };

  const handleReceiptClick = (receipt) => {
    window.open(`/receipt/${receipt.id}`, '_blank');
  };

  const handleReceiptOpen = (e, receipt) => {
    e.stopPropagation();
    if (receipt.imageUrl) window.open(receipt.imageUrl, '_blank');
    else toast.error('Receipt image not available');
  };

  const onDeleteClick = (e, receipt) => {
    e.stopPropagation();
    setReceiptToDelete(receipt);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!receiptToDelete?.id) return;
    setIsDeleting(true);
    try {
      await ReceiptService.deleteReceipt(receiptToDelete.id);
      toast.success('Receipt deleted successfully');
      setTempReceipts(prev => (Array.isArray(prev) ? prev.filter(r => r.id !== receiptToDelete.id) : prev));
      await refetch();
      setAnalyticsRefreshKey(k => k + 1);
      setDeleteDialogOpen(false);
    } catch (err) {
      toast.error(err?.message || 'Failed to delete receipt');
    } finally {
      setIsDeleting(false);
    }
  };

  if (authLoading) return <LoadingIndicator message="Loading receipt capture..." />;
  if (!isAuthenticated) return <AuthRequiredMessage />;

  return (
    <PageWrapper wrapperClassName="bg-[#F5F5FA] px-6 pt-6 pb-8" contentClassName="space-y-4 w-full">
      <PageHeader />

      <div className="space-y-6">
        <ReceiptSearch onSearchResults={handleSearchResults} />

        <ReceiptAnalytics refreshKey={analyticsRefreshKey} />

        <ReceiptUploader onUploadSuccess={handleReceiptSaved} />

        <ReceiptList
          receipts={receipts}
          tempReceipts={tempReceipts}
          isSearchMode={isSearchMode}
          searchResults={searchResults}
          searchMessage={searchMessage}
          loading={receiptsLoading}
          error={receiptsError}
          currentPage={currentPage}
          totalPages={totalPages}
          allReceiptsCount={allReceipts?.length || 0}
          onClearSearch={clearSearch}
          onReceiptClick={handleReceiptClick}
          onReceiptOpen={handleReceiptOpen}
          onDeleteClick={onDeleteClick}
          onPrevPage={goToPrevPage}
          onNextPage={goToNextPage}
          hasPrevPage={hasPrevPage}
          hasNextPage={hasNextPage}
        />
      </div>

      <DeleteReceiptDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        receipt={receiptToDelete}
        isDeleting={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteDialogOpen(false)}
      />
    </PageWrapper>
  );
}

// Sub-components for better readability
const PageHeader = () => (
  <div className="-mt-3 mb-0 pb-3 border-b border-gray-300 -mx-6 px-6">
    <h1 className="text-slate-900 text-[17.5px] font-bold tracking-tight mb-1">Receipt Capture</h1>
    <p className="text-[13.5px] text-gray-600 font-medium leading-tight">
      Upload and manage your receipts with AI-powered extraction
    </p>
  </div>
);

const LoadingIndicator = ({ message }) => (
  <PageWrapper wrapperClassName="bg-[#F5F5FA] px-6 pt-8 pb-15" contentClassName="flex items-center justify-center">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
      <p className="text-gray-600">{message}</p>
    </div>
  </PageWrapper>
);

const AuthRequiredMessage = () => (
  <PageWrapper wrapperClassName="bg-[#F5F5FA] px-6 pt-6 pb-12" contentClassName="flex items-center justify-center">
    <div className="text-center">
      <h3 className="text-lg font-semibold text-gray-900 mb-2">Authentication Required</h3>
      <p className="text-gray-600">Please log in to access your receipts.</p>
    </div>
  </PageWrapper>
);
