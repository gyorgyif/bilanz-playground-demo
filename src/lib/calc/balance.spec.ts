import { describe, it, expect } from 'vitest';
import { computeDays, summarizeLoss, type BalanceInput } from './balance';

// Grundgerüst für die Tests: 1.–5. November, Start mit 1.000 €, Essen 25 € pro Tag.
// Jeder Test ändert nur, was er braucht.
function input(changes: Partial<BalanceInput> = {}): BalanceInput {
	return {
		today: '2026-11-01',
		plan: {
			startDate: '2026-11-01',
			endDate: '2026-11-05',
			startBalanceCents: 100000,
			dailyFoodBudgetCents: 2500
		},
		recurringItems: [],
		oneOffItems: [],
		wishes: [],
		debtPayments: [],
		foodBudgetOverrides: [],
		expenses: [],
		balanceChecks: [],
		...changes
	};
}

// Kontostand am Ende eines bestimmten Tages
function balanceOn(days: ReturnType<typeof computeDays>, date: string): number {
	const day = days.find((d) => d.date === date);
	if (!day) throw new Error(`Tag ${date} nicht gefunden`);
	return day.balanceCents;
}

describe('Kontostand pro Tag', () => {
	it('ohne Posten zieht jeden Tag das Essensbudget ab', () => {
		const days = computeDays(input());
		expect(days).toHaveLength(5);
		expect(balanceOn(days, '2026-11-01')).toBe(97500);
		expect(balanceOn(days, '2026-11-05')).toBe(87500);
	});

	it('zieht wiederkehrende Posten am Fälligkeitstag ab', () => {
		const days = computeDays(
			input({
				recurringItems: [
					{ amountCents: -90000, frequency: 'monthly', startDate: '2026-11-03', endDate: null }
				]
			})
		);
		expect(days[2].fixedCents).toBe(-90000);
		expect(balanceOn(days, '2026-11-03')).toBe(2500);
	});

	it('liefert die einzelnen Fixposten eines Tages mit Bezeichnung', () => {
		const days = computeDays(
			input({
				recurringItems: [
					{
						title: 'Miete',
						amountCents: -67000,
						frequency: 'monthly',
						startDate: '2026-11-01',
						endDate: null
					}
				],
				oneOffItems: [{ title: 'Rohrholz', date: '2026-11-01', amountCents: -4500 }]
			})
		);
		expect(days[0].fixedEntries).toEqual([
			{ title: 'Rohrholz', amountCents: -4500 },
			{ title: 'Miete', amountCents: -67000 }
		]);
		expect(days[0].fixedCents).toBe(-71500);
		expect(days[1].fixedEntries).toEqual([]);
	});

	it('führt Reisekosten getrennt von den Fixposten, zieht sie aber ab', () => {
		const days = computeDays(
			input({
				oneOffItems: [
					{ title: 'Bahn Prag', kind: 'travel', date: '2026-11-02', amountCents: -8900 },
					{ title: 'Rohrholz', date: '2026-11-02', amountCents: -4500 }
				]
			})
		);
		expect(days[1].travelEntries).toEqual([{ title: 'Bahn Prag', amountCents: -8900 }]);
		expect(days[1].travelCents).toBe(-8900);
		expect(days[1].fixedEntries).toEqual([{ title: 'Rohrholz', amountCents: -4500 }]);
		expect(days[1].fixedCents).toBe(-4500);
		expect(balanceOn(days, '2026-11-02')).toBe(100000 - 5000 - 8900 - 4500);
		// Reisekosten sind nicht vermeidbar: auch im Was-wäre-wenn abgezogen
		expect(days[1].whatIfBalanceCents).toBe(days[1].balanceCents);
	});

	it('rechnet einmalige Einnahmen dazu', () => {
		const days = computeDays(input({ oneOffItems: [{ date: '2026-11-02', amountCents: 50000 }] }));
		expect(balanceOn(days, '2026-11-02')).toBe(145000);
	});

	it('zieht Wünsche mit Datum ab und ignoriert Wünsche im Playground', () => {
		const days = computeDays(
			input({
				wishes: [
					{ date: '2026-11-02', amountCents: 30000 },
					{ date: null, amountCents: 99999 }
				]
			})
		);
		expect(balanceOn(days, '2026-11-02')).toBe(65000);
		expect(days.reduce((sum, d) => sum + d.wishesCents, 0)).toBe(30000);
	});

	it('zieht Wünsche nur vom Kontostand ab, nicht vom Was-wäre-wenn', () => {
		const days = computeDays(input({ wishes: [{ date: '2026-11-02', amountCents: 12000 }] }));
		expect(days[0].whatIfBalanceCents - days[0].balanceCents).toBe(0);
		// ab dem Tag des Wunsches liegt das Was-wäre-wenn um den Preis höher
		expect(days[1].whatIfBalanceCents - days[1].balanceCents).toBe(12000);
		expect(days[2].whatIfBalanceCents - days[2].balanceCents).toBe(12000);
	});

	it('gibt Wünsche mit Bezeichnung und Farbe für die Anzeige weiter', () => {
		const days = computeDays(
			input({
				wishes: [
					{
						id: 7,
						title: 'Creme',
						color: 'orange',
						urgency: 3,
						date: '2026-11-02',
						amountCents: 3490
					}
				]
			})
		);
		expect(days[1].wishEntries).toEqual([
			{ id: 7, title: 'Creme', amountCents: 3490, color: 'orange', urgency: 3 }
		]);
		expect(days[0].wishEntries).toEqual([]);
	});

	it('zieht Tilgungen ab', () => {
		const days = computeDays(input({ debtPayments: [{ date: '2026-11-04', amountCents: 20000 }] }));
		expect(balanceOn(days, '2026-11-04')).toBe(70000);
	});
});

