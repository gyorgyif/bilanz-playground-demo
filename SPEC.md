# Bilanz-Playground – Projektbeschreibung

## Ziel

Eine Web-App für die Liquiditätsplanung von Freiberuflern mit unregelmäßigem Einkommen. Sie beantwortet drei Fragen:

- Wie entwickelt sich der Kontostand **Tag für Tag vorwärts**, ausgehend vom echten Kontostand am Startdatum?
- Wann ist eine größere Anschaffung möglich, zum Beispiel ein Instrument, auf einmal oder in Raten?
- Wie viel kosten Überschreitungen des Essensbudgets und vermeidbare Ausgaben?

Kern ist der **Playground**: Wünsche und Zahlungen werden per Drag and Drop in den Kalender gezogen, der Kontostand rechnet sofort neu. Erst ausprobieren, dann speichern.

## Aufbau der Oberfläche

### Links: der Kalender

Eine Zeile pro Tag, mit Datum und Wochentag.

- **Kontostand:** laufende Hauptrechnung; Tage im Minus sind markiert.
- **Was wäre wenn:** der Kontostand, wenn nur das Nötige ausgegeben würde. Essen zählt mit dem Planwert, vermeidbare Ausgaben und Wünsche fallen weg. Der Abstand zum Kontostand zeigt, was „Kür“ ist.
- **Fixposten:** wiederkehrende und einmalige Einnahmen und Ausgaben.
- **Wünsche** und **Tilgungen:** alles, was aus dem Playground eingeplant wurde, dazu die einzelnen Raten.
- **Essen:** Planwert pro Tag, für einzelne Tage überschreibbar. Sobald echte Ausgaben eingetragen sind, ersetzen sie den Planwert. Vergangene Tage ohne Eintrag zählen mit dem Planwert.
- **Sonstiges nötig** und **Sonstiges vermeidbar:** nur tatsächliche Ausgaben, kein Budget. Künftige Tage enthalten deshalb kein Sonstiges.
- **Reisekosten:** vorab geplante Fahrten und Hotels.

Mit dem **Kontoabgleich** lässt sich der echte Kontostand eintragen. Ab diesem Tag rechnet die App vom echten Wert weiter und zeigt die Abweichung zur Berechnung.

### Rechts: der Playground

- **Wunschliste** (kann warten): Bezeichnung und Betrag. Die Farbe steht für eine frei gewählte Gruppe, die Nuance für die Dringlichkeit (irgendwann, bald, dringend).
- **Offene Zahlungen: einmalig** (fest zugesagt): werden wie Wünsche als Ganzes auf einen Tag gezogen.
- **Offene Zahlungen: in Raten** (fest zugesagt): Aus Betrag, Monatsrate und erster Rate berechnet die App die Anzahl der Raten, die Höhe der letzten Rate und das Enddatum. Jede Rate erscheint im Kalender.

### Ausprobieren und Speichern

- Gezogenes und Geändertes ist zuerst **vorläufig**: Es steht gestrichelt im Kalender, der neue Kontostand erscheint in Blau neben dem gespeicherten.
- **Speichern** schreibt alle vorläufigen Änderungen in einer Transaktion.
- Ein Klick auf einen Eintrag im Kalender öffnet ein kleines Fenster: Behalten, Zurück, Bearbeiten, Löschen.
- Bearbeitet wird in einer aufklappbaren Karte im Playground, mit Live-Vorschau im Kalender.

## Technik

- **SvelteKit** mit **TypeScript**: Oberfläche und Server in einem Projekt
- **PostgreSQL** mit **Drizzle ORM**; Schema-Änderungen nur über Migrationen (`db:generate`, `db:migrate`)
- **Vitest** für die Tests
- **Pragmatic drag and drop** (Atlassian)

## Architektur-Regeln

- **Geld ist immer eine Ganzzahl in Cent**, nie eine Kommazahl. So entstehen keine Rundungsfehler.
- Die **Rechenlogik** besteht aus reinen Funktionen in `src/lib/calc/`, getrennt von Oberfläche und Datenbank und durch Tests abgedeckt. Deshalb kann der Kalender direkt im Browser neu rechnen.
- **Eingaben** werden in `src/lib/forms/` geprüft, ebenfalls mit reinen, getesteten Funktionen.
- **Die Datenbank sichert die Regeln zusätzlich ab**, zum Beispiel über `CHECK`-Bedingungen.
- **Echte Ausgaben und Kontoabgleiche sind Realität** und gehören zu keinem Plan. Fixposten, Wünsche und Zahlungen gehören zu einem Plan.
- Jeder Plan hat bereits ein Feld für den Besitzer (`user_id`), damit Nutzerkonten später ohne Umbau des Kerns möglich sind.

## Datenmodell

Vollständig in `docs/schema.dbml`, darstellbar auf dbdiagram.io. Kurzfassung:

| Tabelle                 | Inhalt                                                                                                                    |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `plans`                 | Zeitraum, Start-Kontostand und Tagesbudget für Essen                                                                      |
| `recurring_items`       | wiederkehrende Posten (monatlich oder zweiwöchentlich), optional mit Enddatum; werden erst beim Rechnen auf Tage verteilt |
| `one_off_items`         | einmalige Einnahmen und Ausgaben, Fixposten oder Reisekosten                                                              |
| `wishes`                | Wünsche mit Betrag, Farbe und Dringlichkeit; ohne Datum im Playground, mit Datum im Kalender                              |
| `debts`                 | offene Zahlungen, einmalig oder in Raten                                                                                  |
| `expenses`              | tatsächliche Ausgaben: Essen oder Sonstiges, mit vermeidbarem Anteil                                                      |
| `food_budget_overrides` | abweichendes Essensbudget für einzelne Tage                                                                               |
| `balance_checks`        | Kontoabgleiche                                                                                                            |

## Ausblick

- Ausgaben mit Kategorien, Monats- und Tagesübersicht
- Regel gegen doppelte Ausgaben, wenn ein eingeplanter Wunsch gekauft und zusätzlich als Ausgabe erfasst wird
- Filter für den Kalender
- Mehrere Pläne speichern und vergleichen, Verlaufskurven
- Bedienung auf Handy und Tablet
- Nutzerkonten
