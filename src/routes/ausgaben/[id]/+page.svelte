<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';
	import ExpenseForm from '../../../lib/components/ExpenseForm.svelte';
	import { formatCents } from '../../../lib/format';

	let { data, form }: PageProps = $props();

	// Nach einem Fehler die eingegebenen Werte, sonst die gespeicherten
	const formValues = $derived((form?.values as Record<string, string> | undefined) ?? data.values);
</script>

<svelte:head>
	<title>Ausgabe bearbeiten · Bilanz-Playground</title>
</svelte:head>

<main class="seite">
	<nav><a href={resolve('/ausgaben')}>← zurück zu den Ausgaben</a></nav>
	<h1>Ausgabe bearbeiten</h1>

	{#if data.partialAvoidableCents !== null}
		<p class="hinweis">
			Dieser Eintrag ist noch nach der alten Art gespeichert: teilweise vermeidbar ({formatCents(
				data.partialAvoidableCents
			)}). Bitte wähle eine Art. Wenn beides stimmt, teile ihn in zwei Einträge auf: einen nötigen
			und einen vermeidbaren.
		</p>
	{/if}

	<ExpenseForm
		action="?/update"
		values={formValues}
		error={form?.error}
		submitLabel="Änderungen speichern"
	/>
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
	.hinweis {
		max-width: 28rem;
		background: #fff6d6;
		border: 1px dashed #c9a400;
		border-radius: 6px;
		padding: 0.6rem 0.8rem;
	}
</style>
