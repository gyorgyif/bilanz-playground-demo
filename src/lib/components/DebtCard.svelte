<!--
	Eine aufgeklappte Schuld im Playground: Stand (ursprünglich, getilgt, Rest, Balken)
	und darunter gleich das Formular zum Bearbeiten. Ganz unten: Schuld löschen.
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import { formatCents } from '../format';
	import { debtProgress, type DebtDraft, type Payment } from '../calc/debts';
	import type { DebtKind } from '../forms/debt';
	import DebtForm from './DebtForm.svelte';

	interface Debt {
		id: number;
		kind: DebtKind;
		name: string;
		originalAmountCents: number;
		color: string;
		monthlyRateCents: number | null;
		firstRateDate: string | null;
	}

	interface Props {
		saved: Debt; // die Schuld, wie sie gespeichert ist
		shown: { name: string; originalAmountCents: number }; // wie sie gerade aussieht (mit Entwurf)
		payments: Payment[]; // alle Tilgungen, wie sie gerade aussehen (auch künftige)
		today: string;
		onPreview: (draft: DebtDraft | null) => void;
		onDone: () => void; // gespeichert oder gelöscht: Karte zuklappen
		onClose: () => void; // Abbrechen: Karte zu, nichts geändert
	}

	let { saved, shown, payments, today, onPreview, onDone, onClose }: Props = $props();

	const progress = $derived(debtProgress(shown.originalAmountCents, payments, today));

	// Löschen mit Sicherheitsabfrage: Der erste Klick fragt "Wirklich löschen?",
	// erst der zweite Klick innerhalb von 4 Sekunden löscht.
	let deleteArmed = $state(false);
	function armDelete(event: MouseEvent) {
		if (deleteArmed) return; // zweiter Klick: Formular wird abgeschickt
		event.preventDefault();
		deleteArmed = true;
		setTimeout(() => (deleteArmed = false), 4000);
	}
	const afterDelete: SubmitFunction = () => {
		return async ({ result, update }) => {
			await update();
			if (result.type === 'success') onDone();
		};
	};
</script>

<article class="karte">
	<header>
		<strong>{shown.name}</strong>
		<span class="art" class:raten={saved.kind === 'installments'}>
			{saved.kind === 'installments' ? 'in Raten' : 'einmalig'}
		</span>
	</header>

	<dl>
		<div>
			<dt>ursprünglich</dt>
			<dd>{formatCents(shown.originalAmountCents)}</dd>
		</div>
		<div>
			<dt>bezahlt</dt>
			<dd>{formatCents(progress.paidCents)}</dd>
		</div>
		<div>
			<dt>Rest</dt>
			<dd>{formatCents(progress.restCents)}</dd>
		</div>
	</dl>

	<div
		class="balken"
		role="progressbar"
		aria-label="bezahlt"
		aria-valuenow={progress.percent}
		aria-valuemin="0"
		aria-valuemax="100"
	>
		<div style="width: {progress.percent}%"></div>
	</div>

	<DebtForm {saved} {onPreview} {onDone} onCancel={onClose} />

	{#if saved.kind === 'one_off'}
		<p class="hinweis">Einplanen: das Feld auf einen Tag im Kalender ziehen, wie einen Wunsch.</p>
	{/if}

	<footer>
		<form method="POST" action="?/deleteDebt" use:enhance={afterDelete}>
			<input type="hidden" name="debtId" value={saved.id} />
			<button type="submit" class="loeschen" class:scharf={deleteArmed} onclick={armDelete}>
				{deleteArmed ? 'Wirklich löschen?' : 'Zahlung löschen'}
			</button>
		</form>
	</footer>
</article>

<style>
	.karte {
		display: grid;
		gap: 0.6rem;
		max-width: 28rem;
		padding: 0.8rem 1rem;
		border: 1px solid #ddd;
		border-radius: 8px;
		background: #fff;
	}
	header {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 0.5rem;
	}
	.art {
		font-size: 0.75rem;
		color: #3d5a80;
		border: 1px solid #3d5a80;
		border-radius: 10px;
		padding: 0 0.5rem;
		white-space: nowrap;
	}
	.art.raten {
		color: #fff;
		background: #3d5a80;
	}
	dl {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.4rem;
		margin: 0;
		font-size: 0.85rem;
	}
	dt {
		color: #666;
	}
	dd {
		margin: 0;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	.balken {
		height: 0.5rem;
		background: #e8e8e8;
		border-radius: 4px;
		overflow: hidden;
	}
	.balken div {
		height: 100%;
		background: #2e7d4f;
	}
	.hinweis {
		margin: 0;
		font-size: 0.8rem;
		color: #666;
	}
	/* Unterste Zeile: Löschen rechts, mit Abstand zum Formular */
	footer {
		display: flex;
		justify-content: flex-end;
		padding-top: 0.5rem;
		border-top: 1px solid #eee;
	}
	button {
		font: inherit;
		padding: 0.3rem 0.7rem;
	}
	.loeschen {
		font-size: 0.85rem;
		color: #c0392b;
	}
	.loeschen.scharf {
		background: #c0392b;
		color: #fff;
		border-color: #c0392b;
	}
</style>
