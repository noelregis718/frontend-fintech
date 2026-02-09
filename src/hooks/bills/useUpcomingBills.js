import { useCallback } from 'react';

export const useUpcomingBills = (ALLOWED_BILL_CATEGORIES = ['utilities']) => {
  const startOfDay = (d) => { const nd = new Date(d); nd.setHours(0, 0, 0, 0); return nd; };
  const endOfDay = (d) => { const nd = new Date(d); nd.setHours(23, 59, 59, 999); return nd; };

  const calculateUpcomingBills = useCallback((billsList, days, processingBills = new Set(), paidBills = new Set()) => {
    if (!billsList || billsList.length === 0) return [];

    const now = new Date();
    const today = startOfDay(now);
    const futureDate = endOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));

    return billsList.filter(bill => {
      // Check effective status
      const isProcessing = processingBills.has(bill.id);
      const isPaid = paidBills.has(bill.id);
      const effectiveStatus = isPaid || isProcessing ? 'paid' : (bill.status || 'pending');

      if (effectiveStatus === 'paid') return false;

      // Filter by allowed categories for Plaid bills, but allow ALL manually created bills
      const isPersisted = bill.isPersisted;
      const billCategory = (bill.category || 'others').toLowerCase();
      const isAllowedCategory = ALLOWED_BILL_CATEGORIES.includes(billCategory);

      // If it's a Plaid bill (not persisted), enforce strict category filtering
      // If it's a manual bill (persisted), show it regardless of category
      if (!isPersisted && !isAllowedCategory) return false;

      // Check if bill has a due date - prioritize nextDueDate, fallback to dueDate
      const rawDue = bill.nextDueDate || bill.next_due_date || bill.dueDate || bill.due_date;
      if (!rawDue) return false;

      const dueDate = new Date(rawDue);
      if (isNaN(dueDate.getTime())) return false;

      const due = new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate());
      return due >= today && due <= futureDate;
    }).sort((a, b) => {
      // Sort by due date - prioritize nextDueDate
      const dateA = new Date(a.nextDueDate || a.next_due_date || a.dueDate || a.due_date);
      const dateB = new Date(b.nextDueDate || b.next_due_date || b.dueDate || b.due_date);
      return dateA - dateB;
    });
  }, [ALLOWED_BILL_CATEGORIES]);

  return { calculateUpcomingBills };
};
