import React from 'react';
import { User as UserIcon, Camera } from 'lucide-react';

const UserPageHeader = ({
    profileData,
    avatarImage,
    profileImage,
    handleCameraClick,
    handleRemoveImage
}) => {
    return (
        <div className="mb-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="relative">
                        {(avatarImage || profileImage) ? (
                            <div className="w-16 h-16 bg-gradient-to-r from-purple-600 to-purple-800 rounded-full flex items-center justify-center overflow-hidden ring-2 ring-white shadow-lg cursor-pointer" onClick={handleCameraClick}>
                                <img
                                    src={avatarImage || profileImage}
                                    alt="User Avatar"
                                    className="w-full h-full object-cover rounded-full"
                                    style={{ imageRendering: 'high-quality' }}
                                    onError={(e) => {
                                        console.warn('⚠️ Profile image failed to load');
                                        e.target.src = ''; // Fallback manually if needed or handle in parent
                                    }}
                                />
                            </div>
                        ) : (
                            <div className="w-16 h-16 bg-gradient-to-r from-purple-600 to-purple-800 rounded-full flex items-center justify-center cursor-pointer" onClick={handleCameraClick}>
                                <UserIcon className="w-8 h-8 text-white" />
                            </div>
                        )}

                        <button
                            onClick={handleCameraClick}
                            className="absolute -bottom-1 -right-1 w-6 h-6 bg-gradient-to-r from-purple-600 to-purple-800 rounded-lg border border-purple-200 flex items-center justify-center shadow-sm hover:shadow-md transition-all hover:from-purple-700 hover:to-purple-900 hover:scale-105"
                            title={(avatarImage || profileImage) ? "Replace profile picture" : "Upload profile picture"}
                        >
                            <Camera className="w-3 h-3 text-white" />
                        </button>

                        {(avatarImage || profileImage) && (
                            <button
                                onClick={handleRemoveImage}
                                className="absolute -top-1 -right-1 w-5 h-5 bg-gradient-to-r from-red-500 to-red-600 rounded-full flex items-center justify-center shadow-sm hover:shadow-md transition-all hover:from-red-600 hover:to-red-700 hover:scale-105"
                                title="Remove profile picture"
                            >
                                <span className="text-white text-xs font-bold">×</span>
                            </button>
                        )}
                    </div>

                    <div>
                        <h1 className="text-[17.5px] font-bold text-gray-900">
                            {profileData.firstName || profileData.lastName
                                ? `${profileData.firstName || ''} ${profileData.lastName || ''}`.trim()
                                : 'User Profile'
                            }
                        </h1>
                        <p className="text-[13.5px] font-medium text-gray-600">Profile, subscription, and account settings</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default UserPageHeader;
