import { describe, it, expect } from 'vitest';
import { applyDrafts, applyWishEdits, moveWish } from './drafts';

const stiefel = { id: 1, title: 'Stiefel', date: null };
const regal = { id: 2, title: 'Regal', date: '2026-11-15' };

describe('applyDrafts', () => {
	it('lässt Wünsche ohne Entwurf unverändert', () => {
		expect(applyDrafts([stiefel], {})).toEqual([{ ...stiefel, draft: false }]);
	});

	it('legt einen Wunsch vorläufig auf einen Tag', () => {
		expect(applyDrafts([stiefel], { 1: '2026-11-07' })).toEqual([
			{ ...stiefel, date: '2026-11-07', draft: true }
		]);
	});

	it('holt einen eingeplanten Wunsch vorläufig zurück in den Playground', () => {
		expect(applyDrafts([regal], { 2: null })).toEqual([{ ...regal, date: null, draft: true }]);
	});
});

describe('moveWish', () => {
	it('merkt sich die Verschiebung', () => {
		expect(moveWish({}, stiefel, '2026-11-07')).toEqual({ 1: '2026-11-07' });
	});

	it('vergisst die Verschiebung, wenn der Wunsch an seinen alten Platz zurückkehrt', () => {
		expect(moveWish({ 2: '2026-11-20' }, regal, '2026-11-15')).toEqual({});
		expect(moveWish({ 1: '2026-11-07' }, stiefel, null)).toEqual({});
	});

	it('verändert die alten Entwürfe nicht', () => {
		const before = { 1: '2026-11-07' };
		moveWish(before, regal, null);
		expect(before).toEqual({ 1: '2026-11-07' });
	});
});

describe('applyWishEdits', () => {
	it('legt Bearbeitungen über die gespeicherten Werte und markiert sie', () => {
		const saved = [
			{ id: 1, title: 'Brille', amountCents: 100000, color: 'violett', urgency: 3, date: null },
			{
				id: 2,
				title: 'Tisch',
				amountCents: 55000,
				color: 'violett',
				urgency: 2,
				date: '2027-01-10'
			}
		];
		const result = applyWishEdits(saved, {
			2: { title: 'Küchentisch', amountCents: 60000, color: 'oliv', urgency: 2 }
		});
		expect(result[0]).toMatchObject({ title: 'Brille', edited: false });
		expect(result[1]).toMatchObject({
			title: 'Küchentisch',
			amountCents: 60000,
			color: 'oliv',
			date: '2027-01-10',
			edited: true
		});
	});
});
