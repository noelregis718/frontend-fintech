export function formatCurrency(amount, { currency = 'USD', locale = 'en-US' } = {}) {
	const value = Number(amount || 0);
	return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(value);
}


