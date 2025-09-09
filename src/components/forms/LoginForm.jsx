import React, { useState } from 'react';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import { AuthService } from '../../services/api/authService';
import { setToken, setRefreshToken } from '../../services/storage/tokenStorage';
import tokenRefreshService from '../../services/auth/tokenRefreshService';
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
			// Backend returns { data: { user, tokens } }
			const payload = res?.data?.data || res?.data || {};
			// Debug log the full response to help diagnose mismatched shapes
			console.debug('[Login] server response', res);
			// Flexible token extraction to support several shapes
			const token =
				payload?.tokens?.access_token ||
				payload?.access_token ||
				res?.data?.tokens?.access_token ||
				res?.data?.access_token ||
				null;
			const refresh =
				payload?.tokens?.refresh_token ||
				payload?.refresh_token ||
				res?.data?.tokens?.refresh_token ||
				res?.data?.refresh_token ||
				null;
			if (!token) {
				console.error('[Login] missing token in response, payload:', payload, 'res.data:', res?.data);
				throw new Error('Invalid server response');
			}
			setToken(token);
			if (refresh) setRefreshToken(refresh);
			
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
		</form>
	);
}
