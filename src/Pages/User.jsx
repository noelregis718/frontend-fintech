import React, { useState, useRef, useEffect } from 'react';
import { User as UserIcon, Camera, CreditCard, Settings, Shield, Calendar, Phone, Mail, MapPin, Edit, Plus, CheckCircle, Clock, Save, X, Lock, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../services/auth/AuthContext';
import { PlaidService } from '../services/api/plaidService';

export default function User() {
  const { user, isAuthenticated, loading } = useAuth();
  const [avatarImage, setAvatarImage] = useState(null);
  const fileInputRef = useRef(null);
  
  // Profile details state - initialize with user data
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileData, setProfileData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '+1 (555) 010-1234',
    location: 'San Francisco, CA'
  });

  // Update profile data when user data changes
  useEffect(() => {
    console.log('🔍 User page - AuthContext state:', { user, isAuthenticated, loading });
    console.log('🔍 Full user object:', user);
    
    if (user) {
      // Parse fullName into firstName and lastName
      const fullName = user.fullName || user.full_name || '';
      const nameParts = fullName.split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';

      console.log('🔍 Parsed user data:', { fullName, firstName, lastName, email: user.email });
      console.log('🔍 Security data:', { 
        twoFactorEnabled: user.twoFactorEnabled, 
        lastLogin: user.lastLogin, 
        last_login: user.last_login,
        passwordChangedAt: user.passwordChangedAt,
        password_changed_at: user.password_changed_at,
        updatedAt: user.updatedAt,
        updated_at: user.updated_at
      });

      setProfileData(prev => ({
        ...prev,
        firstName: firstName,
        lastName: lastName,
        email: user.email || ''
      }));
    } else {
      // If no user data, keep empty fields
      setProfileData(prev => ({
        ...prev,
        firstName: '',
        lastName: '',
        email: ''
      }));
    }
  }, [user, isAuthenticated, loading]);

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

  // Fetch connected accounts
  const fetchConnectedAccounts = async () => {
    setAccountsLoading(true);
    setAccountsError(null);
    
    try {
      const response = await PlaidService.getAccounts();
      
      if (response?.data?.accounts) {
        const accounts = response.data.accounts.map(account => ({
          id: account.account_id,
          name: account.name || account.official_name || 'Bank Account',
          type: account.type || 'checking',
          lastFour: account.mask || '****',
          balance: account.balances?.current || 0,
          institution: account.institution_name || 'Bank'
        }));
        setConnectedAccounts(accounts);
      }
    } catch (error) {
      setAccountsError(error.message);
      // Keep empty array for now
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




  

  
  // Connected accounts state
  const [connectedAccounts, setConnectedAccounts] = useState([]);
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [accountsError, setAccountsError] = useState(null);
  

  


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

  const handleProfileSave = () => {
    setIsEditingProfile(false);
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
  };

  const handleProfileCancel = () => {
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

  const handleConnectAccount = () => {
    // This would integrate with real account connection service
    // For now, it's a placeholder for real integration
    console.log('Connect to real bank account - integration needed');
    
    // In a real app, this would:
    // 1. Open Plaid or similar service
    // 2. Handle OAuth flow
    // 3. Connect to actual bank accounts
    // 4. Update connectedAccounts state with real data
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
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));
      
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
      alert('Failed to update password. Please try again.');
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
              <div className="inline-flex items-center gap-2 bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">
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
                         {!isEditingProfile ? (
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
                   className="flex items-center gap-1.5 bg-gradient-to-r from-purple-600 to-purple-800 text-white px-3 py-1.5 rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md text-sm"
                 >
                   <Save className="w-3.5 h-3.5" />
                   Save
                 </button>
                 <button 
                   onClick={handleProfileCancel}
                   className="flex items-center gap-1.5 bg-gradient-to-r from-gray-500 to-gray-600 text-white px-3 py-1.5 rounded-lg hover:from-gray-600 hover:to-gray-700 transition-all shadow-sm hover:shadow-md text-sm"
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
                  className="w-full text-base font-semibold text-gray-900 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              ) : (
                <div className="text-base font-semibold text-gray-900">{profileData.firstName || 'First Name'}</div>
              )}
              <div className="text-xs text-gray-500 mb-1 mt-3">Phone</div>
              {isEditingProfile ? (
                <input
                  type="text"
                  value={profileData.phone}
                  onChange={(e) => handleProfileChange('phone', e.target.value)}
                  className="w-full text-base font-semibold text-gray-900 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              ) : (
                <div className="text-base font-semibold text-gray-900">{profileData.phone}</div>
              )}
            </div>
            <div>
              <div className="text-xs text-gray-500 mb-1">Last Name</div>
              {isEditingProfile ? (
                <input
                  type="text"
                  value={profileData.lastName}
                  onChange={(e) => handleProfileChange('lastName', e.target.value)}
                  className="w-full text-base font-semibold text-gray-900 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              ) : (
                <div className="text-base font-semibold text-gray-900">{profileData.lastName || 'Last Name'}</div>
              )}
              <div className="text-xs text-gray-500 mb-1 mt-3">Location</div>
              {isEditingProfile ? (
                <input
                  type="text"
                  value={profileData.location}
                  onChange={(e) => handleProfileChange('location', e.target.value)}
                  className="w-full text-base font-semibold text-gray-900 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              ) : (
                <div className="text-base font-semibold text-gray-900">{profileData.location}</div>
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
               className="bg-gradient-to-r from-purple-600 to-purple-800 text-white px-4 py-2 rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md font-medium text-sm"
             >
               Add Account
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
                <div key={account.id} className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-xl hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-purple-800 rounded-xl flex items-center justify-center">
                      <CreditCard className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <div className="font-semibold text-gray-900 text-sm">{account.name}</div>
                      <div className="text-xs text-gray-500">{account.type} •••• {account.lastFour}</div>
                      <div className="text-xs text-gray-400">{account.institution}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-gray-900">${account.balance?.toFixed(2) || '0.00'}</div>
                    <button className="px-3 py-1.5 bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md text-sm">
                      Manage
                    </button>
                  </div>
                </div>
              ))
            )}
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

        {/* Subscription Section */}
        <div className="bg-white rounded-2xl p-6 mb-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">Subscription</h2>
            <div className="w-5 h-5 bg-gradient-to-r from-purple-600 to-purple-800 rounded flex items-center justify-center">
              <div className="w-2.5 h-2.5 bg-white rounded-sm"></div>
            </div>
          </div>
          
          <div className="bg-gray-50 rounded-xl p-4 mb-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-gray-500 mb-1">Current Plan</div>
                <div className="text-lg font-bold text-gray-900 capitalize">
                  {user?.subscriptionTier || user?.subscription_tier || 'Free'}
                </div>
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

        {/* Recent Activity Section */}
        <div className="bg-white rounded-2xl p-6 mb-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">Recent Activity</h2>
                         <button className="bg-gradient-to-r from-purple-600 to-purple-800 text-white px-4 py-2 rounded-lg hover:from-purple-700 hover:to-purple-900 transition-all shadow-sm hover:shadow-md font-medium text-sm">View All</button>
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


      </div>
    </div>
  );
}


