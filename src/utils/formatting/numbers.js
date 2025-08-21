export function formatNumber(value, { decimals = 0, locale = 'en-US' } = {}) {
	const num = Number(value || 0);
	return new Intl.NumberFormat(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(num);
}


