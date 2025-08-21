export class ApiError extends Error {
	constructor(message, status, code, details = {}) {
		super(message);
		this.name = 'ApiError';
		this.status = status;
		this.code = code;
		this.details = details;
	}
}

export const handleApiError = (error) => {
	if (error.response) {
		const { status, data } = error.response;
		return new ApiError(data?.message || 'Request failed', status, data?.code, data?.details);
	}
	if (error.request) {
		return new ApiError('Network error', 0, 'NETWORK_ERROR');
	}
	return new ApiError(error.message || 'Unknown error', 0, 'UNKNOWN_ERROR');
};


