import { getToken } from '../storage/tokenStorage';
import { ENV } from '../../config/environment';

// API base URL
const API_BASE_URL = ENV.apiUrl;

// Cache bust: Updated to fix backend validation - 2025-01-08
class UserService {
  /**
   * Get user profile data
   * @returns {Promise<Object>} User profile data
   */
  async getProfile() {
    try {
      console.log('🔍 UserService: Fetching user profile...');

      const token = getToken();
      if (!token) {
        return {
          success: false,
          data: null,
          error: 'Authentication token not found. Please log in again.',
          requiresLogin: true
        };
      }

      // Make single API call to GET /api/users/profile
      const response = await fetch(`${API_BASE_URL}/users/profile`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      console.log('🔍 UserService: GET response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ UserService: GET error response:', errorText);

        // Handle 401 Unauthorized (expired token)
        if (response.status === 401) {
          return {
            success: false,
            data: null,
            error: 'Session expired. Please log in again.',
            requiresLogin: true
          };
        }

        // Handle other errors
        return {
          success: false,
          data: null,
          error: `Failed to fetch profile: ${response.status} ${errorText}`
        };
      }

      const responseData = await response.json();
      console.log('✅ UserService: Profile fetched successfully:', responseData);

      // Transform backend response to match frontend expectations
      const profileData = {
        id: responseData.data?.id || responseData.id || 'unknown',
        fullName: responseData.data?.fullName || responseData.fullName || '',
        firstName: responseData.data?.fullName ? responseData.data.fullName.split(' ')[0] : (responseData.data?.full_name ? responseData.data.full_name.split(' ')[0] : ''),
        lastName: responseData.data?.fullName ? responseData.data.fullName.split(' ').slice(1).join(' ') : (responseData.data?.full_name ? responseData.data.full_name.split(' ').slice(1).join(' ') : ''),
        email: responseData.data?.email || responseData.email || '',
        phone: responseData.data?.phone || responseData.phone || '',
        location: responseData.data?.location || responseData.location || '',
        avatar: responseData.data?.avatar_url || responseData.data?.picture_url || responseData.avatar_url || responseData.picture_url || responseData.data?.avatar || responseData.avatar || responseData.data?.profilePictureUrl || responseData.profilePictureUrl || '',
        monthlyIncome: responseData.data?.monthlyIncome || responseData.monthlyIncome || '',
        payFrequency: responseData.data?.payFrequency || responseData.payFrequency || responseData.data?.pay_frequency || responseData.pay_frequency || 'bi-weekly',
        paydayDates: responseData.data?.paydayDates || responseData.paydayDates || responseData.data?.payday_dates || responseData.payday_dates || [1, 15],
        savingsTarget: responseData.data?.savingsTarget || responseData.savingsTarget || '',
        riskTolerance: responseData.data?.riskTolerance || responseData.riskTolerance || 'low',
        financialGoals: responseData.data?.financialGoals || responseData.financialGoals || [],
        dateOfBirth: responseData.data?.dateOfBirth || responseData.dateOfBirth || '',
        address: responseData.data?.address || responseData.address || {
          street: '',
          city: '',
          state: '',
          zipCode: '',
          country: ''
        },
        preferences: responseData.data?.preferences || responseData.preferences || {
          notifications: true,
          theme: 'light'
        },
        subscriptionTier: responseData.data?.subscriptionTier || responseData.subscriptionTier || 'free',
        isActive: responseData.data?.isActive || responseData.isActive || true,
        emailVerified: responseData.data?.emailVerified || responseData.emailVerified || false,
        onboardingCompleted: responseData.data?.onboardingCompleted || responseData.onboardingCompleted || false,
        lastLogin: responseData.data?.lastLogin || responseData.lastLogin || '',
        createdAt: responseData.data?.createdAt || responseData.createdAt || responseData.data?.created_at || responseData.created_at,
        updatedAt: responseData.data?.updatedAt || responseData.updatedAt || responseData.data?.updated_at || responseData.updated_at
      };

      console.log('🔍 UserService.getProfile: Avatar URL extracted:', profileData.avatar);
      console.log('🔍 UserService.getProfile: Full response data:', responseData);

      return {
        success: true,
        data: profileData
      };

    } catch (error) {
      console.error('❌ UserService: Error fetching profile:', error);
      return {
        success: false,
        data: null,
        error: error.message || 'Failed to fetch profile'
      };
    }
  }

