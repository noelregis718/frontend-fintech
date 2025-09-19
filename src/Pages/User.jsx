import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { User as UserIcon, Camera, CreditCard, Settings, Shield, Calendar, Phone, Mail, MapPin, Edit, Plus, CheckCircle, Clock, Save, X, Lock, Eye, EyeOff, Loader2, Target, LogOut } from 'lucide-react';
import { useAuth } from '../services/auth/AuthContext';
import { PlaidService } from '../services/api/plaidService';
import { AuthService } from '../services/api/authService';
import userService from '../services/api/userService';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

export default function User() {
  // Safely get auth context with error handling
  let authContext;
  try {
    authContext = useAuth();
  } catch (error) {
    console.error('❌ Error accessing AuthContext in User component:', error);
    authContext = null;
  }
  
  // Safely destructure auth context with fallbacks
  const { user, isAuthenticated, loading, logout } = authContext || {};
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [avatarImage, setAvatarImage] = useState(null);
  const fileInputRef = useRef(null);
  
  // Profile details state - initialize with user data
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileData, setProfileData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    location: ''
  });
  const [originalProfileData, setOriginalProfileData] = useState(null);
  const [recentActivity, setRecentActivity] = useState([]);
  
  // Connected accounts state
  const [connectedAccounts, setConnectedAccounts] = useState([]);
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [accountsError, setAccountsError] = useState(null);

  // Load user profile data from API
  const loadUserProfile = async () => {
    if (!isAuthenticated) return;
    
    setIsLoadingProfile(true);
    try {
      console.log('🔍 Loading user profile from API...');
      const response = await userService.getProfile();
      
      if (response.success && response.data) {
        const profile = response.data;
        console.log('✅ Profile loaded successfully:', profile);
        
        setProfileData({
          firstName: profile.firstName || '',
          lastName: profile.lastName || '',
          email: profile.email || '',
          phone: profile.phone || '',
          location: profile.location || ''
        });
        
        // Store original data for cancel functionality
        setOriginalProfileData({
          firstName: profile.firstName || '',
          lastName: profile.lastName || '',
          email: profile.email || '',
          phone: profile.phone || '',
          location: profile.location || ''
        });
        
        // Set avatar if available
        if (profile.avatar) {
          setAvatarImage(profile.avatar);
        }
      } else {
        console.warn('⚠️ Failed to load profile:', response.error);
        if (typeof toast !== 'undefined') {
          toast.error('Failed to load profile data');
        } else {
          console.error('Failed to load profile data');
        }
      }
    } catch (error) {
      console.error('❌ Error loading profile:', error);
      if (typeof toast !== 'undefined') {
        toast.error('Failed to load profile data');
      } else {
        console.error('Failed to load profile data');
      }
    } finally {
      setIsLoadingProfile(false);
    }
  };

  // Load profile when component mounts and user is authenticated
  useEffect(() => {
    if (isAuthenticated && !loading) {
      loadUserProfile();
    }
  }, [isAuthenticated, loading]);

  // Initialize profile data from AuthContext as fallback
  useEffect(() => {
    if (user && !profileData.firstName && !profileData.lastName) {
      // Parse fullName into firstName and lastName as fallback
      const fullName = user.fullName || user.full_name || '';
      const nameParts = fullName.split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';

      setProfileData(prev => ({
        ...prev,
        firstName: firstName,
        lastName: lastName,
        email: user.email || ''
      }));
    }
  }, [user, profileData.firstName, profileData.lastName]);

  // Show loading state while AuthContext is initializing
  if (loading) {
    return (
      <div className="min-h-screen p-4 bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading user information...</p>
        </div>
      </div>
    );
  }

  // Show error state if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen p-4 bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 text-center max-w-md">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <UserIcon className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Authentication Required</h2>
          <p className="text-gray-600 mb-6">Please log in to view your profile.</p>
          <button 
            onClick={() => window.location.href = '/login'}
            className="bg-gradient-to-r from-purple-600 to-purple-800 text-white px-6 py-2 rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  // Fetch connected accounts
  const fetchConnectedAccounts = async () => {
    setAccountsLoading(true);
    setAccountsError(null);
    
    try {
      console.log('🔄 Fetching connected accounts from backend...');
      
      const token = localStorage.getItem('ankfin_token') || 
                   localStorage.getItem('token') || 
                   localStorage.getItem('authToken');
      
      if (!token) {
        console.log('❌ No token found for fetching accounts');
        setConnectedAccounts([]);
        return;
      }
      
      const response = await fetch('https://ankfin.com/api/plaid/items', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ Connected accounts fetched:', data);
        
        // Transform the data to match our expected format
        const accounts = (data.items || data.data || []).map(item => ({
          id: item.id || item.item_id,
          name: item.name || item.institution_name || 'Bank Account',
          type: 'checking',
          lastFour: '****',
          balance: 0,
          institution: item.institution_name || 'Bank',
          item_id: item.id || item.item_id
        }));
        
        setConnectedAccounts(accounts);
      } else {
        console.error('❌ Failed to fetch accounts:', response.status, response.statusText);
        setConnectedAccounts([]);
      }
    } catch (error) {
      console.error('❌ Error fetching connected accounts:', error);
      setAccountsError(error.message);
      setConnectedAccounts([]);
    } finally {
      setAccountsLoading(false);
    }
  };

  // Generate recent activity based on user data
  const generateRecentActivity = () => {
    const activities = [];
    
    // Add profile update activity if user has recent profile changes
    if (user?.updatedAt || user?.updated_at) {
      const updateDate = new Date(user.updatedAt || user.updated_at);
      const now = new Date();
      const diffTime = Math.abs(now - updateDate);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays <= 30) { // Only show if updated within last 30 days
        activities.push({
          id: 1,
          type: 'profile',
          title: 'Updated profile details',
          description: 'Profile information changed',
          timestamp: diffDays === 1 ? '1d ago' : `${diffDays}d ago`,
          icon: UserIcon,
          color: 'purple'
        });
      }
    }
    
    // Add account connection activity if user has connected accounts
    if (connectedAccounts.length > 0) {
      activities.push({
        id: 2,
        type: 'account',
        title: 'Connected bank account',
        description: `${connectedAccounts[0].name} account linked`,
        timestamp: '1w ago',
        icon: CreditCard,
        color: 'green'
      });
    }
    
    // Add login activity
    if (user?.lastLogin || user?.last_login) {
      const loginDate = new Date(user.lastLogin || user.last_login);
      const now = new Date();
      const diffTime = Math.abs(now - loginDate);
      const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));
      
      if (diffHours < 24) {
        activities.push({
          id: 3,
          type: 'login',
          title: 'Logged in',
          description: 'Successful authentication',
          timestamp: diffHours === 1 ? '1h ago' : `${diffHours}h ago`,
          icon: Shield,
          color: 'blue'
        });
      }
    }
    
    // Add subscription activity if user has a subscription
    if (user?.subscriptionTier || user?.subscription_tier) {
      activities.push({
        id: 4,
        type: 'subscription',
        title: 'Subscription active',
        description: `${user.subscriptionTier || user.subscription_tier} plan`,
        timestamp: '2w ago',
        icon: Settings,
        color: 'purple'
      });
    }
    
    return activities.slice(0, 3); // Show max 3 activities
  };

  // Fetch accounts when component mounts
  useEffect(() => {
    fetchConnectedAccounts();
  }, []);




  

  

  


  // Password reset state
  const [isPasswordResetOpen, setIsPasswordResetOpen] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });
  const [passwordResetLoading, setPasswordResetLoading] = useState(false);
  const [passwordResetSuccess, setPasswordResetSuccess] = useState(false);
  
  // State for activity modal
  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);
  const [autoSavingsEnabled, setAutoSavingsEnabled] = useState(true);

  const handleLogout = async () => {
    if (!logout) {
      navigate('/');
      return;
    }
    setIsLoggingOut(true);
    try {
      await logout();
    } catch (e) {
      // ignore
    } finally {
      navigate('/');
      setIsLoggingOut(false);
    }
  };

  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('Please select an image file');
        return;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size should be less than 5MB');
        return;
      }

      // Create preview URL
      const reader = new FileReader();
      reader.onload = (e) => {
        setAvatarImage(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCameraClick = () => {
    fileInputRef.current?.click();
  };

  const handleRemoveImage = () => {
    setAvatarImage(null);
    // Reset the file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleProfileEdit = () => {
    setIsEditingProfile(true);
  };

  const handleProfileSave = async () => {
    setIsSavingProfile(true);
    
    try {
      console.log('🔍 Saving profile changes...', profileData);
      
      const response = await userService.updateProfile(profileData);
      
      if (response.success && response.data) {
        console.log('✅ Profile saved successfully:', response.data);
        
        // Update the profile data with the response
        setProfileData(response.data);
        setOriginalProfileData(response.data);
        setIsEditingProfile(false);
        
        if (typeof toast !== 'undefined') {
          toast.success('Profile updated successfully!');
        }
        
        // Add activity for profile update
        const newActivity = {
          id: Date.now(),
          type: 'profile',
          title: 'Updated profile details',
          description: 'Profile information changed',
          timestamp: 'Just now',
          icon: UserIcon,
          color: 'purple'
        };
        setRecentActivity(prev => [newActivity, ...prev.slice(0, 2)]);
      } else {
        console.error('❌ Failed to save profile:', response.error);
        
        // Handle expired token case
        if (response.requiresLogin) {
          console.warn('⚠️ Session expired, redirecting to login...');
          if (typeof toast !== 'undefined') {
            toast.error('Session expired. Please log in again.');
          }
          // Redirect to login page
          setTimeout(() => {
            window.location.href = '/login';
          }, 2000);
          return;
        }
        
        
        if (typeof toast !== 'undefined') {
          const errorMessage = typeof response.error === 'string' ? response.error : 'Failed to update profile';
          toast.error(errorMessage);
        }
      }
    } catch (error) {
      console.error('❌ Error saving profile:', error);
      if (typeof toast !== 'undefined') {
        const errorMessage = error?.response?.data?.message || error?.message || 'Failed to update profile. Please try again.';
        toast.error(errorMessage);
      }
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleProfileCancel = () => {
    // Restore original data
    if (originalProfileData) {
      setProfileData(originalProfileData);
    }
    setIsEditingProfile(false);
  };


  const handleProfileChange = (field, value) => {
    setProfileData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const addConnectedAccount = (account) => {
    setConnectedAccounts(prev => [...prev, account]);
    // Add activity for account connection
    const newActivity = {
      id: Date.now(),
      type: 'account',
      title: `Connected ${account.name}`,
      description: 'New account linked',
      timestamp: 'Just now',
      icon: CreditCard,
      color: 'blue'
    };
    setRecentActivity(prev => [newActivity, ...prev.slice(0, 2)]);
  };

  const handleConnectAccount = async () => {
    try {
      console.log('🔄 Creating Plaid link token from backend...');
      
      // Check if Plaid SDK is loaded
      if (!window.Plaid) {
        console.error('❌ Plaid SDK not loaded. Attempting to load...');
        const script = document.createElement('script');
        script.src = 'https://cdn.plaid.com/link/v2/stable/link-initialize.js';
        script.onload = () => {
          console.log('✅ Plaid SDK loaded successfully');
          setTimeout(() => handleConnectAccount(), 1000);
        };
        script.onerror = () => {
          console.error('❌ Failed to load Plaid SDK');
          toast.error('Plaid SDK not available. Please refresh the page and try again.');
        };
        document.head.appendChild(script);
        return;
      }
      
      // Get authentication token
      const token = localStorage.getItem('ankfin_token') || 
                   localStorage.getItem('token') || 
                   localStorage.getItem('authToken');
      
      if (!token) {
        toast.error('Authentication required. Please log in again.');
        return;
      }
      
      console.log('🔍 Using token:', token ? `${token.substring(0, 20)}...` : 'No token found');
      
      // Backend rejects all fields - try completely empty payload
      const payload = {};
      
      console.log('🔍 Using completely empty payload:', payload);
      
      let linkToken;
      
      try {
        console.log('🔄 Trying PlaidService to create link token...');
        
        // Use PlaidService which might handle the backend properly
        const serviceResponse = await PlaidService.createLinkToken(payload);
        
        if (serviceResponse?.data) {
          const data = serviceResponse.data;
          console.log('✅ PlaidService response:', data);
          
          linkToken = data.link_token || data.data?.link_token || data.token;
          
          if (linkToken) {
            console.log('✅ Link token received via PlaidService:', linkToken.substring(0, 20) + '...');
          } else {
            console.error('❌ No link token in PlaidService response:', data);
            toast.error('Backend did not provide link token. Please contact support.');
            return;
          }
        } else {
          console.error('❌ No data in PlaidService response:', serviceResponse);
          toast.error('Backend did not respond properly. Please contact support.');
          return;
        }
      } catch (error) {
        console.error('❌ PlaidService error:', error);
        
        // If PlaidService fails, try direct fetch as fallback
        console.log('🔄 PlaidService failed, trying direct API call...');
        try {
          const response = await fetch('https://ankfin.com/api/plaid/create-link-token', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
          });
          
          if (response.ok) {
            const data = await response.json();
            console.log('✅ Direct API response:', data);
            
            linkToken = data.link_token || data.data?.link_token || data.token;
            
            if (linkToken) {
              console.log('✅ Link token received via direct API:', linkToken.substring(0, 20) + '...');
            } else {
              console.error('❌ No link token in direct API response:', data);
              toast.error('Backend did not provide link token. Please contact support.');
              return;
            }
          } else {
            const errorText = await response.text();
            console.error('❌ Direct API error:', response.status, errorText);
            toast.error('Backend is not configured properly for Plaid. Please contact support.');
            return;
          }
        } catch (directError) {
          console.error('❌ Both PlaidService and direct API failed:', directError);
          toast.error('Unable to connect to backend. Please check your connection and try again.');
          return;
        }
      }
      
      // Create Plaid Link with the token from backend
      console.log('🔄 Opening Plaid Link with backend token...');
      
      window.Plaid.create({
        token: linkToken,
        onSuccess: async (public_token, metadata) => {
          try {
            console.log('🔄 Plaid Link successful:', { public_token, metadata });
            
            // Exchange public token with backend
            console.log('🔄 Exchanging public token with backend...');
            const exchangeResponse = await fetch('https://ankfin.com/api/plaid/exchange-public-token', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                public_token,
                institution_id: metadata.institution?.institution_id,
                account_ids: metadata.accounts?.map(a => a.id)
              })
            });
            
            if (!exchangeResponse.ok) {
              throw new Error(`Exchange failed: ${exchangeResponse.status}`);
            }
            
            const exchangeData = await exchangeResponse.json();
            console.log('✅ Token exchange successful:', exchangeData);
            
            // Store the connection data
            const plaidData = {
              public_token,
              institution_id: metadata.institution?.institution_id,
              institution_name: metadata.institution?.name,
              accounts: metadata.accounts?.map(account => ({
                id: account.id,
                name: account.name,
                type: account.type,
                subtype: account.subtype
              }))
            };
            
            // Add to connected accounts list
            const newAccount = {
              id: `plaid_${Date.now()}`,
              name: metadata.institution?.name || 'Connected Bank',
              type: 'checking',
              lastFour: '****',
              institution: metadata.institution?.name || 'Bank',
              balance: 0,
              item_id: metadata.institution?.institution_id,
              public_token,
              metadata: plaidData
            };
            
            setConnectedAccounts(prev => [...prev, newAccount]);
            
            // Add to recent activity
            addToRecentActivity({
              type: 'account_connected',
              message: `Connected ${metadata.institution?.name || 'bank account'}`,
              timestamp: new Date().toISOString(),
              color: 'green'
            });
            
            toast.success('Bank account connected successfully!');
            console.log('✅ Account connected:', newAccount);
            
            // Refresh connected accounts from backend
            fetchConnectedAccounts();
            
          } catch (err) { 
            console.error('❌ Failed to exchange token:', err);
            toast.error('Failed to link account with backend'); 
          }
        },
        onExit: (err, metadata) => {
          if (err) {
            console.error('❌ Plaid Link exited with error:', err);
            toast.error('Account linking cancelled');
          } else {
            console.log('ℹ️ Plaid Link exited without error');
          }
        },
        onEvent: (eventName, metadata) => {
          console.log('🔍 Plaid event:', eventName, metadata);
        }
      }).open();
      
    } catch (err) {
      console.error('❌ Failed to open Plaid Link:', err);
      toast.error('Failed to open bank connection. Please try again.');
    }
  };

  // Password reset functions
  const handlePasswordChange = (field, value) => {
    setPasswordData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const togglePasswordVisibility = (field) => {
    setShowPasswords(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  const validatePassword = (password) => {
    const minLength = password.length >= 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    
    return {
      isValid: minLength && hasUpperCase && hasLowerCase && hasNumbers && hasSpecialChar,
      checks: {
        minLength,
        hasUpperCase,
        hasLowerCase,
        hasNumbers,
        hasSpecialChar
      }
    };
  };

  const handlePasswordReset = async () => {
    // Validate passwords
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      alert('Please fill in all password fields');
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      alert('New passwords do not match');
      return;
    }

    const passwordValidation = validatePassword(passwordData.newPassword);
    if (!passwordValidation.isValid) {
      alert('New password must be at least 8 characters long and contain uppercase, lowercase, numbers, and special characters');
      return;
    }

    setPasswordResetLoading(true);

    try {
      // Call real backend endpoint to change password
      try {
        await AuthService.changePassword({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword
        });
      } catch (primaryErr) {
        // Try common alternative payload keys if backend expects different names
        await AuthService.changePassword({
          oldPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword
        });
      }

      // Reset form
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
      setPasswordResetSuccess(true);
      setIsPasswordResetOpen(false);
      
      // Add activity
      const newActivity = {
        id: Date.now(),
        type: 'security',
        title: 'Password updated',
        description: 'Account password changed successfully',
        timestamp: 'Just now',
        icon: Lock,
        color: 'green'
      };
      setRecentActivity(prev => [newActivity, ...prev.slice(0, 2)]);
      
      // Hide success message after 3 seconds
      setTimeout(() => setPasswordResetSuccess(false), 3000);
      
    } catch (error) {
      const message = error?.response?.data?.message || error?.message || 'Failed to update password. Please try again.';
      alert(message);
    } finally {
      setPasswordResetLoading(false);
    }
  };

  const handlePasswordResetCancel = () => {
    setPasswordData({
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    });
    setShowPasswords({
      current: false,
      new: false,
      confirm: false
    });
    setIsPasswordResetOpen(false);
  };

  // Activity modal handlers
  const handleOpenActivityModal = () => {
    setIsActivityModalOpen(true);
  };

  const handleCloseActivityModal = () => {
    setIsActivityModalOpen(false);
  };

  // Add error boundary for rendering
  try {
    return (
      <div className="min-h-screen p-4 bg-gray-50">
      <div className="max-w-6xl mx-auto">
        {/* Page header */}
        <div className="mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-purple-800 rounded-xl flex items-center justify-center overflow-hidden shadow-lg">
              {avatarImage ? (
                <img 
                  src={avatarImage} 
                  alt="User Avatar" 
                  className="w-full h-full object-cover rounded-xl"
                  style={{ imageRendering: 'high-quality' }}
                />
              ) : (
                <UserIcon className="w-5 h-5 text-white" />
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {profileData.firstName && profileData.lastName 
                  ? `${profileData.firstName} ${profileData.lastName}` 
                  : profileData.firstName || 'User Profile'
                }
              </h1>
              <p className="text-sm text-gray-600">Profile, subscription, and account settings</p>
            </div>
          </div>
        </div>

        {/* User Information Section */}
        <div className="bg-white rounded-2xl p-6 mb-4 shadow-sm border border-gray-100">
          <div className="flex items-start gap-4">
            {/* Avatar */}
            <div className="relative">
              <div className="w-20 h-20 bg-gradient-to-r from-purple-600 to-purple-800 rounded-full flex items-center justify-center overflow-hidden ring-2 ring-white shadow-lg">
                {avatarImage ? (
                  <img 
                    src={avatarImage} 
                    alt="User Avatar" 
                    className="w-full h-full object-cover rounded-full"
                    style={{ imageRendering: 'high-quality' }}
                  />
                ) : (
                  <UserIcon className="w-10 h-10 text-white" />
                )}
              </div>
              
                             {/* Camera button for upload/replace */}
               <button 
                 onClick={handleCameraClick}
                 className="absolute -bottom-1 -right-1 w-7 h-7 bg-gradient-to-r from-purple-600 to-purple-800 rounded-lg border border-purple-200 flex items-center justify-center shadow-sm hover:shadow-md transition-all hover:from-purple-700 hover:to-purple-900 hover:scale-105"
                 title={avatarImage ? "Replace profile picture" : "Upload profile picture"}
               >
                 <Camera className="w-3.5 h-3.5 text-white" />
               </button>
               
               {/* Remove button (only show when image is uploaded) */}
               {avatarImage && (
                 <button 
                   onClick={handleRemoveImage}
                   className="absolute -top-1 -right-1 w-5 h-5 bg-gradient-to-r from-red-500 to-red-600 rounded-full flex items-center justify-center shadow-sm hover:shadow-md transition-all hover:from-red-600 hover:to-red-700 hover:scale-105"
                   title="Remove profile picture"
                 >
                   <span className="text-white text-xs font-bold">×</span>
                 </button>
               )}
              
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </div>
            
            {/* User Details */}
            <div className="flex-1">
              <h2 className="text-xl font-bold text-gray-900 mb-1">
                {profileData.firstName && profileData.lastName 
                  ? `${profileData.firstName} ${profileData.lastName}` 
                  : profileData.firstName || 'User'
                }
              </h2>
              <p className="text-gray-600 mb-2">{profileData.email || ''}</p>
              <div className="inline-flex items-center gap-2 bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium hover:bg-green-200 hover:text-green-900 transition-all duration-200 focus:outline-none focus:ring-0 cursor-pointer">
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                Active
              </div>
            </div>
          </div>
        </div>

        {/* Profile Details Section */}
        <div className="bg-white rounded-2xl p-6 mb-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">Profile Details</h2>
            {isLoadingProfile ? (
              <div className="flex items-center gap-2 text-gray-500">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-sm">Loading...</span>
              </div>
            ) : !isEditingProfile ? (
              <button 
                onClick={handleProfileEdit}
                className="flex items-center gap-1.5 bg-gradient-to-r from-purple-600 to-purple-800 text-white px-3 py-1.5 rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md text-sm"
              >
                <Edit className="w-3.5 h-3.5" />
                Edit
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button 
                  onClick={handleProfileSave}
                  disabled={isSavingProfile}
                  className="flex items-center gap-1.5 bg-gradient-to-r from-purple-600 to-purple-800 text-white px-3 py-1.5 rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSavingProfile ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      Save
                    </>
                  )}
                </button>
                <button 
                  onClick={handleProfileCancel}
                  disabled={isSavingProfile}
                  className="flex items-center gap-1.5 bg-gradient-to-r from-gray-500 to-gray-600 text-white px-3 py-1.5 rounded-lg hover:from-gray-600 hover:to-gray-700 transition-all shadow-sm hover:shadow-md text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <X className="w-3.5 h-3.5" />
                  Cancel
                </button>
              </div>
            )}
          </div>
          
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <div className="text-xs text-gray-500 mb-1">First Name</div>
              {isEditingProfile ? (
                <input
                  type="text"
                  value={profileData.firstName}
                  onChange={(e) => handleProfileChange('firstName', e.target.value)}
                  placeholder="Enter first name"
                  className="w-full text-base font-semibold text-gray-900 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              ) : (
                <div className="text-base font-semibold text-gray-900">{profileData.firstName || 'Not set'}</div>
              )}
              <div className="text-xs text-gray-500 mb-1 mt-3">Phone</div>
              {isEditingProfile ? (
                <input
                  type="text"
                  value={profileData.phone}
                  onChange={(e) => handleProfileChange('phone', e.target.value)}
                  placeholder="Enter phone number"
                  className="w-full text-base font-semibold text-gray-900 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              ) : (
                <div className="text-base font-semibold text-gray-900">{profileData.phone || 'Not set'}</div>
              )}
            </div>
            <div>
              <div className="text-xs text-gray-500 mb-1">Last Name</div>
              {isEditingProfile ? (
                <input
                  type="text"
                  value={profileData.lastName}
                  onChange={(e) => handleProfileChange('lastName', e.target.value)}
                  placeholder="Enter last name"
                  className="w-full text-base font-semibold text-gray-900 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              ) : (
                <div className="text-base font-semibold text-gray-900">{profileData.lastName || 'Not set'}</div>
              )}
              <div className="text-xs text-gray-500 mb-1 mt-3">Location</div>
              {isEditingProfile ? (
                <input
                  type="text"
                  value={profileData.location}
                  onChange={(e) => handleProfileChange('location', e.target.value)}
                  placeholder="Enter location"
                  className="w-full text-base font-semibold text-gray-900 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              ) : (
                <div className="text-base font-semibold text-gray-900">{profileData.location || 'Not set'}</div>
              )}
            </div>
          </div>
        </div>

        {/* Connected Accounts Section */}
        <div className="bg-white rounded-2xl p-6 mb-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">Connected Accounts</h2>
                         <button 
               onClick={handleConnectAccount}
               className="bg-gradient-to-r from-purple-600 to-purple-800 text-white px-4 py-2 rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md font-medium text-sm flex items-center gap-2"
             >
               <CreditCard className="w-4 h-4" />
               Connect Bank Account
             </button>
          </div>
          
          <div className="space-y-3">
            {accountsLoading ? (
              <div className="text-center py-6">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-3"></div>
                <p className="text-sm text-gray-500">Loading connected accounts...</p>
              </div>
            ) : accountsError ? (
              <div className="text-center py-6">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <CreditCard className="w-6 h-6 text-red-400" />
                </div>
                <h3 className="text-base font-semibold text-gray-900 mb-1">Error loading accounts</h3>
                <p className="text-sm text-gray-500 mb-3">{accountsError}</p>
                <button 
                  onClick={fetchConnectedAccounts}
                  className="bg-gradient-to-r from-purple-600 to-purple-800 text-white px-4 py-2 rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md text-sm"
                >
                  Retry
                </button>
              </div>
            ) : connectedAccounts.length === 0 ? (
              <div className="text-center py-6">
                <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <CreditCard className="w-6 h-6 text-gray-400" />
                </div>
                <h3 className="text-base font-semibold text-gray-900 mb-1">No accounts connected</h3>
                <p className="text-sm text-gray-500 mb-3">Connect your bank accounts to get started with AnkFin</p>
                <button 
                  onClick={handleConnectAccount}
                  className="bg-gradient-to-r from-purple-600 to-purple-800 text-white px-4 py-2 rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md text-sm"
                >
                  Connect Your First Account
                </button>
              </div>
            ) : (
              connectedAccounts.map((account) => (
                <div key={account.id} className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-xl hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-r from-purple-600 to-purple-800 rounded-xl flex items-center justify-center">
                      <CreditCard className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold text-gray-900 text-sm">{account.name}</div>
                      <div className="text-xs text-gray-500">{account.type} •••• {account.lastFour}</div>
                      <div className="text-xs text-gray-400">{account.institution}</div>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span className="text-xs text-green-600 font-medium">Connected</span>
                    </div>
                  </div>
                  </div>
                  <div className="text-right flex flex-col items-end gap-2">
                  <div className="text-right">
                      <div className="text-lg font-bold text-gray-900">${account.balance?.toLocaleString() || '0.00'}</div>
                      <div className="text-xs text-gray-500">Available Balance</div>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={async () => {
                          try {
                            await PlaidService.syncTransactions({ item_id: account.item_id });
                            toast.success('Transactions synced successfully!');
                            fetchConnectedAccounts();
                          } catch (error) {
                            toast.error('Failed to sync transactions');
                          }
                        }}
                        className="px-3 py-1.5 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-all text-xs font-medium"
                      >
                        Sync
                      </button>
                      <button 
                        onClick={async () => {
                          try {
                            await PlaidService.removeItem(account.item_id);
                            toast.success('Account disconnected!');
                            fetchConnectedAccounts();
                          } catch (error) {
                            toast.error('Failed to disconnect account');
                          }
                        }}
                        className="px-3 py-1.5 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-all text-xs font-medium"
                      >
                        Disconnect
                    </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Goal-Based Auto-Savings (slim line with toggle) */}
        <div className="bg-gray-100 rounded-xl p-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 bg-purple-600 rounded-full flex items-center justify-center">
              <Target className="w-3.5 h-3.5 text-white" />
            </div>
            <div className="flex-1">
              <div className="font-semibold text-gray-900 text-sm">Goal-Based Auto-Savings</div>
              <div className="text-xs text-gray-500">Automatically allocates surplus funds to your goals</div>
            </div>
            <button
              onClick={() => setAutoSavingsEnabled(prev => !prev)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full overflow-hidden transition-colors ${
                autoSavingsEnabled ? 'bg-blue-600' : 'bg-gray-300'
              }`}
              aria-label="Toggle Goal-Based Auto-Savings"
            >
              <span
                className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
                  autoSavingsEnabled ? 'translate-x-[20px]' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Activity Status */}
        <div className="bg-gray-100 rounded-xl p-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 bg-green-500 rounded-full flex items-center justify-center">
              <Settings className="w-3.5 h-3.5 text-white" />
            </div>
            <div>
              <div className="font-semibold text-gray-900 text-sm">Enabled Split Engine</div>
              <div className="text-xs text-gray-500">Feature activated</div>
            </div>
            <div className="ml-auto text-xs text-gray-500">3w ago</div>
          </div>
        </div>

        {/* Recent Activity Section */}
        <div className="bg-white rounded-2xl p-6 mb-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">Recent Activity</h2>
                         <button 
                           onClick={handleOpenActivityModal}
                           className="bg-gradient-to-r from-purple-600 to-purple-800 text-white px-4 py-2 rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md font-medium text-sm"
                         >
                           View All
                         </button>
          </div>
          
          <div className="space-y-4">
            {(() => {
              const dynamicActivity = generateRecentActivity();
              return dynamicActivity.length === 0 ? (
                <div className="text-center py-6">
                  <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Clock className="w-6 h-6 text-gray-400" />
                  </div>
                  <h3 className="text-base font-semibold text-gray-900 mb-1">No recent activity</h3>
                  <p className="text-sm text-gray-500">Your recent actions will appear here</p>
                </div>
              ) : (
                dynamicActivity.map((activity) => {
                  const IconComponent = activity.icon;
                  const bgColor = activity.color === 'purple' ? 'bg-gradient-to-r from-purple-600 to-purple-800' : 
                                 activity.color === 'blue' ? 'bg-blue-500' : 
                                 activity.color === 'green' ? 'bg-green-500' : 'bg-gray-500';
                  
                  return (
                    <div key={activity.id} className="flex items-center gap-3">
                      <div className={`w-8 h-8 ${bgColor} rounded-full flex items-center justify-center`}>
                        <IconComponent className="w-4 h-4 text-white" />
                      </div>
                      <div className="flex-1">
                        <div className="font-semibold text-gray-900 text-sm">{activity.title}</div>
                        <div className="text-xs text-gray-500">{activity.description}</div>
                      </div>
                      <div className="text-xs text-gray-500">{activity.timestamp}</div>
                    </div>
                  );
                })
              );
            })()}
          </div>
        </div>

        {/* Subscription Section */}
        <div className="bg-white rounded-2xl p-6 mb-4 shadow-sm border border-gray-100">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-gray-900">Subscription</h2>
          </div>
          
          <div className="bg-gray-50 rounded-xl p-4 mb-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-gray-500 mb-1">Current Plan</div>
                <div className="text-lg font-bold text-gray-900 capitalize">Freemium</div>
              </div>
              <div>
                <div className="text-xs text-gray-500 mb-1">Expires</div>
                <div className="text-lg font-bold text-gray-900">
                  {(user?.subscriptionTier || user?.subscription_tier) === 'free' ? 'Never' : 'Check billing'}
                </div>
              </div>
            </div>
          </div>
          
          <p className="text-sm text-gray-600 mb-4">Upgrade to unlock AI autopilot and unlimited buckets.</p>
          
          <button className="w-full bg-gradient-to-r from-purple-600 to-purple-800 text-white font-semibold py-2.5 px-6 rounded-xl hover:from-purple-700 hover:to-purple-900 transition-all shadow-lg hover:shadow-xl text-sm">
            Upgrade
          </button>
        </div>

        {/* Security Section */}
        <div className="bg-white rounded-2xl p-6 mb-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">Security</h2>
            <Shield className="w-5 h-5 text-purple-600" />
          </div>
          
          <div className="space-y-3 mb-4">
            
            {/* Last Login Card */}
            <div className="bg-purple-50 border border-purple-200 rounded-xl p-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-semibold text-gray-900 text-sm">Last Login</div>
                  <div className="text-xs text-gray-600 mt-1">
                    {user?.lastLogin ? new Date(user.lastLogin).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'numeric',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    }) : user?.last_login ? new Date(user.last_login).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'numeric',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    }) : 'Just now'}
                  </div>
                </div>
                <Calendar className="w-5 h-5 text-purple-600" />
              </div>
            </div>

            {/* Password Reset Card */}
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-semibold text-gray-900 text-sm">Password</div>
                  <div className="text-xs text-gray-600 mt-1">
                    {user?.passwordChangedAt ? 
                      `Last changed ${new Date(user.passwordChangedAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}` : 
                      user?.password_changed_at ? 
                        `Last changed ${new Date(user.password_changed_at).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}` :
                        'Password set during registration'
                    }
                  </div>
                </div>
                                 <button 
                   onClick={() => setIsPasswordResetOpen(true)}
                   className="px-3 py-1.5 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md text-xs font-medium"
                 >
                   Change Password
                 </button>
              </div>
            </div>
          </div>
          
        </div>

        {/* Account Actions */}
        <div className="bg-white rounded-2xl p-6 mb-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-gray-900">Account</h3>
              <p className="text-xs text-gray-500 mt-1">Manage your session and sign out</p>
            </div>
            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <LogOut className="w-4 h-4" />
              {isLoggingOut ? 'Logging out...' : 'Logout'}
            </button>
          </div>
        </div>

        {/* Password Reset Modal */}
        {isPasswordResetOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900">Change Password</h3>
                <button 
                  onClick={handlePasswordResetCancel}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="space-y-4">
                {/* Current Password */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
                  <div className="relative">
                    <input
                      type={showPasswords.current ? "text" : "password"}
                      value={passwordData.currentPassword}
                      onChange={(e) => handlePasswordChange('currentPassword', e.target.value)}
                      className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                      placeholder="Enter current password"
                    />
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility('current')}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPasswords.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* New Password */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                  <div className="relative">
                    <input
                      type={showPasswords.new ? "text" : "password"}
                      value={passwordData.newPassword}
                      onChange={(e) => handlePasswordChange('newPassword', e.target.value)}
                      className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                      placeholder="Enter new password"
                    />
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility('new')}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPasswords.new ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {passwordData.newPassword && (
                    <div className="mt-2 text-xs">
                      <div className="text-gray-600 mb-1">Password requirements:</div>
                      <div className="space-y-1">
                        <div className={`flex items-center gap-1 ${passwordData.newPassword.length >= 8 ? 'text-green-600' : 'text-gray-400'}`}>
                          <div className={`w-1 h-1 rounded-full ${passwordData.newPassword.length >= 8 ? 'bg-green-600' : 'bg-gray-400'}`}></div>
                          At least 8 characters
                        </div>
                        <div className={`flex items-center gap-1 ${/[A-Z]/.test(passwordData.newPassword) ? 'text-green-600' : 'text-gray-400'}`}>
                          <div className={`w-1 h-1 rounded-full ${/[A-Z]/.test(passwordData.newPassword) ? 'bg-green-600' : 'bg-gray-400'}`}></div>
                          One uppercase letter
                        </div>
                        <div className={`flex items-center gap-1 ${/[a-z]/.test(passwordData.newPassword) ? 'text-green-600' : 'text-gray-400'}`}>
                          <div className={`w-1 h-1 rounded-full ${/[a-z]/.test(passwordData.newPassword) ? 'bg-green-600' : 'bg-gray-400'}`}></div>
                          One lowercase letter
                        </div>
                        <div className={`flex items-center gap-1 ${/\d/.test(passwordData.newPassword) ? 'text-green-600' : 'text-gray-400'}`}>
                          <div className={`w-1 h-1 rounded-full ${/\d/.test(passwordData.newPassword) ? 'bg-green-600' : 'bg-gray-400'}`}></div>
                          One number
                        </div>
                        <div className={`flex items-center gap-1 ${/[!@#$%^&*(),.?":{}|<>]/.test(passwordData.newPassword) ? 'text-green-600' : 'text-gray-400'}`}>
                          <div className={`w-1 h-1 rounded-full ${/[!@#$%^&*(),.?":{}|<>]/.test(passwordData.newPassword) ? 'bg-green-600' : 'bg-gray-400'}`}></div>
                          One special character
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Confirm Password */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
                  <div className="relative">
                    <input
                      type={showPasswords.confirm ? "text" : "password"}
                      value={passwordData.confirmPassword}
                      onChange={(e) => handlePasswordChange('confirmPassword', e.target.value)}
                      className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                      placeholder="Confirm new password"
                    />
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility('confirm')}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPasswords.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {passwordData.confirmPassword && (
                    <div className={`mt-1 text-xs ${passwordData.newPassword === passwordData.confirmPassword ? 'text-green-600' : 'text-red-600'}`}>
                      {passwordData.newPassword === passwordData.confirmPassword ? '✓ Passwords match' : '✗ Passwords do not match'}
                    </div>
                  )}
                </div>
              </div>
              
                             <div className="flex gap-3 mt-6">
                 <button
                   onClick={handlePasswordResetCancel}
                   className="flex-1 px-4 py-2 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-lg hover:from-gray-600 hover:to-gray-700 transition-all shadow-sm hover:shadow-md text-sm font-medium"
                 >
                   Cancel
                 </button>
                 <button
                   onClick={handlePasswordReset}
                   disabled={passwordResetLoading}
                   className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                 >
                   {passwordResetLoading ? (
                     <>
                       <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                       Updating...
                     </>
                   ) : (
                     'Update Password'
                   )}
                 </button>
               </div>
            </div>
          </div>
        )}

        {/* Success Message */}
        {passwordResetSuccess && (
          <div className="fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 flex items-center gap-2">
            <CheckCircle className="w-5 h-5" />
            Password updated successfully!
          </div>
        )}

        {/* Activity Modal */}
        {isActivityModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden"
            >
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-purple-600 to-purple-800 text-white p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold">All Recent Activity</h2>
                  <button
                    onClick={handleCloseActivityModal}
                    className="text-white hover:text-gray-200 transition-colors"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>
              </div>

              {/* Modal Content */}
              <div className="p-6 max-h-[60vh] overflow-y-auto">
                <div className="space-y-4">
                  {(() => {
                    // Generate more comprehensive activity data
                    const allActivities = [
                      {
                        id: 1,
                        type: 'profile',
                        title: 'Updated profile details',
                        description: 'Profile information changed',
                        timestamp: '1d ago',
                        icon: UserIcon,
                        color: 'purple'
                      },
                      {
                        id: 2,
                        type: 'security',
                        title: 'Logged in',
                        description: 'Successful authentication',
                        timestamp: '1h ago',
                        icon: Shield,
                        color: 'blue'
                      },
                      {
                        id: 3,
                        type: 'subscription',
                        title: 'Subscription active',
                        description: `${user?.subscriptionTier || user?.subscription_tier || 'premium'} plan`,
                        timestamp: '2w ago',
                        icon: Settings,
                        color: 'purple'
                      },
                      {
                        id: 4,
                        type: 'security',
                        title: 'Password changed',
                        description: 'Account security updated',
                        timestamp: '1w ago',
                        icon: Lock,
                        color: 'green'
                      },
                      {
                        id: 5,
                        type: 'profile',
                        title: 'Profile picture updated',
                        description: 'Avatar image changed',
                        timestamp: '3d ago',
                        icon: Camera,
                        color: 'purple'
                      }
                    ];

                    return allActivities.map((activity) => {
                      const IconComponent = activity.icon;
                      const colorClasses = {
                        purple: 'bg-purple-100 text-purple-600',
                        blue: 'bg-blue-100 text-blue-600',
                        green: 'bg-green-100 text-green-600'
                      };

                      return (
                        <motion.div
                          key={activity.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: activity.id * 0.1 }}
                          className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                        >
                          <div className={`w-10 h-10 ${colorClasses[activity.color]} rounded-full flex items-center justify-center flex-shrink-0`}>
                            <IconComponent className="w-5 h-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-gray-900 text-sm">{activity.title}</h3>
                            <p className="text-gray-600 text-xs mt-1">{activity.description}</p>
                          </div>
                          <div className="text-xs text-gray-500 flex-shrink-0">
                            {activity.timestamp}
                          </div>
                        </motion.div>
                      );
                    });
                  })()}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
                <div className="flex justify-end">
                  <button
                    onClick={handleCloseActivityModal}
                    className="bg-gradient-to-r from-purple-600 to-purple-800 text-white px-6 py-2 rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all font-medium text-sm"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}

      </div>
    </div>
  );
  } catch (error) {
    console.error('❌ User component rendering error:', error);
    return (
      <div className="min-h-screen p-4 bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 text-center max-w-md">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <UserIcon className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Something went wrong</h2>
          <p className="text-gray-600 mb-6">There was an error loading the user page.</p>
          <button 
            onClick={() => window.location.reload()}
            className="bg-gradient-to-r from-purple-600 to-purple-800 text-white px-6 py-2 rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md"
          >
            Reload Page
          </button>
        </div>
      </div>
    );
  }
}


