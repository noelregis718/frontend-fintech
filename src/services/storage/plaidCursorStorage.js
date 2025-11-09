const STORAGE_KEY = 'ankfin_plaid_cursors';

function readAllCursors() {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return {};
		const parsed = JSON.parse(raw);
		return typeof parsed === 'object' && parsed ? parsed : {};
	} catch (error) {
		console.warn('⚠️ Failed to read Plaid cursor storage:', error);
		return {};
	}
}

function writeAllCursors(cursors) {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(cursors));
	} catch (error) {
		console.warn('⚠️ Failed to persist Plaid cursor storage:', error);
	}
}

export function getCursor(itemId) {
	if (!itemId) return null;
	const cursors = readAllCursors();
	return cursors[itemId] || null;
}

export function setCursor(itemId, cursor) {
	if (!itemId || !cursor) return;
	const cursors = readAllCursors();
	cursors[itemId] = cursor;
	writeAllCursors(cursors);
	console.log(`💾 Stored Plaid cursor for item ${itemId}`);
}

export function clearCursor(itemId) {
	if (!itemId) return;
	const cursors = readAllCursors();
	if (cursors[itemId]) {
		delete cursors[itemId];
		writeAllCursors(cursors);
		console.log(`🧹 Cleared Plaid cursor for item ${itemId}`);
	}
}

export function clearAllCursors() {
	try {
		localStorage.removeItem(STORAGE_KEY);
		console.log('🧹 Cleared all Plaid cursors');
	} catch (error) {
		console.warn('⚠️ Failed to clear Plaid cursor storage:', error);
	}
}


