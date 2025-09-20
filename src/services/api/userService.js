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

      // Prepare minimal payload with only essential fields
      const updatePayload = {};

      // Combine first and last name into full_name as expected by backend
      const fullName = [profileData.firstName, profileData.lastName]
        .filter(name => name && name.trim())
        .join(' ')
        .trim();

      // Only include fields that have actual values
      if (fullName) {
        updatePayload.full_name = fullName;
      }
      if (profileData.email && profileData.email.trim()) {
        updatePayload.email = profileData.email.trim();
      }
      if (profileData.phone && profileData.phone.trim()) {
        updatePayload.phone = profileData.phone.trim();
      }

      // Validate required fields as per backend schema
      if (!updatePayload.full_name || !updatePayload.email) {
        console.warn('⚠️ Missing required fields: full_name and email are required');
        return {
          success: false,
          data: null,
          error: 'Full name and email are required fields'
        };
      }

      // Check if we have any meaningful data to send
      const hasData = Object.values(updatePayload).some(value => value && value.trim() !== '');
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
        firstName: responseData.data?.full_name ? responseData.data.full_name.split(' ')[0] : profileData.firstName,
        lastName: responseData.data?.full_name ? responseData.data.full_name.split(' ').slice(1).join(' ') : profileData.lastName,
        email: responseData.data?.email || responseData.email || profileData.email,
        phone: responseData.data?.phone || responseData.phone || profileData.phone,
        location: responseData.data?.location || responseData.location || profileData.location,
        avatar: responseData.data?.avatar_url || responseData.avatar_url || profileData.avatar,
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