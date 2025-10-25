import apiClient from './apiClient';

class UserService {
  /**
   * Update user profile
   * @param {Object} profileData - User profile data to update
   * @returns {Promise<Object>} API response
   */
  async updateProfile(profileData) {
    try {
      console.log('🔄 UserService: Updating user profile with data:', profileData);
      // Normalize payload to match backend schema from Swagger
      // Build payload and omit empty/invalid values the backend may reject
      const fullNameFromParts = [profileData.firstName, profileData.lastName]
        .filter(Boolean)
        .join(' ')
        .trim();

      const payload = {};

      // Required/frequently accepted fields
      if ((profileData.fullName || fullNameFromParts)) {
        payload.fullName = (profileData.fullName || fullNameFromParts);
      }

      // Numbers (coerce safely)
      if (profileData.monthlyIncome !== undefined && profileData.monthlyIncome !== null && profileData.monthlyIncome !== '') {
        const mi = Number(profileData.monthlyIncome);
        if (!Number.isNaN(mi) && mi >= 0) payload.monthlyIncome = mi;
      }
      if (profileData.savingsTarget !== undefined && profileData.savingsTarget !== null && profileData.savingsTarget !== '') {
        const st = Number(profileData.savingsTarget);
        if (!Number.isNaN(st) && st >= 0) payload.savingsTarget = st;
      }

      // Enums/strings
      if (profileData.riskTolerance && ['low','medium','high','conservative','moderate','aggressive'].includes(String(profileData.riskTolerance).toLowerCase())) {
        // Normalize to API values
        const map = { conservative: 'low', moderate: 'medium', aggressive: 'high' };
        const rt = String(profileData.riskTolerance).toLowerCase();
        payload.riskTolerance = map[rt] || rt;
      }
      if (Array.isArray(profileData.financialGoals)) {
        payload.financialGoals = profileData.financialGoals.map(String);
      }
      if (profileData.phone) {
        payload.phone = String(profileData.phone);
      }
      if (profileData.dateOfBirth) {
        // Ensure YYYY-MM-DD format only
        const dob = String(profileData.dateOfBirth).slice(0, 10);
        if (/^\d{4}-\d{2}-\d{2}$/.test(dob)) payload.dateOfBirth = dob;
      }

      // Address: include only if any subfield present
      const addr = profileData.address || {};
      const addrClean = ['street','city','state','zipCode','country']
        .reduce((acc,k)=>{ if (addr && addr[k]) acc[k]=addr[k]; return acc; }, {});
      if (Object.keys(addrClean).length > 0) payload.address = addrClean;

      // Avatar: include if present
      if (profileData.avatar !== undefined) {
        payload.avatar = profileData.avatar;
      }

      // Preferences: include only known keys
      const prefs = profileData.preferences || {};
      const prefsClean = {};
      if (typeof prefs.notifications === 'boolean') prefsClean.notifications = prefs.notifications;
      if (prefs.theme) prefsClean.theme = String(prefs.theme);
      if (Object.keys(prefsClean).length > 0) payload.preferences = prefsClean;

      console.log('🔄 UserService: Sending profile update payload:', JSON.stringify(payload, null, 2));
      const response = await apiClient.put('/users/profile', payload);
      
      const updated = (response?.data && response.data.data !== undefined)
        ? response.data.data
        : response?.data;

      console.log('✅ UserService: Profile update successful:', updated);

      return {
        success: true,
        data: updated
      };
    } catch (error) {
      console.error('❌ UserService: Profile update failed:', error);
      
      const errorMessage = error?.response?.data?.message || 
                          error?.response?.data?.error || 
                          error?.message || 
                          'Failed to update profile';
      
      return {
        success: false,
        error: errorMessage
      };
    }
  }

  /**
   * Get user profile
   * @returns {Promise<Object>} API response
   */
  async getProfile() {
    try {
      console.log('🔄 UserService: Fetching user profile');
      
      const response = await apiClient.get('/users/profile');
      // Unwrap common API envelope shapes: { success, data }, or raw profile
      const profile = (response?.data && response.data.data !== undefined)
        ? response.data.data
        : response?.data;
      
      console.log('✅ UserService: Profile fetch successful:', profile);

      return {
        success: true,
        data: profile
      };
    } catch (error) {
      console.error('❌ UserService: Profile fetch failed:', error);
      
      const errorMessage = error?.response?.data?.message || 
                          error?.response?.data?.error || 
                          error?.message || 
                          'Failed to fetch profile';
      
      return {
        success: false,
        error: errorMessage
      };
    }
  }

  /**
   * Upload or update the user's profile picture
   * Pass a File object to upload, or null to remove/reset the picture
   * Uses multipart/form-data as per API documentation
   */
  async updateProfilePicture(fileOrNull) {
    try {
      console.log('🔄 UserService: Updating profile picture, file:', fileOrNull);
      
      if (fileOrNull instanceof File) {
        // Create FormData for multipart/form-data upload
        const formData = new FormData();
        formData.append('file', fileOrNull);
        
        console.log('🔄 UserService: Uploading profile picture via PUT /api/users/profile/picture');
        console.log('🔄 File details:', {
          name: fileOrNull.name,
          size: fileOrNull.size,
          type: fileOrNull.type
        });
        
        // Use PUT request to /api/users/profile/picture endpoint
        const response = await apiClient.put('/users/profile/picture', formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
        
        console.log('✅ UserService: Profile picture uploaded successfully:', response.data);
        
        if (response.data && response.data.success) {
          return response.data;
        } else {
          return { success: true, data: response.data };
        }
      } else {
        // Remove/reset avatar by sending DELETE request or empty FormData
        console.log('🔄 UserService: Removing profile picture');
        
        const formData = new FormData();
        // Send empty value as per API documentation
        formData.append('file', '');
        
        const response = await apiClient.put('/users/profile/picture', formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
        
        console.log('✅ UserService: Profile picture removed successfully');
        
        if (response.data && response.data.success) {
          return response.data;
        } else {
          return { success: true, data: response.data };
        }
      }
    } catch (error) {
      console.error('❌ UserService: Error updating profile picture:', error);
      console.error('❌ Error response:', error?.response?.data);
      console.error('❌ Error status:', error?.response?.status);
      console.error('❌ Error headers:', error?.response?.headers);
      
      const errorMessage = error?.response?.data?.message || error?.response?.data?.error || error?.message || 'Failed to update profile picture';
      return { success: false, error: errorMessage };
    }
  }

  /**
   * Update user preferences
   * @param {Object} preferences - User preferences to update
   * @returns {Promise<Object>} API response
   */
  async updatePreferences(preferences) {
    try {
      console.log('🔄 UserService: Updating user preferences:', preferences);
      
      const response = await apiClient.put('/users/preferences', preferences);
      
      console.log('✅ UserService: Preferences update successful:', response.data);

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('❌ UserService: Preferences update failed:', error);
      
      const errorMessage = error?.response?.data?.message || 
                          error?.response?.data?.error || 
                          error?.message || 
                          'Failed to update preferences';
      
      return {
        success: false,
        error: errorMessage
      };
    }
  }
}

// Export a singleton instance
const userService = new UserService();
export default userService;