// Datumsrechnung mit Text-Daten im Format 'YYYY-MM-DD' (so liefert sie auch die Datenbank).
// Intern wird in UTC gerechnet, damit die Zeitumstellung keine Tage verschiebt.
// Solche Text-Daten lassen sich direkt vergleichen: '2026-11-02' < '2026-11-16' stimmt.

export type IsoDate = string;

const DAY_MS = 24 * 60 * 60 * 1000;

function toUtc(d: IsoDate): number {
	const [year, month, day] = d.split('-').map(Number);
	return Date.UTC(year, month - 1, day);
}

function fromUtc(ms: number): IsoDate {
	return new Date(ms).toISOString().slice(0, 10);
}

// Datum plus/minus eine Anzahl Tage
export function addDays(d: IsoDate, days: number): IsoDate {
	return fromUtc(toUtc(d) + days * DAY_MS);
}

// Anzahl Tage von einem Datum zum anderen
export function daysBetween(from: IsoDate, to: IsoDate): number {
	return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

// Anzahl Tage eines Monats (month: 1–12)
export function daysInMonth(year: number, month: number): number {
	// Tag 0 des Folgemonats ist der letzte Tag dieses Monats
	return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

// Alle Tage von from bis to, jeweils einschließlich
export function dateRange(from: IsoDate, to: IsoDate): IsoDate[] {
	const result: IsoDate[] = [];
	for (let d = from; d <= to; d = addDays(d, 1)) {
		result.push(d);
	}
	return result;
}
