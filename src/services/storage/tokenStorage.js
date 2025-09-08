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


