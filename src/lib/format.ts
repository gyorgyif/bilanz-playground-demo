// Anzeige-Hilfen: Geld und Datum deutsch formatieren.

const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });

// 123456 Cent -> "1.234,56 €"
export function formatCents(cents: number): string {
	return euro.format(cents / 100);
}

// '2026-10-31' -> "31.10.2026"
export function formatDate(date: string): string {
	const [year, month, day] = date.split('-');
	return `${day}.${month}.${year}`;
}

// Mittags UTC, damit keine Zeitzone den Tag verschiebt
function noonUtc(date: string): Date {
	return new Date(`${date}T12:00:00Z`);
}

// '2026-10-31' -> "Sa"
export function formatWeekday(date: string): string {
	return noonUtc(date).toLocaleDateString('de-DE', { weekday: 'short', timeZone: 'UTC' });
}

export function isWeekend(date: string): boolean {
	const day = noonUtc(date).getUTCDay();
	return day === 0 || day === 6;
}

// '2026-11' -> "November 2026"
export function formatMonth(month: string): string {
	return noonUtc(`${month}-01`).toLocaleDateString('de-DE', {
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC'
	});
}
