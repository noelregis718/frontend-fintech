export function formatDateISO(dateLike) {
	const d = new Date(dateLike);
	if (isNaN(d.getTime())) return '';
	return d.toISOString().slice(0, 10);
}

export function formatDateReadable(dateLike, { locale = 'en-US', options } = {}) {
	const d = new Date(dateLike);
	if (isNaN(d.getTime())) return '';
	return d.toLocaleDateString(locale, options || { month: 'short', day: 'numeric', year: 'numeric' });
}


