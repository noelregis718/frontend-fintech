const USER_STORAGE_KEY = 'ankfin_user_profile';

export function getStoredUser() {
	try {
		const stored =
			sessionStorage.getItem(USER_STORAGE_KEY) ||
			localStorage.getItem(USER_STORAGE_KEY);

		if (!stored) {
			return null;
		}

		const parsed = JSON.parse(stored);
		if (parsed && typeof parsed === 'object') {
			return parsed;
		}

		return null;
	} catch (error) {
		console.warn('⚠️ Failed to parse stored user profile:', error);
		return null;
	}
}

export function setStoredUser(user) {
	if (!user || typeof user !== 'object') {
		console.warn('⚠️ Attempted to store invalid user profile:', user);
		return;
	}

	try {
		const serialized = JSON.stringify(user);
		sessionStorage.setItem(USER_STORAGE_KEY, serialized);
		localStorage.setItem(USER_STORAGE_KEY, serialized);
		console.log('💾 Stored user profile for persistence.');
	} catch (error) {
		console.warn('⚠️ Failed to store user profile:', error);
	}
}

export function clearStoredUser() {
	sessionStorage.removeItem(USER_STORAGE_KEY);
	localStorage.removeItem(USER_STORAGE_KEY);
	console.log('🧹 Cleared stored user profile.');
}