describe('Essen: Plan oder Ist', () => {
	it('vergangene Tage: echter Betrag ersetzt den Plan, ohne Eintrag zählt der Plan', () => {
		const days = computeDays(
			input({
				today: '2026-11-04',
				expenses: [
					{ kind: 'food', date: '2026-11-01', amountCents: 3000 },
					{ kind: 'food', date: '2026-11-02', amountCents: 1000 },
					{ kind: 'food', date: '2026-11-02', amountCents: 500 }
				]
			})
		);
		expect(days[0].foodCountedCents).toBe(3000); // 30 € statt 25 €
		expect(days[1].foodActualCents).toBe(1500); // zwei Einträge zusammengezählt
		expect(days[2].foodActualCents).toBeNull(); // vergessen einzutragen
		expect(days[2].foodCountedCents).toBe(2500); // also zählt der Plan
		expect(balanceOn(days, '2026-11-04')).toBe(90500);
	});

	it('heute: ein kleiner Eintrag zählt noch nicht weniger als der Plan', () => {
		const days = computeDays(
			input({ expenses: [{ kind: 'food', date: '2026-11-01', amountCents: 500 }] })
		);
		expect(days[0].foodCountedCents).toBe(2500);
	});

	it('heute: über dem Plan zählt sofort der echte Betrag', () => {
		const days = computeDays(
			input({ expenses: [{ kind: 'food', date: '2026-11-01', amountCents: 4000 }] })
		);
		expect(days[0].foodCountedCents).toBe(4000);
	});

	it('ein abweichendes Tagesbudget ersetzt den Standardwert', () => {
		const days = computeDays(
			input({ foodBudgetOverrides: [{ date: '2026-11-02', amountCents: 6000 }] })
		);
		expect(days[1].foodPlanCents).toBe(6000);
		expect(balanceOn(days, '2026-11-02')).toBe(91500);
	});

	it('Sonstiges-Ausgaben zählen nicht zum Essen, aber zum Kontostand', () => {
		const days = computeDays(
			input({
				today: '2026-11-03',
				expenses: [{ kind: 'misc', date: '2026-11-01', amountCents: 10000 }]
			})
		);
		expect(days[0].foodActualCents).toBeNull();
		expect(days[0].miscActualCents).toBe(10000);
		expect(balanceOn(days, '2026-11-01')).toBe(87500);
	});
});

