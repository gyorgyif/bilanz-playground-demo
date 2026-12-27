// Wiederkehrende Posten: berechnet, an welchen Tagen ein Posten fällig ist.

import { addDays, daysInMonth, type IsoDate } from './dates';

export type Frequency = 'monthly' | 'biweekly';

export interface RecurrenceRule {
	frequency: Frequency;
	startDate: IsoDate; // erster Termin
	endDate: IsoDate | null; // letzter möglicher Termin (einschließlich), null = unbegrenzt
}

// Alle Termine einer Regel im Zeitraum von from bis to (jeweils einschließlich).
// Monatlich: immer am Tag des ersten Termins. Gibt es den Tag im Monat nicht
// (z.B. der 31. im April), fällt der Termin auf den letzten Tag des Monats.
// Zweiwöchentlich: alle 14 Tage ab dem ersten Termin.
export function occurrences(rule: RecurrenceRule, from: IsoDate, to: IsoDate): IsoDate[] {
	const last = rule.endDate !== null && rule.endDate < to ? rule.endDate : to;
	const result: IsoDate[] = [];

	if (rule.frequency === 'biweekly') {
		for (let d = rule.startDate; d <= last; d = addDays(d, 14)) {
			if (d >= from) result.push(d);
		}
		return result;
	}

	for (let i = 0; ; i++) {
		const d = nthMonthlyDate(rule.startDate, i);
		if (d > last) break;
		if (d >= from) result.push(d);
	}
	return result;
}

// Der i-te monatliche Termin ab startDate (i = 0 ist startDate selbst).
// Gibt es den Tag im Monat nicht, fällt der Termin auf den letzten Tag des Monats.
export function nthMonthlyDate(startDate: IsoDate, i: number): IsoDate {
	const [startYear, startMonth, startDay] = startDate.split('-').map(Number);
	const monthIndex = startMonth - 1 + i;
	const year = startYear + Math.floor(monthIndex / 12);
	const month = (monthIndex % 12) + 1;
	const day = Math.min(startDay, daysInMonth(year, month));
	return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}
