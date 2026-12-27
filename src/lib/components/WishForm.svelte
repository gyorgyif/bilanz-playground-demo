<!--
	Formular für einen Wunsch, im Playground an zwei Stellen:
	- "Neuer Wunsch" (ohne saved): anlegen
	- in der aufgeklappten Karte (mit saved): Bezeichnung, Betrag, Farbe und Dringlichkeit ändern
	Kein Datum: Eingeplant wird nur durch Ziehen in den Kalender.
	Die Farbfelder sind Radio-Knöpfe: ein Klick wählt Farbe und Dringlichkeit zugleich.
	Speichern schickt das Formular im Hintergrund ab (enhance), der Playground bleibt offen.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import { WISH_COLORS, WISH_COLOR_NAMES, URGENCY_LABELS } from '../wishColors';
	import { centsToInput, parseEuroToCents } from '../money';
	import type { WishEdit } from '../calc/drafts';

	// Der gespeicherte Wunsch (nur beim Bearbeiten)
	interface SavedWish {
		id: number;
		title: string;
		amountCents: number;
		color: string;
		urgency: number;
	}

	interface Props {
		saved?: SavedWish; // gesetzt = bearbeiten, leer = neu anlegen
		onPreview?: (edit: WishEdit | null) => void; // Änderung vorläufig zeigen, null = keine
		onDone: () => void; // erfolgreich gespeichert
		onCancel: () => void; // Abbrechen: alles bleibt beim Alten, Formular bzw. Karte zu
	}

	let { saved, onPreview, onDone, onCancel }: Props = $props();
	const editing = $derived(saved !== undefined);

	let title = $state('');
	let amount = $state('');
	let swatch = $state(''); // z.B. "orange-3" = Farbe orange, Dringlichkeit 3
	let error = $state<string | null>(null);

	function fillFromSaved() {
		title = saved?.title ?? '';
		amount = saved ? centsToInput(saved.amountCents) : '';
		swatch = saved ? `${saved.color}-${saved.urgency}` : '';
		error = null;
	}
	// Neu füllen, wenn sich der gespeicherte Wunsch wirklich ändert. Verglichen werden die Werte
	// als Text, nicht das Objekt (die Seite reicht beim Neuzeichnen oft ein neues Objekt herein).
	const savedKey = $derived(
		saved ? [saved.id, saved.title, saved.amountCents, saved.color, saved.urgency].join('|') : ''
	);
	$effect(() => {
		void savedKey;
		untrack(fillFromSaved);
	});

	// Was gerade in den Feldern steht (null = unvollständig oder ungültig)
	const edit = $derived.by((): WishEdit | null => {
		const cents = parseEuroToCents(amount);
		const [color, rawUrgency] = swatch.split('-');
		const urgency = Number(rawUrgency);
		if (!title.trim() || !cents || cents <= 0 || !color || ![1, 2, 3].includes(urgency))
			return null;
		return { title: title.trim(), amountCents: cents, color, urgency };
	});

	const changed = $derived(
		edit !== null &&
			saved !== undefined &&
			(edit.title !== saved.title ||
				edit.amountCents !== saved.amountCents ||
				edit.color !== saved.color ||
				edit.urgency !== saved.urgency)
	);

	// Änderung sofort im Playground und Kalender zeigen (nur beim Bearbeiten).
	// untrack: nur auf die Eingaben reagieren, nicht auf onPreview selbst (sonst Endlosschleife).
	$effect(() => {
		const current = changed ? edit : null;
		untrack(() => onPreview?.(current));
		return () => untrack(() => onPreview?.(null));
	});

	const submit: SubmitFunction = () => {
		return async ({ result, update }) => {
			if (result.type === 'failure') {
				error = (result.data?.error as string) ?? 'Speichern hat nicht geklappt.';
				return;
			}
			await update({ reset: false });
			if (result.type === 'success') {
				if (!editing) fillFromSaved(); // neues Formular wieder leer
				onDone();
			}
		};
	};
