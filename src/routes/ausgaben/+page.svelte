<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';
	import ExpenseForm from '../../lib/components/ExpenseForm.svelte';
	import { formatCents, formatDate, formatWeekday } from '../../lib/format';
	import { categoryOf, CATEGORY_LABELS } from '../../lib/forms/expense';

	let { data, form }: PageProps = $props();

	// Vorbelegung: Essen und heute; nach dem Speichern oder einem Fehler die zurückgegebenen Werte
	const formValues = $derived({
		kind: 'food',
		date: data.today,
		...((form?.values ?? {}) as Record<string, string>)
	});

	// Art eines Eintrags, wie im Formular; Altdaten mit teilweise vermeidbarem Betrag gesondert
	function label(item: { kind: 'food' | 'misc'; amountCents: number; avoidableCents: number }) {
		const category = categoryOf(item);
		return category
			? CATEGORY_LABELS[category]
			: `teilweise vermeidbar (${formatCents(item.avoidableCents)})`;
	}
</script>

<svelte:head>
	<title>Ausgaben · Bilanz-Playground</title>
</svelte:head>

<main class="seite">
	<nav><a href={resolve('/')}>← zurück zum Kalender</a></nav>
	<h1>Ausgaben</h1>

	<ExpenseForm action="?/create" values={formValues} error={form?.error} submitLabel="Speichern" />

	<h2>Eingetragen</h2>
	{#if data.expenses.length === 0}
		<p class="leer">Noch keine Ausgaben eingetragen.</p>
	{:else}
		<table>
			<thead>
				<tr>
					<th>Datum</th>
					<th>Art</th>
					<th class="zahl">Betrag</th>
					<th class="zahl" title="Essen eines Tages zusammen über dem Tagesbudget">über Plan</th>
					<th>Notiz</th>
					<th></th>
				</tr>
			</thead>
			<tbody>
				{#each data.expenses as item (item.id)}
					<tr>
						<td>{formatWeekday(item.date)} {formatDate(item.date)}</td>
						<td class:vermeidbar={categoryOf(item) === 'misc_avoidable'}>{label(item)}</td>
						<td class="zahl">{formatCents(item.amountCents)}</td>
						<td
							class="zahl minus"
							title={item.foodOver
								? `Essen an diesem Tag zusammen ${formatCents(item.foodOver.totalCents)}, Plan ${formatCents(item.foodOver.planCents)}`
								: undefined}
						>
							{item.foodOver ? '+' + formatCents(item.foodOver.overCents) : ''}
						</td>
						<td>{item.note ?? ''}</td>
						<td class="aktionen">
							<a href={resolve('/ausgaben/[id]', { id: String(item.id) })}>Bearbeiten</a>
							<form method="POST" action="?/delete">
								<input type="hidden" name="id" value={item.id} />
								<button type="submit" class="loeschen">Löschen</button>
							</form>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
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
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.9rem;
	}
	th,
	td {
		padding: 0.35rem 0.5rem;
		border-bottom: 1px solid #eee;
		text-align: left;
	}
	.zahl {
		text-align: right;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.vermeidbar {
		color: #c26a00;
	}
	.minus {
		color: #c0392b;
	}
	.aktionen {
		display: flex;
		gap: 0.75rem;
		align-items: center;
		font-size: 0.85rem;
	}
	.loeschen {
		font: inherit;
		font-size: 0.8rem;
		padding: 0.15rem 0.4rem;
	}
	.leer {
		color: #888;
	}
</style>
