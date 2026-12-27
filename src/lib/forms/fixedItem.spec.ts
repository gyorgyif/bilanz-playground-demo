import { describe, it, expect } from 'vitest';
import { parseFixedItem } from './fixedItem';

const miete = {
	title: 'Miete',
	amount: '900',
	direction: 'expense',
	repeat: 'monthly',
	date: '2026-11-01',
	endDate: '',
	category: ''
};

describe('Formular Fixposten', () => {
	it('macht aus einer Ausgabe einen negativen Betrag', () => {
		const result = parseFixedItem(miete);
		expect(result).toEqual({
			ok: true,
			value: {
				title: 'Miete',
				amountCents: -90000,
				repeat: 'monthly',
				date: '2026-11-01',
				endDate: null,
				category: null
			}
		});
	});

	it('macht aus einer Einnahme einen positiven Betrag', () => {
		const result = parseFixedItem({
			...miete,
			title: 'Honorar',
			amount: '1.850,00',
			direction: 'income',
			repeat: 'once'
		});
		expect(result.ok && result.value.amountCents).toBe(185000);
	});

	it('übernimmt Enddatum und Kategorie', () => {
		const result = parseFixedItem({ ...miete, endDate: '2027-06-01', category: 'Wohnen' });
		expect(result.ok && result.value.endDate).toBe('2027-06-01');
		expect(result.ok && result.value.category).toBe('Wohnen');
	});

	it('ignoriert das Enddatum bei einmaligen Posten', () => {
		const result = parseFixedItem({ ...miete, repeat: 'once', endDate: '2027-06-01' });
		expect(result.ok && result.value.endDate).toBeNull();
	});

	it('meldet fehlende oder falsche Angaben verständlich', () => {
		expect(parseFixedItem({ ...miete, title: '  ' })).toEqual({
			ok: false,
			error: 'Bitte eine Bezeichnung eingeben.'
		});
		expect(parseFixedItem({ ...miete, amount: 'viel' }).ok).toBe(false);
		expect(parseFixedItem({ ...miete, amount: '0' }).ok).toBe(false);
		expect(parseFixedItem({ ...miete, date: '' }).ok).toBe(false);
		expect(parseFixedItem({ ...miete, endDate: '2026-10-01' })).toEqual({
			ok: false,
			error: 'Das Enddatum liegt vor dem ersten Termin.'
		});
	});
});
