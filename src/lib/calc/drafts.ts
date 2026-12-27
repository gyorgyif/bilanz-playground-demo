// Vorläufige Änderungen im Playground: "Wunsch X liegt jetzt am Tag Y" (oder wieder im Playground).
// Sie leben nur im Browser, bis gespeichert wird. Reine Funktionen, unabhängig davon,
// WIE gezogen wird (Maus, Touchpad, Finger, später vielleicht ein Knopf "Einplanen…").

import type { IsoDate } from './dates';

// wishId → neues Datum, null = zurück in den Playground
export type Drafts = Record<number, IsoDate | null>;

// Wünsche mit den vorläufigen Daten überlagern; draft = true heißt "noch nicht gespeichert"
export function applyDrafts<W extends { id: number; date: IsoDate | null }>(
	wishes: W[],
	drafts: Drafts
): (W & { draft: boolean })[] {
	return wishes.map((w) => {
		if (!(w.id in drafts)) return { ...w, draft: false };
		const date = drafts[w.id];
		return { ...w, date, draft: date !== w.date };
	});
}

// Einen Wunsch verschieben. Landet er wieder auf seinem gespeicherten Datum,
// ist es keine Änderung mehr und fällt aus den Entwürfen heraus.
export function moveWish(
	drafts: Drafts,
	wish: { id: number; date: IsoDate | null },
	to: IsoDate | null
): Drafts {
	const next = { ...drafts };
	if (to === wish.date) delete next[wish.id];
	else next[wish.id] = to;
	return next;
}

// Ein Wunsch, der gerade in seiner Karte bearbeitet und noch nicht gespeichert ist
export interface WishEdit {
	title: string;
	amountCents: number;
	color: string;
	urgency: number;
}

// Wünsche mit den Bearbeitungen darüber gelegt; edited = true heißt "noch nicht gespeichert"
export function applyWishEdits<W extends { id: number }>(
	wishes: W[],
	edits: Record<number, WishEdit>
): (W & { edited: boolean })[] {
	return wishes.map((w) =>
		edits[w.id] ? { ...w, ...edits[w.id], edited: true } : { ...w, edited: false }
	);
}
