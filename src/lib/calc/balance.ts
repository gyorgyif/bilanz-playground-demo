// Kontostand pro Tag: Fixposten, Wünsche, Tilgungen, Essen und Sonstiges,
// dazu der Was-wäre-wenn-Kontostand und Kontoabgleiche.
//
// Sonstiges hat kein Budget: Es zählt nur, was wirklich ausgegeben wurde, an dem Tag,
// an dem es passiert. Künftige Tage enthalten deshalb kein Sonstiges (bewusste Entscheidung,
// bis genug echte Daten für einen Durchschnitt da sind).
// Alle Beträge in Cent als Ganzzahl.

import { dateRange, type IsoDate } from './dates';
import { occurrences, type Frequency } from './recurrence';

export interface PlanInput {
	startDate: IsoDate;
	endDate: IsoDate;
	startBalanceCents: number; // Kontostand zu Beginn des Startdatums
	dailyFoodBudgetCents: number;
}

export interface RecurringInput {
	title?: string;
	amountCents: number; // negativ = Ausgabe, positiv = Einnahme
	frequency: Frequency;
	startDate: IsoDate;
	endDate: IsoDate | null;
}

export interface DatedAmount {
	date: IsoDate;
	amountCents: number;
}

export interface OneOffInput {
	title?: string;
	kind?: 'fixed' | 'travel'; // fehlt = fixed
	date: IsoDate;
	amountCents: number; // negativ = Ausgabe, positiv = Einnahme
}

export interface FixedEntry {
	title: string;
	amountCents: number;
}

export interface WishInput {
	id?: number;
	title?: string;
	color?: string; // Name aus der Palette, nur für die Anzeige
	urgency?: number; // 1 bis 3, nur für die Anzeige
	date: IsoDate | null; // null = liegt noch im Playground
	amountCents: number; // Preis, positiv
}

// Ein Wunsch im Kalender, mit allem, was die Anzeige braucht
export interface WishEntry {
	id: number | null;
	title: string;
	amountCents: number; // positiv
	color: string;
	urgency: number;
}

export interface ExpenseInput {
	kind: 'food' | 'misc';
	date: IsoDate;
	amountCents: number; // positiv
	avoidableCents?: number; // davon vermeidbar, fehlt = 0
	note?: string | null; // Notiz, nur für die Anzeige
}

export interface BalanceCheckInput {
	date: IsoDate;
	balanceCents: number; // echter Kontostand zu Beginn dieses Tages
}

export interface BalanceInput {
	today: IsoDate;
	plan: PlanInput;
	recurringItems: RecurringInput[];
	oneOffItems: OneOffInput[];
	wishes: WishInput[];
	debtPayments: DatedAmount[]; // Tilgungsbetrag, positiv
	foodBudgetOverrides: DatedAmount[];
	expenses: ExpenseInput[];
	balanceChecks: BalanceCheckInput[];
}

export interface DayResult {
	date: IsoDate;
	fixedCents: number; // Summe der Fixposten, negativ = Ausgabe
	fixedEntries: FixedEntry[]; // die einzelnen Fixposten dieses Tages mit Bezeichnung
	travelCents: number; // Reisekosten an diesem Tag (Fahrt, Hotel), negativ = Ausgabe
	travelEntries: FixedEntry[]; // die einzelnen Reisekosten mit Bezeichnung
	wishesCents: number; // Wünsche an diesem Tag, positiv (wird abgezogen)
	wishEntries: WishEntry[]; // die einzelnen Wünsche dieses Tages
	debtPaymentsCents: number; // Tilgungen an diesem Tag, positiv (wird abgezogen)
	foodPlanCents: number; // geplantes Essensbudget
	foodActualCents: number | null; // echte Essensausgaben, null = nichts eingetragen
	foodCountedCents: number; // was davon in die Rechnung eingeht
	foodAvoidableCents: number; // davon vermeidbar beim Essen (z.B. Wein), zählt zum Vermeidbaren
	miscActualCents: number | null; // echte Ausgaben Sonstiges, null = nichts eingetragen
	miscAvoidableCents: number; // davon vermeidbar ("hätte sparen können")
	miscNeededEntries: FixedEntry[]; // die einzelnen nötigen Sonstiges-Ausgaben mit Notiz
	miscAvoidableEntries: FixedEntry[]; // die einzelnen vermeidbaren Sonstiges-Ausgaben mit Notiz
	balanceCheckCents: number | null; // Kontoabgleich an diesem Tag, null = keiner
	deviationCents: number | null; // echter minus berechneter Kontostand beim Abgleich
	balanceCents: number; // Kontostand am Ende des Tages
	whatIfBalanceCents: number; // Kontostand am Ende des Tages, wenn nur das Nötige ausgegeben würde:
	// Essen nach Plan, nichts Vermeidbares und keine Wünsche (entschieden 2.11.)
}

