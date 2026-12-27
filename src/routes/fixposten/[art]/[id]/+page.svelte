<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';
	import FixedItemForm from '../../../../lib/components/FixedItemForm.svelte';
	import TravelForm from '../../../../lib/components/TravelForm.svelte';

	let { data, form }: PageProps = $props();

	// Nach einem Fehler die eingegebenen Werte, sonst die gespeicherten
	const formValues = $derived((form?.values as Record<string, string> | undefined) ?? data.values);
</script>

<svelte:head>
	<title>Bearbeiten · Bilanz-Playground</title>
</svelte:head>

<main class="seite">
	<nav><a href={resolve('/fixposten')}>← zurück zu den Fixposten</a></nav>

	{#if data.art === 'reise'}
		<h1>Reisekosten bearbeiten</h1>
		<TravelForm
			action="?/update"
			values={formValues}
			error={form?.error}
			submitLabel="Änderungen speichern"
		/>
	{:else}
		<h1>Fixposten bearbeiten</h1>
		<FixedItemForm
			action="?/update"
			values={formValues}
			error={form?.error}
			submitLabel="Änderungen speichern"
			repeatLock={data.art === 'einmalig' ? 'once' : 'recurring'}
		/>
	{/if}
</main>

<style>
	:global(body) {
		margin: 0;
		font-family: system-ui, sans-serif;
		color: #222;
	}
	.seite {
		max-width: 52rem;
		padding: 1rem 1.5rem 3rem;
	}
</style>
