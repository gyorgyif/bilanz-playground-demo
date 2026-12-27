// Prüft und übersetzt das Formular für Fixposten.
// Reine Funktion ohne Datenbank, damit sie sich gut testen lässt.

import { parseEuroToCents } from '../money';

export type Repeat = 'once' | 'monthly' | 'biweekly';

export interface FixedItemValues {
	title: string;
	amountCents: number; // negativ = Ausgabe, positiv = Einnahme
	repeat: Repeat;
	date: string; // bei Wiederholung: erster Termin
	endDate: string | null; // nur bei Wiederholung, sonst null
	category: string | null;
}

export type ParseResult = { ok: true; value: FixedItemValues } | { ok: false; error: string };

const isoDate = /^\d{4}-\d{2}-\d{2}$/;

export function parseFixedItem(fields: Record<string, string | undefined>): ParseResult {
	const title = (fields.title ?? '').trim();
	if (title === '') return { ok: false, error: 'Bitte eine Bezeichnung eingeben.' };

	const cents = parseEuroToCents(fields.amount ?? '');
	if (cents === null || cents === 0) {
		return { ok: false, error: 'Bitte einen gültigen Betrag eingeben, z.B. 900 oder 12,50.' };
	}

	const direction = fields.direction;
	if (direction !== 'expense' && direction !== 'income') {
		return { ok: false, error: 'Bitte Ausgabe oder Einnahme wählen.' };
	}

	const repeat = fields.repeat;
	if (repeat !== 'once' && repeat !== 'monthly' && repeat !== 'biweekly') {
		return { ok: false, error: 'Bitte einmalig, monatlich oder alle 2 Wochen wählen.' };
	}

	const date = fields.date ?? '';
	if (!isoDate.test(date)) return { ok: false, error: 'Bitte ein Datum wählen.' };

	let endDate: string | null = null;
	const rawEnd = (fields.endDate ?? '').trim();
	if (repeat !== 'once' && rawEnd !== '') {
		if (!isoDate.test(rawEnd)) return { ok: false, error: 'Das Enddatum ist ungültig.' };
		if (rawEnd < date) return { ok: false, error: 'Das Enddatum liegt vor dem ersten Termin.' };
		endDate = rawEnd;
	}

	const category = (fields.category ?? '').trim();

	return {
		ok: true,
		value: {
			title,
			amountCents: direction === 'expense' ? -cents : cents,
			repeat,
			date,
			endDate,
			category: category === '' ? null : category
		}
	};
}
