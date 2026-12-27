// Beispieldaten der Demo in die Datenbank schreiben. Löscht vorher ALLES, was darin steht.
// Darum läuft das nur, wenn in der .env ausdrücklich DEMO_MODE="true" steht.

import { DEMO_MODE } from '$app/env/private';
import { buildDemoData } from '../demo/demoData';
import { db } from './db';
import {
	balanceChecks,
	debts,
	expenses,
	oneOffItems,
	plans,
	recurringItems,
	wishes
} from './db/schema';

export const isDemo: boolean = DEMO_MODE;

export async function resetDemoData(today: string) {
	if (!isDemo) throw new Error('Beispieldaten gibt es nur im Demo-Modus.');
	const data = buildDemoData(today);

	// Eine Transaktion: Andere Besucher sehen nie einen halb gefüllten Kalender
	await db.transaction(async (tx) => {
		await tx.delete(expenses);
		await tx.delete(balanceChecks);
		await tx.delete(plans); // löscht Fixposten, Wünsche und Zahlungen des Plans mit

		const [plan] = await tx.insert(plans).values(data.plan).returning({ id: plans.id });
		const withPlan = <T extends object>(rows: T[]) => rows.map((r) => ({ ...r, planId: plan.id }));
		await tx.insert(recurringItems).values(withPlan(data.recurringItems));
		await tx.insert(oneOffItems).values(withPlan(data.oneOffItems));
		await tx.insert(wishes).values(withPlan(data.wishes));
		await tx.insert(debts).values(withPlan(data.debts));
		await tx.insert(expenses).values(data.expenses);
	});
}
