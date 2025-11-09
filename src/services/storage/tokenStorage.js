const TOKEN_KEY = 'ankfin_token';
const REFRESH_TOKEN_KEY = 'ankfin_refresh_token';
const SESSION_REFRESH_TOKEN_KEY = 'ankfin_refresh_session_token';
let inMemoryRefreshToken = null;

export function getToken() {
	// Try multiple storage locations for token
	const token = localStorage.getItem(TOKEN_KEY) || 
	              sessionStorage.getItem(TOKEN_KEY) ||
	              localStorage.getItem('token') ||
	              sessionStorage.getItem('token') ||
	              localStorage.getItem('authToken') ||
	              sessionStorage.getItem('authToken');
	
	// Only log when token is missing to reduce console spam
	if (!token) {
		console.log('🔍 Token retrieval attempt:', {
			ankfin_token_localStorage: localStorage.getItem(TOKEN_KEY) ? 'Found' : 'Not found',
			ankfin_token_sessionStorage: sessionStorage.getItem(TOKEN_KEY) ? 'Found' : 'Not found',
			token_localStorage: localStorage.getItem('token') ? 'Found' : 'Not found',
			token_sessionStorage: sessionStorage.getItem('token') ? 'Found' : 'Not found',
			authToken_localStorage: localStorage.getItem('authToken') ? 'Found' : 'Not found',
			authToken_sessionStorage: sessionStorage.getItem('authToken') ? 'Found' : 'Not found',
			finalToken: 'Not found'
		});
	}
	
	return token;
}

export function setToken(token) {
	console.log('💾 Storing access token:', {
		token: token ? `${token.substring(0, 20)}...` : 'null',
		length: token?.length || 0,
		key: TOKEN_KEY
	});
	localStorage.setItem(TOKEN_KEY, token);
	console.log('✅ Access token stored successfully');
}

export function removeToken() {
	localStorage.removeItem(TOKEN_KEY);
}

export function getRefreshToken() {
	if (inMemoryRefreshToken) {
		return inMemoryRefreshToken;
	}

	const sessionToken = sessionStorage.getItem(SESSION_REFRESH_TOKEN_KEY);
	if (sessionToken) {
		inMemoryRefreshToken = sessionToken;
		return inMemoryRefreshToken;
	}

	const legacyToken = localStorage.getItem(REFRESH_TOKEN_KEY);
	if (legacyToken) {
		console.warn('⚠️ Legacy refresh token detected in localStorage. Migrating to in-memory storage and clearing persistent copy.');
		localStorage.removeItem(REFRESH_TOKEN_KEY);
		sessionStorage.setItem(SESSION_REFRESH_TOKEN_KEY, legacyToken);
		inMemoryRefreshToken = legacyToken;
		return inMemoryRefreshToken;
	}

	console.log('🔍 No refresh token found in memory or sessionStorage (cookie-based flow may be in use).');
	return null;
}

export function setRefreshToken(token) {
	if (!token) {
		console.warn('⚠️ Attempted to store null/undefined refresh token. Clearing in-memory copy.');
		inMemoryRefreshToken = null;
		sessionStorage.removeItem(SESSION_REFRESH_TOKEN_KEY);
		return;
	}

	inMemoryRefreshToken = token;
	sessionStorage.setItem(SESSION_REFRESH_TOKEN_KEY, token);
	console.log('💾 Refresh token stored in memory and sessionStorage (cleared on tab close).');
}

export function removeRefreshToken() {
	inMemoryRefreshToken = null;
	localStorage.removeItem(REFRESH_TOKEN_KEY);
	sessionStorage.removeItem(SESSION_REFRESH_TOKEN_KEY);
}

/**
 * Check if a token exists and is not expired
 * @param {string} token - JWT token to check
 * @returns {boolean} True if token exists and is valid
 */
export function isTokenValid(token) {
	if (!token) return false;
	
	try {
		const base64Url = token.split('.')[1];
		if (!base64Url) return false;
		
		const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
		const jsonPayload = decodeURIComponent(
			atob(base64)
				.split('')
				.map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
				.join('')
		);
		
		const payload = JSON.parse(jsonPayload);
		const now = Math.floor(Date.now() / 1000);
		
		return payload.exp && payload.exp > now;
	} catch (error) {
		console.error('❌ Error validating token:', error);
		return false;
	}
}

/**
 * Get token expiration time in milliseconds
 * @param {string} token - JWT token
 * @returns {number|null} Expiration timestamp in milliseconds
 */
export function getTokenExpiration(token) {
	if (!token) return null;
	
	try {
		const base64Url = token.split('.')[1];
		if (!base64Url) return null;
		
		const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
		const jsonPayload = decodeURIComponent(
			atob(base64)
				.split('')
				.map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
				.join('')
		);
		
		const payload = JSON.parse(jsonPayload);
		return payload.exp ? payload.exp * 1000 : null;
	} catch (error) {
		console.error('❌ Error parsing token expiration:', error);
		return null;
	}
}

/**
 * Clear all authentication tokens
 */
export function clearAllTokens() {
	removeToken();
	removeRefreshToken();
	
	// Also clear any legacy token storage
	localStorage.removeItem('token');
	sessionStorage.removeItem('token');
	localStorage.removeItem('authToken');
	sessionStorage.removeItem('authToken');
	localStorage.removeItem(REFRESH_TOKEN_KEY);
	sessionStorage.removeItem(SESSION_REFRESH_TOKEN_KEY);
	
	console.log('🧹 All authentication tokens cleared');
}


