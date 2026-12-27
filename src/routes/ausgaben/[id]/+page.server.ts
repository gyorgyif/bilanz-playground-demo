// Seite /ausgaben/[id]: eine Ausgabe bearbeiten.
// [id] im Ordnernamen ist ein Platzhalter: /ausgaben/7 bearbeitet die Ausgabe mit id 7
// (wie /expenses/:id/edit bei Rails).

import { error, fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { db } from '../../../lib/server/db';
import { expenses } from '../../../lib/server/db/schema';
import { parseExpense, categoryOf } from '../../../lib/forms/expense';
import { fieldsOf } from '../../../lib/forms/fields';
import { centsToInput } from '../../../lib/money';
import type { Actions, PageServerLoad } from './$types';

async function findExpense(rawId: string) {
	const id = Number(rawId);
	if (!Number.isInteger(id)) return null;
	const [item] = await db.select().from(expenses).where(eq(expenses.id, id));
	return item ?? null;
}

export const load: PageServerLoad = async ({ params }) => {
	const item = await findExpense(params.id);
	if (!item) error(404, 'Diese Ausgabe gibt es nicht.');

	// Gespeicherte Werte so aufbereiten, wie sie im Formular stehen
	return {
		id: item.id,
		// Altdaten, die nur teilweise vermeidbar sind, passen in keine Art: dann ist nichts vorgewählt
		// und die Seite zeigt einen Hinweis, damit nichts stillschweigend geändert wird
		partialAvoidableCents: categoryOf(item) === null ? item.avoidableCents : null,
		values: {
			kind: categoryOf(item) ?? '',
			date: item.date,
			amount: centsToInput(item.amountCents),
			note: item.note ?? ''
		}
	};
};

export const actions = {
	update: async ({ params, request }) => {
		const item = await findExpense(params.id);
		if (!item) error(404, 'Diese Ausgabe gibt es nicht.');

		const fields = fieldsOf(await request.formData());
		const parsed = parseExpense(fields);
		if (!parsed.ok) return fail(400, { error: parsed.error, values: fields });

		await db.update(expenses).set(parsed.value).where(eq(expenses.id, item.id));
		// Nach dem Speichern zurück zur Liste (303 = "jetzt bitte diese Seite laden")
		redirect(303, '/ausgaben');
	}
} satisfies Actions;
