import apiClient from './apiClient';

export class AuthService {
	static async login(credentials) {
		console.log('🔄 Attempting login with Postman API:', credentials.email);
		return await apiClient.post('/auth/login', credentials);
	}

	static async register(payload) {
		return apiClient.post('/auth/register', payload);
	}

	static async forgotPassword(payload) {
		return apiClient.post('/auth/forgot-password', payload);
	}

	static async resetPassword(payload) {
		return apiClient.post('/auth/reset-password', payload);
	}

	static async refreshToken(token) {
		return apiClient.post('/auth/refresh', { refresh_token: token });
	}
}