describe('Sonstiges im Kontostand', () => {
	it('zieht echte Ausgaben an ihrem Tag ab, mehrere pro Tag zusammengezählt', () => {
		const days = computeDays(
			input({
				today: '2026-11-04',
				expenses: [
					{ kind: 'misc', date: '2026-11-02', amountCents: 1700 }, // Deo
					{ kind: 'misc', date: '2026-11-02', amountCents: 400 } // Mascara
				]
			})
		);
		expect(days[1].miscActualCents).toBe(2100);
		expect(balanceOn(days, '2026-11-02')).toBe(92900);
	});

	it('Tage ohne Eintrag enthalten kein Sonstiges, auch nicht in der Zukunft', () => {
		const days = computeDays(input());
		expect(days[4].miscActualCents).toBeNull();
		expect(balanceOn(days, '2026-11-05')).toBe(87500); // nur Essen
	});
});

describe('Was-wäre-wenn', () => {
	it('zeigt, wie viel mehr Geld da wäre, wenn das Essensbudget eingehalten worden wäre', () => {
		const days = computeDays(
			input({
				today: '2026-11-04',
				expenses: [{ kind: 'food', date: '2026-11-01', amountCents: 4000 }] // Sushi: 40 € statt 25 €
			})
		);
		expect(days[0].balanceCents).toBe(96000);
		expect(days[0].whatIfBalanceCents).toBe(97500);
		// Der Unterschied von 15 € bleibt bestehen
		expect(days[4].whatIfBalanceCents - days[4].balanceCents).toBe(1500);
	});

	it('ein sparsamer Tag gleicht einen teuren aus', () => {
		const days = computeDays(
			input({
				today: '2026-11-04',
				expenses: [
					{ kind: 'food', date: '2026-11-01', amountCents: 4000 }, // 15 € zu viel
					{ kind: 'food', date: '2026-11-02', amountCents: 1000 } // 15 € gespart
				]
			})
		);
		expect(days[1].balanceCents).toBe(95000);
		expect(days[1].whatIfBalanceCents).toBe(95000);
	});

	it('Sonstiges: nur der vermeidbare Teil macht einen Unterschied', () => {
		const days = computeDays(
			input({
				today: '2026-11-04',
				expenses: [
					{ kind: 'misc', date: '2026-11-02', amountCents: 1700, avoidableCents: 500 }, // Deo zu teuer
					{ kind: 'misc', date: '2026-11-02', amountCents: 400, avoidableCents: 400 }, // Mascara
					{ kind: 'misc', date: '2026-11-03', amountCents: 3000 } // Schuhreparatur, nötig
				]
			})
		);
		expect(days[1].miscAvoidableCents).toBe(900);
		expect(days[1].whatIfBalanceCents - days[1].balanceCents).toBe(900);
		expect(days[2].whatIfBalanceCents - days[2].balanceCents).toBe(900); // Reparatur zählt nicht
	});
});

describe('Kontoabgleich', () => {
	it('rechnet ab dem Abgleich vom echten Kontostand weiter und zeigt die Abweichung', () => {
		// Berechnet wären am Morgen des 3.11. noch 950 €, echt sind es 900 €
		const days = computeDays(
			input({ balanceChecks: [{ date: '2026-11-03', balanceCents: 90000 }] })
		);
		expect(days[1].balanceCents).toBe(95000);
		expect(days[2].balanceCheckCents).toBe(90000);
		expect(days[2].deviationCents).toBe(-5000);
		expect(days[2].balanceCents).toBe(87500);
		expect(days[1].deviationCents).toBeNull();
	});

	it('übernimmt die Abweichung auch ins Was-wäre-wenn', () => {
		const days = computeDays(
			input({ balanceChecks: [{ date: '2026-11-03', balanceCents: 90000 }] })
		);
		expect(days[2].whatIfBalanceCents).toBe(days[2].balanceCents);
	});
});

