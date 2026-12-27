<!--
	Formular für Reisekosten (Fahrt, Hotel), zum Anlegen und Bearbeiten.
	Immer einmalig und immer eine Ausgabe, deshalb nur drei Felder.
-->
<script lang="ts">
	interface Props {
		action: string;
		values: Record<string, string>;
		error?: string | null;
		submitLabel: string;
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

	<label>
		Bezeichnung
		<input name="title" value={v('title')} placeholder="z.B. Bahn Prag, Hotel Leipzig" required />
	</label>

	<label>
		Betrag in €
		<input
			name="amount"
			value={v('amount')}
			inputmode="decimal"
			placeholder="z.B. 89,90"
			required
		/>
	</label>

	<label>
		Datum
		<input type="date" name="date" value={v('date')} required />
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
