import { describe, expect, it } from 'vitest';
import { buildDemoData } from './demoData';
import { computeDays } from '../calc/balance';
import { debtCalendarEntries } from '../calc/debts';

describe('buildDemoData', () => {
	it('richtet Planbeginn und Planende nach dem heutigen Tag', () => {
		const { plan } = buildDemoData('2026-12-27');
		expect(plan.startDate).toBe('2026-10-01');
		expect(plan.endDate).toBe('2027-12-31');
	});

	it('kommt mit Jahreswechsel und kurzem Monat zurecht', () => {
		const { plan } = buildDemoData('2027-02-28');
		expect(plan.startDate).toBe('2026-12-01');
		expect(plan.endDate).toBe('2028-02-29');
	});

	it('enthält echte Ausgaben nur für vergangene Tage', () => {
		const { expenses } = buildDemoData('2026-12-27');
		expect(expenses.every((e) => e.date < '2026-12-27')).toBe(true);
	});

	it('bleibt an verschiedenen Starttagen bis zum Planende im Plus', () => {
		for (const today of ['2026-12-27', '2027-01-01', '2027-02-28', '2027-05-31', '2027-09-15']) {
			const d = buildDemoData(today);
			const days = computeDays({
				today,
				plan: d.plan,
				recurringItems: d.recurringItems,
				oneOffItems: d.oneOffItems,
				wishes: d.wishes,
				debtPayments: debtCalendarEntries(
					d.debts.map((debt, id) => ({ ...debt, id, date: null, edited: false }))
				),
				foodBudgetOverrides: [],
				expenses: d.expenses,
				balanceChecks: []
			});
			expect(Math.min(...days.map((day) => day.balanceCents))).toBeGreaterThan(0);
		}
	});
});