// Addiert alle Beträge pro Datum
function sumByDate(entries: DatedAmount[]): Map<IsoDate, number> {
	const sums = new Map<IsoDate, number>();
	for (const e of entries) {
		sums.set(e.date, (sums.get(e.date) ?? 0) + e.amountCents);
	}
	return sums;
}

// Einzelne Posten nach Datum gruppieren, mit Bezeichnung
function entriesByDate(
	list: { date: IsoDate; title: string; amountCents: number }[]
): Map<IsoDate, FixedEntry[]> {
	const byDate = new Map<IsoDate, FixedEntry[]>();
	for (const f of list) {
		const entries = byDate.get(f.date) ?? [];
		entries.push({ title: f.title, amountCents: f.amountCents });
		byDate.set(f.date, entries);
	}
	return byDate;
}

// Welcher Essensbetrag zählt?
// Vergangene Tage: der echte Betrag, falls eingetragen, sonst der Plan (vermutlich vergessen).
// Heute und künftige Tage: mindestens der Plan, denn der Tag ist noch nicht vorbei.
export function countedFood(
	date: IsoDate,
	today: IsoDate,
	planCents: number,
	actualCents: number | null
): number {
	if (date < today) return actualCents ?? planCents;
	return Math.max(planCents, actualCents ?? 0);
}

