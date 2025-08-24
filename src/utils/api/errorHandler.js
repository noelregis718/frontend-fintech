export class ApiError extends Error {
	constructor(message, status, code, details) {
		super(message);
		this.name = 'ApiError';
		this.status = status;
		this.code = code;
		this.details = details;
		this.isRateLimit = status === 429;
	}
}

export const handleApiError = (error) => {
	// Handle network errors
	if (!error.response) {
		return new ApiError(
			'Network error. Please check your connection and try again.',
			0,
			'NETWORK_ERROR',
			{ originalError: error }
		);
	}

	// Handle specific HTTP status codes
	if (error.response) {
		const { status, data } = error.response;
		
		switch (status) {
			case 400:
				return new ApiError(
					data?.message || 'Bad request. Please check your input and try again.',
					status,
					data?.code || 'BAD_REQUEST',
					data?.details
				);
			case 401:
				return new ApiError(
					data?.message || 'Authentication failed. Please sign in again.',
					status,
					data?.code || 'UNAUTHORIZED',
					data?.details
				);
			case 403:
				return new ApiError(
					data?.message || 'Access denied. You don\'t have permission to perform this action.',
					status,
					data?.code || 'FORBIDDEN',
					data?.details
				);
			case 404:
				return new ApiError(
					data?.message || 'Resource not found.',
					status,
					data?.code || 'NOT_FOUND',
					data?.details
				);
			case 429:
				const retryAfter = error.response.headers?.['retry-after'];
				const message = retryAfter 
					? `Rate limit exceeded. Please try again in ${retryAfter} seconds.`
					: 'Rate limit exceeded. Please wait a moment and try again.';
				return new ApiError(
					message,
					status,
					data?.code || 'RATE_LIMIT',
					{ 
						...data?.details,
						retryAfter: retryAfter ? parseInt(retryAfter) : null
					}
				);
			case 500:
				return new ApiError(
					data?.message || 'Server error. Please try again later.',
					status,
					data?.code || 'SERVER_ERROR',
					data?.details
				);
			case 503:
				return new ApiError(
					data?.message || 'Service temporarily unavailable. Please try again later.',
					status,
					data?.code || 'SERVICE_UNAVAILABLE',
					data?.details
				);
			default:
				return new ApiError(
					data?.message || `Request failed with status ${status}`,
					status,
					data?.code || 'HTTP_ERROR',
					data?.details
				);
		}
	}

	return new ApiError(
		error.message || 'An unexpected error occurred',
		0,
		'UNKNOWN_ERROR',
		{ originalError: error }
	);
};


