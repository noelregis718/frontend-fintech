import React, { useState, useEffect } from 'react';
import { User as UserIcon } from 'lucide-react';
import { useAuth } from '../../services/auth/AuthContext';
import userService from '../../services/api/userService';

/**
 * UserAvatar Component - Displays user's profile picture consistently across the app
 * Automatically loads and displays the user's profile picture from the backend
 * Falls back to a default icon if no picture is available
 */
export default function UserAvatar({ 
  size = 'md', 
  className = '', 
  showBorder = true,
  onClick = null,
  refreshTrigger = 0 // New prop to trigger refresh
}) {
  const { user, isAuthenticated } = useAuth();
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Size configurations
  const sizeClasses = {
    xs: 'w-6 h-6',
    sm: 'w-8 h-8', 
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16',
    '2xl': 'w-20 h-20'
  };

  // Load user profile picture from backend
  const loadProfilePicture = async () => {
    if (!isAuthenticated || !user) return;

    setLoading(true);
    setError(null);

    try {
      console.log('🔄 UserAvatar: Loading profile picture for user:', user.id);
      const response = await userService.getProfile();
      
      if (response.success && response.data) {
        const p = response.data;
        const img = p.avatar || p.profilePictureUrl || p.profile_picture_url || null;
        if (img) {
          console.log('✅ UserAvatar: Profile picture loaded:', img);
          setAvatarUrl(img);
        } else {
          console.log('⚠️ UserAvatar: No profile picture found');
          setAvatarUrl(null);
        }
      } else {
        console.log('⚠️ UserAvatar: No profile picture found');
        setAvatarUrl(null);
      }
    } catch (error) {
      console.error('❌ UserAvatar: Error loading profile picture:', error);
      setError(error.message);
      setAvatarUrl(null);
    } finally {
      setLoading(false);
    }
  };

  // Load profile picture when component mounts or user changes
  useEffect(() => {
    if (isAuthenticated && user) {
      console.log('🔄 UserAvatar: Effect triggered - loading profile picture for user:', user.id);
      loadProfilePicture();
    } else {
      console.log('🔄 UserAvatar: Effect triggered - clearing avatar (not authenticated or no user)');
      setAvatarUrl(null);
    }
  }, [isAuthenticated, user?.id, refreshTrigger]); // Added refreshTrigger to dependencies

  // Build CSS classes
  const baseClasses = `${sizeClasses[size]} bg-gradient-to-r from-purple-600 to-purple-800 rounded-full flex items-center justify-center overflow-hidden`;
  const borderClasses = showBorder ? 'ring-2 ring-white shadow-lg' : 'shadow-sm';
  const interactiveClasses = onClick ? 'cursor-pointer hover:shadow-md transition-all' : '';
  
  const finalClasses = `${baseClasses} ${borderClasses} ${interactiveClasses} ${className}`;

  // Handle click events
  const handleClick = () => {
    if (onClick) {
      onClick();
    }
  };

  // Render loading state
  if (loading) {
    return (
      <div className={`${finalClasses} animate-pulse`}>
        <div className="w-full h-full bg-purple-400 rounded-full"></div>
      </div>
    );
  }

  // Render error state (fallback to default icon)
  if (error) {
    console.warn('⚠️ UserAvatar: Error state, using fallback icon');
  }

  // Render avatar with image or fallback icon
  return (
    <div className={finalClasses} onClick={handleClick}>
      {avatarUrl ? (
        <img 
          src={avatarUrl} 
          alt="User Avatar" 
          className="w-full h-full object-cover rounded-full"
          style={{ imageRendering: 'high-quality' }}
          onError={() => {
            console.warn('⚠️ UserAvatar: Image failed to load, falling back to icon');
            setAvatarUrl(null);
          }}
        />
      ) : (
        <UserIcon className={`${size === 'xs' ? 'w-3 h-3' : size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : size === 'xl' ? 'w-8 h-8' : size === '2xl' ? 'w-10 h-10' : 'w-5 h-5'} text-white`} />
      )}
    </div>
  );
}

/**
 * Hook to get user avatar URL for manual usage
 * @returns {Object} { avatarUrl, loading, error, refetch }
 */
export function useUserAvatar() {
  const { user, isAuthenticated } = useAuth();
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadProfilePicture = async () => {
    if (!isAuthenticated || !user) return;

    setLoading(true);
    setError(null);

    try {
      const response = await userService.getProfile();
      
      if (response.success && response.data && response.data.avatar) {
        setAvatarUrl(response.data.avatar);
      } else {
        setAvatarUrl(null);
      }
    } catch (error) {
      setError(error.message);
      setAvatarUrl(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated && user) {
      loadProfilePicture();
    } else {
      setAvatarUrl(null);
    }
  }, [isAuthenticated, user?.id]);

  return {
    avatarUrl,
    loading,
    error,
    refetch: loadProfilePicture
  };
}
