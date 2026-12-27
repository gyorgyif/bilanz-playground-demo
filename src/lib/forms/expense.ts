// Prüft und übersetzt das Formular für echte Ausgaben.
// Drei Arten: Essen, Sonstiges nötig, Sonstiges vermeidbar (entschieden 7.11.).
// Reine Funktion ohne Datenbank, damit sie sich gut testen lässt.
//
// In der Datenbank gibt es weiterhin nur "food" und "misc" plus avoidable_cents:
// "Sonstiges vermeidbar" wird als misc gespeichert, bei dem der ganze Betrag vermeidbar ist.
// So bleibt die Rechnung unverändert. (Ein Umbau der Datenbank steht auf der Aufräumliste.)

import { parseEuroToCents } from '../money';

export type ExpenseCategory = 'food' | 'misc_needed' | 'misc_avoidable';

export const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
	food: 'Essen',
	misc_needed: 'Sonstiges nötig',
	misc_avoidable: 'Sonstiges vermeidbar'
};

export interface ExpenseValues {
	kind: 'food' | 'misc';
	date: string;
	amountCents: number; // positiv
	avoidableCents: number; // bei "Sonstiges vermeidbar" der ganze Betrag, sonst 0
	note: string | null;
}

export type ExpenseParseResult = { ok: true; value: ExpenseValues } | { ok: false; error: string };

const isoDate = /^\d{4}-\d{2}-\d{2}$/;

export function parseExpense(fields: Record<string, string | undefined>): ExpenseParseResult {
	const category = fields.kind;
	if (category !== 'food' && category !== 'misc_needed' && category !== 'misc_avoidable') {
		return { ok: false, error: 'Bitte die Art wählen.' };
	}

	const date = fields.date ?? '';
	if (!isoDate.test(date)) return { ok: false, error: 'Bitte ein Datum wählen.' };

	const amountCents = parseEuroToCents(fields.amount ?? '');
	if (amountCents === null || amountCents === 0) {
		return { ok: false, error: 'Bitte einen gültigen Betrag eingeben, z.B. 17 oder 4,99.' };
	}

	const note = (fields.note ?? '').trim();

	return {
		ok: true,
		value: {
			kind: category === 'food' ? 'food' : 'misc',
			date,
			amountCents,
			avoidableCents: category === 'misc_avoidable' ? amountCents : 0,
			note: note === '' ? null : note
		}
	};
}

// Umgekehrt: welche Art ein gespeicherter Eintrag hat.
// null = Altdaten, die nur teilweise vermeidbar sind und in keine der drei Arten passen.
export function categoryOf(item: {
	kind: 'food' | 'misc';
	amountCents: number;
	avoidableCents: number;
}): ExpenseCategory | null {
	if (item.avoidableCents === 0) return item.kind === 'food' ? 'food' : 'misc_needed';
	if (item.kind === 'misc' && item.avoidableCents === item.amountCents) return 'misc_avoidable';
	return null;
}
