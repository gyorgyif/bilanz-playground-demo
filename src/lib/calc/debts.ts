// Schulden: Raten aus einem Ratenplan erzeugen und den Stand einer Schuld berechnen.
// Reine Funktionen ohne Datenbank, damit sie sich einfach testen lassen.

import type { IsoDate } from './dates';
import { nthMonthlyDate } from './recurrence';

export interface InstallmentPlan {
	totalCents: number; // ursprünglicher Betrag der Schuld
	monthlyRateCents: number; // Monatsrate, größer als 0
	firstRateDate: IsoDate; // Datum der ersten Rate
}

export interface Payment {
	date: IsoDate;
	amountCents: number; // positiv
}

// Alle Raten eines Ratenplans, monatlich ab der ersten Rate, bis die Schuld bezahlt ist.
// Die letzte Rate ist nur noch der Rest (z.B. 20.000 € mit 450 € im Monat:
// 44 Raten à 450 € und eine letzte von 200 €).
export function installmentPayments(plan: InstallmentPlan): Payment[] {
	if (plan.monthlyRateCents <= 0 || plan.totalCents <= 0) return [];
	const count = Math.ceil(plan.totalCents / plan.monthlyRateCents);
	const payments: Payment[] = [];
	for (let i = 0; i < count; i++) {
		const isLast = i === count - 1;
		payments.push({
			date: nthMonthlyDate(plan.firstRateDate, i),
			amountCents: isLast ? plan.totalCents - plan.monthlyRateCents * i : plan.monthlyRateCents
		});
	}
	return payments;
}

export interface DebtProgress {
	paidCents: number; // bis einschließlich heute getilgt
	restCents: number; // noch offen, nie unter 0
	percent: number; // getilgt in Prozent, 0 bis 100 (für den Fortschrittsbalken)
}

// Stand einer Schuld am Tag today: Was bis dahin bezahlt wurde, zählt als getilgt.
// Künftige Tilgungen (auch geplante Raten) zählen noch nicht.
export function debtProgress(
	totalCents: number,
	payments: Payment[],
	today: IsoDate
): DebtProgress {
	const paid = payments.filter((p) => p.date <= today).reduce((sum, p) => sum + p.amountCents, 0);
	const paidCents = Math.min(paid, totalCents);
	return {
		paidCents,
		restCents: totalCents - paidCents,
		percent: totalCents > 0 ? Math.round((paidCents / totalCents) * 100) : 100
	};
}

export interface DebtForCalc {
	id: number;
	kind: 'one_off' | 'installments';
	originalAmountCents: number;
	monthlyRateCents: number | null;
	firstRateDate: IsoDate | null;
	date: IsoDate | null; // nur einmalig: der Tag, auf den sie gezogen wurde (null = im Playground)
}

// Alle Tilgungen einer Schuld, egal welcher Art:
// einmalig → der ganze Betrag an dem Tag, auf den sie gezogen wurde (wie ein Wunsch),
// Ratenzahlung → die Raten aus dem Ratenplan (keine, solange es keinen Plan gibt).
export function paymentsOfDebt(debt: DebtForCalc): Payment[] {
	if (debt.kind === 'installments') {
		if (debt.monthlyRateCents === null || debt.firstRateDate === null) return [];
		return installmentPayments({
			totalCents: debt.originalAmountCents,
			monthlyRateCents: debt.monthlyRateCents,
			firstRateDate: debt.firstRateDate
		});
	}
	return debt.date === null ? [] : [{ date: debt.date, amountCents: debt.originalAmountCents }];
}

// Eine Schuld, wie sie gerade im Formular steht und noch nicht gespeichert ist
// (beim Anlegen oder Bearbeiten). Lebt nur im Browser.
export interface DebtDraft {
	name: string;
	originalAmountCents: number;
	color: string;
	monthlyRateCents: number | null; // nur bei Ratenzahlung
	firstRateDate: IsoDate | null; // nur bei Ratenzahlung
}

// Schulden mit den Entwürfen darüber gelegt.
// edited = true markiert Schulden, die gerade bearbeitet, aber noch nicht gespeichert sind
// (wie bei den Wünschen; "draft" heißt dort: vorläufig auf einen anderen Tag gezogen).
export function applyDebtDrafts<D extends DebtForCalc>(
	debts: D[],
	drafts: Record<number, DebtDraft>
): (D & { edited: boolean })[] {
	return debts.map((debt) => {
		const draft = drafts[debt.id];
		return draft ? { ...debt, ...draft, edited: true } : { ...debt, edited: false };
	});
}

// Eine neue Schuld mit Ratenzahlung aus dem Formular, als vorläufige Schuld für den Kalender
// (id -1 gibt es in der Datenbank nie)
export function newDebtAsDraft(draft: DebtDraft) {
	return { id: -1, kind: 'installments' as const, date: null, edited: true, ...draft };
}

export interface DebtCalendarEntry {
	date: IsoDate;
	debtId: number;
	name: string;
	color: string; // Farbe der Schuld, damit der Eintrag im Kalender aussieht wie ihr Feld
	amountCents: number; // positiv
	draft: boolean; // vorläufig (bearbeitet oder verschoben, noch nicht gespeichert)
	movable: boolean; // einmalige Schuld: lässt sich verschieben, anklicken, zurückziehen
}

// Alle Tilgungen aller Schulden als Einträge für die Kalenderspalte "Tilgungen"
export function debtCalendarEntries(
	debts: (DebtForCalc & { name: string; color: string; edited?: boolean; draft?: boolean })[]
): DebtCalendarEntry[] {
	return debts.flatMap((debt) =>
		paymentsOfDebt(debt).map((p) => ({
			date: p.date,
			debtId: debt.id,
			name: debt.name,
			color: debt.color,
			amountCents: p.amountCents,
			draft: (debt.edited ?? false) || (debt.draft ?? false),
			movable: debt.kind === 'one_off'
		}))
	);
}
