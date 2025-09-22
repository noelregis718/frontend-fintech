import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { BillService } from "../services/api/billService";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Switch } from "../components/ui/switch";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { 
  Receipt, 
  Zap, 
  Calendar, 
  DollarSign, 
  CheckCircle, 
  Clock,
  AlertTriangle,
  Brain,
  CreditCard,
  Plus,
  Settings,
  ChevronDown,
  Loader2,
  X
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format, addDays } from "date-fns";
import { billCreateSchema } from "../validation/billSchema";
import FormError from "../components/common/FormError";
import Pagination from "../components/common/Pagination";
import SkeletonList from "../components/common/SkeletonList";
import { useBills } from "../hooks/useBills";
import { useAuth } from "../services/auth/AuthContext";
import { toast } from "react-hot-toast";

// Error boundary component
class BillsErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Bills Error Boundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen p-6 bg-slate-50 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6 text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Something went wrong</h2>
            <p className="text-gray-600 mb-6">Please reload the page to continue.</p>
            <Button
              onClick={() => window.location.reload()}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white"
            >
              Reload
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

function Bills() {
  const navigate = useNavigate();
  const [isScanning, setIsScanning] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showFrequencyDropdown, setShowFrequencyDropdown] = useState(false);
  const [formData, setFormData] = useState({
    name: "Electric Bill",
    vendor: "ConEd",
    amount: "89.99",
    due_date: "",
    category: "utilities",
    frequency: "monthly"
  });
  const [formError, setFormError] = useState('');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalBills, setTotalBills] = useState(0);
  const billsPerPage = 10;

  // Get authentication state
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  // Filter states
  const [filters, setFilters] = useState({
    category: '',
    status: '',
    sortBy: 'amount',
    sortOrder: 'asc'
  });

  // Summary data state
  const [summaryData, setSummaryData] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  // Upcoming bills state
  const [upcomingBills, setUpcomingBills] = useState([]);
  const [upcomingLoading, setUpcomingLoading] = useState(false);
  const [upcomingDays, setUpcomingDays] = useState(30);

  // AI detection state
  const [aiDetectionParams, setAiDetectionParams] = useState({
    lookbackMonths: 6,
    minOccurrences: 2,
    confidenceThreshold: 70
  });
  const [aiDetectionResults, setAiDetectionResults] = useState(null);
  const [showAiDetectionModal, setShowAiDetectionModal] = useState(false);
  const [autopayParams, setAutopayParams] = useState({
    dryRun: false,
    maxAmount: 0
  });
  const [isProcessingAutopay, setIsProcessingAutopay] = useState(false);
  const [autopayResults, setAutopayResults] = useState(null);
  const [showAutopayModal, setShowAutopayModal] = useState(false);

  // Use the hook with pagination parameters
  const { 
    bills, 
    pagination,
    loading: billsLoading, 
    error: billsError, 
    createBill, 
    updateBill,
    markBillAsPaid,
    detectBills,
    getBillById,
    processAutopay, 
    refetch,
    setParams
  } = useBills({ 
    limit: billsPerPage, 
    offset: (currentPage - 1) * billsPerPage,
    ...filters
  }, isAuthenticated);

  // Update pagination parameters when page changes
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      setParams({ 
        limit: billsPerPage, 
        offset: (currentPage - 1) * billsPerPage,
        ...filters
      });
    }
  }, [currentPage, isAuthenticated, authLoading, setParams, billsPerPage, filters]);

  // Trigger bills fetch when authentication becomes available
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      // Add a delay to prevent rate limiting
      const timeoutId = setTimeout(() => {
        refetch();
        fetchSummaryData();
        fetchUpcomingBills(upcomingDays);
      }, 2000);
      
      return () => clearTimeout(timeoutId);
    }
  }, [isAuthenticated, authLoading, refetch, upcomingDays]);

  // Calculate pagination info from API pagination data
  useEffect(() => {
    if (pagination) {
      setTotalBills(pagination.total || 0);
      setTotalPages(Math.ceil((pagination.total || 0) / billsPerPage));
    } else {
      setTotalBills(0);
      setTotalPages(1);
    }
  }, [pagination, billsPerPage]);

  // Pagination handlers
  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  // Filter handlers
  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
    setCurrentPage(1); // Reset to first page when filters change
  };

  const clearFilters = () => {
    setFilters({
      category: '',
      status: '',
      sortBy: 'amount',
      sortOrder: 'asc'
    });
    setCurrentPage(1);
  };

  // Handle upcoming days change
  const handleUpcomingDaysChange = (days) => {
    setUpcomingDays(days);
    fetchUpcomingBills(days);
  };

  // Handle AI detection parameter changes
  const handleAiParamChange = (key, value) => {
    setAiDetectionParams(prev => ({
      ...prev,
      [key]: parseInt(value) || 0
    }));
  };

  // Handle AI detection modal close
  const handleCloseAiModal = () => {
    setShowAiDetectionModal(false);
    setAiDetectionResults(null);
  };

  // Handle autopay modal close
  const handleCloseAutopayModal = () => {
    setShowAutopayModal(false);
    setAutopayResults(null);
  };

  // Function to get bill details by ID
  const handleGetBillDetails = async (billId) => {
    try {
      console.log('🔄 Getting bill details for ID:', billId);
      const response = await getBillById(billId);
      console.log('✅ Bill details retrieved:', response.data);
      
      // You can use this data to show a detailed view or modal
      toast.success(`Bill details loaded successfully`);
      
      // Example: You could set this data to state to show in a modal
      // setSelectedBill(response.data.data);
      // setShowBillDetailsModal(true);
      
      return response.data;
    } catch (error) {
      console.error('❌ Error getting bill details:', error);
      toast.error('Failed to load bill details');
      throw error;
    }
  };

  // Function to process autopay
  const handleProcessAutopay = async () => {
    try {
      setIsProcessingAutopay(true);
      console.log('🔄 Processing autopay with params:', autopayParams);
      
      const response = await processAutopay(autopayParams);
      console.log('✅ Autopay processing response:', response.data);
      
      setAutopayResults(response.data.data);
      setShowAutopayModal(true);
      
      toast.success('Autopay processing completed successfully');
      
      // Refresh bills and summary data
      await refetch();
      await fetchSummaryData();
      
    } catch (error) {
      console.error('❌ Error processing autopay:', error);
      toast.error('Failed to process autopay');
    } finally {
      setIsProcessingAutopay(false);
    }
  };

  // Fetch summary data
  const fetchSummaryData = async () => {
    if (!isAuthenticated || authLoading) return;
    
    setSummaryLoading(true);
    try {
      console.log('🔄 Fetching bills summary data...');
      const response = await BillService.getBillsSummary();
      console.log('✅ Bills summary response:', response.data);
      
      if (response.data && response.data.success) {
        setSummaryData(response.data.data);
      }
    } catch (error) {
      console.error('❌ Error fetching bills summary:', error);
    } finally {
      setSummaryLoading(false);
    }
  };

  // Fetch upcoming bills
  const fetchUpcomingBills = async (days = 30) => {
    if (!isAuthenticated || authLoading) return;
    
    setUpcomingLoading(true);
    try {
      console.log('🔄 Fetching upcoming bills for', days, 'days...');
      const response = await BillService.getUpcomingBills({ days });
      console.log('✅ Upcoming bills response:', response.data);
      
      if (response.data && response.data.success) {
        setUpcomingBills(response.data.data || []);
      }
    } catch (error) {
      console.error('❌ Error fetching upcoming bills:', error);
    } finally {
      setUpcomingLoading(false);
    }
  };

  // Debug: Log bills data
  useEffect(() => {
    console.log('🔍 Bills Page - Current state:', {
      billsCount: bills?.length || 0,
      billsLoading,
      billsError: billsError?.message,
      isAuthenticated,
      authLoading,
      currentPage,
      totalPages,
      totalBills,
      bills: bills?.slice(0, 2) // Log first 2 bills for debugging
    });
  }, [bills, billsLoading, billsError, isAuthenticated, authLoading, currentPage, totalPages, totalBills]);

  // Handle bills errors
  useEffect(() => {
    if (billsError) {
      console.error('🔍 Bills Error Details:', billsError);
      
      // Check for different types of errors
      if (billsError.message?.includes('Authentication failed') || billsError.message?.includes('401') || billsError?.response?.status === 401) {
        toast.error('Authentication expired. Please refresh the page or log in again.');
      } else if (billsError.message?.includes('Rate limit') || billsError?.response?.status === 429) {
        toast.error('Too many requests. Please wait a moment and try again.');
        // Auto-retry after a delay for rate limiting
        setTimeout(() => {
          refetch();
        }, 10000);
      } else if (billsError.request && !billsError.response) {
        // Network/CORS error
        toast.error('Network error. Please check your connection and try again.');
      } else {
        toast.error(`Failed to load bills: ${billsError?.response?.data?.message || billsError?.message || 'Unknown error'}`);
      }
    }
  }, [billsError, refetch]);



  const scanForBills = async () => {
    setIsScanning(true);
    try {
      console.log('🔄 Starting AI bill detection with params:', aiDetectionParams);
      
      // Use the detectBills function from the hook and pass the parameters
      const response = await detectBills(aiDetectionParams);
      console.log('✅ AI detection response:', response);
      
      // Handle the response - detectBills from useBills hook returns the response directly
      if (response && response.data && response.data.success) {
        setAiDetectionResults(response.data.data);
        setShowAiDetectionModal(true);
        
        // Show appropriate message based on results
        if (response.data.data.detected > 0) {
          toast.success(`AI detected ${response.data.data.detected} potential bills!`);
        } else {
          toast(response.data.data.message || 'No bills detected. Try adjusting the parameters.', {
            icon: 'ℹ️',
            style: {
              background: '#3b82f6',
              color: '#fff',
            },
          });
        }
        
        // Refresh bills list if any were detected
        if (response.data.data.detected > 0) {
          await refetch();
          fetchSummaryData();
          fetchUpcomingBills(upcomingDays);
        }
      } else {
        toast.error('AI detection failed. Please try again.');
      }
    } catch (error) {
      console.error("Error scanning for bills:", error);
      
      // More specific error handling
      if (error.response?.status === 401) {
        toast.error('Authentication expired. Please refresh the page.');
      } else if (error.response?.status === 403) {
        toast.error('Access denied. Please check your permissions.');
      } else if (error.response?.status >= 500) {
        toast.error('Server error. Please try again later.');
      } else if (error.code === 'NETWORK_ERROR' || !error.response) {
        toast.error('Network error. Please check your connection.');
      } else {
        toast.error('Failed to detect bills. Please try again.');
      }
    } finally {
      setIsScanning(false);
    }
  };

  const handleSettingsClick = () => {
    navigate('/user');
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 100);
  };

  const toggleAutopay = async (billId, enabled) => {
    try {
      console.log('Toggling autopay for bill:', billId, 'to:', enabled);
      
      // Use the hook method instead of direct service call
      await updateBill(billId, { autopayEnabled: enabled });
      toast.success(`Auto-pay ${enabled ? 'enabled' : 'disabled'} successfully`);
    } catch (error) {
      console.error("Error updating autopay:", error);
      toast.error('Failed to update auto-pay setting. Please try again.');
    }
  };

  // Simple test function to manually toggle autopay
  const testToggle = (billId) => {
    const bill = bills.find(b => b.id === billId);
    if (bill) {
      const newValue = !bill.autopay_enabled;
      console.log('Test toggle for bill:', billId, 'from:', bill.autopay_enabled, 'to:', newValue);
      toggleAutopay(billId, newValue);
    }
  };

  const markAsPaid = async (billId) => {
    try {
      // Use the hook method instead of direct service call
      await markBillAsPaid(billId, { 
        status: 'paid', 
        lastPaidDate: format(new Date(), 'yyyy-MM-dd') 
      });
      toast.success('Bill marked as paid successfully');
    } catch (error) {
      console.error("Error marking bill as paid:", error);
      toast.error('Failed to mark bill as paid. Please try again.');
    }
  };

  const handleAddBill = async (e) => {
    e.preventDefault();
    try {
      console.log('🔄 Creating bill with form data:', formData);
      
      // Ensure due_date is set
      if (!formData.due_date) {
        setFormError('Please select a due date.');
        return;
      }
      
      const parsed = billCreateSchema.safeParse({
        ...formData,
        amount: parseFloat(formData.amount || '0'),
      });
      
      console.log('📋 Validation result:', parsed);
      
      if (!parsed.success) {
        const errorMessage = parsed.error?.errors?.[0]?.message || 'Invalid form data. Please check all fields.';
        console.log('❌ Validation failed:', parsed.error);
        setFormError(errorMessage);
        return;
      }

      console.log('✅ Validation passed, creating bill with data:', parsed.data);
      await createBill(parsed.data, user?.id);
      
      setShowAddForm(false);
      setFormData({
        name: "Electric Bill",
        vendor: "ConEd",
        amount: "89.99",
        due_date: "",
        category: "utilities",
        frequency: "monthly"
      });
      setFormError('');
      toast.success('Bill created successfully!');
    } catch (error) {
      console.error("Error creating bill:", error);
      setFormError('Failed to create bill. Please try again.');
      toast.error('Failed to create bill. Please try again.');
    }
  };

  // Show loading state while AuthContext initializes
  if (authLoading) {
    return (
      <div className="min-h-screen p-6 bg-slate-50">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show message if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen p-6 bg-slate-50">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <Receipt className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Please Sign In</h2>
              <p className="text-gray-600">You need to be signed in to view your bills.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show error state
  if (billsError) {
    return (
      <div className="min-h-screen p-6 bg-slate-50">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <div className="text-red-500 mb-4">
              <Receipt className="w-12 h-12" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Unable to Load Bills</h2>
            <p className="text-gray-600 mb-4">Failed to connect to the bills API.</p>
            <Button onClick={refetch} variant="outline">
              Retry Connection
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 bg-white">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-end justify-between gap-4 w-full">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Bills Manager</h1>
            <p className="text-gray-600 mt-1">
              {user?.firstName || user?.fullName?.split(' ')[0] || user?.email?.split('@')[0] || 'User'}, AI-powered bills manager for tracking and smart payment scheduling
            </p>
          </div>
          <div className="flex gap-3">
            <Button 
              onClick={scanForBills}
              disabled={isScanning}
              className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white"
            >
              {isScanning ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Scanning...
                </>
              ) : (
                <>
                  <Brain className="w-4 h-4 mr-2" />
                  AI Bill Scan
                </>
              )}
            </Button>
            <Button 
              onClick={() => setShowAddForm(true)}
              className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Bill
            </Button>
            <Button 
              onClick={handleProcessAutopay}
              disabled={isProcessingAutopay}
              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white"
            >
              {isProcessingAutopay ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4 mr-2" />
                  Process Autopay
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Filters Section */}
        <div className="bg-white rounded-lg shadow-sm border p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Label htmlFor="category-filter" className="text-sm font-medium text-gray-700">
                Category:
              </Label>
              <select
                id="category-filter"
                value={filters.category}
                onChange={(e) => handleFilterChange('category', e.target.value)}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="">All Categories</option>
                <option value="utilities">Utilities</option>
                <option value="rent">Rent</option>
                <option value="insurance">Insurance</option>
                <option value="subscriptions">Subscriptions</option>
                <option value="loans">Loans</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <Label htmlFor="status-filter" className="text-sm font-medium text-gray-700">
                Status:
              </Label>
              <select
                id="status-filter"
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="paid">Paid</option>
                <option value="overdue">Overdue</option>
                <option value="pending">Pending</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <Label htmlFor="sort-filter" className="text-sm font-medium text-gray-700">
                Sort By:
              </Label>
              <select
                id="sort-filter"
                value={filters.sortBy}
                onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="amount">Amount</option>
                <option value="due_date">Due Date</option>
                <option value="name">Name</option>
                <option value="vendor">Vendor</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <Label htmlFor="order-filter" className="text-sm font-medium text-gray-700">
                Order:
              </Label>
              <select
                id="order-filter"
                value={filters.sortOrder}
                onChange={(e) => handleFilterChange('sortOrder', e.target.value)}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="asc">Ascending</option>
                <option value="desc">Descending</option>
              </select>
            </div>

            <Button
              onClick={clearFilters}
              variant="outline"
              size="sm"
              className="text-gray-600 border-gray-300 hover:bg-gray-50"
            >
              Clear Filters
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Active Bills */}
          <motion.div
            whileHover={{ 
              scale: 1.02,
              backgroundColor: "rgba(59, 130, 246, 0.05)",
              boxShadow: "0 8px 25px rgba(59, 130, 246, 0.15)"
            }}
            transition={{ 
              duration: 0.2,
              ease: "easeInOut"
            }}
            className="cursor-pointer"
          >
            <Card className="bg-white shadow-sm border-0 hover:border-blue-200 transition-all duration-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">Active Bills</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {summaryLoading ? (
                        <Loader2 className="w-6 h-6 animate-spin" />
                      ) : (
                        summaryData?.totalActiveBills || 0
                      )}
                    </p>
                    <p className="text-sm text-gray-500">Currently tracking</p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Receipt className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Monthly Amount */}
          <motion.div
            whileHover={{ 
              scale: 1.02,
              backgroundColor: "rgba(34, 197, 94, 0.05)",
              boxShadow: "0 8px 25px rgba(34, 197, 94, 0.15)"
            }}
            transition={{ 
              duration: 0.2,
              ease: "easeInOut"
            }}
            className="cursor-pointer"
          >
            <Card className="bg-white shadow-sm border-0 hover:border-green-200 transition-all duration-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">Monthly Amount</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {summaryLoading ? (
                        <Loader2 className="w-6 h-6 animate-spin" />
                      ) : (
                        `$${(summaryData?.totalMonthlyAmount || 0).toFixed(2)}`
                      )}
                    </p>
                    <p className="text-sm text-green-600">Total recurring</p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Upcoming Bills */}
          <motion.div
            whileHover={{ 
              scale: 1.02,
              backgroundColor: "rgba(251, 146, 60, 0.05)",
              boxShadow: "0 8px 25px rgba(251, 146, 60, 0.15)"
            }}
            transition={{ 
              duration: 0.2,
              ease: "easeInOut"
            }}
            className="cursor-pointer"
          >
            <Card className="bg-white shadow-sm border-0 hover:border-orange-200 transition-all duration-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">Upcoming Bills</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {summaryLoading ? (
                        <Loader2 className="w-6 h-6 animate-spin" />
                      ) : (
                        summaryData?.upcomingBills || 0
                      )}
                    </p>
                    <p className="text-sm text-orange-600">
                      {summaryData?.overdueBills || 0} overdue
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-orange-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Upcoming Bills Section */}
        <div className="bg-white rounded-lg shadow-sm border-0">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Calendar className="w-5 h-5 text-gray-600" />
                <h2 className="text-lg font-semibold text-gray-900">Upcoming Bills</h2>
                <Badge variant="outline" className="text-xs">
                  Next {upcomingDays} days
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="upcoming-days" className="text-sm text-gray-600">
                  Days:
                </Label>
                <select
                  id="upcoming-days"
                  value={upcomingDays}
                  onChange={(e) => handleUpcomingDaysChange(parseInt(e.target.value))}
                  className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value={7}>7 days</option>
                  <option value={14}>14 days</option>
                  <option value={30}>30 days</option>
                  <option value={60}>60 days</option>
                  <option value={90}>90 days</option>
                </select>
              </div>
            </div>
          </div>

          <div className="p-6">
            {upcomingLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-purple-600" />
                <span className="ml-2 text-gray-600">Loading upcoming bills...</span>
              </div>
            ) : upcomingBills.length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No upcoming bills in the next {upcomingDays} days</p>
                <p className="text-sm text-gray-400 mt-1">All caught up! 🎉</p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {upcomingBills.map((bill) => (
                  <motion.div
                    key={bill.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gray-50 rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-gray-900">{bill.name}</h3>
                        <p className="text-sm text-gray-500">{bill.merchant || bill.vendor}</p>
                      </div>
                      <Badge 
                        variant="outline"
                        className="text-xs"
                      >
                        {bill.category}
                      </Badge>
                    </div>

                    <div className="space-y-2 mb-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Amount</span>
                        <span className="font-semibold text-gray-900">${bill.amount}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Due Date</span>
                        <span className="text-sm text-gray-900">
                          {format(new Date(bill.dueDate || bill.due_date), 'MMM d, yyyy')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Frequency</span>
                        <span className="text-sm text-gray-900 capitalize">{bill.frequency}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-gray-200">
                      <div className="flex items-center space-x-2">
                        <Switch
                          checked={bill.autopayEnabled || bill.autopay_enabled || false}
                          onCheckedChange={(enabled) => toggleAutopay(bill.id, enabled)}
                        />
                        <Label className="text-sm text-gray-600">Auto-pay</Label>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => markBillAsPaid(bill.id)}
                        className="text-xs"
                      >
                        Mark Paid
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Your Bills Section */}
        <div className="bg-white rounded-lg shadow-sm border-0">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Receipt className="w-5 h-5 text-gray-600" />
                <h2 className="text-lg font-semibold text-gray-900">Your Bills ({totalBills})</h2>
              </div>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={handleSettingsClick}
                className="cursor-pointer"
              >
                <Settings className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Pagination */}
          <div className="px-6 py-3 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handlePrevPage}
                  disabled={currentPage <= 1 || billsLoading}
                >
                  Prev
                </Button>
                <span className="text-sm text-gray-500">
                  Page {currentPage} of {totalPages}
                </span>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleNextPage}
                  disabled={currentPage >= totalPages || billsLoading}
                >
                  Next
                </Button>
              </div>
            </div>
          </div>

          {/* Bills Content */}
          <div className="p-6">
            {billsLoading ? (
              <SkeletonList rows={6} />
            ) : bills.length === 0 ? (
              <div className="text-center py-12">
                <Receipt className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Bills Found</h3>
                <p className="text-gray-500 mb-6">Add bills manually or let our AI detect them from your transactions.</p>
                <Button 
                  onClick={scanForBills}
                  disabled={isScanning}
                  className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white"
                >
                  {isScanning ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Scanning...
                    </>
                  ) : (
                    <>
                      <Brain className="w-4 h-4 mr-2" />
                      Start AI Bill Scan
                    </>
                  )}
                </Button>
              </div>
            ) : (
              <>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {bills.map((bill) => (
                  <motion.div
                    key={bill.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gray-50 rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="font-semibold text-gray-900">{bill.name}</h3>
                        <p className="text-sm text-gray-500">{bill.vendor}</p>
                      </div>
                      <Badge 
                        variant={bill.status === 'paid' ? 'default' : 'secondary'}
                        className={bill.status === 'paid' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}
                      >
                        {bill.status === 'paid' ? 'Paid' : 'Upcoming'}
                      </Badge>
                    </div>

                    <div className="space-y-3 mb-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Amount</span>
                        <span className="font-semibold text-gray-900">${bill.amount}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Due Date</span>
                        <span className="text-sm text-gray-900">
                          {format(new Date(bill.due_date), 'MMM d, yyyy')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Frequency</span>
                        <span className="text-sm text-gray-900 capitalize">{bill.frequency}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                      <div className="flex items-center space-x-2">
                        <Switch
                          checked={bill.autopay_enabled || false}
                          onCheckedChange={(enabled) => toggleAutopay(bill.id, enabled)}
                        />
                        <Label className="text-sm text-gray-600">Auto-pay</Label>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleGetBillDetails(bill.id)}
                        className="text-xs"
                      >
                        View Details
                      </Button>
                    </div>
                  </motion.div>
                ))}
                </div>
                
                {/* Pagination Component */}
                {totalPages > 1 && (
                  <div className="mt-6">
                    <Pagination
                      currentPage={currentPage}
                      totalPages={totalPages}
                      onPageChange={handlePageChange}
                      onPrevPage={handlePrevPage}
                      onNextPage={handleNextPage}
                      hasNextPage={currentPage < totalPages}
                      hasPrevPage={currentPage > 1}
                      loading={billsLoading}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Add Bill Form */}
        <AnimatePresence>
          {showAddForm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 flex items-center justify-center p-4 z-50"
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white rounded-lg shadow-xl max-w-4xl w-full p-6"
              >
                <h2 className="text-xl font-semibold mb-6">Add New Bill</h2>
                <form onSubmit={handleAddBill} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Left Column */}
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="name">Bill Name</Label>
                        <Input
                          id="name"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="Electric Bill"
                        />
                      </div>
                      <div>
                        <Label htmlFor="vendor">Vendor</Label>
                        <Input
                          id="vendor"
                          value={formData.vendor}
                          onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                          placeholder="ConEd"
                        />
                      </div>
                      <div>
                        <Label htmlFor="amount">Amount</Label>
                        <Input
                          id="amount"
                          type="number"
                          step="0.01"
                          value={formData.amount}
                          onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                          placeholder="89.99"
                        />
                      </div>
                    </div>

                    {/* Right Column */}
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="due_date">Due Date</Label>
                        <Input
                          id="due_date"
                          type="date"
                          value={formData.due_date}
                          onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="category">Category</Label>
                        <select
                          id="category"
                          value={formData.category}
                          onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md"
                        >
                          <option value="utilities">Utilities</option>
                          <option value="rent">Rent</option>
                          <option value="insurance">Insurance</option>
                          <option value="subscription">Subscription</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                      <div>
                        <Label htmlFor="frequency">Frequency</Label>
                        <select
                          id="frequency"
                          value={formData.frequency}
                          onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md"
                        >
                          <option value="monthly">Monthly</option>
                          <option value="quarterly">Quarterly</option>
                          <option value="yearly">Yearly</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  
                  {formError && <FormError message={formError} />}
                  
                  <div className="flex gap-3 pt-4">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setShowAddForm(false)}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                    <Button type="submit" className="flex-1">
                      Add Bill
                    </Button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* AI Detection Results Modal */}
        <AnimatePresence>
          {showAiDetectionModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-transparent flex items-center justify-center p-4 z-50"
              onClick={handleCloseAiModal}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white rounded-lg shadow-xl max-w-4xl w-full p-4"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Brain className="w-5 h-5 text-purple-600" />
                    <h2 className="text-lg font-semibold">AI Bill Detection Results</h2>
                  </div>
                  <button
                    onClick={handleCloseAiModal}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {aiDetectionResults && (
                  <div className="space-y-4">
                    {/* Detection Summary */}
                    <div className="bg-gray-50 rounded-lg p-3">
                      <div className="grid grid-cols-3 gap-3 text-center">
                        <div>
                          <p className="text-xl font-bold text-purple-600">
                            {aiDetectionResults.detected || 0}
                          </p>
                          <p className="text-xs text-gray-600">Bills Detected</p>
                        </div>
                        <div>
                          <p className="text-xl font-bold text-blue-600">
                            {aiDetectionResults.patterns?.length || 0}
                          </p>
                          <p className="text-xs text-gray-600">Patterns Found</p>
                        </div>
                        <div>
                          <p className="text-xl font-bold text-green-600">
                            {aiDetectionParams.confidenceThreshold}%
                          </p>
                          <p className="text-xs text-gray-600">Confidence</p>
                        </div>
                      </div>
                    </div>

                    {/* Message */}
                    {aiDetectionResults.message && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                        <p className="text-blue-800 text-sm">{aiDetectionResults.message}</p>
                      </div>
                    )}

                    {/* Detected Patterns */}
                    {aiDetectionResults.patterns && aiDetectionResults.patterns.length > 0 && (
                      <div>
                        <h3 className="text-lg font-semibold mb-3">Detected Patterns</h3>
                        <div className="space-y-3">
                          {aiDetectionResults.patterns.map((pattern, index) => (
                            <div key={index} className="bg-gray-50 rounded-lg p-4">
                              <div className="flex items-center justify-between mb-2">
                                <h4 className="font-medium">{pattern.merchant || pattern.name}</h4>
                                <Badge variant="outline">
                                  {pattern.confidence}% confidence
                                </Badge>
                              </div>
                              <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                                <div>
                                  <span className="font-medium">Amount:</span> ${pattern.amount}
                                </div>
                                <div>
                                  <span className="font-medium">Frequency:</span> {pattern.frequency}
                                </div>
                                <div>
                                  <span className="font-medium">Category:</span> {pattern.category}
                                </div>
                                <div>
                                  <span className="font-medium">Occurrences:</span> {pattern.occurrences}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* No Results */}
                    {aiDetectionResults.detected === 0 && (
                      <div className="text-center py-4">
                        <Brain className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                        <h3 className="text-base font-medium text-gray-900 mb-2">No Bills Detected</h3>
                        <p className="text-gray-500 mb-3 text-sm">
                          Try adjusting the detection parameters for better results.
                        </p>
                        <div className="bg-gray-50 rounded-lg p-3">
                          <h4 className="font-medium mb-2 text-sm">Current Parameters:</h4>
                          <div className="grid grid-cols-3 gap-3 text-xs">
                            <div>
                              <span className="font-medium">Lookback:</span> {aiDetectionParams.lookbackMonths} months
                            </div>
                            <div>
                              <span className="font-medium">Min Occurrences:</span> {aiDetectionParams.minOccurrences}
                            </div>
                            <div>
                              <span className="font-medium">Confidence:</span> {aiDetectionParams.confidenceThreshold}%
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex gap-2 mt-4">
                  <Button
                    onClick={handleCloseAiModal}
                    variant="outline"
                    size="sm"
                    className="flex-1"
                  >
                    Close
                  </Button>
                  <Button
                    onClick={() => {
                      handleCloseAiModal();
                      scanForBills();
                    }}
                    size="sm"
                    className="flex-1 bg-purple-600 hover:bg-purple-700"
                  >
                    Scan Again
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Autopay Processing Results Modal */}
        <AnimatePresence>
          {showAutopayModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-transparent flex items-center justify-center p-4 z-50"
              onClick={handleCloseAutopayModal}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white rounded-lg shadow-xl max-w-4xl w-full p-4"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-green-600" />
                    <h2 className="text-lg font-semibold">Autopay Processing Results</h2>
                  </div>
                  <button
                    onClick={handleCloseAutopayModal}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {autopayResults && (
                  <div className="space-y-4">
                    {/* Processing Summary */}
                    <div className="bg-gray-50 rounded-lg p-3">
                      <div className="grid grid-cols-4 gap-3 text-center">
                        <div>
                          <p className="text-xl font-bold text-green-600">
                            {autopayResults.processed || 0}
                          </p>
                          <p className="text-xs text-gray-600">Processed</p>
                        </div>
                        <div>
                          <p className="text-xl font-bold text-red-600">
                            {autopayResults.failed || 0}
                          </p>
                          <p className="text-xs text-gray-600">Failed</p>
                        </div>
                        <div>
                          <p className="text-xl font-bold text-blue-600">
                            ${autopayResults.totalAmount || 0}
                          </p>
                          <p className="text-xs text-gray-600">Total Amount</p>
                        </div>
                        <div>
                          <p className="text-xl font-bold text-purple-600">
                            {autopayResults.dryRun ? 'Yes' : 'No'}
                          </p>
                          <p className="text-xs text-gray-600">Dry Run</p>
                        </div>
                      </div>
                    </div>

                    {/* Results Details */}
                    {autopayResults.results && autopayResults.results.length > 0 && (
                      <div>
                        <h3 className="text-base font-semibold mb-3">Processing Results</h3>
                        <div className="space-y-2">
                          {autopayResults.results.map((result, index) => (
                            <div key={index} className="bg-gray-50 rounded-lg p-3">
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="font-medium">{result.billName || `Bill ${index + 1}`}</p>
                                  <p className="text-sm text-gray-600">
                                    Amount: ${result.amount || 0}
                                  </p>
                                </div>
                                <Badge 
                                  variant={result.success ? 'default' : 'destructive'}
                                  className={result.success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}
                                >
                                  {result.success ? 'Success' : 'Failed'}
                                </Badge>
                              </div>
                              {result.error && (
                                <p className="text-sm text-red-600 mt-2">{result.error}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* No Results */}
                    {(!autopayResults.results || autopayResults.results.length === 0) && (
                      <div className="text-center py-4">
                        <CreditCard className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                        <h3 className="text-base font-medium text-gray-900 mb-2">No Bills Processed</h3>
                        <p className="text-gray-500 mb-3 text-sm">
                          No eligible bills were found for autopay processing.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex gap-2 mt-4">
                  <Button
                    onClick={handleCloseAutopayModal}
                    variant="outline"
                    size="sm"
                    className="flex-1"
                  >
                    Close
                  </Button>
                  <Button
                    onClick={() => {
                      handleCloseAutopayModal();
                      handleProcessAutopay();
                    }}
                    size="sm"
                    className="flex-1 bg-green-600 hover:bg-green-700"
                  >
                    Process Again
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// Export with error boundary
export default function BillsWithErrorBoundary() {
  return (
    <BillsErrorBoundary>
      <Bills />
    </BillsErrorBoundary>
  );
}
