import { describe, it, expect } from 'vitest';
import { parseExpense, categoryOf } from './expense';

const jacke = {
	kind: 'misc_avoidable',
	date: '2026-11-01',
	amount: '50',
	note: 'Zara Jacke'
};

describe('Formular Ausgaben', () => {
	it('speichert „Sonstiges vermeidbar“ als Sonstiges, ganz vermeidbar', () => {
		expect(parseExpense(jacke)).toEqual({
			ok: true,
			value: {
				kind: 'misc',
				date: '2026-11-01',
				amountCents: 5000,
				avoidableCents: 5000,
				note: 'Zara Jacke'
			}
		});
	});

	it('speichert „Sonstiges nötig“ als Sonstiges ohne vermeidbaren Teil', () => {
		const result = parseExpense({ ...jacke, kind: 'misc_needed', note: 'Schuhreparatur' });
		expect(result.ok && result.value.kind).toBe('misc');
		expect(result.ok && result.value.avoidableCents).toBe(0);
	});

	it('speichert Essen ohne vermeidbaren Teil', () => {
		const result = parseExpense({ ...jacke, kind: 'food' });
		expect(result.ok && result.value.kind).toBe('food');
		expect(result.ok && result.value.avoidableCents).toBe(0);
	});

	it('lässt die Notiz weg, wenn sie leer ist', () => {
		const result = parseExpense({ ...jacke, note: '  ' });
		expect(result.ok && result.value.note).toBeNull();
	});

	it('meldet fehlende Angaben', () => {
		expect(parseExpense({ ...jacke, kind: '' })).toEqual({
			ok: false,
			error: 'Bitte die Art wählen.'
		});
		expect(parseExpense({ ...jacke, kind: 'misc' }).ok).toBe(false); // alte Art gibt es im Formular nicht mehr
		expect(parseExpense({ ...jacke, date: '' }).ok).toBe(false);
		expect(parseExpense({ ...jacke, amount: '' }).ok).toBe(false);
	});
});

describe('categoryOf', () => {
	it('erkennt die drei Arten an gespeicherten Einträgen', () => {
		expect(categoryOf({ kind: 'food', amountCents: 2600, avoidableCents: 0 })).toBe('food');
		expect(categoryOf({ kind: 'misc', amountCents: 4400, avoidableCents: 0 })).toBe('misc_needed');
		expect(categoryOf({ kind: 'misc', amountCents: 5000, avoidableCents: 5000 })).toBe(
			'misc_avoidable'
		);
	});

	it('meldet Altdaten, die nur teilweise vermeidbar sind', () => {
		expect(categoryOf({ kind: 'misc', amountCents: 1700, avoidableCents: 500 })).toBeNull();
		expect(categoryOf({ kind: 'food', amountCents: 2600, avoidableCents: 1300 })).toBeNull();
	});
});
