// Essen pro Tag: Summe aller Essenseinträge eines Tages gegen das Tagesbudget.
// Für die Ausgabenliste: Der Mehrbetrag wird je Tag nur einmal angezeigt.

import type { IsoDate } from './dates';

export interface FoodEntry {
	id: number;
	kind: 'food' | 'misc';
	date: IsoDate;
	amountCents: number;
}

export interface FoodDayInfo {
	totalCents: number; // Essen an diesem Tag zusammen
	planCents: number; // Tagesbudget
	overCents: number; // Mehrbetrag (nur > 0)
}

// Liefert für jeden Tag mit Überschreitung genau einen Eintrag: an der id des ersten
// Essenseintrags dieses Tages in der übergebenen Reihenfolge (also so, wie die Liste ihn zeigt).
export function foodOverspendByEntry(
	entries: FoodEntry[],
	dailyBudgetCents: number,
	overrides: Map<IsoDate, number>
): Map<number, FoodDayInfo> {
	const totals = new Map<IsoDate, number>();
	for (const e of entries) {
		if (e.kind === 'food') totals.set(e.date, (totals.get(e.date) ?? 0) + e.amountCents);
	}

	const result = new Map<number, FoodDayInfo>();
	const done = new Set<IsoDate>();
	for (const e of entries) {
		if (e.kind !== 'food' || done.has(e.date)) continue;
		done.add(e.date);
		const totalCents = totals.get(e.date) ?? 0;
		const planCents = overrides.get(e.date) ?? dailyBudgetCents;
		if (totalCents > planCents) {
			result.set(e.id, { totalCents, planCents, overCents: totalCents - planCents });
		}
	}
	return result;
}
