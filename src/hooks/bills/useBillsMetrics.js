import { useCallback } from 'react';

export const useBillsMetrics = (ALLOWED_BILL_CATEGORIES = ['utilities']) => {
  // Get effective status helper (internal to calculations)
  const getEffectiveStatus = (bill, processingBills = new Set(), paidBills = new Set()) => {
    // If we pass sets, use them. Otherwise assume we're just checking raw status if sets are empty/undefined
    const isProcessing = processingBills.has(bill.id);
    const isPaid = paidBills.has(bill.id);
    const originalStatus = bill.status || 'pending';
    return isPaid || isProcessing ? 'paid' : originalStatus;
  };

  const calculateSummaryFromBills = useCallback((billsList, processingBills, paidBills) => {
    if (!billsList || billsList.length === 0) {
      return {
        totalActiveBills: 0,
        totalMonthlyAmount: 0,
        upcomingBills: 0,
        overdueBills: 0,
        aiDetectedBills: 0
      };
    }

    const activeBills = billsList.filter(bill => 
      getEffectiveStatus(bill, processingBills, paidBills) !== 'paid'
    );
    const totalAmount = activeBills.reduce((sum, bill) => sum + (parseFloat(bill.amount) || 0), 0);
    const aiDetected = billsList.filter(bill => bill.aiDetected).length;

    return {
      totalActiveBills: activeBills.length,
      totalMonthlyAmount: totalAmount,
      upcomingBills: activeBills.length,
      overdueBills: 0, // Would need date comparison for accurate count
      aiDetectedBills: aiDetected
    };
  }, []);

  const calculateActiveBillsInTimeframe = useCallback((billsList, days, processingBills, paidBills) => {
    if (!billsList || billsList.length === 0) return 0;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const futureDate = new Date(today);
    futureDate.setDate(futureDate.getDate() + days);

    return billsList.filter(bill => {
      // Only count non-paid bills
      if (getEffectiveStatus(bill, processingBills, paidBills) === 'paid') return false;

      // Filter by allowed categories only (utilities and other essential bills)
      const billCategory = (bill.category || 'others').toLowerCase();
      const isAllowedCategory = ALLOWED_BILL_CATEGORIES.includes(billCategory);
      if (!isAllowedCategory) return false;

      // Check if bill has a due date within the timeframe
      const rawDue = bill.nextDueDate || bill.next_due_date || bill.dueDate || bill.due_date;
      if (!rawDue) return false;

      const dueDate = new Date(rawDue);
      if (isNaN(dueDate.getTime())) return false;

      dueDate.setHours(0, 0, 0, 0);
      return dueDate >= today && dueDate <= futureDate;
    }).length;
  }, [ALLOWED_BILL_CATEGORIES]);

  const calculateActiveBillsAmountInTimeframe = useCallback((billsList, days, processingBills, paidBills) => {
    if (!billsList || billsList.length === 0) return 0;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const futureDate = new Date(today);
    futureDate.setDate(futureDate.getDate() + days);

    return billsList.filter(bill => {
      if (getEffectiveStatus(bill, processingBills, paidBills) === 'paid') return false;

      const billCategory = (bill.category || 'others').toLowerCase();
      const isAllowedCategory = ALLOWED_BILL_CATEGORIES.includes(billCategory);
      if (!isAllowedCategory) return false;

      const rawDue = bill.nextDueDate || bill.next_due_date || bill.dueDate || bill.due_date;
      if (!rawDue) return false;

      const dueDate = new Date(rawDue);
      if (isNaN(dueDate.getTime())) return false;

      dueDate.setHours(0, 0, 0, 0);
      return dueDate >= today && dueDate <= futureDate;
    }).reduce((sum, bill) => {
      const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : (bill.amount || 0);
      return sum + amount;
    }, 0);
  }, [ALLOWED_BILL_CATEGORIES]);

  return {
    calculateSummaryFromBills,
    calculateActiveBillsInTimeframe,
    calculateActiveBillsAmountInTimeframe
  };
};
