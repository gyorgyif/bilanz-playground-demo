// Geldbeträge aus Texteingaben lesen, wie man sie in Deutschland tippt.

// "900" -> 90000, "12,50" -> 1250, "1.234,56" -> 123456, "12.5" -> 1250
// Gibt null zurück, wenn die Eingabe kein gültiger Betrag ist.
export function parseEuroToCents(input: string): number | null {
	let text = input.trim().replace(/\s|€/g, '');
	if (text === '') return null;

	if (text.includes(',')) {
		// Deutsches Format: Punkte sind Tausendertrenner, das Komma trennt die Cent
		text = text.replace(/\./g, '').replace(',', '.');
	} else if (/^\d{1,3}(\.\d{3})+$/.test(text)) {
		// "1.234" ohne Komma: Tausendertrenner
		text = text.replace(/\./g, '');
	}

	if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
	return Math.round(Number(text) * 100);
}

// Für Eingabefelder: 1700 -> "17,00"
export function centsToInput(cents: number): string {
	return (cents / 100).toFixed(2).replace('.', ',');
}
