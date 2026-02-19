import React, { useState, useEffect, useCallback } from 'react';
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
import LoadingState from '../components/common/LoadingState';
import AuthRequired from '../components/common/AuthRequired';

export default function ReceiptsPage() {
  const { isAuthenticated, loading: authLoading } = useAuth();

  // Page State
  const [searchResults, setSearchResults] = useState([]);
  const [isSearchMode, setIsSearchMode] = useState(false);
  const [searchMessage, setSearchMessage] = useState('');
  const [analyticsData, setAnalyticsData] = useState(null);
  const [isAnalyticsLoading, setIsAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState(null);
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

  // Analytics Fetch function
  const fetchAnalyticsData = useCallback(async () => {
    setIsAnalyticsLoading(true);
    setAnalyticsError(null);
    try {
      const response = await ReceiptService.getReceiptsAnalytics();
      if (response.success) {
        setAnalyticsData(response.data);
      } else {
        setAnalyticsError(response.message || 'Failed to load analytics');
      }
    } catch (error) {
      console.error('Error fetching receipt analytics:', error);
      setAnalyticsError('Network error while loading analytics');
    } finally {
      setIsAnalyticsLoading(false);
    }
  }, []);

  // Auth/Initial Load Effect
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      refetch();
      fetchAnalyticsData();
    }
  }, [isAuthenticated, authLoading, refetch, fetchAnalyticsData]);

  // Data Refresh Sync
  useDataRefresh(() => {
    if (isAuthenticated && !authLoading) {
      refetch();
      fetchAnalyticsData();
    }
  }, [isAuthenticated, authLoading, refetch, fetchAnalyticsData]);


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
    fetchAnalyticsData();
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
      await refetch();
      fetchAnalyticsData();
      setDeleteDialogOpen(false);
    } catch (err) {
      toast.error(err?.message || 'Failed to delete receipt');
    } finally {
      setIsDeleting(false);
    }
  };

  if (authLoading) return <LoadingState message="Loading receipt capture..." />;
  if (!isAuthenticated) return <AuthRequired message="Please log in to access your receipts." />;

  return (
    <PageWrapper wrapperClassName="bg-[#F5F5FA] px-6 pt-6 pb-8" contentClassName="space-y-4 w-full">
      <PageHeader />

      <div className="space-y-6">
        <ReceiptSearch onSearchResults={handleSearchResults} />

        <ReceiptAnalytics
          analytics={analyticsData}
          loading={isAnalyticsLoading}
          error={analyticsError}
          onRetry={fetchAnalyticsData}
        />

        <ReceiptUploader onUploadSuccess={handleReceiptSaved} />

        <ReceiptList
          receipts={receipts}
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

