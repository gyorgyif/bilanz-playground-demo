// Prüft die vorläufigen Verschiebungen, die beim Speichern aus dem Browser kommen.
// Format: JSON-Objekt { "7": "2026-11-09", "12": null } (Wunsch-id → Datum oder null).
// Nie dem Browser blind vertrauen: Alles, was nicht passt, wird abgelehnt.

const isoDate = /^\d{4}-\d{2}-\d{2}$/;

export type WishDateChange = { id: number; date: string | null };

export function parseWishDates(raw: string | undefined): WishDateChange[] | null {
	let data: unknown;
	try {
		data = JSON.parse(raw ?? '');
	} catch {
		return null;
	}
	if (typeof data !== 'object' || data === null || Array.isArray(data)) return null;

	const changes: WishDateChange[] = [];
	for (const [key, value] of Object.entries(data)) {
		const id = Number(key);
		if (!Number.isInteger(id) || id <= 0) return null;
		if (value !== null && (typeof value !== 'string' || !isoDate.test(value))) return null;
		changes.push({ id, date: value });
	}
	return changes;
}
