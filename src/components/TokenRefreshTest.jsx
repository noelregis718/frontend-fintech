import React, { useState, useEffect } from 'react';
import { useAuth } from '../services/auth/AuthContext';
import { getToken, getRefreshToken, isTokenValid, getTokenExpiration } from '../services/storage/tokenStorage';
import tokenRefreshService from '../services/auth/tokenRefreshService';
import { Button } from './ui/button';

export default function TokenRefreshTest() {
	const { user, token, isAuthenticated } = useAuth();
	const [tokenInfo, setTokenInfo] = useState({});
	const [refreshStatus, setRefreshStatus] = useState('idle');

	useEffect(() => {
		const updateTokenInfo = () => {
			const currentToken = getToken();
			const currentRefreshToken = getRefreshToken();
			const expiration = getTokenExpiration(currentToken);
			const isValid = isTokenValid(currentToken);

			setTokenInfo({
				hasToken: !!currentToken,
				hasRefreshToken: !!currentRefreshToken,
				tokenPreview: currentToken ? `${currentToken.substring(0, 20)}...` : 'None',
				refreshTokenPreview: currentRefreshToken ? `${currentRefreshToken.substring(0, 20)}...` : 'None',
				expiration: expiration ? new Date(expiration).toLocaleString() : 'Unknown',
				isValid,
				timeUntilExpiration: expiration ? Math.max(0, Math.floor((expiration - Date.now()) / 1000 / 60)) : 0
			});
		};

		updateTokenInfo();
		const interval = setInterval(updateTokenInfo, 5000); // Update every 5 seconds

		return () => clearInterval(interval);
	}, [token]);

	const handleManualRefresh = async () => {
		setRefreshStatus('refreshing');
		try {
			const result = await tokenRefreshService.refreshNow();
			if (result) {
				setRefreshStatus('success');
				setTimeout(() => setRefreshStatus('idle'), 3000);
			} else {
				setRefreshStatus('failed');
				setTimeout(() => setRefreshStatus('idle'), 3000);
			}
		} catch (error) {
			console.error('Manual refresh failed:', error);
			setRefreshStatus('failed');
			setTimeout(() => setRefreshStatus('idle'), 3000);
		}
	};

	const handleResetTimer = () => {
		tokenRefreshService.resetTimer();
		setRefreshStatus('timer-reset');
		setTimeout(() => setRefreshStatus('idle'), 2000);
	};

	if (!isAuthenticated) {
		return (
			<div className="p-4 bg-gray-100 rounded-lg">
				<h3 className="text-lg font-semibold mb-2">Token Refresh Test</h3>
				<p className="text-gray-600">Please log in to test token refresh functionality.</p>
			</div>
		);
	}

	return (
		<div className="p-4 bg-white border rounded-lg shadow-sm">
			<h3 className="text-lg font-semibold mb-4">🔐 Token Refresh Test Panel</h3>
			
			<div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
				<div className="space-y-2">
					<h4 className="font-medium">Authentication Status</h4>
					<div className="text-sm space-y-1">
						<div>User: {user?.full_name || user?.email || 'Unknown'}</div>
						<div>Authenticated: <span className={isAuthenticated ? 'text-green-600' : 'text-red-600'}>
							{isAuthenticated ? '✅ Yes' : '❌ No'}
						</span></div>
					</div>
				</div>

				<div className="space-y-2">
					<h4 className="font-medium">Token Information</h4>
					<div className="text-sm space-y-1">
						<div>Has Access Token: <span className={tokenInfo.hasToken ? 'text-green-600' : 'text-red-600'}>
							{tokenInfo.hasToken ? '✅ Yes' : '❌ No'}
						</span></div>
						<div>Has Refresh Token: <span className={tokenInfo.hasRefreshToken ? 'text-green-600' : 'text-red-600'}>
							{tokenInfo.hasRefreshToken ? '✅ Yes' : '❌ No'}
						</span></div>
						<div>Token Valid: <span className={tokenInfo.isValid ? 'text-green-600' : 'text-red-600'}>
							{tokenInfo.isValid ? '✅ Valid' : '❌ Invalid/Expired'}
						</span></div>
					</div>
				</div>
			</div>

			<div className="space-y-2 mb-4">
				<h4 className="font-medium">Token Details</h4>
				<div className="text-sm space-y-1 font-mono bg-gray-50 p-2 rounded">
					<div>Access Token: {tokenInfo.tokenPreview}</div>
					<div>Refresh Token: {tokenInfo.refreshTokenPreview}</div>
					<div>Expires: {tokenInfo.expiration}</div>
					<div className={tokenInfo.timeUntilExpiration < 5 ? 'text-red-600' : tokenInfo.timeUntilExpiration < 10 ? 'text-yellow-600' : 'text-green-600'}>
						Time until expiration: {tokenInfo.timeUntilExpiration} minutes
						{tokenInfo.timeUntilExpiration < 5 && ' ⚠️ Expiring soon!'}
					</div>
				</div>
			</div>

			<div className="space-y-3">
				<h4 className="font-medium">Test Actions</h4>
				<div className="flex gap-2 flex-wrap">
					<Button
						onClick={handleManualRefresh}
						disabled={refreshStatus === 'refreshing'}
						className="bg-blue-600 hover:bg-blue-700"
					>
						{refreshStatus === 'refreshing' ? '🔄 Refreshing...' : '🔄 Manual Refresh'}
					</Button>

					<Button
						onClick={handleResetTimer}
						variant="outline"
						className="border-blue-600 text-blue-600 hover:bg-blue-50"
					>
						⏰ Reset Timer
					</Button>
				</div>

				{refreshStatus !== 'idle' && (
					<div className={`text-sm p-2 rounded ${
						refreshStatus === 'success' ? 'bg-green-100 text-green-800' :
						refreshStatus === 'failed' ? 'bg-red-100 text-red-800' :
						refreshStatus === 'timer-reset' ? 'bg-blue-100 text-blue-800' :
						'bg-gray-100 text-gray-800'
					}`}>
						{refreshStatus === 'success' && '✅ Token refreshed successfully!'}
						{refreshStatus === 'failed' && '❌ Token refresh failed!'}
						{refreshStatus === 'timer-reset' && '⏰ Refresh timer has been reset'}
						{refreshStatus === 'refreshing' && '🔄 Refreshing token...'}
					</div>
				)}
			</div>

			<div className="mt-4 p-3 bg-blue-50 rounded text-sm">
				<h5 className="font-medium mb-1">💡 How it works:</h5>
				<ul className="space-y-1 text-blue-700">
					<li>• Tokens automatically refresh 3 minutes before expiration</li>
					<li>• Manual refresh button tests the refresh mechanism</li>
					<li>• Timer reset restarts the automatic refresh countdown</li>
					<li>• Watch the "Time until expiration" counter decrease</li>
					<li>• You should never be logged out automatically anymore!</li>
				</ul>
			</div>
		</div>
	);
}
