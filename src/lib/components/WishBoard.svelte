<!--
	Die offenen Wünsche als Tabelle mit drei Spalten: dringend | bald | irgendwann.
	Jede Farbe ist eine Zeile; mehrere Wünsche gleicher Farbe und Nuance stapeln sich in ihrer Zelle.
	Die Tabelle wächst nur nach unten, nie zur Seite.
-->
<script lang="ts">
	import { WISH_COLOR_NAMES, URGENCY_LABELS } from '../wishColors';
	import WishCard from './WishCard.svelte';

	type Wish = {
		id: number;
		title: string;
		amountCents: number;
		color: string;
		urgency: number;
		draft?: boolean;
		edited?: boolean;
	};

	interface Props {
		wishes: Wish[];
		openWishId: number | null; // welcher Wunsch gerade aufgeklappt ist
		onSelect: (wishId: number) => void;
	}

	let { wishes, openWishId, onSelect }: Props = $props();

	// Dringend links: Spalten in der Reihenfolge 3, 2, 1
	const columns = [3, 2, 1];

	// Nur Farben, die auch Wünsche haben, in der Reihenfolge der Palette.
	// Farben, die es in der Palette nicht (mehr) gibt, landen am Ende.
	const rows = $derived.by(() => {
		const known = WISH_COLOR_NAMES as string[];
		const colors = [
			...known.filter((c) => wishes.some((w) => w.color === c)),
			...[...new Set(wishes.map((w) => w.color))].filter((c) => !known.includes(c))
		];
		return colors.map((color) => ({
			color,
			cells: columns.map((u) => wishes.filter((w) => w.color === color && w.urgency === u))
		}));
	});
</script>

<div class="tabelle">
	{#each columns as u (u)}
		<span class="kopf">{URGENCY_LABELS[u - 1]}</span>
	{/each}
	{#each rows as row (row.color)}
		{#each row.cells as cell, i (i)}
			<div class="zelle">
				{#each cell as wish (wish.id)}
					<WishCard {wish} open={wish.id === openWishId} onclick={() => onSelect(wish.id)} />
				{/each}
			</div>
		{/each}
	{/each}
</div>

<style>
	.tabelle {
		display: grid;
		grid-template-columns: repeat(3, 10.5rem);
	}
	.kopf {
		font-size: 0.7rem;
		color: #888;
		padding: 0 0.35rem 0.25rem;
		border-bottom: 1px solid #ddd;
	}
	.zelle {
		display: grid;
		gap: 0.2rem;
		align-content: start;
		padding: 0.25rem 0.35rem;
		border-bottom: 1px solid #f0f0f0;
		min-width: 0;
	}
	/* Spaltenlinien zwischen dringend | bald | irgendwann */
	.kopf:not(:nth-child(3n + 1)),
	.zelle:not(:nth-child(3n + 1)) {
		border-left: 1px solid #ddd;
	}
</style>
