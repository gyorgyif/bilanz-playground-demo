import { describe, it, expect } from 'vitest';
import { foodOverspendByEntry } from './foodDays';

describe('Essen über Plan in der Ausgabenliste', () => {
	it('zählt alle Essenseinträge eines Tages zusammen', () => {
		const entries = [
			{ id: 3, kind: 'food' as const, date: '2026-11-02', amountCents: 1200 }, // Abendessen
			{ id: 2, kind: 'food' as const, date: '2026-11-02', amountCents: 1200 }, // Mittag
			{ id: 1, kind: 'food' as const, date: '2026-11-02', amountCents: 600 } // Bäcker
		];
		const result = foodOverspendByEntry(entries, 2500, new Map());
		// Einmal pro Tag, am obersten Eintrag
		expect(result.get(3)).toEqual({ totalCents: 3000, planCents: 2500, overCents: 500 });
		expect(result.has(2)).toBe(false);
		expect(result.has(1)).toBe(false);
	});

	it('zeigt nichts, wenn der Tag im Plan bleibt', () => {
		const entries = [{ id: 1, kind: 'food' as const, date: '2026-11-02', amountCents: 2500 }];
		expect(foodOverspendByEntry(entries, 2500, new Map()).size).toBe(0);
	});

	it('ignoriert Sonstiges', () => {
		const entries = [
			{ id: 2, kind: 'misc' as const, date: '2026-11-02', amountCents: 5000 },
			{ id: 1, kind: 'food' as const, date: '2026-11-02', amountCents: 2000 }
		];
		expect(foodOverspendByEntry(entries, 2500, new Map()).size).toBe(0);
	});

	it('berücksichtigt ein abweichendes Tagesbudget', () => {
		const entries = [{ id: 1, kind: 'food' as const, date: '2026-11-02', amountCents: 5000 }];
		const overrides = new Map([['2026-11-02', 6000]]); // z.B. Geburtstag
		expect(foodOverspendByEntry(entries, 2500, overrides).size).toBe(0);
	});
});
