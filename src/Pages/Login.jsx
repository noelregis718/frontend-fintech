import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { AuthService } from '../services/api/authService';
import { setToken, setRefreshToken } from '../services/storage/tokenStorage';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../services/auth/AuthContext';

export default function Login() {
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [loading, setLoading] = useState(false);
	const navigate = useNavigate();

	const { dispatch } = useAuth();

	const handleSubmit = async (e) => {
		e.preventDefault();
		setLoading(true);
		try {
			const res = await AuthService.login({ email, password });
			// Debug log to help diagnose shapes
			console.debug('[LoginPage] server response', res);
			const payload = res?.data?.data || res?.data || {};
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
			const user = payload?.user || payload || { id: 'user_1', email, full_name: email };
			if (!token) {
				console.error('[LoginPage] missing token in response, payload:', payload, 'res.data:', res?.data);
				throw new Error('Invalid server response');
			}
			setToken(token);
			if (refresh) setRefreshToken(refresh);
			dispatch({ type: 'LOGIN_SUCCESS', payload: { user, token } });
			navigate('/');
		} catch (err) {
			const message = err?.response?.data?.message || err?.message || 'Sign in failed';
			toast.error(message);
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
			<Card className="w-full max-w-md border-0 shadow-sm">
				<CardHeader>
					<CardTitle className="text-xl">Sign in</CardTitle>
				</CardHeader>
				<CardContent>
					<form onSubmit={handleSubmit} className="space-y-4">
						<Input placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
						<Input placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
						<Button type="submit" className="w-full" disabled={loading}>{loading ? 'Signing in...' : 'Sign in'}</Button>
					</form>
				</CardContent>
			</Card>
		</div>
	);
}


