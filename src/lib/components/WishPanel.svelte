<!--
	Ein aufgeklappter Wunsch im Playground: das Formular zum Bearbeiten und ganz unten Löschen.
	Geöffnet per Klick auf den Wunsch, im Playground oder im Kalender.
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import { formatDate } from '../format';
	import type { WishEdit } from '../calc/drafts';
	import WishForm from './WishForm.svelte';

	interface Props {
		saved: {
			id: number;
			title: string;
			amountCents: number;
			color: string;
			urgency: number;
			date: string | null;
		};
		shownDate: string | null; // Datum, wie es gerade aussieht (auch vorläufig verschoben)
		onPreview: (edit: WishEdit | null) => void;
		onDone: () => void; // gespeichert oder gelöscht: Karte zuklappen
		onClose: () => void;
	}

	let { saved, shownDate, onPreview, onDone, onClose }: Props = $props();

	// Wo liegt der Wunsch gerade? Vorläufig verschoben wird dazugesagt.
	const where = $derived.by(() => {
		const place = shownDate ? `im Kalender am ${formatDate(shownDate)}` : 'im Playground';
		return shownDate === saved.date ? place : `vorläufig ${place}, noch nicht gespeichert`;
	});

	// Löschen mit Sicherheitsabfrage: erster Klick fragt, zweiter Klick (innerhalb 4 s) löscht
	let deleteArmed = $state(false);
	function armDelete(event: MouseEvent) {
		if (deleteArmed) return;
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
		<strong>{saved.title}</strong>
		<span class="ort">{where}</span>
		<button type="button" class="schliessen" onclick={onClose} aria-label="Karte schließen"
			>×</button
		>
	</header>

	<WishForm {saved} {onPreview} {onDone} onCancel={onClose} />

	<footer>
		<form method="POST" action="?/deleteWish" use:enhance={afterDelete}>
			<input type="hidden" name="wishId" value={saved.id} />
			<button type="submit" class="loeschen" class:scharf={deleteArmed} onclick={armDelete}>
				{deleteArmed ? 'Wirklich löschen?' : 'Wunsch löschen'}
			</button>
		</form>
	</footer>
</article>

<style>
	.karte {
		display: grid;
		gap: 0.6rem;
		max-width: 28rem;
		margin-top: 0.75rem;
		padding: 0.8rem 1rem;
		border: 1px solid #ddd;
		border-radius: 8px;
		background: #fff;
	}
	header {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
	}
	.ort {
		flex: 1;
		font-size: 0.8rem;
		color: #666;
	}
	.schliessen {
		border: none;
		background: none;
		font-size: 1.2rem;
		line-height: 1;
		cursor: pointer;
		padding: 0 0.2rem;
	}
	footer {
		display: flex;
		justify-content: flex-end;
		padding-top: 0.5rem;
		border-top: 1px solid #eee;
	}
	.loeschen {
		font: inherit;
		font-size: 0.85rem;
		padding: 0.3rem 0.7rem;
		color: #c0392b;
	}
	.loeschen.scharf {
		background: #c0392b;
		color: #fff;
		border-color: #c0392b;
	}
</style>
