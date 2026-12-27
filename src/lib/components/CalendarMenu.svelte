<!--
	Kleines Fenster direkt an einem Eintrag im Kalender, geöffnet per Klick.
	Für Wünsche und einmalige Schulden gleich:
	Vorläufig (gestrichelt): Behalten · Zurück in den Playground · Bearbeiten
	Gespeichert:            Zurück in den Playground · Bearbeiten · Löschen
	Die Knöpfe speichern sofort (ein Klick ist eine bewusste Entscheidung).
	Ziehen bleibt dagegen vorläufig, bis man unten auf "Speichern" klickt.
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import { formatCents, formatDate } from '../format';

	interface Props {
		kind: 'wish' | 'debt';
		item: { id: number; title: string; amountCents: number };
		date: string; // Tag, an dem der Eintrag gerade im Kalender liegt
		draft: boolean; // nur vorläufig dort, noch nicht gespeichert
		savedDate: string | null; // gespeichertes Datum (null = gespeichert im Playground)
		anchor: DOMRect; // wo der angeklickte Eintrag auf dem Bildschirm liegt
		onKept: () => void; // vorläufige Verschiebung gespeichert
		onBack: () => void; // vorläufig zurück in den Playground (nichts zu speichern)
		onEdit: () => void; // Karte im Playground öffnen
		onDone: () => void; // etwas wurde gespeichert oder gelöscht
		onClose: () => void;
	}

	let {
		kind,
		item,
		date,
		draft,
		savedDate,
		anchor,
		onKept,
		onBack,
		onEdit,
		onDone,
		onClose
	}: Props = $props();

	// Wünsche und Schulden unterscheiden sich nur in den Namen der Felder und Aktionen
	const changesField = $derived(kind === 'wish' ? 'changes' : 'debtChanges');
	const deleteAction = $derived(kind === 'wish' ? '?/deleteWish' : '?/deleteDebt');
	const idField = $derived(kind === 'wish' ? 'wishId' : 'debtId');
	const backLabel = $derived(
		kind === 'wish' ? 'Zurück in die Wunschliste' : 'Zurück zu den offenen Zahlungen'
	);

	// Unter dem Eintrag anzeigen; wenn unten kein Platz ist, darüber
	const below = $derived(anchor.bottom + 190 < window.innerHeight);
	const style = $derived(
		`left: ${Math.min(anchor.left, window.innerWidth - 280)}px; ` +
			(below ? `top: ${anchor.bottom + 4}px` : `bottom: ${window.innerHeight - anchor.top + 4}px`)
	);

	// Nach dem Speichern im Hintergrund: Daten neu laden, dann Bescheid geben
	function after(done: () => void): SubmitFunction {
		return () =>
			async ({ result, update }) => {
				await update();
				if (result.type === 'success') done();
			};
	}

	// Löschen mit Sicherheitsabfrage: erster Klick fragt, zweiter Klick löscht
	let deleteArmed = $state(false);
	function armDelete(event: MouseEvent) {
		if (deleteArmed) return;
		event.preventDefault();
		deleteArmed = true;
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') onClose();
	}
</script>

<svelte:window onkeydown={onKeydown} />

<!-- Unsichtbare Fläche: ein Klick daneben schließt das Fenster -->
<button type="button" class="hintergrund" aria-label="Schließen" onclick={onClose}></button>

<div class="menue" {style} role="dialog" aria-label="{item.title} im Kalender">
	<p class="kopf">
		<strong>{item.title}</strong>
		{formatCents(item.amountCents)}
	</p>
	<p class="ort">
		{draft ? `vorläufig am ${formatDate(date)}, noch nicht gespeichert` : `am ${formatDate(date)}`}
	</p>

	{#if draft}
		<!-- Behalten: nur diesen einen Eintrag an diesem Tag speichern -->
		<form method="POST" action="?/saveDates" use:enhance={after(onKept)}>
			<input type="hidden" name={changesField} value={JSON.stringify({ [item.id]: date })} />
			<button type="submit" class="haupt">Behalten</button>
		</form>
	{/if}

	{#if draft && savedDate === null}
		<!-- War nie gespeichert eingeplant: einfach den Entwurf wegnehmen -->
		<button type="button" onclick={onBack}>{backLabel}</button>
	{:else}
		<form method="POST" action="?/saveDates" use:enhance={after(onDone)}>
			<input type="hidden" name={changesField} value={JSON.stringify({ [item.id]: null })} />
			<button type="submit">{backLabel}</button>
		</form>
	{/if}

	<button type="button" onclick={onEdit}>Bearbeiten</button>

	{#if !draft}
		<form method="POST" action={deleteAction} use:enhance={after(onDone)}>
			<input type="hidden" name={idField} value={item.id} />
			<button type="submit" class="loeschen" class:scharf={deleteArmed} onclick={armDelete}>
				{deleteArmed ? 'Wirklich löschen?' : 'Löschen'}
			</button>
		</form>
	{/if}
</div>

<style>
	.hintergrund {
		position: fixed;
		inset: 0;
		border: 0;
		background: transparent;
		z-index: 4;
		cursor: default;
	}
	.menue {
		position: fixed;
		z-index: 5;
		width: 16rem;
		display: grid;
		gap: 0.35rem;
		padding: 0.6rem 0.7rem;
		background: #fff;
		border: 1px solid #ccc;
		border-radius: 8px;
		box-shadow: 0 6px 18px rgba(0, 0, 0, 0.15);
		font-family: system-ui, sans-serif;
		font-size: 0.9rem;
	}
	p {
		margin: 0;
	}
	.kopf {
		display: flex;
		justify-content: space-between;
		gap: 0.5rem;
	}
	.ort {
		color: #666;
		font-size: 0.8rem;
		margin-bottom: 0.2rem;
	}
	form {
		display: contents;
	}
	button {
		font: inherit;
		padding: 0.35rem 0.6rem;
		text-align: left;
		cursor: pointer;
	}
	.haupt {
		font-weight: 600;
	}
	.loeschen {
		color: #c0392b;
	}
	.loeschen.scharf {
		background: #c0392b;
		color: #fff;
		border-color: #c0392b;
	}
</style>
