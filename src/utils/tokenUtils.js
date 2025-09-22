/**
 * Utility functions for token extraction and management
 */

/**
 * Extract tokens from API response with comprehensive fallback support
 * @param {Object} response - API response object
 * @returns {Object} - { accessToken, refreshToken, user }
 */
export function extractTokensFromResponse(response) {
  console.log('🔍 Extracting tokens from response:', response);
  
  // Handle different response structures
  const root = response?.data?.data || response?.data || response || {};
  const tokensNode = root.tokens || root.token || {};
  
  console.log('🔍 Response structure analysis:', {
    hasRoot: !!root,
    hasTokensNode: !!tokensNode,
    rootKeys: Object.keys(root),
    tokensNodeKeys: Object.keys(tokensNode),
    rootTokens: root.tokens,
    rootToken: root.token
  });
  
  // Extract access token with multiple fallback paths
  const accessToken = 
    root.access_token ||
    root.token ||
    tokensNode.access_token ||
    tokensNode.token ||
    null;
  
  // Extract refresh token with multiple fallback paths
  const refreshToken = 
    root.refresh_token ||
    root.refreshToken ||
    tokensNode.refresh_token ||
    tokensNode.refreshToken ||
    null;
  
  // Extract user data
  const user = root.user || root;
  
  const result = {
    accessToken,
    refreshToken,
    user,
    hasAccessToken: !!accessToken,
    hasRefreshToken: !!refreshToken,
    hasUser: !!user
  };
  
  console.log('✅ Token extraction result:', {
    hasAccessToken: result.hasAccessToken,
    hasRefreshToken: result.hasRefreshToken,
    hasUser: result.hasUser,
    accessTokenLength: accessToken?.length || 0,
    refreshTokenLength: refreshToken?.length || 0,
    accessTokenPreview: accessToken ? `${accessToken.substring(0, 20)}...` : 'null',
    refreshTokenPreview: refreshToken ? `${refreshToken.substring(0, 20)}...` : 'null'
  });
  
  return result;
}

/**
 * Validate token format (basic JWT validation)
 * @param {string} token - Token to validate
 * @returns {boolean} - True if token appears to be valid
 */
export function isValidTokenFormat(token) {
  if (!token || typeof token !== 'string') return false;
  
  // Basic JWT format check (3 parts separated by dots)
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  
  // Check if parts are base64-like
  try {
    parts.forEach(part => {
      if (!part) throw new Error('Empty part');
      // Basic base64 character check
      if (!/^[A-Za-z0-9_-]+$/.test(part)) throw new Error('Invalid characters');
    });
    return true;
  } catch (error) {
    console.warn('⚠️ Token format validation failed:', error.message);
    return false;
  }
}

/**
 * Parse JWT token payload (without verification)
 * @param {string} token - JWT token
 * @returns {Object|null} - Parsed payload or null if invalid
 */
export function parseTokenPayload(token) {
  if (!isValidTokenFormat(token)) return null;
  
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    
    return JSON.parse(jsonPayload);
  } catch (error) {
    console.error('❌ Error parsing token payload:', error);
    return null;
  }
}

/**
 * Check if token is expired
 * @param {string} token - JWT token
 * @returns {boolean} - True if token is expired
 */
export function isTokenExpired(token) {
  const payload = parseTokenPayload(token);
  if (!payload || !payload.exp) return true;
  
  const now = Math.floor(Date.now() / 1000);
  return payload.exp < now;
}

/**
 * Get token expiration time
 * @param {string} token - JWT token
 * @returns {Date|null} - Expiration date or null if invalid
 */
export function getTokenExpiration(token) {
  const payload = parseTokenPayload(token);
  if (!payload || !payload.exp) return null;
  
  return new Date(payload.exp * 1000);
}

/**
 * Get time until token expires in minutes
 * @param {string} token - JWT token
 * @returns {number|null} - Minutes until expiration or null if invalid
 */
export function getMinutesUntilExpiration(token) {
  const expiration = getTokenExpiration(token);
  if (!expiration) return null;
  
  const now = new Date();
  const diffMs = expiration.getTime() - now.getTime();
  return Math.round(diffMs / (1000 * 60));
}
