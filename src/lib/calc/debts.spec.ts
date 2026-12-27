import { describe, it, expect } from 'vitest';
import {
	installmentPayments,
	debtProgress,
	paymentsOfDebt,
	applyDebtDrafts,
	debtCalendarEntries,
	newDebtAsDraft
} from './debts';

describe('installmentPayments', () => {
	it('zahlt monatlich, die letzte Rate ist der Rest', () => {
		const p = installmentPayments({
			totalCents: 100000,
			monthlyRateCents: 30000,
			firstRateDate: '2027-01-15'
		});
		expect(p).toEqual([
			{ date: '2027-01-15', amountCents: 30000 },
			{ date: '2027-02-15', amountCents: 30000 },
			{ date: '2027-03-15', amountCents: 30000 },
			{ date: '2027-04-15', amountCents: 10000 }
		]);
	});

	it('geht glatt auf, wenn der Betrag ein Vielfaches der Rate ist', () => {
		const p = installmentPayments({
			totalCents: 90000,
			monthlyRateCents: 30000,
			firstRateDate: '2027-01-15'
		});
		expect(p).toHaveLength(3);
		expect(p[2].amountCents).toBe(30000);
	});

	it('Finanzamt-Beispiel: 20.000 € mit 450 € im Monat', () => {
		const p = installmentPayments({
			totalCents: 2000000,
			monthlyRateCents: 45000,
			firstRateDate: '2027-01-15'
		});
		expect(p).toHaveLength(45);
		expect(p[44]).toEqual({ date: '2030-09-15', amountCents: 20000 });
		expect(p.reduce((s, x) => s + x.amountCents, 0)).toBe(2000000);
	});

	it('am 31. fällt die Rate in kurzen Monaten auf den Monatsletzten', () => {
		const p = installmentPayments({
			totalCents: 30000,
			monthlyRateCents: 10000,
			firstRateDate: '2027-01-31'
		});
		expect(p.map((x) => x.date)).toEqual(['2027-01-31', '2027-02-28', '2027-03-31']);
	});

	it('Rate höher als die Schuld: eine einzige Rate über den ganzen Betrag', () => {
		const p = installmentPayments({
			totalCents: 5000,
			monthlyRateCents: 30000,
			firstRateDate: '2027-01-15'
		});
		expect(p).toEqual([{ date: '2027-01-15', amountCents: 5000 }]);
	});

	it('ohne gültige Rate keine Raten', () => {
		expect(
			installmentPayments({ totalCents: 5000, monthlyRateCents: 0, firstRateDate: '2027-01-15' })
		).toEqual([]);
	});
});

describe('debtProgress', () => {
	const payments = [
		{ date: '2027-01-15', amountCents: 30000 },
		{ date: '2027-02-15', amountCents: 30000 },
		{ date: '2027-03-15', amountCents: 40000 }
	];

	it('zählt nur Tilgungen bis einschließlich heute', () => {
		expect(debtProgress(100000, payments, '2027-02-15')).toEqual({
			paidCents: 60000,
			restCents: 40000,
			percent: 60
		});
	});

	it('vor der ersten Tilgung ist nichts getilgt', () => {
		expect(debtProgress(100000, payments, '2027-01-01')).toEqual({
			paidCents: 0,
			restCents: 100000,
			percent: 0
		});
	});

	it('mehr gezahlt als geschuldet: Rest bleibt bei 0', () => {
		expect(debtProgress(50000, payments, '2027-12-31')).toEqual({
			paidCents: 50000,
			restCents: 0,
			percent: 100
		});
	});
});

