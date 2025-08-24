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
	const [email, setEmail] = useState('test@example.com'); // Pre-fill test email
	const [password, setPassword] = useState('password123'); // Pre-fill test password
	const [loading, setLoading] = useState(false);
	const navigate = useNavigate();

	const { dispatch } = useAuth();

	const handleSubmit = async (e) => {
		e.preventDefault();
		setLoading(true);
		try {
			console.log('🔐 Attempting login with:', { email, password });
			
			// Use direct login with Postman API
			const res = await AuthService.login({ email, password });
			
			// Debug log to help diagnose shapes
			console.log('[LoginPage] Full server response:', res);
			console.log('[LoginPage] Response data:', res?.data);
			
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
			
			console.log('[LoginPage] Extracted token:', token ? '✅ Present' : '❌ Missing');
			console.log('[LoginPage] Extracted user:', user);
			
			if (!token) {
				console.error('[LoginPage] missing token in response, payload:', payload, 'res.data:', res?.data);
				throw new Error('Invalid server response - no access token received');
			}
			
			setToken(token);
			if (refresh) setRefreshToken(refresh);
			dispatch({ type: 'LOGIN_SUCCESS', payload: { user, token } });
			
			// Show success message
			toast.success('Login successful! Redirecting to dashboard...');
			
			// Navigate to dashboard
			navigate('/');
		} catch (err) {
			console.error('❌ Login error:', err);
			console.error('❌ Error response:', err?.response?.data);
			console.error('❌ Error status:', err?.response?.status);
			
			const message = err?.response?.data?.message || err?.message || 'Sign in failed';
			toast.error(`Login failed: ${message}`);
		} finally {
			setLoading(false);
		}
	};

	// Manual test function for browser console
	window.testLogin = async () => {
		console.log('🧪 Manual login test started...');
		try {
			const res = await AuthService.login({ 
				email: 'test@example.com', 
				password: 'password123' 
			});
			console.log('✅ Manual login response:', res);
			
			const payload = res?.data?.data || res?.data || {};
			const token = payload?.tokens?.access_token || payload?.access_token;
			
			if (token) {
				setToken(token);
				console.log('✅ Manual login successful, token stored');
				alert('Manual login successful! Token stored.');
			} else {
				console.error('❌ No token in manual login response');
				alert('Manual login failed: No token received');
			}
		} catch (error) {
			console.error('❌ Manual login failed:', error);
			alert(`Manual login failed: ${error.message}`);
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
					
					{/* Debug section */}
					<div className="mt-6 p-4 bg-gray-50 rounded-lg">
						<h4 className="text-sm font-medium mb-2">Debug Info:</h4>
						<Button 
							onClick={() => {
								const token = localStorage.getItem('ankfin_token');
								console.log('🔍 Current token in localStorage:', token ? 'Present' : 'Missing');
								console.log('🔍 Token value:', token);
								alert(`Token status: ${token ? 'Present' : 'Missing'}\nToken: ${token || 'None'}`);
							}}
							variant="outline"
							size="sm"
							className="w-full"
						>
							Check Token Status
						</Button>
					</div>
				</CardContent>
			</Card>
		</div>
	);
}


