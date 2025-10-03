import React, { useCallback, useState, useEffect } from 'react';
import { usePlaidLink } from 'react-plaid-link';
import { PlaidService } from '../../services/api/plaidService';
import { getDefaultLinkTokenPayload } from '../../config/plaid';
import { toast } from 'react-hot-toast';
import { Button } from '../ui/button';
import { Loader2, CreditCard } from 'lucide-react';
import { useAuth } from '../../services/auth/AuthContext';

export default function PlaidLink({ onSuccess, onExit, onError, className = '', buttonText = 'Connect Bank Account' }) {
	const { user, isAuthenticated } = useAuth();
	const [linkToken, setLinkToken] = useState(null);
	const [isCreatingToken, setIsCreatingToken] = useState(false);
	const [isConnecting, setIsConnecting] = useState(false);
	const [retryCount, setRetryCount] = useState(0);
	const [hasFailed, setHasFailed] = useState(false);

	// Build payload following previous working implementation pattern
	const buildCreateTokenPayload = () => {
		// Minimal payload structure that worked in previous implementation
		return {};
	};

	// Fetch Link token following Plaid API Documentation
	const createLinkToken = async () => {
		if (!isAuthenticated) {
			toast.error('Please log in to connect your bank.');
			return;
		}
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

			if (response.success) {
				// Extract link_token from Plaid API response - try multiple possible fields
				const token = response.data?.link_token ||
					response.data?.linkToken ||
					response.data?.data?.link_token ||
					response.link_token ||
					response.data;

				console.log('🔍 Extracted token:', token ? `${token.substring(0, 20)}...` : 'No token found');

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
			toast.error(`Failed to initialize bank connection: ${message}`);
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
			toast.error(`Failed to initialize bank connection: ${apiMessage}`);
			if (onError) onError(apiMessage);
		} finally {
			setIsCreatingToken(false);
		}
	};

	useEffect(() => {
		// Only auto-retry if we haven't failed yet and retry count is low
		if (retryCount < 2 && !hasFailed) {
			createLinkToken();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [retryCount, hasFailed]);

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
	}, [onSuccess, onError, isConnecting]);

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
		clientName: import.meta.env.VITE_PLAID_CLIENT_NAME || import.meta.env.REACT_APP_PLAID_CLIENT_NAME || 'Ankfin'
	});

	const handleRetry = () => {
		setHasFailed(false);
		setRetryCount(prev => prev + 1);
		setLinkToken(null);
		createLinkToken();
	};

	const handleClick = () => {
		if (hasFailed) {
			handleRetry();
			return;
		}

		if (!ready || !linkToken) {
			toast.loading('Preparing Plaid...', { id: 'plaid-prepare' });
			setTimeout(() => toast.dismiss('plaid-prepare'), 800);
			return;
		}
		open();
	};

	const loading = isCreatingToken || isConnecting || (!ready && !hasFailed);
	const buttonClass = hasFailed
		? `w-full bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-700 hover:to-red-700 text-white font-semibold ${className}`
		: `w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold ${className}`;

	return (
		<Button onClick={handleClick} disabled={loading && !hasFailed} className={buttonClass}>
			{hasFailed ? (
				<>
					<CreditCard className="w-5 h-5 mr-2" />
					Connect Bank Account
				</>
			) : loading ? (
				<>
					<Loader2 className="w-5 h-5 mr-2 animate-spin" />
					Preparing...
				</>
			) : (
				<>
					<CreditCard className="w-5 h-5 mr-2" />
					{buttonText}
				</>
			)}
		</Button>
	);
}
