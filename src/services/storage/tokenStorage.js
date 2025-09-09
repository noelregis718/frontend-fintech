const TOKEN_KEY = 'ankfin_token';
const REFRESH_TOKEN_KEY = 'ankfin_refresh_token';

export function getToken() {
	// Try multiple storage locations for token
	const token = localStorage.getItem(TOKEN_KEY) || 
	              sessionStorage.getItem(TOKEN_KEY) ||
	              localStorage.getItem('token') ||
	              sessionStorage.getItem('token') ||
	              localStorage.getItem('authToken') ||
	              sessionStorage.getItem('authToken');
	
	console.log('🔍 Token retrieval attempt:', {
		ankfin_token_localStorage: localStorage.getItem(TOKEN_KEY) ? 'Found' : 'Not found',
		ankfin_token_sessionStorage: sessionStorage.getItem(TOKEN_KEY) ? 'Found' : 'Not found',
		token_localStorage: localStorage.getItem('token') ? 'Found' : 'Not found',
		token_sessionStorage: sessionStorage.getItem('token') ? 'Found' : 'Not found',
		authToken_localStorage: localStorage.getItem('authToken') ? 'Found' : 'Not found',
		authToken_sessionStorage: sessionStorage.getItem('authToken') ? 'Found' : 'Not found',
		finalToken: token ? 'Found' : 'Not found'
	});
	
	return token;
}

export function setToken(token) {
	localStorage.setItem(TOKEN_KEY, token);
}

export function removeToken() {
	localStorage.removeItem(TOKEN_KEY);
}

export function getRefreshToken() {
	return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setRefreshToken(token) {
	localStorage.setItem(REFRESH_TOKEN_KEY, token);
}

export function removeRefreshToken() {
	localStorage.removeItem(REFRESH_TOKEN_KEY);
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
	
	console.log('🧹 All authentication tokens cleared');
}


