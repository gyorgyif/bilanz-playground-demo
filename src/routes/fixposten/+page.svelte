<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';
	import { formatCents, formatDate } from '../../lib/format';
	import FixedItemForm from '../../lib/components/FixedItemForm.svelte';
	import TravelForm from '../../lib/components/TravelForm.svelte';

	let { data, form }: PageProps = $props();

	const rhythm: Record<string, string> = { monthly: 'monatlich', biweekly: 'alle 2 Wochen' };

	// Nach einem Fehler: die eingegebenen Werte wieder ins richtige Formular setzen
	function valuesFor(which: string): Record<string, string> {
		return form?.which === which ? ((form.values ?? {}) as Record<string, string>) : {};
	}
	function errorFor(which: string): string | null {
		return form?.which === which ? (form.error ?? null) : null;
	}
</script>

<svelte:head>
	<title>Fixposten · Bilanz-Playground</title>
</svelte:head>

<main class="seite">
	<nav><a href={resolve('/')}>← zurück zum Kalender</a></nav>
	<h1>Fixposten</h1>

	{#if data.plan === null}
		<p class="leer">Noch kein Plan angelegt.</p>
	{:else}
		<div class="formulare">
			<section>
				<h2>Fixposten eintragen</h2>
				<FixedItemForm
					action="?/create"
					values={valuesFor('fixed')}
					error={errorFor('fixed')}
					submitLabel="Speichern"
				/>
			</section>
			<section>
				<h2>Reisekosten eintragen</h2>
				<TravelForm
					action="?/createTravel"
					values={valuesFor('travel')}
					error={errorFor('travel')}
					submitLabel="Speichern"
				/>
			</section>
		</div>

		<h2>Wiederkehrend</h2>
		{#if data.recurring.length === 0}
			<p class="leer">Noch keine wiederkehrenden Posten.</p>
		{:else}
			<table>
				<thead>
					<tr>
						<th>Bezeichnung</th>
						<th class="zahl">Betrag</th>
						<th>Rhythmus</th>
						<th>ab</th>
						<th>bis</th>
						<th>Kategorie</th>
						<th></th>
					</tr>
				</thead>
				<tbody>
					{#each data.recurring as item (item.id)}
						<tr>
							<td>{item.title}</td>
							<td class="zahl" class:minus={item.amountCents < 0}>
								{formatCents(item.amountCents)}
							</td>
							<td>{rhythm[item.frequency]}</td>
							<td>{formatDate(item.startDate)}</td>
							<td>{item.endDate ? formatDate(item.endDate) : '–'}</td>
							<td>{item.category ?? ''}</td>
							<td class="aktionen">
								<a
									href={resolve('/fixposten/[art]/[id]', {
										art: 'wiederkehrend',
										id: String(item.id)
									})}>Bearbeiten</a
								>
								<form method="POST" action="?/delete">
									<input type="hidden" name="kind" value="recurring" />
									<input type="hidden" name="id" value={item.id} />
									<button type="submit" class="loeschen">Löschen</button>
								</form>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{/if}

		<h2>Einmalig</h2>
		{#if data.oneOffs.length === 0}
			<p class="leer">Noch keine einmaligen Posten.</p>
		{:else}
			<table>
				<thead>
					<tr>
						<th>Datum</th>
						<th>Bezeichnung</th>
						<th class="zahl">Betrag</th>
						<th>Kategorie</th>
						<th></th>
					</tr>
				</thead>
				<tbody>
					{#each data.oneOffs as item (item.id)}
						<tr>
							<td>{formatDate(item.date)}</td>
							<td>{item.title}</td>
							<td class="zahl" class:minus={item.amountCents < 0}>
								{formatCents(item.amountCents)}
							</td>
							<td>{item.category ?? ''}</td>
							<td class="aktionen">
								<a href={resolve('/fixposten/[art]/[id]', { art: 'einmalig', id: String(item.id) })}
									>Bearbeiten</a
								>
								<form method="POST" action="?/delete">
									<input type="hidden" name="kind" value="oneOff" />
									<input type="hidden" name="id" value={item.id} />
									<button type="submit" class="loeschen">Löschen</button>
								</form>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{/if}

		<h2>Reisekosten</h2>
		{#if data.travel.length === 0}
			<p class="leer">Noch keine Reisekosten.</p>
		{:else}
			<table>
				<thead>
					<tr>
						<th>Datum</th>
						<th>Bezeichnung</th>
						<th class="zahl">Betrag</th>
						<th></th>
					</tr>
				</thead>
				<tbody>
					{#each data.travel as item (item.id)}
						<tr>
							<td>{formatDate(item.date)}</td>
							<td>{item.title}</td>
							<td class="zahl minus">{formatCents(item.amountCents)}</td>
							<td class="aktionen">
								<a href={resolve('/fixposten/[art]/[id]', { art: 'reise', id: String(item.id) })}
									>Bearbeiten</a
								>
								<form method="POST" action="?/delete">
									<input type="hidden" name="kind" value="oneOff" />
									<input type="hidden" name="id" value={item.id} />
									<button type="submit" class="loeschen">Löschen</button>
								</form>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{/if}
	{/if}
</main>

<style>
	:global(body) {
		margin: 0;
		font-family: system-ui, sans-serif;
		color: #222;
	}
	.seite {
		max-width: 60rem;
		padding: 1rem 1.5rem 3rem;
	}
	.formulare {
		display: flex;
		flex-wrap: wrap;
		gap: 1.5rem;
		align-items: flex-start;
	}
	.aktionen {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		font-size: 0.85rem;
	}
	button {
		font: inherit;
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
	.minus {
		color: #c0392b;
	}
	.loeschen {
		font-size: 0.8rem;
		padding: 0.15rem 0.4rem;
	}
	.leer {
		color: #888;
	}
</style>
