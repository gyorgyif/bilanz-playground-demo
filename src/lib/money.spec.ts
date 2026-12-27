import { describe, it, expect } from 'vitest';
import { centsToInput, parseEuroToCents } from './money';

describe('Euro-Eingaben lesen', () => {
	it('versteht ganze Beträge', () => {
		expect(parseEuroToCents('900')).toBe(90000);
	});

	it('versteht das deutsche Komma', () => {
		expect(parseEuroToCents('12,50')).toBe(1250);
		expect(parseEuroToCents('12,5')).toBe(1250);
	});

	it('versteht Tausenderpunkte', () => {
		expect(parseEuroToCents('1.234,56')).toBe(123456);
		expect(parseEuroToCents('1.234')).toBe(123400);
	});

	it('versteht auch den Punkt als Dezimaltrenner', () => {
		expect(parseEuroToCents('12.50')).toBe(1250);
	});

	it('ignoriert Leerzeichen und das Euro-Zeichen', () => {
		expect(parseEuroToCents(' 17,00 € ')).toBe(1700);
	});

	it('lehnt Unsinn ab', () => {
		expect(parseEuroToCents('')).toBeNull();
		expect(parseEuroToCents('abc')).toBeNull();
		expect(parseEuroToCents('12,345')).toBeNull();
		expect(parseEuroToCents('-5')).toBeNull(); // Vorzeichen kommt über "Ausgabe/Einnahme"
	});
});

describe('Cent für Eingabefelder', () => {
	it('schreibt Beträge mit deutschem Komma', () => {
		expect(centsToInput(1700)).toBe('17,00');
		expect(centsToInput(499)).toBe('4,99');
		expect(centsToInput(123456)).toBe('1234,56');
	});

	it('ergibt beim Zurücklesen denselben Betrag', () => {
		expect(parseEuroToCents(centsToInput(123456))).toBe(123456);
	});
});
