import apiClient from './apiClient';

export class UserService {
	// Profile Management
	static async getProfile() {
		console.log('🚀 UserService.getProfile - Calling real backend');
		const response = await apiClient.get('/users/profile');
		console.log('✅ UserService.getProfile - Response:', response.data);
		return response;
	}

	static async updateProfile(profileData) {
		console.log('🚀 UserService.updateProfile - Calling real backend:', profileData);
		try {
			const response = await apiClient.put('/users/profile', profileData);
			console.log('✅ UserService.updateProfile - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ UserService.updateProfile - Error:', error.response?.data || error.message);
			throw error;
		}
	}

	static async uploadProfilePicture(file) {
		console.log('🚀 UserService.uploadProfilePicture - Calling real backend:', file);
		try {
			const formData = new FormData();
			formData.append('picture', file);
			const response = await apiClient.put('/users/profile/picture', formData, {
				headers: {
					'Content-Type': 'multipart/form-data'
				}
			});
			console.log('✅ UserService.uploadProfilePicture - Response:', response.data);
			return response;
		} catch (error) {
			console.error('❌ UserService.uploadProfilePicture - Error:', error.response?.data || error.message);
			throw error;
		}
	}
}


