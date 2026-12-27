# Bilanz-Playground

Liquiditätsplanung für Freiberufler mit unregelmäßigem Einkommen: ein Kalender, der für jeden Tag den voraussichtlichen Kontostand zeigt, und ein Playground zum Ausprobieren.

Wünsche und offene Zahlungen werden per Drag and Drop auf einen Tag gezogen, der Kontostand rechnet sofort neu. Erst ausprobieren, dann speichern.

**[Live-Demo ausprobieren](https://bilanz-playground-demo.vercel.app)** (ohne Anmeldung, am besten am Computer)

![Kalender mit aufgeklapptem Playground, ein Wunsch ist vorläufig eingeplant](docs/playground.png)

Die Idee kommt aus eigenem Bedarf: Ich bin freiberufliche Musikerin. Honorare kommen oft erst Wochen nach dem Konzert, Miete und Raten jeden Monat. Ein Haushaltsbuch zeigt, was war. Ich wollte wissen, was passiert, wenn ich im März ein Instrument kaufe.

Dies ist die öffentliche Demo-Fassung. Alle Daten darin sind erfunden.

## Funktionen

- **Kalender** mit laufendem Kontostand, Fixposten, Essensbudget (Plan und tatsächlich), sonstigen Ausgaben und Reisekosten
- **Was wäre wenn:** der Kontostand, wenn nur das Nötige ausgegeben würde
- **Wunschliste** mit Farben und drei Dringlichkeiten
- **Offene Zahlungen,** einmalig oder in Raten; aus Betrag, Monatsrate und erster Rate berechnet die App Anzahl, letzte Rate und Ende
- **Vorläufig und gespeichert:** Ausprobiertes steht gestrichelt im Kalender, der neue Kontostand in Blau unter dem gespeicherten
- **Beispieldaten,** die sich jederzeit zurücksetzen lassen und sich immer nach dem heutigen Tag richten

## Technik

SvelteKit 3, Svelte 5, TypeScript, PostgreSQL, Drizzle ORM, Vitest und Pragmatic drag and drop (Atlassian).

| Ordner                | Inhalt                                                                       |
| --------------------- | ---------------------------------------------------------------------------- |
| `src/lib/calc/`       | Rechenlogik: Kontostand je Tag, wiederkehrende Termine, Ratenpläne, Entwürfe |
| `src/lib/forms/`      | Prüfung aller Formulareingaben                                               |
| `src/lib/demo/`       | erfundene Beispieldaten                                                      |
| `src/lib/server/`     | Datenbank: Schema und Zugriff                                                |
| `src/lib/components/` | Bausteine der Oberfläche                                                     |
| `src/routes/`         | Seiten und Server-Aktionen                                                   |
| `drizzle/`            | Migrationen                                                                  |

Einige Entscheidungen dahinter:

- **Die Rechenlogik besteht aus reinen Funktionen,** getrennt von Oberfläche und Datenbank. Dadurch rechnet der Kalender beim Ziehen direkt im Browser, und alles lässt sich ohne Datenbank testen.
- **Geld ist immer eine Ganzzahl in Cent.** So entstehen keine Rundungsfehler durch Kommazahlen.
- **Raten und wiederkehrende Posten werden nicht einzeln gespeichert,** sondern beim Rechnen aus ihrer Regel erzeugt. Eine geänderte Monatsrate gilt sofort überall.
- **Die Datenbank sichert die Regeln zusätzlich ab:** `CHECK`-Bedingungen verhindern zum Beispiel halbe Ratenpläne.
- **Vorläufige Änderungen werden in einer Transaktion gespeichert,** also entweder alle oder keine.

Das Datenmodell steht in [`docs/schema.dbml`](docs/schema.dbml) und lässt sich auf [dbdiagram.io](https://dbdiagram.io) anzeigen, die ausführliche Beschreibung in [`SPEC.md`](SPEC.md).

## Lokal starten

Voraussetzungen: Node.js 22 oder neuer und PostgreSQL.

```sh
createdb bilanz_demo
cp .env.example .env    # DATABASE_URL anpassen
npm install
npm run db:migrate
npm run dev
```

Dann die angezeigte Adresse öffnen und auf „Beispieldaten laden“ klicken.

> `DEMO_MODE="true"` schaltet diesen Knopf ein. Er löscht alle Daten in der angegebenen Datenbank, deshalb nur mit einer eigenen Demo-Datenbank verwenden.

Prüfen:

```sh
npm test         # Unit-Tests
npm run check    # Typprüfung
npm run lint     # Formatierung und Codestil
```

## Grenzen und nächste Schritte

- Es gibt noch keine Nutzerkonten: Alle Besucher einer Installation sehen dieselben Daten.
- Die Bedienung ist für den Computer gedacht, auf Handy und Tablet ist sie nicht geprüft.
- Wird ein eingeplanter Wunsch gekauft und zusätzlich als Ausgabe eingetragen, zählt er doppelt. Geplant ist eine Rückfrage „gekauft?“.
- Geplant sind Kategorien für Ausgaben mit Monatsübersicht und der Vergleich mehrerer Pläne.

## Entstehung

Konzept, fachliche Regeln, Entscheidungen zu Datenmodell und Bedienung sowie die Abnahme jedes Schritts stammen von mir. Der Code ist in Zusammenarbeit mit Claude (Anthropic) entstanden, in kleinen, getesteten Schritten.
