import { useState, useEffect, useCallback } from 'react';
import { PlaidService } from '../../services/api/plaidService';

/**
 * Hook to fetch Plaid liabilities and return them as bill-shaped objects.
 * These include credit card minimum payments, student loan payments, and mortgage payments.
 * They can be merged into the bill manager alongside backend bills and transaction-derived bills.
 */
export const useLiabilityBills = (isAuthenticated) => {
  const [liabilityBills, setLiabilityBills] = useState([]);
  const [liabilityLoading, setLiabilityLoading] = useState(false);
  const [liabilityError, setLiabilityError] = useState(null);

  const fetchLiabilityBills = useCallback(async () => {
    if (!isAuthenticated) return;
    setLiabilityLoading(true);
    setLiabilityError(null);
    try {
      const response = await PlaidService.getLiabilitiesAsBills();
      if (response.success && response.data?.bills) {
        setLiabilityBills(response.data.bills);
      } else {
        setLiabilityBills([]);
      }
    } catch (err) {
      console.error('Failed to fetch liability bills:', err);
      setLiabilityError(err.message || 'Failed to fetch liabilities');
      setLiabilityBills([]);
    } finally {
      setLiabilityLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchLiabilityBills();
  }, [fetchLiabilityBills]);

  return {
    liabilityBills,
    liabilityLoading,
    liabilityError,
    refetchLiabilityBills: fetchLiabilityBills
  };
};
