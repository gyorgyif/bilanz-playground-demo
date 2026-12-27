// Farbpalette der Wunschliste: 6 Farben mit je 3 Nuancen.
// Was eine Farbe bedeutet, legt jeder selbst fest; die App kennt nur Namen und Töne.
// Nuance 1 = hell (irgendwann), 2 = mittel (bald), 3 = dunkel (dringend).
// Einen Ton ändern: nur hier. Die Datenbank speichert nur Name und Dringlichkeit.

export const WISH_COLORS = {
	orange: ['#f6d5c3', '#e39a72', '#b5541f'],
	beere: ['#f1cfdc', '#d47fa0', '#9c2f5c'],
	violett: ['#ddd3ef', '#a58fd0', '#634a9e'],
	blau: ['#cfdcf0', '#7f9fd2', '#2f5597'],
	petrol: ['#cbe5e4', '#6fb0ad', '#1f6f6c'],
	oliv: ['#e0e6c6', '#a9b66e', '#5f6b28']
} as const;

export type WishColor = keyof typeof WISH_COLORS;
export const WISH_COLOR_NAMES = Object.keys(WISH_COLORS) as WishColor[];

export const URGENCY_LABELS = ['irgendwann', 'bald', 'dringend'] as const;

export function isWishColor(name: string): name is WishColor {
	return name in WISH_COLORS;
}

// Hintergrundfarbe für einen Wunsch; unbekannte Farbe (z.B. später umbenannt) wird grau
export function wishBackground(color: string, urgency: number): string {
	if (!isWishColor(color) || urgency < 1 || urgency > 3) return '#ddd';
	return WISH_COLORS[color][urgency - 1];
}

// Auf der dunkelsten Nuance ist weiße Schrift besser lesbar
export function wishTextColor(urgency: number): string {
	return urgency === 3 ? '#fff' : '#222';
}
