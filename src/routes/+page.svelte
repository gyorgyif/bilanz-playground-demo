<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import { formatCents, formatDate, formatWeekday, isWeekend } from '../lib/format';
	import { computeDays, summarizeLoss } from '../lib/calc/balance';
	import {
		applyDrafts,
		applyWishEdits,
		moveWish,
		type Drafts,
		type WishEdit
	} from '../lib/calc/drafts';
	import { draggableWish, draggableDebt, dropZone, autoScroll } from '../lib/dnd';
	import { wishBackground, wishTextColor } from '../lib/wishColors';
	import DemoBar from '../lib/components/DemoBar.svelte';
	import WishForm from '../lib/components/WishForm.svelte';
	import WishPanel from '../lib/components/WishPanel.svelte';
	import CalendarMenu from '../lib/components/CalendarMenu.svelte';
	import WishBoard from '../lib/components/WishBoard.svelte';
	import DebtForm from '../lib/components/DebtForm.svelte';
	import DebtCard from '../lib/components/DebtCard.svelte';
	import DebtChip from '../lib/components/DebtChip.svelte';
	import { WISH_COLOR_NAMES } from '../lib/wishColors';
	import {
		paymentsOfDebt,
		debtProgress,
		applyDebtDrafts,
		debtCalendarEntries,
		newDebtAsDraft,
		type DebtDraft
	} from '../lib/calc/debts';

	let { data }: PageProps = $props();

	// Vorläufige Verschiebungen aus dem Drag and Drop. Leben nur im Browser, bis gespeichert wird.
	let drafts = $state<Drafts>({});

	// Wünsche, die gerade in ihrer Karte bearbeitet werden (noch nicht gespeichert)
	let wishEdits = $state<Record<number, WishEdit>>({});
	function setWishEdit(wishId: number, edit: WishEdit | null) {
		if (edit === null && !(wishId in wishEdits)) return; // nichts zu tun, nicht neu zeichnen
		const rest = { ...wishEdits };
		if (edit) rest[wishId] = edit;
		else delete rest[wishId];
		wishEdits = rest;
	}

	// Wünsche, wie sie gerade aussehen: gespeichert plus vorläufig bearbeitet und verschoben
	const wishes = $derived(applyDrafts(applyWishEdits(data.wishes, wishEdits), drafts));
	const draftIds = $derived(new Set(wishes.filter((w) => w.draft).map((w) => w.id)));
	const editedIds = $derived(new Set(wishes.filter((w) => w.edited).map((w) => w.id)));

	// Welcher Wunsch ist gerade aufgeklappt? Klick im Playground oder im Kalender.
	let openWishId = $state<number | null>(null);
	const openWish = $derived(data.wishes.find((w) => w.id === openWishId) ?? null);
	function selectWish(wishId: number) {
		openWishId = openWishId === wishId ? null : wishId;
		if (openWishId !== null) playgroundOpen = true;
	}
	function closeWish() {
		if (openWishId !== null) setWishEdit(openWishId, null);
		openWishId = null;
	}
	let newWishOpen = $state(false); // ist "Neuer Wunsch" aufgeklappt?
	// Der Wunsch, wie er gerade aussieht (mit vorläufigem Datum), für die Ortsangabe in der Karte
	const openWishShown = $derived(wishes.find((w) => w.id === openWishId) ?? null);

	// Kleines Fenster an einem Eintrag im Kalender (Klick auf einen Wunsch oder eine einmalige Schuld)
	type CalendarMenuState = { kind: 'wish' | 'debt'; id: number; date: string; anchor: DOMRect };
	let calendarMenu = $state<CalendarMenuState | null>(null);
	function openCalendarMenu(kind: 'wish' | 'debt', id: number, date: string, event: MouseEvent) {
		const anchor = (event.currentTarget as HTMLElement).getBoundingClientRect();
		calendarMenu = { kind, id, date, anchor };
	}
	// Was das Fenster anzeigt: Bezeichnung, Betrag, ob vorläufig, gespeichertes Datum
	const menuInfo = $derived.by(() => {
		const m = calendarMenu;
		if (!m) return null;
		if (m.kind === 'wish') {
			const w = wishes.find((x) => x.id === m.id);
			if (!w) return null;
			return {
				item: { id: w.id, title: w.title, amountCents: w.amountCents },
				draft: draftIds.has(w.id),
				savedDate: data.wishes.find((x) => x.id === m.id)?.date ?? null
			};
		}
		const d = debts.find((x) => x.id === m.id);
		if (!d) return null;
		return {
			item: { id: d.id, title: d.name, amountCents: d.originalAmountCents },
			draft: debtDraftIds.has(d.id),
			savedDate: data.debts.find((x) => x.id === m.id)?.date ?? null
		};
	});
	// Einen einzelnen Entwurf vergessen (gespeichert oder zurückgenommen)
	function forgetDraft(kind: 'wish' | 'debt', id: number) {
		if (kind === 'wish') {
			const rest = { ...drafts };
			delete rest[id];
			drafts = rest;
		} else {
			const rest = { ...debtDateDrafts };
			delete rest[id];
			debtDateDrafts = rest;
		}
	}
	function menuEdit() {
		if (!calendarMenu) return;
		if (calendarMenu.kind === 'wish') selectWish(calendarMenu.id);
		else {
			openDebtId = calendarMenu.id;
			playgroundOpen = true;
		}
	}

	// Alle vorläufigen Verschiebungen (Wünsche und Schulden) auf einmal speichern,
	// ohne die Seite neu zu laden
	const saveAllDrafts: SubmitFunction = () => {
		return async ({ result, update }) => {
			await update();
			if (result.type === 'success') discardAllDrafts();
		};
	};
	function discardAllDrafts() {
		drafts = {};
		debtDateDrafts = {};
	}

	// Demo zurückgesetzt: alles Vorläufige vergessen und offene Karten schließen
	function forgetEverything() {
		discardAllDrafts();
		wishEdits = {};
		debtDrafts = {};
		openWishId = null;
		openDebtId = null;
		calendarMenu = null;
	}

	// Beim Öffnen der App zum heutigen Tag scrollen (nur einmal, nicht nach jedem Speichern)
	onMount(() => {
		document.querySelector('.kalender tr.heute')?.scrollIntoView({ block: 'center' });
	});

	// Schulden, die gerade bearbeitet werden (Entwurf je Schuld-id). Leben nur im Browser,
	// bis gespeichert wird; bis dahin stehen sie gestrichelt im Kalender.
	let debtDrafts = $state<Record<number, DebtDraft>>({});
	// Einmalige Schulden, vorläufig auf einen Tag gezogen (wie die Wünsche)
	let debtDateDrafts = $state<Drafts>({});
	const debts = $derived(applyDrafts(applyDebtDrafts(data.debts, debtDrafts), debtDateDrafts));
	const debtDraftIds = $derived(new Set(debts.filter((d) => d.draft).map((d) => d.id)));
	const draftCount = $derived(draftIds.size + debtDraftIds.size);
	function setDebtDraft(debtId: number, draft: DebtDraft | null) {
		// Nichts zu tun? Dann auch nichts neu zeichnen lassen
		if (draft === null && !(debtId in debtDrafts)) return;
		const rest = { ...debtDrafts };
		if (draft) rest[debtId] = draft;
		else delete rest[debtId];
		debtDrafts = rest;
	}

	// Neue Schuld, die gerade im Formular steht: Mit Ratenzahlung schon vor dem Speichern im Kalender
	let newDebtDraft = $state<DebtDraft | null>(null);
	const newDebtInCalendar = $derived(
		newDebtDraft && newDebtDraft.monthlyRateCents !== null ? [newDebtAsDraft(newDebtDraft)] : []
	);

	// Alle Tilgungen für den Kalender: Raten und gezogene einmalige Schulden, gespeichert und als Entwurf
	const debtEntries = $derived(debtCalendarEntries([...debts, ...newDebtInCalendar]));
	const savedDebtEntries = $derived(debtCalendarEntries(data.debts));

	// Der Kalender wird im Browser gerechnet, mit den vorläufigen Wünschen und Ratenplänen.
	// Darum ändert sich der Kontostand sofort beim Ablegen oder Ausprobieren.
	const days = $derived(
		data.input ? computeDays({ ...data.input, wishes, debtPayments: debtEntries }) : []
	);
	// Zum Vergleich: der Kalender, wie er gespeichert ist (ohne Entwürfe)
	const savedDays = $derived(
		data.input ? computeDays({ ...data.input, debtPayments: savedDebtEntries }) : []
	);

	// Tilgungen je Tag für die Spalte "Tilgungen"
	const debtEntriesByDate = $derived(Map.groupBy(debtEntries, (e) => e.date));

	// Schulden im Kalender in ihrer Farbe, so wie ihr Feld im Playground (dunkle Nuance, weiße Schrift)
	function debtStyle(color: string): string {
		return `background: ${wishBackground(color, 3)}; color: ${wishTextColor(3)}`;
	}

	// Ablegen: Wunsch auf einen Tag (Datum) oder zurück in den Playground (null)
	function drop(wishId: number, to: string | null) {
		const wish = data.wishes.find((w) => w.id === wishId);
		if (wish) drafts = moveWish(drafts, wish, to);
	}
	// Dasselbe für einmalige Schulden
	function dropDebt(debtId: number, to: string | null) {
		const debt = data.debts.find((d) => d.id === debtId);
		if (debt && debt.kind === 'one_off') debtDateDrafts = moveWish(debtDateDrafts, debt, to);
	}

	// Ohne Datum = noch im Playground. Eingeplante stehen nur im Kalender.
	const openWishes = $derived(wishes.filter((w) => w.date === null));
	const openWishesCents = $derived(openWishes.reduce((sum, w) => sum + w.amountCents, 0));

	// Playground ein- und ausklappen: standardmäßig zu, damit der Kalender die volle Breite hat
	let playgroundOpen = $state(false);

	// Schulden mit ihren Tilgungen (einmalig: am gezogenen Tag, Ratenzahlung: aus dem Ratenplan)
	// Sortiert nach Farbe (Reihenfolge der Palette), innerhalb einer Farbe nach Anlage
	const colorOrder = (color: string) => {
		const i = (WISH_COLOR_NAMES as string[]).indexOf(color);
		return i === -1 ? WISH_COLOR_NAMES.length : i;
	};
	const debtsWithPayments = $derived(
		debts
			.map((debt) => {
				const payments = paymentsOfDebt(debt);
				const progress = debtProgress(debt.originalAmountCents, payments, data.today);
				// saved: die Schuld ohne Entwurf, für das Formular in der Karte
				const saved = data.debts.find((d) => d.id === debt.id) ?? debt;
				return { debt, saved, payments, progress };
			})
			.toSorted(
				(a, b) => colorOrder(a.debt.color) - colorOrder(b.debt.color) || a.debt.id - b.debt.id
			)
	);
	const restOf = (list: typeof debtsWithPayments) =>
		list.reduce((sum, d) => sum + d.progress.restCents, 0);

	// Zwei getrennte Bereiche im Playground:
	// Offene Zahlungen, einmalig: wie Wünsche, im Playground nur die noch nicht auf einen Tag gezogenen
	const oneOffDebts = $derived(debtsWithPayments.filter((d) => d.debt.kind === 'one_off'));
	const oneOffInPlayground = $derived(oneOffDebts.filter((d) => d.debt.date === null));
	const oneOffPlannedCount = $derived(oneOffDebts.length - oneOffInPlayground.length);
	// Offene Zahlungen, in Raten: immer im Playground, die Raten stehen im Kalender
	const installmentDebts = $derived(
		debtsWithPayments.filter((d) => d.debt.kind === 'installments')
	);
	let newOneOffOpen = $state(false); // ist "Neue einmalige Zahlung" aufgeklappt?
	let newInstallmentOpen = $state(false); // ist "Neue Zahlung in Raten" aufgeklappt?
	// Eine eingeplante Schuld, die per "Bearbeiten" im Kalender aufgeklappt wurde
	const openPlannedDebt = $derived(
		debtsWithPayments.find((d) => d.debt.id === openDebtId && d.debt.date !== null) ?? null
	);

	// Welche Schuld ist gerade aufgeklappt? (immer höchstens eine)
	let openDebtId = $state<number | null>(null);
	function toggleDebt(id: number) {
		openDebtId = openDebtId === id ? null : id;
	}

	// Gespeichert oder gelöscht: Entwurf vergessen und Karte zuklappen,
	// es bleiben nur die farbigen Felder
	function closeDebt(debtId: number) {
		setDebtDraft(debtId, null);
		openDebtId = null;
	}

	// Was haben Essen über Plan und Vermeidbares bisher gekostet?
	const loss = $derived(summarizeLoss(days));

	// Fixposten mischen Einnahmen und Ausgaben in einer Spalte, darum immer mit Vorzeichen
	function formatSigned(cents: number): string {
		return cents > 0 ? '+' + formatCents(cents) : formatCents(cents);
	}
	// Reisekosten sind Ausgaben (die Spalte sagt es schon), nur eine Erstattung bekommt "+"
	function formatFlow(cents: number): string {
		return cents > 0 ? '+' + formatCents(cents) : formatCents(Math.abs(cents));
	}

	// "Mo 02.11." statt zwei Spalten mit Jahreszahl; das Jahr steht oben im Zeitraum
	function shortDay(date: string): string {
		return `${formatWeekday(date)} ${formatDate(date).slice(0, 6)}`;
	}

	// Reisekosten eines Tages als Text fürs Drüberfahren
	// Auch für Sonstiges: Einträge ohne Notiz heißen "ohne Notiz"
	function travelHint(entries: { title: string; amountCents: number }[]): string | undefined {
		if (entries.length === 0) return undefined;
		return entries
			.map((e) => `${e.title || 'ohne Notiz'} ${formatCents(Math.abs(e.amountCents))}`)
			.join(' · ');
	}

	// Essen: Abweichung vom Plan für den Hinweis beim Drüberfahren
	function foodHint(day: {
		foodActualCents: number | null;
		foodPlanCents: number;
		foodAvoidableCents: number;
	}): string {
		const plan = `Plan ${formatCents(day.foodPlanCents)}`;
		if (day.foodActualCents === null) return `${plan}, noch nichts eingetragen`;
		const diff = day.foodActualCents - day.foodPlanCents;
		const hint =
			diff === 0
				? `${plan}, genau getroffen`
				: `${plan}, ${formatCents(Math.abs(diff))} ${diff > 0 ? 'darüber' : 'darunter'}`;
		return day.foodAvoidableCents > 0
			? `${hint}; davon ${formatCents(day.foodAvoidableCents)} vermeidbar`
			: hint;
	}

	// Leere Zelle statt "0,00 €", damit die Tabelle ruhig bleibt
	function amountOrBlank(cents: number | null): string {
		return cents === null || cents === 0 ? '' : formatCents(cents);
	}