describe('Sonstiges mit Notizen für die Anzeige', () => {
	it('trennt nötige und vermeidbare Ausgaben mit ihren Notizen', () => {
		const days = computeDays(
			input({
				expenses: [
					{ kind: 'misc', date: '2026-11-01', amountCents: 4400, note: 'Haarfarbe' },
					{
						kind: 'misc',
						date: '2026-11-01',
						amountCents: 5000,
						avoidableCents: 5000,
						note: 'Zara Jacke'
					},
					{ kind: 'misc', date: '2026-11-01', amountCents: 1700, avoidableCents: 500 } // alt, ohne Notiz
				]
			})
		);
		expect(days[0].miscNeededEntries).toEqual([
			{ title: 'Haarfarbe', amountCents: 4400 },
			{ title: '', amountCents: 1200 }
		]);
		expect(days[0].miscAvoidableEntries).toEqual([
			{ title: 'Zara Jacke', amountCents: 5000 },
			{ title: '', amountCents: 500 }
		]);
	});
});

describe('Zusammenfassung: Essen über Plan und Vermeidbares', () => {
	it('verrechnet Essen mit sparsamen Tagen und zählt Vermeidbares dazu', () => {
		const days = computeDays(
			input({
				today: '2026-11-04',
				expenses: [
					{ kind: 'food', date: '2026-11-01', amountCents: 4000 }, // 15 € über Plan
					{ kind: 'food', date: '2026-11-02', amountCents: 2000 }, // 5 € gespart
					{ kind: 'misc', date: '2026-11-02', amountCents: 1700, avoidableCents: 500 }
				]
			})
		);
		const summary = summarizeLoss(days);
		expect(summary.foodOverCents).toBe(1000);
		expect(summary.avoidableCents).toBe(500);
		expect(summary.totalCents).toBe(1500);
	});

	it('entspricht genau dem Abstand zwischen Kontostand und Was-wäre-wenn am letzten Tag', () => {
		const days = computeDays(
			input({
				today: '2026-11-04',
				expenses: [
					{ kind: 'food', date: '2026-11-01', amountCents: 4000 },
					{ kind: 'misc', date: '2026-11-03', amountCents: 800, avoidableCents: 800 }
				]
			})
		);
		const last = days[days.length - 1];
		expect(summarizeLoss(days).totalCents).toBe(last.whatIfBalanceCents - last.balanceCents);
	});

	it('rechnet Vermeidbares beim Essen heraus, damit nichts doppelt zählt (Wein-Beispiel)', () => {
		const days = computeDays(
			input({
				today: '2026-11-04',
				expenses: [
					{ kind: 'food', date: '2026-11-01', amountCents: 1300 }, // Einkauf
					{ kind: 'food', date: '2026-11-01', amountCents: 1300, avoidableCents: 1300 } // Wein
				]
			})
		);
		expect(days[0].foodActualCents).toBe(2600);
		expect(days[0].foodAvoidableCents).toBe(1300);
		const summary = summarizeLoss(days);
		expect(summary.foodOverCents).toBe(-1200); // nötiges Essen 13 €, also 12 € unter Plan
		expect(summary.avoidableCents).toBe(1300); // der Wein
		expect(summary.totalCents).toBe(100); // zusammen genau 1 € mehr als geplant
		const last = days[days.length - 1];
		expect(summary.totalCents).toBe(last.whatIfBalanceCents - last.balanceCents);
	});

	it('zeigt Ersparnis als negativen Betrag', () => {
		const days = computeDays(
			input({
				today: '2026-11-04',
				expenses: [{ kind: 'food', date: '2026-11-01', amountCents: 1000 }] // 15 € gespart
			})
		);
		expect(summarizeLoss(days).foodOverCents).toBe(-1500);
	});
});
