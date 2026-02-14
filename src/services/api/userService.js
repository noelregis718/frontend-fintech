import apiClient from './apiClient';

export class UserService {
  /**
   * Update user profile
   * @param {Object} profileData - User profile data to update
   * @returns {Promise<Object>} API response
   */
  async updateProfile(profileData) {
    try {
      console.log('🔄 UserService: Updating user profile with data:', profileData);
      
      // Check if this is already a clean API payload (from User page)
      const isCleanPayload = profileData.hasOwnProperty('fullName') && !profileData.hasOwnProperty('firstName');
      
      let payload;
      
      if (isCleanPayload) {
        // This is already a clean payload from User page, use it directly
        console.log('🔄 UserService: Using clean payload from User page');
        payload = { ...profileData };
      } else {
        // Legacy processing for other components that might still send old format
        console.log('🔄 UserService: Processing legacy payload format');
        
        // Normalize payload to match backend schema from Swagger
        const fullNameFromParts = [profileData.firstName, profileData.lastName]
          .filter(Boolean)
          .join(' ')
          .trim();

        payload = {};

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
        if (profileData.riskTolerance && ['low', 'medium', 'high', 'conservative', 'moderate', 'aggressive'].includes(String(profileData.riskTolerance).toLowerCase())) {
          // Normalize to API values
          const map = { conservative: 'low', moderate: 'medium', aggressive: 'high' };
          const rt = String(profileData.riskTolerance).toLowerCase();
          payload.riskTolerance = map[rt] || rt;
        }
        if (Array.isArray(profileData.financialGoals) && profileData.financialGoals.length > 0) {
          payload.financialGoals = profileData.financialGoals.map(String);
        }
        if (profileData.phone) {
          payload.phone = String(profileData.phone);
        }
        if (profileData.dateOfBirth) {
          // Ensure YYYY-MM-DD format only (as expected by API)
          let dob = '';
          if (typeof profileData.dateOfBirth === 'string') {
            const match = profileData.dateOfBirth.match(/^(\d{4}-\d{2}-\d{2})/);
            if (match && match[1]) {
              dob = match[1];
            } else {
              dob = String(profileData.dateOfBirth).slice(0, 10);
            }
          } else if (profileData.dateOfBirth instanceof Date) {
            dob = profileData.dateOfBirth.toISOString().slice(0, 10);
          }
          if (/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
            payload.dateOfBirth = dob;
          }
        }

        // Address: include if present and has at least one non-empty field
      // IMPORTANT: Preserve the complete address structure from User.jsx
      if (profileData.address && typeof profileData.address === 'object') {
        const addr = profileData.address;
        // Check if at least one field has a value
        const hasAddressData = Object.values(addr).some(v => v && String(v).trim() !== '');
        
        if (hasAddressData) {
          // Send the complete address object with all fields
          payload.address = {
            street: addr.street || '',
            city: addr.city || '',
            state: addr.state || '',
            zipCode: addr.zipCode || '',
            country: addr.country || 'US'
          };
          console.log('📍 UserService: Sending address to backend:', payload.address);
        }
      }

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

        // New Preference Fields
        if (profileData.payFrequency) payload.payFrequency = profileData.payFrequency;
        if (profileData.savingsStrategy) payload.savingsStrategy = profileData.savingsStrategy;
        if (profileData.budgetPreference) payload.budgetPreference = profileData.budgetPreference;
        if (profileData.budgetingMethod) payload.budgetingMethod = profileData.budgetingMethod;
        if (profileData.defaultAllocations) payload.defaultAllocations = profileData.defaultAllocations;
      }

      console.log('🔄 UserService: Sending profile update payload:', JSON.stringify(payload, null, 2));
      
      // Try multiple route variations since backend route may differ
      let response;
      let lastError;
      
      // Try different route combinations - prioritize PATCH /users/profile as requested
      const routesToTry = [
        { method: 'patch', path: '/users/profile' }, // Primary endpoint: PATCH /api/users/profile
        { method: 'put', path: '/users/profile' },
        { method: 'patch', path: '/user/profile' },
        { method: 'put', path: '/user/profile' }
      ];
      
      for (const route of routesToTry) {
        try {
          console.log(`🔄 UserService: Trying ${route.method.toUpperCase()} ${route.path}...`);
          response = await apiClient[route.method](route.path, payload);
          console.log(`✅ UserService: Success with ${route.method.toUpperCase()} ${route.path}`);
          break; // Success, exit loop
        } catch (error) {
          lastError = error;
          const status = error.response?.status;
          // Continue to next route if 404, otherwise throw immediately
          if (status !== 404 && status !== 405) {
            console.error(`❌ UserService: Non-404/405 error with ${route.method.toUpperCase()} ${route.path}:`, status);
            throw error;
          }
          console.log(`⚠️ UserService: ${route.method.toUpperCase()} ${route.path} returned ${status || 'unknown'}, trying next route...`);
        }
      }
      
      // If all routes failed, provide a helpful error message
      if (!response) {
        console.error('❌ UserService: All profile update routes failed');
        const errorMessage = lastError?.response?.data?.message || 
                           lastError?.response?.data?.error?.message ||
                           lastError?.message || 
                           'Failed to update profile. The endpoint may not be available.';
        
        return {
          success: false,
          error: errorMessage
        };
      }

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
      const raw = (response?.data && response.data.data !== undefined)
        ? response.data.data
        : response?.data;

      // Normalize avatar field so all consumers can read `avatar`
      const profile = {
        ...raw,
        avatar: raw?.avatar || raw?.profilePictureUrl || raw?.profile_picture_url || null
      };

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
        // Use the dedicated profile picture endpoint with multipart/form-data
        const formData = new FormData();
        formData.append('file', fileOrNull);

        console.log('🔄 UserService: Uploading profile picture via multipart/form-data, file size:', fileOrNull.size);

        const response = await apiClient.put('/users/profile/picture', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });

        console.log('✅ UserService: Profile picture uploaded successfully');
        return {
          success: true,
          data: response.data
        };
      } else {
        // For removing picture, we might need to send an empty file or use a different approach
        // Let's try sending an empty FormData first
        const formData = new FormData();
        // Some APIs accept empty FormData for removal
        
        console.log('🔄 UserService: Removing profile picture');
        
        try {
          const response = await apiClient.put('/users/profile/picture', formData, {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          });

          console.log('✅ UserService: Profile picture removed successfully');
          return {
            success: true,
            data: response.data
          };
        } catch (removeError) {
          // If empty FormData doesn't work, try a different approach
          console.log('⚠️ UserService: Empty FormData removal failed, trying alternative approach');
          
          // Alternative: Set avatar to empty string in profile update
          const profileData = { avatar: '' };
          const response = await this.updateProfile(profileData);

          if (response.success) {
            console.log('✅ UserService: Profile picture removed successfully via profile update');
            return response;
          } else {
            return { success: true, data: response.data };
          }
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
   * Complete Unit KYC process
   * @param {Object} kycData - Unit KYC data
   * @param {string} kycData.dateOfBirth - Date of birth (YYYY-MM-DD)
   * @param {string} kycData.phone - Phone number
   * @param {string} kycData.ssn - Social Security Number (optional if passport provided)
   * @param {string} kycData.passport - Passport number (optional if ssn provided)
   * @param {string} kycData.occupation - Occupation enum value
   * @param {string} kycData.annualIncome - Annual income enum value
   * @param {string} kycData.sourceOfIncome - Source of income enum value
   * @param {Object} kycData.address - Address object with street, city, state, postalCode, country
   * @returns {Promise<Object>} API response
   */
  async completeUnitKYC(kycData) {
    try {
      console.log('🔄 UserService: Completing Unit KYC with data:', kycData);

      const payload = {
        dateOfBirth: kycData.dateOfBirth,
        phone: kycData.phone,
        occupation: kycData.occupation,
        annualIncome: kycData.annualIncome,
        sourceOfIncome: kycData.sourceOfIncome,
        address: {
          street: kycData.address.street || '',
          city: kycData.address.city || '',
          state: kycData.address.state || '',
          postalCode: (() => {
            // Normalize postal code to 5 digits for Unit API (extract first 5 digits)
            const postalCode = kycData.address.postalCode || '';
            if (!postalCode) return '';
            const cleaned = String(postalCode).trim().replace(/-/g, '');
            return cleaned.substring(0, 5);
          })(),
          country: kycData.address.country || 'US'
        }
      };

      // Add SSN or passport based on what's provided
      if (kycData.ssn) {
        payload.ssn = kycData.ssn;
      }
      if (kycData.passport) {
        payload.passport = kycData.passport;
      }

      console.log('🔄 UserService: Sending Unit KYC payload:', JSON.stringify(payload, null, 2));
      const response = await apiClient.post('/users/complete-unit-kyc', payload);

      const result = (response?.data && response.data.data !== undefined)
        ? response.data.data
        : response?.data;

      console.log('✅ UserService: Unit KYC completion successful:', result);

      return {
        success: true,
        data: result
      };
    } catch (error) {
      console.error('❌ UserService: Unit KYC completion failed:', error);

      const errorMessage = error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        'Failed to complete Unit KYC';

      return {
        success: false,
        error: errorMessage
      };
    }
  }

  /**
   * Get Unit KYC status
   * @returns {Promise<Object>} API response with KYC status information
   */
  async getUnitKYCStatus() {
    try {
      console.log('🔄 UserService: Fetching Unit KYC status');

      const response = await apiClient.get('/users/unit-kyc-status');

      const result = (response?.data && response.data.data !== undefined)
        ? response.data.data
        : response?.data;

      console.log('✅ UserService: Unit KYC status fetched successfully:', result);

      return {
        success: true,
        data: result
      };
    } catch (error) {
      console.error('❌ UserService: Unit KYC status fetch failed:', error);

      const errorMessage = error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        'Failed to fetch Unit KYC status';

      return {
        success: false,
        error: errorMessage
      };
    }
  }

  /**
   * Update user preferences
   * NOTE: Preferences are now handled via updateProfile() method
   * This is a convenience wrapper for backwards compatibility
   * @param {Object} preferences - User preferences to update
   * @returns {Promise<Object>} API response
   */
  async updatePreferences(preferences) {
    try {
      console.log('🔄 UserService: Updating user preferences (via profile endpoint):', preferences);

      // Preferences are now part of the profile update
      // This is a more efficient approach as it uses existing /users/profile endpoint
      const response = await this.updateProfile({ preferences });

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

  /**
   * Get user memory settings
   * @returns {Promise<Object>} API response
   */
  async getMemorySettings() {
    try {
      console.log('🔄 UserService: Fetching memory settings');
      const response = await apiClient.get('/users/memory-settings');
      
      const result = (response?.data && response.data.data !== undefined) 
        ? response.data.data 
        : response?.data;
        
      console.log('✅ UserService: Memory settings fetched:', result);
      
      return {
        success: true,
        data: result
      };
    } catch (error) {
       console.error('❌ UserService: Failed to fetch memory settings:', error);
       return {
         success: false,
         error: error?.response?.data?.message || error?.message || 'Failed to fetch memory settings'
       };
    }
  }

  /**
   * Update user memory settings
   * @param {boolean} enabled - Whether memory is enabled
   * @returns {Promise<Object>} API response
   */
  async updateMemorySettings(enabled) {
    try {
      console.log('🔄 UserService: Updating memory settings:', enabled);
      const response = await apiClient.patch('/users/memory-settings', {
        memoryEnabled: enabled
      });
      
      console.log('✅ UserService: Memory settings updated:', response.data);
      
      return {
        success: true,
        data: response.data
      };
    } catch (error) {
       console.error('❌ UserService: Failed to update memory settings:', error);
       return {
         success: false,
         error: error?.response?.data?.message || error?.message || 'Failed to update memory settings'
       };
    }
  }

  /**
   * Clear user memory/personalization data
   * @returns {Promise<Object>} API response
   */
  async clearUserMemory() {
    try {
      console.log('🔄 UserService: Clearing user memory');
      const response = await apiClient.delete('/users/memory');
      
      console.log('✅ UserService: Memory cleared:', response.data);
      
      return {
        success: true,
        data: response.data
      };
    } catch (error) {
       console.error('❌ UserService: Failed to clear memory:', error);
       return {
         success: false,
         error: error?.response?.data?.message || error?.message || 'Failed to clear memory'
       };
    }
  }

  /**
   * Delete user profile and all associated data
   * @param {string} password - User's current password for confirmation
   * @returns {Promise<Object>} API response
   */
  /**
   * Alias for deleteAccount to match requirements
   */
  async deleteProfile(password) {
    return this.deleteAccount(password);
  }

  async deleteAccount(password) {
    try {
      console.log('🔄 UserService: Deleting user account');

      const response = await apiClient.delete('/users/profile', {
        data: {
          password: password
        }
      });

      console.log('✅ UserService: Account deletion successful');

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('❌ UserService: Account deletion failed:', error);

      const errorMessage = error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        'Failed to delete account';

      return {
        success: false,
        error: errorMessage
      };
    }
  }

  /**
   * Update onboarding progress/step
   * @param {Object} progressData - Onboarding progress data
   * @param {string} progressData.currentStep - Current step (e.g., 'step1', 'step2', 'email_verified', 'bank_connected', 'unit_connected')
   * @param {boolean} progressData.completed - Whether onboarding is fully completed
   * @returns {Promise<Object>} API response
   */
  async updateOnboardingProgress(progressData) {
    try {
      console.log('🔄 UserService: Updating onboarding progress:', progressData);

      // Backend expects onboardingStep and onboardingCompleted
      const payload = {
        onboardingStep: progressData.currentStep || progressData.onboardingStep || progressData.step,
        onboardingCompleted: progressData.completed !== undefined ? progressData.completed : progressData.onboardingCompleted
      };

      console.log('🔄 UserService: Sending payload to backend:', payload);

      console.log('🔄 UserService: Sending payload to backend:', payload);

      let response;
      let lastError;
      
      // Try different route combinations - prioritize PATCH /users/onboarding/progress
      const routesToTry = [
        { method: 'patch', path: '/users/onboarding/progress' },
        { method: 'put', path: '/users/onboarding/progress' }
      ];
      
      for (const route of routesToTry) {
        try {
          console.log(`🔄 UserService: Trying ${route.method.toUpperCase()} ${route.path}...`);
          response = await apiClient[route.method](route.path, payload);
          console.log(`✅ UserService: Success with ${route.method.toUpperCase()} ${route.path}`);
          break; // Success, exit loop
        } catch (error) {
          lastError = error;
          const status = error.response?.status;
          // Continue to next route if 404/405, otherwise throw immediately
          if (status !== 404 && status !== 405) {
            console.error(`❌ UserService: Non-404/405 error with ${route.method.toUpperCase()} ${route.path}:`, status);
            throw error;
          }
          console.log(`⚠️ UserService: ${route.method.toUpperCase()} ${route.path} returned ${status || 'unknown'}, trying next route...`);
        }
      }
      
      if (!response) {
         throw lastError || new Error('Failed to update onboarding progress');
      }

      const result = (response?.data && response.data.data !== undefined)
        ? response.data.data
        : response?.data;

      // Normalize the response to match expected format
      const normalized = {
        currentStep: result?.currentStep || result?.onboarding_step || result?.onboardingStep || progressData.currentStep || null,
        completed: result?.completed !== undefined ? result.completed : (result?.onboarding_completed || result?.onboardingCompleted || progressData.completed || false),
        emailVerified: result?.emailVerified !== undefined ? result.emailVerified : (result?.email_verified || false),
        createdAt: result?.createdAt || result?.created_at || null,
        updatedAt: result?.updatedAt || result?.updated_at || new Date().toISOString()
      };

      console.log('✅ UserService: Onboarding progress updated successfully:', normalized);

      return {
        success: true,
        data: normalized
      };
    } catch (error) {
      console.error('❌ UserService: Onboarding progress update failed:', error);

      const errorMessage = error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        'Failed to update onboarding progress';

      return {
        success: false,
        error: errorMessage
      };
    }
  }

  /**
   * Delete user account
   * @param {string} password - Current password for verification
   * @returns {Promise<Object>} API response
   */
  async deleteAccount(password) {
    try {
      console.log('🔄 UserService: Deleting user account');

      const response = await apiClient.delete('/users/profile', {
        data: { password }
      });

      console.log('✅ UserService: Account deleted successfully');

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('❌ UserService: Failed to delete account:', error);
      return {
        success: false,
        error: error?.response?.data?.message || error?.message || 'Failed to delete account'
      };
    }
  }

  /**
   * Get onboarding progress
   * @returns {Promise<Object>} API response with onboarding progress
   */
  async getOnboardingProgress() {
    try {
      console.log('🔄 UserService: Fetching onboarding progress');

      // Try multiple route variations
      const routesToTry = [
        '/users/onboarding/progress',
        '/users/onboarding',
        '/users/profile' // Fallback to profile which should include onboarding data
      ];

      let response;
      let lastError;

      for (const route of routesToTry) {
        try {
          console.log(`🔄 UserService: Trying GET ${route}...`);
          response = await apiClient.get(route);
          console.log(`✅ UserService: Success with GET ${route}`);
          break;
        } catch (error) {
          lastError = error;
          const status = error.response?.status;
          if (status !== 404 && status !== 405) {
            console.error(`❌ UserService: Non-404/405 error with GET ${route}:`, status);
            throw error;
          }
          console.log(`⚠️ UserService: GET ${route} returned ${status || 'unknown'}, trying next route...`);
        }
      }

      if (!response) {
        // Fallback: get from profile
        const profileResponse = await this.getProfile();
        if (profileResponse.success) {
          return {
            success: true,
            data: {
              currentStep: profileResponse.data?.onboarding_step || profileResponse.data?.onboardingStep || null,
              completed: profileResponse.data?.onboarding_completed || profileResponse.data?.onboardingCompleted || false
            }
          };
        }
        throw lastError || new Error('Failed to fetch onboarding progress');
      }

      const result = (response?.data && response.data.data !== undefined)
        ? response.data.data
        : response?.data;

      // Normalize the response - backend returns currentStep, completed, emailVerified, createdAt, updatedAt
      const normalized = {
        currentStep: result?.currentStep || result?.onboarding_step || result?.onboardingStep || null,
        completed: result?.completed !== undefined ? result.completed : (result?.onboarding_completed || result?.onboardingCompleted || false),
        emailVerified: result?.emailVerified !== undefined ? result.emailVerified : (result?.email_verified || result?.emailVerified || false),
        createdAt: result?.createdAt || result?.created_at || null,
        updatedAt: result?.updatedAt || result?.updated_at || null
      };

      console.log('✅ UserService: Onboarding progress fetched successfully:', normalized);

      return {
        success: true,
        data: normalized
      };
    } catch (error) {
      console.error('❌ UserService: Onboarding progress fetch failed:', error);

      const errorMessage = error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        'Failed to fetch onboarding progress';

      return {
        success: false,
        error: errorMessage
      };
    }
  }

  /**
   * Mark onboarding as completed
   * @returns {Promise<Object>} API response
   */
  async completeOnboarding() {
    try {
      console.log('🔄 UserService: Marking onboarding as completed');

      return await this.updateOnboardingProgress({
        currentStep: 'completed',
        completed: true
      });
    } catch (error) {
      console.error('❌ UserService: Failed to complete onboarding:', error);
      return {
        success: false,
        error: error?.message || 'Failed to complete onboarding'
      };
    }
  }
}

// Export a singleton instance
const userService = new UserService();
export default userService;
