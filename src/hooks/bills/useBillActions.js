import { useState, useCallback } from 'react';
import { toast } from "react-hot-toast";

export const useBillActions = (createBill, updateBill, deleteBill, markBillAsPaid, refetch, setProcessingBills, setPaidBills) => {
  // Form handling state
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    vendor: "",
    amount: "",
    dueDate: "",
    category: "utilities",
    frequency: "monthly",
    isRecurring: true,
    autopayEnabled: false,
    notificationDaysBefore: 3,
    lateFeeAmount: 0
  });
  const [formError, setFormError] = useState('');

  // Edit State
  const [showEditForm, setShowEditForm] = useState(false);
  const [editFormData, setEditFormData] = useState({});
  const [editFormError, setEditFormError] = useState('');
  const [editFormLoading, setEditFormLoading] = useState(false);

  // Delete State
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [billToDelete, setBillToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Payment State
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [billToPay, setBillToPay] = useState(null);
  const [paymentFormData, setPaymentFormData] = useState({
    paidAmount: '',
    paidDate: ''
  });
  const [paymentFormLoading, setPaymentFormLoading] = useState(false);
  const [paymentFormError, setPaymentFormError] = useState('');

  // Handlers
  const handleAddBill = useCallback(async (e) => {
    e.preventDefault();
    setFormError('');

    try {
      const response = await createBill(formData);
      if (response.success) {
        toast.success("Bill added successfully");
        setShowAddForm(false);
        setFormData({
            name: "",
            vendor: "",
            amount: "",
            dueDate: "",
            category: "utilities",
            frequency: "monthly",
            isRecurring: true,
            autopayEnabled: false,
            notificationDaysBefore: 3,
            lateFeeAmount: 0
        });
        refetch();
      } else {
        setFormError(response.error || "Failed to add bill");
      }
    } catch (err) {
      setFormError(err.message || "An error occurred");
    }
  }, [createBill, formData, refetch]);

  const handleEditClick = useCallback((bill) => {
    setEditFormData({
      ...bill,
      dueDate: bill.dueDate ? new Date(bill.dueDate).toISOString().split('T')[0] : '',
      nextDueDate: bill.nextDueDate ? new Date(bill.nextDueDate).toISOString().split('T')[0] : ''
    });
    setEditFormError('');
    setShowEditForm(true);
  }, []);

  const handleUpdateBill = useCallback(async (e) => {
    e.preventDefault();
    setEditFormLoading(true);
    setEditFormError('');

    try {
      const response = await updateBill(editFormData.id, editFormData);
      if (response.success) {
        toast.success("Bill updated successfully");
        setShowEditForm(false);
        refetch();
      } else {
        setEditFormError(response.error || "Failed to update bill");
      }
    } catch (error) {
      setEditFormError(error.message || "Failed to update bill");
    } finally {
      setEditFormLoading(false);
    }
  }, [updateBill, editFormData, refetch]);

  const handleDeleteClick = useCallback((bill) => {
    setBillToDelete(bill);
    setShowDeleteConfirm(true);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!billToDelete) return;
    setDeleteLoading(true);

    try {
      const response = await deleteBill(billToDelete.id);
      if (response.success) {
        toast.success("Bill deleted successfully");
        setShowDeleteConfirm(false);
        setBillToDelete(null);
        refetch();
      } else {
        toast.error(response.error || "Failed to delete bill");
      }
    } catch (error) {
      toast.error(error.message || "Failed to delete bill");
    } finally {
      setDeleteLoading(false);
    }
  }, [deleteBill, billToDelete, refetch]);

  const handlePayClick = useCallback((bill) => {
    setBillToPay(bill);
    setPaymentFormData({
      paidAmount: bill.amount?.toString() || '',
      paidDate: new Date().toISOString().split('T')[0]
    });
    setPaymentFormError('');
    setShowPaymentForm(true);
  }, []);

  const handlePaymentSubmit = useCallback(async (e) => {
    e.preventDefault();
    if (!billToPay) return;

    setPaymentFormLoading(true);
    setPaymentFormError('');

    // Optimistically mark as processing
    setProcessingBills(prev => new Set(prev).add(billToPay.id));

    try {
      const response = await markBillAsPaid(billToPay.id, {
        amount: parseFloat(paymentFormData.paidAmount),
        date: new Date(paymentFormData.paidDate).toISOString()
      });

      if (response.success) {
        toast.success(`Marked ${billToPay.name} as paid`);
        setShowPaymentForm(false);
        setBillToPay(null);
        
        // Mark as paid locally to hide immediately
        setPaidBills(prev => new Set(prev).add(billToPay.id));
        
        refetch();
      } else {
        setPaymentFormError(response.error || "Failed to mark as paid");
      }
    } catch (error) {
      setPaymentFormError(error.message || "Failed to mark as paid");
    } finally {
      setPaymentFormLoading(false);
      // Remove from processing state
      setProcessingBills(prev => {
        const next = new Set(prev);
        next.delete(billToPay?.id);
        return next;
      });
    }
  }, [markBillAsPaid, billToPay, paymentFormData, refetch, setProcessingBills, setPaidBills]);

  return {
    // Add
    showAddForm, setShowAddForm,
    formData, setFormData,
    formError, setFormError,
    handleAddBill,

    // Edit
    showEditForm, setShowEditForm,
    editFormData, setEditFormData,
    editFormError, setEditFormError,
    editFormLoading,
    handleEditClick,
    handleUpdateBill,

    // Delete
    showDeleteConfirm, setShowDeleteConfirm,
    billToDelete, setBillToDelete,
    deleteLoading,
    handleDeleteClick,
    handleConfirmDelete,

    // Pay
    showPaymentForm, setShowPaymentForm,
    billToPay, setBillToPay,
    paymentFormData, setPaymentFormData,
    paymentFormLoading,
    paymentFormError,
    handlePayClick,
    handlePaymentSubmit
  };
};
