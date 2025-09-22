import { useState, useEffect, useCallback } from 'react';

export const useRateLimit = () => {
  const [status, setStatus] = useState({
    isRateLimited: false,
    requestCount: 0,
    maxRequests: 100,
    timeUntilReset: 0,
    lastRequestTime: 0
  });

  // Simple rate limit status - can be enhanced later
  const canMakeRequest = useCallback(() => {
    return !status.isRateLimited;
  }, [status.isRateLimited]);

  const getCurrentStatus = useCallback(() => {
    return status;
  }, [status]);

  const resetRateLimit = useCallback(() => {
    setStatus(prev => ({
      ...prev,
      isRateLimited: false,
      requestCount: 0,
      timeUntilReset: 0
    }));
  }, []);

  const formatTimeRemaining = useCallback((milliseconds) => {
    const seconds = Math.ceil(milliseconds / 1000);
    if (seconds < 60) {
      return `${seconds}s`;
    }
    const minutes = Math.ceil(seconds / 60);
    return `${minutes}m`;
  }, []);

  const getProgressPercentage = useCallback(() => {
    const { requestCount, maxRequests } = status;
    return Math.min((requestCount / maxRequests) * 100, 100);
  }, [status]);

  const isRateLimited = useCallback(() => {
    return status.isRateLimited;
  }, [status.isRateLimited]);

  return {
    status,
    canMakeRequest,
    getCurrentStatus,
    resetRateLimit,
    formatTimeRemaining,
    getProgressPercentage,
    isRateLimited,
    // Computed values
    requestCount: status.requestCount,
    maxRequests: status.maxRequests,
    timeUntilReset: status.timeUntilReset,
    progressPercentage: getProgressPercentage(),
  };
};
