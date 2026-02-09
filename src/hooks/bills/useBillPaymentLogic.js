import { useState, useCallback, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { useStripePayments } from '../useStripePayments';

/**
 * Custom hook to manage all bill payment logic, states, and handlers.
 * Encapsulates the complexity of Stripe interactions, loading states for individual bills,
 * and payment method management.
 */
export function useBillPaymentLogic(isAuthenticated) {
    // Core Stripe Hook
    const {
        createPaymentIntent,
        confirmPayment,
        getPaymentStatus,
        getPaymentMethods,
        savePaymentMethod,
        createSubscription,
        cancelSubscription
    } = useStripePayments();

    // Data State
    const [savedPaymentMethods, setSavedPaymentMethods] = useState([]);
    
    // Loading/Processing States (Sets for O(1) lookups)
    const [processingBills, setProcessingBills] = useState(new Set());
    const [loadingPaymentMethods, setLoadingPaymentMethods] = useState(false);
    const [savingPaymentMethods, setSavingPaymentMethods] = useState(false);
    const [loadingPaymentStatuses, setLoadingPaymentStatuses] = useState(new Set());
    const [confirmingPayments, setConfirmingPayments] = useState(new Set());
    const [creatingSubscriptions, setCreatingSubscriptions] = useState(new Set());

    // Result/Error States (Maps for ID -> Result associations)
    const [paymentMethodsError, setPaymentMethodsError] = useState(null);
    const [savePaymentMethodErrors, setSavePaymentMethodErrors] = useState(null);
    const [paymentStatuses, setPaymentStatuses] = useState(new Map());
    const [paymentStatusErrors, setPaymentStatusErrors] = useState(new Map());
    const [paymentConfirmations, setPaymentConfirmations] = useState(new Map());
    const [paymentConfirmationErrors, setPaymentConfirmationErrors] = useState(new Map());
    const [subscriptionCreations, setSubscriptionCreations] = useState(new Map());
    const [subscriptionCreationErrors, setSubscriptionCreationErrors] = useState(new Map());

    // -------------------------------------------------------------------------
    // Payment Methods Logic
    // -------------------------------------------------------------------------
    const fetchSavedPaymentMethods = useCallback(async () => {
        if (!isAuthenticated) return;
        
        setLoadingPaymentMethods(true);
        setPaymentMethodsError(null);
        try {
            const result = await getPaymentMethods();
            if (result.success) {
                setSavedPaymentMethods(result.data || []);
            } else {
                setPaymentMethodsError(result.error);
            }
        } catch (err) {
            setPaymentMethodsError("Failed to load payment methods");
        } finally {
            setLoadingPaymentMethods(false);
        }
    }, [isAuthenticated, getPaymentMethods]);

    // Initial fetch
    useEffect(() => {
        fetchSavedPaymentMethods();
    }, [fetchSavedPaymentMethods]);

    const savePaymentMethodForFuture = useCallback(async (paymentMethodId) => {
        setSavingPaymentMethods(true);
        setSavePaymentMethodErrors(null);
        try {
            const result = await savePaymentMethod(paymentMethodId, false); // Default false for now
            if (result.success) {
                toast.success("Payment method saved");
                fetchSavedPaymentMethods(); // Refresh list
            } else {
                setSavePaymentMethodErrors(result.error);
                toast.error("Failed to save payment method");
            }
        } catch (err) {
            setSavePaymentMethodErrors("Unexpected error saving payment method");
        } finally {
            setSavingPaymentMethods(false);
        }
    }, [savePaymentMethod, fetchSavedPaymentMethods]);

    // -------------------------------------------------------------------------
    // Bill Payment Logic (One-time)
    // -------------------------------------------------------------------------
    const handleStripePayment = useCallback(async (bill) => {
        if (!bill || !bill.id) return;

        // Prevent double click
        if (processingBills.has(bill.id)) return;

        setProcessingBills(prev => new Set(prev).add(bill.id));
        try {
            const result = await createPaymentIntent(bill.id);
            if (result.success) {
                toast.success("Payment initiated. Please confirm.");
                // Here we usually expect the UI to show confirmation options or redirect
                // The BillCard might need to know the paymentIntent was created to show the "Confirm" buttons
                // Logic depends on how BillCard consumes 'bill.paymentIntentId'.
                // If createPaymentIntent returns an updated bill or PI ID, we need to propagate that.
                // Assuming 'refreshBills' will be called by the parent after this action if needed,
                // or we update local state if we had it.
                // For now, let's assume the parent refreshes data or the result contains the needed info.
                return result.data; 
            } else {
                toast.error(result.error || "Failed to initiate payment");
            }
        } catch (err) {
            toast.error("Payment initiation failed");
        } finally {
            setProcessingBills(prev => {
                const next = new Set(prev);
                next.delete(bill.id);
                return next;
            });
        }
    }, [createPaymentIntent, processingBills]);

    const confirmPaymentIntent = useCallback(async (bill, paymentMethodId) => {
        if (!bill.paymentIntentId) {
            toast.error("No payment initiated for this bill");
            return;
        }

        setConfirmingPayments(prev => new Set(prev).add(bill.id));
        setPaymentConfirmationErrors(prev => {
            const next = new Map(prev);
            next.delete(bill.id);
            return next;
        });

        try {
            const result = await confirmPayment(bill.paymentIntentId, paymentMethodId);
            if (result.success) {
                setPaymentConfirmations(prev => new Map(prev).set(bill.id, {
                    status: result.data.status,
                    amount: result.data.amount
                }));
                toast.success("Payment confirmed successfully!");
                // Optionally trigger a refresh of the bill list here or via callback
            } else {
                setPaymentConfirmationErrors(prev => new Map(prev).set(bill.id, result.error));
                toast.error(result.error || "Payment confirmation failed");
            }
        } catch (err) {
            setPaymentConfirmationErrors(prev => new Map(prev).set(bill.id, "Confirmation error"));
        } finally {
            setConfirmingPayments(prev => {
                const next = new Set(prev);
                next.delete(bill.id);
                return next;
            });
        }
    }, [confirmPayment]);

    // -------------------------------------------------------------------------
    // Status Checking
    // -------------------------------------------------------------------------
    const fetchPaymentStatus = useCallback(async (bill) => {
        if (!bill.paymentIntentId) return;

        setLoadingPaymentStatuses(prev => new Set(prev).add(bill.id));
        setPaymentStatusErrors(prev => {
             const next = new Map(prev);
             next.delete(bill.id);
             return next;
        });

        try {
            const result = await getPaymentStatus(bill.paymentIntentId);
            if (result.success) {
                setPaymentStatuses(prev => new Map(prev).set(bill.id, result.data));
            } else {
                setPaymentStatusErrors(prev => new Map(prev).set(bill.id, result.error));
            }
        } catch (err) {
            setPaymentStatusErrors(prev => new Map(prev).set(bill.id, "Failed to fetch status"));
        } finally {
             setLoadingPaymentStatuses(prev => {
                const next = new Set(prev);
                next.delete(bill.id);
                return next;
            });
        }
    }, [getPaymentStatus]);

    // -------------------------------------------------------------------------
    // Subscription Logic
    // -------------------------------------------------------------------------
    const createSubscriptionForBill = useCallback(async (bill, paymentMethodId) => {
        setCreatingSubscriptions(prev => new Set(prev).add(bill.id));
        setSubscriptionCreationErrors(prev => {
            const next = new Map(prev);
            next.delete(bill.id);
            return next;
        });

        try {
            const result = await createSubscription(bill.id, paymentMethodId);
            if (result.success) {
                setSubscriptionCreations(prev => new Map(prev).set(bill.id, result.data));
                toast.success("Subscription created for auto-pay");
            } else {
                setSubscriptionCreationErrors(prev => new Map(prev).set(bill.id, result.error));
                toast.error(result.error || "Subscription creation failed");
            }
        } catch (err) {
             setSubscriptionCreationErrors(prev => new Map(prev).set(bill.id, "Failed to create subscription"));
        } finally {
             setCreatingSubscriptions(prev => {
                const next = new Set(prev);
                next.delete(bill.id);
                return next;
            });
        }
    }, [createSubscription]);

    return {
        // Data
        savedPaymentMethods,
        
        // Processing Sets
        processingBills,
        loadingPaymentMethods,
        savingPaymentMethods,
        loadingPaymentStatuses,
        confirmingPayments,
        creatingSubscriptions,
        
        // Result Maps
        paymentMethodsError,
        savePaymentMethodErrors,
        paymentStatuses,
        paymentStatusErrors,
        paymentConfirmations,
        paymentConfirmationErrors,
        subscriptionCreations,
        subscriptionCreationErrors,
        
        // Handlers
        fetchSavedPaymentMethods, // Exposed if manual refresh needed
        savePaymentMethodForFuture,
        handleStripePayment,
        confirmPaymentIntent,
        fetchPaymentStatus,
        createSubscriptionForBill
    };
}
