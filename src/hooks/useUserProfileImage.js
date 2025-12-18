import { useState, useEffect } from 'react';
import { useAuth } from '../services/auth/AuthContext';
import userService from '../services/api/userService';

/**
 * Hook to fetch and manage user profile image
 * @returns {Object} { profileImage, loading, error, refetch }
 */
export function useUserProfileImage() {
  const { user, isAuthenticated } = useAuth();
  const [profileImage, setProfileImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchProfileImage = async () => {
    if (!isAuthenticated || !user) {
      setProfileImage(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      console.log('🔄 useUserProfileImage: Fetching profile image for user:', user.id);
      const response = await userService.getProfile();
      
      if (response.success && response.data) {
        const profile = response.data;
        const imageUrl = profile.avatar || profile.profilePictureUrl || profile.profile_picture_url;
        
        if (imageUrl) {
          console.log('✅ useUserProfileImage: Profile image found:', imageUrl);
          setProfileImage(imageUrl);
        } else {
          console.log('⚠️ useUserProfileImage: No profile image found');
          setProfileImage(null);
        }
      } else {
        console.log('⚠️ useUserProfileImage: No profile data received');
        setProfileImage(null);
      }
    } catch (error) {
      console.error('❌ useUserProfileImage: Error fetching profile image:', error);
      setError(error.message);
      setProfileImage(null);
    } finally {
      setLoading(false);
    }
  };

  // Fetch profile image when component mounts or user changes
  useEffect(() => {
    fetchProfileImage();
  }, [isAuthenticated, user?.id]);

  return {
    profileImage,
    loading,
    error,
    refetch: fetchProfileImage
  };
}

export default useUserProfileImage;
