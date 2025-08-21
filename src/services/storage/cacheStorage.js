const CACHE_PREFIX = 'ankfin_cache:';

export function getCachedValue(key) {
	try {
		const raw = localStorage.getItem(CACHE_PREFIX + key);
		if (!raw) return null;
		const { value, expiresAt } = JSON.parse(raw);
		if (expiresAt && Date.now() > expiresAt) {
			localStorage.removeItem(CACHE_PREFIX + key);
			return null;
		}
		return value;
	} catch {
		return null;
	}
}

export function setCachedValue(key, value, ttlMs = 60_000) {
	try {
		const payload = { value, expiresAt: ttlMs ? Date.now() + ttlMs : null };
		localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(payload));
	} catch {
		/* ignore quota errors */
	}
}


