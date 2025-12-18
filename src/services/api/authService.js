import apiClient from './apiClient';

export class AuthService {
	// Authentication
	static async login(credentials) {
		console.log('🔄 Attempting login with real backend API:', credentials.email);
		const response = await apiClient.post('/auth/login', {
			email: credentials.email,
			password: credentials.password
		});
		console.log('✅ Login successful');
		return response;
	}

	static async register(payload) {
		console.log('🚀 AuthService.register - Calling real backend:', payload);
		// Try different endpoint variations to handle backend URL changes
		const response = await apiClient.post('/auth/register', payload);
		console.log('✅ AuthService.register - Response:', response.data);
		return response;
	}

	static async logout() {
		console.log('🚀 AuthService.logout - Calling real backend');
		try {
			const response = await apiClient.post('/auth/logout');
			console.log('✅ AuthService.logout - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ AuthService.logout - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Token Management
	static async refreshToken(token) {
		console.log('🚀 AuthService.refreshToken - Calling real backend');
		console.log('🔍 Refresh token being sent:', token ? `${token.substring(0, 20)}...` : 'null (cookie-based flow)');
		try {
			const payload = token ? { refreshToken: token } : {};
			const response = await apiClient.post('/auth/refresh', payload, {
				skipAuthRefresh: true,
				withCredentials: true
			});
			console.log('✅ AuthService.refreshToken - Response:', response.data);
			console.log('🔄 New access token received:', response.data?.data?.tokens?.access_token ? `${response.data.data.tokens.access_token.substring(0, 20)}...` : 'null');
			console.log('🔄 New refresh token received:', response.data?.data?.tokens?.refresh_token ? `${response.data.data.tokens.refresh_token.substring(0, 20)}...` : 'null');
			return response;
		} catch (error) {
			console.error('❌ AuthService.refreshToken - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Password Management
	static async forgotPassword(payload) {
		console.log('🚀 AuthService.forgotPassword - Calling real backend:', payload);
		try {
			const response = await apiClient.post('/auth/forgot-password', payload);
			console.log('✅ AuthService.forgotPassword - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ AuthService.forgotPassword - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async resetPassword(payload) {
		console.log('🚀 AuthService.resetPassword - Calling real backend:', payload);
		try {
			const response = await apiClient.post('/auth/reset-password', payload);
			console.log('✅ AuthService.resetPassword - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ AuthService.resetPassword - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async requestPasswordChangeVerification(payload) {
		console.log('🚀 AuthService.requestPasswordChangeVerification - Calling real backend:', payload);
		try {
			const response = await apiClient.post('/auth/request-password-change-verification', payload);
			console.log('✅ AuthService.requestPasswordChangeVerification - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ AuthService.requestPasswordChangeVerification - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async changePassword(payload) {
		console.log('🚀 AuthService.changePassword - Calling real backend:', payload);
		try {
			const response = await apiClient.post('/auth/change-password', payload);
			console.log('✅ AuthService.changePassword - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ AuthService.changePassword - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// Email Verification
	static async verifyEmail(payload) {
		console.log('🚀 AuthService.verifyEmail - Calling real backend:', payload);
		try {
			const response = await apiClient.post('/auth/verify-email', payload);
			console.log('✅ AuthService.verifyEmail - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ AuthService.verifyEmail - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async resendVerification(payload) {
		console.log('🚀 AuthService.resendVerification - Calling real backend:', payload);
		try {
			const response = await apiClient.post('/auth/resend-verification', payload);
			console.log('✅ AuthService.resendVerification - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ AuthService.resendVerification - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	// User Info
	static async getCurrentUser() {
		console.log('🚀 AuthService.getCurrentUser - Calling real backend');
		const response = await apiClient.get('/auth/me');
		console.log('✅ AuthService.getCurrentUser - Response:', response.data);
		return response;
	}

	// Two-Factor Authentication
	static async get2FAStatus() {
		console.log('🚀 AuthService.get2FAStatus - Calling real backend');
		try {
			const response = await apiClient.get('/auth/2fa/status');
			console.log('✅ AuthService.get2FAStatus - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ AuthService.get2FAStatus - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async enable2FA() {
		console.log('🚀 AuthService.enable2FA - Calling real backend');
		try {
			const response = await apiClient.post('/auth/2fa/enable');
			console.log('✅ AuthService.enable2FA - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ AuthService.enable2FA - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async disable2FA(password) {
		console.log('🚀 AuthService.disable2FA - Calling real backend');
		try {
			const response = await apiClient.post('/auth/2fa/disable', {
				password: password
			});
			console.log('✅ AuthService.disable2FA - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ AuthService.disable2FA - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async verify2FA(code, sessionToken) {
		console.log('🚀 AuthService.verify2FA - Calling real backend');
		try {
			const response = await apiClient.post('/auth/2fa/verify', {
				code: code,
				sessionToken: sessionToken
			});
			console.log('✅ AuthService.verify2FA - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ AuthService.verify2FA - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async resend2FA(sessionToken) {
		console.log('🚀 AuthService.resend2FA - Calling real backend');
		try {
			const response = await apiClient.post('/auth/2fa/resend', {
				sessionToken: sessionToken
			});
			console.log('✅ AuthService.resend2FA - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ AuthService.resend2FA - Error:', error.response?.data || error.message);
			throw error;
		}
	}
}


