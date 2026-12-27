// Erfundene Beispieldaten für die öffentliche Demo: ein freiberuflicher Saxophonist
// mit unregelmäßigen Honoraren, der sein Instrument in Raten bezahlt.
//
// Reine Funktion ohne Datenbank. Alle Daten richten sich nach dem heutigen Tag,
// damit der Kalender immer aktuell aussieht. Kein Zufall: Derselbe Tag ergibt dieselben Daten.

import { addDays, dateRange, daysInMonth, type IsoDate } from '../calc/dates';

// Der soundsovielte Tag eines Monats, gezählt in Monaten ab dem Monat von base (0 = derselbe).
// Gibt es den Tag nicht (31. Februar), wird es der letzte Tag des Monats.
function dayInMonth(base: IsoDate, monthOffset: number, day: number): IsoDate {
	const [year, month] = base.split('-').map(Number);
	const index = year * 12 + (month - 1) + monthOffset;
	const y = Math.floor(index / 12);
	const m = (index % 12) + 1;
	const d = Math.min(day, daysInMonth(y, m));
	return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

const euro = (amount: number) => Math.round(amount * 100);

// Honorare als [Tag, Bezeichnung, Betrag in €], eine Zeile pro Monat ab Planbeginn
const FEES: [number, string, number][][] = [
	[
		[12, 'Honorar Jazzclub', 450],
		[24, 'Honorar Big Band', 900]
	],
	[
		[9, 'Honorar Studioaufnahme', 700],
		[21, 'Honorar Hochzeit', 650]
	],
	[
		[6, 'Honorar Firmenfeier', 850],
		[19, 'Honorar Galakonzert', 1100]
	],
	[[14, 'Honorar Kirchenkonzert', 950]],
	[
		[18, 'Honorar Jazzclub', 400],
		[25, 'Honorar Workshop', 550]
	],
	[[11, 'Honorar Theaterproduktion', 1800]],
	[
		[15, 'Honorar Big Band', 900],
		[27, 'Honorar Jazzclub', 450]
	],
	[
		[8, 'Honorar Hochzeit', 650],
		[22, 'Honorar Studioaufnahme', 800]
	],
	[
		[10, 'Honorar Festival', 1500],
		[26, 'Honorar Hochzeit', 650]
	],
	[[13, 'Honorar Stadtfest', 1200]],
	[[20, 'Honorar Hochzeit', 700]],
	[
		[9, 'Honorar Big Band', 900],
		[23, 'Honorar Workshop', 600]
	],
	[[16, 'Honorar Theaterproduktion', 1800]],
	[
		[12, 'Honorar Jazzclub', 450],
		[24, 'Honorar Studioaufnahme', 750]
	],
	[
		[7, 'Honorar Firmenfeier', 900],
		[19, 'Honorar Galakonzert', 1100]
	]
];

// Tatsächliche Ausgaben fürs Essen, in € je Tag. Die Liste wiederholt sich.
const FOOD = [14.2, 21.5, 9.8, 17.3, 26.4, 31, 12.6, 18.9, 15.1, 8.4, 23.7, 19.2, 34.5];

// Sonstiges als [Tag im Monat, Notiz, Betrag, vermeidbar?]
const MISC: [number, string, number, boolean][] = [
	[3, 'Drogerie', 16.4, false],
	[8, 'Taxi nach dem Konzert', 28, true],
	[13, 'Saxophonblätter', 32.9, false],
	[17, 'Kopfhörer, zweites Paar', 49, true],
	[22, 'Schuhreparatur', 24, false],
	[27, 'Streaming-Abo vergessen zu kündigen', 14.99, true]
];

export function buildDemoData(today: IsoDate) {
	const startDate = dayInMonth(today, -2, 1); // Planbeginn: Monatsanfang vor zwei Monaten
	const endDate = dayInMonth(today, 12, 31); // ein Jahr voraus

	const monthly = (title: string, amount: number, day: number, category: string) => ({
		title,
		amountCents: euro(amount),
		frequency: 'monthly' as const,
		startDate: dayInMonth(startDate, 0, day),
		endDate: null,
		category
	});

	// Echte Ausgaben gibt es nur bis gestern
	const pastDays = dateRange(startDate, addDays(today, -1));

	return {
		plan: {
			name: 'Beispielplan: Saxophonist',
			startDate,
			endDate,
			startBalanceCents: euro(3200),
			dailyFoodBudgetCents: euro(18)
		},
		recurringItems: [
			monthly('Miete', -620, 1, 'Wohnen'),
			monthly('Unterricht Musikschule', 480, 5, 'Honorar'),
			monthly('Krankenkasse', -145, 15, 'Versicherung'),
			monthly('Handy', -20, 10, 'privat'),
			monthly('Probenraum', -110, 3, 'beruflich')
		],
		oneOffItems: [
			...FEES.flatMap((fees, month) =>
				fees.map(([day, title, amount]) => ({
					title,
					amountCents: euro(amount),
					date: dayInMonth(startDate, month, day),
					category: 'Honorar',
					kind: 'fixed' as const
				}))
			),
			...(
				[
					[1, 20, 'Bahn Studioaufnahme', 58],
					[2, 18, 'Hotel Galakonzert', 89],
					[4, 24, 'Bahn Workshop', 64],
					[8, 9, 'Hotel Festival', 140]
				] as const
			).map(([month, day, title, amount]) => ({
				title,
				amountCents: euro(-amount),
				date: dayInMonth(startDate, month, day),
				category: 'beruflich',
				kind: 'travel' as const
			}))
		],
		// Ein Wunsch ist schon eingeplant, die anderen liegen im Playground
		wishes: [
			{ title: 'Mikrofon', amountCents: euro(349), color: 'petrol', urgency: 2, date: null },
			{ title: 'Meisterkurs', amountCents: euro(590), color: 'violett', urgency: 3, date: null },
			{ title: 'Notenständer', amountCents: euro(65), color: 'petrol', urgency: 1, date: null },
			{
				title: 'Wochenende am Meer',
				amountCents: euro(280),
				color: 'beere',
				urgency: 1,
				date: null
			},
			{
				title: 'Neues Mundstück',
				amountCents: euro(189),
				color: 'petrol',
				urgency: 3,
				date: addDays(today, 9)
			}
		],
		debts: [
			{
				name: 'Steuernachzahlung',
				originalAmountCents: euro(860),
				kind: 'one_off' as const,
				color: 'orange',
				monthlyRateCents: null,
				firstRateDate: null
			},
			{
				name: 'Saxophon',
				originalAmountCents: euro(4200),
				kind: 'installments' as const,
				color: 'blau',
				monthlyRateCents: euro(350),
				firstRateDate: dayInMonth(startDate, 1, 5)
			}
		],
		expenses: [
			...pastDays.map((date, i) => ({
				kind: 'food' as const,
				date,
				amountCents: euro(FOOD[i % FOOD.length]),
				avoidableCents: 0,
				note: null
			})),
			...pastDays.flatMap((date) =>
				MISC.filter(([day]) => day === Number(date.slice(8))).map(
					([, note, amount, avoidable]) => ({
						kind: 'misc' as const,
						date,
						amountCents: euro(amount),
						avoidableCents: avoidable ? euro(amount) : 0,
						note
					})
				)
			)
		]
	};
}
