// Seite /fixposten: Fixposten und Reisekosten anlegen, anzeigen und löschen.
// "load" holt die Daten (wie index bei Rails), "actions" verarbeitet die Formulare (wie create/destroy).

import { fail } from '@sveltejs/kit';
import { and, asc, eq } from 'drizzle-orm';
import { db } from '../../lib/server/db';
import { recurringItems, oneOffItems } from '../../lib/server/db/schema';
import { currentPlan, insertFixedItem } from '../../lib/server/fixedItems';
import { parseFixedItem } from '../../lib/forms/fixedItem';
import { parseTravel } from '../../lib/forms/travel';
import { fieldsOf } from '../../lib/forms/fields';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const plan = await currentPlan();
	if (!plan) return { plan: null, recurring: [], oneOffs: [], travel: [] };

	const [recurring, allOneOffs] = await Promise.all([
		db
			.select()
			.from(recurringItems)
			.where(eq(recurringItems.planId, plan.id))
			.orderBy(asc(recurringItems.startDate)),
		db
			.select()
			.from(oneOffItems)
			.where(eq(oneOffItems.planId, plan.id))
			.orderBy(asc(oneOffItems.date))
	]);

	return {
		plan: { name: plan.name },
		recurring,
		// Einmalige Posten aufteilen: Fixposten und Reisekosten
		oneOffs: allOneOffs.filter((o) => o.kind === 'fixed'),
		travel: allOneOffs.filter((o) => o.kind === 'travel')
	};
};

export const actions = {
	// "which" sagt der Seite, zu welchem Formular eine Fehlermeldung gehört
	create: async ({ request }) => {
		const plan = await currentPlan();
		if (!plan) return fail(400, { which: 'fixed', error: 'Noch kein Plan angelegt.', values: {} });

		const fields = fieldsOf(await request.formData());
		const parsed = parseFixedItem(fields);
		// Bei Fehlern gehen die eingegebenen Werte zurück ans Formular, damit nichts verloren geht
		if (!parsed.ok) return fail(400, { which: 'fixed', error: parsed.error, values: fields });

		await insertFixedItem(plan.id, parsed.value);
		return { which: 'fixed', error: null, values: {} };
	},

	createTravel: async ({ request }) => {
		const plan = await currentPlan();
		if (!plan) return fail(400, { which: 'travel', error: 'Noch kein Plan angelegt.', values: {} });

		const fields = fieldsOf(await request.formData());
		const parsed = parseTravel(fields);
		if (!parsed.ok) return fail(400, { which: 'travel', error: parsed.error, values: fields });

		await db.insert(oneOffItems).values({ planId: plan.id, ...parsed.value, kind: 'travel' });
		return { which: 'travel', error: null, values: {} };
	},

	delete: async ({ request }) => {
		const plan = await currentPlan();
		if (!plan) return;

		const fields = fieldsOf(await request.formData());
		const id = Number(fields.id);
		if (!Number.isInteger(id)) return;

		// planId mit abfragen: gelöscht wird nur, was wirklich zu diesem Plan gehört
		if (fields.kind === 'recurring') {
			await db
				.delete(recurringItems)
				.where(and(eq(recurringItems.id, id), eq(recurringItems.planId, plan.id)));
		} else if (fields.kind === 'oneOff') {
			await db
				.delete(oneOffItems)
				.where(and(eq(oneOffItems.id, id), eq(oneOffItems.planId, plan.id)));
		}
	}
} satisfies Actions;
