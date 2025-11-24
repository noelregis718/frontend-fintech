import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import { AuthService } from '../../services/api/authService';
import { setToken, setRefreshToken } from '../../services/storage/tokenStorage';
import tokenRefreshService from '../../services/auth/tokenRefreshService';
import { extractTokensFromResponse } from '../../utils/tokenUtils';
import toast from 'react-hot-toast';
import { loginSchema } from '../../validation/authSchema';

export default function LoginForm({ onSuccess }) {
	const navigate = useNavigate();
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState('');

	const handleSubmit = async (e) => {
		e.preventDefault();
		setError('');
		const parsed = loginSchema.safeParse({ email, password });
		if (!parsed.success) {
			setError(parsed.error.errors?.[0]?.message || 'Invalid credentials');
			return;
		}
		setLoading(true);
		try {
			const res = await AuthService.login({ email, password });
			// Debug log the full response to help diagnose mismatched shapes
			console.debug('[Login] server response', res);
			
			// Check if 2FA is required (response might have sessionToken or requires2FA flag)
			const responseData = res?.data?.data || res?.data;
			const requires2FA = responseData?.requires2FA || responseData?.requires_2fa || responseData?.sessionToken;
			const sessionTokenFromResponse = responseData?.sessionToken || responseData?.session_token;
			
			if (requires2FA && sessionTokenFromResponse) {
				// Navigate to OTP verification page with session token
				setLoading(false);
				navigate(`/verify-otp?sessionToken=${encodeURIComponent(sessionTokenFromResponse)}`);
				return;
			}
			
			// Extract tokens using standardized utility
			const { accessToken: token, refreshToken: refresh, user } = extractTokensFromResponse(res);
			
			console.log('🔄 LoginForm - Token extraction result:', {
				hasAccessToken: !!token,
				hasRefreshToken: !!refresh,
				accessTokenLength: token?.length || 0,
				refreshTokenLength: refresh?.length || 0
			});
			
			if (!token) {
				console.error('[Login] missing token in response, res:', res);
				throw new Error('Invalid server response - no access token found');
			}
			
			setToken(token);
			if (refresh) {
				console.log('🔄 LoginForm - Storing refresh token');
				setRefreshToken(refresh);
			} else {
				console.warn('⚠️ LoginForm - No refresh token to store');
			}
			
			// Start automatic token refresh
			tokenRefreshService.resetTimer();
			
			toast.success('Signed in');
			onSuccess?.({ user, token });
		} catch (e) {
			const backendMessage = e?.response?.data?.error?.message || e?.response?.data?.message || e?.message || 'Sign in failed';
			setError(backendMessage);
			toast.error(backendMessage);
		} finally {
			setLoading(false);
		}
	};


	return (
		<form onSubmit={handleSubmit} className="space-y-4">
			{error && <p className="text-sm text-red-600">{error}</p>}
			<div className="space-y-2">
				<Label>Email</Label>
				<Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
			</div>
			<div className="space-y-2">
				<Label>Password</Label>
				<Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
			</div>
			<Button type="submit" className="w-full" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</Button>
		</form>
	);
}
