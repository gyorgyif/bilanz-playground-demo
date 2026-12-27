import { describe, it, expect } from 'vitest';
import { addDays, daysBetween, dateRange } from './dates';
import { occurrences } from './recurrence';

describe('Datumsrechnung', () => {
	it('rechnet über Monatsgrenzen', () => {
		expect(addDays('2026-10-31', 1)).toBe('2026-11-01');
	});

	it('verschiebt sich bei der Zeitumstellung nicht', () => {
		// Am 25.10.2026 wurde die Uhr zurückgestellt
		expect(addDays('2026-10-24', 7)).toBe('2026-10-31');
	});

	it('kennt Schaltjahre', () => {
		expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
	});

	it('zählt Tage zwischen zwei Daten', () => {
		expect(daysBetween('2026-01-01', '2026-12-31')).toBe(364);
	});

	it('erzeugt eine Liste von Tagen über den Jahreswechsel', () => {
		expect(dateRange('2026-12-30', '2027-01-02')).toEqual([
			'2026-12-30',
			'2026-12-31',
			'2027-01-01',
			'2027-01-02'
		]);
	});
});

describe('Wiederkehrende Posten', () => {
	it('monatlich am selben Tag', () => {
		const rule = { frequency: 'monthly', startDate: '2026-11-01', endDate: null } as const;
		expect(occurrences(rule, '2026-11-01', '2027-01-31')).toEqual([
			'2026-11-01',
			'2026-12-01',
			'2027-01-01'
		]);
	});

	it('monatlich am 31. fällt in kürzeren Monaten auf den letzten Tag', () => {
		const rule = { frequency: 'monthly', startDate: '2027-01-31', endDate: null } as const;
		expect(occurrences(rule, '2027-01-01', '2027-04-30')).toEqual([
			'2027-01-31',
			'2027-02-28',
			'2027-03-31',
			'2027-04-30'
		]);
	});

	it('zweiwöchentlich', () => {
		const rule = { frequency: 'biweekly', startDate: '2026-11-02', endDate: null } as const;
		expect(occurrences(rule, '2026-11-01', '2026-12-01')).toEqual([
			'2026-11-02',
			'2026-11-16',
			'2026-11-30'
		]);
	});

	it('zweiwöchentlich bleibt im Rhythmus, auch wenn der erste Termin vor dem Zeitraum liegt', () => {
		const rule = { frequency: 'biweekly', startDate: '2026-10-05', endDate: null } as const;
		expect(occurrences(rule, '2026-11-01', '2026-11-30')).toEqual([
			'2026-11-02',
			'2026-11-16',
			'2026-11-30'
		]);
	});

	it('hört am Enddatum auf', () => {
		const rule = { frequency: 'monthly', startDate: '2026-11-15', endDate: '2027-01-15' } as const;
		expect(occurrences(rule, '2026-11-01', '2027-12-31')).toEqual([
			'2026-11-15',
			'2026-12-15',
			'2027-01-15'
		]);
	});
});
