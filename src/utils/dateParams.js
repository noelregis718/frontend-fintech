// Shared helpers for building API query params with consistent date semantics.
// We intentionally format Date objects using the *local* calendar date (YYYY-MM-DD)
// to avoid off-by-one day issues when users select dates in their local timezone.

function pad2(value) {
	return String(value).padStart(2, '0');
}

export function toLocalYMD(value) {
	if (!value) return undefined;
	const date = value instanceof Date ? value : new Date(value);
	if (Number.isNaN(date.getTime())) return undefined;
	return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function normalizeDateParam(value) {
	if (!value) return undefined;
	if (value instanceof Date) return toLocalYMD(value);
	if (typeof value === 'string') {
		// Keep date-only values as-is.
		if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
		// ISO/date-time strings: keep as-is (backend can parse), but only if valid.
		const d = new Date(value);
		if (Number.isNaN(d.getTime())) return undefined;
		return value;
	}
	return undefined;
}