describe('paymentsOfDebt', () => {
	it('einmalig und auf einen Tag gezogen: der ganze Betrag an diesem Tag', () => {
		const debt = {
			id: 1,
			kind: 'one_off' as const,
			originalAmountCents: 20000,
			monthlyRateCents: null,
			firstRateDate: null,
			date: '2027-01-10'
		};
		expect(paymentsOfDebt(debt)).toEqual([{ date: '2027-01-10', amountCents: 20000 }]);
	});

	it('einmalig und noch im Playground: keine Tilgung', () => {
		const debt = {
			id: 1,
			kind: 'one_off' as const,
			originalAmountCents: 20000,
			monthlyRateCents: null,
			firstRateDate: null,
			date: null
		};
		expect(paymentsOfDebt(debt)).toEqual([]);
	});

	it('Ratenzahlung: die Raten aus dem Plan', () => {
		const debt = {
			id: 2,
			kind: 'installments' as const,
			originalAmountCents: 20000,
			monthlyRateCents: 15000,
			firstRateDate: '2027-02-01',
			date: null
		};
		expect(paymentsOfDebt(debt)).toEqual([
			{ date: '2027-02-01', amountCents: 15000 },
			{ date: '2027-03-01', amountCents: 5000 }
		]);
	});

	it('Ratenzahlung ohne Plan: noch keine Tilgungen', () => {
		const debt = {
			id: 2,
			kind: 'installments' as const,
			originalAmountCents: 20000,
			monthlyRateCents: null,
			firstRateDate: null,
			date: null
		};
		expect(paymentsOfDebt(debt)).toEqual([]);
	});
});

describe('applyDebtDrafts und debtCalendarEntries', () => {
	const finanzamt = {
		id: 1,
		name: 'Finanzamt',
		kind: 'installments' as const,
		originalAmountCents: 30000,
		color: 'blau',
		monthlyRateCents: 10000,
		firstRateDate: '2027-01-15',
		date: null
	};
	const privat = {
		id: 2,
		name: 'Privat',
		kind: 'one_off' as const,
		originalAmountCents: 50000,
		color: 'oliv',
		monthlyRateCents: null,
		firstRateDate: null,
		date: '2027-01-05'
	};
	const neueRate = {
		name: 'Finanzamt',
		originalAmountCents: 30000,
		color: 'blau',
		monthlyRateCents: 20000,
		firstRateDate: '2027-01-15'
	};

	it('ein Entwurf ersetzt die gespeicherten Werte und ist markiert', () => {
		const result = applyDebtDrafts([finanzamt, privat], { 1: neueRate });
		expect(result[0]).toMatchObject({ monthlyRateCents: 20000, edited: true });
		expect(result[1].edited).toBe(false);
	});

	it('Kalendereinträge: Entwurfsraten vorläufig, gezogene einmalige Schuld verschiebbar', () => {
		const debts = applyDebtDrafts([finanzamt, privat], { 1: neueRate });
		expect(debtCalendarEntries(debts)).toEqual([
			{
				date: '2027-01-15',
				debtId: 1,
				name: 'Finanzamt',
				color: 'blau',
				amountCents: 20000,
				draft: true,
				movable: false
			},
			{
				date: '2027-02-15',
				debtId: 1,
				name: 'Finanzamt',
				color: 'blau',
				amountCents: 10000,
				draft: true,
				movable: false
			},
			{
				date: '2027-01-05',
				debtId: 2,
				name: 'Privat',
				color: 'oliv',
				amountCents: 50000,
				draft: false,
				movable: true
			}
		]);
	});

	it('vorläufig gezogene einmalige Schuld ist gestrichelt', () => {
		const moved = { ...privat, edited: false, draft: true };
		expect(debtCalendarEntries([moved])[0]).toMatchObject({ draft: true, movable: true });
	});

	it('neue Schuld aus dem Formular erscheint vorläufig im Kalender', () => {
		const neu = newDebtAsDraft({ ...neueRate, name: 'KSK', originalAmountCents: 30000 });
		expect(debtCalendarEntries([neu]).map((e) => [e.debtId, e.amountCents, e.draft])).toEqual([
			[-1, 20000, true],
			[-1, 10000, true]
		]);
	});
});
