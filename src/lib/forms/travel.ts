// Prüft und übersetzt das Formular für Reisekosten (Fahrt, Hotel).
// Reisekosten sind immer einmalig und immer eine Ausgabe, deshalb nur drei Felder.

import { parseEuroToCents } from '../money';

export interface TravelValues {
	title: string;
	amountCents: number; // immer negativ, denn es ist eine Ausgabe
	date: string;
}

export type TravelResult = { ok: true; value: TravelValues } | { ok: false; error: string };

const isoDate = /^\d{4}-\d{2}-\d{2}$/;

export function parseTravel(fields: Record<string, string | undefined>): TravelResult {
	const title = (fields.title ?? '').trim();
	if (title === '') return { ok: false, error: 'Bitte eine Bezeichnung eingeben, z.B. Bahn Prag.' };

	const cents = parseEuroToCents(fields.amount ?? '');
	if (cents === null || cents <= 0) {
		return { ok: false, error: 'Bitte einen gültigen Betrag eingeben, z.B. 89 oder 89,90.' };
	}

	const date = fields.date ?? '';
	if (!isoDate.test(date)) return { ok: false, error: 'Bitte ein Datum wählen.' };

	return { ok: true, value: { title, amountCents: -cents, date } };
}
