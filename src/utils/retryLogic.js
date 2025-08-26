export async function withRetry(asyncFn, { 
	retries = 2, 
	delayMs = 250, 
	backoffMultiplier = 2,
	shouldRetry = null,
	maxDelay = 10000 
} = {}) {
	let lastError;
	
	for (let attempt = 0; attempt <= retries; attempt += 1) {
		try {
			return await asyncFn();
		} catch (e) {
			lastError = e;
			
			// Check if we should retry this error
			if (shouldRetry && !shouldRetry(e)) {
				throw e;
			}
			
			if (attempt < retries) {
				// Calculate delay with exponential backoff
				const baseDelay = delayMs * Math.pow(backoffMultiplier, attempt);
				
				// Add jitter (±25% random variation) to prevent thundering herd
				const jitter = baseDelay * 0.25 * (Math.random() - 0.5);
				const finalDelay = Math.min(baseDelay + jitter, maxDelay);
				
				console.log(`🔄 Retry attempt ${attempt + 1}/${retries + 1}, waiting ${Math.round(finalDelay)}ms...`);
				
				await new Promise((r) => setTimeout(r, finalDelay));
			}
		}
	}
	throw lastError;
}

// Helper function to determine if an error should be retried
export function shouldRetryError(error) {
	// Don't retry on client errors (4xx) except 429 (rate limit)
	if (error?.response?.status >= 400 && error?.response?.status < 500 && error?.response?.status !== 429) {
		return false;
	}
	
	// Retry on network errors, 5xx errors, and 429 (rate limit)
	return !error?.response || 
		   error?.response?.status >= 500 || 
		   error?.response?.status === 429;
}