</script>

<svelte:head>
	<title>Bilanz-Playground</title>
</svelte:head>

<main class="playground" class:zu={!playgroundOpen}>
	<section class="kalender" use:autoScroll>
		{#if data.isDemo}
			<DemoBar empty={data.plan === null} onReset={forgetEverything} />
		{/if}
		{#if data.plan === null}
			<h2>Kalender</h2>
			<p class="leer">Noch kein Plan angelegt.</p>
		{:else}
			<nav class="navigation">
				<a href={resolve('/ausgaben')}>Ausgaben eintragen →</a>
				<a href={resolve('/fixposten')}>Fixposten verwalten →</a>
			</nav>
			<h2>{data.plan.name}</h2>
			<p class="zeitraum">
				{formatDate(data.plan.startDate)} bis {formatDate(data.plan.endDate)}
			</p>
			<div class="bilanz">
				<strong>Seit Planbeginn:</strong>
				<span class:minus={loss.foodOverCents > 0} class:plus={loss.foodOverCents < 0}>
					Essen {formatCents(Math.abs(loss.foodOverCents))}
					{loss.foodOverCents < 0 ? 'unter' : 'über'} Plan
				</span>
				·
				<span class="vermeidbar">vermeidbar {formatCents(loss.avoidableCents)}</span>
				·
				<strong class:minus={loss.totalCents > 0} class:plus={loss.totalCents < 0}>
					zusammen {formatCents(Math.abs(loss.totalCents))}
					{loss.totalCents < 0 ? 'mehr' : 'weniger'} auf dem Konto
				</strong>
			</div>
			{#if draftCount > 0}
				<div class="entwurf">
					<strong>{draftCount} vorläufige {draftCount === 1 ? 'Änderung' : 'Änderungen'}</strong>
					(gestrichelt), noch nicht gespeichert.
					<!-- Speichern schickt alle Entwürfe auf einmal als JSON an den Server -->
					<form method="POST" action="?/saveDates" use:enhance={saveAllDrafts}>
						<input type="hidden" name="changes" value={JSON.stringify(drafts)} />
						<input type="hidden" name="debtChanges" value={JSON.stringify(debtDateDrafts)} />
						<button type="submit" class="speichern">Speichern</button>
					</form>
					<button type="button" onclick={discardAllDrafts}>Verwerfen</button>
				</div>
			{/if}
			{#if calendarMenu && menuInfo}
				{@const m = calendarMenu}
				<CalendarMenu
					kind={m.kind}
					item={menuInfo.item}
					date={m.date}
					draft={menuInfo.draft}
					savedDate={menuInfo.savedDate}
					anchor={m.anchor}
					onKept={() => {
						forgetDraft(m.kind, m.id);
						calendarMenu = null;
					}}
					onBack={() => {
						forgetDraft(m.kind, m.id);
						calendarMenu = null;
					}}
					onEdit={() => {
						menuEdit();
						calendarMenu = null;
					}}
					onDone={() => {
						forgetDraft(m.kind, m.id);
						calendarMenu = null;
					}}
					onClose={() => (calendarMenu = null)}
				/>
			{/if}
			<p class="hinweis">
				Essen: <span class="plan"
					>grau = Plan ({formatCents(data.plan.dailyFoodBudgetCents)} pro Tag)</span
				>, schwarz = tatsächlich ausgegeben. Die Vorhersage rechnet ohne Sonstiges.
			</p>
			<table>
				<thead>
					<tr>
						<th>Datum</th>
						<th class="zahl">Kontostand</th>
						<th
							class="zahl wwwenn"
							title="Kontostand, wenn nur das Nötige ausgegeben würde: Essen nach Plan, nichts Vermeidbares, keine Wünsche"
							>Was wäre wenn</th
						>
						<th class="wuensche">Wünsche</th>
						<th class="tilgungen">Tilgungen</th>
						<th colspan="2">Fixposten</th>
						<th
							class="zahl"
							title="grau = Plan, schwarz = tatsächlich; rot = über Plan, grün = darunter">Essen</th
						>
						<th class="zahl eng" title="Sonstiges ohne den vermeidbaren Teil">Sonstiges nötig</th>
						<th
							class="zahl eng"
							title="Vermeidbar: hätte ich mir sparen können. Steht nicht zusätzlich in „Sonstiges nötig“."
							>Sonstiges vermeidbar</th
						>
						<th class="zahl" title="Bezeichnungen beim Drüberfahren">Reisekosten</th>
					</tr>
				</thead>
				<tbody>
					{#each days as day, i (day.date)}
						{@const saved = savedDays[i]}
						<!-- Jede Tageszeile ist eine Ablagefläche für Wünsche -->
						<tr class:wochenende={isWeekend(day.date)} class:heute={day.date === data.today}>
							<td class="datum">{shortDay(day.date)}</td>
							<!-- Oben der gespeicherte Wert, darunter blau der vorläufige, wenn er sich unterscheidet -->
							<td class="zahl kontostand">
								<div class:minus={saved.balanceCents < 0}>{formatCents(saved.balanceCents)}</div>
								{#if day.balanceCents !== saved.balanceCents}
									<div class="neu" class:minus={day.balanceCents < 0}>
										→ {formatCents(day.balanceCents)}
									</div>
								{/if}
							</td>
							<td class="zahl">
								<div class:minus={saved.whatIfBalanceCents < 0}>
									{formatCents(saved.whatIfBalanceCents)}
								</div>
								{#if day.whatIfBalanceCents !== saved.whatIfBalanceCents}
									<div class="neu" class:minus={day.whatIfBalanceCents < 0}>
										→ {formatCents(day.whatIfBalanceCents)}
									</div>
								{/if}
							</td>
							<!-- Ablage nur in der passenden Zelle: Wünsche hier, Schulden in "Tilgungen" -->
							<td
								class="posten wuensche"
								use:dropZone={{ onDrop: (wishId) => drop(wishId, day.date) }}
							>
								{#each day.wishEntries as wish, j (j)}
									<!-- Klick: Karte im Playground aufklappen; Ziehen: auf einen anderen Tag -->
									<button
										type="button"
										class="wunsch"
										class:vorlaeufig={wish.id !== null &&
											(draftIds.has(wish.id) || editedIds.has(wish.id))}
										class:offen={wish.id !== null && wish.id === openWishId}
										use:draggableWish={wish.id ?? 0}
										onclick={(event) =>
											wish.id !== null && openCalendarMenu('wish', wish.id, day.date, event)}
										title="{wish.title}: {formatCents(wish.amountCents)}"
										style="background: {wishBackground(
											wish.color,
											wish.urgency
										)}; color: {wishTextColor(wish.urgency)}"
									>
										<span class="titel">{wish.title}</span>
										<span class="zahl">{formatCents(wish.amountCents)}</span>
									</button>
								{/each}
							</td>
							<!-- Tilgungen: Einzeltilgungen und Raten, ausprobierte gestrichelt -->
							<td
								class="posten tilgungen"
								use:dropZone={{ onDropDebt: (debtId) => dropDebt(debtId, day.date) }}
							>
								{#each debtEntriesByDate.get(day.date) ?? [] as entry, j (j)}
									{#if entry.movable}
										<!-- Einmalige Schuld: wie ein Wunsch anklicken und verschieben -->
										<button
											type="button"
											class="tilgung ziehbar"
											class:vorlaeufig={entry.draft}
											class:offen={entry.debtId === openDebtId}
											use:draggableDebt={entry.debtId}
											onclick={(event) => openCalendarMenu('debt', entry.debtId, day.date, event)}
											title="{entry.name}: {formatCents(entry.amountCents)}"
											style={debtStyle(entry.color)}
										>
											<span class="titel">{entry.name}</span>
											<span class="zahl">{formatCents(entry.amountCents)}</span>
										</button>
									{:else}
										<!-- Rate aus einem Ratenplan: geändert wird sie in der Karte der Schuld -->
										<div
											class="tilgung"
											class:vorlaeufig={entry.draft}
											title="{entry.name}: {formatCents(entry.amountCents)}"
											style={debtStyle(entry.color)}
										>
											<span class="titel">{entry.name}</span>
											<span class="zahl">{formatCents(entry.amountCents)}</span>
										</div>
									{/if}
								{/each}
							</td>
							<!-- Bezeichnung und Betrag in zwei Spalten, damit die Linie dazwischen sauber durchläuft -->
							<td class="bezeichnung">
								{#each day.fixedEntries as entry, j (j)}
									<div class="titel" title={entry.title}>{entry.title}</div>
								{/each}
							</td>
							<td class="zahl">
								{#each day.fixedEntries as entry, j (j)}
									<div class:plus={entry.amountCents > 0}>{formatSigned(entry.amountCents)}</div>
								{/each}
							</td>
							<td
								class="zahl"
								class:plan={day.foodActualCents === null}
								class:minus={day.foodActualCents !== null &&
									day.foodActualCents > day.foodPlanCents}
								class:plus={day.foodActualCents !== null && day.foodActualCents < day.foodPlanCents}
								title={foodHint(day)}
							>
								{formatCents(day.foodActualCents ?? day.foodPlanCents)}
							</td>
							<!-- Sonstiges getrennt: nötig und vermeidbar, jeder Euro steht in genau einer Spalte -->
							<td class="zahl" title={travelHint(day.miscNeededEntries)}>
								{amountOrBlank(
									day.miscActualCents === null ? null : day.miscActualCents - day.miscAvoidableCents
								)}
							</td>
							<td class="zahl vermeidbar" title={travelHint(day.miscAvoidableEntries)}>
								{amountOrBlank(day.miscAvoidableCents + day.foodAvoidableCents)}
							</td>
							<!-- Reisekosten: nur die Summe, die einzelnen Posten beim Drüberfahren -->
							<td class="zahl" title={travelHint(day.travelEntries)}>
								{day.travelCents === 0 ? '' : formatFlow(day.travelCents)}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{/if}
	</section>

	<aside class="spielfeld">
		<button
			class="umschalter"
			onclick={() => (playgroundOpen = !playgroundOpen)}
			aria-expanded={playgroundOpen}
			title={playgroundOpen ? 'Playground einklappen' : 'Playground ausklappen'}
		>
			{playgroundOpen ? '»' : '«'}
		</button>
		<!-- Eingeklappt nur versteckt, nicht entfernt: So bleiben angefangene Eingaben
		     und die vorläufigen Raten im Kalender erhalten, während du den Kalender ansiehst -->
		<div hidden={!playgroundOpen}>
			<h2>Playground</h2>
			<!-- Die ganze Wunschliste ist Ablagefläche: Wunsch zurück in den Playground -->
			<div class="bereich" use:dropZone={{ onDrop: (wishId) => drop(wishId, null) }}>
				<h3>Wunschliste</h3>
				<p class="erklaerung">Kann warten: Wann passt es?</p>
				{#if openWishes.length === 0}
					<p class="leer">Noch keine offenen Wünsche.</p>
				{:else}
					<p class="summe">
						{openWishes.length} offen, zusammen {formatCents(openWishesCents)}
					</p>
					<WishBoard wishes={openWishes} {openWishId} onSelect={selectWish} />
				{/if}

				<!-- Aufgeklappter Wunsch, egal ob im Playground oder im Kalender angeklickt -->
				{#if openWish}
					{#key openWish.id}
						<WishPanel
							saved={openWish}
							shownDate={openWishShown?.date ?? null}
							onPreview={(edit) => setWishEdit(openWish.id, edit)}
							onDone={closeWish}
							onClose={closeWish}
						/>
					{/key}
				{/if}

				<details bind:open={newWishOpen}>
					<summary>Neuer Wunsch</summary>
					{#if newWishOpen}
						<WishForm onDone={() => (newWishOpen = false)} onCancel={() => (newWishOpen = false)} />
					{/if}
				</details>
			</div>
			<!-- Ein aufgeklapptes Schuldenfeld mit seiner Karte darunter (für beide Bereiche gleich) -->
			{#snippet debtList(list: typeof debtsWithPayments)}
				<div class="schulden">
					{#each list as { debt, saved, payments, progress } (debt.id)}
						<DebtChip
							{debt}
							restCents={progress.restCents}
							percent={progress.percent}
							open={debt.id === openDebtId}
							onclick={() => toggleDebt(debt.id)}
						/>
						<!-- Die aufgeklappte Karte steht direkt unter ihrem Feld -->
						{#if debt.id === openDebtId}
							<div class="aufgeklappt">
								<DebtCard
									{saved}
									shown={debt}
									{payments}
									today={data.today}
									onPreview={(draft) => setDebtDraft(debt.id, draft)}
									onDone={() => closeDebt(debt.id)}
									onClose={() => closeDebt(debt.id)}
								/>
							</div>
						{/if}
					{/each}
				</div>
			{/snippet}

			<!-- Ablagefläche: einmalige Schuld aus dem Kalender zurückziehen -->
			<div class="bereich" use:dropZone={{ onDropDebt: (debtId) => dropDebt(debtId, null) }}>
				<h3>Offene Zahlungen: einmalig</h3>
				<p class="erklaerung">Fest zugesagt, wird auf einmal bezahlt.</p>
				{#if oneOffDebts.length === 0}
					<p class="leer">Noch keine einmaligen Zahlungen.</p>
				{:else}
					<p class="summe">
						{oneOffInPlayground.length} offen, zusammen {formatCents(restOf(oneOffInPlayground))}
						{#if oneOffPlannedCount > 0}
							· {oneOffPlannedCount} im Kalender eingeplant
						{/if}
					</p>
					<!-- Per "Bearbeiten" im Kalender geöffnet: eingeplante Schuld, die nicht im Playground steht -->
					{#if openPlannedDebt}
						{@const d = openPlannedDebt}
						<div class="aufgeklappt">
							<DebtCard
								saved={d.saved}
								shown={d.debt}
								payments={d.payments}
								today={data.today}
								onPreview={(draft) => setDebtDraft(d.debt.id, draft)}
								onDone={() => closeDebt(d.debt.id)}
								onClose={() => closeDebt(d.debt.id)}
							/>
						</div>
					{/if}
					{@render debtList(oneOffInPlayground)}
				{/if}

				<details bind:open={newOneOffOpen}>
					<summary>Neue einmalige Zahlung</summary>
					{#if newOneOffOpen}
						<DebtForm
							newKind="one_off"
							onPreview={(draft) => (newDebtDraft = draft)}
							onDone={() => (newOneOffOpen = false)}
							onCancel={() => (newOneOffOpen = false)}
						/>
					{/if}
				</details>
			</div>

			<div class="bereich">
				<h3>Offene Zahlungen: in Raten</h3>
				<p class="erklaerung">Fest zugesagt, wird monatlich abbezahlt.</p>
				{#if installmentDebts.length === 0}
					<p class="leer">Noch keine Zahlungen in Raten.</p>
				{:else}
					<p class="summe">
						{installmentDebts.length}
						{installmentDebts.length === 1 ? 'Zahlung' : 'Zahlungen'}, noch offen
						{formatCents(restOf(installmentDebts))}
					</p>
					{@render debtList(installmentDebts)}
				{/if}

				<details bind:open={newInstallmentOpen}>
					<summary>Neue Zahlung in Raten</summary>
					<!-- Nur aufgeklappt eingebaut: Zuklappen entfernt auch die Vorschau im Kalender -->
					{#if newInstallmentOpen}
						<DebtForm
							newKind="installments"
							onPreview={(draft) => (newDebtDraft = draft)}
							onDone={() => (newInstallmentOpen = false)}
							onCancel={() => (newInstallmentOpen = false)}
						/>
					{/if}
				</details>
			</div>
		</div>
		{#if !playgroundOpen}
			<p class="senkrecht">Playground</p>
		{/if}
	</aside>
</main>

<style>
	:global(body) {
		margin: 0;
		font-family: system-ui, sans-serif;
		color: #222;
	}
	/* Der Kalender nimmt immer die volle Breite. Der Playground liegt aufgeklappt
	   wie eine Schublade von rechts darüber und darf den Kalender verdecken. */
	.playground {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 2.5rem;
		height: 100vh;
	}
	.kalender,
	.spielfeld {
		overflow-y: auto;
		padding: 1rem;
	}
	.kalender {
		border-right: 1px solid #ddd;
		overflow-x: auto;
	}
	.spielfeld {
		position: relative;
		border-left: 1px solid #ddd;
	}
	.playground:not(.zu) .spielfeld {
		position: fixed;
		top: 0;
		right: 0;
		bottom: 0;
		/* nur so breit wie nötig */
		width: max-content;
		max-width: 85vw;
		padding-right: 3rem;
		background: #fff;
		box-shadow: -6px 0 18px rgba(0, 0, 0, 0.12);
		z-index: 2;
	}
	.zu .spielfeld {
		padding: 0.5rem 0.25rem;
	}
	.umschalter {
		position: absolute;
		top: 0.75rem;
		right: 0.5rem;
		font: inherit;
		font-size: 1.1rem;
		line-height: 1;
		padding: 0.2rem 0.5rem;
		cursor: pointer;
	}
	.zu .umschalter {
		position: static;
	}
	.senkrecht {
		writing-mode: vertical-rl;
		color: #888;
		margin: 1rem auto 0;
	}
	.posten {
		min-width: 9rem;
	}
	.datum {
		white-space: nowrap;
	}
	.kontostand {
		font-weight: 600;
	}
	/* Spaltenbreiten: Zahlenspalten so schmal wie ihr Inhalt (width: 1% ist der übliche Trick),
	   die Wünsche-Spalte nimmt den restlichen Platz */
	.kontostand {
		min-width: 6.5rem;
	}
	/* "Was wäre wenn" darf umbrechen, damit die Spalte einen Hauch schmaler bleibt als der Kontostand */
	/* Überschriften mit zwei Wörtern dürfen umbrechen, damit die Spalten schmal bleiben */
	th.eng {
		white-space: normal;
		width: 5.5rem;
		line-height: 1.15;
	}
	th.wwwenn {
		white-space: normal;
		width: 4.5rem;
		line-height: 1.15;
	}
	.wuensche {
		width: 11rem;
		min-width: 11rem;
	}
	/* Bezeichnungen klein und grau, lange werden abgeschnitten (ganz beim Drüberfahren) */
	.bezeichnung {
		max-width: 6rem;
		width: 6rem;
	}
	.bezeichnung .titel {
		color: #999;
		font-size: 0.68rem;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	/* gleiche Zeilenhöhe links und rechts, damit Bezeichnung und Betrag auf einer Höhe stehen */
	.bezeichnung div,
	td.zahl div {
		line-height: 1.35rem;
	}
	.zeitraum {
		margin-top: -0.5rem;
		color: #666;
	}
	/* Die Tabelle ist nur so breit wie ihr Inhalt, nicht über den ganzen Bildschirm gezogen */
	table {
		width: auto;
		border-collapse: collapse;
		font-size: 0.85rem;
	}
	/* Klare Linien in beide Richtungen */
	th,
	td {
		padding: 0.3rem 0.5rem;
		border: 1px solid #e2e2e2;
		text-align: left;
		vertical-align: top;
	}
	thead th {
		border-bottom: 2px solid #bbb;
	}
	thead th {
		position: sticky;
		top: 0;
		background: #f6f6f6;
		z-index: 1;
	}
	.zahl {
		text-align: right;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.wochenende {
		background: #fafafa;
	}
	.heute {
		background: #fff6d6;
		font-weight: 600;
	}
	.minus {
		color: #c0392b;
	}
	.hinweis {
		color: #666;
		font-size: 0.85rem;
	}
	.navigation {
		float: right;
		display: flex;
		gap: 1.25rem;
		margin-top: 1.4rem;
		font-size: 0.9rem;
	}
	.bilanz {
		background: #f6f6f6;
		border-radius: 6px;
		padding: 0.6rem 0.8rem;
		margin-bottom: 0.5rem;
	}
	.vermeidbar {
		color: #c26a00;
	}
	.plan {
		color: #888;
	}
	.plus {
		color: #2e7d4f;
	}
	/* Drag and Drop: Ziel hervorheben, vorläufige Wünsche gestrichelt */
	/* Beim Ziehen leuchtet nur die Zelle auf, in die der Eintrag gehört */
	.kalender :global(td.ziel) {
		background: #e3ecfa;
		outline: 2px solid #4a7bd0;
		outline-offset: -2px;
	}
	:global(.bereich.ziel) {
		border-color: #4a7bd0;
		background: #f2f6fd;
	}
	.wunsch.vorlaeufig {
		outline: 2px dashed #222;
		outline-offset: 1px;
	}
	.wunsch {
		cursor: grab;
	}
	/* Schwebt unten links über dem Kalender, damit "Speichern" beim Scrollen sichtbar bleibt */
	.entwurf {
		position: fixed;
		left: 1.5rem;
		bottom: 1.5rem;
		z-index: 3;
		background: #fff6d6;
		border: 1px dashed #c9a400;
		border-radius: 6px;
		padding: 0.5rem 0.8rem;
		font-size: 0.9rem;
		box-shadow: 0 4px 14px rgba(0, 0, 0, 0.15);
	}
	.entwurf form {
		display: inline;
	}
	.speichern {
		font-weight: 600;
	}
	/* vorläufiger neuer Wert unter dem gespeicherten */
	.neu {
		color: #2f5fb3;
		font-size: 0.8rem;
	}
	.entwurf button {
		font: inherit;
		margin-left: 0.5rem;
		padding: 0.15rem 0.5rem;
	}
	.wunsch {
		display: flex;
		justify-content: space-between;
		gap: 0.5rem;
		border-radius: 4px;
		padding: 0.1rem 0.35rem;
		margin: 0.1rem 0;
		text-decoration: none;
		/* ein Knopf, der aussieht wie die Kärtchen im Playground */
		width: 100%;
		border: 0;
		font-family: inherit;
		text-align: left;
	}
	.wunsch.offen {
		outline: 2px solid #222;
		outline-offset: 1px;
	}
	.wunsch .titel {
		color: inherit;
		font-size: 0.75rem;
		max-width: 8rem;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	/* Eine Zeile unter der Überschrift: worin sich die drei Bereiche unterscheiden */
	h3:has(+ .erklaerung) {
		margin-bottom: 0.15rem;
	}
	.erklaerung {
		margin: 0 0 0.6rem;
		font-size: 0.85rem;
		color: #555;
	}
	.summe {
		color: #666;
		font-size: 0.85rem;
		margin-top: 0;
	}
	summary {
		cursor: pointer;
		margin: 1rem 0 0.5rem;
		font-weight: 600;
	}
	.bereich {
		border: 1px dashed #ccc;
		border-radius: 6px;
		padding: 0.75rem;
		margin-bottom: 1rem;
		min-height: 4rem;
	}
	.leer {
		color: #888;
	}
	/* Schuldenfelder untereinander, jedes so breit wie ein Wunschfeld (eine Spalte der Wunschliste).
	   Die aufgeklappte Karte darf breiter sein. */
	.schulden {
		display: grid;
		gap: 0.2rem;
		justify-items: start;
		max-width: 31.5rem;
	}
	.schulden > :global(.feld) {
		width: 9.8rem;
		margin-left: 0.35rem;
	}
	.aufgeklappt {
		justify-self: stretch;
	}
	.aufgeklappt {
		margin: 0.3rem 0 0.6rem;
	}
	.tilgungen {
		width: 10rem;
		min-width: 10rem;
	}
	/* Tilgungen wie die Wünsche, aber in der Farbe der Schuldenkarten */
	.tilgung {
		display: flex;
		justify-content: space-between;
		gap: 0.5rem;
		border-radius: 4px;
		padding: 0.1rem 0.35rem;
		margin: 0.1rem 0;
	}
	/* einmalige Schuld im Kalender: ein Knopf, der aussieht wie die anderen Einträge */
	.tilgung.ziehbar {
		width: 100%;
		border: 0;
		font-family: inherit;
		text-align: left;
		cursor: grab;
	}
	.tilgung.offen {
		outline: 2px solid #222;
		outline-offset: 1px;
	}
	/* vorläufig: gestrichelter Rahmen wie bei den Wünschen */
	.tilgung.vorlaeufig {
		outline: 2px dashed #222;
		outline-offset: 1px;
	}
	.tilgung .titel {
		font-size: 0.75rem;
		max-width: 6rem;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
