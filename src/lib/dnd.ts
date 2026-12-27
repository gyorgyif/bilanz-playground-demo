// Drag and Drop mit Pragmatic drag and drop (Atlassian).
// Drei "Actions": kleine Funktionen, die Svelte mit use:… an ein HTML-Element hängt.
// Sie kümmern sich NUR ums Ziehen. Was beim Ablegen passiert, entscheidet die Seite (onDrop…).
//
// Gezogen werden können Wünsche (wishId) und einmalige Schulden (debtId).
// Beide funktionieren gleich: auf einen Tag ziehen, zurück in den Playground ziehen.

import type { Action } from 'svelte/action';
import {
	draggable,
	dropTargetForElements
} from '@atlaskit/pragmatic-drag-and-drop/element/adapter';
import { autoScrollForElements } from '@atlaskit/pragmatic-drag-and-drop-auto-scroll/element';

type DragData = { wishId: number } | { debtId: number };

function readDrag(data: Record<string | symbol, unknown>): DragData | null {
	if (typeof data.wishId === 'number') return { wishId: data.wishId };
	if (typeof data.debtId === 'number') return { debtId: data.debtId };
	return null;
}

// Gemeinsamer Teil: Element ziehbar machen. Während des Ziehens hat es die Klasse "zieht".
function makeDraggable(element: HTMLElement, getData: () => DragData) {
	return draggable({
		element,
		getInitialData: () => getData(),
		onDragStart: () => element.classList.add('zieht'),
		onDrop: () => element.classList.remove('zieht')
	});
}

// Macht einen Wunsch ziehbar
export const draggableWish: Action<HTMLElement, number> = (element, wishId) => {
	let id = wishId;
	const cleanup = makeDraggable(element, () => ({ wishId: id }));
	return { update: (newId) => (id = newId), destroy: cleanup };
};

// Macht eine Schuld ziehbar. null = nicht ziehbar (Ratenzahlung)
export const draggableDebt: Action<HTMLElement, number | null> = (element, debtId) => {
	if (debtId === null) return;
	let id = debtId;
	const cleanup = makeDraggable(element, () => ({ debtId: id }));
	return { update: (newId) => (id = newId ?? id), destroy: cleanup };
};

// Was eine Ablagefläche annimmt: nur das, wofür sie eine Funktion hat
interface DropHandlers {
	onDrop?: (wishId: number) => void; // Wunsch
	onDropDebt?: (debtId: number) => void; // einmalige Schuld
}

function accepts(handlers: DropHandlers, drag: DragData | null): boolean {
	if (drag === null) return false;
	return 'wishId' in drag ? handlers.onDrop !== undefined : handlers.onDropDebt !== undefined;
}

// Macht ein Element zur Ablagefläche. Solange etwas Passendes darüber schwebt,
// bekommt es die Klasse "ziel".
export const dropZone: Action<HTMLElement, DropHandlers> = (element, params) => {
	let current = params;
	const cleanup = dropTargetForElements({
		element,
		canDrop: ({ source }) => accepts(current, readDrag(source.data)),
		onDragEnter: () => element.classList.add('ziel'),
		onDragLeave: () => element.classList.remove('ziel'),
		onDrop: ({ source }) => {
			element.classList.remove('ziel');
			const drag = readDrag(source.data);
			if (drag === null) return;
			if ('wishId' in drag) current.onDrop?.(drag.wishId);
			else current.onDropDebt?.(drag.debtId);
		}
	});
	return {
		update: (newParams) => (current = newParams),
		destroy: cleanup
	};
};

// Scrollt einen Bereich automatisch, wenn man beim Ziehen an seinen Rand kommt
export const autoScroll: Action<HTMLElement> = (element) => {
	const cleanup = autoScrollForElements({ element });
	return { destroy: cleanup };
};
