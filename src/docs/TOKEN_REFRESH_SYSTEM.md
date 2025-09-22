# Automatic Token Refresh System

## Overview

This system implements automatic token refresh to prevent users from being logged out when their access tokens expire. The system proactively refreshes tokens 3 minutes before they expire, ensuring seamless user experience.

## Key Components

### 1. TokenRefreshService (`src/services/auth/tokenRefreshService.js`)

**Purpose**: Core service that manages automatic token refresh with timers and subscribers.

**Key Features**:
- Automatic token refresh 3 minutes before expiration
- JWT token parsing to determine exact expiration times
- Subscriber pattern to notify components of token updates
- Fallback mechanisms for unparseable tokens
- Proper error handling and logout on refresh failure

**Key Methods**:
- `startAutomaticRefresh()`: Starts the refresh timer based on token expiration
- `performTokenRefresh()`: Executes the actual token refresh
- `subscribe(callback)`: Allows components to listen for token updates
- `resetTimer()`: Restarts the refresh timer (call after login)
- `refreshNow()`: Manually trigger token refresh

### 2. Enhanced AuthContext (`src/services/auth/AuthContext.jsx`)

**Changes Made**:
- Added `TOKEN_REFRESHED` action to update tokens in state
- Integrated with TokenRefreshService via subscription
- Automatically stops refresh service on logout
- Uses enhanced token clearing functions

**New Features**:
- Listens for automatic token refresh events
- Updates user state when tokens are refreshed
- Handles refresh service logout events

### 3. Enhanced Token Storage (`src/services/storage/tokenStorage.js`)

**New Functions Added**:
- `isTokenValid(token)`: Checks if token exists and is not expired
- `getTokenExpiration(token)`: Gets token expiration timestamp
- `clearAllTokens()`: Clears all authentication tokens including legacy ones

### 4. Enhanced API Client (`src/services/api/apiClient.js`)

**Improvements**:
- Better handling of different refresh response structures
- More robust token extraction from refresh responses
- Uses `clearAllTokens()` for cleanup on refresh failure

### 5. Enhanced Login Form (`src/components/forms/LoginForm.jsx`)

**Changes**:
- Calls `tokenRefreshService.resetTimer()` after successful login
- Ensures automatic refresh starts immediately after login

### 6. Token Refresh Test Component (`src/components/TokenRefreshTest.jsx`)

**Purpose**: Testing and monitoring component for token refresh functionality.

**Features**:
- Real-time token status display
- Manual refresh testing
- Timer reset functionality
- Visual indicators for token validity and expiration

## How It Works

### 1. Login Process
```
User logs in → Tokens stored → TokenRefreshService.resetTimer() called → 
Automatic refresh scheduled based on token expiration
```

### 2. Automatic Refresh Process
```
Timer expires (3 min before token expiration) → 
TokenRefreshService.performTokenRefresh() → 
Call /auth/refresh endpoint → 
Update stored tokens → 
Notify AuthContext via subscription → 
Schedule next refresh
```

### 3. Refresh Failure Handling
```
Refresh API call fails → 
Clear all tokens → 
Notify AuthContext of logout → 
Redirect to login page
```

## Configuration

### Timing Constants (in `tokenRefreshService.js`)
- `REFRESH_BUFFER_MS`: 3 minutes (180,000ms) - Time before expiration to refresh
- `TOKEN_LIFETIME_MS`: 15 minutes (900,000ms) - Default token lifetime for fallback

### Token Expiration Logic
1. **Primary**: Parse JWT token to get exact expiration time
2. **Fallback**: Use default 15-minute lifetime if parsing fails
3. **Minimum**: Always wait at least 1 second before refresh

## Integration Guide

### For New Components
```javascript
import { useAuth } from '../services/auth/AuthContext';

function MyComponent() {
  const { user, token, isAuthenticated } = useAuth();
  
  // The token will be automatically refreshed
  // No additional code needed for token management
}
```

### For API Services
```javascript
import apiClient from '../services/api/apiClient';

// Just use apiClient normally - token refresh is handled automatically
const response = await apiClient.get('/api/endpoint');
```

### Manual Token Refresh (if needed)
```javascript
import tokenRefreshService from '../services/auth/tokenRefreshService';

// Manually trigger refresh
const result = await tokenRefreshService.refreshNow();

// Reset the automatic timer
tokenRefreshService.resetTimer();
```

## Testing

### Using the Test Component
1. Add `<TokenRefreshTest />` to any authenticated page
2. Monitor token expiration countdown
3. Test manual refresh functionality
4. Verify automatic refresh works (wait for timer)

### Manual Testing Steps
1. Log in to the application
2. Wait for tokens to approach expiration (or modify timer for faster testing)
3. Verify tokens are refreshed automatically
4. Confirm user stays logged in without interruption
5. Test refresh failure by invalidating refresh token

## Error Handling

### Network Errors
- Retry logic in API client handles temporary network issues
- Refresh service has built-in error handling

### Token Validation Errors
- Invalid tokens are detected and cleared
- User is redirected to login page
- All authentication state is reset

### Refresh Token Expiration
- When refresh token expires, automatic logout occurs
- User is redirected to login page
- Clear error messaging in console logs

## Debugging

### Console Logs
The system provides detailed console logging with prefixes:
- `🔄` - Token refresh operations
- `⏰` - Timer operations
- `✅` - Successful operations
- `❌` - Errors and failures
- `🔍` - Debug information

### Common Issues
1. **Tokens not refreshing**: Check if refresh token is valid
2. **Multiple refresh calls**: Service prevents concurrent refreshes
3. **Timer not starting**: Ensure `resetTimer()` is called after login
4. **Logout loops**: Check refresh endpoint response format

## Security Considerations

### Token Storage
- Access tokens stored in localStorage
- Refresh tokens stored in localStorage
- Tokens cleared on logout and errors

### Refresh Endpoint Security
- Refresh tokens should be long-lived but not permanent
- Server should validate refresh tokens properly
- Failed refresh attempts should invalidate refresh tokens

### Error Handling
- No sensitive information logged
- Graceful degradation on errors
- Automatic cleanup on security issues

## Future Enhancements

### Possible Improvements
1. **Secure Storage**: Consider using httpOnly cookies for refresh tokens
2. **Token Rotation**: Implement refresh token rotation
3. **Background Refresh**: Use Web Workers for background token refresh
4. **Retry Logic**: Add exponential backoff for failed refresh attempts
5. **Token Prefetch**: Refresh tokens even earlier for better UX

### Monitoring
1. **Analytics**: Track refresh success/failure rates
2. **Performance**: Monitor refresh timing and impact
3. **User Experience**: Track session duration improvements
