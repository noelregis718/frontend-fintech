import apiClient from './apiClient';

export class UserService {
	static async getProfile() {
		return apiClient.get('/users/profile');
	}

	static async updateProfile(profileData) {
		return apiClient.put('/users/profile', profileData);
	}
}


