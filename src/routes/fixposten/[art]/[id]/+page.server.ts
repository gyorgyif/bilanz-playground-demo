// Seite /fixposten/[art]/[id]: einen Fixposten oder eine Reise bearbeiten.
// Zwei Platzhalter im Pfad: [art] sagt, was es ist, [id] die Nummer.
// Beispiele: /fixposten/wiederkehrend/3, /fixposten/einmalig/12, /fixposten/reise/15
//
// Bearbeiten heißt hier nur: Werte ändern. Aus "einmalig" wird nie "monatlich";
// wer das will, löscht den Posten und legt ihn neu an.

import { error, fail, redirect } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import { db } from '../../../../lib/server/db';
import { recurringItems, oneOffItems } from '../../../../lib/server/db/schema';
import { currentPlan } from '../../../../lib/server/fixedItems';
import { parseFixedItem } from '../../../../lib/forms/fixedItem';
import { parseTravel } from '../../../../lib/forms/travel';
import { fieldsOf } from '../../../../lib/forms/fields';
import { centsToInput } from '../../../../lib/money';
import type { Actions, PageServerLoad } from './$types';

// Betrag ohne Vorzeichen; ob Ausgabe oder Einnahme, steckt in "direction"
function amountFields(amountCents: number) {
	return {
		amount: centsToInput(Math.abs(amountCents)),
		direction: amountCents < 0 ? 'expense' : 'income'
	};
}

// Sucht den Posten und bereitet ihn so auf, wie er im Formular steht
async function findItem(art: string, rawId: string) {
	const plan = await currentPlan();
	const id = Number(rawId);
	if (!plan || !Number.isInteger(id)) return null;

	if (art === 'wiederkehrend') {
		const [item] = await db
			.select()
			.from(recurringItems)
			.where(and(eq(recurringItems.id, id), eq(recurringItems.planId, plan.id)));
		if (!item) return null;
		return {
			art,
			id,
			values: {
				title: item.title,
				...amountFields(item.amountCents),
				repeat: item.frequency,
				date: item.startDate,
				endDate: item.endDate ?? '',
				category: item.category ?? ''
			}
		};
	}

	if (art === 'einmalig' || art === 'reise') {
		const kind = art === 'reise' ? 'travel' : 'fixed';
		const [item] = await db
			.select()
			.from(oneOffItems)
			.where(
				and(eq(oneOffItems.id, id), eq(oneOffItems.planId, plan.id), eq(oneOffItems.kind, kind))
			);
		if (!item) return null;
		return {
			art,
			id,
			values: {
				title: item.title,
				...amountFields(item.amountCents),
				repeat: 'once',
				date: item.date,
				category: item.category ?? ''
			}
		};
	}

	return null;
}

export const load: PageServerLoad = async ({ params }) => {
	const found = await findItem(params.art, params.id);
	if (!found) error(404, 'Diesen Posten gibt es nicht.');
	return { art: found.art, values: found.values };
};

export const actions = {
	update: async ({ params, request }) => {
		const found = await findItem(params.art, params.id);
		if (!found) error(404, 'Diesen Posten gibt es nicht.');
		const fields = fieldsOf(await request.formData());

		if (found.art === 'reise') {
			const parsed = parseTravel(fields);
			if (!parsed.ok) return fail(400, { error: parsed.error, values: fields });
			await db.update(oneOffItems).set(parsed.value).where(eq(oneOffItems.id, found.id));
		} else {
			const parsed = parseFixedItem(fields);
			if (!parsed.ok) return fail(400, { error: parsed.error, values: fields });
			const v = parsed.value;

			if (found.art === 'einmalig') {
				await db
					.update(oneOffItems)
					.set({ title: v.title, amountCents: v.amountCents, date: v.date, category: v.category })
					.where(eq(oneOffItems.id, found.id));
			} else {
				// Das Formular bietet hier nur monatlich und alle 2 Wochen an
				if (v.repeat === 'once') {
					return fail(400, { error: 'Bitte monatlich oder alle 2 Wochen wählen.', values: fields });
				}
				await db
					.update(recurringItems)
					.set({
						title: v.title,
						amountCents: v.amountCents,
						frequency: v.repeat,
						startDate: v.date,
						endDate: v.endDate,
						category: v.category
					})
					.where(eq(recurringItems.id, found.id));
			}
		}
		// Nach dem Speichern zurück zur Liste (303 = "jetzt bitte diese Seite laden")
		redirect(303, '/fixposten');
	}
} satisfies Actions;
