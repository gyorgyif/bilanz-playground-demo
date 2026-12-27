<!--
	Formular für eine Ausgabe, verwendet zum Anlegen und zum Bearbeiten.
	Eine Svelte-Komponente: wie ein Partial bei Rails, aber mit eigenen Eigenschaften (Props).
-->
<script lang="ts">
	import { CATEGORY_LABELS } from '../forms/expense';

	interface Props {
		action: string; // wohin das Formular geschickt wird, z.B. "?/create"
		values: Record<string, string>; // Vorbelegung der Felder
		error?: string | null; // Fehlermeldung, falls vorhanden
		submitLabel: string; // Beschriftung des Knopfs
	}

	let { action, values, error = null, submitLabel }: Props = $props();

	function v(name: string): string {
		return values[name] ?? '';
	}
</script>

<form method="POST" {action} class="formular">
	{#if error}
		<p class="fehler">{error}</p>
	{/if}

	<fieldset>
		<legend>Art</legend>
		{#each Object.entries(CATEGORY_LABELS) as [value, label] (value)}
			<label class="inline">
				<input type="radio" name="kind" {value} checked={v('kind') === value} />
				{label}
			</label>
		{/each}
	</fieldset>

	<label>
		Datum
		<input type="date" name="date" value={v('date')} required />
	</label>

	<label>
		Betrag in €
		<input
			name="amount"
			value={v('amount')}
			inputmode="decimal"
			placeholder="z.B. 17 oder 4,99"
			required
		/>
	</label>

	<label>
		Notiz (optional)
		<input name="note" value={v('note')} placeholder="z.B. Deo in Prag" />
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
