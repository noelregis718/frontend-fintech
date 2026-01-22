import React from 'react';
import { User as UserIcon } from 'lucide-react';
import { useAuth } from '../../services/auth/AuthContext';

/**
 * UserAvatar Component - Displays user's profile picture consistently across the app
 * Reliant on AuthContext for immediate hydration of user profile data
 * Falls back to a default icon if no picture is available
 */
export default function UserAvatar({
  size = 'md',
  className = '',
  showBorder = true,
  onClick = null,
  refreshTrigger = 0
}) {
  const { user, isAuthenticated } = useAuth();

  // Size configurations
  const sizeClasses = {
    xs: 'w-6 h-6',
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16',
    '2xl': 'w-20 h-20'
  };

  // Get avatar URL from user object with all possible field variants
  const avatarUrl = user?.avatar || user?.profilePicture || user?.profilePictureUrl || user?.profile_picture_url || null;

  // Build CSS classes
  const hasRounding = className.includes('rounded-');
  const baseClasses = `${sizeClasses[size] || sizeClasses.md} ${!avatarUrl ? 'bg-gradient-to-r from-purple-600 to-purple-800' : ''} ${!hasRounding ? 'rounded-full' : ''} flex items-center justify-center overflow-hidden`;
  const borderClasses = showBorder ? 'ring-2 ring-white shadow-lg' : 'shadow-sm';
  const interactiveClasses = onClick ? 'cursor-pointer hover:shadow-md transition-all' : '';

  const finalClasses = `${baseClasses} ${borderClasses} ${interactiveClasses} ${className}`;

  // Handle click events
  const handleClick = (e) => {
    if (onClick) {
      onClick(e);
    }
  };

  // Render avatar with image or fallback icon
  return (
    <div className={finalClasses} onClick={handleClick}>
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt="User Avatar"
          className={`w-full h-full object-cover ${!hasRounding ? 'rounded-full' : ''}`}
          style={{ imageRendering: 'high-quality' }}
          onError={(e) => {
            console.warn('⚠️ UserAvatar: Image failed to load');
            e.target.style.display = 'none';
          }}
        />
      ) : (
        <UserIcon className={`${size === 'xs' ? 'w-3 h-3' : size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : size === 'xl' ? 'w-8 h-8' : size === '2xl' ? 'w-10 h-10' : 'w-5 h-5'} text-white`} />
      )}
    </div>
  );
}

/**
 * Hook to get user avatar URL for manual usage - simplified to use AuthContext
 */
export function useUserAvatar() {
  const { user } = useAuth();
  const avatarUrl = user?.avatar || user?.profilePicture || user?.profilePictureUrl || user?.profile_picture_url || null;

  return {
    avatarUrl,
    loading: false,
    error: null
  };
}
