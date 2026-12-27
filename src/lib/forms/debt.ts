// Prüft und übersetzt das Formular für eine Schuld.
// Reine Funktion ohne Datenbank, damit sie sich gut testen lässt.

import { parseEuroToCents } from '../money';
import { isWishColor } from '../wishColors';

export type DebtKind = 'one_off' | 'installments';

export interface DebtValues {
	name: string;
	originalAmountCents: number; // ursprünglicher Betrag, positiv
	kind: DebtKind;
	color: string; // Name aus der Palette der Wünsche, z.B. "blau"
	// Ratenplan, nur bei Ratenzahlung (beim Anlegen gleich mit dabei)
	monthlyRateCents: number | null;
	firstRateDate: string | null;
}

export type DebtResult = { ok: true; value: DebtValues } | { ok: false; error: string };

const isoDate = /^\d{4}-\d{2}-\d{2}$/;

// Bei Ratenzahlung gehören Monatsrate und erste Rate immer dazu (beim Anlegen und Bearbeiten).
export function parseDebt(fields: Record<string, string | undefined>): DebtResult {
	const name = (fields.name ?? '').trim();
	if (name === '') return { ok: false, error: 'Bitte eine Bezeichnung eingeben.' };

	const cents = parseEuroToCents(fields.amount ?? '');
	if (cents === null || cents <= 0) {
		return { ok: false, error: 'Bitte einen gültigen Betrag eingeben, z.B. 1500 oder 1.500,00.' };
	}

	const kind = fields.kind;
	if (kind !== 'one_off' && kind !== 'installments') {
		return { ok: false, error: 'Bitte wählen: einmalig oder Ratenzahlung.' };
	}

	const color = fields.color ?? '';
	if (!isWishColor(color)) return { ok: false, error: 'Bitte eine Farbe wählen.' };

	let monthlyRateCents: number | null = null;
	let firstRateDate: string | null = null;
	if (kind === 'installments') {
		monthlyRateCents = parseEuroToCents(fields.rate ?? '');
		if (monthlyRateCents === null || monthlyRateCents <= 0) {
			return { ok: false, error: 'Bitte eine gültige Monatsrate eingeben, z.B. 450.' };
		}
		firstRateDate = (fields.firstRateDate ?? '').trim();
		if (!isoDate.test(firstRateDate)) {
			return { ok: false, error: 'Bitte das Datum der ersten Rate wählen.' };
		}
	}

	return {
		ok: true,
		value: { name, originalAmountCents: cents, kind, color, monthlyRateCents, firstRateDate }
	};
}
