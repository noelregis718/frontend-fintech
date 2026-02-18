import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import { CreditsService } from '../../services/api/creditsService';

export const useChatCredits = (isAuthenticated, authUser, selectedConversationId) => {
  const [creditBalance, setCreditBalance] = useState(null);
  const [creditLoading, setCreditLoading] = useState(false);
  const [creditError, setCreditError] = useState(null);
  
  const [creditPackages, setCreditPackages] = useState([]);
  const [creditPackagesLoading, setCreditPackagesLoading] = useState(false);
  
  const [purchasingPackageId, setPurchasingPackageId] = useState(null);
  const [clientSecret, setClientSecret] = useState(null);
  
  const [creditHistory, setCreditHistory] = useState([]);
  const [creditHistoryLoading, setCreditHistoryLoading] = useState(false);
  
  const [creditAnalytics, setCreditAnalytics] = useState(null);
  const [creditAnalyticsLoading, setCreditAnalyticsLoading] = useState(false);
  
  const [conversationCredits, setConversationCredits] = useState(null);
  const [conversationCreditsLoading, setConversationCreditsLoading] = useState(false);
  
  const [initializingCredits, setInitializingCredits] = useState(false);
  const [bonusSubmitting, setBonusSubmitting] = useState(false);

  const fetchCredits = useCallback(async () => {
    if (!isAuthenticated) {
      setCreditBalance(null);
      return;
    }
    setCreditLoading(true);
    setCreditError(null);
    try {
      const res = await CreditsService.getBalance();
      const payload = res?.data || {};
      const data = payload.data || payload;
      setCreditBalance(data || null);
    } catch (err) {
      console.error("❌ Failed to load Clarity credits balance:", err);
      setCreditError("Unable to load credits");
    } finally {
      setCreditLoading(false);
    }
  }, [isAuthenticated]);

  const fetchPackages = useCallback(async () => {
    if (!isAuthenticated) return;
    setCreditPackagesLoading(true);
    try {
      const res = await CreditsService.getPackages();
      const payload = res?.data || {};
      const data = payload.data || payload;
      setCreditPackages(Array.isArray(data?.packages) ? data.packages : []);
    } catch (err) {
      console.error("❌ Failed to load Clarity credits packages:", err);
    } finally {
      setCreditPackagesLoading(false);
    }
  }, [isAuthenticated]);

  const fetchHistory = useCallback(async () => {
    if (!isAuthenticated) return;
    setCreditHistoryLoading(true);
    try {
      const res = await CreditsService.getHistory({ page: 1, limit: 20 });
      const payload = res?.data || {};
      const data = payload.data || payload;
      setCreditHistory(Array.isArray(data?.transactions) ? data.transactions : []);
    } catch (err) {
      console.error("❌ Failed to load Clarity credits history:", err);
    } finally {
      setCreditHistoryLoading(false);
    }
  }, [isAuthenticated]);

  const fetchAnalytics = useCallback(async () => {
    if (!isAuthenticated) return;
    setCreditAnalyticsLoading(true);
    try {
      const res = await CreditsService.getAnalytics();
      const payload = res?.data || {};
      const data = payload.data || payload;
      setCreditAnalytics(data || null);
      if (data && typeof data.balance === 'number') {
        setCreditBalance(prev => ({
          ...(prev || {}),
          balance: data.balance,
          conversationsRemaining: data.balance,
          lifetimeEarned: data.lifetimeEarned ?? prev?.lifetimeEarned,
          lifetimeSpent: data.lifetimeSpent ?? prev?.lifetimeSpent
        }));
      }
    } catch (err) {
      console.error("❌ Failed to load Clarity credits analytics:", err);
    } finally {
      setCreditAnalyticsLoading(false);
    }
  }, [isAuthenticated]);

  const fetchConversationCredits = useCallback(async (convoId) => {
    if (!convoId) {
      setConversationCredits(null);
      return;
    }
    setConversationCreditsLoading(true);
    try {
      const res = await CreditsService.getConversationStatus(convoId);
      const payload = res?.data || {};
      const data = payload.data || payload;
      setConversationCredits(data || null);
    } catch (err) {
      console.error("❌ Failed to load conversation credits status:", err);
    } finally {
      setConversationCreditsLoading(false);
    }
  }, []);

  const initiatePurchasePackage = async (pkgId) => {
    if (!pkgId || purchasingPackageId) return null;
    try {
      setPurchasingPackageId(pkgId);
      setClientSecret(null);
      // We pass confirm: false if we want the frontend to handle confirmation via Stripe SDK
      const response = await CreditsService.purchasePackage(pkgId, false);
      const payload = response?.data || {};
      const data = payload.data || payload;
      
      if (data?.clientSecret) {
        setClientSecret(data.clientSecret);
        return data; 
      } else if (data?.paymentIntentId) {
        // Fallback for older API versions or if it returns Pi but no secret? 
        // Usually, Stripe SDK needs the secret.
        return data;
      }
      return null;
    } catch (err) {
      console.error('❌ Failed to initiate credit package purchase:', err);
      toast.error('Unable to start credit purchase. Please try again.');
      return null;
    } finally {
      setPurchasingPackageId(null);
    }
  };

  const confirmPurchasePackage = async (paymentIntentId) => {
    if (!paymentIntentId) return null;
    try {
      const response = await CreditsService.confirmPurchase(paymentIntentId);
      const payload = response?.data || {};
      const data = payload.data || payload;
      
      if (data?.newBalance !== undefined) {
        setCreditBalance(prev => ({
          ...(prev || {}),
          balance: data.newBalance,
          conversationsRemaining: data.newBalance
        }));
        await fetchAnalytics();
        await fetchHistory();
        return data;
      }
      return null;
    } catch (err) {
      console.error('❌ Failed to confirm credit package purchase:', err);
      return null;
    }
  };

  const handlePurchasePackage = async (pkg) => {
    if (!pkg?.id || purchasingPackageId) return;
    try {
      setPurchasingPackageId(pkg.id);
      const response = await CreditsService.purchasePackage(pkg.id);
      const payload = response?.data || {};
      const data = payload.data || payload;
      // ... keep existing logic for backward compatibility if needed, or replace it
    } catch (err) {
      console.error('❌ Failed to purchase credit package:', err);
      toast.error('Purchase failed. Please try again.');
    } finally {
      setPurchasingPackageId(null);
    }
  };

  const handleInitializeCredits = async () => {
    if (initializingCredits) return;
    try {
      setInitializingCredits(true);
      await CreditsService.initializeCredits(0);
      toast.success('Credits initialized for your account.');
      fetchCredits();
      fetchAnalytics();
    } catch (err) {
      const apiData = err?.response?.data;
      const apiMessage = (apiData && (apiData.error || apiData.message)) || err?.message || 'Unable to initialize credits.';
      toast.error(apiMessage);
    } finally {
      setInitializingCredits(false);
    }
  };

  const handleAddBonusCredits = async (amount, reason) => {
    if (bonusSubmitting) return;
    const amountNumber = Number(amount);
    if (!Number.isFinite(amountNumber) || amountNumber === 0) {
      toast.error('Enter a non-zero bonus amount.');
      return;
    }
    try {
      setBonusSubmitting(true);
      await CreditsService.addBonusCredits({
        userId: authUser?.id,
        amount: amountNumber,
        reason: reason || 'Bonus credits'
      });
      toast.success('Bonus credits added successfully.');
      fetchCredits();
      fetchAnalytics();
      return true;
    } catch (err) {
      console.error('❌ Failed to add bonus credits:', err);
      toast.error('Unable to add bonus credits.');
      return false;
    } finally {
      setBonusSubmitting(false);
    }
  };

  useEffect(() => {
    fetchCredits();
  }, [fetchCredits]);

  useEffect(() => {
    fetchPackages();
  }, [fetchPackages]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  return {
    creditBalance,
    creditLoading,
    creditError,
    creditPackages,
    creditPackagesLoading,
    purchasingPackageId,
    creditHistory,
    creditHistoryLoading,
    creditAnalytics,
    creditAnalyticsLoading,
    conversationCredits,
    conversationCreditsLoading,
    fetchConversationCredits,
    handlePurchasePackage,
    initiatePurchasePackage,
    confirmPurchasePackage,
    clientSecret,
    setClientSecret,
    refreshCredits: () => {
      fetchCredits();
      fetchAnalytics();
      fetchHistory();
    },
    handleInitializeCredits,
    handleAddBonusCredits,
    initializingCredits,
    bonusSubmitting
  };
};
