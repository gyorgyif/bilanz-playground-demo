<!--
	Formular für eine Schuld, im Playground an zwei Stellen:
	- "Neue Zahlung" (mode create): fragt gleich einmalig oder Ratenzahlung
	- in der aufgeklappten Karte (mode edit): Bezeichnung, Betrag, Farbe und bei Ratenzahlung
	  Monatsrate und erste Rate. Die Art bleibt (zum Wechseln löschen und neu anlegen).
	Jede gültige Änderung erscheint sofort vorläufig (gestrichelt) im Kalender. Speichern schickt
	das Formular im Hintergrund ab (enhance), der Playground bleibt dabei offen.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import { WISH_COLORS, WISH_COLOR_NAMES } from '../wishColors';
	import { formatCents, formatMonth } from '../format';
	import { centsToInput, parseEuroToCents } from '../money';
	import { installmentPayments, type DebtDraft } from '../calc/debts';
	import type { DebtKind } from '../forms/debt';

	// Die gespeicherte Schuld (nur beim Bearbeiten)
	interface SavedDebt {
		id: number;
		kind: DebtKind;
		name: string;
		originalAmountCents: number;
		color: string;
		monthlyRateCents: number | null;
		firstRateDate: string | null;
	}

	interface Props {
		saved?: SavedDebt; // gesetzt = bearbeiten, leer = neu anlegen
		newKind?: DebtKind; // beim Anlegen: in welchem Bereich (einmalig oder in Raten)
		onPreview: (draft: DebtDraft | null) => void; // Entwurf für den Kalender, null = keiner
		onDone: () => void; // erfolgreich gespeichert
		onCancel: () => void; // Abbrechen: alles bleibt beim Alten, Formular bzw. Karte zu
	}

	let { saved, newKind = 'one_off', onPreview, onDone, onCancel }: Props = $props();
	const editing = $derived(saved !== undefined);

	// Die Felder. Startwerte: die gespeicherte Schuld bzw. leer.
	let kind = $state('');
	let name = $state('');
	let amount = $state('');
	let color = $state('');
	let rate = $state('');
	let firstRateDate = $state('');
	let error = $state<string | null>(null);

	function fillFromSaved() {
		kind = saved?.kind ?? newKind;
		name = saved?.name ?? '';
		amount = saved ? centsToInput(saved.originalAmountCents) : '';
		color = saved?.color ?? '';
		rate = saved?.monthlyRateCents != null ? centsToInput(saved.monthlyRateCents) : '';
		firstRateDate = saved?.firstRateDate ?? '';
		error = null;
	}
	// Neu füllen, wenn sich die gespeicherte Schuld wirklich ändert (z.B. nach dem Speichern).
	// Verglichen werden die Werte als Text, nicht das Objekt: Die Seite reicht beim Neuzeichnen
	// oft ein neues Objekt mit denselben Werten herein, und das darf deine Eingaben nicht löschen.
	const savedKey = $derived(
		saved
			? [
					saved.id,
					saved.name,
					saved.originalAmountCents,
					saved.color,
					saved.monthlyRateCents,
					saved.firstRateDate
				].join('|')
			: ''
	);
	$effect(() => {
		void savedKey; // nur davon hängt der Effekt ab
		untrack(fillFromSaved);
	});

	// Was gerade in den Feldern steht, als Entwurf (null = unvollständig oder ungültig)
	const draft = $derived.by((): DebtDraft | null => {
		const total = parseEuroToCents(amount);
		if (!total || total <= 0 || !color) return null;
		if (kind === 'installments') {
			const rateCents = parseEuroToCents(rate);
			if (!rateCents || rateCents <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(firstRateDate)) return null;
			return {
				name: name.trim() || 'Neue Zahlung',
				originalAmountCents: total,
				color,
				monthlyRateCents: rateCents,
				firstRateDate
			};
		}
		if (kind === 'one_off') {
			return {
				name: name.trim() || 'Neue Zahlung',
				originalAmountCents: total,
				color,
				monthlyRateCents: null,
				firstRateDate: null
			};
		}
		return null;
	});

	// Weicht der Entwurf von der gespeicherten Schuld ab? (beim Anlegen: immer, sobald gültig)
	const changed = $derived(
		draft !== null &&
			(!saved ||
				draft.name !== saved.name ||
				draft.originalAmountCents !== saved.originalAmountCents ||
				draft.color !== saved.color ||
				draft.monthlyRateCents !== saved.monthlyRateCents ||
				draft.firstRateDate !== saved.firstRateDate)
	);

	// Der Seite Bescheid geben, damit Kalender und Feld sofort mitrechnen.
	// Verschwindet das Formular (Karte zu, "Neue Zahlung" zu), wird der Entwurf entfernt.
	// untrack: Der Effekt soll nur auf die Eingaben reagieren, nicht auf onPreview selbst.
	// Die Seite baut onPreview bei jedem Neuzeichnen neu; ohne untrack würde jede Meldung
	// ein Neuzeichnen auslösen, das wieder eine Meldung auslöst (Endlosschleife).
	$effect(() => {
		const current = changed ? draft : null;
		untrack(() => onPreview(current));
		return () => untrack(() => onPreview(null));
	});

	// Vorschau des Ratenplans: Anzahl Raten, letzte Rate, abbezahlt wann
	const planText = $derived.by(() => {
		if (kind !== 'installments') return null;
		if (draft === null || draft.monthlyRateCents === null || draft.firstRateDate === null) {
			return 'Betrag, Monatsrate und erste Rate eintragen.';
		}
		const rates = installmentPayments({
			totalCents: draft.originalAmountCents,
			monthlyRateCents: draft.monthlyRateCents,
			firstRateDate: draft.firstRateDate
		});
		const last = rates[rates.length - 1];
		const count = `${rates.length} ${rates.length === 1 ? 'Rate' : 'Raten'}`;
		const lastText =
			last.amountCents !== draft.monthlyRateCents
				? `, letzte Rate ${formatCents(last.amountCents)}`
				: '';
		return `${count}${lastText} – abbezahlt im ${formatMonth(last.date.slice(0, 7))}.`;
	});

	// Speichern im Hintergrund. Fehler bleiben im Formular stehen, deine Eingaben auch.
	const submit: SubmitFunction = () => {
		return async ({ result, update }) => {
			if (result.type === 'failure') {
				error = (result.data?.error as string) ?? 'Speichern hat nicht geklappt.';
				return;
			}
			await update({ reset: false });
			if (result.type === 'success') onDone();
		};
	};