</script>

<form
	method="POST"
	action={editing ? '?/updateWish' : '?/createWish'}
	class="formular"
	class:eingebettet={editing}
	use:enhance={submit}
>
	{#if error}
		<p class="fehler">{error}</p>
	{/if}
	{#if saved}
		<input type="hidden" name="wishId" value={saved.id} />
	{/if}

	<label>
		Bezeichnung
		<input name="title" bind:value={title} placeholder="z.B. Retinaldehyd-Creme" required />
	</label>

	<label>
		Betrag in €
		<input
			name="amount"
			bind:value={amount}
			inputmode="decimal"
			placeholder="z.B. 34,90"
			required
		/>
	</label>

	<fieldset>
		<legend>Farbe und Dringlichkeit</legend>
		<div class="farbtabelle">
			<span></span>
			{#each URGENCY_LABELS as label (label)}
				<span class="kopf">{label}</span>
			{/each}
			{#each WISH_COLOR_NAMES as color (color)}
				<span class="farbname">{color}</span>
				{#each WISH_COLORS[color] as shade, i (i)}
					<label class="feld" title="{color}, {URGENCY_LABELS[i]}">
						<input type="radio" name="swatch" value="{color}-{i + 1}" bind:group={swatch} />
						<span style="background: {shade}"></span>
					</label>
				{/each}
			{/each}
		</div>
	</fieldset>

	<!-- Immer beide Knöpfe: Speichern ist ausgegraut, solange nichts geändert ist;
	     Abbrechen lässt alles beim Alten und klappt zu -->
	<div class="knoepfe">
		<button type="submit" class="speichern" disabled={editing && !changed}>Speichern</button>
		<button
			type="button"
			onclick={() => {
				fillFromSaved();
				onCancel();
			}}>Abbrechen</button
		>
	</div>
</form>

<style>
	.formular {
		display: grid;
		gap: 0.75rem;
		max-width: 28rem;
		padding: 1rem;
		background: #f6f6f6;
		border-radius: 6px;
	}
	label {
		display: grid;
		gap: 0.25rem;
		font-size: 0.9rem;
	}
	fieldset {
		border: none;
		padding: 0;
		margin: 0;
		font-size: 0.9rem;
	}
	legend {
		margin-bottom: 0.35rem;
	}
	.farbtabelle {
		display: grid;
		grid-template-columns: auto repeat(3, 3.5rem);
		gap: 0.3rem 0.5rem;
		align-items: center;
	}
	.kopf {
		font-size: 0.75rem;
		color: #666;
		text-align: center;
	}
	.farbname {
		font-size: 0.8rem;
		color: #666;
	}
	.feld {
		display: block;
		cursor: pointer;
	}
	/* Der eigentliche Radio-Knopf ist unsichtbar, aber per Tastatur erreichbar */
	.feld input {
		position: absolute;
		opacity: 0;
		width: 1px;
		height: 1px;
	}
	.feld span {
		display: block;
		height: 1.6rem;
		border-radius: 4px;
		border: 2px solid transparent;
	}
	.feld input:checked + span {
		border-color: #222;
		box-shadow: 0 0 0 2px #fff inset;
	}
	.feld input:focus-visible + span {
		outline: 2px solid #4a7bd0;
		outline-offset: 2px;
	}
	input:not([type='radio']),
	button {
		font: inherit;
		padding: 0.35rem 0.5rem;
	}
	.knoepfe {
		display: flex;
		gap: 0.5rem;
	}
	.speichern:disabled {
		font-weight: normal;
		opacity: 0.5;
		cursor: default;
	}
	.speichern {
		font-weight: 600;
	}
	/* In der Karte ohne eigenen grauen Kasten */
	.eingebettet {
		padding: 0;
		background: none;
	}
	.fehler {
		color: #c0392b;
		margin: 0;
	}
</style>
