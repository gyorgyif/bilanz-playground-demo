// Gemeinsame Datenbank-Helfer für Fixposten, genutzt von /fixposten und /fixposten/[art]/[id].
// Wie ein Concern oder Service-Objekt bei Rails: Code, den mehrere Seiten brauchen.

import { asc } from 'drizzle-orm';
import { db } from './db';
import { plans, recurringItems, oneOffItems } from './db/schema';
import type { FixedItemValues } from '../forms/fixedItem';

// Vorerst gibt es nur einen Plan: den mit der kleinsten id
export async function currentPlan() {
	const [plan] = await db.select().from(plans).orderBy(asc(plans.id)).limit(1);
	return plan ?? null;
}

// Legt einen Fixposten in der passenden Tabelle an:
// einmalig → one_off_items, monatlich/alle 2 Wochen → recurring_items
export async function insertFixedItem(planId: number, v: FixedItemValues) {
	if (v.repeat === 'once') {
		await db.insert(oneOffItems).values({
			planId,
			title: v.title,
			amountCents: v.amountCents,
			date: v.date,
			category: v.category
		});
	} else {
		await db.insert(recurringItems).values({
			planId,
			title: v.title,
			amountCents: v.amountCents,
			frequency: v.repeat,
			startDate: v.date,
			endDate: v.endDate,
			category: v.category
		});
	}
}