</script>

<form
	method="POST"
	action={editing ? '?/updateDebt' : '?/createDebt'}
	class="formular"
	class:eingebettet={editing}
	use:enhance={submit}
>
	{#if error}
		<p class="fehler">{error}</p>
	{/if}
	{#if saved}
		<input type="hidden" name="debtId" value={saved.id} />
		<input type="hidden" name="kind" value={saved.kind} />
	{/if}

	<label>
		Bezeichnung
		<input name="name" bind:value={name} placeholder="z.B. Steuernachzahlung" required />
	</label>

	<label>
		Betrag in €
		<input
			name="amount"
			bind:value={amount}
			inputmode="decimal"
			placeholder="z.B. 1.500"
			required
		/>
	</label>

	<fieldset>
		<legend>Farbe</legend>
		<div class="farben">
			{#each WISH_COLOR_NAMES as c (c)}
				<label class="feld" title={c}>
					<input type="radio" name="color" value={c} bind:group={color} required />
					<span style="background: {WISH_COLORS[c][1]}"></span>
				</label>
			{/each}
		</div>
	</fieldset>

	{#if !editing}
		<!-- Die Art steht schon fest: Jeder Bereich im Playground hat sein eigenes Formular -->
		<input type="hidden" name="kind" value={kind} />
	{/if}

	{#if kind === 'installments'}
		<div class="ratenplan">
			<label>
				Monatsrate in €
				<input name="rate" bind:value={rate} inputmode="decimal" placeholder="z.B. 450" required />
			</label>
			<label>
				Erste Rate am
				<input type="date" name="firstRateDate" bind:value={firstRateDate} required />
			</label>
			<p class="vorschau">{planText}</p>
		</div>
	{/if}

	{#if changed}
		<p class="hinweis">Steht gestrichelt im Kalender, bis du speicherst.</p>
	{/if}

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
		display: grid;
		gap: 0.4rem;
		font-size: 0.9rem;
	}
	legend {
		margin-bottom: 0.35rem;
	}
	/* Farbfelder wie bei den Wünschen, nur eine Zeile (die mittlere Nuance) */
	.farben {
		display: flex;
		gap: 0.4rem;
	}
	.feld {
		display: block;
		cursor: pointer;
	}
	.feld input {
		position: absolute;
		opacity: 0;
		width: 1px;
		height: 1px;
	}
	.feld span {
		display: block;
		width: 2.5rem;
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
	/* Ratenplan direkt unter der Auswahl "Ratenzahlung" */
	.ratenplan {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		padding: 0.5rem;
		background: #fff;
		border-radius: 6px;
	}
	.ratenplan label {
		flex: 1 1 8rem;
	}
	.vorschau {
		flex-basis: 100%;
		margin: 0;
		font-size: 0.85rem;
		color: #444;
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
	.hinweis {
		margin: 0;
		font-size: 0.8rem;
		color: #8a6d00;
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
