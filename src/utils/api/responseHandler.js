export function unwrapApiResponse(response) {
	// Prefer { success, data } envelope
	if (response && typeof response === 'object' && 'data' in response) {
		const d = response.data;
		if (d && typeof d === 'object' && 'data' in d) return d.data;
		return d;
	}
	return response;
}


