<!--
	Ein Wunsch als kleines farbiges Kärtchen, eine Zeile. Lässt sich in den Kalender ziehen.
	Ein Klick klappt im Playground die Karte zum Bearbeiten auf.
-->
<script lang="ts">
	import { formatCents } from '../format';
	import { wishBackground, wishTextColor } from '../wishColors';
	import { draggableWish } from '../dnd';

	interface Props {
		wish: {
			id: number;
			title: string;
			amountCents: number;
			color: string;
			urgency: number;
			draft?: boolean; // vorläufig verschoben, noch nicht gespeichert
			edited?: boolean; // vorläufig bearbeitet, noch nicht gespeichert
		};
		open?: boolean; // ist die Karte dazu gerade aufgeklappt?
		onclick: () => void;
	}

	let { wish, open = false, onclick }: Props = $props();
</script>

<button
	type="button"
	class="karte"
	class:vorlaeufig={wish.draft || wish.edited}
	class:offen={open}
	use:draggableWish={wish.id}
	aria-expanded={open}
	title="{wish.title}, {formatCents(wish.amountCents)}"
	style="background: {wishBackground(wish.color, wish.urgency)}; color: {wishTextColor(
		wish.urgency
	)}"
	{onclick}
>
	<span class="titel">{wish.title}</span>
	<span class="betrag">{formatCents(wish.amountCents)}</span>
</button>

<style>
	.karte {
		display: flex;
		gap: 0.4rem;
		align-items: baseline;
		border-radius: 4px;
		padding: 0.15rem 0.4rem;
		font-size: 0.75rem;
		line-height: 1.3;
		text-decoration: none;
		min-width: 0;
		width: 100%;
		border: 0;
		font-family: inherit;
		text-align: left;
		cursor: pointer;
	}
	.offen {
		outline: 2px solid #222;
		outline-offset: 1px;
	}
	/* vorläufig: gestrichelter Rahmen, bis gespeichert wird */
	.vorlaeufig {
		outline: 2px dashed #222;
		outline-offset: 1px;
	}
	/* das Original bleibt blass stehen, während man es zieht */
	:global(.karte.zieht) {
		opacity: 0.35;
	}
	.karte {
		cursor: grab;
	}
	.karte:hover {
		filter: brightness(0.93);
	}
	/* Lange Bezeichnungen werden mit … abgeschnitten, ganz zu sehen beim Drüberfahren */
	.titel {
		flex: 1;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.betrag {
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
</style>