export function computeDays(input: BalanceInput): DayResult[] {
	const { plan, today } = input;

	// Alle Fixposten mit Datum: einmalige und die Termine der wiederkehrenden.
	// Reisekosten sind einmalige Posten mit eigener Spalte.
	const toEntry = (o: OneOffInput) => ({
		date: o.date,
		title: o.title ?? '',
		amountCents: o.amountCents
	});
	const fixedList = [
		...input.oneOffItems.filter((o) => o.kind !== 'travel').map(toEntry),
		...input.recurringItems.flatMap((r) =>
			occurrences(r, plan.startDate, plan.endDate).map((date) => ({
				date,
				title: r.title ?? '',
				amountCents: r.amountCents
			}))
		)
	];
	const travelList = input.oneOffItems.filter((o) => o.kind === 'travel').map(toEntry);

	const fixed = sumByDate(fixedList);
	const travel = sumByDate(travelList);
	const fixedEntriesByDate = entriesByDate(fixedList);
	const travelEntriesByDate = entriesByDate(travelList);
	// Wünsche mit Datum stehen im Kalender, ohne Datum liegen sie noch im Playground
	const plannedWishes = input.wishes.filter(
		(w): w is WishInput & { date: IsoDate } => w.date !== null
	);
	const wishes = sumByDate(plannedWishes);
	const wishEntriesByDate = new Map<IsoDate, WishEntry[]>();
	for (const w of plannedWishes) {
		const entries = wishEntriesByDate.get(w.date) ?? [];
		entries.push({
			id: w.id ?? null,
			title: w.title ?? '',
			amountCents: w.amountCents,
			color: w.color ?? '',
			urgency: w.urgency ?? 1
		});
		wishEntriesByDate.set(w.date, entries);
	}
	const debtPayments = sumByDate(input.debtPayments);
	const foodExpenses = input.expenses.filter((e) => e.kind === 'food');
	const foodActuals = sumByDate(foodExpenses);
	const foodAvoidable = sumByDate(
		foodExpenses.map((e) => ({ date: e.date, amountCents: e.avoidableCents ?? 0 }))
	);
	const foodOverrides = new Map(input.foodBudgetOverrides.map((o) => [o.date, o.amountCents]));
	const allDates = dateRange(plan.startDate, plan.endDate);
	const miscExpenses = input.expenses.filter((e) => e.kind === 'misc');
	const miscActuals = sumByDate(miscExpenses);
	const miscAvoidable = sumByDate(
		miscExpenses.map((e) => ({ date: e.date, amountCents: e.avoidableCents ?? 0 }))
	);
	// Für die Anzeige beim Drüberfahren: jede Ausgabe mit ihrer Notiz, getrennt nach nötig und vermeidbar.
	// Ein (alter) teilweise vermeidbarer Eintrag erscheint mit seinem jeweiligen Teil in beiden Listen.
	const noteOf = (e: ExpenseInput) => e.note ?? '';
	const miscNeededEntriesByDate = entriesByDate(
		miscExpenses
			.filter((e) => e.amountCents - (e.avoidableCents ?? 0) > 0)
			.map((e) => ({
				date: e.date,
				title: noteOf(e),
				amountCents: e.amountCents - (e.avoidableCents ?? 0)
			}))
	);
	const miscAvoidableEntriesByDate = entriesByDate(
		miscExpenses
			.filter((e) => (e.avoidableCents ?? 0) > 0)
			.map((e) => ({ date: e.date, title: noteOf(e), amountCents: e.avoidableCents ?? 0 }))
	);

	// Kontoabgleiche: bei mehreren am selben Tag zählt der zuletzt eingetragene
	const checks = new Map(input.balanceChecks.map((c) => [c.date, c.balanceCents]));

	const days: DayResult[] = [];
	let balance = plan.startBalanceCents;
	let whatIfBalance = plan.startBalanceCents;

	for (const date of allDates) {
		const fixedCents = fixed.get(date) ?? 0;
		const travelCents = travel.get(date) ?? 0;
		const wishesCents = wishes.get(date) ?? 0;
		const debtPaymentsCents = debtPayments.get(date) ?? 0;
		const foodPlanCents = foodOverrides.get(date) ?? plan.dailyFoodBudgetCents;
		const foodActualCents = foodActuals.get(date) ?? null;
		const foodCountedCents = countedFood(date, today, foodPlanCents, foodActualCents);
		const foodAvoidableCents = foodAvoidable.get(date) ?? 0;

		const miscActualCents = miscActuals.get(date) ?? null;
		const miscAvoidableCents = miscAvoidable.get(date) ?? 0;

		// Kontoabgleich zu Beginn des Tages: ab hier wird vom echten Kontostand weitergerechnet.
		// Die Abweichung wird auch im Was-wäre-wenn übernommen: Sie hat nichts mit dem
		// Essen oder Vermeidbarem zu tun (z.B. Bankgebühren) und soll den Vergleich nicht verfälschen.
		const balanceCheckCents = checks.get(date) ?? null;
		let deviationCents: number | null = null;
		if (balanceCheckCents !== null) {
			deviationCents = balanceCheckCents - balance;
			balance = balanceCheckCents;
			whatIfBalance += deviationCents;
		}

		// Das Nötige: Fixposten, Reisekosten und Tilgungen zählen in beiden Rechnungen
		const neededCents = fixedCents + travelCents - debtPaymentsCents;
		balance += neededCents - wishesCents - foodCountedCents - (miscActualCents ?? 0);
		// Was-wäre-wenn: Essen nach Plan, Sonstiges ohne den vermeidbaren Teil, keine Wünsche
		whatIfBalance += neededCents - foodPlanCents - ((miscActualCents ?? 0) - miscAvoidableCents);

		days.push({
			date,
			fixedCents,
			fixedEntries: fixedEntriesByDate.get(date) ?? [],
			travelCents,
			travelEntries: travelEntriesByDate.get(date) ?? [],
			wishesCents,
			wishEntries: wishEntriesByDate.get(date) ?? [],
			debtPaymentsCents,
			foodPlanCents,
			foodActualCents,
			foodCountedCents,
			foodAvoidableCents,
			miscActualCents,
			miscAvoidableCents,
			miscNeededEntries: miscNeededEntriesByDate.get(date) ?? [],
			miscAvoidableEntries: miscAvoidableEntriesByDate.get(date) ?? [],
			balanceCheckCents,
			deviationCents,
			balanceCents: balance,
			whatIfBalanceCents: whatIfBalance
		});
	}
	return days;
}

export interface LossSummary {
	foodOverCents: number; // nötiges Essen über Plan, verrechnet mit sparsamen Tagen (negativ = unter Plan)
	avoidableCents: number; // Summe des Vermeidbaren bei Essen und Sonstigem
	totalCents: number; // zusammen: Essen über Plan plus Vermeidbares (ohne Wünsche)
}

// Fasst zusammen, was Essen über Plan und Vermeidbares bisher gekostet haben.
// Künftige Tage tragen nichts bei: Dort zählt beim Essen der Plan, und Sonstiges ist leer.
export function summarizeLoss(days: DayResult[]): LossSummary {
	let foodOverCents = 0;
	let avoidableCents = 0;
	for (const d of days) {
		// Der vermeidbare Teil beim Essen wird aus dem Essen herausgerechnet und zum
		// Vermeidbaren geschlagen. So zählt z.B. Wein nicht doppelt (entschieden 7.11.).
		foodOverCents += d.foodCountedCents - d.foodAvoidableCents - d.foodPlanCents;
		avoidableCents += d.miscAvoidableCents + d.foodAvoidableCents;
	}
	return { foodOverCents, avoidableCents, totalCents: foodOverCents + avoidableCents };
}
