import React, { useCallback, useState, useEffect, forwardRef, useImperativeHandle } from 'react';
import { usePlaidLink } from 'react-plaid-link';
import { PlaidService } from '../../services/api/plaidService';
import { getDefaultLinkTokenPayload } from '../../config/plaid';
import { toast } from 'react-hot-toast';
import { Button } from '../ui/button';
import { Loader2, CreditCard } from 'lucide-react';
import { useAuth } from '../../services/auth/AuthContext';
import { useFinancialDataContext } from '../../contexts/FinancialDataContext';

const PlaidLink = forwardRef(({ onSuccess, onExit, onError, className = '', buttonText = 'Connect Bank Account' }, ref) => {
	const { user, isAuthenticated } = useAuth();
	const [linkToken, setLinkToken] = useState(null);
	const [isCreatingToken, setIsCreatingToken] = useState(false);
	const [isConnecting, setIsConnecting] = useState(false);
	const [retryCount, setRetryCount] = useState(0);
	const [hasFailed, setHasFailed] = useState(false);
	const [lastApiCall, setLastApiCall] = useState(0);

	let financialDataContext = null;
	try {
		financialDataContext = useFinancialDataContext();
	} catch (error) {
		console.log('ℹ️ PlaidLink: FinancialDataContext not available, proceeding without auto-refresh');
	}

	const syncAndRefreshTransactions = useCallback(async (exchangeData, metadata) => {
		try {
			const itemsResponse = await PlaidService.getItems();
			let items = itemsResponse?.data?.items || itemsResponse?.data?.data || itemsResponse?.data || [];
			if (!Array.isArray(items) && Array.isArray(items?.items)) {
				items = items.items;
			}
			if (!Array.isArray(items)) {
				items = [];
			}

			const itemIds = new Set();
			const addItemId = (id) => {
				if (!id) return;
				const strId = String(id).trim();
				if (!strId || strId === 'undefined' || strId === 'null') return;
				itemIds.add(strId);
			};

			addItemId(exchangeData?.item_id);
			addItemId(exchangeData?.item?.item_id);
			addItemId(exchangeData?.item?.id);
			addItemId(exchangeData?.data?.item_id);
			if (Array.isArray(exchangeData?.items)) {
				exchangeData.items.forEach(item => addItemId(item?.item_id || item?.id));
			}
			if (Array.isArray(exchangeData?.data?.items)) {
				exchangeData.data.items.forEach(item => addItemId(item?.item_id || item?.id));
			}
			if (metadata?.item?.item_id) {
				addItemId(metadata.item.item_id);
			}

			if (itemIds.size === 0) {
				items.forEach(item => addItemId(item?.item_id || item?.id));
			}

			if (itemIds.size > 0) {
				const today = new Date();
				const start = new Date(today);
				start.setDate(today.getDate() - 30);
				const payload = {
					startDate: start.toISOString().split('T')[0],
					endDate: today.toISOString().split('T')[0],
					count: 500
				};

				const syncResults = await Promise.allSettled(Array.from(itemIds).map(itemId => PlaidService.syncItemTransactions(itemId, payload)));

				// Check if any sync was successful
				const hasSuccessfulSync = syncResults.some(result => result.status === 'fulfilled' && result.value?.success);

				// Auto-refresh balances after successful sync
				if (hasSuccessfulSync) {
					try {
						console.log('🔄 PlaidLink: Refreshing balances after transaction sync...');
						if (financialDataContext?.refetchPlaid) {
							await financialDataContext.refetchPlaid();
						}
						console.log('✅ PlaidLink: Balances refreshed after sync');
					} catch (error) {
						console.warn('⚠️ PlaidLink: Failed to refresh balances after sync:', error);
					}
				}
			}
		} catch (error) {
			console.error('❌ PlaidLink: Failed to sync transactions after link:', error);
		}

		try {
			if (financialDataContext?.refetchAll) {
				financialDataContext.refetchAll();
			} else {
				financialDataContext?.refetchTransactions?.();
				financialDataContext?.refetchPlaid?.();
			}
		} catch (error) {
			console.error('❌ PlaidLink: Failed to refresh financial data:', error);
		}
	}, [financialDataContext]);

	// Build payload following previous working implementation pattern
	const buildCreateTokenPayload = () => {
		// Only send products — backend handles all other config (credentials, client_name, etc.)
		return { products: ['transactions', 'liabilities'] };
	};

	// Fetch Link token following Plaid API Documentation
	const createLinkToken = async () => {
		if (!isAuthenticated) {
			toast.error('Please log in to connect your bank.');
			return;
		}

		// Prevent multiple simultaneous token creation requests
		if (isCreatingToken) {
			console.log('🚫 PlaidLink: Token creation already in progress, ignoring duplicate request');
			return;
		}

		// Debounce rapid API calls (prevent calls within 2 seconds)
		const now = Date.now();
		if (now - lastApiCall < 2000) {
			console.log('🚫 PlaidLink: API call too soon, debouncing request');
			return;
		}
		setLastApiCall(now);

		setIsCreatingToken(true);

		try {
			const payload = buildCreateTokenPayload();
			console.log('🔄 Creating Plaid link token with proper API spec:', payload);
			console.log('🔍 Environment check:', {
				hasClientId: !!(import.meta.env.VITE_PLAID_CLIENT_ID || import.meta.env.REACT_APP_PLAID_CLIENT_ID),
				env: import.meta.env.VITE_PLAID_ENV || import.meta.env.REACT_APP_PLAID_ENV || 'sandbox'
			});

			const response = await PlaidService.createLinkToken(payload);

			console.log('🔍 Full response from PlaidService:', response);
			console.log('🔍 Response structure:', {
				success: response.success,
				hasData: !!response.data,
				dataKeys: response.data ? Object.keys(response.data) : [],
				linkToken: response.data?.link_token,
				fullData: JSON.stringify(response.data)
			});

			if (response.success) {
				// Extract link_token from Plaid API response - try multiple possible fields
				const token = response.data?.link_token ||
					response.data?.linkToken ||
					response.data?.data?.link_token ||
					response.link_token ||
					response.data;

				console.log('🔍 Extracted token:', token ? `${token.substring(0, 20)}...` : 'No token found');
				console.log('🔍 Token type:', typeof token);

				if (token) {
					console.log('✅ Link token created successfully');
					setLinkToken(token);
					setHasFailed(false);
					return;
				} else {
					console.error('❌ No token found in response data:', response.data);
				}
			}

			const message = response.error || 'Failed to create link token';
			console.error('❌ Link token creation failed:', message);
			console.error('❌ Full response:', response);
			setHasFailed(true);
			// Don't show toast error - only log it and set failed state
			// toast.error(`Failed to initialize bank connection: ${message}`);
			if (onError) onError(message);

		} catch (error) {
			console.error('❌ Plaid createLinkToken error:', error);
			console.error('❌ Error details:', {
				message: error.message,
				status: error.response?.status,
				data: error.response?.data
			});

			const apiMessage = error?.response?.data?.error_message ||
				error?.response?.data?.message ||
				error?.message ||
				'Unknown error';
			setHasFailed(true);
			// Don't show toast error - only log it and set failed state
			// toast.error(`Failed to initialize bank connection: ${apiMessage}`);
			if (onError) onError(apiMessage);
		} finally {
			setIsCreatingToken(false);
		}
	};

	useEffect(() => {
		// Don't auto-create token - only create when user clicks connect
		// This prevents error toasts from showing on page load
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const onPlaidSuccess = useCallback(async (publicToken, metadata) => {
		// Prevent duplicate requests if already connecting
		if (isConnecting) {
			console.log('🚫 PlaidLink: Ignoring duplicate success callback');
			return;
		}

		setIsConnecting(true);
		try {
			console.log('🔄 PlaidLink: Exchanging public token:', {
				publicTokenPreview: publicToken ? `${publicToken.substring(0, 20)}...` : null,
				institutionName: metadata?.institution?.name
			});

			const exchangeResponse = await PlaidService.exchangePublicToken({
				publicToken: publicToken,
				metadata
			});

			if (exchangeResponse.success) {
				await syncAndRefreshTransactions(exchangeResponse.data, metadata);
				if (onSuccess) onSuccess(exchangeResponse.data, metadata);
				toast.success(`Connected ${metadata?.institution?.name || 'bank'}!`);
			} else {
				toast.error(exchangeResponse.error || 'Failed to complete connection.');
				if (onError) onError(exchangeResponse.error);
			}
		} catch (error) {
			console.error('❌ PlaidLink: Exchange error:', error);
			const apiMessage = error?.response?.data?.message || error?.message || 'Unknown error';
			toast.error('Failed to complete connection.');
			if (onError) onError(apiMessage);
		} finally {
			setIsConnecting(false);
		}
	}, [onSuccess, onError, isConnecting, syncAndRefreshTransactions]);

	const onPlaidExit = useCallback((error, metadata) => {
		if (error) {
			const msg = error?.error_message || 'Link exited';
			console.warn('Plaid exit:', msg, metadata);
		}
		if (onExit) onExit(error, metadata);
	}, [onExit]);

	const { open, ready } = usePlaidLink({
		token: linkToken,
		onSuccess: onPlaidSuccess,
		onExit: onPlaidExit,
		env: import.meta.env.VITE_PLAID_ENV || import.meta.env.REACT_APP_PLAID_ENV || 'sandbox',
		clientName: import.meta.env.VITE_PLAID_CLIENT_NAME || import.meta.env.REACT_APP_PLAID_CLIENT_NAME || 'AnkFin'
	});

	// Auto-open Plaid when token becomes ready after user interaction
	useEffect(() => {
		if (ready && linkToken && !isCreatingToken && !isConnecting) {
			// Small delay to ensure everything is properly initialized
			const timer = setTimeout(() => {
				console.log('🚀 Auto-opening Plaid Link...');
				open();
			}, 500);
			return () => clearTimeout(timer);
		}
	}, [ready, linkToken, isCreatingToken, isConnecting, open]);

	const handleRetry = async () => {
		// Prevent multiple retry attempts
		if (isCreatingToken) {
			console.log('🚫 PlaidLink: Retry already in progress, ignoring duplicate retry');
			return;
		}

		setHasFailed(false);
		setRetryCount(prev => prev + 1);
		setLinkToken(null);
		await createLinkToken();
		// After retry, wait for token to be ready and open
		setTimeout(() => {
			if (ready && linkToken) {
				open();
			}
		}, 1000);
	};

	useImperativeHandle(ref, () => ({
		handleOpen: () => {
			handleClick();
		}
	}));

	const handleClick = async () => {
		// Prevent multiple clicks while processing
		if (isCreatingToken || isConnecting) {
			console.log('🚫 PlaidLink: Already processing, ignoring click');
			return;
		}

		if (hasFailed) {
			await handleRetry();
			return;
		}

		// Create token on demand when user clicks
		if (!linkToken) {
			await createLinkToken();
			// The useEffect will handle opening when ready
			return;
		}

		// If we have a token, open immediately
		if (ready && linkToken) {
			open();
		}
	};

	const loading = isCreatingToken || isConnecting;
	const buttonClass = hasFailed
		? `w-full bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-700 hover:to-red-700 text-white font-semibold ${className}`
		: `w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold ${className}`;

	return (
		<div ref={ref}>
			<Button onClick={handleClick} disabled={loading} className={buttonClass}>
				{hasFailed ? (
					<>
						<CreditCard className="w-5 h-5 mr-2" />
						Retry Connection
					</>
				) : loading ? (
					<>
						<Loader2 className="w-5 h-5 mr-2 animate-spin" />
						{isCreatingToken ? 'Preparing...' : 'Connecting...'}
					</>
				) : (
					<>
						<CreditCard className="w-5 h-5 mr-2" />
						{buttonText}
					</>
				)}
			</Button>
		</div>
	);
});

PlaidLink.displayName = 'PlaidLink';

export default PlaidLink;
