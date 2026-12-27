<!--
	Eine Schuld als kleines farbiges Feld im Playground, gestaltet wie die Wünsche:
	kräftige Farbe (deine Gruppe), weiße Schrift, Betrag mit Cent.
	Der helle Streifen unten zeigt, wie viel schon getilgt ist.
	Ein Klick klappt die Karte mit allen Infos auf.
-->
<script lang="ts">
	import { formatCents } from '../format';
	import { draggableDebt } from '../dnd';
	import { WISH_COLORS, isWishColor } from '../wishColors';

	interface Props {
		debt: {
			id: number;
			name: string;
			kind: 'one_off' | 'installments';
			color: string;
			edited: boolean; // bearbeitet, noch nicht gespeichert
			draft?: boolean; // vorläufig verschoben, noch nicht gespeichert
		};
		restCents: number;
		percent: number; // getilgt in Prozent
		open: boolean; // ist die Karte dazu gerade aufgeklappt?
		onclick: () => void;
	}

	let { debt, restCents, percent, open, onclick }: Props = $props();

	const rest = $derived(formatCents(restCents));

	// Dunkelste Nuance als Fläche (wie dringende Wünsche), unten ein 3 px hoher Streifen
	// in der hellsten Nuance, so breit wie der getilgte Anteil. Unbekannte Farbe: grau.
	const shades = $derived(
		isWishColor(debt.color) ? WISH_COLORS[debt.color] : ['#ddd', '#999', '#666']
	);
	const background = $derived(
		`linear-gradient(to right, ${shades[0]} ${percent}%, transparent ${percent}%) ` +
			`bottom / 100% 3px no-repeat, ${shades[2]}`
	);
</script>

<button
	type="button"
	class="feld"
	class:offen={open}
	class:vorlaeufig={debt.edited || debt.draft}
	class:ziehbar={debt.kind === 'one_off'}
	use:draggableDebt={debt.kind === 'one_off' ? debt.id : null}
	style="background: {background}"
	aria-expanded={open}
	title="{debt.name}{debt.kind === 'installments'
		? ' (Ratenzahlung)'
		: ' (auf einen Tag ziehen)'}: noch {rest} offen, {percent} % bezahlt"
	{onclick}
>
	<span class="titel">{debt.name}</span>
	<span class="betrag">{rest}</span>
</button>

<style>
	.feld {
		display: flex;
		gap: 0.4rem;
		align-items: baseline;
		width: 100%;
		min-width: 0;
		border: 0;
		border-radius: 4px;
		padding: 0.15rem 0.4rem;
		font: inherit;
		font-size: 0.75rem;
		line-height: 1.3;
		color: #fff;
		text-align: left;
		cursor: pointer;
	}
	/* Einmalige Schulden lassen sich auf einen Kalendertag ziehen, wie Wünsche */
	.ziehbar {
		cursor: grab;
	}
	/* das Original bleibt blass stehen, während man es zieht */
	:global(.feld.zieht) {
		opacity: 0.35;
	}
	.feld:hover {
		filter: brightness(0.93);
	}
	.offen {
		outline: 2px solid #222;
		outline-offset: 1px;
	}
	/* Wird gerade bearbeitet, noch nicht gespeichert */
	.vorlaeufig {
		outline: 2px dashed #c9a400;
		outline-offset: 1px;
	}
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
