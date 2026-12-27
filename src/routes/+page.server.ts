// Lädt den Plan und alle zugehörigen Daten aus der Datenbank und rechnet die Tage aus.
// Diese Datei läuft nur auf dem Server: Datenbank und Zugangsdaten erreichen nie den Browser.

import { fail } from '@sveltejs/kit';
import { and, asc, desc, eq } from 'drizzle-orm';
import { db } from '../lib/server/db';
import {
	plans,
	recurringItems,
	oneOffItems,
	wishes,
	debts,
	foodBudgetOverrides,
	expenses,
	balanceChecks
} from '../lib/server/db/schema';
import type { BalanceInput } from '../lib/calc/balance';
import { currentPlan } from '../lib/server/fixedItems';
import { isDemo, resetDemoData } from '../lib/server/demo';
import { parseWish } from '../lib/forms/wish';
import { parseDebt } from '../lib/forms/debt';
import { parseWishDates } from '../lib/forms/wishDates';
import { fieldsOf } from '../lib/forms/fields';
import type { Actions, PageServerLoad } from './$types';

// Heutiges Datum in deiner Zeitzone als 'JJJJ-MM-TT' (das schwedische Format passt genau)
function todayInBerlin(): string {
	return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' });
}

export const load: PageServerLoad = async () => {
	// Vorerst gibt es nur einen Plan: den mit der kleinsten id
	const [plan] = await db.select().from(plans).orderBy(asc(plans.id)).limit(1);
	const today = todayInBerlin();
	if (!plan) return { isDemo, plan: null, today, input: null, wishes: [], debts: [] };

	// Alle Abfragen gleichzeitig starten statt nacheinander
	const [recurring, oneOffs, planWishes, planDebts, overrides, allExpenses, checks] =
		await Promise.all([
			db.select().from(recurringItems).where(eq(recurringItems.planId, plan.id)),
			db.select().from(oneOffItems).where(eq(oneOffItems.planId, plan.id)),
			// Dringendste zuerst, bei gleicher Dringlichkeit die zuerst angelegten
			db
				.select()
				.from(wishes)
				.where(eq(wishes.planId, plan.id))
				.orderBy(desc(wishes.urgency), asc(wishes.id)),
			db.select().from(debts).where(eq(debts.planId, plan.id)).orderBy(asc(debts.id)),
			db.select().from(foodBudgetOverrides).where(eq(foodBudgetOverrides.planId, plan.id)),
			db.select().from(expenses),
			db.select().from(balanceChecks)
		]);

	const input: BalanceInput = {
		today,
		plan,
		recurringItems: recurring,
		oneOffItems: oneOffs,
		wishes: planWishes,
		// Tilgungen rechnet die Seite selbst aus den Schulden (Raten und gezogene einmalige),
		// weil sie sich beim Ausprobieren und Ziehen sofort ändern
		debtPayments: [],
		foodBudgetOverrides: overrides,
		expenses: allExpenses,
		balanceChecks: checks
	};

	return {
		isDemo,
		plan: {
			name: plan.name,
			startDate: plan.startDate,
			endDate: plan.endDate,
			dailyFoodBudgetCents: plan.dailyFoodBudgetCents
		},
		today,
		// Gerechnet wird im Browser (computeDays ist reines TypeScript),
		// damit der Kontostand beim Ziehen sofort reagiert
		input,
		wishes: planWishes,
		debts: planDebts
	};
};