  /**
   * Update user profile data
   * @param {Object} profileData - Profile data to update
   * @returns {Promise<Object>} Updated profile data
   */
  async updateProfile(profileData) {
    try {
      console.log('🔍 UserService: Updating user profile...', profileData);

      // Prepare payload with correct format for backend
      const updatePayload = {};

      // Combine first and last name into fullName as expected by backend
      const fullName = [profileData.firstName, profileData.lastName]
        .filter(name => name && name.trim())
        .join(' ')
        .trim();

      // Map frontend fields to backend expected format
      if (fullName) {
        updatePayload.fullName = fullName;
      }
      if (profileData.email && profileData.email.trim()) {
        updatePayload.email = profileData.email.trim();
      }
      if (profileData.phone && profileData.phone.trim()) {
        updatePayload.phone = profileData.phone.trim();
      }
      if (profileData.monthlyIncome !== undefined && profileData.monthlyIncome !== null) {
        updatePayload.monthlyIncome = parseFloat(profileData.monthlyIncome);
      }
      if (profileData.savingsTarget !== undefined && profileData.savingsTarget !== null) {
        updatePayload.savingsTarget = parseFloat(profileData.savingsTarget);
      }
      if (profileData.riskTolerance && profileData.riskTolerance.trim()) {
        // Map risk tolerance to backend expected values
        const riskMapping = {
          'low': 'conservative',
          'medium': 'moderate', 
          'high': 'aggressive'
        };
        updatePayload.riskTolerance = riskMapping[profileData.riskTolerance] || profileData.riskTolerance;
      }
      if (profileData.financialGoals && Array.isArray(profileData.financialGoals)) {
        updatePayload.financialGoals = profileData.financialGoals;
      }
      if (profileData.dateOfBirth && profileData.dateOfBirth.trim()) {
        // Format date to ISO format with timezone
        const date = new Date(profileData.dateOfBirth);
        updatePayload.dateOfBirth = date.toISOString();
      }
      if (profileData.address && typeof profileData.address === 'object') {
        updatePayload.address = profileData.address;
      }
      if (profileData.preferences && typeof profileData.preferences === 'object') {
        updatePayload.preferences = profileData.preferences;
      }

      // Validate required fields as per backend schema
      if (!updatePayload.fullName) {
        console.warn('⚠️ Missing required field: fullName is required');
        return {
          success: false,
          data: null,
          error: 'Full name is required'
        };
      }

      // Check if we have any meaningful data to send
      const hasData = Object.values(updatePayload).some(value => 
        value !== undefined && value !== null && 
        (typeof value !== 'string' || value.trim() !== '') &&
        (typeof value !== 'object' || Object.keys(value).length > 0)
      );
      
      if (!hasData) {
        console.warn('⚠️ No meaningful profile data to update');
        return {
          success: false,
          data: null,
          error: 'No profile data provided'
        };
      }

      console.log('🔍 UserService: Sending payload:', updatePayload);
      console.log('🔍 UserService: Payload JSON string:', JSON.stringify(updatePayload));
      console.log('🔍 UserService: Payload size:', JSON.stringify(updatePayload).length);

      // Get authentication token
      const token = getToken();
      if (!token) {
        return {
          success: false,
          data: null,
          error: 'Authentication token not found. Please log in again.',
          requiresLogin: true
        };
      }

      // Make single API call to PUT /api/users/profile
      const response = await fetch(`${API_BASE_URL}/users/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updatePayload)
      });

      console.log('🔍 UserService: API response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ UserService: API error response:', errorText);

        // Handle 401 Unauthorized (expired token)
        if (response.status === 401) {
          return {
            success: false,
            data: null,
            error: 'Session expired. Please log in again.',
            requiresLogin: true
          };
        }

        // Handle other errors
        return {
          success: false,
          data: null,
          error: `Failed to update profile: ${response.status} ${errorText}`
        };
      }

      const responseData = await response.json();
      console.log('✅ UserService: Profile updated successfully:', responseData);

      // Transform backend response to match frontend expectations
      const updatedProfile = {
        id: responseData.data?.id || responseData.id || 'unknown',
        firstName: responseData.data?.fullName ? responseData.data.fullName.split(' ')[0] : profileData.firstName,
        lastName: responseData.data?.fullName ? responseData.data.fullName.split(' ').slice(1).join(' ') : profileData.lastName,
        email: responseData.data?.email || responseData.email || profileData.email,
        phone: responseData.data?.phone || responseData.phone || profileData.phone,
        location: responseData.data?.location || responseData.location || profileData.location,
        avatar: responseData.data?.avatar_url || responseData.avatar_url || profileData.avatar,
        monthlyIncome: responseData.data?.monthlyIncome || responseData.monthlyIncome || profileData.monthlyIncome,
        savingsTarget: responseData.data?.savingsTarget || responseData.savingsTarget || profileData.savingsTarget,
        riskTolerance: responseData.data?.riskTolerance || responseData.riskTolerance || profileData.riskTolerance,
        financialGoals: responseData.data?.financialGoals || responseData.financialGoals || profileData.financialGoals,
        dateOfBirth: responseData.data?.dateOfBirth || responseData.dateOfBirth || profileData.dateOfBirth,
        address: responseData.data?.address || responseData.address || profileData.address,
        preferences: responseData.data?.preferences || responseData.preferences || profileData.preferences,
        createdAt: responseData.data?.created_at || responseData.created_at,
        updatedAt: responseData.data?.updated_at || responseData.updated_at,
        subscriptionTier: responseData.data?.subscription_tier || responseData.subscription_tier || 'free'
      };

      return {
        success: true,
        data: updatedProfile
      };

    } catch (error) {
      console.error('❌ UserService: Profile update failed:', error);
      return {
        success: false,
        data: null,
        error: error.message || 'Failed to update profile'
      };
    }
  }

  /**
   * Mark user onboarding as completed
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Success response
   */
  async completeOnboarding(userId) {
    try {
      console.log('🔍 UserService: Marking onboarding as completed for user:', userId);

      const token = getToken();
      if (!token) {
        return {
          success: false,
          error: 'Authentication token not found. Please log in again.',
          requiresLogin: true
        };
      }

      // Try to call backend endpoint to mark onboarding as completed
      // This might not exist yet, so we'll handle it gracefully
      const response = await fetch(`${API_BASE_URL}/users/onboarding/complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ completed: true })
      });

      if (response.ok) {
        const responseData = await response.json();
        console.log('✅ UserService: Onboarding marked as completed on backend:', responseData);
        return {
          success: true,
          data: responseData
        };
      } else {
        // If endpoint doesn't exist, that's okay - we'll use local storage
        console.log('⚠️ UserService: Backend onboarding endpoint not available, using local storage fallback');
        return {
          success: true,
          data: { onboarding_completed: true },
          fallback: true
        };
      }

    } catch (error) {
      // Network error or endpoint doesn't exist - use local storage fallback
      console.log('⚠️ UserService: Backend onboarding call failed, using local storage fallback:', error.message);
      return {
        success: true,
        data: { onboarding_completed: true },
        fallback: true
      };
    }
  }

  /**
   * Upload or update profile picture
   * @param {File|null} pictureFile - The image file to upload, or null to remove picture
   * @returns {Promise<Object>} Updated profile data with new picture URL
   */
  async updateProfilePicture(pictureFile) {
    try {
      const token = getToken();
      if (!token) {
        return {
          success: false,
          data: null,
          error: 'Authentication token not found. Please log in again.',
          requiresLogin: true
        };
      }

      // Handle profile picture removal
      if (pictureFile === null) {
        console.log('🔍 UserService: Removing profile picture...');
        
        // For removal, we'll send an empty FormData or use a DELETE request
        const formData = new FormData();
        formData.append('remove', 'true');
        
        const response = await fetch(`${API_BASE_URL}/users/profile/picture`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`
          },
          body: formData
        });

        console.log('🔍 UserService: Remove picture response status:', response.status);

        if (!response.ok) {
          const errorText = await response.text();
          console.error('❌ UserService: Remove picture error response:', errorText);
          
          if (response.status === 401) {
            return {
              success: false,
              data: null,
              error: 'Session expired. Please log in again.',
              requiresLogin: true
            };
          }

          return {
            success: false,
            data: null,
            error: `Failed to remove profile picture: ${response.status} ${errorText}`
          };
        }

        const responseData = await response.json();
        console.log('✅ UserService: Profile picture removed successfully:', responseData);

        // Transform backend response to match frontend expectations
        const updatedProfile = {
          id: responseData.data?.id || responseData.id || 'unknown',
          firstName: responseData.data?.full_name ? responseData.data.full_name.split(' ')[0] : '',
          lastName: responseData.data?.full_name ? responseData.data.full_name.split(' ').slice(1).join(' ') : '',
          email: responseData.data?.email || responseData.email || '',
          phone: responseData.data?.phone || responseData.phone || '',
          location: responseData.data?.location || responseData.location || '',
          avatar: '', // Empty avatar for removal
          subscriptionTier: responseData.data?.subscription_tier || responseData.subscription_tier || 'free',
          createdAt: responseData.data?.created_at || responseData.created_at,
          updatedAt: responseData.data?.updated_at || responseData.updated_at
        };

        return {
          success: true,
          data: updatedProfile
        };
      }

      // Handle profile picture upload
      console.log('🔍 UserService: Uploading profile picture...', pictureFile.name);

      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedTypes.includes(pictureFile.type)) {
        return {
          success: false,
          data: null,
          error: 'Invalid file type. Please upload a JPEG, PNG, GIF, or WebP image.'
        };
      }

      // Validate file size (max 5MB)
      const maxSize = 5 * 1024 * 1024; // 5MB
      if (pictureFile.size > maxSize) {
        return {
          success: false,
          data: null,
          error: 'File size too large. Please upload an image smaller than 5MB.'
        };
      }

      // Create FormData for file upload
      const formData = new FormData();
      formData.append('file', pictureFile);

      // Make API call to PUT /api/users/profile/picture
      const response = await fetch(`${API_BASE_URL}/users/profile/picture`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      console.log('🔍 UserService: Profile picture upload response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ UserService: Profile picture upload error response:', errorText);

        // Handle 401 Unauthorized (expired token)
        if (response.status === 401) {
          return {
            success: false,
            data: null,
            error: 'Session expired. Please log in again.',
            requiresLogin: true
          };
        }

        // Handle file upload specific errors
        if (response.status === 413) {
          return {
            success: false,
            data: null,
            error: 'File too large. Please upload a smaller image.'
          };
        }

        if (response.status === 415) {
          return {
            success: false,
            data: null,
            error: 'Unsupported file type. Please upload a valid image file.'
          };
        }

        // Handle other errors
        return {
          success: false,
          data: null,
          error: `Failed to upload profile picture: ${response.status} ${errorText}`
        };
      }

      const responseData = await response.json();
      console.log('✅ UserService: Profile picture uploaded successfully:', responseData);

      // Transform backend response to match frontend expectations
      const updatedProfile = {
        id: responseData.data?.id || responseData.id || 'unknown',
        firstName: responseData.data?.full_name ? responseData.data.full_name.split(' ')[0] : '',
        lastName: responseData.data?.full_name ? responseData.data.full_name.split(' ').slice(1).join(' ') : '',
        email: responseData.data?.email || responseData.email || '',
        phone: responseData.data?.phone || responseData.phone || '',
        location: responseData.data?.location || responseData.location || '',
        avatar: responseData.data?.avatar_url || responseData.data?.picture_url || responseData.avatar_url || responseData.picture_url || responseData.data?.avatar || responseData.avatar || '',
        subscriptionTier: responseData.data?.subscription_tier || responseData.subscription_tier || 'free',
        createdAt: responseData.data?.created_at || responseData.created_at,
        updatedAt: responseData.data?.updated_at || responseData.updated_at
      };

      console.log('🔍 UserService: Avatar URL extracted:', updatedProfile.avatar);
      console.log('🔍 UserService: Full response data:', responseData);

      return {
        success: true,
        data: updatedProfile
      };

    } catch (error) {
      console.error('❌ UserService: Profile picture upload failed:', error);
      return {
        success: false,
        data: null,
        error: error.message || 'Failed to upload profile picture'
      };
    }
  }

}

export default new UserService();