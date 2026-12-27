import { describe, it, expect } from 'vitest';
import { parseDebt } from './debt';

const finanzamt = {
	name: ' Finanzamt ',
	amount: '20.000',
	kind: 'installments',
	color: 'petrol',
	rate: '450',
	firstRateDate: '2027-01-15'
};

describe('parseDebt', () => {
	it('liest eine Schuld mit Ratenzahlung samt Ratenplan', () => {
		expect(parseDebt(finanzamt)).toEqual({
			ok: true,
			value: {
				name: 'Finanzamt',
				originalAmountCents: 2000000,
				kind: 'installments',
				color: 'petrol',
				monthlyRateCents: 45000,
				firstRateDate: '2027-01-15'
			}
		});
	});

	it('liest eine einmalige Schuld, ein Ratenplan wird dann ignoriert', () => {
		const result = parseDebt({ ...finanzamt, kind: 'one_off' });
		expect(result.ok && result.value).toMatchObject({
			kind: 'one_off',
			monthlyRateCents: null,
			firstRateDate: null
		});
	});

	it('verlangt bei Ratenzahlung Monatsrate und erste Rate', () => {
		expect(parseDebt({ ...finanzamt, rate: '' }).ok).toBe(false);
		expect(parseDebt({ ...finanzamt, firstRateDate: '' }).ok).toBe(false);
	});

	it('verlangt Bezeichnung und gültigen Betrag', () => {
		expect(parseDebt({ ...finanzamt, name: '  ' }).ok).toBe(false);
		expect(parseDebt({ ...finanzamt, amount: 'abc' }).ok).toBe(false);
		expect(parseDebt({ ...finanzamt, amount: '0' }).ok).toBe(false);
	});

	it('verlangt eine Farbe aus der Palette', () => {
		const error = { ok: false, error: 'Bitte eine Farbe wählen.' };
		expect(parseDebt({ ...finanzamt, color: '' })).toEqual(error);
		expect(parseDebt({ ...finanzamt, color: 'pink' })).toEqual(error);
	});

	it('verlangt die Wahl zwischen einmalig und Ratenzahlung', () => {
		expect(parseDebt({ ...finanzamt, kind: undefined })).toEqual({
			ok: false,
			error: 'Bitte wählen: einmalig oder Ratenzahlung.'
		});
	});
});
