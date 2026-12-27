<!--
	Hinweis und Knopf der öffentlichen Demo: Beispieldaten laden bzw. zurücksetzen.
	Zurücksetzen fragt nach: erster Klick fragt, zweiter Klick (innerhalb 4 s) setzt zurück.
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';

	interface Props {
		empty: boolean; // noch keine Daten da
		onReset: () => void; // zurückgesetzt: vorläufige Änderungen im Browser vergessen
	}

	let { empty, onReset }: Props = $props();

	let armed = $state(false);
	let failed = $state(false);
	function arm(event: MouseEvent) {
		if (empty || armed) return;
		event.preventDefault();
		armed = true;
		setTimeout(() => (armed = false), 4000);
	}

	const submit: SubmitFunction = () => {
		return async ({ result, update }) => {
			failed = result.type !== 'success';
			armed = false;
			if (failed) return;
			onReset();
			await update();
		};
	};
</script>

<div class="demo">
	<span>
		<strong>Demo</strong> mit erfundenen Daten. Alles darf ausprobiert und geändert werden.
	</span>
	<form method="POST" action="?/resetDemo" use:enhance={submit}>
		<button type="submit" class:scharf={armed} onclick={arm}>
			{#if empty}
				Beispieldaten laden
			{:else if armed}
				Wirklich zurücksetzen?
			{:else}
				Beispieldaten zurücksetzen
			{/if}
		</button>
	</form>
	{#if failed}
		<span class="fehler">Das hat nicht geklappt, bitte noch einmal versuchen.</span>
	{/if}
</div>

<style>
	.demo {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem 1rem;
		padding: 0.5rem 0.8rem;
		background: #e9f0fa;
		border-radius: 6px;
		font-size: 0.9rem;
	}
	button {
		font: inherit;
		padding: 0.25rem 0.7rem;
	}
	.scharf {
		background: #c0392b;
		color: #fff;
		border-color: #c0392b;
	}
	.fehler {
		color: #c0392b;
	}
</style>
