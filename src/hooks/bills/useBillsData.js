import { useState, useMemo, useEffect } from 'react';
import { useBills } from '../useBills';

export const useBillsData = (isAuthenticated, initialFilters = {}) => {
  // Filter states
  const [filters, setFilters] = useState({
    category: '',
    status: '',
    sortBy: '',
    sortOrder: '',
    ...initialFilters
  });

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [billsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalBills, setTotalBills] = useState(0);

  // Key to force re-render of Select components when filters are cleared
  const [filterResetKey, setFilterResetKey] = useState(0);

  // Prepare backend params - exclude status filter and sorting (filter/sort on frontend instead)
  const backendParams = useMemo(() => {
    const params = {};
    if (filters.category && filters.category !== '') {
      params.category = filters.category;
    }
    return params;
  }, [filters.category]);

  // Use the hook with pagination parameters
  const billsQuery = useBills(backendParams, isAuthenticated);
  const { bills: allBills } = billsQuery;

  // Track bills being processed for optimistic updates
  const [processingBills, setProcessingBills] = useState(new Set());
  // Track bills that have been marked as paid (to hide them from the list)
  const [paidBills, setPaidBills] = useState(new Set());

  // Get effective status (considering optimistic updates)
  const getEffectiveStatus = (bill) => {
    const isProcessing = processingBills.has(bill.id);
    const isPaid = paidBills.has(bill.id);
    const originalStatus = bill.status || 'pending';
    return isPaid || isProcessing ? 'paid' : originalStatus;
  };

  // Filter and sort bills on frontend (from backend response)
  const filteredBills = useMemo(() => {
    if (!allBills || !Array.isArray(allBills)) return [];

    let result = [...allBills];

    // Filter by status on frontend
    if (filters.status && filters.status !== '') {
      result = result.filter(bill => {
        const effectiveStatus = getEffectiveStatus(bill).toLowerCase();
        const filterStatus = filters.status.toLowerCase();

        // Handle "active" status (not paid)
        if (filterStatus === 'active') {
          return effectiveStatus !== 'paid';
        }

        // For other statuses, match exactly
        return effectiveStatus === filterStatus;
      });
    }

    // Sort on frontend
    if (filters.sortBy && filters.sortBy !== '' && filters.sortOrder && filters.sortOrder !== '') {
      result.sort((a, b) => {
        let aValue, bValue;

        switch (filters.sortBy) {
          case 'amount':
            aValue = typeof a.amount === 'number' ? a.amount : parseFloat(a.amount) || 0;
            bValue = typeof b.amount === 'number' ? b.amount : parseFloat(b.amount) || 0;
            break;
          case 'due_date':
            aValue = a.dueDate || a.due_date || a.nextDueDate || a.next_due_date || '';
            bValue = b.dueDate || b.due_date || b.nextDueDate || b.next_due_date || '';
            aValue = aValue ? new Date(aValue).getTime() : 0;
            bValue = bValue ? new Date(bValue).getTime() : 0;
            break;
          case 'name':
            aValue = (a.name || '').toLowerCase();
            bValue = (b.name || '').toLowerCase();
            break;
          case 'vendor':
            aValue = (a.vendor || a.merchant || '').toLowerCase();
            bValue = (b.vendor || b.merchant || '').toLowerCase();
            break;
          default:
            return 0;
        }

        if (aValue < bValue) return filters.sortOrder === 'asc' ? -1 : 1;
        if (aValue > bValue) return filters.sortOrder === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return result;
  }, [allBills, filters.status, filters.sortBy, filters.sortOrder, processingBills, paidBills]);

  // Paginate filtered bills on frontend
  const paginatedBills = useMemo(() => {
    const startIndex = (currentPage - 1) * billsPerPage;
    const endIndex = startIndex + billsPerPage;
    return filteredBills.slice(startIndex, endIndex);
  }, [filteredBills, currentPage, billsPerPage]);

  // Update pagination based on filtered bills
  useEffect(() => {
    const total = filteredBills.length;
    setTotalBills(total);
    setTotalPages(Math.ceil(total / billsPerPage));

    // Reset to page 1 if current page is beyond available pages
    if (currentPage > Math.ceil(total / billsPerPage) && total > 0) {
      setCurrentPage(1);
    }
  }, [filteredBills, billsPerPage, currentPage]);

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1); // Reset to first page on filter change
  };

  const clearFilters = () => {
    setFilters({
      category: '',
      status: '',
      sortBy: '',
      sortOrder: ''
    });
    setFilterResetKey(prev => prev + 1);
    setCurrentPage(1);
  };

  return {
    ...billsQuery, // loading, error, createBill, etc.
    allBills,
    filteredBills,
    paginatedBills,
    filters,
    setFilters,
    handleFilterChange,
    clearFilters,
    filterResetKey,
    currentPage,
    setCurrentPage,
    totalPages,
    totalBills,
    processingBills,
    setProcessingBills,
    paidBills,
    setPaidBills,
    getEffectiveStatus
  };
};
