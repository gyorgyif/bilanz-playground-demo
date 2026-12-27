import { sql } from 'drizzle-orm';
import {
	pgTable,
	pgEnum,
	bigint,
	smallint,
	text,
	date,
	timestamp,
	uniqueIndex,
	check
} from 'drizzle-orm/pg-core';

// Aufzählungen: Postgres erlaubt in diesen Spalten nur die genannten Werte
export const frequency = pgEnum('frequency', ['monthly', 'biweekly']);
export const expenseKind = pgEnum('expense_kind', ['food', 'misc']);
export const oneOffKind = pgEnum('one_off_kind', ['fixed', 'travel']);
export const debtKind = pgEnum('debt_kind', ['one_off', 'installments']);

// Eine Planversion mit Zeitraum, Start-Kontostand und Essensbudget
export const plans = pgTable('plans', {
	id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
	userId: bigint('user_id', { mode: 'number' }), // später für Nutzerkonten
	name: text('name').notNull(),
	startDate: date('start_date', { mode: 'string' }).notNull(),
	endDate: date('end_date', { mode: 'string' }).notNull(),
	startBalanceCents: bigint('start_balance_cents', { mode: 'number' }).notNull(),
	dailyFoodBudgetCents: bigint('daily_food_budget_cents', { mode: 'number' })
		.notNull()
		.default(2500),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

// Wiederkehrende Posten (Miete, Fitness, Abos). Negativ = Ausgabe, positiv = Einnahme
export const recurringItems = pgTable('recurring_items', {
	id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
	planId: bigint('plan_id', { mode: 'number' })
		.notNull()
		.references(() => plans.id, { onDelete: 'cascade' }),
	title: text('title').notNull(),
	amountCents: bigint('amount_cents', { mode: 'number' }).notNull(),
	frequency: frequency('frequency').notNull(),
	startDate: date('start_date', { mode: 'string' }).notNull(), // erster Termin
	endDate: date('end_date', { mode: 'string' }),
	category: text('category')
});

// Einmalige Einnahmen und Ausgaben. Negativ = Ausgabe, positiv = Einnahme
export const oneOffItems = pgTable('one_off_items', {
	id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
	planId: bigint('plan_id', { mode: 'number' })
		.notNull()
		.references(() => plans.id, { onDelete: 'cascade' }),
	title: text('title').notNull(),
	amountCents: bigint('amount_cents', { mode: 'number' }).notNull(),
	date: date('date', { mode: 'string' }).notNull(),
	category: text('category'), // z.B. "beruflich" für Betriebsausgaben
	// fixed = Fixposten, travel = Reisekosten (Fahrt, Hotel) mit eigener Spalte im Kalender
	kind: oneOffKind('kind').notNull().default('fixed')
});

// Wünsche. Ohne Datum = im Playground, mit Datum = im Kalender
export const wishes = pgTable(
	'wishes',
	{
		id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
		planId: bigint('plan_id', { mode: 'number' })
			.notNull()
			.references(() => plans.id, { onDelete: 'cascade' }),
		title: text('title').notNull(),
		amountCents: bigint('amount_cents', { mode: 'number' }).notNull(), // Preis, positiv
		date: date('date', { mode: 'string' }),
		// Farbe als Name aus der Palette in src/lib/wishColors.ts, z.B. "orange"
		color: text('color').notNull(),
		// Dringlichkeit 1 bis 3, 3 = dringend (dunkelste Nuance)
		urgency: smallint('urgency').notNull()
	},
	(t) => [check('wishes_urgency_check', sql`${t.urgency} BETWEEN 1 AND 3`)]
);

// Offene Zahlungen (in der Oberfläche), im Code kurz debts.
// one_off: wird auf einmal bezahlt und wie ein Wunsch auf einen Tag gezogen (Spalte date).
// installments: Ratenzahlung. Die Raten werden nicht einzeln gespeichert,
// sondern beim Rechnen aus Monatsrate und erster Rate erzeugt (wie bei recurring_items).
export const debts = pgTable(
	'debts',
	{
		id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
		planId: bigint('plan_id', { mode: 'number' })
			.notNull()
			.references(() => plans.id, { onDelete: 'cascade' }),
		name: text('name').notNull(),
		originalAmountCents: bigint('original_amount_cents', { mode: 'number' }).notNull(),
		kind: debtKind('kind').notNull().default('one_off'),
		// Nur bei Ratenzahlung, leer = noch kein Ratenplan festgelegt
		monthlyRateCents: bigint('monthly_rate_cents', { mode: 'number' }),
		firstRateDate: date('first_rate_date', { mode: 'string' }),
		// Farbe als Name aus der Palette in src/lib/wishColors.ts (wie bei den Wünschen)
		color: text('color').notNull().default('blau'),
		// Nur einmalig: der Tag, auf den die Schuld gezogen wurde (wie bei Wünschen), leer = Playground
		date: date('date', { mode: 'string' })
	},
	(t) => [
		// Die Datenbank verhindert halbe Ratenpläne: Rate und Datum gibt es nur zusammen,
		// nur bei Ratenzahlung, und die Rate ist größer als 0
		check(
			'debts_installment_check',
			sql`(${t.monthlyRateCents} IS NULL AND ${t.firstRateDate} IS NULL)
				OR (${t.kind} = 'installments' AND ${t.monthlyRateCents} > 0 AND ${t.firstRateDate} IS NOT NULL)`
		),
		// Ein Datum gibt es nur bei einmaligen Schulden
		check('debts_date_check', sql`${t.date} IS NULL OR ${t.kind} = 'one_off'`)
	]
);

// Abweichendes Essensbudget für einzelne Tage (höchstens eins pro Tag und Plan)
export const foodBudgetOverrides = pgTable(
	'food_budget_overrides',
	{
		id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
		planId: bigint('plan_id', { mode: 'number' })
			.notNull()
			.references(() => plans.id, { onDelete: 'cascade' }),
		date: date('date', { mode: 'string' }).notNull(),
		amountCents: bigint('amount_cents', { mode: 'number' }).notNull()
	},
	(t) => [uniqueIndex('food_budget_overrides_plan_date_idx').on(t.planId, t.date)]
);

// Echte Ausgaben für Essen und Sonstiges: Realität, gehören keiner Planversion
export const expenses = pgTable(
	'expenses',
	{
		id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
		userId: bigint('user_id', { mode: 'number' }), // später für Nutzerkonten
		kind: expenseKind('kind').notNull(),
		date: date('date', { mode: 'string' }).notNull(),
		amountCents: bigint('amount_cents', { mode: 'number' }).notNull(), // positiv
		// Davon vermeidbar ("hätte sparen können"), z.B. Deo für 17 € statt 12 €: 500
		avoidableCents: bigint('avoidable_cents', { mode: 'number' }).notNull().default(0),
		note: text('note') // z.B. Sushi, Strumpfhose
	},
	(t) => [
		// Die Datenbank selbst verhindert unmögliche Werte: vermeidbar zwischen 0 und dem Betrag
		check(
			'expenses_avoidable_check',
			sql`${t.avoidableCents} >= 0 AND ${t.avoidableCents} <= ${t.amountCents}`
		)
	]
);

// Kontoabgleich: echter Kontostand an einem Tag. Realität, gehört keiner Planversion
export const balanceChecks = pgTable('balance_checks', {
	id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
	userId: bigint('user_id', { mode: 'number' }), // später für Nutzerkonten
	date: date('date', { mode: 'string' }).notNull(),
	balanceCents: bigint('balance_cents', { mode: 'number' }).notNull(),
	note: text('note')
});
