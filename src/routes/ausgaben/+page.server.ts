// Seite /ausgaben: echte Ausgaben für Essen und Sonstiges eintragen, ansehen und löschen.
// Ausgaben sind Realität und gehören keiner Planversion, deshalb ohne planId.

import { fail } from '@sveltejs/kit';
import { asc, desc, eq } from 'drizzle-orm';
import { db } from '../../lib/server/db';
import { expenses, foodBudgetOverrides, plans } from '../../lib/server/db/schema';
import { foodOverspendByEntry, type FoodDayInfo } from '../../lib/calc/foodDays';
import { parseExpense } from '../../lib/forms/expense';
import { fieldsOf } from '../../lib/forms/fields';
import type { Actions, PageServerLoad } from './$types';

function todayInBerlin(): string {
	return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' });
}

export const load: PageServerLoad = async () => {
	// Neueste zuerst; bei gleichem Datum die zuletzt eingetragene oben
	const list = await db.select().from(expenses).orderBy(desc(expenses.date), desc(expenses.id));

	// Für "über Plan" braucht es das Tagesbudget des Plans und abweichende Tage
	const [plan] = await db.select().from(plans).orderBy(asc(plans.id)).limit(1);
	let overspend = new Map<number, FoodDayInfo>();
	if (plan) {
		const overrides = await db
			.select()
			.from(foodBudgetOverrides)
			.where(eq(foodBudgetOverrides.planId, plan.id));
		overspend = foodOverspendByEntry(
			list,
			plan.dailyFoodBudgetCents,
			new Map(overrides.map((o) => [o.date, o.amountCents]))
		);
	}

	return {
		today: todayInBerlin(),
		expenses: list.map((e) => ({ ...e, foodOver: overspend.get(e.id) ?? null }))
	};
};

export const actions = {
	create: async ({ request }) => {
		const fields = fieldsOf(await request.formData());
		const parsed = parseExpense(fields);
		if (!parsed.ok) return fail(400, { error: parsed.error, values: fields });

		await db.insert(expenses).values(parsed.value);
		// Art und Datum bleiben für die nächste Eingabe stehen, der Rest wird geleert
		return { error: null, values: { kind: parsed.value.kind, date: parsed.value.date } };
	},

	delete: async ({ request }) => {
		const fields = fieldsOf(await request.formData());
		const id = Number(fields.id);
		if (!Number.isInteger(id)) return;
		await db.delete(expenses).where(eq(expenses.id, id));
	}
} satisfies Actions;
