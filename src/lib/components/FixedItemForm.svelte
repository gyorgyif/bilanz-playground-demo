<!--
	Formular für einen Fixposten, verwendet zum Anlegen und zum Bearbeiten.
	Gleiches Prinzip wie ExpenseForm.svelte.
-->
<script lang="ts">
	interface Props {
		action: string; // wohin das Formular geschickt wird, z.B. "?/create"
		values: Record<string, string>; // Vorbelegung der Felder
		error?: string | null; // Fehlermeldung, falls vorhanden
		submitLabel: string; // Beschriftung des Knopfs
		// Beim Bearbeiten: einmalig bleibt einmalig, wiederkehrend bleibt wiederkehrend
		repeatLock?: 'once' | 'recurring' | null;
	}

	let { action, values, error = null, submitLabel, repeatLock = null }: Props = $props();

	function v(name: string): string {
		return values[name] ?? '';
	}
</script>

<form method="POST" {action} class="formular">
	{#if error}
		<p class="fehler">{error}</p>
	{/if}

	<label>
		Bezeichnung
		<input name="title" value={v('title')} placeholder="z.B. Miete" required />
	</label>

	<label>
		Betrag in €
		<input
			name="amount"
			value={v('amount')}
			inputmode="decimal"
			placeholder="z.B. 900 oder 12,50"
			required
		/>
	</label>

	<fieldset>
		<legend>Art</legend>
		<label class="inline">
			<input type="radio" name="direction" value="expense" checked={v('direction') !== 'income'} />
			Ausgabe
		</label>
		<label class="inline">
			<input type="radio" name="direction" value="income" checked={v('direction') === 'income'} />
			Einnahme
		</label>
	</fieldset>

	{#if repeatLock === 'once'}
		<input type="hidden" name="repeat" value="once" />
		<label>
			Datum
			<input type="date" name="date" value={v('date')} required />
		</label>
	{:else}
		<label>
			Wiederholung
			<select name="repeat" value={v('repeat') || (repeatLock ? 'monthly' : 'once')}>
				{#if repeatLock === null}
					<option value="once">einmalig</option>
				{/if}
				<option value="monthly">monatlich</option>
				<option value="biweekly">alle 2 Wochen</option>
			</select>
		</label>

		<label>
			Datum (bei Wiederholung: erster Termin)
			<input type="date" name="date" value={v('date')} required />
		</label>

		<label>
			Enddatum (nur bei Wiederholung, leer = unbegrenzt)
			<input type="date" name="endDate" value={v('endDate')} />
		</label>
	{/if}

	<label>
		Kategorie (optional, z.B. beruflich)
		<input name="category" value={v('category')} />
	</label>

	<button type="submit">{submitLabel}</button>
</form>

<style>
	.formular {
		display: grid;
		gap: 0.75rem;
		max-width: 28rem;
		padding: 1rem;
		background: #f6f6f6;
		border-radius: 6px;
	}
	label {
		display: grid;
		gap: 0.25rem;
		font-size: 0.9rem;
	}
	label.inline {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		margin-right: 1rem;
	}
	fieldset {
		border: none;
		padding: 0;
		margin: 0;
		font-size: 0.9rem;
	}
	input,
	select,
	button {
		font: inherit;
		padding: 0.35rem 0.5rem;
	}
	button {
		justify-self: start;
	}
	.fehler {
		color: #c0392b;
		margin: 0;
	}
</style>
