import { describe, it, expect } from 'vitest';
import { parseWishDates } from './wishDates';

describe('parseWishDates', () => {
	it('liest Verschiebungen auf einen Tag und zurück in den Playground', () => {
		expect(parseWishDates('{"7":"2026-11-09","12":null}')).toEqual([
			{ id: 7, date: '2026-11-09' },
			{ id: 12, date: null }
		]);
	});

	it('lehnt alles ab, was nicht passt', () => {
		expect(parseWishDates(undefined)).toBeNull();
		expect(parseWishDates('kein json')).toBeNull();
		expect(parseWishDates('[1,2]')).toBeNull();
		expect(parseWishDates('{"abc":"2026-11-09"}')).toBeNull();
		expect(parseWishDates('{"7":"9.11.2026"}')).toBeNull();
		expect(parseWishDates('{"7":42}')).toBeNull();
	});
});