export const actions = {
	// Nur in der Demo: alles löschen und die Beispieldaten neu anlegen
	resetDemo: async () => {
		if (!isDemo)
			return fail(403, { formFor: 'demo', error: 'Nur in der Demo möglich.', values: {} });
		await resetDemoData(todayInBerlin());
		return { formFor: 'demo', error: null, values: {} };
	},

	createWish: async ({ request }) => {
		const plan = await currentPlan();
		if (!plan) return fail(400, { formFor: 'wish', error: 'Noch kein Plan angelegt.', values: {} });

		const fields = fieldsOf(await request.formData());
		const parsed = parseWish(fields);
		// Bei Fehlern gehen die eingegebenen Werte zurück ans Formular.
		// formFor sagt der Seite, welches Formular den Fehler anzeigen soll.
		if (!parsed.ok) return fail(400, { formFor: 'wish', error: parsed.error, values: fields });

		await db.insert(wishes).values({ planId: plan.id, ...parsed.value });
		return { formFor: 'wish', error: null, values: {} };
	},

	// Wunsch bearbeiten, direkt aus seiner Karte: Bezeichnung, Betrag, Farbe und Dringlichkeit.
	// Das Datum bleibt, wie es ist (das ändert nur das Ziehen).
	updateWish: async ({ request }) => {
		const plan = await currentPlan();
		if (!plan) return fail(400, { formFor: 'wish', error: 'Noch kein Plan angelegt.', values: {} });

		const fields = fieldsOf(await request.formData());
		const wishId = Number(fields.wishId);
		if (!Number.isInteger(wishId)) {
			return fail(400, { formFor: 'wish', error: 'Unbekannter Wunsch.', values: fields });
		}
		const parsed = parseWish(fields);
		if (!parsed.ok) return fail(400, { formFor: 'wish', error: parsed.error, values: fields });

		await db
			.update(wishes)
			.set(parsed.value)
			.where(and(eq(wishes.id, wishId), eq(wishes.planId, plan.id)));
		return { formFor: 'wish', error: null, values: {} };
	},

	deleteWish: async ({ request }) => {
		const plan = await currentPlan();
		if (!plan) return fail(400, { formFor: 'wish', error: 'Noch kein Plan angelegt.', values: {} });

		const wishId = Number(fieldsOf(await request.formData()).wishId);
		if (!Number.isInteger(wishId)) {
			return fail(400, { formFor: 'wish', error: 'Unbekannter Wunsch.', values: {} });
		}
		await db.delete(wishes).where(and(eq(wishes.id, wishId), eq(wishes.planId, plan.id)));
		return { formFor: 'wish', error: null, values: {} };
	},

	createDebt: async ({ request }) => {
		const plan = await currentPlan();
		if (!plan) return fail(400, { formFor: 'debt', error: 'Noch kein Plan angelegt.', values: {} });

		const fields = fieldsOf(await request.formData());
		const parsed = parseDebt(fields);
		if (!parsed.ok) return fail(400, { formFor: 'debt', error: parsed.error, values: fields });

		await db.insert(debts).values({ planId: plan.id, ...parsed.value });
		return { formFor: 'debt', error: null, values: {} };
	},

	// Schuld bearbeiten, direkt aus der Karte: Bezeichnung, Betrag, Farbe und bei Ratenzahlung
	// Monatsrate und erste Rate. Die Art (einmalig/Ratenzahlung) bleibt, wie sie ist.
	updateDebt: async ({ request }) => {
		const plan = await currentPlan();
		if (!plan) return fail(400, { formFor: 'debt', error: 'Noch kein Plan angelegt.', values: {} });

		const fields = fieldsOf(await request.formData());
		const debtId = Number(fields.debtId);
		const [debt] = Number.isInteger(debtId)
			? await db
					.select()
					.from(debts)
					.where(and(eq(debts.id, debtId), eq(debts.planId, plan.id)))
			: [];
		if (!debt) return fail(400, { formFor: 'debt', error: 'Unbekannte Zahlung.', values: fields });

		const parsed = parseDebt({ ...fields, kind: debt.kind });
		if (!parsed.ok) return fail(400, { formFor: 'debt', error: parsed.error, values: fields });

		const { name, originalAmountCents, color, monthlyRateCents, firstRateDate } = parsed.value;
		await db
			.update(debts)
			.set({ name, originalAmountCents, color, monthlyRateCents, firstRateDate })
			.where(eq(debts.id, debt.id));
		return { formFor: 'debt', error: null, values: {} };
	},

	// Schuld ganz löschen, samt Ratenplan
	deleteDebt: async ({ request }) => {
		const plan = await currentPlan();
		if (!plan) return fail(400, { formFor: 'debt', error: 'Noch kein Plan angelegt.', values: {} });

		const debtId = Number(fieldsOf(await request.formData()).debtId);
		if (!Number.isInteger(debtId)) {
			return fail(400, { formFor: 'debt', error: 'Unbekannte Zahlung.', values: {} });
		}

		await db.delete(debts).where(and(eq(debts.id, debtId), eq(debts.planId, plan.id)));
		return { formFor: 'debt', error: null, values: {} };
	},

	// Vorläufige Verschiebungen aus dem Drag and Drop speichern: Wünsche (changes) und
	// einmalige Schulden (debtChanges), jeweils id → Tag oder null (= zurück in den Playground).
	// Eine Transaktion: Entweder wird alles gespeichert oder nichts.
	saveDates: async ({ request }) => {
		const plan = await currentPlan();
		if (!plan) return fail(400, { formFor: 'wish', error: 'Noch kein Plan angelegt.', values: {} });

		const fields = fieldsOf(await request.formData());
		const wishChanges = parseWishDates(fields.changes ?? '{}');
		const debtChanges = parseWishDates(fields.debtChanges ?? '{}');
		if (!wishChanges || !debtChanges) {
			return fail(400, {
				formFor: 'wish',
				error: 'Die Änderungen konnten nicht gelesen werden.',
				values: {}
			});
		}

		await db.transaction(async (tx) => {
			for (const c of wishChanges) {
				await tx
					.update(wishes)
					.set({ date: c.date })
					.where(and(eq(wishes.id, c.id), eq(wishes.planId, plan.id)));
			}
			// Nur einmalige Schulden haben ein Datum
			for (const c of debtChanges) {
				await tx
					.update(debts)
					.set({ date: c.date })
					.where(and(eq(debts.id, c.id), eq(debts.planId, plan.id), eq(debts.kind, 'one_off')));
			}
		});
		// Kein Neuladen der Seite: Die Seite vergisst die gespeicherten Entwürfe selbst
		return { formFor: 'wish', error: null, values: {} };
	}
} satisfies Actions;
