// Prüft und übersetzt das Formular für einen Wunsch.
// Reine Funktion ohne Datenbank, damit sie sich gut testen lässt.

import { parseEuroToCents } from '../money';
import { isWishColor } from '../wishColors';

export interface WishValues {
	title: string;
	amountCents: number; // Preis, positiv
	color: string; // Name aus der Palette, z.B. "orange"
	urgency: number; // 1 bis 3, 3 = dringend
}
// Kein Datum: Eingeplant wird nur durch Ziehen in den Kalender.

export type WishResult = { ok: true; value: WishValues } | { ok: false; error: string };

export function parseWish(fields: Record<string, string | undefined>): WishResult {
	const title = (fields.title ?? '').trim();
	if (title === '') return { ok: false, error: 'Bitte eine Bezeichnung eingeben.' };

	const cents = parseEuroToCents(fields.amount ?? '');
	if (cents === null || cents <= 0) {
		return { ok: false, error: 'Bitte einen gültigen Betrag eingeben, z.B. 49 oder 49,90.' };
	}

	// Ein Farbfeld liefert beides auf einmal: "orange-3" = Farbe orange, Dringlichkeit 3
	const [color, rawUrgency] = (fields.swatch ?? '').split('-');
	const urgency = Number(rawUrgency);
	if (!isWishColor(color ?? '') || ![1, 2, 3].includes(urgency)) {
		return { ok: false, error: 'Bitte eine Farbe wählen.' };
	}

	return { ok: true, value: { title, amountCents: cents, color, urgency } };
}
