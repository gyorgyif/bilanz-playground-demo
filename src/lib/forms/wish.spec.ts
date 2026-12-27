import { describe, it, expect } from 'vitest';
import { parseWish } from './wish';

const creme = { title: ' Retinaldehyd-Creme ', amount: '34,90', swatch: 'orange-3' };

describe('parseWish', () => {
	it('liest Bezeichnung, Betrag, Farbe und Dringlichkeit', () => {
		expect(parseWish(creme)).toEqual({
			ok: true,
			value: {
				title: 'Retinaldehyd-Creme',
				amountCents: 3490,
				color: 'orange',
				urgency: 3
			}
		});
	});

	it('ein Datum aus dem Formular wird nicht übernommen (geplant wird nur durch Ziehen)', () => {
		const result = parseWish({ ...creme, date: '2026-11-15' });
		expect(result.ok && 'date' in result.value).toBe(false);
	});

	it('verlangt eine gültige Farbe', () => {
		const error = { ok: false, error: 'Bitte eine Farbe wählen.' };
		expect(parseWish({ ...creme, swatch: '' })).toEqual(error);
		expect(parseWish({ ...creme, swatch: 'pink-2' })).toEqual(error);
		expect(parseWish({ ...creme, swatch: 'orange-4' })).toEqual(error);
	});

	it('meldet fehlende Angaben verständlich', () => {
		expect(parseWish({ ...creme, title: '' }).ok).toBe(false);
		expect(parseWish({ ...creme, amount: '0' }).ok).toBe(false);
	});
});
