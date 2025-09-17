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
  Loader2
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

export default function Bills() {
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

  // Use the hook with pagination parameters
  const { 
    bills, 
    loading: billsLoading, 
    error: billsError, 
    createBill, 
    updateBill,
    markBillAsPaid,
    detectBills, 
    refetch,
    setParams
  } = useBills({ 
    limit: billsPerPage, 
    page: currentPage 
  }, isAuthenticated);

  // Update pagination parameters when page changes
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      setParams({ 
        limit: billsPerPage, 
        page: currentPage 
      });
    }
  }, [currentPage, isAuthenticated, authLoading, setParams, billsPerPage]);

  // Trigger bills fetch when authentication becomes available
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      // Add a delay to prevent rate limiting
      const timeoutId = setTimeout(() => {
        refetch();
      }, 2000);
      
      return () => clearTimeout(timeoutId);
    }
  }, [isAuthenticated, authLoading, refetch]);

  // Calculate pagination info from bills data
  useEffect(() => {
    if (bills && Array.isArray(bills)) {
      // If we have fewer bills than the page size, we're on the last page
      if (bills.length < billsPerPage) {
        setTotalBills((currentPage - 1) * billsPerPage + bills.length);
        setTotalPages(currentPage);
      } else {
        // If we have a full page, there might be more pages
        setTotalBills(currentPage * billsPerPage);
        setTotalPages(currentPage + 1);
      }
    } else {
      setTotalBills(0);
      setTotalPages(1);
    }
  }, [bills, currentPage, billsPerPage]);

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
      await detectBills();
      await refetch();
      toast.success('Bill detection completed!');
    } catch (error) {
      console.error("Error scanning for bills:", error);
      toast.error('Failed to detect bills. Please try again.');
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
    <div className="min-h-screen p-6 bg-slate-50">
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
          </div>
        </div>



        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Due in 7 Days */}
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
                    <p className="text-sm font-medium text-gray-600 mb-1">Due in 7 Days</p>
                    <p className="text-2xl font-bold text-gray-900">
                      ${bills.filter(bill => {
                        const dueDate = new Date(bill.due_date);
                        const today = new Date();
                        const diffTime = dueDate - today;
                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        return diffDays <= 7 && diffDays >= 0 && bill.status !== 'paid';
                      }).reduce((sum, bill) => sum + parseFloat(bill.amount), 0).toFixed(2)}
                    </p>
                    <p className="text-sm text-gray-500">
                      {bills.filter(bill => {
                        const dueDate = new Date(bill.due_date);
                        const today = new Date();
                        const diffTime = dueDate - today;
                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        return diffDays <= 7 && diffDays >= 0 && bill.status !== 'paid';
                      }).length} bills
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-orange-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* On Autopay */}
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
                    <p className="text-sm font-medium text-gray-600 mb-1">On Autopay</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {bills.filter(bill => bill.autopay_enabled).length}
                    </p>
                    <p className="text-sm text-green-600">AI optimized</p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <Zap className="w-6 h-6 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Monthly Total */}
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
                    <p className="text-sm font-medium text-gray-600 mb-1">Monthly Total</p>
                    <p className="text-2xl font-bold text-gray-900">
                      ${bills.filter(bill => bill.frequency === 'monthly').reduce((sum, bill) => sum + parseFloat(bill.amount), 0).toFixed(2)}
                    </p>
                    <p className="text-sm text-gray-500">All recurring</p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Receipt className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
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
      </div>
    </div>
  );
}
