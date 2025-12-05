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

export function formatDateShort(dateLike) {
	const d = new Date(dateLike);
	if (isNaN(d.getTime())) return '';
	const month = d.getMonth() + 1; // getMonth() returns 0-11
	const day = d.getDate();
	const year = d.getFullYear().toString().slice(-2); // Get last 2 digits of year
	return `${month}/${day}/${year}`;
}


