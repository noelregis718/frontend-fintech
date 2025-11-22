import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import { AuthService } from '../../services/api/authService';
import { setToken, setRefreshToken } from '../../services/storage/tokenStorage';
import tokenRefreshService from '../../services/auth/tokenRefreshService';
import { extractTokensFromResponse } from '../../utils/tokenUtils';
import toast from 'react-hot-toast';
import { loginSchema } from '../../validation/authSchema';
import { Shield, X, Loader2 } from 'lucide-react';

export default function LoginForm({ onSuccess }) {
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState('');
	
  // 2FA verification state
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [twoFACode, setTwoFACode] = useState('');
  const [sessionToken, setSessionToken] = useState('');
  const [twoFALoading, setTwoFALoading] = useState(false);
  const [resend2FALoading, setResend2FALoading] = useState(false);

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
				// Store session token and show 2FA modal
				setSessionToken(sessionTokenFromResponse);
				setShow2FAModal(true);
				setLoading(false);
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

	const handle2FAVerify = async () => {
		if (!twoFACode || twoFACode.length !== 6) {
			toast.error('Please enter a valid 6-digit code');
			return;
		}

		setTwoFALoading(true);
		try {
			const res = await AuthService.verify2FA(twoFACode, sessionToken);
			
			// Extract tokens from verification response
			const { accessToken: token, refreshToken: refresh, user } = extractTokensFromResponse(res);
			
			if (!token) {
				throw new Error('Invalid server response - no access token found');
			}
			
			setToken(token);
			if (refresh) {
				setRefreshToken(refresh);
			}
			
			// Start automatic token refresh
			tokenRefreshService.resetTimer();
			
			toast.success('Two-factor authentication verified successfully');
			setShow2FAModal(false);
			setTwoFACode('');
			setSessionToken('');
			onSuccess?.({ user, token });
		} catch (e) {
			const backendMessage = e?.response?.data?.error?.message || e?.response?.data?.message || e?.message || '2FA verification failed';
			toast.error(backendMessage);
		} finally {
			setTwoFALoading(false);
		}
	};

	const handle2FACancel = () => {
		setShow2FAModal(false);
		setTwoFACode('');
		setSessionToken('');
	};

	const handleResend2FA = async () => {
		if (!sessionToken) {
			toast.error('Session token not found. Please try logging in again.');
			return;
		}

		setResend2FALoading(true);
		try {
			const res = await AuthService.resend2FA(sessionToken);
			const message = res?.data?.message || res?.data?.data?.message || 'Verification code resent successfully';
			toast.success(message);
		} catch (e) {
			const backendMessage = e?.response?.data?.error?.message || e?.response?.data?.message || e?.message || 'Failed to resend verification code';
			toast.error(backendMessage);
		} finally {
			setResend2FALoading(false);
		}
	};

	return (
		<>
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

			{/* 2FA Verification Modal */}
			{show2FAModal && createPortal(
				<AnimatePresence>
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
						onClick={handle2FACancel}
					>
						<motion.div
							initial={{ scale: 0.95, opacity: 0 }}
							animate={{ scale: 1, opacity: 1 }}
							exit={{ scale: 0.95, opacity: 0 }}
							className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl"
							onClick={(e) => e.stopPropagation()}
						>
							<div className="flex items-center justify-between mb-4">
								<div className="flex items-center gap-3">
									<div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
										<Shield className="w-5 h-5 text-purple-600" />
									</div>
									<h3 className="text-lg font-bold text-gray-900">Two-Factor Authentication</h3>
								</div>
								<button 
									onClick={handle2FACancel}
									className="text-gray-400 hover:text-gray-600 transition-colors"
								>
									<X className="w-5 h-5" />
								</button>
							</div>
							
							<div className="space-y-4">
								<div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
									<p className="text-sm text-gray-700 mb-2">
										Enter the 6-digit code from your authenticator app
									</p>
									<p className="text-xs text-gray-600">
										Please check your authenticator app for the verification code.
									</p>
								</div>

								<div>
									<label className="block text-sm font-medium text-gray-700 mb-1">
										Verification Code
									</label>
									<input
										type="text"
										value={twoFACode}
										onChange={(e) => {
											// Only allow numbers and limit to 6 digits
											const value = e.target.value.replace(/\D/g, '').slice(0, 6);
											setTwoFACode(value);
										}}
										onKeyDown={(e) => {
											// Trigger verify when Enter is pressed and code is 6 digits
											if (e.key === 'Enter' && twoFACode.length === 6 && !twoFALoading) {
												e.preventDefault();
												handle2FAVerify();
											}
										}}
										className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm text-center text-lg tracking-widest"
										placeholder="000000"
										maxLength="6"
										autoFocus
									/>
									<div className="text-center mt-3">
										<button
											type="button"
											onClick={handleResend2FA}
											disabled={resend2FALoading}
											className="text-sm text-purple-600 hover:text-purple-800 underline disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1 mx-auto"
										>
											{resend2FALoading ? (
												<>
													<Loader2 className="w-3 h-3 animate-spin" />
													Sending...
												</>
											) : (
												"Didn't receive the code? Resend"
											)}
										</button>
									</div>
								</div>
							</div>
							
							<div className="flex gap-3 mt-6">
								<button
									onClick={handle2FACancel}
									className="flex-1 px-4 py-2 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-lg hover:from-gray-600 hover:to-gray-700 transition-all shadow-sm hover:shadow-md text-sm font-medium"
								>
									Cancel
								</button>
								<button
									onClick={handle2FAVerify}
									disabled={twoFALoading || twoFACode.length !== 6}
									className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
								>
									{twoFALoading ? (
										<>
											<Loader2 className="w-4 h-4 animate-spin" />
											Verifying...
										</>
									) : (
										'Verify'
									)}
								</button>
							</div>
						</motion.div>
					</motion.div>
				</AnimatePresence>,
				document.body
			)}
		</>
	);
}
