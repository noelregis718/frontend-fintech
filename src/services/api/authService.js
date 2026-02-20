import apiClient from './apiClient';

export class AuthService {
	// Authentication
	static async login(credentials) {
		const response = await apiClient.post('/auth/login', {
			email: credentials.email,
			password: credentials.password
		});
		return response;
	}

	static async register(payload) {
		const response = await apiClient.post('/auth/register', payload);
		return response;
	}

	static async logout() {
		try {
			const response = await apiClient.post('/auth/logout');
			return response;
		} catch (error) {
			throw error;
		}
	}

	// Token Management
	static async refreshToken(token) {
		try {
			const payload = token ? { refreshToken: token } : {};
			const response = await apiClient.post('/auth/refresh', payload, {
				skipAuthRefresh: true,
				withCredentials: true
			});
			return response;
		} catch (error) {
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
		const response = await apiClient.get('/auth/me');
		return response;
	}

	// Two-Factor Authentication
	static async get2FAStatus() {
		try {
			const response = await apiClient.get('/auth/2fa/status');
			return response;
		} catch (error) {
			throw error;
		}
	}

	static async enable2FA() {
		try {
			const response = await apiClient.post('/auth/2fa/enable');
			return response;
		} catch (error) {
			throw error;
		}
	}

	static async disable2FA(password) {
		try {
			const response = await apiClient.post('/auth/2fa/disable', {
				password: password
			});
			return response;
		} catch (error) {
			throw error;
		}
	}

	static async verify2FA(code, sessionToken) {
		try {
			const response = await apiClient.post('/auth/2fa/verify', {
				code: code,
				sessionToken: sessionToken
			});
			return response;
		} catch (error) {
			throw error;
		}
	}

	static async resend2FA(sessionToken) {
		try {
			const response = await apiClient.post('/auth/2fa/resend', {
				sessionToken: sessionToken
			});
			return response;
		} catch (error) {
			throw error;
		}
	}
}


