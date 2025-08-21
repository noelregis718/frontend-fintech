export async function withRetry(asyncFn, { retries = 2, delayMs = 250 } = {}) {
	let lastError;
	for (let attempt = 0; attempt <= retries; attempt += 1) {
		try {
			return await asyncFn();
		} catch (e) {
			lastError = e;
			if (attempt < retries) {
				await new Promise((r) => setTimeout(r, delayMs));
			}
		}
	}
	throw lastError;
}


