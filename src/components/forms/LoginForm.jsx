import React, { useState } from 'react';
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
			onSuccess?.(payload);
		} catch (e) {
			toast.error(e?.response?.data?.message || e?.message || 'Sign in failed');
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
			
			{/* Forgot Password Link */}
			<div className="text-right">
				<button
					type="button"
					onClick={async () => {
						const emailValue = email?.trim();
						if (!emailValue) {
							toast.error('Enter your email first');
							return;
						}
						try {
							setLoading(true);
							const response = await AuthService.forgotPassword({ email: emailValue });
							// Display the actual backend response message
							const message = response?.data?.message || 'Password reset email sent (if account exists).';
							toast.success(message);
							
							// Show additional info about checking email
							setTimeout(() => {
								toast.success('Please check your email for the reset link');
							}, 2000);
						} catch (e) {
							toast.error(e?.response?.data?.message || 'Failed to request password reset');
						} finally {
							setLoading(false);
						}
					}}
					className="text-sm text-purple-700 hover:text-purple-800 font-medium"
					disabled={loading}
				>
					Forgot password?
				</button>
			</div>
		</form>
	);
}
