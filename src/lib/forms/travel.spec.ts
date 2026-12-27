import { describe, it, expect } from 'vitest';
import { parseTravel } from './travel';

describe('parseTravel', () => {
	it('liest eine Reise als Ausgabe', () => {
		expect(parseTravel({ title: ' Bahn Prag ', amount: '89,90', date: '2026-11-05' })).toEqual({
			ok: true,
			value: { title: 'Bahn Prag', amountCents: -8990, date: '2026-11-05' }
		});
	});

	it('meldet fehlende Angaben verständlich', () => {
		expect(parseTravel({ title: '', amount: '89', date: '2026-11-05' }).ok).toBe(false);
		expect(parseTravel({ title: 'Hotel', amount: 'abc', date: '2026-11-05' }).ok).toBe(false);
		expect(parseTravel({ title: 'Hotel', amount: '120', date: '' }).ok).toBe(false);
	});
});
